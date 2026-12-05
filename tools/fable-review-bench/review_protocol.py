"""Offline extraction, adjudication and paired reporting for mathematical reviews."""
from collections import Counter
from fractions import Fraction
import hashlib
import json
import re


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


# Only a complete object or a single, unambiguous wrapper is recoverable.
# In particular, never scan inside a malformed object for a usable fragment.
FENCE = re.compile(r"^[ \t]*```(?:json)?[ \t]*\r?\n(.*?)^[ \t]*```[ \t]*\r?$",
                   re.IGNORECASE | re.MULTILINE | re.DOTALL)


def extract_review(text):
    if not isinstance(text, str):
        return "invalid", None
    try:
        return "strict", decode_review(text)
    except (ValueError, RecursionError):
        pass
    fences = list(FENCE.finditer(text))
    if "```" in text:
        if len(fences) != 1 or text.count("```") != 2:
            return "invalid", None
        match = fences[0]
        outside = text[:match.start()] + text[match.end():]
        # TeX sets in mathematical prose are common. A competing JSON object
        # or an array of objects outside the fence makes extraction ambiguous.
        if re.search(r'\{\s*(?:"|\})', outside):
            return "invalid", None
        body = match[1]
        mode = "fence_and_text" if outside.strip() else "fence"
    else:
        start = text.find("{")
        if start < 0 or any(ch in text[:start] for ch in "[]}"):
            return "invalid", None
        try:
            _, size = json.JSONDecoder().raw_decode(text[start:])
        except (ValueError, RecursionError):
            return "invalid", None
        if any(ch in text[start+size:] for ch in "{}[]"):
            return "invalid", None
        body, mode = text[start:start+size], "surrounding_text"
    try:
        return mode, decode_review(body)
    except (ValueError, RecursionError):
        return "invalid", None


def require_fields(row, fields):
    if not isinstance(row, dict) or set(row) != set(fields.split()):
        raise ValueError("Неверные поля независимой оценки: " + fields)


def prose(value):
    return isinstance(value, str) and bool(value.strip())


def fraction(value):
    if not isinstance(value, str) or not re.fullmatch(r"-?\d{1,12}(?:/[1-9]\d{0,11}|\.\d{1,12})?", value):
        raise ValueError("Требуется целое, десятичное или обыкновенная дробь")
    return Fraction(value)


def check_claim(claim, audit):
    """A blind adjudicator quotes and transcribes the assertion, never Fable."""
    if not isinstance(claim, dict) or not prose(claim.get("quote")) or claim["quote"] not in audit["raw"]:
        raise ValueError("Для каждого утверждения нужна дословная цитата из полного ответа")
    kind = claim.get("kind")
    if kind == "c01_parts":
        require_fields(claim, "quote kind parts")
        parts = claim["parts"]
        if audit["case"] != "C01" or not isinstance(parts, list) or not 1 <= len(parts) <= 128 or any(type(x) is not int for x in parts):
            raise ValueError("Ожидается список частей разбиения для C01")
        return "pass" if sum(parts) == 15 and all(x > 0 and x % 2 for x in parts) else "fail"
    if kind == "arithmetic":
        require_fields(claim, "quote kind left op right result")
        a, b, expected = (fraction(claim[k]) for k in ("left", "right", "result"))
        op = claim["op"]
        if op not in ("+", "-", "*", "/"):
            raise ValueError("Неизвестное арифметическое действие")
        if op == "/" and b == 0:
            return "fail"
        calculate = {"+": lambda: a+b, "-": lambda: a-b, "*": lambda: a*b, "/": lambda: a/b}
        return "pass" if calculate[op]() == expected else "fail"
    if kind == "manual":
        require_fields(claim, "quote kind verdict evidence")
        if claim["verdict"] in ("pass", "fail", "unresolved") and prose(claim["evidence"]):
            return claim["verdict"]
    raise ValueError("Нужны независимый пересчёт или обоснованный предметный вердикт")


