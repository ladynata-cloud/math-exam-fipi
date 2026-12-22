"""Small private receipt journal for ff, with fail-closed idempotency."""
import fcntl
import json
import os
import re
import subprocess
import tempfile
from contextlib import contextmanager, suppress
from datetime import datetime, timezone
from pathlib import Path

from policy import MODELS, PILOT, clean, decision, encode, packet, plan, require, sha, validate


def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def valid_name(value):
    return isinstance(value, str) and re.fullmatch(r"[a-z0-9][a-z0-9._-]{0,95}", value)


def check_spec(spec):
    require(set(spec) == {"campaign", "key", "base", "task", "kind", "mode", "reason"}, "spec fields")
    require(valid_name(spec["campaign"]) and valid_name(spec["key"]), "campaign or key")
    require(re.fullmatch("[a-f0-9]{40}", spec["base"]), "full commit required")
    require(spec["kind"] in ("pilot", "proposal"), "unknown kind")
    plan(spec["mode"], spec["reason"])
    clean(spec["task"], 6000)
    if spec["kind"] == "pilot":
        require(spec["task"] == PILOT and spec["campaign"] == "book-reader-experience"
                and spec["key"] == "oge42-v1" and spec["base"] == PILOT.split("PR 1014 ")[1][:40],
                "mismatched pilot")


def pilot_spec(mode="fable-first", reason=None):
    return dict(campaign="book-reader-experience", key="oge42-v1", base=PILOT.split("PR 1014 ")[1][:40],
                task=PILOT, kind="pilot", mode=mode, reason=reason)


def check_receipt(stage, receipt):
    require(set(receipt) == {"model", "id", "source", "input", "output", "usd_micros", "pid", "digest"},
            "receipt fields")
    require(receipt["model"] == MODELS[stage[0]], "wrong provider")
    require(receipt["source"] in (("ff",) if stage[0] == "f" else ("codex", "codex-cli")), "wrong source")
    require(re.fullmatch(r"[\w:./-]{1,160}", receipt["id"]), "receipt id")
    require(re.fullmatch("[a-f0-9]{64}", receipt["digest"]), "packet digest")
    clean(encode(receipt), 1200)
    for key in ("input", "output", "usd_micros", "pid"):
        value = receipt[key]
        require(value is None or (type(value) is int and value >= 0), "invalid " + key)


def totals(events, separate=()):
    ret = {}
    for model in MODELS.values():
        rows = [r for r in events.values() if r["model"] == model]
        receipts = [r["receipt"] for r in rows if "receipt" in r]
        external = [r for r in separate if r["model"] == model]
        stats = {"claimed": len(rows), "receipts": len(receipts),
                 "completed": sum("answer" in r for r in rows),
                 "archive_reviews": len(external),
                 "unresolved": sum("receipt" not in r for r in rows),
                 "invalid": sum(bool(r.get("invalid")) for r in rows)}
        stats["completed_work"] = stats["completed"] + len(external)
        for field in ("input", "output", "usd_micros"):
            values = [r[field] for r in receipts + external if r[field] is not None]
            stats[field] = sum(values) if len(values) == len(rows) + len(external) else None
            stats[field + "_known"] = sum(values)
        ret[model] = stats
    return ret


