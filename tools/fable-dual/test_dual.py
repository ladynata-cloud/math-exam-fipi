"""Offline, deterministic checks. No credentials, provider calls, or queue writes."""
import json
import tempfile
import unittest
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from ledger import Journal, pilot_spec
from policy import FABLE, ASTRA, MODELS, PILOT, encode, grade, plan, sha

F = {"cases": [["", True, "choice"], ["?a=", True, "archive"], ["?x=2", False, "choice"]],
     "cue": "fixture", "code": "fixture", "teaching": "fixture"}
A = dict(F, cases=[["", True, "choice"], ["?b=1&b=2", True, "archive"], ["", False, "choice"]])
REVIEW = {"code": "fixture", "teaching": "fixture", "verdict": "pass", "fix": "none"}
PROPOSAL = {"proposal": "example diff", "code": "fixture", "teaching": "fixture"}


def try_claim(pair):
    root, name = pair
    try:
        Journal(root).claim(name, "f.solve")
        return 1
    except ValueError:
        return 0


def receipt(p):
    a = p["model"] == ASTRA
    return dict(model=p["model"], id="fixture/" + p["stage"], source="codex" if a else "ff",
                input=None if a else 50, output=None if a else 12, usd_micros=None, pid=None, digest=p["digest"])


class TestReview(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = tmp.name
        self.j = Journal(tmp.name)
        self.spec = pilot_spec("dual", "owner-request")
        self.key = self.j.register(self.spec)

    def record(self, step, answer):
        packet = self.j.claim(self.key, step)
        self.j.record(self.key, step, receipt(packet), answer)
        return packet

    def test_default_and_budget(self):
        self.assertEqual(plan(), ("f.solve",))
        self.assertEqual(plan("fable-first", "test-conflict"), ("f.solve", "a.review"))
        self.assertEqual(plan("astra-first", "high-risk"), ("a.solve", "f.review"))
        for mode in ("astra-first", "dual", "invalid"):
            with self.assertRaises(ValueError):
                plan(mode)
        with self.assertRaises(ValueError):
            plan("fable-first", "provider-outage")

    def test_independence_cap_and_accounting(self):
        f = self.record("f.solve", F)
        with self.assertRaises(ValueError):
            self.j.claim(self.key, "a.review")
        a = self.record("a.solve", A)
        self.assertEqual(f["prompt"], a["prompt"])
        self.assertEqual(f["digest"], sha(PILOT))
        self.assertIn(encode(A), self.record("f.review", REVIEW)["prompt"])
        self.assertIn(encode(F), self.record("a.review", REVIEW)["prompt"])
        report = self.j.report(self.key)
        self.assertEqual(report["status"], "measured")
        self.assertEqual(len(report["combined"]["passed"]), 5)
        self.assertIn("stripEmpty", report["combined"]["extra"])
        self.assertIn("deduplicate", report["combined"]["extra"])
        self.assertEqual(report["models"][FABLE]["input"], 100)
        self.assertIsNone(report["models"][ASTRA]["input"])
        self.assertIsNone(report["models"][ASTRA]["usd_micros"])
        for stage in (*plan("dual", "owner-request"), "a.retry"):
            with self.assertRaises(ValueError):
                self.j.claim(self.key, stage)

    def test_one_winner_under_contention(self):
        with ProcessPoolExecutor(max_workers=4) as pool:
            results = list(pool.map(try_claim, [(self.root, self.key)] * 8))
        self.assertEqual(sum(results), 1)

    def test_interrupt_and_reconcile(self):
        p = self.j.claim(self.key, "f.solve")
        reopened = Journal(self.root)
        self.assertIn("f.solve", reopened.report(self.key)["reconcile"])
        with self.assertRaises(ValueError):
            reopened.claim(self.key, "f.solve")
        reopened.record(self.key, "f.solve", receipt(p), F)
        self.assertEqual(self.j.report(self.key)["reconcile"], [])
        with self.assertRaises(ValueError):
            self.j.record(self.key, "f.solve", receipt(p), F)

    def test_freeze_and_redaction(self):
        self.assertEqual(self.j.register(self.spec), self.key)
        for patch in [dict(mode="astra-first"), dict(key="../bad"), dict(task="person@example.org"),
                      dict(kind="proposal", key="other"), dict(base="a" * 40)]:
            with self.assertRaises(ValueError):
                self.j.register(dict(self.spec, **patch))
        with self.assertRaises(ValueError):
            self.record("a.solve", dict(A, teaching="person@example.org"))
        self.assertNotIn("person@example.org", self.j.path.read_text())
        self.assertEqual(self.j.report(self.key)["models"][ASTRA]["receipts"], 1)
        self.assertEqual(self.j.report(self.key)["models"][ASTRA]["completed"], 0)

    def test_no_provider_substitution(self):
        p = self.j.claim(self.key, "f.solve")
        for patch in (dict(model=ASTRA), dict(input=-5), dict(source="codex"), dict(digest="f"*64)):
            with self.assertRaises(ValueError):
                self.j.record(self.key, "f.solve", dict(receipt(p), **patch), A)
        self.assertEqual(self.j.report(self.key)["models"][FABLE]["receipts"], 0)

    def test_wrong_prediction_never_scores(self):
        bad = ["?mode=test", True, "choice"]
        self.assertEqual(grade([bad])["killed"], [])
        self.record("f.solve", dict(F, cases=F["cases"]+[bad]))
        self.record("a.solve", A)
        self.record("f.review", REVIEW)
        self.record("a.review", REVIEW)
        result = self.j.report(self.key)
        self.assertEqual(result["status"], "hold")
        self.assertNotIn(bad, result["combined"]["passed"])

    def test_review_veto(self):
        self.record("f.solve", F)
        self.record("a.solve", A)
        self.record("a.review", dict(REVIEW, verdict="block"))
        self.record("f.review", REVIEW)
        self.assertEqual(self.j.report(self.key)["status"], "hold")

    def test_proposal_requires_external_evidence(self):
        self.key = self.j.register(dict(self.spec, key="sample", kind="proposal", task="public fixture"))
        self.record("a.solve", PROPOSAL)
        self.record("f.solve", dict(PROPOSAL, proposal="alternative"))
        self.record("a.review", REVIEW)
        self.record("f.review", REVIEW)
        r = self.j.report(self.key)
        self.assertEqual(r["status"], "needs-tests")
        for step, score, ok in [("a.solve", 99, False), ("f.solve", 83, True)]:
            proof = dict(base=self.spec["base"], score=score, required_pass=ok, source="test-fixture",
                         candidate=r["events"][step]["candidate"])
            with self.assertRaises(ValueError):
                self.j.measure(self.key, step, dict(proof, base="f" * 40))
            self.j.measure(self.key, step, proof)
        self.assertEqual(self.j.report(self.key)["recommended"], "f.solve")
