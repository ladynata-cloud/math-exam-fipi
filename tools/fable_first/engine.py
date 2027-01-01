"""Single scheduler, parallel Fable requests, transactional campaign accounting."""
import concurrent.futures
import contextlib
import fcntl
import json
import os
import sqlite3
import urllib.error
from pathlib import Path

import importlib
import re
import provider
import project

SCHEMA = """
CREATE TABLE config(budget INTEGER NOT NULL, max_output INTEGER NOT NULL DEFAULT 2300, stopped INTEGER DEFAULT 0, spent INTEGER DEFAULT 0, held INTEGER DEFAULT 0);
CREATE TABLE jobs(id INTEGER PRIMARY KEY, profile TEXT, topic TEXT, lo INTEGER, hi INTEGER, state TEXT DEFAULT 'queued',
                  note TEXT DEFAULT '', round INTEGER DEFAULT 0, UNIQUE(profile,topic,lo,hi));
CREATE TABLE outputs(job INTEGER, stage TEXT, path TEXT, PRIMARY KEY(job,stage));
CREATE TABLE calls(id INTEGER PRIMARY KEY, job INTEGER, stage TEXT, hold INTEGER,
                   state TEXT, prompt INTEGER, completion INTEGER, total INTEGER, receipt TEXT);
CREATE TRIGGER reserve_call AFTER INSERT ON calls BEGIN
 UPDATE config SET held=held+NEW.hold;
END;
CREATE TRIGGER settle_call AFTER UPDATE OF total ON calls WHEN OLD.total IS NULL AND NEW.total IS NOT NULL BEGIN
 UPDATE config SET held=held-NEW.hold, spent=spent+NEW.total;
END;
CREATE INDEX call_stage ON calls(job,stage);
CREATE INDEX job_state ON jobs(state,id);
"""
MAX_ATTEMPTS = 2
MAX_FIXES = 2


def connect(home):
    db = sqlite3.connect(f"file:{(home/'queue.db').as_posix()}?mode=rw", uri=True, timeout=30)
    db.row_factory = sqlite3.Row
    return db


def init(home, budget, max_output=provider.MAX_OUTPUT):
    provider.payload("", max_output)
    if not 1 <= budget <= 1_000_000_000:
        raise ValueError("budget must be 1..1000000000")
    home.mkdir(mode=0o700, parents=True, exist_ok=True)
    file = home / "queue.db"
    with file.open("xb"):
        pass
    with contextlib.closing(connect(home)) as db:
        db.execute("PRAGMA journal_mode=WAL")
        db.executescript(SCHEMA)
        db.execute("INSERT INTO config(budget,max_output) VALUES(?,?)", (budget,max_output))
        db.commit()


def status(db):
    cfg = db.execute("SELECT * FROM config").fetchone()
    ledger = db.execute("""SELECT count(*) calls, coalesce(sum(total),0) actual,
        coalesce(sum(prompt),0) prompt, coalesce(sum(completion),0) completion,
        coalesce(sum(CASE WHEN total IS NULL THEN hold ELSE 0 END),0) reserved,
        count(CASE WHEN state='unknown' THEN 1 END) unknown_calls FROM calls""").fetchone()
    return dict(**dict(cfg), **dict(ledger), jobs=dict(db.execute("SELECT state,count(*) FROM jobs GROUP BY state")))


def put(path, data):
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    temp = path.with_suffix(".tmp")
    with temp.open("w") as out:
        out.write(data)
        out.flush()
        os.fsync(out.fileno())
    temp.replace(path)


def read_json(text):
    source = text.strip()
    if source.startswith("```") and source.endswith("```"):
        source = source.split("\n", 1)[-1][:-3]
    obj = json.loads(source)
    if not isinstance(obj, dict):
        raise ValueError("expected JSON object")
    return obj


def profile(name):
    if not re.fullmatch(r"[a-z][a-z0-9_]{0,40}", name):
        raise ValueError("invalid profile")
    return importlib.import_module("profiles." + name)


def job_profile(row, home):
    if row["profile"] == "project":
        return project.Project(home, row["topic"])
    return profile(row["profile"])


def checked_files(pilot, data, qa, row):
    if hasattr(pilot, "checked_files"):
        return pilot.checked_files(data, qa, row["topic"], row["lo"], row["hi"])
    return {"index.html":pilot.checked_page(data, qa, row["topic"], row["lo"], row["hi"])}


def artifact_path(home, row, name):
    root = home/"jobs"/str(row["id"])
    if row["profile"] == "project":
        root = root/"candidate"
    return root/project.safe_path(name)