class Journal:
    # One locked data file for metadata, not a second scheduler. No writes to ff tables.
    def __init__(self, root):
        self.root = Path(root).resolve()
        require(not self.root.is_relative_to(Path(__file__).resolve().parents[2]), "use private external state")
        self.root.mkdir(mode=0o700, parents=True, exist_ok=True)
        require(self.root.stat().st_uid == os.getuid() and not self.root.stat().st_mode & 0o077,
                "private state directory required")
        self.path = self.root / "receipts.json"

    @contextmanager
    def transaction(self):
        with (self.root / "receipts.lock").open("a+") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            data = json.loads(self.path.read_text()) if self.path.exists() else {}
            before = encode(data)
            yield data
            after = encode(data)
            if before == after:
                return
            with tempfile.NamedTemporaryFile("w", dir=self.root, delete=False) as f:
                f.write(after)
                f.flush()
                os.fsync(f.fileno())
            os.replace(f.name, self.path)
            fd = os.open(self.root, os.O_DIRECTORY)
            try:
                os.fsync(fd)
            finally:
                os.close(fd)

    def register(self, spec):
        check_spec(spec)
        key = spec["campaign"] + "/" + spec["key"]
        with self.transaction() as data:
            if key in data:
                require(data[key]["spec"] == spec, "task already frozen")
            else:
                for row in data.values():
                    other = row["spec"]
                    require((other["base"], other["task"].strip()) != (spec["base"], spec["task"].strip()),
                            "duplicate work on the same revision")
                data[key] = {"spec": spec, "created": now(), "events": {}, "tests": {}}
        return key

    @staticmethod
    def answers(row):
        return {s: v["answer"] for s, v in row["events"].items() if "answer" in v}

    @staticmethod
    def closed(row):
        # Only a settled failure after the final Fable attempt can end the blind phase.
        # It permits the planned peer review, never a substitute solution or a retry.
        events = row["events"]
        if ("f.solve.empty" in events and events.get("f.solve", {}).get("invalid")
                and all(events[s].get("receipt", {}).get("source") == "ff"
                        for s in ("f.solve.empty", "f.solve"))):
            return {"f.solve"}
        return set()

    def claim(self, key, step, *, native=None, unsent=None):
        with self.transaction() as data:
            row = data[key]
            prior = row["events"].get(step)
            require(prior == unsent, "already claimed, reconcile without resending")
            msg = packet(row["spec"], step, self.answers(row), self.closed(row))
            event = {"model": MODELS[step[0]], "digest": sha(msg), "claimed": now()}
            if prior is not None:
                require(native and "receipt" not in prior and prior["digest"] == event["digest"]
                        and prior["native"]["job"] == native["job"], "not an unsent native claim")
                event["before_reservation"] = prior.get("before_reservation", []) + [
                    {"claimed": prior["claimed"], "worker_pid": prior["native"]["worker_pid"]}]
            if native is not None:
                require(step.startswith("f.") and native["campaign"] == row["spec"]["campaign"], "native lane")
                for task in data.values():
                    for prev in task["events"].values():
                        other = prev.get("native")
                        if other and other["campaign"] == native["campaign"] and other["job"] == native["job"]:
                            require(task is row, "job already attached to another task")
                event["native"] = native
            row["events"][step] = event
        return dict(event, prompt=msg, stage=step)

    def record(self, key, step, receipt, answer, *, native_job=None):
        """Store accounting even for a response that fails local validation."""
        error = None
        with self.transaction() as data:
            row = data[key]
            event = row["events"][step]
            require(event.get("native", {}).get("job") == native_job, "wrong ff binding")
            check_receipt(step, receipt)
            require(event["digest"] == receipt["digest"], "wrong request")
            require("receipt" not in event, "already accounted")
            for task in data.values():
                for e in task["events"].values():
                    other = e.get("receipt", {})
                    require((other.get("model"), other.get("id")) != (receipt["model"], receipt["id"]),
                            "reused provider receipt")
            event.update(receipt=receipt, recorded=now())
            try:
                validate(row["spec"]["kind"], step, answer)
                event.update(answer=answer, candidate=sha(encode(answer)))
            except (ValueError, TypeError, KeyError, OSError, subprocess.SubprocessError) as err:
                event["invalid"] = True
                if step.startswith("f.") and isinstance(answer, dict):
                    with suppress(ValueError, TypeError):
                        event["rejected_digest"] = sha(encode(answer))
                error = err
        if error is not None:
            raise ValueError("invalid response, receipt retained") from error

    def escalate(self, key, reason):
        """Only after an actual Fable solution, never on outage or timeout."""
        require(reason is not None, "reason required")
        plan("fable-first", reason)
        with self.transaction() as data:
            row = data[key]
            spec = row["spec"]
            require(spec["mode"] == "fable-first" and spec["reason"] is None, "second escalation")
            require("f.solve" in self.answers(row), "no Fable result")
            spec["reason"] = reason
            row["escalated"] = now()

    def measure(self, key, step, evidence):
        with self.transaction() as data:
            row = data[key]
            require(row["spec"]["kind"] == "proposal" and step.endswith(".solve"), "not a proposal")
            require(step not in row["tests"], "measurements already recorded")
            require(set(evidence) == {"candidate", "base", "required_pass", "score", "source"},
                    "measurement fields")
            require(evidence["candidate"] == row["events"][step]["candidate"]
                    and evidence["base"] == row["spec"]["base"], "stale measurement")
            require(type(evidence["required_pass"]) is bool and type(evidence["score"]) is int
                    and 0 <= evidence["score"] <= 100, "invalid test result")
            clean(evidence["source"], 300)
            row["tests"][step] = evidence

    def report(self, key):
        with self.transaction() as data:
            row = data[key]
            answers = self.answers(row)
            result = decision(row["spec"], answers, row["tests"], self.closed(row))
            result["reconcile"] = [s for s in row["events"] if s not in answers
                                   and s not in self.closed(row) and not s.endswith(".empty")]
            # Missing peers, failed or reserved attempts must not look like dispatchable steps.
            result["available"] = []
            for step in result.get("missing", []):
                if step not in row["events"]:
                    with suppress(ValueError):
                        packet(row["spec"], step, answers, self.closed(row))
                        result["available"].append(step)
            result["empty_attempts"] = [s for s in row["events"] if s.endswith(".empty")]
            result["outside_plan"] = row.get("outside_plan", [])
            result["models"] = totals(row["events"], result["outside_plan"])
            result["events"] = {s: {k: v for k, v in e.items() if k != "answer"}
                                for s, e in row["events"].items()}
            result["task"] = key
            result["mode"] = row["spec"]["mode"]
            result["reason"] = row["spec"]["reason"]
            result["measurements"] = row["tests"]
            return result

    def costs(self, campaign):
        with self.transaction() as data:
            tasks = {key: row for key, row in data.items() if row["spec"]["campaign"] == campaign}
            events = {(key, step): event for key, row in tasks.items()
                      for step, event in row["events"].items()}
            extra = [r for task in tasks.values() for r in task.get("outside_plan", [])]
            return {"campaign": campaign, "registered": len(tasks), "models": totals(events, extra)}
