"""Offline paired review benchmark. Paid transport and receipt handling belong to #818."""
import argparse
from collections import Counter
from dataclasses import dataclass
import hashlib
import importlib
import json
import os
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent
ZIP_SHA = "acf071d629916c61954e7584883882a9a214a4c128c93a46dafb1e9d51833f64"
STATE_ROOT = Path("/workspaces/.mathexam-private/fable-review-bench-v1")
MODEL = "claude-fable-5-2"
METHODS = {
    "direct": "Дай математическую рецензию на представленное решение.",
    "verify": "Сначала независимо реши задачу для себя. Проверь условия применимости, границы и полноту вывода. Затем сопоставь каждую строку с проверкой."
}
PILOT = ("P01", "P02", "G01", "I01", "C01", "R01")
SCHEMA = ('Отметь каждую самостоятельную математическую ошибку в том шаге, где она впервые '
          'появилась. Следствия уже отмеченной ошибки и стилистические пожелания пропусти. '
          'При верном решении верни пустой список. Независимо ответь на контрольный вопрос. '
          'Верни только JSON вида {"findings":[{"step":2,"reason":"конкретная причина и исправление"}],'
          '"check":0}. step — номер шага, check — целое число. Значения в образце условны.')
PROBE = "Синтетическая проверка сложения. Чему равно 2+3? Ответь ровно одной цифрой."


def sha(data):
    return hashlib.sha256(data).hexdigest()


def encode(obj):
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode()


@dataclass(frozen=True)
class Case:
    id: str
    title: str
    question: str
    steps: tuple
    faults: dict
    check: str
    answer: int

    def candidate(self, variant):
        steps = list(self.steps)
        if variant != "ok":
            pos, replacement, _ = self.faults[variant]
            steps[pos - 1] = replacement
        return steps


def load_bank():
    bank = {}
    for path in sorted((ROOT / "bank").glob("*.md")):
        for block in path.read_text(encoding="utf-8").split("\n## ")[1:]:
            header, question, *rows = block.strip().splitlines()
            case_id, title = header.split(" · ", 1)
            if case_id in bank or not re.fullmatch(path.stem + r"(0[1-9]|10)", case_id):
                raise ValueError("Повтор или неверный ID: " + case_id)
            if len(rows) != 6 or not all(rows[i].startswith(f"{i+1}. ") for i in range(3)):
                raise ValueError("Неверная структура: " + case_id)
            steps = tuple(row[3:] for row in rows[:3])
            faults = {}
            for expected, row in zip("AB", rows[3:5]):
                marker, replacement, rubric = row.split(" | ")
                if not re.fullmatch(r"- " + expected + "[123]", marker):
                    raise ValueError("Неверная разметка ошибки: " + case_id)
                pos = int(marker[-1])
                if not rubric or not replacement or replacement == steps[pos-1]:
                    raise ValueError("Пустая замена: " + case_id)
                faults[expected] = (pos, replacement, rubric)
            label, check, answer = rows[-1].split(" | ")
            if label != "- Контроль" or not check:
                raise ValueError("Неверная контрольная строка: " + case_id)
            bank[case_id] = Case(case_id, title, question, steps, faults, check, int(answer))
    expected = {f"{topic}{i:02}" for topic in "PGICR" for i in range(1, 11)}
    if bank.keys() != expected:
        raise ValueError("Ожидается 10 задач по каждой из пяти тем")
    return bank


def make_prompt(case, variant, method):
    solution = "\n".join(f"{i}. {step}" for i, step in enumerate(case.candidate(variant), 1))
    return "\n\n".join((METHODS[method], SCHEMA, case.question, solution, "Контрольный вопрос. " + case.check))


def job_for(prompt, probe=False):
    # Match the registered #818 wire body, including its two output limits.
    payload = {"messages": [{"role": "user", "content": prompt}], "model": MODEL,
               "max_tokens": 16 if probe else 4096, "stream": False}
    key = sha(encode(payload))
    return dict(id="FRB-" + key[:24], request_key=key, prompt=prompt, probe=probe)


