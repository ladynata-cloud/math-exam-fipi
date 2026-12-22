#!/usr/bin/env python3
"""Fable First command line, designed for Linux / Codespaces."""
import argparse
import contextlib
import json
import os
import sys
import subprocess
from pathlib import Path

import engine
import provider
import project
import publish


def enqueue_many(db, rows):
    if not isinstance(rows, list) or not 1 <= len(rows) <= 10000:
        raise ValueError("batch must contain 1..10000 jobs")
    with db:
        for row in rows:
            if not isinstance(row, dict) or set(row) != {"profile", "topic", "lo", "hi"}:
                raise ValueError("job fields: profile, topic, lo, hi")
            name, topic, lo, hi = (row[k] for k in ("profile", "topic", "lo", "hi"))
            engine.profile(name).validate_params(topic, lo, hi)
            db.execute("INSERT OR IGNORE INTO jobs(profile,topic,lo,hi) VALUES(?,?,?,?)",
                       (name, topic, lo, hi))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--home", required=True, type=Path, help="private campaign directory outside checkout")
    subs = parser.add_subparsers(dest="action", required=True)
    create = subs.add_parser("init")
    create.add_argument("--budget", type=int, required=True)
    create.add_argument("--max-output", type=int, default=provider.MAX_OUTPUT)
    enqueue = subs.add_parser("enqueue")
    enqueue.add_argument("--profile", default="roots")
    enqueue.add_argument("--topic", required=True)
    enqueue.add_argument("--lo", type=int, required=True)
    enqueue.add_argument("--hi", type=int, required=True)
    pack = subs.add_parser("enqueue-project")
    pack.add_argument("manifest", type=Path)
    pack.add_argument("--image", help="trusted local verifier image ID")
    subs.add_parser("enqueue-batch").add_argument("manifest", type=Path)
    subs.add_parser("job").add_argument("id", type=int)
    subs.add_parser("run").add_argument("--workers", type=int, default=2)
    for name in ("status", "stop", "resume"):
        subs.add_parser(name)
    subs.add_parser("recheck-qa").add_argument("job", type=int)
    subs.add_parser("retry-uncertain").add_argument("job", type=int)
    subs.add_parser("publish").add_argument("job", type=int)
    args = parser.parse_args()
    os.umask(0o077)
    home = args.home.expanduser().resolve()
    checkout = Path(__file__).resolve().parents[2]
    if home == checkout or checkout in home.parents:
        raise ValueError("choose a private directory outside the checkout")
    if args.action == "init":
        engine.init(home, args.budget, args.max_output)
    with contextlib.closing(engine.connect(home)) as db:
        if args.action == "enqueue":
            enqueue_many(db, [dict(profile=args.profile, topic=args.topic, lo=args.lo, hi=args.hi)])
        elif args.action == "enqueue-project":
            identity = project.install(home,args.manifest,args.image)
            image = project.Project(home,identity).spec["verifier_image"]
            actual = subprocess.check_output(["docker","image","inspect","--format","{{.Id}}",image], text=True)
            if actual.strip() != image:
                raise ValueError("local verifier image unavailable")
            with db:
                db.execute("INSERT OR IGNORE INTO jobs(profile,topic,lo,hi) VALUES('project',?,0,0)", (identity,))
        elif args.action == "enqueue-batch":
            enqueue_many(db, json.loads(args.manifest.read_text()))
        elif args.action == "job":
            row = db.execute("SELECT * FROM jobs WHERE id=?", (args.id,)).fetchone()
            if not row:
                raise ValueError("job not found")
            calls = db.execute("SELECT stage,state,prompt,completion,total FROM calls WHERE job=? ORDER BY id", (args.id,))
            print(json.dumps({"job":dict(row), "calls":[dict(c) for c in calls]}, ensure_ascii=False))
            return 0
        elif args.action == "run":
            provider.credential()
            engine.run(db, home, args.workers)
        elif args.action in ("stop", "resume"):
            with db:
                if args.action == "resume":
                    db.execute("BEGIN IMMEDIATE")
                    if db.execute("SELECT 1 FROM calls WHERE state='sending'").fetchone():
                        raise ValueError("finish or recover in-flight calls with run first")
                    # An ambiguous job remains quarantined; its reservation is never released.
                db.execute("UPDATE config SET stopped=?", (int(args.action == "stop"),))
        elif args.action == "recheck-qa":
            engine.recheck_qa(db, home, args.job)
        elif args.action == "retry-uncertain":
            with db:
                db.execute("BEGIN IMMEDIATE")
                row = db.execute("SELECT state FROM jobs WHERE id=?", (args.job,)).fetchone()
                if not row or row[0] != "uncertain":
                    raise ValueError("expected an uncertain job")
                for stage, count in db.execute("SELECT stage,count(*) FROM calls WHERE job=? GROUP BY stage", (args.job,)):
                    if stage not in engine.outputs(db,args.job) and count >= engine.MAX_ATTEMPTS:
                        raise ValueError("stage retry limit reached")
                db.execute("UPDATE jobs SET state='queued',note='owner acknowledged possible duplicate charge' WHERE id=?", (args.job,))
        elif args.action == "publish":
            print(publish.publish(db, home, args.job))
        result = engine.status(db)
        print(json.dumps(result, ensure_ascii=False))
        if args.action == "run" and (result["stopped"] or set(result["jobs"]) - {"ready"}):
            return 2
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(130)
    except Exception as exc:
        # Only internal diagnostics reach the terminal; provider bodies are never echoed.
        print(f"{type(exc).__name__}: {exc}", file=sys.stderr)
        sys.exit(1)