def stages(pilot, round_no):
    code = "code" if not round_no else f"fix{round_no}"
    review = f"review{round_no}"
    previous = "code" if round_no == 1 else f"fix{round_no-1}"
    deps = {stage: pilot.DEPS[stage] for stage in ("plan", "method", "qa", "code")}
    if round_no:
        deps[code] = (previous, f"feedback{round_no-1}", "method", "qa")
    deps[review] = (code, "method", "qa")
    return deps, code, review


def role(stage):
    return stage.rstrip("0123456789")


def outputs(db, job):
    return dict(db.execute("SELECT stage,path FROM outputs WHERE job=?", (job,)))


def store_output(db, home, job, stage, text):
    rel = f"jobs/{job}/{stage}.txt"
    put(home/rel, text)
    db.execute("INSERT OR REPLACE INTO outputs VALUES(?,?,?)", (job, stage, rel))


def claim(db, job, stage, body):
    hold = provider.reserve(body)
    with db:
        db.execute("BEGIN IMMEDIATE")
        ledger = db.execute("SELECT * FROM config").fetchone()
        if ledger["stopped"]:
            return
        if ledger["spent"] + ledger["held"] + hold > ledger["budget"]:
            return
        return db.execute("INSERT INTO calls(job,stage,hold,state) VALUES(?,?,?,'sending')",
                          (job, stage, hold)).lastrowid


def stop_unknown(db, call, job, note):
    with db:
        db.execute("UPDATE calls SET state='unknown' WHERE id=?", (call,))
        db.execute("UPDATE config SET stopped=1")
        db.execute("UPDATE jobs SET state='uncertain',note=? WHERE id=?", (note,job))


def fail_attempt(db, job, stage, note):
    count = db.execute("SELECT count(*) FROM calls WHERE job=? AND stage=?", (job,stage)).fetchone()[0]
    db.execute("UPDATE jobs SET state=?,note=? WHERE id=?",
               ("failed" if count >= MAX_ATTEMPTS else "queued", note, job))


def collect(db, home, future, item):
    call, job, stage = item
    pilot = job_profile(db.execute("SELECT * FROM jobs WHERE id=?", (job,)).fetchone(), home)
    try:
        reply = future.result()
        usage = provider.usage(reply)
    except urllib.error.HTTPError as error:
        # Even a rejected HTTP request has no verified usage receipt.
        stop_unknown(db, call, job, f"HTTP {error.code}, usage unknown")
        return
    except Exception as error:
        stop_unknown(db, call, job, type(error).__name__ + ", usage unknown")
        return
    with db:
        db.execute("UPDATE calls SET state='metered',prompt=?,completion=?,total=?,receipt=? WHERE id=?",
                   (*usage, str(reply.get("id",""))[:160], call))
        hold = db.execute("SELECT hold FROM calls WHERE id=?", (call,)).fetchone()[0]
        if usage[2] > hold:
            db.execute("UPDATE config SET stopped=1")
        value = None
        try:
            if reply.get("model", provider.MODEL) not in (provider.MODEL, "fable-5.2"):
                raise ValueError("unexpected provider model")
            value = reply["choices"][0]["message"]["content"]
            if not isinstance(value, str) or not value.strip() or len(value.encode()) > 512_000:
                raise ValueError("empty or oversized content")
            provider.public_text(value)
            kind = role(stage)
            if kind in ("qa", "review", "code", "fix"):
                result = read_json(value)
                if kind == "qa":
                    pilot.validate_cases(result)
                if kind == "review" and (type(result.get("pass")) is not bool or not isinstance(result.get("reason"),str)):
                    raise ValueError("invalid review")
            store_output(db, home, job, stage, value)
        except (ValueError, KeyError, TypeError, IndexError, RecursionError) as error:
            diagnostic = str(error)[:220] if type(error) is ValueError else type(error).__name__
            if isinstance(value, str) and diagnostic != "private marker in handoff":
                put(home/f"jobs/{job}/rejected-{call}.txt", value[:512_000])
            put(home/f"jobs/{job}/retry-{stage}.txt", diagnostic)
            if db.execute("SELECT state FROM jobs WHERE id=?", (job,)).fetchone()[0] == "queued":
                fail_attempt(db, job, stage, "invalid " + stage + ": " + diagnostic)