def design(bank, scope):
    subset = PILOT if scope == "pilot" else sorted(bank)
    rows = []
    for case_id in subset:
        for variant in (("ok", "A") if scope == "pilot" else ("ok", "A", "B")):
            for method in METHODS:
                job = job_for(make_prompt(bank[case_id], variant, method))
                rows.append((job, case_id, variant, method))
    # A stable, mixed order avoids grouping methods by time of submission.
    rows.sort(key=lambda r: r[0]["request_key"])
    jobs = [job_for(PROBE, True)] + [r[0] for r in rows]
    keys = [j["request_key"] for j in jobs]
    if len(set(keys)) != len(keys):
        raise ValueError("Duplicate request in design")
    return jobs, rows, sha(encode(keys))


def pinned_engine(archive):
    if not archive or sha(archive.read_bytes()) != ZIP_SHA:
        raise ValueError("Для журнала нужен подлинный ZIP #818 с закреплённым SHA-256")
    sys.path.insert(0, str(archive.resolve()) + "/fable-818")
    engine = importlib.import_module("intake")
    if engine.MODEL != MODEL:
        raise ValueError("Модель #818 изменилась")
    return engine


def verify_payloads(engine, jobs):
    for job in jobs:
        payload = engine.body(job)
        if sha(encode(payload)) != job["request_key"]:
            raise ValueError("План отличается от фактического тела #818")
        engine.runner.checked(job["prompt"])
        if engine.runner.EMAIL.search(job["prompt"]):
            raise ValueError("Неожиданный адрес во входе")


