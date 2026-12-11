"""A single non-publishable advisory stage in an existing Fable First campaign.

Runs under the installed scheduler's lock. ff owns the provider, token reserve,
calls, checkpoints and uncertain-delivery policy. No init, resume or global run.
"""
import argparse
import concurrent.futures
import contextlib
import fcntl
import hashlib
import os
from pathlib import Path
import sys

from ff_hook import accept, bind
from ledger import Journal, now, valid_name
from policy import FABLE, HERE, encode, normalize_review, packet, require, sha, validate

# Fail before sending if the installed driver contract changes.
BLOBS = {
    "engine.py": "404f96369875a46f82df21881627e144787c6133",
    "project.py": "483a729502b3b74a1bd4f7b85b5a791464c9ea83",
    "provider.py": "bba6ea6dd9f092700fa1c62d3230f3ab65211450",
    "profiles/roots.py": "d6078fb0905fb5979e9efdee63876a48240b02fa",
    "profiles/__init__.py": "e69de29bb2d1d6434b8b29ae775ad8c2e48c5391",
    "launch.sh": "bd2eb0108a33cde9c38a40d08c5eb94663d6cce9",
}


def installed(ff):
    root = Path(ff).resolve(strict=True).parent
    for name, expected in BLOBS.items():
        raw = (root / name).read_bytes()
        blob = hashlib.sha1(b"blob %d\0" % len(raw) + raw).hexdigest()
        require(blob == expected, "unreviewed ff runtime")
    sys.path.insert(0, str(root))
    import engine
    import provider
    import profiles
    for module in (engine, provider, engine.project, profiles, engine.project.roots):
        require(Path(module.__file__).resolve().is_relative_to(root), "foreign module")
    require(provider.MODEL == FABLE, "wrong model")
    # Register this read-only advice profile for engine.collect only in this process.
    # The stock scheduler runs only 'queued' jobs and cannot publish advice.
    if str(HERE) not in profiles.__path__:
        profiles.__path__.append(str(HERE))
    return engine, provider


def result_for(db, engine, home, job, stage, digest, pid):
    call, = db.execute("SELECT * FROM calls WHERE job=? AND stage=?", (job, stage))
    require(call["state"] == "metered" and call["total"] is not None, "unconfirmed delivery")
    path = engine.outputs(db, job).get(stage)
    answer = None
    if path:
        require(path == f"jobs/{job}/{stage}.txt", "unexpected output path")
        try:
            answer = engine.read_json((home / path).read_text())
        except ValueError:
            pass  # record confirmed consumption even when the output was not JSON
    receipt = dict(model=FABLE, source="ff", id=f"{home.name}/job/{job}/call/{call['id']}",
                   digest=digest, pid=pid, input=call["prompt"], output=call["completion"], usd_micros=None)
    return {"receipt": receipt, "answer": answer}


def recheck_review(journal, key, previous, result):
    """Recover only a previously metered review with the exact same parsed payload."""
    digest = sha(encode(result["answer"]))
    require(previous["receipt"] == result["receipt"], "changed receipt")
    expected = previous.get("rejected_digest")
    # Only this early checkpoint predates rejected_digest. Pinned before revalidation.
    if expected is None and result["receipt"]["id"] == "book-reader-experience/job/84/call/629":
        expected = "6bdb54908b03905cb15c2b159273481b6207452509b622b2693aa7b457f96bf6"
    require(expected and expected == digest, "different or unverified answer")
    answer = normalize_review(result["answer"])
    with journal.transaction() as data:
        row = data[key]
        event = row["events"]["f.review"]
        require(row["spec"]["kind"] == "pilot" and event == previous, "changed review")
        if "answer" in event:
            require(event["answer"] == answer and event["candidate"] == sha(encode(answer)), "changed answer")
            return
        require(event.get("invalid"), "no rejected review")
        del event["invalid"]
        event.update(initial_rejection=True, rejected_digest=digest, revalidated=now(),
                     normalization="case[1] literal to JSON boolean", answer=answer, candidate=sha(encode(answer)))


