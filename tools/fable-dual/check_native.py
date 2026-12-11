"""Offline test of the actual pinned ff runtime. Only the transport is simulated."""
import contextlib
import fcntl
import os
from pathlib import Path
import sys
import tempfile
from unittest.mock import patch

from dual_advice import installed, run_stage
from ledger import Journal, pilot_spec
from policy import FABLE, encode, require
from test_dual import F, REVIEW, A, receipt


def must_refuse(fn, *args, **kwargs):
    try:
        fn(*args, **kwargs)
    except ValueError:
        return
    raise AssertionError("unexpected dispatch or reconciliation")


def interrupts(ff, home, state, engine, provider, journal, reply):
    """Stop before JSON claim, before SQLite claim and just after SQLite claim."""
    for kind in ("before-journal", "before-reserve", "after-reserve"):
        key = journal.register(dict(pilot_spec(), kind="proposal", key=kind, task=kind))
        params = (ff, state, key, "f.solve")
        real_claim = engine.claim

        def stop_at_claim(*args):
            if kind == "after-reserve":
                call = real_claim(*args)
                require(type(call) is int, "ff changed call ID contract")
                # A proposed access call["id"] is incompatible with this driver.
                try:
                    call["id"]
                except TypeError:
                    pass
                else:
                    raise AssertionError("unexpected mapping instead of an integer")
            raise InterruptedError()

        failure = (patch.object(Journal, "claim", side_effect=InterruptedError) if kind == "before-journal"
                   else patch.object(engine, "claim", side_effect=stop_at_claim))
        with patch.object(provider, "credential", return_value="fixture"), \
                patch.object(provider, "invoke", return_value=reply) as send:
            with failure:
                try:
                    run_stage(*params, prepaid=True)
                except InterruptedError:
                    pass
                else:
                    raise AssertionError("missed interruption")
            require(not send.called, "unexpected provider call")
            with contextlib.closing(engine.connect(home)) as db:
                job, = db.execute("SELECT id FROM jobs WHERE note=?", (kind + " f.solve",)).fetchone()
            must_refuse(run_stage, *params, prepaid=True)
            if kind == "after-reserve":
                must_refuse(run_stage, *params, prepaid=True, resume_unsent=True)
                require(not send.called, "resent an ambiguous call")
                with contextlib.closing(engine.connect(home)) as db:
                    require(db.execute("SELECT state FROM calls WHERE job=?", (job,)).fetchone()[0] == "sending",
                            "changed existing call")
                    engine.recover(db)
                must_refuse(run_stage, *params, prepaid=True, resume_unsent=True)
                require(not send.called, "resent a quarantined call")
            else:
                result = run_stage(*params, prepaid=True, resume_unsent=True)
                require(result["job"] == job and send.call_count == 1, "duplicate job or send")
                must_refuse(run_stage, *params, prepaid=True, resume_unsent=True)
                require(send.call_count == 1, "sent a second time")
                event = journal.report(key)["events"]["f.solve"]
                require(bool(event.get("before_reservation")) == (kind == "before-reserve"), "lost claim")
    print("FF_CRASH_WINDOWS_OK")


