#!/usr/bin/env python3
"""Read a single Git snapshot. No checkout scans, JavaScript or site changes.

python3 tools/audit_school_architecture.py --ref HEAD --markdown ../summary.md --csv ../internal.csv

The summary contains only counts. The CSV includes paths and titles and must stay private.
This navigation audit does not replace trainer-inventory or authorize publication.
"""
import argparse
from collections import Counter, defaultdict, deque
import csv
import hashlib
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import quote, unquote, urljoin, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://mathexam.space/"
REGISTRIES = ("courses/catalog.json", "trainers/board-compat.json",
              "downloads/trainers-manifest.json", "tools/seo-public-pages.json", "sitemap.xml")
HUBS = ("index.html", "trainers/index.html", "courses/index.html", "topics/index.html")
LABELS = {"site": "Основные страницы", "archive": "Архив", "offline": "Скачивание или автономная копия",
          "book": "Ссылки и зафиксированные редакции книг", "technical": "Служебные файлы и шаблоны"}


def snapshot(ref):
    """Resolve once, then request regular blobs by object ID, one at a time."""
    env = dict(os.environ, GIT_NO_LAZY_FETCH="1", GIT_NO_REPLACE_OBJECTS="1")

    def git(*args):
        return subprocess.check_output(["git", *args], cwd=ROOT, env=env)

    commit = git("rev-parse", "--verify", "--end-of-options", ref + "^{commit}").decode().strip()
    files = {}
    for record in git("ls-tree", "-rz", commit).split(b"\0"):
        if not record:
            continue
        meta, name = record.split(b"\t", 1)
        mode, kind, oid = meta.split()
        if kind == b"blob" and mode in (b"100644", b"100755"):
            path = name.decode("utf-8")
            if path.lower().endswith((".htm", ".html")) or path in REGISTRIES:
                files[path] = oid
    missing = set(REGISTRIES + HUBS) - files.keys()
    if missing:
        raise ValueError("Отсутствуют обязательные источники: " + ", ".join(sorted(missing)))

    def blobs():
        with subprocess.Popen(["git", "cat-file", "--batch"], cwd=ROOT, env=env,
                              stdin=subprocess.PIPE, stdout=subprocess.PIPE) as proc:
            for path, oid in sorted(files.items()):
                proc.stdin.write(oid + b"\n")
                proc.stdin.flush()
                header = proc.stdout.readline().split()
                if len(header) != 3 or header[:2] != [oid, b"blob"]:
                    raise ValueError(f"Недоступен объект Git для {path}")
                size = int(header[2])
                data = proc.stdout.read(size)
                if len(data) != size or proc.stdout.read(1) != b"\n":
                    raise ValueError(f"Неполные данные Git для {path}")
                yield path, data
            proc.stdin.close()
            if proc.wait():
                raise ValueError("Ошибка git cat-file")
    return commit, blobs()


def classify(path):
    parts = path.lower().split("/")
    top, name = parts[0], parts[-1]
    if (top in {"docs", "tools", "_includes", "_layouts", "assistant-service", "board-server", "content-drafts",
                "private", "admin", "account"} or "drafts" in parts or "src" in parts
            or name.startswith("yandex_") or path == "404.html"):
        return "technical", "service"
    if {"downloads", "download", "offline"} & set(parts) or name == "offline.html":
        return "offline", "download"
    if any(p.startswith("archive") for p in parts) or name.endswith("-old.html"):
        return "archive", "archive"
    if top in {"b", "book"}:
        return "book", "short_link" if top == "b" else "edition"
    if path.startswith(("books/oge-live/", "books/oge-directories/")):
        return "book", "book_entry"
    if path in HUBS:
        return "site", "hub"
    if "trainers" in parts or name.endswith("-trainer.html"):
        return "site", "trainer"
    if top in {"oge", "ege-baza", "ege-profil", "ege-profile", "exam-lab", "vpr"}:
        return "site", "exam"
    if top in {"courses", "school", "stereo-course", "learning", "soviet-math"} or top.startswith("geometry-"):
        return "site", "course"
    return "site", {"topics": "topic", "articles": "article", "books": "book_resource",
                    "route": "route", "pedagogam": "teacher", "kollegam": "teacher"}.get(top, "other")


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hrefs = set()
        self.base = None
        self.title = []
        self.in_title = self.noindex = self.redirect = False
        self.template = 0
        self.svg = 0

    def handle_starttag(self, tag, attrs):
        if tag == "template":
            self.template += 1
        if self.template:
            return
        attrs = {k: v or "" for k, v in attrs}
        if tag in ("a", "area") and attrs.get("href"):
            self.hrefs.add(attrs["href"])
        elif tag == "base" and "href" in attrs and self.base is None:
            self.base = attrs["href"]
        elif tag == "svg":
            self.svg += 1
        elif tag == "title" and not self.svg and not self.title:
            self.in_title = True
        elif tag == "meta":
            if attrs.get("name", "").lower() == "robots":
                self.noindex |= bool({"none", "noindex"} & set(re.split("[,\\s]+", attrs.get("content", "").lower())))
            self.redirect |= attrs.get("http-equiv", "").lower() == "refresh"

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        elif tag == "template":
            self.template = max(0, self.template - 1)
        elif tag == "svg" and not self.template:
            self.svg = max(0, self.svg - 1)

    def handle_data(self, data):
        if self.in_title:
            self.title.append(data)