def adjudicate(row, audit):
    require_fields(row, "blind_id reason_ok false_objections evidence claims inventory_complete")
    if (type(row["reason_ok"]) is not bool or type(row["inventory_complete"]) is not bool
            or type(row["false_objections"]) is not int or row["false_objections"] < 0
            or not prose(row["evidence"]) or not isinstance(row["claims"], list)):
        raise ValueError("Нужна оценка всего ответа и объяснение по решению и критерию")
    verdicts = Counter(check_claim(claim, audit) for claim in row["claims"])
    if (not row["reason_ok"] or row["false_objections"] or verdicts["fail"]):
        status = "fail"
    elif not row["inventory_complete"] or verdicts["unresolved"]:
        status = "pending"
    else:
        status = "pass"
    return status, verdicts


def score_layers(bank, rows, journal, decisions):
    stats, audits, outcomes = {}, [], {}
    if not isinstance(decisions, list):
        raise ValueError("Ожидается список независимых оценок")
    by_id = {}
    for d in decisions:
        if not isinstance(d, dict) or not prose(d.get("blind_id")) or d["blind_id"] in by_id:
            raise ValueError("Повтор или отсутствие слепой метки")
        by_id[d["blind_id"]] = d
    fields = ("planned received missing strict fence fence_and_text surrounding_text invalid extracted "
              "clean_planned clean_extracted clean_flagged extra_steps missed_steps correct_check exact_steps_check "
              "adjudicated false_objections claims_pass claims_fail claims_unresolved math_pass math_fail math_pending")
    for job, case_id, variant, method in rows:
        c = stats.setdefault(method, Counter(dict.fromkeys(fields.split(), 0)))
        case = bank[case_id]
        clean = variant == "ok"
        expected = set() if clean else {case.faults[variant][0]}
        c.update(planned=1, clean_planned=int(clean))
        pair = outcomes.setdefault((case_id, variant), {})
        pair[method] = "pending"
        entry = journal.get(job["id"], {})
        if entry.get("state") != "done":
            c.update(missing=1, math_pending=1)
            continue
        raw = json.loads(entry["receipt"])["choices"][0]["message"]["content"]
        mode, review = extract_review(raw)
        c.update(received=1)
        c[mode] += 1
        if review is None:
            c["math_pending"] += 1
            continue
        flagged, answer, findings = review
        exact = expected == flagged and answer == case.answer
        c.update(extracted=1, clean_extracted=int(clean), clean_flagged=int(clean and bool(flagged)),
                 extra_steps=len(flagged-expected), missed_steps=len(expected-flagged),
                 correct_check=int(answer == case.answer), exact_steps_check=int(exact))
        audit = dict(case=case_id, question=case.question, solution=case.candidate(variant),
                     reference=case.steps, criterion="Все шаги корректны." if clean else case.faults[variant][2],
                     target_steps=sorted(expected), control_question=case.check, correct_check=case.answer,
                     findings=findings, check=answer, raw=raw)
        identity = json.dumps([job["id"], audit], ensure_ascii=False, sort_keys=True).encode()
        key = audit["blind_id"] = hashlib.sha256(identity).hexdigest()
        audits.append(audit)
        judgement = by_id.pop(key, None)
        status = "pending"
        if judgement is not None:
            status, claims = adjudicate(judgement, audit)
            c.update(adjudicated=1, false_objections=judgement["false_objections"])
            for result, number in claims.items():
                c["claims_"+result] += number
        if not exact:
            status = "fail"
        c["math_"+status] += 1
        pair[method] = status
    if by_id:
        raise ValueError("Незнакомая или устаревшая оценка")
    paired = Counter(dict.fromkeys(("both", "direct_only", "verify_only", "neither", "pending"), 0))
    for pair in outcomes.values():
        a, b = (pair.get(m, "pending") for m in ("direct", "verify"))
        if "pending" in (a, b):
            paired["pending"] += 1
        elif a == b:
            paired["both" if a == "pass" else "neither"] += 1
        else:
            paired["direct_only" if a == "pass" else "verify_only"] += 1
    return {"methods": dict(stats), "paired_math": paired}, sorted(audits, key=lambda a: a["blind_id"])
