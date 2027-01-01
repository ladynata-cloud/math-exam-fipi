#!/usr/bin/env python3
"""Check that ordinary HTML links connect the homepage to every sitemap page."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://mathexam.space"


class Links(HTMLParser):
    # HTMLParser already treats script and style contents as text.
    inert = {"template", "textarea", "title"}

    def __init__(self):
        super().__init__()
        self.depth = 0
        self.base = None
        self.links = set()

    def handle_starttag(self, tag, attrs):
        if tag in self.inert:
            self.depth += 1
        if self.depth or tag not in {"a", "base"}:
            return
        attrs = dict(attrs)
        href = (attrs.get("href") or "").strip()
        if tag == "base" and self.base is None:
            self.base = href
        elif tag == "a" and href and not href.startswith(("#", "?")):
            if "hidden" not in attrs and "download" not in attrs:
                self.links.add(href)

    def handle_endtag(self, tag):
        if tag in self.inert and self.depth:
            self.depth -= 1


def route(url):
    """Query strings and fragments are states of the same page."""
    parts = urlsplit(url)
    if parts.scheme in {"http", "https"} and parts.netloc.lower() == "mathexam.space":
        path = unquote(parts.path or "/")
        return path.removesuffix("index.html") if path.endswith("/index.html") else path


def main():
    pages = {route(loc.text) for loc in ET.parse(ROOT / "sitemap.xml").iterfind(".//{*}loc")}
    if None in pages or "/" not in pages:
        raise SystemExit("Expected a local sitemap containing the homepage")
    pending = ["/"]
    seen = {"/"}
    while pending:
        path = pending.pop()
        file = (ROOT / path.lstrip("/")).resolve()
        if file.is_dir():
            file /= "index.html"
        if not file.is_relative_to(ROOT) or not file.is_file():
            raise SystemExit(f"Missing local sitemap page: {path}")
        page = Links()
        page.feed(file.read_text(encoding="utf-8"))
        page.close()
        base = urljoin(ORIGIN + path, page.base or "")
        for href in page.links:
            target = route(urljoin(base, href))
            if target and target not in pages and target + "/" in pages:
                target += "/"
            if target in pages and target not in seen:
                seen.add(target)
                pending.append(target)

    print(f"Reachable from / via sitemap pages: {len(seen)}/{len(pages)}")
    if missing := pages - seen:
        raise SystemExit("No static HTML route from / to:\n" + "\n".join(sorted(missing)))


if __name__ == "__main__":
    main()