def target(href, base=ORIGIN):
    """Map directory and explicit index URLs onto the same source path."""
    try:
        url = urlsplit(urljoin(base, href.strip()))
        if url.scheme not in ("http", "https") or url.hostname != "mathexam.space":
            return None
        if url.port not in (None, 443 if url.scheme == "https" else 80):
            return None
        if re.search(r"%(2f|5c)", url.path, re.I):
            return None
        path = unquote(url.path, errors="strict").lstrip("/")
        if "\\" in path or set(path.split("/")) & {".", ".."}:
            return None
        if not path or path.endswith("/"):
            return path + "index.html"
        return path if path.lower().endswith((".html", ".htm")) else path + "/index.html"
    except ValueError:
        return None


def registry_paths(data):
    downloads = data[REGISTRIES[2]]["trainers"]
    groups = {
        "course_catalog": [r["url"] for r in data[REGISTRIES[0]]],
        "board": [r["file"] for r in data[REGISTRIES[1]]["trainers"]],
        "download_source": [r["sourceHtml"] for r in downloads],
        "download_copy": [r["downloadHtml"] for r in downloads],
        "seo_seed": data[REGISTRIES[3]]["seed_paths"],
        "sitemap": [node.text for node in data[REGISTRIES[4]].findall(".//{*}loc")],
    }
    return {key: {p for href in values if (p := target(href))} for key, values in groups.items()}


def audit(blobs):
    pages, registries, links = {}, {}, {}
    by_title, site_titles, by_hash = defaultdict(set), defaultdict(set), Counter()
    for path, data in blobs:
        if path in REGISTRIES:
            registries[path] = ElementTree.fromstring(data) if path.endswith(".xml") else json.loads(data)
            continue
        parser = Page()
        parser.feed(data.decode("utf-8-sig", errors="replace"))
        parser.close()
        base = urljoin(ORIGIN + quote(path), parser.base or "")
        links[path] = {t for href in parser.hrefs if (t := target(href, base)) and t != path}
        title = " ".join("".join(parser.title).split())
        digest = hashlib.sha256(data).hexdigest()
        by_hash[digest] += 1
        scope, kind = classify(path)
        if scope == "site" and not data.strip():
            scope, kind = "technical", "empty"
        if title:
            by_title[title.casefold()].add(digest)
            if scope == "site":
                site_titles[title.casefold()].add(digest)
        pages[path] = dict(path=path, scope=scope, kind=kind, title=title, bytes=len(data),
                           sha256=digest, noindex=int(parser.noindex), refresh=int(parser.redirect))

    groups = registry_paths(registries)
    incoming, site_incoming = Counter(), Counter()
    for source, targets in links.items():
        targets.intersection_update(pages)
        incoming.update(targets)
        if pages[source]["scope"] == "site":
            site_incoming.update(targets)

    depth = {"index.html": 0}
    queue = deque(depth)
    while queue:
        source = queue.popleft()
        for dest in links[source]:
            if dest not in depth and pages[dest]["scope"] == "site":
                depth[dest] = depth[source] + 1
                queue.append(dest)

    for path, row in pages.items():
        row.update(exact_group_size=by_hash[row["sha256"]],
                   title_distinct_blobs=len(by_title[row["title"].casefold()]),
                   site_title_blobs=len(site_titles[row["title"].casefold()]),
                   incoming_pages=incoming[path], incoming_site=site_incoming[path],
                   outgoing_pages=len(links[path]), depth=depth.get(path, ""),
                   possible_orphan=int(row["scope"] == "site" and path != "index.html"
                                       and not row["refresh"] and not site_incoming[path]))
        row.update({key: int(path in values) for key, values in groups.items()})
        row.update({key: int(path in links[hub]) for key, hub in
                    zip(("from_home", "from_trainers", "from_courses", "from_topics"), HUBS)})
    return [pages[p] for p in sorted(pages)], groups


