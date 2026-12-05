"""Publish a single revalidated candidate from a temporary worktree to a draft only."""
import hashlib
import json
import subprocess
import tempfile
from pathlib import Path

import engine

REPO = "ladynata-cloud/math-exam-fipi"


def cmd(*args, cwd=None):
    return subprocess.check_output(args, cwd=cwd, text=True).strip()


def publish(db, home, job):
    row = db.execute("SELECT * FROM jobs WHERE id=? AND state='ready'", (job,)).fetchone()
    if not row:
        raise ValueError("job must pass all gates")
    profile = engine.profile(row["profile"])
    outputs = engine.outputs(db, job)
    _, code, review = engine.stages(profile, row["round"])
    def read(stage):
        return engine.read_json((home/outputs[stage]).read_text())
    if read(review).get("pass") is not True:
        raise ValueError("review gate")
    data = read(code)
    page = profile.candidate(data, read("qa"), row["topic"], row["lo"], row["hi"])
    profile.browser_check(page, data["roots"])
    if (home/f"jobs/{job}/index.html").read_text() != page:
        raise ValueError("candidate differs from tested file")
    repo = Path(cmd("git", "rev-parse", "--show-toplevel"))
    if cmd("gh", "repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner", cwd=repo) != REPO:
        raise ValueError("origin repository mismatch")
    digest = hashlib.sha256(page.encode()).hexdigest()[:16]
    branch = f"work/fable-candidate-{digest}"
    target = f"_fable_candidates/{digest}/index.html"
    cmd("git", "fetch", "origin", "main", cwd=repo)
    base = cmd("git", "rev-parse", "FETCH_HEAD", cwd=repo)
    remote = cmd("git", "ls-remote", "--heads", "origin", "refs/heads/"+branch, cwd=repo)
    if remote:
        cmd("git", "fetch", "origin", branch, cwd=repo)
        head = cmd("git", "rev-parse", "FETCH_HEAD", cwd=repo)
        actual = subprocess.check_output(["git","show",head+":"+target], cwd=repo)
        if actual != page.encode() or cmd("git","diff","--name-only", base+"..."+head,cwd=repo) != target:
            raise ValueError("existing remote candidate changed")
    else:
        with tempfile.TemporaryDirectory() as temp:
            tree = Path(temp)/"candidate"
            cmd("git", "worktree", "add", "--detach", str(tree), base, cwd=repo)
            try:
                dest = tree/target
                dest.parent.mkdir(parents=True)
                dest.write_text(page)
                cmd("git", "add", "--", target, cwd=tree)
                cmd("git", "diff", "--cached", "--check", cwd=tree)
                cmd("git", "commit", "-m", "Prepare checked Fable practice candidate", cwd=tree)
                head = cmd("git", "rev-parse", "HEAD", cwd=tree)
                cmd("git", "push", "origin", "HEAD:refs/heads/"+branch, cwd=tree)
            finally:
                cmd("git", "worktree", "remove", str(tree), cwd=repo)
    prs = json.loads(cmd("gh","pr","list","--repo",REPO,"--head",branch,"--state","all","--json","url",cwd=repo))
    if prs:
        return prs[0]["url"]
    total, calls = db.execute("SELECT sum(total),count(*) FROM calls WHERE job=?", (job,)).fetchone()
    with tempfile.NamedTemporaryFile(mode="w", suffix=".md") as message:
        message.write(f"Fable 5.2 · {row['profile']} / {row['topic']} · job {job}\n\n"
                      f"Base `{base}` · Head `{head}`\n\n"
                      f"Passed independent math oracle, program cases, Chromium interactions and agent review. "
                      f"Recorded {total} tokens in {calls} calls. Repair rounds: {row['round']}.\n\n"
                      "Candidate for owner inspection. No production navigation or deployment change requested.")
        message.flush()
        return cmd("gh","pr","create","--draft","--base","main","--head",branch,"--repo",REPO,
                   "--title","Fable · проверенный кандидат MathExam","--body-file",message.name,cwd=repo)
