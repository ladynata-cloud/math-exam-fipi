"""Rebuild with python3 tools/novinki.py --write, verify with python3 tools/novinki.py."""
import argparse
import json
import re
from datetime import date, datetime, timedelta
from html.parser import HTMLParser
import subprocess
from textwrap import shorten
import xml.etree.ElementTree as ET
from zoneinfo import ZoneInfo
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / "novinki/index.html"
SOURCE = ROOT / "tools/novinki.json"
MONTHS = "января февраля марта апреля мая июня июля августа сентября октября ноября декабря".split()


def check(condition, message):
    if not condition:
        raise ValueError(message)


def day(value):
    d = date.fromisoformat(value)
    check(d.isoformat() == value, value)
    return d


def period(first, last):
    left = str(first.day)
    if first.month != last.month:
        left += " " + MONTHS[first.month - 1]
    if first.year != last.year:
        left += " " + str(first.year)
    return left + ("–" if first.month == last.month else " — ") + f"{last.day} {MONTHS[last.month - 1]}"


def card(item):
    d = day(item["date"])
    title, summary, audience, url = (escape(item[k]) for k in ("title", "summary", "audience", "url"))
    status = "new" if item["kind"] == "Новое" else "updated"
    return f'''<a class="card" data-tags="{item['tags']}" href="{url}">
<div class="meta"><span>{audience}</span><time datetime="{d}">{d.day} {MONTHS[d.month-1][:3]}</time></div>
<span class="badge {status}">{item['kind']}</span>
<h3>{title}</h3>
<p>{summary}</p>
</a>'''


def render(source, template, exists):
    end = day(source["as_of"])
    start = end - timedelta(days=20)
    items = sorted(source["items"], key=lambda item: item["date"], reverse=True)
    paths = set()
    tags = set(re.findall(r'data-tag="([^"]+)"', template))
    for item in items:
        url = item["url"]
        check(all(isinstance(item[k], str) and item[k].strip() for k in
                  ("title", "summary", "audience")), url)
        check(item.get("source") == "sitemap" or (isinstance(item.get("pr"), int) and item["pr"] > 0), url)
        check(item["kind"] in ("Новое", "Обновлено"), url)
        check(day(item["date"]) <= end, url)
        check(isinstance(item["tags"], str) and set(item["tags"].split()) <= tags, url)
        check(re.fullmatch(r"/(?:[a-zA-Z0-9_-]+/)*(?:[a-zA-Z0-9_-]+\.html)?(?:#[a-zA-Z0-9_/-]+)?", url), url)
        path = url.partition("#")[0][1:]
        check(path and not path.startswith(("docs/", "tools/", "novinki/")), url)
        path += "index.html" if path.endswith("/") else ""
        check(path not in paths, f"Duplicate page: {path}")
        check(exists(path), f"Missing target: {path}")
        paths.add(path)

    sections = []
    current = [item for item in items if day(item["date"]) >= start]
    archive = items[len(current):]
    for offset in (0, 7, 14, 21):
        last = end - timedelta(days=offset)
        first = last - timedelta(days=6)
        group = archive if offset == 21 else [
            item for item in current if first <= day(item["date"]) <= last]
        if not group:
            continue
        label = "Архив" if offset == 21 else period(first, last)
        ident = ' id="archive"' if offset == 21 else ""
        cards = "\n".join(card(item) for item in group)
        sections.append(f'<section{ident}>\n<h2>{label} <small>{len(group)}</small></h2>\n'
                        f'<div class="grid">\n{cards}\n</div>\n</section>')

    dates = f"{period(start, end)} {end.year}"
    count = f"За три недели — {len(current)}"
    if archive:
        count += f' · <a href="#archive">Архив ({len(archive)})</a>'
    page = re.sub(r"<title>.*?</title>", f"<title>Новинки MathExam — {dates}</title>", template)
    page = re.sub(r'<p class="period">.*?</p>', f'<p class="period">{dates}</p>', page)
    page = re.sub(r'<p class="totals">.*?</p>', f'<p class="totals">{count}</p>', page)
    before, after = page.split("<!-- cards -->")[0], page.split("<!-- /cards -->")[-1]
    check(page.count("<!-- cards -->") == page.count("<!-- /cards -->") == 1, "Missing delimiters")
    page = before + "<!-- cards -->\n" + "\n".join(sections) + "\n<!-- /cards -->" + after
    check(page.count('class="card"') == len(paths), "Card total")
    return page