def gate(db, home, j, paths, code, review):
    def load(stage):
        return read_json((home/paths[stage]).read_text())
    pilot = job_profile(j, home)
    verdict = load(review)
    feedback = [] if verdict["pass"] else [verdict["reason"][:1500]]
    try:
        data = load(code)
        files = checked_files(pilot, data, load("qa"), j)
    except (ValueError, KeyError, TypeError, SyntaxError, RecursionError) as error:
        feedback.append("Automatic gate: " + str(error)[:350])
    with db:
        if not feedback:
            for name, value in files.items():
                put(artifact_path(home, j, name), value)
            db.execute("UPDATE jobs SET state='ready',note='math + program + chromium + review passed' WHERE id=?", (j["id"],))
        elif j["round"] >= MAX_FIXES:
            db.execute("UPDATE jobs SET state='failed',note='repair limit' WHERE id=?", (j["id"],))
        else:
            store_output(db, home, j["id"], f"feedback{j['round']}", "\n".join(feedback))
            db.execute("UPDATE jobs SET round=round+1 WHERE id=?", (j["id"],))


def recheck_qa(db, home, job):
    """Reuse a metered rejected artifact after a QA contract change; never resend it."""
    with db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT * FROM jobs WHERE id=?", (job,)).fetchone()
        if not row or row["state"] != "failed" or not row["note"].startswith("invalid qa"):
            raise ValueError("expected failed QA stage")
        pilot = job_profile(row, home)
        for attempt in db.execute("SELECT id FROM calls WHERE job=? AND stage='qa' AND state='metered' ORDER BY id DESC", (job,)):
            path = home/f"jobs/{job}/rejected-{attempt[0]}.txt"
            if not path.is_file():
                continue
            try:
                raw = provider.public_text(path.read_text())
                pilot.validate_cases(read_json(raw))
            except (ValueError, KeyError, TypeError, RecursionError):
                continue
            store_output(db, home, job, "qa", raw)
            db.execute("UPDATE jobs SET state='queued',note='locally revalidated metered QA artifact' WHERE id=?", (job,))
            return
        raise ValueError("no previously metered QA artifact passes current validation")


def recover(db):
    with db:
        if db.execute("SELECT 1 FROM calls WHERE state='sending'").fetchone():
            db.execute("UPDATE jobs SET state='uncertain',note='interrupted delivery' WHERE id IN (SELECT job FROM calls WHERE state='sending')")
            db.execute("UPDATE calls SET state='unknown' WHERE state='sending'")
            db.execute("UPDATE config SET stopped=1")


def run(db, home, concurrency, transport=provider.invoke):
    if not 1 <= concurrency <= 32:
        raise ValueError("workers must be 1..32")
    with (home/"scheduler.lock").open("a") as lock, concurrent.futures.ThreadPoolExecutor(concurrency) as pool:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        recover(db)
        cfg = db.execute("SELECT * FROM config").fetchone()
        max_output = cfg["max_output"] if "max_output" in cfg.keys() else provider.MAX_OUTPUT
        pending = {}
        while True:
            busy = {(job, stage) for _, job, stage in pending.values()}
            progressed = False
            if not db.execute("SELECT stopped FROM config").fetchone()[0]:
                for j in db.execute("SELECT * FROM jobs WHERE state='queued' ORDER BY id"):
                    if len(pending) >= concurrency:
                        break
                    paths = outputs(db, j["id"])
                    pilot = job_profile(j, home)
                    deps, code, review = stages(pilot, j["round"])
                    if review in paths:
                        gate(db, home, j, paths, code, review)
                        progressed = True
                        continue
                    for stage, required in deps.items():
                        if stage in paths or (j["id"],stage) in busy or not all(k in paths for k in required):
                            continue
                        prior = "\n".join(k+" (agent work):\n"+(home/paths[k]).read_text() for k in required)
                        prompt = "\n\n".join((pilot.brief(j["topic"], j["lo"], j["hi"]), prior,
                                               "YOUR ASSIGNMENT: " + pilot.ROLES[role(stage)]))
                        retry = home/f"jobs/{j['id']}/retry-{stage}.txt"
                        if retry.exists():
                            prompt += "\nCorrect the previous validation error: " + retry.read_text()
                        body = provider.payload(prompt, max_output)
                        call = claim(db, j["id"], stage, body)
                        if call:
                            pending[pool.submit(transport, body)] = (call, j["id"], stage)
                        if len(pending) >= concurrency:
                            break
            if pending:
                done, _ = concurrent.futures.wait(pending, return_when=concurrent.futures.FIRST_COMPLETED)
                for future in done:
                    collect(db, home, future, pending.pop(future))
            elif not progressed:
                return status(db)