def recheck_proposal(journal, key, previous, result, expected):
    """A larger technical field can now pass the same envelope without any change to its content."""
    answer = result["answer"]
    digest = sha(encode(answer))
    recorded = previous.get("rejected_digest")
    require(previous["receipt"] == result["receipt"] and (recorded or expected) == digest
            and (expected is None or expected == digest), "unverified proposal")
    validate("proposal", "f.solve", answer)
    with journal.transaction() as data:
        row = data[key]
        event = row["events"]["f.solve"]
        require(event == previous and event["invalid"] and row["spec"]["kind"] == "proposal",
                "changed rejected proposal")
        del event["invalid"]
        event.update(initial_rejection=True, rejected_digest=digest, revalidated=now(),
                     answer=answer, candidate=digest)


def check_unsent(db, engine, home, old, task, step, previous, digest, archived):
    # The pinned ff always commits calls before invoking the provider. Any
    # evidence of a reservation, including 'sending' or 'unknown', bars this path.
    require(old and old["state"] == "advisory" and old["note"] == task + " " + step
            and not archived, "mismatched or retried job")
    job = old["id"]
    require(not db.execute("SELECT 1 FROM calls WHERE job=?", (job,)).fetchone()
            and not engine.outputs(db, job) and not (home / "jobs" / str(job)).exists(),
            "delivery cannot be ruled out")
    if previous is not None:
        require(previous["digest"] == digest and previous["native"]["job"] == job
                and "receipt" not in previous and "answer" not in previous, "changed binding")
    return job


