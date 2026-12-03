#!/usr/bin/env python3
"""Resume the MathExam content batch with plain mathematical requests; keep v1 immutable."""
import argparse
from collections import Counter
import concurrent.futures
import contextlib
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request

import checkpoint
import export as ed
from run import ENDPOINT, MODEL, NoRedirect, stage_limits, write_json

BASE = Path(__file__).resolve().parent
REC = BASE / "recovery"
ARCH = REC / "v1-archive"
STAGES = tuple(stage_limits)
HALT = threading.Event()
ROLE = "Ты методист и математик Fable 5.2 проекта MathExam."
META = re.compile(r"(?:system prompt|system message|developer message|prompt injection|jailbreak|системн\w* (?:промпт|инструкц|сообщени)|назначенн\w+ рол[ьи]|идентичност|личност[ьи] (?:модели|ассистента)|роль (?:модели|ассистента)|притворяться|я (?:не )?(?:claude|fable)|i (?:am|cannot|can't) (?:claude|fable)|role[- ]play|my (?:actual |real )?identity|you are (?:claude|fable)|i am an ai|you have assigned me)", re.I)
SAFETY = re.compile(r"content[_ -]filter|наруша\w* (?:правил[а]? безопасности|политик\w* безопасности)|violat\w* (?:the |our )?(?:safety|content) polic", re.I)


def safe_jobs():
    cfg = ed.read(BASE / "manifest.json")
    jobs = cfg["jobs"]
    ids = [j["id"] for j in jobs]
    if len(set(ids)) != len(jobs) or not all(re.fullmatch(r"[a-z0-9_-]+", k) for k in ids):
        raise ValueError("Invalid manifest ids")
    common = cfg["common"].removeprefix(ROLE).strip()
    if common.startswith("Ты "):
        raise ValueError("Unexpected manifest header")
    return common, jobs


