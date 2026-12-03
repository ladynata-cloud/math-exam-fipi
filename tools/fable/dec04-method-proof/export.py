#!/usr/bin/env python3
"""Read private stage checkpoints and export a snapshot for the MathExam editor."""
import argparse
from collections import Counter, defaultdict
from datetime import datetime, timezone
import json
import math
import os
from pathlib import Path
import re
import tempfile

from run import has_receipt

BASE = Path(__file__).resolve().parent
STAGES = {"draft": "авторский материал", "review": "рецензия",
          "revision": "исправление", "recheck": "повторная рецензия"}
LANES = {"a": "Выбор метода", "b": "Диагностика первой части", "c": "Письменное решение"}
MODEL = "claude-fable-5-2"


def read(path):
    if path.is_symlink():
        raise ValueError("Unexpected symlink in source")
    if not path.exists():
        return {}
    if not path.is_file() or path.stat().st_size > 4_500_000:
        raise ValueError("Invalid source file")
    obj = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(obj, dict):
        raise ValueError("Invalid source object")
    return obj


def write(path, content):
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as out:
        out.write(content)
        out.flush()
        os.fsync(out.fileno())
    os.replace(out.name, path)


def numeric_usage(values, prefix=""):
    for key, value in values.items():
        name = f"{prefix}.{key}" if prefix else key
        if not re.fullmatch(r"[a-zA-Z0-9._-]+", name):
            continue
        if isinstance(value, dict):
            yield from numeric_usage(value, name)
        elif type(value) in (float, int) and math.isfinite(value) and value >= 0:
            yield name, value


def receipt_usage(record, seen):
    """Return None for unverified usage, {} for an exact copy, or new numeric fields."""
    if not has_receipt(record):
        return None
    response_id = record["id"]
    fields = dict(numeric_usage(record["usage"]))
    signature = (record.get("model"), record.get("sha256"), fields)
    if response_id in seen:
        if signature != seen[response_id]:
            raise ValueError("Inconsistent copies of a provider receipt; reconcile before reporting usage")
        return {}
    seen[response_id] = signature
    return fields


def clean(text):
    return re.sub(r"\b(?:chatcmpl[-_]|req[-_]|msg[-_])[A-Za-z0-9_-]+", "[скрыто]", text)


def as_cell(text):
    return clean(text).replace("|", "\\|").replace("\n", " ")