def run_stage(ff, state, key, step, *, prepaid=False, reconcile=False, retry_empty=False, max_output=2300,
              resume_unsent=False, rejected_sha256=None):
    campaign, task = key.split("/")
    require(valid_name(campaign) and valid_name(task) and step in ("f.solve", "f.review"), "task or stage")
    require(reconcile or prepaid is True, "prepaid authorisation required")
    require(not retry_empty or (not reconcile and step == "f.solve"), "only a first empty solution is eligible")
    require(not resume_unsent or (prepaid and not reconcile and not retry_empty), "invalid recovery mode")
    require(rejected_sha256 is None or (reconcile and step == "f.solve"), "recheck only")
    require(type(max_output) is int and 128 <= max_output <= 8192, "per-call output limit")
    engine, provider = installed(ff)
    base = Path(os.environ.get("FABLE_STATE_ROOT", Path(ff).absolute().parent))
    home = (base / "campaigns" / campaign).resolve(strict=True)
    require(home.parent == (base / "campaigns").resolve() and home.name == campaign, "wrong ff home")
    journal = Journal(state)
    stage = {"f.solve": "di_solve", "f.review": "di_review"}[step]
    with (home / "scheduler.lock").open("a") as lock, contextlib.closing(engine.connect(home)) as db:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        with journal.transaction() as data:
            row = data[key]
            msg = packet(row["spec"], step, journal.answers(row), journal.closed(row))
            previous = row["events"].get(step)
        topic = "di-" + sha(encode([campaign, row["spec"]["base"], step, sha(msg)]))
        old = db.execute("SELECT id,state,note FROM jobs WHERE profile='dual_advice' AND topic=?",
                         (topic,)).fetchone()
        archived = step + ".empty"
        if archived in row["events"]:
            stage += "2"
        if reconcile:
            require(old and previous and previous["digest"] == sha(msg), "no matching checkpoint")
            job = old["id"]
            require(previous["native"]["job"] == job, "native job mismatch")
            result = result_for(db, engine, home, job, stage, sha(msg), previous["native"]["worker_pid"])
            if rejected_sha256 is not None:
                require(previous.get("invalid") or previous.get("initial_rejection"), "no rejected response")
                require(rejected_sha256 == sha(encode(result["answer"])), "wrong response digest")
            if "receipt" not in previous:
                accept(journal, key, step, job, result)
            elif step == "f.solve" and previous.get("invalid") and row["spec"]["kind"] == "proposal":
                recheck_proposal(journal, key, previous, result, rejected_sha256)
            elif step == "f.review" and (previous.get("invalid") or previous.get("normalization")):
                recheck_review(journal, key, previous, result)
            else:
                require(result["receipt"] == previous["receipt"] and previous.get("answer") == result["answer"]
                        and "answer" in previous, "manual reconciliation required")
        else:
            if resume_unsent:
                job = check_unsent(db, engine, home, old, task, step, previous, sha(msg), archived in row["events"])
            elif retry_empty:
                require(old and old["state"] == "advisory" and previous and previous.get("invalid")
                        and archived not in row["events"], "no eligible empty reply")
                job = old["id"]
                call, = db.execute("SELECT * FROM calls WHERE job=?", (job,))
                rejected = home / "jobs" / str(job) / f"rejected-{call['id']}.txt"
                require(call["state"] == "metered" and call["total"] is not None
                        and call["stage"] == stage and previous["native"]["job"] == job
                        and previous["digest"] == sha(msg) and stage not in engine.outputs(db, job)
                        and previous["receipt"]["id"] == f"{campaign}/job/{job}/call/{call['id']}"
                        and rejected.is_file() and rejected.stat().st_size == 0
                        and engine.MAX_ATTEMPTS >= 2, "not a metered zero-byte response")
            else:
                require(not old and not previous, "duplicate, use reconciliation only")
            provider.credential()
            cfg = engine.status(db)
            require(not cfg["stopped"] and cfg["spent"] == cfg["actual"] and cfg["held"] == cfg["reserved"],
                    "campaign unavailable")
            require(not db.execute("SELECT 1 FROM calls WHERE state='sending'").fetchone(), "active delivery")
            body = provider.payload(msg, min(max_output, cfg["max_output"]))
            reserve = provider.reserve(body)
            remaining = cfg["budget"] - cfg["spent"] - cfg["held"]
            require(reserve <= min(remaining, 14000), "reserve exceeds cap")
            # Advisory records never enter the product queue or claim its ready state.
            if retry_empty:
                # Archive the known empty attempt. Its tokens remain in both accounting views.
                with journal.transaction() as data:
                    events = data[key]["events"]
                    require(events.get(step) == previous and archived not in events, "changed attempt")
                    events[archived] = events.pop(step)
                stage += "2"
            elif not resume_unsent:
                with db:
                    job = db.execute("""INSERT INTO jobs(profile,topic,lo,hi,state,note)
                                    VALUES('dual_advice',?,0,0,'advisory',?)""",
                                 (topic, task + " " + step)).lastrowid

            def native_call(**request):
                require(request["digest"] == sha(msg) and request["job"] == job, "changed handoff")
                call = engine.claim(db, job, stage, body)
                require(call is not None, "ff refused the reserve")
                print(encode(dict(pid=os.getpid(), job=job, call=call, stage=stage, reserved=reserve)), flush=True)
                # Native collect meters the response and records unknown usage on transport failure.
                with concurrent.futures.ThreadPoolExecutor(1) as pool:
                    future = pool.submit(provider.invoke, body)
                    engine.collect(db, home, future, (call, job, stage))
                    if not future.exception():
                        reply = future.result()
                        if isinstance(reply, dict) and reply.get("choices") and isinstance(reply["choices"][0], dict):
                            reason = reply["choices"][0].get("finish_reason")
                            print(encode({"expected_model": reply.get("model") in (FABLE, "fable-5.2"),
                                          "finish": reason if reason in ("stop", "length", "content_filter",
                                                                         "tool_calls") else "other"}))
                return result_for(db, engine, home, job, stage, sha(msg), os.getpid())

            bind(journal, key, step, job=job, campaign=campaign, model=provider.MODEL,
                 prepaid=prepaid, fallback=False, duplicate_checked=True, reserve_tokens=reserve,
                 remaining_tokens=remaining, send_once=native_call, unsent=previous if resume_unsent else None)
        with db:
            db.execute("UPDATE jobs SET state='advised' WHERE id=? AND state='advisory' AND profile='dual_advice'",
                       (job,))
        call = db.execute("SELECT id,prompt,completion,total FROM calls WHERE job=? AND stage=?", (job, stage)).fetchone()
        return {"job": job, "stage": stage, "usage": dict(call), "campaign": engine.status(db)}


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ff", type=Path)
    parser.add_argument("state", type=Path)
    parser.add_argument("key")
    parser.add_argument("step", choices=("f.solve", "f.review"))
    parser.add_argument("--max-output", type=int, default=2300)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--prepaid", action="store_true")
    mode.add_argument("--reconcile", action="store_true")
    parser.add_argument("--retry-empty", action="store_true", help="once, metered zero bytes only")
    parser.add_argument("--resume-unsent", action="store_true", help="recover a job before its first ff reserve")
    parser.add_argument("--rejected-sha256", help="pinned canonical digest for legacy rejected proposals only")
    print(encode(run_stage(**vars(parser.parse_args()))))


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("STOP", type(exc).__name__, "Inspect ff status, job and receipts. Do not resend.", file=sys.stderr)
        sys.exit(2)