# The input is the *reviewed canonical result* of build-sitemap.py, never a
# recursive scan of the site or a list of untrusted file names from a PR.
ORIGIN = "https://mathexam.space"
SECTIONS = {
    "courses", "trainers", "school", "oge", "ege-baza", "ege-profil", "ege-profile",
    "vpr", "equations", "stereo-course", "geometry-course", "geometry-pogorelov",
    "geometry-merzlyak", "foundations", "praktika", "grade7", "geometry-memory",
    "soviet-math", "exam-lab", "laboratory", "trainings",
}
SKIP = re.compile(
    r"(?:^|[/_.-])(?:account|admin|archive|backup|board|cabinet|demo|drafts?|download[s]?|"
    r"answers?|keys?|pupil|individual|fixtures?|homework|invite|lesson-lab|lesson-practice|login|parent|personal|preview|"
    r"private|report|rooms?|samples?|solutions?|src|student|teacher|templates?|tests?|"
    r"trainer-board|vendor)(?:$|[/_.-])", re.I)
PRODUCT = re.compile(r"\b(?:тренаж[её]р\w*|практикум\w*|курс(?:ы|а)?|мастерская)\b", re.I)


PRIVATE = re.compile(
    r"\b(?:личн\w* (?:кабинет|ссылк|урок|заняти)|персональн\w* (?:для|урок|кабинет|тренаж|ссылк)|"
    r"индивидуальн\w* (?:урок|заняти|тренаж[её]р для)|черновик|домашка|домашн(?:яя работа|ее задание)|"
    r"отч[её]т ученика|кабинет (?:ученика|учителя)|(?:ключи|решения|ответы) к |для учени(?:ка|цы) [А-ЯЁ][а-яё]+)"
    r"|[\w.+-]+@[\w.-]+\.\w+|(?:\+7|8)(?:[ ()-]*\d){10}\b", re.I)


