"""Offline replay of archived work, two Codex outputs and a metered ff review."""
import argparse
import hashlib
import json
from html.parser import HTMLParser
from pathlib import Path

from ledger import Journal, pilot_spec
from policy import ASTRA, FABLE, HERE, PILOT, encode, grade, normalize_review, require, sha, validate

ROOT = HERE.parents[1]


class Labels(HTMLParser):
    def __init__(self, tag):
        super().__init__()
        self.tag, self.current, self.labels = tag, None, []

    def handle_starttag(self, tag, attrs):
        if tag == self.tag:
            self.current = []

    def handle_data(self, data):
        if self.current is not None:
            self.current.append(data)

    def handle_endtag(self, tag):
        if tag == self.tag and self.current is not None:
            self.labels.append("".join(self.current).strip())
            self.current = None


def job8(file):
    """Import only this frozen artifact. No fabricated fresh job, usage or individual price."""
    raw = Path(file).read_bytes()
    require(hashlib.sha256(raw).hexdigest() == "e4d06fd95323848564943ecb446bc74d9b87d83f1d34103df2d8782fabcd1fa0",
            "wrong historical input")
    items = json.loads(raw)
    require(len(items) == 6, "wrong scope")
    row, = [item for item in items if item["id"] == "42"]
    return row


def labels():
    buttons = Labels("a")
    buttons.feed((ROOT / "books/oge-live/42/index.html").read_text())
    titles = Labels("h3")
    text = (ROOT / "trainers/oge-basics/percentages/index.html").read_text()
    titles.feed(text)
    require(len(buttons.labels) == 2 and titles.labels and titles.labels[0] == "100%, 1% и доля",
            "entry map changed")
    require('href="percent-meaning.html"' in text and "file:'percent-meaning.html'" in text,
            "first lesson missing")
    return [buttons.labels[0], titles.labels[0], buttons.labels[1]]


def replay(original=None, restore=None):
    data = json.loads((HERE / "pilot42.json").read_text())
    snapshot, model = data["archive"], data["codex"]
    require(model["model"] == ASTRA and model["request_sha256"] == sha(PILOT), "wrong research")
    if original:
        require(job8(original) == snapshot["entry"], "candidate transcription mismatch")
    validate("pilot", "a.solve", model["answer"])
    vectors = grade(model["answer"]["cases"])
    require(not vectors["failed"], "invalid regression cases")
    ff = data["fresh_ff"]
    require(ff["model"] == FABLE and ff["campaign"] == data["source"]["campaign"], "wrong ff source")
    require(sha(encode(ff["review_raw"])) == ff["review_canonical_sha256"], "changed review")
    require(sha(json.dumps(ff["review_raw"], ensure_ascii=False, separators=(",", ":")))
            == ff["review_file_sha256"], "review byte mismatch")
    review = normalize_review(ff["review_raw"])
    combined = grade(model["answer"]["cases"] + [review["case"]])
    require(not combined["failed"], "failed reviewed cases")
    calls = ff["calls"]
    totals = {field: sum(c[field] for c in calls) for field in ("input", "output")}
    require([(c["job"], c["call"], c["bytes"]) for c in calls] == [(83, 627, 0), (83, 628, 0), (84, 629, 1229)]
            and totals == {"input": 1941, "output": 318}, "receipt mismatch")
    # Local, post-hoc addition. Never attribute this case to either provider.
    supplemented = grade(combined["passed"] + [["?topic=&v=2", True, "archive"]])
    require(not supplemented["failed"] and len(supplemented["killed"]) == supplemented["total"],
            "one of the injected faults survived the augmented suite")
    checks = labels()
    texts = {"archive": " ".join(snapshot["entry"].values()), "astra": model["answer"]["cue"],
             "ff_review_of_astra": review["fix"],
             "after_review": model["review_of_job8"]["fix"]}
    hits = {k: [label in text for label in checks] for k, text in texts.items()}
    require(all(hits["after_review"]), "cue contains stale labels")
    report = {"labels": checks, "literal_matches": hits, "archive_file_checked": bool(original),
              "archive_call_count_for_six_entries": snapshot["calls"],
              "archive_token_count_for_six_entries": snapshot["tokens"],
              "astra_cases": len(vectors["passed"]), "detected": len(vectors["killed"]),
              "fresh_ff_tokens": totals, "fresh_ff_solution": False, "ff_review": review["verdict"],
              "reviewed_cases": len(combined["passed"]), "reviewed_detected": len(combined["killed"]),
              "with_coordinator_case": len(supplemented["killed"]),
              "faults": vectors["total"], "baseline": len(vectors["baseline"]),
              "additional": vectors["extra"], "live_dual": False}
    if restore:
        # Only the independent result belongs to the live workflow. The archival
        # critique is separate accounting evidence, never a substitute for a.review.
        journal = Journal(restore)
        key = journal.register(pilot_spec("dual", "owner-request"))
        events = journal.report(key)["events"]
        if "a.solve" not in events:
            journal.claim(key, "a.solve")
        if not events.get("a.solve", {}).get("receipt"):
            journal.record(key, "a.solve",
                           dict(model=ASTRA, id="/root/" + model["agent"], source="codex",
                                pid=None, input=None, output=None, usd_micros=None, digest=sha(PILOT)),
                           model["answer"])
        event = journal.report(key)["events"]["a.solve"]
        require(event["candidate"] == sha(encode(model["answer"])), "different result already registered")
        require(model["agent"] == "astra42" and model["turns"] == 2 and snapshot["job"] == 8,
                "unexpected external work")
        extra = [dict(model=ASTRA, source="codex", agent=model["agent"], turn=2,
                      target_blob=snapshot["blob"], target_job=8, target_entry="42",
                      review_sha256=sha(encode(model["review_of_job8"])),
                      input=None, output=None, usd_micros=None)]
        with journal.transaction() as rows:
            require(rows[key].setdefault("outside_plan", extra) == extra, "changed external review")
        report["restored"] = key
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--original", help="optional immutable six-entry job 8 file from PR 979")
    parser.add_argument("--restore", help="import completed independent study to a private journal")
    args = parser.parse_args()
    print(encode(replay(args.original, args.restore)))
