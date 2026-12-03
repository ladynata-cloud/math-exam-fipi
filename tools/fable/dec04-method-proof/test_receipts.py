"""Offline regression tests for the two real entry points. No provider traffic."""
import http.client
import io
import itertools
from fractions import Fraction
import json
import os
import signal
import sys
from pathlib import Path
import tempfile
import threading
import time
import unittest
from unittest.mock import Mock, patch
from urllib.error import HTTPError

import export
import recover
import run


def reply(identifier="fixture-1", usage=None):
    if usage is None:
        usage = {"prompt_tokens": 2, "completion_tokens": 3, "total_tokens": 5}
    body = {"id": identifier, "model": run.MODEL, "usage": usage,
            "choices": [{"message": {"content": "5"}, "finish_reason": "stop"}]}
    return io.BytesIO(json.dumps(body).encode())


def limited(billing=None, wait="1"):
    data = {"error": {"code": "rate_limit_exceeded"}}
    if billing is not None:
        data["billing"] = billing
    return HTTPError(run.ENDPOINT, 429, "", {"Retry-After": wait}, io.BytesIO(json.dumps(data).encode()))


class ReceiptTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.directory = Path(temp.name)
        self.halt = threading.Event()
        self.model = {"model": run.MODEL}
        self.transport = Mock()
        intercept = patch("run.urllib.request.build_opener", return_value=self.transport)
        intercept.start()
        self.addCleanup(intercept.stop)
        for halt in (run.paused, recover.HALT):
            halt.clear()
            self.addCleanup(halt.clear)

    def send(self):
        return run.get_stage(self.directory, "draft", self.model, "fixture", self.halt)

    def test_completed_resumes_without_network(self):
        self.transport.open.return_value = reply()
        first = self.send()
        self.assertEqual(self.send(), first)
        self.transport.open.assert_called_once()
        request = self.transport.open.call_args.args[0]
        self.assertEqual(request.get_header("Idempotency-key"), first["sha256"])

    def test_legacy_and_recovery_use_same_guards(self):
        for stage, call in (("draft", lambda: run.fetch_stage(self.directory, "draft", "s", "p", "fixture")),
                            ("review", lambda: recover.call(self.directory, "review", "p", "fixture"))):
            with self.subTest(stage=stage):
                self.transport.open.side_effect = limited()
                with self.assertRaises(RuntimeError):
                    call()
                pending = self.directory / (stage + ".pending.json")
                self.assertEqual(run.load(pending)["http_status"], 429)
                self.transport.open.reset_mock()
                with self.assertRaises(RuntimeError):
                    call()
                self.transport.open.assert_not_called()

    def test_true_zero_charge_retries_with_same_key(self):
        with patch.object(self.halt, "wait", return_value=False):
            self.transport.open.side_effect = [limited({"chargedTokens": 0}), reply()]
            self.assertTrue(run.has_receipt(self.send()))
        self.assertEqual(self.transport.open.call_count, 2)
        keys = [c.args[0].get_header("Idempotency-key") for c in self.transport.open.call_args_list]
        self.assertEqual(keys[0], keys[1])

    def test_known_unbilled_retries_bounded_across_restart(self):
        with patch.object(self.halt, "wait", return_value=False):
            self.transport.open.side_effect = [limited({"chargedTokens": 0}) for _ in range(3)]
            with self.assertRaises(RuntimeError):
                self.send()
        self.halt.clear()
        with self.assertRaises(RuntimeError):
            self.send()
        self.assertEqual(self.transport.open.call_count, 3)

    def test_empty_legacy_pending_record_is_not_a_free_retry(self):
        (self.directory / "draft.pending.json").write_text("{}")
        with self.assertRaises(RuntimeError):
            self.send()
        self.transport.open.assert_not_called()

    def test_wrong_model_does_not_release_next_worker(self):
        record = json.load(reply())
        record["model"] = "other"
        self.transport.open.return_value = io.BytesIO(json.dumps(record).encode())
        with self.assertRaises(RuntimeError):
            run.fetch_stage(self.directory, "draft", "s", "p", "fixture")
        self.assertTrue(run.paused.is_set())
        self.assertTrue((self.directory / "draft.json").is_file())

    def test_long_retry_after_preserved_without_early_send(self):
        self.transport.open.side_effect = limited({"chargedTokens": 0}, "5400")
        with self.assertRaisesRegex(RuntimeError, "resume after"):
            self.send()
        self.halt.clear()
        with self.assertRaisesRegex(RuntimeError, "resume after"):
            self.send()
        self.assertEqual(self.transport.open.call_count, 1)
        self.assertEqual(run.load(self.directory / "draft.pending.json")["attempt"], 1)

    def test_missing_or_damaged_usage_keeps_checkpoint_and_halts(self):
        self.transport.open.return_value = reply(usage={"total_tokens": 5})
        with self.assertRaisesRegex(RuntimeError, "receipt"):
            self.send()
        self.assertTrue(self.halt.is_set())
        self.halt.clear()
        with self.assertRaises(RuntimeError):
            self.send()
        self.transport.open.assert_called_once()
        self.assertEqual(run.load(self.directory / "draft.json")["id"], "fixture-1")

    def test_unparseable_receipt_keeps_pending(self):
        self.transport.open.return_value = io.BytesIO(b"<!doctype html>")
        with self.assertRaises(RuntimeError):
            self.send()
        self.assertTrue((self.directory / "draft.pending.json").is_file())
        self.assertFalse((self.directory / "draft.json").exists())

    def test_incomplete_chunked_response_halts_siblings(self):
        self.transport.open.side_effect = http.client.IncompleteRead(b"partial")
        with self.assertRaises(RuntimeError):
            self.send()
        self.assertTrue(self.halt.is_set())
        self.assertTrue((self.directory / "draft.pending.json").exists())

    def test_truncated_429_body_halts_siblings(self):
        body = Mock()
        body.read.side_effect = http.client.IncompleteRead(b"partial")
        self.transport.open.side_effect = HTTPError(run.ENDPOINT, 429, "", {}, body)
        with self.assertRaises(RuntimeError):
            self.send()
        self.assertTrue(self.halt.is_set())
        self.assertEqual(self.transport.open.call_count, 1)
        self.assertEqual(run.load(self.directory / "draft.pending.json")["http_status"], 429)

    def test_reservation_write_failure_sends_nothing(self):
        with patch("run.write_json", side_effect=OSError("read-only")):
            with self.assertRaisesRegex(RuntimeError, "no request sent"):
                self.send()
        self.assertTrue(self.halt.is_set())
        self.transport.open.assert_not_called()

    def test_no_retry_for_unconfirmed_usage(self):
        for billing in (None, {}, {"chargedTokens": False}, {"chargedTokens": 1},
                        {"chargedTokens": 0, "total_tokens": 1}):
            self.assertIsNone(run.unbilled_delay(limited(billing)))

    def test_unique_usage_dedupes_persisted_receipts(self):
        row = json.load(reply())
        seen = {}
        self.assertEqual(export.receipt_usage(row, seen)["total_tokens"], 5)
        self.assertEqual(export.receipt_usage(dict(row), seen), {})
        self.assertIsNone(export.receipt_usage(dict(row, id=None), seen))
        with self.assertRaisesRegex(ValueError, "Inconsistent"):
            export.receipt_usage(dict(row, model="other"), seen)

    def test_operator_signals_close_paid_admission_and_resume(self):
        for number in (signal.SIGINT, signal.SIGTERM):
            with self.subTest(signal=number), tempfile.TemporaryDirectory() as work:
                previous = signal.getsignal(number)
                root = Path(work)
                manifest = root / "manifest.json"
                manifest.write_text(json.dumps({"common": "topic", "jobs": [
                    {"id": key, "theme": key, "brief": "public exercise"} for key in ("one", "two")]}))
                def interrupt_while_reading(request, **kwargs):
                    os.kill(os.getpid(), number)
                    return reply()
                self.transport.open.reset_mock()
                self.transport.open.side_effect = interrupt_while_reading
                args = ["run.py", "--manifest", str(manifest), "--workers", "1"]
                with patch.object(sys, "argv", args), patch.dict(os.environ, {
                        "CODESPACE_NAME":"fuzzy-space-yodel-4g74965v5w2pr9","FABLE_API_KEY":"fixture"}):
                    self.assertEqual(run.main(), 128 + number)
                    self.transport.open.assert_called_once()
                    self.assertTrue((root/"results"/"one"/"draft.json").is_file())
                    self.assertFalse((root/"results"/"two").exists())
                    self.assertEqual(signal.getsignal(number), previous)
                    self.transport.open.reset_mock()
                    self.transport.open.side_effect = [reply(identifier="r-one"), reply(identifier="d-two"),
                                                       reply(identifier="r-two")]
                    self.assertEqual(run.main(), 0)
                    self.assertEqual(self.transport.open.call_count, 3)

    def test_ctrl_c_while_worker_owns_review_does_not_drain_paid_queue(self):
        manifest = self.directory / "manifest.json"
        manifest.write_text(json.dumps({"common": "topic", "jobs": [
            {"id": key, "theme": key, "brief": "public exercise"} for key in ("first", "queued")]}))
        def terminate_during_review(request, **kwargs):
            if self.transport.open.call_count == 1:
                return reply(identifier="draft-first")
            os.kill(os.getpid(), signal.SIGINT)
            deadline = time.monotonic() + 2
            while not run.stop_signal and time.monotonic() < deadline:
                time.sleep(0.001)
            self.assertTrue(run.stop_signal)
            return reply(identifier="review-first")
        self.transport.open.side_effect = terminate_during_review
        args = ["run.py", "--manifest", str(manifest), "--workers", "1"]
        with patch.object(sys, "argv", args), patch.dict(os.environ, {
                "CODESPACE_NAME":"fuzzy-space-yodel-4g74965v5w2pr9","FABLE_API_KEY":"fixture"}):
            self.assertEqual(run.main(), 130)
        self.assertEqual(self.transport.open.call_count, 2)
        self.assertTrue((self.directory/"results"/"first"/"review.json").is_file())
        self.assertFalse((self.directory/"results"/"queued"/"draft.pending.json").exists())

    def test_signal_after_reservation_before_post_leaves_no_ambiguous_request(self):
        original = run.write_json
        def stop_before_post(path, value):
            original(path, value)
            os.kill(os.getpid(), signal.SIGTERM)
        with run.stop_on_signals(), patch("run.write_json", side_effect=stop_before_post):
            with self.assertRaises(run.BatchStopped):
                self.send()
        self.assertFalse((self.directory / "draft.pending.json").exists())
        self.transport.open.assert_not_called()

    def test_recovery_honours_the_same_signal_guard(self):
        with run.stop_on_signals():
            os.kill(os.getpid(), signal.SIGINT)
            with self.assertRaises(run.BatchStopped):
                recover.call(self.directory, "draft", "test", "fixture")
        self.transport.open.assert_not_called()

    def test_manifest_and_teacher_keys(self):
        with Path(__file__).with_name("four-schools").joinpath("manifest.json").open() as src:
            jobs = json.load(src)["jobs"]
        self.assertEqual(len({j["id"] for j in jobs}), 4)
        self.assertEqual(len({j["role"] for j in jobs}), 4)
        self.assertTrue(all(j["role"] in run.ROLE_BRIEFS for j in jobs))
        # Compare integer interval claims against enumeration, including k = n.
        for n in range(1, 12):
            for k in range(1, n + 1):
                expected = set(range(k*(k+1)//2, k*(2*n-k+1)//2+1))
                self.assertEqual({sum(t) for t in itertools.combinations(range(1, n+1), k)}, expected)
        # Exact cos² and sign for the angles made by fixed chord (1,0)—(0,1).
        for x, y, sign in ((-1, 0, 1), (0, -1, 1), (Fraction(3,5), Fraction(4,5), -1)):
            u, v = (1-x, -y), (-x, 1-y)
            scalar = u[0]*v[0] + u[1]*v[1]
            self.assertEqual(2*scalar**2, sum(z*z for z in u)*sum(z*z for z in v))
            self.assertEqual(scalar > 0, sign > 0)
        origin, tip = (5, 1), (2, 5)
        vector = tuple(b-a for a,b in zip(origin, tip))
        self.assertEqual(vector, (-3, 4))
        self.assertEqual(sum(z*z for z in vector), 25)
        for step in range(-40, 100):
            x = step / 8
            self.assertEqual(x >= -2 and (x+2)**0.5 >= x, -2 <= x <= 2)
            self.assertEqual(2*x+3 >= 0 and (2*x+3)**0.5 < x, x > 3)


if __name__ == "__main__":
    unittest.main()
