#!/usr/bin/env python3
"""Black-box public-discovery checks: python3 tools/seo-sitemap.test.py."""

import importlib.util
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET


GENERATOR = Path(__file__).with_name("build-sitemap.py")
ORIGIN = "https://mathexam.space"
NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"


def load_tool(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class CatalogRouteTests(unittest.TestCase):
    def test_sitemap_pages_have_distinct_titles_and_static_descriptions(self):
        root = GENERATOR.parent.parent
        routes = load_tool("seo_routes", GENERATOR.with_name("seo-catalog-routes.test.py"))
        seo = load_tool("seo_metadata", GENERATOR.with_name("seo-check.py"))
        titles = {}
        for loc in ET.parse(root / "sitemap.xml").iter(NS + "loc"):
            path = routes.route(loc.text)
            file = root / path.lstrip("/")
            if file.is_dir():
                file /= "index.html"
            # HTML also allows an implicit opening head tag.
            text = file.read_text(encoding="utf-8")
            head = re.split(r"</head\s*>|<body\b", text, maxsplit=1, flags=re.I)[0]
            page = seo.Page("<head>" + head)
            with self.subTest(path=path):
                self.assertEqual(len(page.title), 1)
                title = " ".join(page.title[0].casefold().split())
                self.assertTrue(title)
                self.assertNotIn(title, titles, f"Same title as {titles.get(title)}")
                titles[title] = path
                descriptions = page.meta.get("description", [])
                self.assertEqual(len(descriptions), 1)
                self.assertTrue(descriptions[0].strip())

    def test_every_sitemap_page_has_an_html_route_from_home(self):
        routes = load_tool("seo_catalog_routes", GENERATOR.with_name("seo-catalog-routes.test.py"))
        routes.main()


class CanonicalSignalTests(unittest.TestCase):
    """Cover declarations on pages intentionally omitted from the sitemap."""

    @classmethod
    def setUpClass(cls):
        cls.generator = load_tool("seo_sitemap_test_generator", GENERATOR)
        cls.seo = load_tool("seo_check_test", GENERATOR.with_name("seo-check.py"))

    def check(self, head, url=ORIGIN + "/public/old.html"):
        page = self.generator.Page("<html><head>" + head + "</head></html>")
        self.seo.check_canonical_signals(page, url, "fixture")

    def test_public_workshop_uses_one_url_for_all_entry_modes(self):
        root = GENERATOR.parent.parent
        path = "/trainers/discovery-workshop.html"
        url = ORIGIN + path
        page = self.generator.Page((root / path.lstrip("/")).read_text(encoding="utf-8"))
        self.assertEqual(page.canonicals, [url])
        self.assertFalse(page.noindex or page.refresh)

        catalogue = self.generator.Page((root / "trainers/index.html").read_text(encoding="utf-8"))
        self.assertIn(path, catalogue.links)
        self.assertIn("/trainers/", page.links)

        locations = [item.text for item in ET.parse(root / "sitemap.xml").iter(NS + "loc")]
        self.assertEqual([loc for loc in locations if loc.startswith(url)], [url])
        for variant in ("?topic=section", "?topic=percent&start=practice", "#practice"):
            self.assertIsNone(self.generator.local_path(url + variant), variant)

    def test_trainer_board_is_accessible_by_link_but_not_indexable(self):
        root = GENERATOR.parent.parent
        path = "/trainers/trainer-board.html"
        text = (root / path.lstrip("/")).read_text(encoding="utf-8")
        page = self.generator.Page(text)
        self.assertEqual(self.seo.Page(text).meta.get("robots"), ["noindex,follow"])
        self.assertTrue(page.noindex)
        self.assertFalse(page.refresh)
        self.assertEqual(page.canonicals, [ORIGIN + path])
        locations = [item.text for item in ET.parse(root / "sitemap.xml").iter(NS + "loc")]
        self.assertFalse(any(url.split("?")[0] == ORIGIN + path for url in locations))

    def test_redirect_self_canonical_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "conflicts with meta refresh"):
            self.check('<link rel="canonical" href="/public/old.html">'
                       '<meta http-equiv="refresh" content="0; url=new.html">')

    def test_relative_redirect_and_fragment_navigation_agree_with_document_canonical(self):
        self.check('<link rel="canonical" href="/public/new.html">'
                   '<meta http-equiv="refresh" content="0; url=new.html#step-2">')
        self.check('<base href="/public/">'
                   '<link rel="canonical" href="new.html">'
                   '<meta http-equiv="refresh" content="0; url=new.html">')

    def test_noindex_wrapper_canonical_fragment_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "must not contain a fragment"):
            self.check('<meta name="robots" content="noindex">'
                       '<link rel="canonical" href="/public/course/#task-92">')

    def test_noindex_wrapper_and_alternate_page_may_point_to_public_document(self):
        self.check('<meta name="robots" content="noindex">'
                   '<link rel="canonical" href="/public/course/">')
        self.check('<link rel="canonical" href="/public/course/">')
        self.check('<link rel="canonical" href="/public/index.html">', ORIGIN + "/public/")

    def test_conflicting_canonicals_are_rejected_even_on_noindex_wrapper(self):
        with self.assertRaisesRegex(ValueError, "conflicting canonical links"):
            self.check('<meta name="robots" content="noindex">'
                       '<link rel="canonical" href="/public/one.html">'
                       '<link rel="canonical" href="/public/two.html">')

    def test_scan_checks_unlisted_noindex_wrappers_but_excludes_source_files(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "trainers").mkdir()
            (root / "sources").mkdir()
            bad = '<meta name="robots" content="noindex"><link rel="canonical" href="/course/#task">'
            (root / "sources/original.html").write_text(bad, encoding="utf-8")
            self.assertEqual(self.seo.check_public_canonical_signals(root), (0, 0))
            (root / "trainers/wrapper.html").write_text(bad, encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "must not contain a fragment"):
                self.seo.check_public_canonical_signals(root)


class SitemapDiscoveryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        (self.root / "tools").mkdir()

    def page(self, path, content="", body=""):
        file = self.root / path.lstrip("/")
        if path.endswith("/"):
            file /= "index.html"
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text("<!doctype html><html><head>" + content + "</head><body>" + body + "</body></html>", encoding="utf-8")

    def manifest(self, seeds, prefixes=()):
        (self.root / "tools/seo-public-pages.json").write_text(
            json.dumps({"seed_paths": seeds, "follow_prefixes": list(prefixes)}), encoding="utf-8"
        )

    def run_generator(self, *args):
        return subprocess.run(
            [sys.executable, str(GENERATOR), "--root", str(self.root), *args],
            text=True, capture_output=True, check=False,
        )

    def assert_success(self, result):
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def listed_paths(self):
        tree = ET.parse(self.root / "sitemap.xml")
        return [item.text.removeprefix(ORIGIN) for item in tree.iter(NS + "loc")]

    def test_release_adds_only_new_public_materials_and_rebuilds_static_cards(self):
        from datetime import datetime
        from zoneinfo import ZoneInfo
        catalog = ["/courses/existing/", "/novinki/"]
        self.manifest(catalog)
        self.page("/courses/existing/", "<title>Старый курс</title>")
        template = GENERATOR.parent.parent / "novinki/index.html"
        (self.root / "novinki").mkdir()
        page = self.root / "novinki/index.html"
        page.write_text(template.read_text(encoding="utf-8"), encoding="utf-8")
        source = self.root / "tools/novinki.json"
        source.write_text('{"as_of":"2025-01-01","items":[]}', encoding="utf-8")
        self.assert_success(self.run_generator())
        self.assertEqual(json.loads(source.read_text())["items"], [])
        self.assert_success(self.run_generator("--check"))

        cases = {
            "/trainers/new.html": '<title>Дроби &amp; части · 6 класс | MathExam</title>'
                                  '<meta name="description" content="Сравни &lt;b&gt;дроби&lt;/b&gt;.">',
            "/courses/geometry/": "<title>Геометрия · 7–9 классы · ОГЭ</title>",
            "/courses/geometry/index.html": "<title>Геометрия · 7–9 классы · ОГЭ</title>",
            "/trainers/hidden/": '<title>Тренажёр</title><meta name="robots" content="noindex">',
            "/trainers/redirect/": '<title>Тренажёр</title><meta http-equiv="refresh" content="0;url=/courses/geometry/">',
            "/trainers/alias/": '<title>Тренажёр</title><link rel="canonical" href="/courses/geometry/">',
            "/trainers/demo-unit/": "<title>Демо</title>",
            "/trainers/work/": "<title>Индивидуальное занятие</title>",
            "/trainers/privatework/": "<title>Персональный тренажёр</title>",
            "/trainers/work2/": "<title>Ключи к заданиям</title>",
            "/trainers/work3/": "<title>Урок tutor@example.org</title>",
            "/trainers/personal/": "<title>Занятие</title>",
            "/articles/news/": "<title>Обзор тренажёров</title>",
        }
        for path, head in cases.items():
            self.page(path, head)
        self.manifest(catalog + list(cases))
        before = datetime.now(ZoneInfo("Asia/Novosibirsk")).date().isoformat()
        self.assert_success(self.run_generator())
        after = datetime.now(ZoneInfo("Asia/Novosibirsk")).date().isoformat()
        snapshot = (source.read_bytes(), page.read_bytes())
        data = json.loads(snapshot[0])
        self.assertIn(data["as_of"], (before, after))
        self.assertEqual([i["url"] for i in data["items"]], ["/courses/geometry/", "/trainers/new.html"])
        self.assertEqual([i["tags"] for i in data["items"]], ["7 о", "5"])
        self.assertTrue(all(i["date"] == data["as_of"] for i in data["items"]))
        self.assertIn("Дроби &amp; части", page.read_text())
        self.assertIn("&lt;b&gt;дроби&lt;/b&gt;", page.read_text())
        self.assertIn("За три недели — 2", page.read_text())
        self.assert_success(self.run_generator("--check"))
        self.assert_success(self.run_generator())
        self.assertEqual(snapshot, (source.read_bytes(), page.read_bytes()))

        page.write_text(page.read_text().replace("За три недели — 2", "За три недели — 9"))
        self.assertNotEqual(self.run_generator("--check").returncode, 0)
        self.assertIn("За три недели — 9", page.read_text())
        self.page("/trainers/new.html", '<title>Дроби</title><meta name="robots" content="noindex">')
        self.assert_success(self.run_generator())
        self.assertNotIn("/trainers/new.html", page.read_text())
        self.assertEqual(len(json.loads(source.read_text())["items"]), 1)
        self.assert_success(self.run_generator("--check"))

    def test_news_is_not_a_source_of_catalog_links(self):
        self.manifest(["/novinki/", "/courses/"], ["/courses/"])
        self.page("/novinki/", body='<a href="/courses/withdrawn/">No longer listed</a>')
        self.page("/courses/")
        self.page("/courses/withdrawn/", "<title>Курс</title>")
        builder = load_tool("news_origin", GENERATOR).Builder(self.root)
        self.assertEqual(builder.build(), [ORIGIN + "/courses/", ORIGIN + "/novinki/"])

    def test_news_uses_git_base_even_after_manual_xml_changes(self):
        self.manifest(["/novinki/"])
        self.page("/novinki/")
        page = self.root / "novinki/index.html"
        page.write_bytes((GENERATOR.parent.parent / "novinki/index.html").read_bytes())
        source = self.root / "tools/novinki.json"
        source.write_text('{"as_of":"2025-01-01","items":[]}', encoding="utf-8")
        self.assert_success(self.run_generator())
        def git(*args):
            subprocess.run(["git", *args], cwd=self.root, capture_output=True, check=True)
        git("init", "-q")
        git("add", "sitemap.xml")
        git("-c", "user.name=Test", "-c", "user.email=test@example.org", "commit", "-qm", "base")
        route = "/school/algebra/topics/roots/"
        self.page(route, "<title>Корни</title>", "<svg><title>Чертёж</title></svg>")
        self.manifest(["/novinki/", route])
        self.assert_success(self.run_generator())
        self.assertEqual(json.loads(source.read_text())["items"][0]["title"], "Корни")
        git("add", "sitemap.xml")
        git("-c", "user.name=Test", "-c", "user.email=test@example.org", "commit", "-qm", "manual XML")
        source.write_text('{"as_of":"2025-01-01","items":[]}', encoding="utf-8")
        self.assertNotEqual(self.run_generator("--check", "--base", "HEAD^").returncode, 0)
        self.assert_success(self.run_generator("--base", "HEAD^"))
        self.assertEqual(len(json.loads(source.read_text())["items"]), 1)
        self.page(route, "<title>Индивидуальный урок</title>")
        self.assert_success(self.run_generator())
        self.assertEqual(json.loads(source.read_text())["items"], [])

    def test_only_reviewed_and_linked_public_pages_are_discovered(self):
        self.manifest(["/", "/public/", "/public/index.html", "/pinned/"], ["/public/"])
        self.page("/", body='<a href="/outside.html">Outside the reviewed section</a>')
        self.page("/outside.html")
        links = ["alias.html", "hidden.html", "redirect.html", "teacher.html",
                 "fixtures/example.html", "sources/original.html", "unlinked.html?version=2",
                 "unlinked.html#task", "https://example.com/page.html"]
        self.page("/public/", body=''.join('<a href="' + href + '">Link</a>' for href in links))
        self.page("/public/alias.html", '<link rel="canonical" href="/public/topic.html">')
        self.page("/public/topic.html")
        self.page("/public/hidden.html", '<meta NAME="Robots" CONTENT="NoIndex, Follow">')
        self.page("/public/redirect.html", '<meta http-equiv="refresh" content="0; url=real.html">'
                  '<link rel="canonical" href="/public/redirect.html">')
        self.page("/public/real.html")
        self.page("/public/teacher.html")
        self.page("/public/fixtures/example.html")
        self.page("/public/sources/original.html")
        self.page("/public/unlinked.html")
        self.page("/pinned/", '<link rel="canonical" href="/pinned/index.html">')

        self.assert_success(self.run_generator())
        self.assertEqual(self.listed_paths(), [
            "/", "/pinned/index.html", "/public/", "/public/real.html", "/public/topic.html"
        ])
        text = (self.root / "sitemap.xml").read_text()
        self.assertNotIn("lastmod", text)
        self.assertNotIn("changefreq", text)
        self.assertNotIn("priority", text)
        self.assert_success(self.run_generator("--check"))

    def test_missing_seed_fails_without_overwriting_previous_sitemap(self):
        self.manifest(["/", "/future/"])
        self.page("/")
        sitemap = self.root / "sitemap.xml"
        sitemap.write_text("previous contents")
        result = self.run_generator()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("/future/", result.stderr)
        self.assertEqual(sitemap.read_text(), "previous contents")

    def test_check_rejects_a_page_that_becomes_noindex(self):
        self.manifest(["/", "/lesson.html"])
        self.page("/")
        self.page("/lesson.html")
        self.assert_success(self.run_generator())
        self.page("/lesson.html", '<meta name="googlebot" content="none">')
        result = self.run_generator("--check")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("non-indexable", result.stderr)
        self.assert_success(self.run_generator())
        self.assertEqual(self.listed_paths(), ["/"])

    def test_check_rejects_duplicates_and_stale_output(self):
        self.manifest(["/"])
        self.page("/")
        self.assert_success(self.run_generator())
        sitemap = self.root / "sitemap.xml"
        tree = ET.parse(sitemap)
        duplicate = ET.SubElement(tree.getroot(), NS + "url")
        ET.SubElement(duplicate, NS + "loc").text = ORIGIN + "/"
        tree.write(sitemap, encoding="unicode")
        result = self.run_generator("--check")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("duplicate", result.stderr)
        self.assert_success(self.run_generator())
        self.page("/new.html")
        self.manifest(["/", "/new.html"])
        result = self.run_generator("--check")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("stale", result.stderr)

    def test_contradictory_canonical_signals_fail(self):
        self.manifest(["/"])
        self.page("/", '<link rel="canonical" href="/">'
                  '<link rel="canonical" href="/different.html">')
        result = self.run_generator()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Conflicting canonical", result.stderr)
        self.assertFalse((self.root / "sitemap.xml").exists())

    def test_external_canonical_is_not_replaced_with_a_local_url(self):
        self.manifest(["/", "/duplicate.html"])
        self.page("/")
        self.page("/duplicate.html", '<link rel="canonical" href="https://example.com/original">')
        self.assert_success(self.run_generator())
        self.assertEqual(self.listed_paths(), ["/"])


if __name__ == "__main__":
    unittest.main()
