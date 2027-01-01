#!/usr/bin/env python3
"""Per-stage bridge for installed Fable First and an explicitly requested Codex review."""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from ledger import Journal, pilot_spec, valid_name
from policy import ASTRA, MODES, REASONS, encode, require, sha


def audit(ff, campaign):
    """Inspect native help, not a live request. Do not expose stdout, paths or credentials."""
    require(valid_name(campaign), "bad campaign")
    ff = Path(ff).resolve()
    report = {"campaign": campaign, "installed": ff.is_file() and os.access(ff, os.X_OK),
              "provider_confirmed": False, "codex_cli": bool(shutil.which("codex"))}
    if not report["installed"]:
        return report
    report["free_mib"] = shutil.disk_usage(ff.parent).free // 1048576
    result = subprocess.run([str(ff), campaign, "--help"], cwd=ff.parent, capture_output=True, timeout=15)
    text = result.stdout.decode(errors="replace")
    report.update(help_exit=result.returncode, help_digest=sha(text),
                  commands=sorted(set(re.findall(r"\b(status|enqueue|run|resume|publish|review|stats)\b", text))))
    return report


def read_json(path):
    data = Path(path).read_bytes()
    require(len(data) <= 32000, "oversized handoff")
    return json.loads(data)


def codex_events(lines, packet, pid):
    # Ignore intermediate messages. No estimate if subscription cost isn't provided.
    events = [json.loads(line) for line in lines.splitlines() if line.strip()]
    require(not any(e["type"] in ("error", "turn.failed") for e in events), "failed turn")
    thread, = [e["thread_id"] for e in events if e["type"] == "thread.started"]
    usage, = [e["usage"] for e in events if e["type"] == "turn.completed"]
    messages = [e["item"]["text"] for e in events
                if e["type"] == "item.completed" and e["item"]["type"] == "agent_message"]
    receipt = dict(model=ASTRA, id=thread, source="codex-cli", digest=packet["digest"], pid=pid,
                   input=usage.get("input_tokens"), output=usage.get("output_tokens"), usd_micros=None)
    try:
        answer = json.loads(messages[-1])
    except (IndexError, ValueError):
        answer = None  # account even for unusable results
    return receipt, answer


def codex(journal, key, stage):
    require(stage in ("a.solve", "a.review"), "Codex can take only Astra stages")
    executable = shutil.which("codex")
    require(executable, "no Codex CLI, use the Codex handoff")
    # No platform API keys, no custom provider, no fallback to another model.
    env = {k: v for k, v in os.environ.items() if k in ("HOME", "CODEX_HOME", "PATH", "LANG", "TMPDIR")}
    with tempfile.TemporaryDirectory() as directory:
        auth = subprocess.run([executable, "login", "status"], cwd=directory, env=env, timeout=12,
                              text=True, capture_output=True)
        require(auth.returncode == 0 and "Logged in using ChatGPT" in auth.stdout + auth.stderr,
                "requires existing ChatGPT session")
        p = journal.claim(key, stage)
        cmd = [executable, "exec", "--ignore-user-config", "--ephemeral", "--skip-git-repo-check",
               "-s", "read-only", "-m", ASTRA, "-c", 'model_reasoning_effort="low"', "--json", "-"]
        with subprocess.Popen(cmd, cwd=directory, env=env, text=True, stdin=subprocess.PIPE,
                              stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as proc:
            try:
                stdout, _ = proc.communicate(p["prompt"], timeout=150)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.communicate()
                raise
            require(proc.returncode == 0, "Codex did not finish, reconcile before any further action")
            journal.record(key, stage, *codex_events(stdout, p, proc.pid))


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--state", type=Path, help="one shared, private directory outside Git")
    subs = parser.add_subparsers(dest="action", required=True)
    a = subs.add_parser("audit")
    a.add_argument("ff")
    a.add_argument("campaign")
    a = subs.add_parser("pilot")
    a.add_argument("--mode", choices=MODES, default="fable-first")
    a.add_argument("--reason", choices=sorted(REASONS))
    subs.add_parser("register").add_argument("spec")
    subs.add_parser("costs").add_argument("campaign")
    a = subs.add_parser("escalate")
    a.add_argument("key")
    a.add_argument("reason", choices=sorted(REASONS))
    for action in ("claim", "record", "measure", "report", "codex", "show"):
        a = subs.add_parser(action)
        a.add_argument("key")
        if action != "report":
            a.add_argument("stage")
        if action in ("record", "measure"):
            a.add_argument("file")
    args = parser.parse_args()
    if args.action == "audit":
        return audit(args.ff, args.campaign)
    require(args.state, "provide --state")
    journal = Journal(args.state)
    if args.action == "pilot":
        return journal.register(pilot_spec(args.mode, args.reason))
    if args.action == "register":
        return journal.register(read_json(args.spec))
    if args.action == "costs":
        return journal.costs(args.campaign)
    if args.action == "escalate":
        journal.escalate(args.key, args.reason)
    if args.action == "claim":
        return journal.claim(args.key, args.stage)
    if args.action == "show":
        with journal.transaction() as data:
            return data[args.key]["events"][args.stage]["answer"]
    if args.action == "record":
        obj = read_json(args.file)
        journal.record(args.key, args.stage, obj["receipt"], obj["answer"])
    if args.action == "measure":
        journal.measure(args.key, args.stage, read_json(args.file))
    if args.action == "codex":
        codex(journal, args.key, args.stage)
    return journal.report(args.key)


if __name__ == "__main__":
    try:
        print(encode(main()))
    except (OSError, ValueError, TypeError, KeyError, subprocess.SubprocessError) as exc:
        # An exception may contain provider content or private paths.
        print("Stopped:", type(exc).__name__, "— check state and receipts before proceeding.", file=sys.stderr)
        sys.exit(2)
