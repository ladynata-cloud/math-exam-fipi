#!/usr/bin/env python3
"""Check the actual 18 November OGE PDF's link registry, without publishing the PDF."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
from html.parser import HTMLParser
import json
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools/book-edition"))
import division_errata
from live_entry_preflight import active_contract, add_brief, safe_read

ORIGIN = "https://mathexam.space"
REPORT = "docs/reports/oge-published-20261118-links.json"
MANIFEST = "book/oge/2026-10-31/v2/manifest.json"
MAP = "books/oge-links.html"


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def path_for(url):
    u = urlsplit(url)
    assert u.scheme == "https" and u.netloc == "mathexam.space", url
    path = u.path.lstrip("/")
    assert ".." not in path.split("/"), url
    return path + "index.html" if not path or path.endswith("/") else path


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hrefs = []
    def handle_starttag(self, tag, attrs):
        if tag == "a":
            href = dict(attrs).get("href")
            if href:
                self.hrefs.append(href)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def static():
    record = json.loads(safe_read(ROOT, REPORT))
    manifest = json.loads(safe_read(ROOT, MANIFEST))
    entries = {e["bookUrl"]: e for e in manifest["entries"]}
    frozen_files = {e["path"]: e for e in manifest["files"]}
    division_errata.deployed_rows(ROOT, frozen_files)
    rows = record["rows"]
    assert record["stats"] == {"pages":75,"uniqueLinks":76,"internal":75,"aliases":65,"qr":34,"annotations":89}
    assert len(rows) == len({r["printed"] for r in rows}) == 76
    assert sum(len(r["qrPages"]) for r in rows) == 34
    assert sum(r["kind"] == "fixed-alias" for r in rows) == 65
    assert sum(r["kind"] == "direct" for r in rows) == 10
    assert sum(r["kind"] == "external" for r in rows) == 1
    assert {r["id"] for r in rows if r["kind"] == "fixed-alias"} == {f"{i:02d}" for i in range(1,72)} - {"54","58","65","66","68","70"}
    active = active_contract(ROOT, [path_for(r["printed"]) for r in rows if r["kind"] == "fixed-alias"])
    parser = Links()
    parser.feed((ROOT / MAP).read_text())
    expected = {}
    for row in rows:
        assert row["pages"] and all(1 <= x <= 75 for x in row["pages"])
        assert set(row["qrPages"]) <= set(row["pages"])
        for url in [row["printed"], row["recommended"]]:
            href = url.removeprefix(ORIGIN) or "/"
            if row["kind"] != "fixed-alias" or url == row["recommended"] or url == row["printed"]:
                assert href in parser.hrefs, f"Missing card link: {href}"
        if row["kind"] == "external":
            assert row["printed"] == row["recommended"] == "https://fipi.ru/oge/demoversii-specifikacii-kodifikatory"
            continue
        for url in [row["printed"], row["recommended"]]:
            p = path_for(url)
            raw = safe_read(ROOT, p)
            assert len(raw) > 200, p
            expected[url] = sha(raw)
        if row["kind"] == "fixed-alias":
            entry = entries[row["printed"]]
            assert row["expectedFrozen"] == entry["frozenUrl"]
            assert row["recommended"] == (ORIGIN + "/oge/" if row["id"] == "01" else ORIGIN + "/trainers/oge13-inequalities-series.html" if row["id"] == "56" else entry["sourceUrl"])
            for url in [row["printed"], row["expectedFrozen"]]:
                p = path_for(url)
                raw = safe_read(ROOT, p)
                if url == row["printed"]:
                    backup = safe_read(ROOT, "docs/book-archive/oge26-2-original/" + row["id"] + ".html.txt")
                    preview = safe_read(ROOT, "books/oge-live/" + row["id"] + "/index.html")
                    assert sha(backup) == frozen_files[p]["sha256"], p
                    assert raw == (add_brief(row, preview) if active else backup), p
                else:
                    assert sha(raw) == frozen_files[p]["sha256"], p
                expected[url] = sha(raw)
        else:
            assert row["printed"] == row["recommended"]
    assert {r["printed"] for r in rows if r["printed"].startswith(ORIGIN+"/trainers/rounding-stepwise.html")} == {ORIGIN+"/trainers/rounding-stepwise.html",ORIGIN+"/trainers/rounding-stepwise.html?place=1",ORIGIN+"/trainers/rounding-stepwise.html?place=2"}
    for href in parser.hrefs:
        if href.startswith("/") and not href.startswith("//"):
            assert (ROOT / path_for(ORIGIN+href)).is_file(), href
    print(json.dumps({"status":"PASS","stage":"repository","actualPdfAddresses":76,"qrCodes":34,"fixedAliases":65,"internalHttpChecks":len(expected)}, ensure_ascii=False))
    return expected



def book_downloads():
    """The single-file map leads to the web. Its ZIP must work off the network."""
    from io import BytesIO
    from zipfile import ZipFile
    catalog = json.loads(safe_read(ROOT, "downloads/trainers-manifest.json"))["trainers"]
    trainers = {item["slug"]: item for item in catalog if item["public"]}
    items = [trainers[key] for key in ("long-division-stepwise", "rounding-stepwise",
                                      "oge-1-5-trainers", "task19-trainer")]
    for number in (6, 8, 9, 10, 11, 12, 13, 14, 17, 18, 20, 21, 22, 23):
        [entry] = [item for item in trainers.values() if item.get("ogeTask") == number]
        items.append(entry)
    targets = {}
    for item in items:
        name = item["slug"]
        html_url, zip_url = (ORIGIN + item[key] for key in ("downloadHtml", "package"))
        html = safe_read(ROOT, path_for(html_url))
        data = safe_read(ROOT, path_for(zip_url))
        with ZipFile(BytesIO(data)) as archive:
            assert archive.testzip() is None, name
            assert len(archive.namelist()) == len(set(archive.namelist())), name
            packed = archive.read(name + ".html")
            if name == "oge-1-5-trainers":
                assert packed == archive.read("practice-1-5-map.html")
                assert b'oge-1-5-trainers-package.zip' not in packed
                assert b'oge-1-5-trainers-package.zip' in html
                assert archive.read("practical-variant.js") == safe_read(ROOT, "trainers/oge-1-5-trainers/practical-variant.js")
                assert b"oge-basics/rounding.html?practice=packages" in archive.read("practice-1-5-entry-diagnostic-2026.html")
                assert b"practicePrompt" in archive.read("oge-basics/rounding.html")
                links = Links()
                links.feed(packed.decode())
                lessons = {href for href in links.hrefs if href.endswith(".html")}
                assert len(lessons) == 12 and lessons <= set(archive.namelist()), lessons
            else:
                assert packed == html, name
        targets[html_url] = sha(html)
        targets[zip_url] = sha(data)
    assert len(targets) == 36
    print(json.dumps({"stage": "OGE downloads", "packages": len(items), "files": len(targets)}))
    return targets


def production_baseline(expected, commit):
    """A PR is not deployed yet: check its existing entry URLs against its exact base."""
    assert re.fullmatch(r"[0-9a-f]{40}", commit), "Expected a complete base commit SHA"
    return {url: sha(subprocess.check_output(["git", "show", f"{commit}:{path_for(url)}"], cwd=ROOT)) for url in expected}


def live(expected, baseline=None):
    def check(item):
        url, digest = item
        try:
            request = Request(url, headers={"User-Agent":"MathExam-Book-Link-Audit/1","Accept-Encoding":"identity","Cache-Control":"no-cache"})
            with build_opener(NoRedirect()).open(request, timeout=15) as response:
                raw = response.read(8*1024*1024+1)
                ok = response.status == 200 and response.geturl() == url and sha(raw) == digest
                return {"url":url,"httpStatus":response.status,"sameBytes":sha(raw)==digest,"pass":ok}
        except Exception as e:
            return {"url":url,"error":str(e),"pass":False}
    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(check, sorted(expected.items())))
    errors = [r for r in results if not r["pass"]]
    out = ROOT / "artifacts/published-book-links/live.json"
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(json.dumps({"checked":len(results),"passed":len(results)-len(errors),"failed":len(errors),"productionBaseline":baseline,"results":results}, ensure_ascii=False,indent=2))
    print(json.dumps({"stage":"live HTTP exact bytes, not browser interaction","checked":len(results),"failed":len(errors),"errors":errors[:15]},ensure_ascii=False))
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--live",action="store_true")
    parser.add_argument("--production-base", help="Exact merged base for a pre-deploy PR HTTP audit")
    args = parser.parse_args()
    expected = static()
    expected.update(book_downloads())
    if args.live:
        live(production_baseline(expected, args.production_base) if args.production_base else expected, args.production_base)
