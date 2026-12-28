"""Synthetic fixtures, no production data. Run with python3 tools/test_audit_school_architecture.py."""
import json
import unittest

if __package__:
    from . import audit_school_architecture as audit
else:
    import audit_school_architecture as audit


def fixture():
    pages = {
        "index.html": '<a href="/trainers/">Каталог</a><a href="#here">Якорь</a>',
        "trainers/index.html": """
            <base href="/trainers/"><a href="a.html?x=1#t">A</a>
            <a href="https://mathexam.space/trainers/a.html">Дубль</a>
            <a href="//example.org/trainers/b.html">Внешняя</a>
            <template><a href="b.html">Шаблон</a></template>
            <script>let s='<a href="b.html">JS</a>';</script>""",
        "courses/index.html": '<a href="/topics/index.html">Темы</a>',
        "topics/index.html": '<a href="../courses/">Курсы</a>',
        "trainers/a.html": '<title>Сложение  дробей</title><a href="a.html">Я</a>',
        "trainers/b.html": '<title>сложение дробей</title><meta name="robots" content="NOINDEX,follow">',
        "trainers/archive-5-weeks/old.html": '<a href="../b.html">Из архива</a>',
        "books/oge-live/01/index.html": '<a href="/trainers/b.html">Из книги</a>',
        "stereo-course/sections/download/x.html": '<title>Сложение дробей</title>',
        "empty.html": " \n",
        "_layouts/example.html": '<svg><title>Иконка</title></svg>',
        "redirect.html": '<meta http-equiv="refresh" content="0; url=/">',
        "private/example.html": '<title>=HiddenTitle</title>',
        "sitemap.xml": '<urlset xmlns="urn:sitemap"><url><loc>https://mathexam.space/</loc></url></urlset>',
        "courses/catalog.json": json.dumps([{"url": "/courses/#start"}]),
        "trainers/board-compat.json": json.dumps({"trainers": [{"file": "trainers/a.html"}]}),
        "downloads/trainers-manifest.json": json.dumps({"trainers": [
            {"sourceHtml": "/trainers/a.html", "downloadHtml": "/downloads/copy.html"}]}),
        "tools/seo-public-pages.json": json.dumps({"seed_paths": ["/", "/unresolved/"]}),
    }
    pages["downloads/copy.html"] = pages["trainers/a.html"]
    return [(p, v.encode()) for p, v in pages.items()]


class AuditTests(unittest.TestCase):
    def setUp(self):
        rows, self.groups = audit.audit(fixture())
        self.pages = {r["path"]: r for r in rows}

    def test_reference_counts_and_graph(self):
        a, b = self.pages["trainers/a.html"], self.pages["trainers/b.html"]
        self.assertEqual((a["incoming_site"], a["depth"], a["from_trainers"]), (1, 2, 1))
        self.assertEqual((b["incoming_pages"], b["incoming_site"], b["possible_orphan"]), (2, 0, 1))
        self.assertEqual(self.pages["courses/index.html"]["depth"], "")  # isolated cycle
        self.assertEqual(self.pages["courses/index.html"]["possible_orphan"], 0)
        self.assertEqual(self.pages["redirect.html"]["possible_orphan"], 0)
        self.assertEqual(self.pages["index.html"]["incoming_pages"], 0)
        self.assertEqual(self.pages["empty.html"]["kind"], "empty")
        self.assertEqual(self.pages["_layouts/example.html"]["title"], "")

    def test_duplicates_and_registries(self):
        a = self.pages["trainers/a.html"]
        self.assertEqual((a["exact_group_size"], a["title_distinct_blobs"], a["site_title_blobs"]), (2, 3, 2))
        self.assertEqual((a["download_source"], a["board"]), (1, 1))
        self.assertEqual(self.pages["downloads/copy.html"]["download_copy"], 1)
        self.assertEqual(self.pages["courses/index.html"]["course_catalog"], 1)
        self.assertEqual(self.pages["index.html"]["sitemap"], 1)
        self.assertEqual(self.pages["trainers/b.html"]["noindex"], 1)
        self.assertIn("unresolved/index.html", self.groups["seo_seed"])

    def test_stable_output_and_safe_summary(self):
        rows = list(self.pages.values())
        self.assertEqual(audit.audit(reversed(fixture())), (rows, self.groups))
        summary = audit.summary("a" * 40, rows, self.groups)
        self.assertNotIn("HiddenTitle", summary)
        self.assertNotIn("private/", summary)
        self.assertEqual(audit.cell("=HiddenTitle"), "'=HiddenTitle")

    def test_url_resolution(self):
        base = "https://mathexam.space/courses/a/"
        self.assertEqual(audit.target("../b%20c/?start=1#test", base), "courses/b c/index.html")
        for ref in ("mailto:a@b", "https://mathexam.space.fake/", "/a/%2e%2e/b/", "/a%2fb", "http://["):
            self.assertIsNone(audit.target(ref, base))


if __name__ == "__main__":
    unittest.main()
