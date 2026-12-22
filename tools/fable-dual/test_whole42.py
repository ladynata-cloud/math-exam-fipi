"""Offline checks for the entry 42 controls and the Fable-only recovery path."""
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from dual_advice import recheck_proposal
from ledger import Journal, pilot_spec
from policy import FABLE, decision, encode, packet, validate
from test_dual import PROPOSAL, receipt
from whole42 import grade_text, pinned, reviewed


class EntryTests(unittest.TestCase):
    def test_same_input_and_real_reviews(self):
        spec, answers = reviewed()
        self.assertEqual(packet(spec, "f.solve", {}), packet(spec, "a.solve", {"f.solve": answers["f.solve"]}))
        for reviewer, peer in [("a", "f"), ("f", "a")]:
            msg = packet(spec, reviewer + ".review", answers)
            self.assertIn(encode(answers[peer + ".solve"]), msg)
            self.assertNotIn(encode(answers[reviewer + ".solve"]), msg)
        self.assertEqual(decision(spec, answers, {})["status"], "needs-tests")

    def test_tally(self):
        _, answers = reviewed()
        self.assertEqual(grade_text(answers["f.solve"]["proposal"]), 95)
        self.assertEqual(grade_text(answers["a.solve"]["proposal"]), 100)

    def test_plain_text_only(self):
        hint = "Все 30 — это 100%, а 300% от 30 — это 90."
        for bad in (hint + "<b>", hint + "'", hint + "\n", hint.replace("90", "9"), hint * 4):
            with self.assertRaises(ValueError):
                grade_text(bad)
        with tempfile.TemporaryDirectory() as tmp:
            changed = Path(tmp) / "percentages/percent-meaning.html"
            changed.parent.mkdir()
            changed.write_text(hint)
            with self.assertRaises(ValueError):
                pinned(Path(tmp))

    def test_fable_code_allowance_and_total_cap(self):
        value = dict(PROPOSAL, code="я" * 1350)
        validate("proposal", "f.solve", value)
        with self.assertRaises(ValueError):
            validate("proposal", "a.solve", value)
        with self.assertRaises(ValueError):
            validate("proposal", "f.solve", dict(value, proposal="а" * 2000))

    def test_recheck_bound_to_saved_response(self):
        with tempfile.TemporaryDirectory() as tmp:
            journal = Journal(tmp)
            key = journal.register(dict(pilot_spec(), kind="proposal", key="recover", task="short fixture"))
            step = "f.solve"
            claim = journal.claim(key, step, native=dict(job=12, campaign="book-reader-experience"))
            original = dict(PROPOSAL, code="я" * 1350)
            proof = receipt(claim)
            with patch("ledger.validate", side_effect=ValueError), self.assertRaises(ValueError):
                journal.record(key, step, proof, original, native_job=12)
            with journal.transaction() as rows:
                prev = rows[key]["events"][step]
            result = dict(receipt=proof, answer=original)
            for change in [dict(answer=PROPOSAL), dict(receipt=dict(proof, id="different"))]:
                with self.assertRaises(ValueError):
                    recheck_proposal(journal, key, prev, {**result, **change}, None)
            recheck_proposal(journal, key, prev, result, None)
            report = journal.report(key)
            self.assertTrue(report["events"][step]["initial_rejection"])
            self.assertEqual(report["models"][FABLE]["receipts"], 1)
            self.assertEqual(report["models"][FABLE]["input"], proof["input"])
            self.assertEqual(report["status"], "needs-tests")