def no_duplicate_fields(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("Повтор поля JSON")
        result[key] = value
    return result


def decode_review(text):
    result = json.loads(text, object_pairs_hook=no_duplicate_fields)
    if not isinstance(result, dict) or set(result) != {"findings", "check"} or type(result["check"]) is not int:
        raise ValueError("Ожидаются findings и целый check")
    findings = result["findings"]
    if not isinstance(findings, list) or len(findings) > 3:
        raise ValueError("Неверный список замечаний")
    seen = set()
    for item in findings:
        if not isinstance(item, dict) or set(item) != {"step", "reason"}:
            raise ValueError("Неверная структура замечания")
        step = item["step"]
        if type(step) is not int or step not in (1, 2, 3) or step in seen:
            raise ValueError("Неверная или повторная позиция")
        if not isinstance(item["reason"], str) or not item["reason"].strip():
            raise ValueError("Нет пояснения")
        seen.add(step)
    return seen, result["check"], findings


def ratio(a, b):
    return round(a/b, 4) if b else None


def summarize(stats, entries):
    s = stats
    ledger = billed(entries)
    return {**s, "ledger":ledger, "recall_all_planned_faults": ratio(s["tp"], s["planned_faults"]),
            "step_precision": ratio(s["tp"], s["tp"] + s["fp"]),
            "clean_false_alarm_rate_parsed": ratio(s["clean_flagged"], s["clean_parsed"]),
            "strict_pass_all_planned": ratio(s["strict_pass"], s["planned"]),
            "check_accuracy_all_planned": ratio(s["check_ok"], s["planned"]),
            "coverage": ratio(s["parsed"], s["planned"]),
            "tokens_per_strict_pass": ratio(ledger["known_total_tokens"], s["strict_pass"])}


def evaluate(bank, rows, journal):
    counts, topics, outcomes, audits = {}, {}, {}, []
    def new_stats():
        return Counter(dict.fromkeys(("planned planned_faults clean_planned parsed clean_parsed clean_flagged tp fp "
                                      "missed_or_unanswered strict_pass check_ok invalid missing prompt_tokens "
                                      "completion_tokens total_tokens usage_unknown").split(), 0))
    for job, case_id, variant, method in rows:
        c = new_stats()
        c["planned"] = 1
        case = bank[case_id]
        expected = set() if variant == "ok" else {case.faults[variant][0]}
        c["planned_faults"], c["clean_planned"] = len(expected), int(not expected)
        entry = journal.get(job["id"], {})
        response = json.loads(entry["receipt"]) if entry.get("receipt") else {}
        usage = response.get("usage") if isinstance(response, dict) else None
        # Completed supported receipts are deduplicated by #818. Held receipts
        # can share IDs, so they are accounted in the separate ledger below.
        if entry.get("state") == "done":
            for key in ("prompt_tokens", "completion_tokens", "total_tokens"):
                c[key] = usage[key]
            try:
                flagged, answer, findings = decode_review(response["choices"][0]["message"]["content"])
                c.update(parsed=1, tp=len(flagged & expected), fp=len(flagged-expected),
                         clean_parsed=int(not expected), clean_flagged=int(not expected and bool(flagged)),
                         check_ok=int(answer == case.answer),
                         strict_pass=int(flagged == expected and answer == case.answer))
                audits.append(dict(blind_id=job["id"], case=case_id, question=case.question,
                                   solution=case.candidate(variant), findings=findings,
                                   check_answer=answer, correct_check=case.answer, target_steps=sorted(expected),
                                   reference=case.steps,
                                   criterion=(case.faults[variant][2] if expected else "Все шаги корректны.")))
            except (ValueError, TypeError):
                c["invalid"] = 1
        else:
            c["missing"] = 1
            c["usage_unknown"] = int(entry.get("attempts", 0) > 0 and not usage)
        c["missed_or_unanswered"] = len(expected) - c["tp"]
        counts.setdefault(method, new_stats()).update(c)
        topics.setdefault((method, case_id[0]), new_stats()).update(c)
        outcomes[case_id, variant, method] = c["strict_pass"] if c["parsed"] else None
    paired = Counter(dict.fromkeys(("both direct_only verify_only neither incomplete").split(), 0))
    for case_id, variant in sorted({(i, v) for i, v, _ in outcomes}):
        a, b = (outcomes[case_id, variant, m] for m in METHODS)
        paired["incomplete" if None in (a,b) else ("both" if a and b else "direct_only" if a
               else "verify_only" if b else "neither")] += 1
    def receipts(method, group=None):
        return [journal[j["id"]] for j, case_id, _, m in rows
                if j["id"] in journal and method==m and (group is None or case_id[0]==group)]
    return ({"methods": {m:summarize(s,receipts(m)) for m,s in counts.items()},
             "topics": {f"{m}/{g}":summarize(s,receipts(m,g)) for (m,g),s in topics.items()},
             "paired": dict(paired)}, audits)


def rate_reasons(audits, ratings):
    """Blind key is stable across exports; do not award credit for missing ratings."""
    if not isinstance(ratings, list):
        raise ValueError("Ожидается список оценённых рецензий")
    eligible = {a["blind_id"]: a for a in audits}
    seen = set()
    result = {}
    for row in ratings:
        if not isinstance(row, dict) or set(row) != {"blind_id", "reason_ok", "extra_false_claims"}:
            raise ValueError("Неверные поля ручной оценки")
        key = row["blind_id"]
        if key not in eligible or key in seen:
            raise ValueError("Незнакомая или повторная слепая метка")
        if type(row["reason_ok"]) is not bool or type(row["extra_false_claims"]) is not int or row["extra_false_claims"] < 0:
            raise ValueError("Требуются логическая оценка и неотрицательное число ложных утверждений")
        if row["reason_ok"] and row["extra_false_claims"]:
            raise ValueError("Содержательно верная рецензия не может содержать ложные утверждения")
        seen.add(key)
        result[key] = row
    return result


def rated_summary(rows, audits, ratings):
    scored = rate_reasons(audits, ratings)
    results = {}
    for method in METHODS:
        ids = {j["id"] for j, _, _, m in rows if m==method}
        selected = [scored[k] for k in ids & scored.keys()]
        accepted = sum(r["reason_ok"] for r in selected)
        results[method] = dict(rated=len(selected), planned=len(ids), reason_ok=accepted,
                               reason_ok_rate_among_rated=ratio(accepted,len(selected)),
                               extra_false_claims=sum(r["extra_false_claims"] for r in selected))
    return results


def billed(entries):
    ids, missing = {}, 0
    for entry in entries:
        reply = json.loads(entry["receipt"]) if entry.get("receipt") else {}
        identifier = reply.get("id") if isinstance(reply, dict) else None
        usage = reply.get("usage") if isinstance(reply, dict) else None
        if isinstance(identifier, str) and identifier and isinstance(usage, dict) and type(usage.get("total_tokens")) is int and usage["total_tokens"] >= 0:
            ids[identifier] = usage["total_tokens"]
        elif entry["attempts"] and entry["state"] not in ("retry",) and not (entry.get("note") or "").startswith("Confirmed zero-charge 429"):
            missing += 1
    return dict(known_total_tokens=sum(ids.values()), distinct_receipts=len(ids), attempts_without_known_usage=missing)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("plan","run","score","status","reconcile"))
    parser.add_argument("--scope", choices=("pilot","full"), default="pilot")
    parser.add_argument("--engine", type=Path, help="ZIP из комментария #818")
    parser.add_argument("--approve-plan", help="SHA-256 явно согласованного плана")
    parser.add_argument("--receipt", type=Path)
    parser.add_argument("--ratings", type=Path, help="Слепая разметка причин для содержательного сравнения")
    parser.add_argument("--audit", type=Path, help="Локальный JSON для чтения обезличенных пояснений")
    args = parser.parse_args()
    bank = load_bank()
    jobs, rows, fingerprint = design(bank, args.scope)
    bank_sha = sha(encode([vars(bank[key]) for key in sorted(bank)]))
    if args.action == "plan":
        print(json.dumps(dict(scope=args.scope, plan=fingerprint, bank_sha256=bank_sha, reviews=len(rows), probe=1,
                              total=len(jobs), input_characters=sum(len(j["prompt"]) for j in jobs),
                              max_output_tokens=4096*len(rows)+16,
                              request_keys=[j["request_key"] for j in jobs]), indent=2))
        return 0
    engine = pinned_engine(args.engine)
    verify_payloads(engine, jobs)
    # Pilot is a subset of full. One stable journal preserves receipts across both;
    # running a smaller set after expanding must never dispatch the extra jobs.
    state = STATE_ROOT
    if args.action == "run":
        if args.approve_plan != fingerprint or os.environ.get("CODESPACE_NAME") != engine.CODESPACE or not engine.runner.KEY:
            raise ValueError("Нужны подтверждённый план, указанный Codespace и штатный ключ")
        engine.runner.OPENER = engine.GuardedOpener(engine.runner.OPENER)
        # One outer scope lock also covers the selection check before #818 locks its journal.
        with engine.locked(state / "scope-lock"):
            if (state / "receipts.sqlite3").exists():
                allowed = {j["id"] for j in jobs}
                if any(r["id"] not in allowed for r in engine.snapshot(state)):
                    raise ValueError("В журнале есть другой или расширенный план; меньший запуск остановлен")
            return 0 if engine.dispatch(state, jobs, 2, engine.send) else 2
    if args.action == "status":
        engine.report(state)
        return 0
    if args.action == "reconcile":
        if not args.receipt:
            raise ValueError("Укажите сохранённую квитанцию --receipt")
        engine.reconcile(state, jobs, args.receipt)
        return 0
    raw = engine.snapshot(state) if (state / "receipts.sqlite3").exists() else []
    selected_ids = {j["id"] for j in jobs}
    selected = {r["id"]:r for r in raw if r["id"] in selected_ids}
    report, audits = evaluate(bank, rows, selected)
    report.update(scope=args.scope, plan=fingerprint, bank_sha256=bank_sha, ledger_including_probe=billed(selected.values()))
    if args.ratings:
        report["reason_quality"] = rated_summary(rows, audits, json.loads(args.ratings.read_text(encoding="utf-8")))
    if args.audit:
        with args.audit.open("x", encoding="utf-8") as f:
            json.dump(audits, f, ensure_ascii=False, indent=2)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    os.umask(0o077)
    try:
        sys.exit(main())
    except (OSError, ValueError) as error:
        sys.exit(str(error))