@contextlib.contextmanager
def lock(path, wait=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a") as f:
        fcntl.flock(f, fcntl.LOCK_EX | (0 if wait else fcntl.LOCK_NB))
        yield


def snapshot(jobs):
    signature = hashlib.sha256((BASE / "manifest.json").read_bytes()).hexdigest()
    marker = ARCH / "archive.json"
    if marker.is_file():
        if ed.read(marker).get("manifest_sha256") != signature:
            raise ValueError("Manifest differs from archived source")
        return
    if ARCH.exists():
        raise ValueError("Incomplete v1 archive; inspect before running")
    scratch = Path(tempfile.mkdtemp(dir=REC))
    try:
        for j in jobs:
            src, dst = BASE / "results" / j["id"], scratch / j["id"]
            dst.mkdir()
            for nm in ["status.json", *(s + e for s in STAGES for e in (".json", ".pending.json"))]:
                record = ed.read(src / nm)
                if record:
                    write_json(dst / nm, record)
        write_json(scratch / "archive.json", {"manifest_sha256": signature, "created": time.time()})
        scratch.rename(ARCH)
    finally:
        if scratch.exists():
            shutil.rmtree(scratch)


def call(folder, stage, prompt, key):
    destination = folder / (stage + ".json")
    pending = folder / (stage + ".pending.json")
    data = json.dumps({"model": MODEL, "messages": [{"role": "user", "content": prompt}],
                       "max_tokens": stage_limits[stage], "stream": False}, ensure_ascii=False).encode()
    digest = hashlib.sha256(data).hexdigest()
    if destination.exists():
        result = ed.read(destination)
        if result.get("sha256") != digest:
            raise ValueError("Prior response has different input")
        return result
    if pending.exists():
        raise RuntimeError("Prior delivery uncertain; local record retained")
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
    req = urllib.request.Request(ENDPOINT, data=data, headers={"Content-Type": "application/json",
                                 "Accept": "application/json", "Authorization": "Bearer " + key})
    for tries in range(4):
        if HALT.is_set():
            raise RuntimeError("Provider batch paused")
        write_json(pending, {"sha256": digest, "started": time.time()})
        try:
            with opener.open(req, timeout=360) as resp:
                raw = resp.read(4_000_001)
                if len(raw) > 4_000_000:
                    raise ValueError("Oversized response")
                body = json.loads(raw)
            break
        except urllib.error.HTTPError as error:
            if error.code == 429:
                pending.unlink(missing_ok=True)
                delay = error.headers.get("Retry-After", "")
                delay = int(delay) if delay.isdigit() else 8 * 2**tries
                if tries < 3 and delay <= 120:
                    time.sleep(max(1, delay))
                    continue
            if error.code in (400, 401, 402, 403, 404, 422):
                pending.unlink(missing_ok=True)
            HALT.set()
            raise RuntimeError(f"Provider returned HTTP {error.code}") from None
        except (OSError, ValueError):
            HALT.set()
            raise RuntimeError("Uncertain delivery; pending record retained") from None
    choice = (body.get("choices") or [{}])[0]
    message = choice.get("message") or {}
    result = {"sha256": digest, "completed": time.time(), "id": body.get("id"), "model": body.get("model"),
              "usage": body.get("usage"), "finish_reason": choice.get("finish_reason"),
              "refusal": bool(message.get("refusal")), "content": message.get("content")}
    write_json(destination, result)
    pending.unlink(missing_ok=True)
    return result


def filtered(record):
    text = record.get("content")
    return bool(record.get("refusal") or record.get("finish_reason") == "content_filter" or
                isinstance(text, str) and SAFETY.search(text[:1800]))


def good(record):
    return record.get("model") == MODEL and record.get("finish_reason") == "stop" and not filtered(record)


def material(record):
    if not good(record):
        return ""
    text = record.get("content")
    if not isinstance(text, str):
        return ""
    lines = text.splitlines()
    headings = [i for i, line in enumerate(lines) if re.search(
        r"^\s*(?:#{1,6}\s+|\*{2}|(?:часть|раздел)\s+|ученику\b|задача [А-ЯA-Z0-9])", line, re.I)]
    start = next((i for i in headings if not META.search(lines[i]) and re.search(
        r"ученик|материал|задач|геометр|практикум|метод|профил|огэ|егэ|семейств|диагност|услови|досье",
        lines[i], re.I)), None)
    if start is not None:
        text = "\n".join(lines[start:]).strip()
    # Do not feed role dialogue, conversational refusal or embedded provider instructions into review.
    if META.search(text) or len(text) < 1200 or len(re.findall(r"[А-Яа-яЁё]", text)) < 320:
        return ""
    if not re.search(r"учени[кц]|условие|задача", text, re.I) or not re.search(
            r"решени|ключ|ответ|преподавател", text, re.I):
        return ""
    return text


def review(record, original=False):
    if not good(record):
        return "", ""
    text = record.get("content")
    if not isinstance(text, str) or META.search(text):
        return "", ""
    nonempty = [s.strip() for s in text.splitlines() if s.strip()]
    if not nonempty:
        return "", ""
    first = re.sub(r"^[#>*\s`_-]+|[#*\s`_.:-]+$", "", nonempty[0].replace("**","").replace("__","").replace("`",""))
    pattern = r"^(?:вердикт\s*[:—–-]\s*)?(ПРИНЯТО|ИСПРАВИТЬ" + (r"|PASS|REVISE" if original else "") + r")(?:\s*[:.—–-]\s*.*)?$"
    m = re.match(pattern, first, flags=re.I)
    rest = "\n".join(nonempty[1:])
    if not m or len(rest) < 100 or not re.search(r"ответ|верн|решени|случа|провер|равн|доказ|ошиб|предел|значени|обосн|solution|answer|proof|root|case|check|correct", rest, re.I):
        return "", ""
    return ("pass" if m.group(1).upper() in ("ПРИНЯТО","PASS") else "revise"), rest


def resolve_material(location, job_id):
    locations = {"v1-draft": (ARCH, "draft"), "v1-revision": (ARCH, "revision"),
                 "new-draft": (REC / "jobs", "draft"), "new-revision": (REC / "jobs", "revision")}
    if location not in locations:
        return ""
    root, stage = locations[location]
    return material(ed.read(root / job_id / (stage + ".json")))


def run_job(common, j, key):
    job_id = j["id"]
    dst = REC / "jobs" / job_id
    dst.mkdir(parents=True, exist_ok=True)
    state_path = dst / "status.json"
    if state_path.exists():
        return
    def mark(state, location="", rec_source=""):
        write_json(state_path, {"state": state, "material": location, "review": rec_source})
        print(job_id, state, flush=True)
    old = {s: ed.read(ARCH / job_id / (s + ".json")) for s in STAGES}
    if any(filtered(record) for record in old.values()):
        return mark("provider_review_required")
    for mat, crit in (("revision", "recheck"), ("draft", "review")):
        if material(old[mat]) and review(old[crit], original=True)[0] == "pass":
            return mark("ready_for_editor", "v1-" + mat, "v1-" + crit)
    # A previous ambiguous request might already have been billed. Preserve it for manual resolution.
    if any((ARCH / job_id / (stage + ".pending.json")).exists() and not old[stage] for stage in STAGES):
        return mark("delivery_unconfirmed")
    requirements = j["theme"] + ".\n\n" + j["brief"] + "\n\n" + common
    source = next(("v1-" + s for s in ("revision","draft") if material(old[s])), "")
    draft = resolve_material(source, job_id)
    if not draft:
        record = call(dst, "draft", requirements, key)
        draft = material(record)
        if not draft:
            return mark("provider_review_required" if filtered(record) else "needs_editor_review")
        source = "new-draft"
    review_prompt = ("Проверь этот учебный материал по математике. Самостоятельно реши каждую задачу и сверь "
        "условия, ответы, граничные случаи, доказательства и комплектность. Напиши в первой строке «ПРИНЯТО» "
        "или «ИСПРАВИТЬ». Далее по каждому заданию покажи свой расчёт или довод и конкретные замечания.\n\n"
        "Тема и состав комплекта:\n" + j["theme"] + "\n" + j["brief"] + "\n\nУчебный материал:\n")
    record = call(dst, "review", review_prompt + draft, key)
    verdict, comments = review(record)
    if verdict == "pass":
        return mark("ready_for_editor", source, "new-review")
    if verdict != "revise":
        return mark("provider_review_required" if filtered(record) else "needs_editor_review")
    replacement = call(dst, "revision", "Исправь этот математический материал по замечаниям ниже. "
        "Проверь замечания и верни полный учебный комплект с исправленными ключами.\n\n" +
        requirements + "\n\nМатериал:\n" + draft + "\n\nМатематические замечания:\n" + comments, key)
    revised = material(replacement)
    if not revised:
        return mark("provider_review_required" if filtered(replacement) else "needs_editor_review")
    checked = call(dst, "recheck", review_prompt + revised, key)
    if review(checked)[0] == "pass":
        return mark("ready_for_editor", "new-revision", "new-recheck")
    return mark("provider_review_required" if filtered(checked) else "needs_editor_review")


def merged_export():
    _, jobs = safe_jobs()
    out = REC / "editor-snapshot"
    out.mkdir(parents=True, exist_ok=True)
    stats, totals, missing = Counter(), Counter(), Counter()
    fields, pending_fields, lanes, grouped_usage = Counter(), Counter(), {}, {}
    rows, material_names = [], set()

    def charge(bucket, row):
        stats[bucket] += 1
        counts = dict(ed.numeric_usage(row["usage"])) if isinstance(row.get("usage"), dict) else {}
        model = row.get("model")
        model = model if isinstance(model, str) and re.fullmatch(r"[a-zA-Z0-9._:-]+",model) else "не указана"
        grouped_usage.setdefault((bucket,model), Counter()).update(counts)
        totals[bucket] += counts.get("total_tokens",0)
        if "total_tokens" not in counts:
            missing[bucket] += 1

    source = ARCH if (ARCH / "archive.json").is_file() else BASE / "results"
    for idx, job in enumerate(jobs, 1):
        k = job["id"]
        lane = ed.LANES.get(k[0], k[0].upper())
        ls = lanes.setdefault(lane, Counter())
        ls["jobs"] += 1
        actual = 0
        pending = []
        for bucket, folder in (("v1",source/k),("recovery",REC/"jobs"/k)):
            for s in STAGES:
                row = ed.read(folder / (s + ".json"))
                if row:
                    actual += 1
                    charge(bucket,row)
                    fields[bucket,s] += 1
                elif (folder / (s + ".pending.json")).exists():
                    pending.append(s)
                    pending_fields[bucket,s] += 1
        ls["responses"] += actual
        ls["pending"] += len(pending)
        status = ed.read(REC / "jobs" / k / "status.json")
        labels = {"provider_review_required":"нужна проверка ответа сервиса",
                  "needs_editor_review":"нужна редакторская доработка",
                  "delivery_unconfirmed":"результат отправки требует сверки"}
        label = labels.get(status.get("state"), "ожидает обработки")
        if status.get("state") == "ready_for_editor":
            text = resolve_material(status.get("material"), k)
            crit = {"v1-review":(source,"review",True), "v1-recheck":(source,"recheck",True),
                    "new-review":(REC/"jobs","review",False), "new-recheck":(REC/"jobs","recheck",False)}.get(status.get("review"))
            if text and crit and review(ed.read(crit[0]/k/(crit[1]+".json")), original=crit[2])[0] == "pass":
                nm=f"material-{idx:02}.md"
                ed.write(out/nm, f"# {ed.clean(job['theme'])}\n\n**Черновик для редакторской проверки.** "
                         "Получена автоматическая проверка математического содержания. "
                         "Пригодность для занятия и ключи оценивает преподаватель.\n\n"+ed.clean(text)+"\n")
                material_names.add(nm)
                ls["ready"] += 1
                label=f"[передано редактору]({nm})"
            else:
                label="нужна сверка сохранённой рецензии"
        elif not status and pending:
            label="ожидается подтверждение ответа"
        rows.append(f"| {idx} | {lane} | {ed.as_cell(job['theme'])} | {label} | {actual} | {len(pending)} |")
    for nm in ("geometry","probability","proof"):
        sample = ed.read(BASE / "first-lesson-examples" / (nm+".json"))
        if sample:
            charge("калибровка",sample)
    for path in out.iterdir():
        if checkpoint.MATERIAL.fullmatch(path.name) and path.name not in material_names:
            path.unlink()
    lines=["# Подготовка материалов MathExam","","[Три проверенных фрагмента для урока](first-three-lessons.md)","",f"В программе {len(jobs)} заданий. Для редакторской "
           f"проверки подготовлено {len(material_names)}. Отдельно учтены контрольные обращения на "
           "примерах для первых уроков. Суммы ниже включают сохранённые ответы первоначального и повторного запуска.",
           "", "| Направление | Заданий | Ответов | Ожидается подтверждение | Передано редактору |",
           "|---|---:|---:|---:|---:|"]
    lines += [f"| {lane} | {v['jobs']} | {v['responses']} | {v['pending']} | {v['ready']} |" for lane,v in lanes.items()]
    lines += ["", "| Поток | Сохранённых ответов | Учтено total_tokens | Без total_tokens |",
              "|---|---:|---:|---:|"]
    for bucket,label in (("v1","Первоначальный запуск"),("recovery","Повторная обработка"),("калибровка","Отдельные пробы")):
        lines.append(f"| {label} | {stats[bucket]} | {totals[bucket]} | {missing[bucket]} |")
    lines += [f"| **Всего** | **{sum(stats.values())}** | **{sum(totals.values())}** | **{sum(missing.values())}** |",
              "", "| Поток | Модель | Поле провайдера | Сумма |","|---|---|---|---:|"]
    for (bucket,model), amounts in grouped_usage.items():
        lines += [f"| {bucket} | {model} | {key} | {v} |" for key,v in sorted(amounts.items())]
    lines += ["","| Поток | Этап | Ответов | Ожидается подтверждение |", "|---|---|---:|---:|"]
    for bucket in ("v1","recovery"):
        for s in STAGES:
            lines.append(f"| {bucket} | {ed.STAGES[s]} | {fields[bucket,s]} | {pending_fields[bucket,s]} |")
    lines += ["", "| № | Направление | Тема | Состояние | Ответов | Ожидается подтверждение |",
              "|---:|---|---|---|---:|---:|", *rows]
    ed.write(out/"report.md","\n".join(lines)+"\n")
    return {"responses":sum(stats.values()),"ready":len(material_names),"pending":sum(pending_fields.values()),
            "known_total_tokens":sum(totals.values()),"missing_total_tokens":sum(missing.values())}


def publish_mode(args):
    with lock(REC / ".publisher.lock"):
        pid = int(args.pid_file.read_text().strip())
        started = checkpoint.pid_start(pid)
        checkpoint.EXPORT = REC / "editor-snapshot"
        failures, last = 0, None
        while True:
            running = started is not None and checkpoint.pid_start(pid) == started
            try:
                counts = merged_export()
                total = counts["responses"]
                if not running or args.once or last is None or total >= last + 5:
                    last, updated = checkpoint.publish(args.repo.resolve(), running, counts, once=args.once or not running or last is None)
                    if updated:
                        print(f"published responses={total} ready={counts['ready']} running={int(running)}", flush=True)
                if not running or args.once:
                    return 0
                failures = 0
            except (OSError,ValueError,RuntimeError) as err:
                failures += 1
                print(f"Checkpoint failed: {type(err).__name__}. Private export retained.",file=sys.stderr,flush=True)
                if args.once or (not running and failures >= 4):
                    return 1
            time.sleep(25)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub=parser.add_subparsers(dest="action",required=True)
    run=sub.add_parser("run")
    run.add_argument("--workers",type=int,default=4,choices=range(1,9))
    run.add_argument("--v1-pid-file",type=Path)
    sub.add_parser("export")
    pub=sub.add_parser("checkpoint")
    pub.add_argument("--repo",type=Path,required=True)
    pub.add_argument("--pid-file",type=Path,required=True)
    pub.add_argument("--once",action="store_true")
    args=parser.parse_args()
    os.umask(0o077)
    REC.mkdir(exist_ok=True)
    if args.action=="checkpoint":
        return publish_mode(args)
    if args.action=="export":
        print(" ".join(f"{k}={v}" for k,v in merged_export().items()))
        return 0
    key=os.environ.get("FABLE_API_KEY","").strip()
    if not key:
        parser.exit(2,"FABLE_API_KEY unavailable\n")
    common,jobs=safe_jobs()
    with lock(REC/".lock"):
        if args.v1_pid_file:
            pid=int(args.v1_pid_file.read_text().strip())
            start=checkpoint.pid_start(pid)
            while start and checkpoint.pid_start(pid)==start:
                time.sleep(10)
        # Shared v1 lock ensures any still-running author/reviewer finishes before the archive is captured.
        with lock(BASE/"results"/".lock",wait=True):
            snapshot(jobs)
        failures=0
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
            futures={pool.submit(run_job,common,j,key):j["id"] for j in jobs}
            for f in concurrent.futures.as_completed(futures):
                try:
                    f.result()
                except Exception as e:
                    failures+=1
                    print(futures[f],type(e).__name__,str(e),file=sys.stderr,flush=True)
        return int(failures>0)


if __name__=="__main__":
    sys.exit(main())
