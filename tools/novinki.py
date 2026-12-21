"""Rebuild with python3 tools/novinki.py --write, verify with python3 tools/novinki.py."""
import argparse
import json
import re
from datetime import date, timedelta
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
                  ("title", "summary", "audience", "tags")), url)
        check(isinstance(item["pr"], int) and item["pr"] > 0, url)
        check(item["kind"] in ("Новое", "Обновлено"), url)
        check(day(item["date"]) <= end, url)
        check(set(item["tags"].split()) <= tags, url)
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