class Metadata(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.title = self.summary = ""
        self.in_title = False
        self.feed(re.split(r"</head\s*>|<body\b", html, maxsplit=1, flags=re.I)[0])

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "title" and not self.title:
            self.in_title = True
        if tag == "meta" and (values.get("name") or "").lower() == "description":
            self.summary = " ".join((values.get("content") or "").split())

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data


def audience(path, text):
    groups = []
    # A number in a task or a year is not a grade.
    for match in re.finditer(r"(?<!\d)([5-9]|1[01])(?:\s*[–—-]\s*([5-9]|1[01]))?\s*(?:-й\s*)?класс", text, re.I):
        first, last = int(match[1]), int(match[2] or match[1])
        for lo, hi, tag in [(5, 6, "5"), (7, 9, "7"), (10, 11, "10")]:
            if first <= hi and last >= lo and tag not in groups:
                groups.append(tag)
    labels = []
    for tag, term, prefix in [("о", "ОГЭ", "oge"), ("е", "ЕГЭ", "ege"), ("к", "Колледж", "college")]:
        if re.search(r"\b" + term, text, re.I) or re.search(r"[/_-]" + prefix + r"[/_-]", path):
            groups.append(tag)
            labels.append(term)
    label = " · ".join(labels) or ("Тренажёр" if "/trainers/" in path else "Курс")
    return " ".join(groups), label


def key(url):
    return re.sub(r"/index\.html$", "/", url.partition("#")[0])


def candidate(root, path, stamp):
    route = key(path)
    parts = route.strip("/").split("/")
    if path == "/" or SKIP.search(path) or not re.fullmatch(r"/(?:[a-zA-Z0-9_-]+/)*(?:[a-zA-Z0-9_-]+\.html)?", path):
        return None
    # Outside the learner sections accept only standalone trainer/course pages.
    if parts[0] not in SECTIONS and (len(parts) > 1 or parts[0] in {
            "articles", "books", "lessons", "kollegam", "partners", "pedagogam", "topics", "novinki", "widgets"}):
        return None
    file = (root / path[1:] / "index.html" if path.endswith("/") else root / path[1:]).resolve()
    check(file.is_relative_to(root), path)
    html = file.read_text(encoding="utf-8")
    # The 65 numbered starter pairs form one publication, listed at /zadaniya/.
    if '/zadaniya/starts.css' in html and route != '/zadaniya/':
        return None
    meta = Metadata(html)
    title = " ".join(meta.title.split())
    title = re.sub(r"^MathExam\s*[|·:—–-]\s*|\s*[|·—–-]\s*MathExam(?:\.space)?$", "", title, flags=re.I)
    text = title + " " + meta.summary
    if not title or PRIVATE.search(text):
        return None
    direct = parts[0] in {"courses", "trainers", "trainings"} or "trainers" in parts
    course = parts[0] in SECTIONS and (
        (len(parts) == 2 and route.endswith("/")) or "study" in parts or route.startswith("/school/") and "topics" in parts)
    if not (direct or course or re.fullmatch(r"grade\d+", parts[0]) or PRODUCT.search(text)):
        return None
    tags, label = audience(path, text)
    return dict(date=stamp.isoformat(), source="sitemap", kind="Новое", tags=tags, audience=label,
                title=shorten(title, width=110, placeholder="…"),
                summary=shorten(meta.summary, width=170, placeholder="…") or "Откройте материал и начните занятие.",
                url=path)


def previous_map(root, base):
    if base or (root / ".git").exists():
        check(not base or not base.startswith("-"), "Invalid base")
        result = subprocess.run(["git", "show", "--no-textconv", (base or "HEAD") + ":sitemap.xml"],
                                cwd=root, capture_output=True)
        if result.returncode == 0:
            return ET.fromstring(result.stdout)
        check(not base, "Cannot read sitemap.xml at " + str(base))
    file = root / "sitemap.xml"
    return ET.parse(file).getroot() if file.is_file() else None


def sync(root, urls, *, verify, base=None, today=None):
    """Build the static selection in the same working tree as the public sitemap."""
    root = root.resolve()
    source, page = root / "tools/novinki.json", root / "novinki/index.html"
    if not source.exists() and not page.exists() and root != ROOT:
        return  # Minimal standalone sitemap fixtures.
    content = page.read_text(encoding="utf-8")
    data = json.loads(source.read_text(encoding="utf-8"))
    old = previous_map(root, base)
    current = {key(u[len(ORIGIN):]): u[len(ORIGIN):] for u in urls if u.startswith(ORIGIN + "/")}
    prior = {key(e.text[len(ORIGIN):]) for e in old.findall(".//{*}loc")
             if e.text and e.text.startswith(ORIGIN + "/")} if old is not None else set(current)
    items = data["items"]
    retained = []
    for item in items:
        route = key(item["url"])
        if item.get("source") == "sitemap":
            if route not in current or not candidate(root, current[route], day(item["date"])):
                continue
        elif route in prior and route not in current:
            # Keep the six approved older resources that were never in the sitemap.
            continue
        retained.append(item)
    known = {key(i["url"]) for i in retained}
    # Restoring discovery of existing publications is not a new lesson launch.
    manifest = root / "tools/seo-public-pages.json"
    if manifest.exists():
        config = json.loads(manifest.read_text(encoding="utf-8"))
        known.update(key(path) for path in config.get("backfill_paths", []))
    stamp = today or datetime.now(ZoneInfo("Asia/Novosibirsk")).date()
    added = []
    for route in sorted(current.keys() - prior - known):
        item = candidate(root, current[route], stamp)
        if item:
            added.append(item)
    changed = bool(added) or len(retained) != len(items)
    if changed:
        data["as_of"] = max(day(data["as_of"]), stamp).isoformat()
        data["items"] = added + retained
    rendered = render(data, content, lambda p: (root / p).is_file() and (root / p).stat().st_size > 0)
    if verify:
        check(not changed and rendered == content,
              "Stale /novinki/. Run python3 tools/build-sitemap.py" +
              (" --base origin/main" if base else "") + " and include tools/novinki.json and novinki/index.html")
    else:
        if changed:
            source.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if content != rendered:
            page.write_text(rendered, encoding="utf-8")
    print(f"Novinki: {len(added)} added, {len(items) - len(retained)} retired, {len(data['items'])} total")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    content = PAGE.read_text(encoding="utf-8")
    expected = render(json.loads(SOURCE.read_text(encoding="utf-8")), content,
                      lambda path: (ROOT / path).is_file() and (ROOT / path).stat().st_size > 0)
    check('href="/novinki/"' in (ROOT / "index.html").read_text(encoding="utf-8"), "Home link")
    canonical = "https://mathexam.space/novinki/"
    check(f'rel="canonical" href="{canonical}"' in expected, "Canonical")
    check((ROOT / "sitemap.xml").read_text(encoding="utf-8").count(f"<loc>{canonical}</loc>") == 1, "Sitemap")
    if args.write:
        PAGE.write_text(expected, encoding="utf-8")
    check(PAGE.read_text(encoding="utf-8") == expected, "Run python3 tools/novinki.py --write")
    print("Verified", expected.count('class="card"'), "cards")


if __name__ == "__main__":
    main()
