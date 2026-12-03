#!/usr/bin/env python3
"""Publish editorial exports from this batch to its dedicated existing branch."""
import argparse
import fcntl
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time

BASE = Path(__file__).resolve().parent
BRANCH = "work/fable-dec04-method-proof-diagnosis"
REF = "refs/heads/" + BRANCH
PREFIX = "docs/tasks/fable-dec04-workshop/"
MATERIAL = re.compile(r"material-\d+\.md")
OID = re.compile(r"[0-9a-f]{40,64}")
MARK = re.compile(r"<!-- checkpoint responses=(\d+) running=([01]) -->")
EXPORT = BASE / "editor-snapshot"


def git(repo, *args, data=None, index=None, fail=True):
    env = os.environ.copy()
    env.update(GIT_TERMINAL_PROMPT="0", GIT_NO_REPLACE_OBJECTS="1")
    if index:
        env["GIT_INDEX_FILE"] = str(index)
    proc = subprocess.run(["git", "-C", str(repo), *args], input=data, capture_output=True,
                          timeout=100, env=env)
    if proc.returncode and fail:
        raise RuntimeError(f"Git {args[0]} failed (exit {proc.returncode}).")
    return proc


def ref_head(repo):
    p = git(repo, "ls-remote", "--refs", "--exit-code", "origin", REF)
    entries = p.stdout.decode().splitlines()
    if len(entries) != 1:
        raise RuntimeError("Dedicated remote branch missing or ambiguous.")
    sha, name = entries[0].split()
    if not OID.fullmatch(sha) or name != REF:
        raise RuntimeError("Unexpected remote ref.")
    return sha


def export():
    process = subprocess.run([sys.executable, str(BASE / "export.py"), "--output", str(EXPORT)],
                            capture_output=True, timeout=90)
    if process.returncode:
        raise RuntimeError("Could not export private snapshot.")
    values = dict(re.findall(rb"(\w+)=(\d+)", process.stdout))
    return {k.decode(): int(v) for k,v in values.items()}


def pid_start(pid):
    try:
        # Parentheses in the process name are legal, and the final one ends column 2.
        fields = Path(f"/proc/{pid}/stat").read_text().rsplit(")", 1)[1].split()
        if fields[0] in ("Z", "X"):
            return None
        return fields[19]
    except (OSError, ValueError, IndexError):
        return None


def public_files(running, total):
    status = "Процесс выполняется." if running else "Процесс остановлен."
    report = (EXPORT / "report.md").read_text(encoding="utf-8")
    note = (f"\n## Состояние исполнения\n\n**{status}** "
            "Числа выше отражают сохранённые ответы. Здесь размещены сводка и материалы для "
            "проверки преподавателем. Исходные ответы сервиса и технический журнал хранятся отдельно.\n"
            f"\n<!-- checkpoint responses={total} running={int(running)} -->\n")
    files = {"report.md": (report + note).encode()}
    for path in EXPORT.iterdir():
        if MATERIAL.fullmatch(path.name) and not path.is_symlink() and path.is_file():
            files[path.name] = path.read_bytes()
    return files


def publish(repo, running, counts, once=False):
    total = counts["responses"]
    head = ref_head(repo)
    git(repo, "fetch", "--no-tags", "--no-write-fetch-head", "--refmap=", "origin", head)
    target = PREFIX + "report.md"
    old = git(repo, "show", head + ":" + target, fail=False)
    prev = MARK.search(old.stdout.decode("utf-8", errors="replace")) if not old.returncode else None
    if prev:
        before, was_running = int(prev.group(1)), bool(int(prev.group(2)))
        if before > total:
            raise RuntimeError("Remote receipt is ahead of local snapshot. Preserving both.")
        if running and not once and total < before + 5:
            return before, False
        if not running and not was_running and before == total and not once:
            return before, False
    if running and not total:
        return 0, False
    docs = public_files(running, total)
    # Omit the export timestamp from idempotency comparisons; nothing else is discarded.
    def stable(contents):
        return re.sub(rb"(?m)^[^\n]*\d{4}-\d{2}-\d{2}, \d{2}:\d{2} UTC\.$", b"<timestamp>", contents, count=1)
    if not old.returncode and stable(docs["report.md"]) == stable(old.stdout):
        docs["report.md"] = old.stdout
    with tempfile.TemporaryDirectory() as work:
        index = Path(work) / "index"
        git(repo, "read-tree", head, index=index)
        seen = git(repo, "ls-tree", "-r", "--name-only", "-z", head, "--", PREFIX).stdout
        for path in seen.decode().split("\0"):
            name = path.removeprefix(PREFIX)
            if path.startswith(PREFIX) and MATERIAL.fullmatch(name) and name not in docs:
                git(repo, "update-index", "--force-remove", "--", path, index=index)
        for name, body in docs.items():
            obj = git(repo, "hash-object", "-w", "--stdin", data=body).stdout.decode().strip()
            git(repo, "update-index", "--add", "--cacheinfo", f"100644,{obj},{PREFIX}{name}", index=index)
        tree = git(repo, "write-tree", index=index).stdout.decode().strip()
        old_tree = git(repo, "rev-parse", head + "^{tree}").stdout.decode().strip()
        if tree == old_tree:
            return total, False
        phase = "progress" if running else "final"
        commit = git(repo, "-c", "user.name=MathExam workshop", "-c",
                     "user.email=mathexam-workshop@users.noreply.github.com", "commit-tree", tree, "-p", head,
                     data=f"Record Fable workshop {phase} ({total} responses)\n".encode()).stdout.decode().strip()
        if ref_head(repo) != head:
            raise RuntimeError("Remote branch moved. Rebuild snapshot against updated head.")
        # Normal explicit fast-forward push. No checkout, reset, forced update or PR operation.
        git(repo, "-c", "push.followTags=false", "push", "origin", commit + ":" + REF)
    return total, True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, required=True)
    parser.add_argument("--pid-file", type=Path, required=True)
    parser.add_argument("--once", action="store_true", help="Publish one current snapshot and exit")
    parser.add_argument("--poll", type=int, default=25)
    args = parser.parse_args()
    if args.poll < 1:
        parser.error("--poll must be positive")
    os.umask(0o077)
    pid = int(args.pid_file.read_text().strip())
    if pid <= 1:
        parser.error("Unexpected runner pid")
    started = pid_start(pid)
    attempts, last = 0, None
    with (BASE / ".publisher.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            parser.exit(2, "Publisher is already running.\n")
        while True:
            running = started is not None and pid_start(pid) == started
            try:
                counts = export()
                total = counts["responses"]
                if not running or args.once or (total and (last is None or total >= last + 5)):
                    last, updated = publish(args.repo.resolve(), running, counts, args.once)
                    if updated:
                        print(f"published responses={total} ready={counts['ready']} running={int(running)}", flush=True)
                attempts = 0
                if args.once or not running:
                    return 0
            except (OSError, ValueError, RuntimeError, subprocess.TimeoutExpired) as error:
                attempts += 1
                print(f"Checkpoint failed ({type(error).__name__}): private snapshot retained.", file=sys.stderr, flush=True)
                if args.once or (not running and attempts >= 4):
                    return 1
            time.sleep(args.poll)


if __name__ == "__main__":
    sys.exit(main())