def test(ff):
    engine, provider = installed(ff)
    with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, {"FABLE_STATE_ROOT": tmp}):
        home = Path(tmp) / "campaigns" / "book-reader-experience"
        state = Path(tmp) / "audit"
        engine.init(home, 50000)
        with contextlib.closing(engine.connect(home)) as db, db:
            db.execute("INSERT INTO jobs(profile,topic,lo,hi) VALUES('roots','sin-zero',0,3)")
            engine.store_output(db, home, 1, "plan", "old checkpoint")
        journal = Journal(state)
        key = journal.register(pilot_spec("dual", "owner-request"))
        p = journal.claim(key, "a.solve")
        journal.record(key, "a.solve", receipt(p), A)
        replies = [dict(model=FABLE, id="fixture", usage=dict(prompt_tokens=77, completion_tokens=15,
                        total_tokens=92), choices=[dict(message=dict(content=encode(answer)))])
                   for answer in (F, dict(REVIEW, case=["#", "true", "choice"]))]
        with patch.object(provider, "credential", return_value="fixture"), \
                patch.object(provider, "invoke", side_effect=replies) as send:
            for step in ("f.solve", "f.review"):
                try:
                    result = run_stage(ff, state, key, step, prepaid=True)
                except ValueError:
                    require(step == "f.review" and journal.report(key)["models"][FABLE]["invalid"] == 1,
                            "unexpected rejection")
                    result = run_stage(ff, state, key, step, reconcile=True)
                    require(journal.report(key)["events"][step]["initial_rejection"], "lost rejection history")
                again = run_stage(ff, state, key, step, reconcile=True)
                require(result == again, "reconciliation changed data")
                try:
                    run_stage(ff, state, key, step, prepaid=True)
                except ValueError:
                    pass
                else:
                    raise AssertionError("duplicate accepted")
            require(send.call_count == 2, "duplicate request")
            require(journal.report(key)["models"][FABLE]["completed"] == 2, "incomplete reconciliation")
            raw = home / "jobs" / str(result["job"]) / "di_review.txt"
            require(raw.read_text() == replies[-1]["choices"][0]["message"]["content"], "changed source")
            raw.write_text(raw.read_text().replace("fixture", "altered"))
            try:
                run_stage(ff, state, key, "f.review", reconcile=True)
            except ValueError:
                pass
            else:
                raise AssertionError("altered checkpoint accepted")
        with contextlib.closing(engine.connect(home)) as db:
            status = engine.status(db)
            require(status["jobs"] == {"advised": 2, "queued": 1}, "job collision")
            require(status["actual"] == status["spent"] == 184 and status["held"] == 0, "meter mismatch")
            require((home / engine.outputs(db, 1)["plan"]).read_text() == "old checkpoint", "lost checkpoint")
        empty_key = journal.register(dict(pilot_spec(), kind="proposal", key="second", task="second fixture"))
        response = {"usage": {"prompt_tokens": 50, "completion_tokens": 1, "total_tokens": 51},
                    "model": FABLE, "choices": [{"message": {"content": ""}}]}
        valid = {"usage": response["usage"], "model": FABLE, "choices": [{"message": {"content":
                 encode(dict(proposal="test", code="code", teaching="cue"))}}]}
        with patch.object(provider, "credential", return_value="fixture"), \
                patch.object(provider, "invoke", side_effect=[response, valid]) as send:
            for retry, success in ((False, False), (True, True), (True, False)):
                try:
                    run_stage(ff, state, empty_key, "f.solve", prepaid=True, retry_empty=retry)
                except ValueError:
                    require(not success, "could not repair empty reply")
                else:
                    require(success, "unexpected completion")
            require(send.call_count == 2, "incorrect retry count")
            run_stage(ff, state, empty_key, "f.solve", reconcile=True)
            report = journal.report(empty_key)
            require(not report["reconcile"] and report["models"][FABLE]["input"] == 100, "lost usage")
        # Two metered empty replies do not unlock another solution.
        # The only remaining allowed request is a review of existing peer work.
        pair = journal.register(dict(pilot_spec("dual", "owner-request"), kind="proposal",
                                     key="third", task="third fixture"))
        p = journal.claim(pair, "a.solve")
        from test_dual import PROPOSAL
        journal.record(pair, "a.solve", dict(receipt(p), id="fixture/third"), PROPOSAL)
        reviewed = dict(valid, choices=[dict(message=dict(content=encode(REVIEW)))])
        with patch.object(provider, "credential", return_value="fixture"), \
                patch.object(provider, "invoke", side_effect=[response, response, reviewed]) as send:
            for retry in (False, True, True):
                try:
                    run_stage(ff, state, pair, "f.solve", prepaid=True, retry_empty=retry)
                except ValueError:
                    pass
                else:
                    raise AssertionError("empty output accepted")
            require(send.call_count == 2, "unbounded attempts")
            run_stage(ff, state, pair, "f.review", prepaid=True)
            require(journal.report(pair)["status"] == "partial", "false full success")
            require(not journal.report(pair)["available"], "unavailable step proposed")
            failed = False
            try:
                journal.claim(pair, "a.review")
            except ValueError:
                failed = True
            require(failed, "missing solution unlocked a paid Astra review")
        # Simulate contention and an ambiguous delivery in the disposable database only.
        unknown = journal.register(dict(pilot_spec(), kind="proposal", key="fourth", task="fourth fixture"))
        with patch.object(provider, "credential", return_value="fixture"), \
                patch.object(provider, "invoke", side_effect=TimeoutError) as send:
            with (home / "scheduler.lock").open("a") as lock:
                fcntl.flock(lock, fcntl.LOCK_EX)
                try:
                    run_stage(ff, state, unknown, "f.solve", prepaid=True)
                except BlockingIOError:
                    pass
                else:
                    raise AssertionError("active scheduler lock ignored")
                require(not journal.report(unknown)["events"] and not send.called, "claimed under lock")
            for options in (dict(prepaid=True), dict(reconcile=True), dict(prepaid=True, retry_empty=True),
                            dict(prepaid=True)):
                try:
                    run_stage(ff, state, unknown, "f.solve", **options)
                except ValueError:
                    pass
                else:
                    raise AssertionError("unconfirmed request accepted")
            require(send.call_count == 1, "ambiguous delivery repeated")
            require(journal.report(unknown)["reconcile"] == ["f.solve"], "lost pending claim")
            with contextlib.closing(engine.connect(home)) as db:
                status = engine.status(db)
                require(status["stopped"] and status["held"] > 0 and status["unknown_calls"] == 1,
                        "unknown delivery not quarantined")
                require(status["jobs"].get("queued") == 1, "original queue lost")
        # Keep the separate unknown-delivery fixture quarantined. Use a fresh
        # disposable home to inject interrupts into the native transaction.
        with tempfile.TemporaryDirectory() as root, patch.dict(os.environ, {"FABLE_STATE_ROOT": root}):
            isolated = Path(root) / "campaigns" / home.name
            engine.init(isolated, 50000)
            audit = Path(root) / "audit"
            interrupts(ff, isolated, audit, engine, provider, Journal(audit), valid)
        print("FF_NATIVE_OFFLINE_OK")


if __name__ == "__main__":
    test(Path(sys.argv[1]))
