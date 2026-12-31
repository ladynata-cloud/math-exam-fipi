"""Check the real grade 5 pages, their public learning routes and search metadata.

Run python3 tools/grade5-search-check.py from any directory. No dependencies.
"""
import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://mathexam.space"
P = "/school/peterson5/"
V = "/courses/vilenkin-5/"
ONE = "/courses/vilenkin-5-part-1/"
TOPICS = dict(zip(("delimost-na-3-i-9", "nod", "nok", "sravnenie-drobey",
                   "slozhenie-i-vychitanie-drobey", "smeshannye-chisla"), (17, 19, 20, 27, 28, 29)))


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.location = ORIGIN + path
        self.links, self.ids, self.canonical, self.metadata = [], [], [], {}
        self.titles, self.schemas = [], []
        self.h1 = self.tasks = self.hints = self.steps = self.solutions = 0
        self.field = ""
        file = ROOT / (path.lstrip("/") + ("index.html" if path.endswith("/") else ""))
        self.feed(file.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, name, attrs):
        data = dict(attrs)
        classes = (data.get("class") or "").split()
        if data.get("id"):
            self.ids.append(data["id"])
        if name == "meta":
            key = data.get("name") or data.get("property")
            if key:
                if key in ("description", "robots", "og:url"):
                    assert key not in self.metadata, (self.location, key)
                self.metadata[key] = data.get("content", "")
        if name == "a" and data.get("href"):
            self.links.append(urljoin(self.location, data["href"]))
        if name == "link" and data.get("rel") == "canonical":
            self.canonical.append(data["href"])
        if name == "script" and data.get("type") == "application/ld+json":
            self.field = "script"
            self.value = ""
        if name == "title":
            self.field = name
            self.value = ""
        self.h1 += name == "h1"
        self.tasks += name == "article" and "card" in classes
        self.steps += "data-answer" in data
        self.hints += name == "details" and "hint" in classes
        self.solutions += name == "details" and "solution" in classes

    def handle_data(self, data):
        if self.field:
            self.value += data

    def handle_endtag(self, name):
        if self.field == name:
            if name == "title":
                self.titles.append(self.value.strip())
            else:
                self.schemas.append(json.loads(self.value))
            self.field = ""


def main():
    locs = [e.text for e in ElementTree.parse(ROOT / "sitemap.xml").iterfind(".//{*}loc")]
    topics = {P + "topics/" + slug + "/": n for slug, n in TOPICS.items()}
    pages = {p: Page(p) for p in (P, V, ONE, "/lessons/", *topics)}
    titles, descriptions = set(), set()
    for path, page in pages.items():
        assert page.canonical == [page.location] and locs.count(page.location) == 1, path
        assert page.h1 == 1 and len(page.titles) == 1 and page.titles[0], path
        assert page.metadata.get("og:url") == page.location, path
        for key in ("robots", "googlebot", "yandex"):
            value = page.metadata.get(key, "").lower()
            assert "noindex" not in value and "none" not in value, path
        assert page.metadata["description"] and page.schemas, path
        assert page.titles[0] not in titles and page.metadata["description"] not in descriptions, path
        titles.add(page.titles[0])
        descriptions.add(page.metadata["description"])
        if path in topics:
            target = "topic/p%d/discover" % topics[path]
            assert target in pages[P].ids and pages[P].location + "#" + target in page.links, path
            assert page.location in pages[P].links and pages[P].location in page.links, path
            assert page.tasks == page.solutions == 3 and page.steps == page.hints > 0, path
            assert len(set(page.ids)) == len(page.ids), path
            for link in page.links:
                u = urlsplit(link)
                if link.startswith(ORIGIN + P + "topics/"):
                    assert u.path in topics, link
                    if u.fragment:
                        assert u.fragment in pages[u.path].ids, link
    for a, b in ((V, ONE), (ONE, V), ("/lessons/", P), ("/lessons/", V)):
        assert pages[b].location in pages[a].links, (a, b)
    assert ORIGIN + "/trainers/vilenkin5-35.html" in pages[V].links
    for path in ("/404.html", ONE + "offline.html"):
        assert "noindex" in Page(path).metadata.get("robots", "") and ORIGIN + path not in locs
    print("GRADE5_SEARCH_OK", len(pages), "pages,", sum(p.steps for p in pages.values()), "checks")


if __name__ == "__main__":
    main()
