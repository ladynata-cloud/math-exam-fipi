"""Adapter fixtures are local only and never provider evidence."""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from bridge import audit, codex, codex_events
from ledger import Journal, pilot_spec
from policy import ASTRA, FABLE, encode, sha
from replay import replay
from test_dual import A, F, REVIEW, PROPOSAL, receipt


class AdapterTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.j = Journal(self.root)
        self.key = self.j.register(pilot_spec())

    def save(self, step, answer):
        p = self.j.claim(self.key, step)
        self.j.record(self.key, step, receipt(p), answer)

    def test_ff_probe_never_enqueues(self):
        ff = self.root / "ff"
        self.assertFalse(audit(ff, "book-reader-experience")["installed"])
        ff.write_text('#!/bin/sh\n[ "$*" = "book-reader-experience --help" ] || exit 5\n'
                      'echo "usage: fixture {enqueue,run,status} privateexample"\n')
        ff.chmod(0o700)
        r = audit(ff, "book-reader-experience")
        self.assertEqual(r["help_exit"], 0)
        self.assertEqual(r["commands"], ["enqueue", "run", "status"])
        self.assertNotIn("privateexample", encode(r))
        self.assertFalse(r["provider_confirmed"])

    def test_no_calls_on_default(self):
        self.save("f.solve", F)
        self.assertEqual(self.j.report(self.key)["status"], "measured")
        with self.assertRaises(ValueError):
            self.j.claim(self.key, "a.solve")
        self.assertEqual(self.j.costs("book-reader-experience")["models"][ASTRA]["claimed"], 0)

    def test_escalate_once(self):
        with self.assertRaises(ValueError):
            self.j.escalate(self.key, "high-risk")
        self.save("f.solve", F)
        self.j.escalate(self.key, "test-conflict")
        self.save("a.review", REVIEW)
        self.assertEqual(self.j.report(self.key)["status"], "measured")
        with self.assertRaises(ValueError):
            self.j.escalate(self.key, "owner-request")

    def test_astra_first(self):
        self.j = Journal(self.root / "sub")
        self.key = self.j.register(pilot_spec("astra-first", "owner-request"))
        self.save("a.solve", A)
        self.save("f.review", REVIEW)
        r = self.j.report(self.key)
        self.assertEqual(r["status"], "measured")
        self.assertEqual(set(r["events"]), {"a.solve", "f.review"})

    def test_replay_and_recovery_are_idempotent(self):
        state = self.root / "recovery"
        self.assertEqual(replay(restore=state), replay(restore=state))
        r = Journal(state).report(self.key)
        self.assertEqual(r["models"][ASTRA]["completed"], 1)
        self.assertEqual(r["models"][FABLE]["claimed"], 0)
        self.assertEqual(r["status"], "waiting")
        self.assertEqual(len(r["individual"]["a.solve"]["killed"]), 12)

    def test_codex_jsonl_no_money_guess(self):
        p = {"digest": sha("sample"), "model": ASTRA}
        events = [{"type": "thread.started", "thread_id": "sample"},
                  {"type": "item.completed", "item": {"type": "agent_message", "text": encode(A)}},
                  {"type": "turn.completed", "usage": {"input_tokens": 30, "output_tokens": 10}}]
        r, obj = codex_events("\n".join(map(encode, events)), p, 123)
        self.assertEqual((r["id"], r["input"], r["output"], r["usd_micros"]), ("sample", 30, 10, None))
        self.assertEqual(obj, A)
        with self.assertRaises(ValueError):
            codex_events('{"type":"turn.failed"}', p, 123)

    def test_api_key_session_refused_before_claim(self):
        with patch("bridge.shutil.which", return_value="fixture"), patch("bridge.subprocess.run") as run:
            run.return_value.returncode = 0
            run.return_value.stdout = "Logged in using an API key"
            run.return_value.stderr = ""
            with self.assertRaises(ValueError):
                codex(self.j, self.key, "a.solve")
        self.assertEqual(self.j.report(self.key)["events"], {})

    def test_equal_scores_hold(self):
        spec = dict(pilot_spec("dual", "high-risk"), kind="proposal", key="another", task="fixture")
        self.key = self.j.register(spec)
        for step in ("f.solve", "a.solve"):
            self.save(step, dict(PROPOSAL, proposal=step))
            self.j.measure(self.key, step, dict(candidate=self.j.report(self.key)["events"][step]["candidate"],
                                               base=spec["base"], source="fixture", required_pass=True, score=92))
        self.save("f.review", REVIEW)
        self.save("a.review", REVIEW)
        self.assertEqual(self.j.report(self.key)["status"], "hold")