def export(manifest_path, output):
    jobs = read(manifest_path)["jobs"]
    source_dir = manifest_path.parent
    results = source_dir / "results"
    if results.is_symlink() or output == source_dir or output == results or results in output.parents:
        raise ValueError("Choose a separate output directory")
    output.mkdir(parents=True, exist_ok=True)
    # A generated directory is safe to refresh; unrelated files must remain untouched.
    marker = output / ".mathexam-export"
    if marker.is_symlink() or (any(output.iterdir()) and not marker.exists()):
        raise ValueError("Output must be empty or a previous MathExam export directory")
    write(marker, "MathExam editor export v1\n")

    lane_counts = defaultdict(Counter)
    usage = defaultdict(Counter)
    missing = Counter()
    stage_counts = Counter()
    pending_counts = Counter()
    rows = []
    written = set()
    seen = set()
    receipt_ids = {}
    duplicate_receipts = 0
    for index, job in enumerate(jobs, 1):
        key = job["id"]
        if not re.fullmatch(r"[A-Za-z0-9_-]+", key) or key in seen:
            raise ValueError("Invalid or duplicate manifest job identifier")
        seen.add(key)
        lane = LANES.get(key[0].lower(), "Другие темы")
        lane_counts[lane]["jobs"] += 1
        directory = results / key
        if directory.is_symlink():
            raise ValueError("Unexpected job directory symlink")
        records, pending = {}, []
        for stage in STAGES:
            record = read(directory / f"{stage}.json")
            if not record:
                if read(directory / f"{stage}.pending.json"):
                    pending.append(stage)
                    pending_counts[stage] += 1
                continue
            records[stage] = record
            stage_counts[stage] += 1
            model = record.get("model")
            model = model if isinstance(model, str) and re.fullmatch(r"[A-Za-z0-9._:-]+", model) else "не указана"
            counts = receipt_usage(record, receipt_ids)
            if counts is None:
                missing[model] += 1
            elif counts:
                usage[model].update(counts)
            else:
                duplicate_receipts += 1

        state = read(directory / "status.json")
        final = {"draft.json": ("draft", "review"), "revision.json": ("revision", "recheck")}.get(state.get("material"))
        status = "ожидает запуска"
        if pending:
            status = "ожидается подтверждение ответа"
        elif records:
            status = "обработка или проверка"
        if state.get("state") == "needs_editor_review":
            status = "нужна доработка"
        if state.get("state") == "ready_for_editor" and final:
            material, verdict = (records.get(stage, {}) for stage in final)
            body = material.get("content")
            review = verdict.get("content")
            first_line = next((line.strip(" *`#.:\t\r") for line in (review or "").splitlines() if line.strip()), "") if isinstance(review, str) else ""
            if (isinstance(body, str) and body.strip() and first_line.upper() == "PASS"
                    and all(has_receipt(x) and not x.get("refusal") and x.get("finish_reason") == "stop"
                            and x.get("model") == MODEL for x in (material, verdict))):
                name = f"material-{index:02}.md"
                write(output / name, f"# {clean(job['theme'])}\n\n**Черновик для редакторской проверки.** "
                      "Получена положительная автоматическая рецензия. Математические ключи "
                      "и пригодность для занятия оценивает преподаватель.\n\n" + clean(body).strip() + "\n")
                status = f"[передано редактору]({name})"
                written.add(name)
                lane_counts[lane]["ready"] += 1
            else:
                status = "требуется сверка результата рецензии"
        elif state.get("state") == "ready_for_editor":
            status = "требуется сверка результата рецензии"
        lane_counts[lane]["stages"] += len(records)
        lane_counts[lane]["pending"] += len(pending)
        rows.append((index, lane, as_cell(job["theme"]), status, len(records),
                     ", ".join(STAGES[s] for s in pending) or "—"))
    for entry in output.iterdir():
        if re.fullmatch(r"material-\d+\.md", entry.name) and entry.name not in written:
            entry.unlink()
    lines = ["# Ход подготовки материалов MathExam", "",
             "Сводка на " + datetime.now(timezone.utc).strftime("%Y-%m-%d, %H:%M UTC") + ".",
             "", f"Всего заданий по манифесту — {len(jobs)}. Материалов для редакторской проверки — {len(written)}. "
             "Запись об ожидаемом ответе означает отправку или неопределённый исход после прерывания.",
             "", "| Направление | Заданий | Ответов сохранено | Ожидается подтверждение | Передано редактору |",
             "|---|---:|---:|---:|---:|"]
    for lane, counts in lane_counts.items():
        lines.append(f"| {lane} | {counts['jobs']} | {counts['stages']} | {counts['pending']} | {counts['ready']} |")
    lines += ["", "| Этап | Ответов сохранено | Ожидается подтверждение |", "|---|---:|---:|"]
    lines += [f"| {label} | {stage_counts[k]} | {pending_counts[k]} |" for k,label in STAGES.items()]
    lines += ["", "## Расход по сохранённым ответам", ""]
    if usage:
        lines += ["| Модель | Поле провайдера | Сумма |", "|---|---|---:|"]
        for model, values in usage.items():
            lines += [f"| {model} | {k} | {v} |" for k,v in sorted(values.items())]
        lines.append("")
    for model, n in missing.items():
        lines.append(f"Для модели {model} ожидают сверки идентификатора или расхода {n} записей.")
    lines.append(f"Подтверждённых уникальных квитанций — {len(receipt_ids)}. "
                 f"Повторных копий — {duplicate_receipts}.")
    lines += ["", "## Задания", "", "| № | Направление | Тема | Состояние | Ответов | Ожидаемый этап |",
              "|---:|---|---|---|---:|---|"]
    lines += ["| " + " | ".join(str(x) for x in row) + " |" for row in rows]
    write(output / "report.md", "\n".join(lines) + "\n")
    print(f"jobs={len(jobs)} ready={len(written)} responses={sum(stage_counts.values())} "
          f"pending={sum(pending_counts.values())} known_total_tokens={sum(v['total_tokens'] for v in usage.values())} "
          f"missing_total_tokens={sum(missing.values())}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, default=BASE / "manifest.json")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    os.umask(0o077)
    try:
        export(args.manifest.resolve(), args.output.resolve())
    except (OSError, ValueError, KeyError) as error:
        parser.exit(1, f"Export failed: {error}\n")