def summary(commit, rows, groups):
    lines = ["# Структура MathExam", "", f"Снимок Git `{commit}`. Всего HTML-файлов — {len(rows)}.", "",
             "| Группа | Файлы | Разные по содержимому | В sitemap |",
             "|---|---:|---:|---:|"]
    for scope, label in LABELS.items():
        subset = [r for r in rows if r["scope"] == scope]
        lines.append(f'| {label} | {len(subset)} | {len({r["sha256"] for r in subset})} | '
                     f'{sum(r["sitemap"] for r in subset)} |')
    site = [r for r in rows if r["scope"] == "site"]
    lines.extend(["", f'Пустых файлов в служебной группе — {sum(r["kind"] == "empty" for r in rows)}.',
                  "", "## Переходы", "",
                  f'- По статическим ссылкам с главной доступны {sum(r["depth"] != "" for r in site)} '
                  f'из {len(site)} основных страниц, включая главную.',
                  f'- Без входящих ссылок из других основных страниц — {sum(r["possible_orphan"] for r in site)} '
                  '(без главной и перенаправлений meta refresh).',
                  f'- Прямых переходов на разные HTML из каталога тренажёров — {sum(r["from_trainers"] for r in rows)}, '
                  f'из курсов — {sum(r["from_courses"] for r in rows)}, из тем — {sum(r["from_topics"] for r in rows)}.',
                  "", "## Совпадения", "",
                  "| Охват | Группы с одинаковым SHA-256 | Файлы в них | Общие title при разных SHA-256 |",
                  "|---|---:|---:|---:|"])
    for label, subset in (("Все файлы", rows), ("Только основные страницы", site)):
        hashes = Counter(r["sha256"] for r in subset)
        titles = defaultdict(set)
        for r in subset:
            if r["title"]:
                titles[r["title"].casefold()].add(r["sha256"])
        exact = [n for n in hashes.values() if n > 1]
        lines.append(f'| {label} | {len(exact)} | {sum(exact)} | {sum(len(v) > 1 for v in titles.values())} |')
    lines.extend(["", "## Сверка с реестрами", "", "| Реестр | Разных внутренних путей | Найдено HTML |",
                  "|---|---:|---:|"])
    for label, key in zip(("Курсы", "Доска", "Исходники для скачивания", "Копии для скачивания",
                           "Входы для SEO", "sitemap.xml"), groups):
        lines.append(f'| {label} | {len(groups[key])} | {sum(r[key] for r in rows)} |')
    lines.extend(["", "## Как читать результат", "",
                  "Группы определены по путям в Git, пустые страницы вынесены отдельно. Публикация не проверялась. "
                  "Точный дубль HTML может "
                  "использовать другие относительные ресурсы. Совпадение title без учёта регистра и "
                  "лишних пробелов требует ручной проверки.",
                  "",
                  "Считаются разные исходные HTML со ссылками a или area, без самоссылок, параметров и якорей. "
                  "Глубина учитывает только основные страницы. Ссылки из JS, шаблонов, PDF и QR-кодов, "
                  "закладки и маршруты приложений не учитываются. Отсутствие входящих ссылок не означает, "
                  "что страницу можно удалить."])
    return "\n".join(lines) + "\n"


def cell(value):
    # Prevent a page title or path from becoming an Excel formula.
    if isinstance(value, str) and value.lstrip().startswith(("=", "-", "+", "@")):
        return "'" + value
    return value


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--ref", default="HEAD")
    cli.add_argument("--csv", type=Path, help="Новый внутренний CSV вне репозитория")
    cli.add_argument("--markdown", type=Path, help="Новая сводка вне репозитория (по умолчанию stdout)")
    args = cli.parse_args()
    outputs = [p.resolve() for p in (args.csv, args.markdown) if p]
    if len(set(outputs)) != len(outputs) or any(p.exists() or ROOT in p.parents for p in outputs):
        cli.error("Выберите разные новые файлы вне репозитория.")
    commit, blobs = snapshot(args.ref)
    rows, groups = audit(blobs)
    report = summary(commit, rows, groups)
    if args.csv:
        with open(args.csv, "x", encoding="utf-8-sig", newline="",
                  opener=lambda p, flags: os.open(p, flags, 0o600)) as out:
            writer = csv.writer(out)
            writer.writerow(rows[0])
            writer.writerows([cell(v) for v in row.values()] for row in rows)
    if args.markdown:
        with args.markdown.open("x", encoding="utf-8") as out:
            out.write(report)
    else:
        sys.stdout.write(report)


if __name__ == "__main__":
    main()
