"""Offline Chromium comparison on the pinned first lesson. No model tools, network or repo writes."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import os
import subprocess
import shutil

from ledger import Journal
from policy import decision, encode, packet, require, sha, validate

HERE = Path(__file__).resolve().parent
SRC = "percentages/percent-meaning.html"
ROOT = "/trainers/oge-basics/"
ORIGINAL = "Больше 100% целого быть не может: 100% — это уже всё."
FILES = {
    SRC: "bbfdbf15116cc4cf03080c59eafd12298e9d4c99",
    "learning-loader.js": "2bf36da51db3c6947bab4ee812c4e13097b8df3e",
    "basics-help.js": "8fbb24d2e5eb6fe546c472eacb76f9f24cf37285",
    "basics-help.css": "e812ba6ad385c88ab9a9edc12ee1926465638884",
    "basics-standalone.js": "5310bbb8c736281bad31b014d4e584862379d315",
    "basics-standalone.css": "685341b35fb0bf45b292a5fda579836ed0c9adc8",
    "percentages/index.html": "e1de03c4065c7ccce495b3f462ee6d3707e34777",
    "@entry": "6eeedd08df0fea05e58e59e2ce94a049ccb29a0f",
}


def pinned(site):
    result = {}
    for path, digest in FILES.items():
        source = site.parents[1] / "books/oge-live/42/index.html" if path == "@entry" else site / path
        raw = source.read_bytes()
        require(hashlib.sha1(b"blob %d\0" % len(raw) + raw).hexdigest() == digest, "changed file " + path)
        result[path] = raw.decode()
    require(result[SRC].count("2:'" + ORIGINAL + "'") == 1, "wrong source")
    return result


def grade_text(text):
    # This is only the mechanical part of the rubric. Semantic correctness needs independent review.
    require(isinstance(text, str) and 0 < len(text) <= 150, "hint length")
    require(re.fullmatch(r"[А-Яа-яЁё0-9 %.,:;!?()=×·*/+—–−\-→\u00a0]+", text), "plain Russian text required")
    counts = re.findall(r"\d+%?", text.replace(" %", "%").replace("\u00a0%", "%"))
    require({"30", "90", "100%", "300%"}.issubset(counts), "missing numbers")
    explicit = bool(re.search(r"\b(?:класс[а-я]*|цел[а-я]+|все|весь)\b", text.lower()))
    multiplier = bool(re.search(r"\b(?:три|втрое|тройн[а-я]+)\b|\b3\s*раз|"
                                r"\b30\s*[·×*]\s*3\b|\b3\s*[·×*]\s*30\b", text.lower()))
    return 80 + 10 * explicit + 5 * multiplier + 5 * (len(text) <= 110)


def verify_page(files, text, executable):
    content = files[SRC]
    if text != ORIGINAL:
        grade_text(text)
        content = content.replace("2:'" + ORIGINAL + "'", "2:" + json.dumps(text))
    data = dict(files={**files, SRC: content}, page=SRC, root=ROOT, hint=text, executable=executable)
    env = {k: os.environ[k] for k in ("LANG", "HOME", "PATH", "NODE_PATH") if k in os.environ}
    result = subprocess.run(["node", str(HERE / "whole42.cjs")], env=env, text=True, timeout=90,
                            input=encode(data), stdout=subprocess.PIPE, check=True)
    return json.loads(result.stdout)


def reviewed():
    """Only the independently reviewed pair with a checked mathematical explanation may be scored."""
    spec = json.loads((HERE / "whole42.json").read_text())
    answers = json.loads((HERE / "whole42-answers.json").read_text())
    require(sha(encode(spec)) == "a15fdf92ad33b9cced30a365db86b1cc5d902a346f751a05bb4fb888d407a001"
            and sha(encode(answers)) == "ac0f23b9aa87e54b0ba28f1cbbe769a26ef580baf64b839491abd283e8f04128",
            "new inputs need fresh semantic review")
    for step, answer in answers.items():
        validate(spec["kind"], step, answer)
        if step.endswith(".review"):
            require(answer["verdict"] == "pass", "peer veto")
    return spec, answers


def menu_evidence(spec, answer, report):
    """Check only the learner-facing route. This does not grade other model prose."""
    require(spec["mode"] == "fable-first" and spec["reason"] is None
            and sha(packet(spec, "f.solve", {})) == "2f2e42a2c897dcfd26d9277ea32427fb4671885f9e7bd9217b78fa737481fd99",
            "changed route task")
    require(sha(encode(answer)) == "d96795b6227624483d220da6cce435d4073bef0eff945b592145a5cb682e7849",
            "different route answer")
    labels = re.findall("«([^»]+)»", answer["proposal"])
    require(len(labels) == 5 and len(answer["proposal"]) <= 240, "route format")
    require([r["width"] for r in report["checks"]] == [360, 1280] and
            all(r["labels"] == labels for r in report["checks"]), "wrong navigation order")
    return dict(base=spec["base"], candidate=sha(encode(answer)), required_pass=True, score=100,
                source="whole42.py / Chromium " + report["chromium"] + " / 5 route labels on 2 viewports")


def record_once(journal, key, step, proof):
    old = journal.report(key)["measurements"].get(step)
    if old is None:
        journal.measure(key, step, proof)
    else:
        require(old == proof, "conflicting measurements")


def compare(site, executable, state=None):
    spec, answers = reviewed()
    files = pinned(site)
    key = spec["campaign"] + "/" + spec["key"]
    if state:
        journal = Journal(state)
        with journal.transaction() as rows:
            row = rows[key]
            require(row["spec"] == spec and journal.answers(row) == answers, "journal mismatch")
            for step, value in answers.items():
                event = row["events"][step]
                require(event["candidate"] == sha(encode(value))
                        and event["receipt"]["digest"] == sha(packet(spec, step, answers)), "stale receipt")
    tests = {"original": verify_page(files, ORIGINAL, executable)}
    evidence = {}
    for step in ("f.solve", "a.solve"):
        answer = answers[step]
        tests[step] = verify_page(files, answer["proposal"], executable)
        evidence[step] = dict(base=spec["base"], candidate=sha(encode(answer)), required_pass=True,
                              score=grade_text(answer["proposal"]),
                              source="whole42.py / Chromium " + tests[step]["chromium"] + " / 360+1280")
    result = decision(spec, answers, evidence)
    if state:
        for step, proof in evidence.items():
            record_once(journal, key, step, proof)
        require(journal.report(key)["status"] == result["status"], "different stored decision")
        menu_key = spec["campaign"] + "/oge42-menu"
        with journal.transaction() as rows:
            menu = rows.get(menu_key)
        if menu and "f.solve" in journal.answers(menu):
            require(menu["spec"]["base"] == spec["base"], "different lesson base")
            proof = menu_evidence(menu["spec"], journal.answers(menu)["f.solve"], tests["original"])
            record_once(journal, menu_key, "f.solve", proof)
    return dict(result=result, tests=tests, evidence=evidence)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, default=HERE.parents[1] / "trainers" / "oge-basics")
    parser.add_argument("--chromium", default=shutil.which("chromium") or shutil.which("google-chrome"))
    parser.add_argument("--record", type=Path, help="write evidence to the existing verified journal")
    args = parser.parse_args()
    print(encode(compare(args.site, args.chromium, args.record)))
