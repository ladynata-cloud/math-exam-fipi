#!/usr/bin/env python3
"""Versioned build contracts and write refusal with a genuinely stale Git ref."""
import importlib.util
import json
import hashlib
from html.parser import HTMLParser
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("book_generator", ROOT / "scripts/build-oge-book-edition.py")
builder = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = builder
spec.loader.exec_module(builder)


class GeneratorTests(unittest.TestCase):
    def test_in_memory_future_edition_has_no_dangling_book_links(self):
        class Links(HTMLParser):
            def __init__(self):
                super().__init__()
                self.hrefs = []

            def handle_starttag(self, tag, attrs):
                href = dict(attrs).get("href")
                if tag in ("a", "area") and href:
                    self.hrefs.append(href)

        edition = builder.Edition("v3")
        output, manifest = builder.build(edition)
        self.assertEqual(len(manifest["entries"]), 71)
        public_exits = set()
        for name, data in output.items():
            if not name.startswith(edition.prefix) or not name.endswith(".html"):
                continue
            page = Links()
            page.feed(data.decode())
            for href in page.hrefs:
                url = urlsplit(urljoin(builder.PUBLIC + "/" + name, href))
                if url.netloc != "mathexam.space":
                    continue
                if url.path.startswith("/" + edition.prefix):
                    target = builder.file_path(url.path)
                    self.assertTrue(target in output, name + " -> " + href)
                else:
                    public_exits.add(url.path)
        for path in ["/oge/", "/trainers/", "/trainers/oge-1-5-trainers/"]:
            self.assertIn(path, public_exits)
            self.assertTrue((ROOT / builder.file_path(path)).is_file(), path)

    def test_directory_links_require_a_real_index_in_future_editions(self):
        paths = {"oge/geometry/example.html", "trainers/oge-course/index.html",
                 "trainers/oge-1-5-trainers/practice-1-5-map.html",
                 "trainers/task19-reference/triangle.png"}
        source = "trainers/oge-course/index.html"
        html = """<head></head><a href="../../oge/?part=2#map">ОГЭ</a>
        <a href="/trainers/">Каталог</a>
        <area href='../oge-1-5-trainers/'>
        <a href="/trainers/oge-course/#topic">Курс</a>
        <script>const img='/trainers/task19-reference/'+name;</script>"""
        edition = builder.Edition("v3")
        page = builder.rewrite(source, html, paths, edition)
        self.assertIn('href="https://mathexam.space/oge/?part=2#map"', page)
        self.assertIn('href="https://mathexam.space/trainers/"', page)
        self.assertIn("href='https://mathexam.space/trainers/oge-1-5-trainers/'", page)
        self.assertIn('href="/' + edition.prefix + 'trainers/oge-course/#topic"', page)
        self.assertIn("img='/" + edition.prefix + "trainers/task19-reference/'+name", page)
        for version in ["v1", "v2"]:
            old = builder.Edition(version)
            historical = builder.rewrite(source, html, paths, old)
            self.assertIn('href="' + builder.PUBLIC + '/' + old.prefix + 'oge/?part=2#map"', historical)

    def test_version_cannot_escape_or_alias_an_existing_namespace(self):
        for version in ["v0", "v01", "V2", "2", "v2/", "v2/../v1", "v2 "]:
            with self.subTest(version=version), self.assertRaises(ValueError):
                builder.Edition(version, builder.PUBLISHED_V1)

    def test_mapping_preserves_original_sources_and_separates_versions(self):
        original = json.loads((builder.DATA / "urls.json").read_text())
        self.assertEqual(builder.edition_rows(builder.Edition()), original)
        rows = builder.edition_rows(builder.Edition("v2", builder.PUBLISHED_V1))
        self.assertEqual(len(rows), 71)
        for old, new in zip(original, rows):
            self.assertEqual(new["sourceUrl"], old["sourceUrl"])
            self.assertEqual(new["id"], old["id"])
            self.assertEqual(new["bookUrl"], old["bookUrl"].replace("/oge26-1/", "/oge26-2/"))
            self.assertEqual(new["frozenUrl"], old["frozenUrl"].replace("/v1/", "/v2/"))

    def test_candidate_build_is_deterministic_and_confined_to_v2(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        first, manifest = builder.build(edition)
        second, _ = builder.build(edition)
        self.assertEqual(first, second)
        # PR442 already added the general-home stylesheet to the source closure.
        # Main 30e1af62 adds exactly four course-map dependencies, checked below.
        # The course guide adds exactly two local assets, checked below.
        # This is the future candidate closure; published v1/v2 stay immutable.
        # Video-model investigations add exactly four self-contained local assets.
        # PR525 adds one all-topics stylesheet, with its exact closure checked below.
        # PR536 adds the stylesheet for practical stories and prior-grade review.
        self.assertEqual(len(first), 240)
        self.assertEqual(first[edition.prefix + "assets/math-home.css"],
                         (ROOT / "assets/math-home.css").read_bytes())
        # The navigation-only continuation adds exactly these two dependencies.
        asset = "assets/oge-wayfinding.css"
        self.assertEqual(first[edition.prefix + asset], (ROOT / asset).read_bytes())
        asset = "assets/oge-wayfinding.js"
        self.assertEqual((ROOT / asset).read_text(), builder.PUBLIC_GRAPH_WAYFINDING)
        self.assertEqual(first[edition.prefix + asset], builder.BOOK_GRAPH_WAYFINDING.encode())
        self.assertNotIn(b"contact-graphs", first[edition.prefix + asset])
        self.assertIn(b"nav.hidden=true", first[edition.prefix + asset])
        with self.assertRaisesRegex(ValueError, "Public graph wayfinding changed"):
            builder.sanitize(asset, builder.PUBLIC_GRAPH_WAYFINDING.replace(
                "/lessons/#contact-graphs", "/ege-profil/"), edition)
        # Provenance is public navigation, not a missing file in a future copy.
        task12 = first[edition.prefix + "trainers/oge-task12-formulas-trainer.html"]
        self.assertTrue(b"link.href='https://mathexam.space/trainers/oge-task12-sources.html'+'#'+task.generatorId" in task12)
        self.assertTrue(all(name.startswith((edition.prefix, edition.alias)) for name in first))
        self.assertEqual(manifest["sourceBase"], builder.PUBLISHED_V1)
        self.assertEqual(manifest["storageNamespace"], "mathExamBook:oge-2026-10-31-v2:")
        self.assertIn(b'"version":"v2"', first[edition.prefix + "edition-assets/bootstrap.js"])
        self.assertIn("Редакция 31.10.2026 · v2.".encode(), first[edition.alias + "01/index.html"])

    def test_reviewed_course_map_closure_retains_dependencies_and_storage_boundary(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        output, manifest = builder.build(edition)
        # Exact additions from the published OGE map (30e1af62), not a relaxed
        # minimum count. Replacing only the entry HTML with pre-map 8bd4c47
        # reproduces 228 outputs; these four paths are the complete 232-228 delta.
        reviewed = {
            "oge/learning-map-view.js": [],
            "oge/learning-map.css": [],
            "oge/learning-map.js": ["oge/registry.js"],
            "oge/registry.js": [],
        }
        sources = {record["path"]: record for record in manifest["sourceFiles"]}
        entry = "trainers/oge-course/index.html"
        self.assertTrue(set(reviewed).issubset(sources[entry]["dependencies"]))
        for asset, dependencies in reviewed.items():
            with self.subTest(asset=asset):
                self.assertIn(asset, sources)
                self.assertEqual(sources[asset]["dependencies"], dependencies)
                self.assertEqual(sources[asset]["sha256"],
                                 hashlib.sha256((ROOT / asset).read_bytes()).hexdigest())
                self.assertIn(edition.prefix + asset, output)
                self.assertTrue(output[edition.prefix + asset])
        page = output[edition.prefix + entry].decode()
        bootstrap = '<script src="/' + edition.prefix + 'edition-assets/bootstrap.js"></script>'
        self.assertEqual(page.count(bootstrap), 1)
        # The selected-topic return in #642 versioned the view script alone.
        source_page = (ROOT / entry).read_text()
        for asset in reviewed:
            version = '20261117' if asset == 'oge/learning-map-view.js' else '20261109'
            ref = asset + '?v=' + version
            self.assertEqual(source_page.count('"/' + ref + '"'), 1, asset)
            frozen = '/' + edition.prefix + ref
            self.assertEqual(page.count('"' + frozen + '"'), 1, asset)
            self.assertNotIn('"/' + asset, page)
            self.assertLess(page.index(bootstrap), page.index(frozen))
        # The map reads localStorage only after the fixed-edition bootstrap has
        # installed its namespace. Existing package/runtime tests verify isolation.
        self.assertEqual(manifest["storageNamespace"], "mathExamBook:oge-2026-10-31-v2:")

    def test_course_guide_closure_is_exact_and_keeps_early_storage_namespace(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        output, manifest = builder.build(edition)
        entry = "trainers/oge-course/index.html"
        reviewed = {"oge/course-guide.css", "oge/course-guide.js"}
        sources = {record["path"]: record for record in manifest["sourceFiles"]}
        self.assertTrue(reviewed.issubset(sources[entry]["dependencies"]))
        raw = builder.seo.before_metadata(entry, (ROOT / entry).read_bytes())
        tags = (
            '<link rel="stylesheet" href="/oge/course-guide.css?v=20261109">',
            '<script defer src="/oge/course-guide.js?v=20261109"></script>',
        )
        for tag in tags:
            self.assertEqual(raw.count(tag.encode()), 1, "exact reviewed course-guide include")
            raw = raw.replace(tag.encode(), b"", 1)
        page = output[edition.prefix + entry].decode()
        bootstrap = '<script src="/' + edition.prefix + 'edition-assets/bootstrap.js"></script>'
        self.assertEqual(page.count(bootstrap), 1)
        for asset in reviewed:
            self.assertEqual(sources[asset]["dependencies"], [], asset + ": no hidden dependencies")
            self.assertEqual(sources[asset]["sha256"], hashlib.sha256((ROOT / asset).read_bytes()).hexdigest())
            self.assertEqual(output[edition.prefix + asset], (ROOT / asset).read_bytes())
            frozen = '/' + edition.prefix + asset + '?v=20261109'
            self.assertEqual(page.count(frozen), 1)
            self.assertLess(page.index(bootstrap), page.index(frozen))
        original_read = Path.read_bytes
        with patch.object(Path, "read_bytes", lambda path: raw if path == ROOT / entry else original_read(path)):
            previous, previous_manifest = builder.build(edition)
        # Video models and both course-entry stylesheets remain in the no-guide candidate.
        self.assertEqual(len(previous), 238)
        self.assertEqual(set(output) - set(previous), {edition.prefix + asset for asset in reviewed})
        self.assertEqual(set(previous) - set(output), set())
        old_sources = {record["path"] for record in previous_manifest["sourceFiles"]}
        self.assertEqual(set(sources) - old_sources, reviewed)
        self.assertEqual(old_sources - set(sources), set())
        self.assertEqual(manifest["storageNamespace"], "mathExamBook:oge-2026-10-31-v2:")

    def test_video_models_add_only_four_dependencies_and_preserve_prior_closure(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        output, manifest = builder.build(edition)
        entries = {
            11: "trainers/oge-task11-graphs-trainer.html",
            15: "trainers/oge-task15-triangles.html",
            16: "trainers/oge-task16-circle.html",
            17: "trainers/oge-task17-quadrilaterals.html",
            19: "trainers/task19-trainer.html",
            22: "trainers/oge-task22-functions-graphs.html",
            23: "trainers/oge-task23-geometry-calculations.html",
            24: "trainers/oge-task24-proofs.html",
            25: "trainers/oge-task25-geometry.html",
        }
        reviewed = {"trainers/oge-video-models.css", "trainers/oge-video-graphs.js",
                    "trainers/oge-video-geometry.js", "trainers/oge-video-models.js"}
        sources = {record["path"]: record for record in manifest["sourceFiles"]}
        old_html = {}
        for number, entry in entries.items():
            block = ('<!-- OGE video-model investigations: standalone practice -->\n'
                     '<link rel="stylesheet" href="oge-video-models.css">\n'
                     '<script defer src="oge-video-graphs.js"></script>\n'
                     '<script defer src="oge-video-geometry.js"></script>\n'
                     f'<script defer src="oge-video-models.js" data-oge-video-task="{number}"></script>\n')
            if number == 15:
                block += '<script defer src="oge-task15-model.js"></script>\n'
            raw = (ROOT / entry).read_bytes()
            self.assertEqual(raw.count(block.encode()), 1)
            adaptation = (b'<link rel="stylesheet" href="/assets/download-panel.css">\n'
                          b'<link rel="stylesheet" href="/assets/download-adaptation.css">\n'
                          b'<script defer src="/assets/download-adaptation.js"></script>\n')
            self.assertTrue(block.encode() + b"</head>" in raw or
                            block.encode() + adaptation + b"</head>" in raw)
            old_html[ROOT / entry] = builder.seo.restore_seo_description(entry, raw).replace(block.encode(), b"", 1)
            if number == 15:
                # The established 71-entry book maps no source to this newer
                # standalone trainer; adding lessons must not expand its routes.
                self.assertNotIn(entry, sources)
                continue
            self.assertTrue(reviewed.issubset(sources[entry]["dependencies"]))
            page = output[edition.prefix + entry].decode()
            bootstrap = '<script src="/' + edition.prefix + 'edition-assets/bootstrap.js"></script>'
            self.assertEqual(page.count(bootstrap), 1)
            for asset in reviewed:
                frozen = '/' + edition.prefix + asset
                self.assertEqual(page.count(frozen), 1)
                self.assertLess(page.index(bootstrap), page.index(frozen))
        for asset in reviewed:
            self.assertEqual(sources[asset]["dependencies"], [], asset + ": no hidden dependencies")
            self.assertEqual(sources[asset]["sha256"], hashlib.sha256((ROOT / asset).read_bytes()).hexdigest())
            self.assertEqual(output[edition.prefix + asset], (ROOT / asset).read_bytes())
        original_read = Path.read_bytes
        with patch.object(Path, "read_bytes", lambda path: old_html[path] if path in old_html else original_read(path)):
            previous, previous_manifest = builder.build(edition)
        self.assertEqual(len(previous), 236, "the guide/map package with both course-entry stylesheets is recovered")
        self.assertEqual(set(output) - set(previous), {edition.prefix + asset for asset in reviewed})
        self.assertEqual(set(previous) - set(output), set())
        old_sources = {record["path"] for record in previous_manifest["sourceFiles"]}
        self.assertEqual(set(sources) - old_sources, reviewed)
        self.assertEqual(old_sources - set(sources), set())
        self.assertEqual(manifest["storageNamespace"], "mathExamBook:oge-2026-10-31-v2:")

    def test_live_download_adaptation_is_outside_the_fixed_edition(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        output, manifest = builder.build(edition)
        paths = {record["path"] for record in manifest["sourceFiles"]}
        for asset in ("assets/download-adaptation.css", "assets/download-adaptation.js"):
            self.assertNotIn(asset, paths)
            self.assertNotIn(edition.prefix + asset, output)
        for source in ("trainers/oge-task6-fractions.html", "trainers/oge-task11-graphs-trainer.html", "trainers/oge-task24-proofs.html"):
            self.assertNotIn(b"data-trainer-download", output[edition.prefix + source])

    def test_course_entry_stylesheets_add_only_reviewed_dependencies(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        output, manifest = builder.build(edition)
        entry = "trainers/oge-course/index.html"
        assets = {"assets/oge-all-topics.css", "assets/oge-entry-sections.css"}
        raw = builder.seo.before_metadata(entry, (ROOT / entry).read_bytes())
        sources = {record["path"]: record for record in manifest["sourceFiles"]}
        page = output[edition.prefix + entry].decode()
        bootstrap = '<script src="/' + edition.prefix + 'edition-assets/bootstrap.js"></script>'
        self.assertEqual(page.count(bootstrap), 1)
        original_read = Path.read_bytes
        for asset in sorted(assets):
            with self.subTest(asset=asset):
                tag = f'<link rel="stylesheet" href="/{asset}?v=20261110">'.encode()
                self.assertEqual(raw.count(tag), 1, "exact reviewed stylesheet include")
                self.assertIn(asset, sources[entry]["dependencies"])
                self.assertEqual(sources[asset]["dependencies"], [], "no hidden stylesheet dependencies")
                self.assertEqual(sources[asset]["sha256"], hashlib.sha256((ROOT / asset).read_bytes()).hexdigest())
                self.assertEqual(output[edition.prefix + asset], (ROOT / asset).read_bytes())
                frozen = '/' + edition.prefix + asset + '?v=20261110'
                self.assertEqual(page.count(frozen), 1)
                self.assertNotIn('"/' + asset, page)
                self.assertLess(page.index(bootstrap), page.index(frozen))
                previous_raw = raw.replace(tag, b"", 1)
                with patch.object(Path, "read_bytes", lambda path: previous_raw if path == ROOT / entry else original_read(path)):
                    previous, previous_manifest = builder.build(edition)
                self.assertEqual(len(previous), 239)
                self.assertEqual(set(output) - set(previous), {edition.prefix + asset})
                self.assertEqual(set(previous) - set(output), set())
                old_sources = {record["path"] for record in previous_manifest["sourceFiles"]}
                self.assertEqual(set(sources) - old_sources, {asset})
                self.assertEqual(old_sources - set(sources), set())
        self.assertEqual(manifest["storageNamespace"], "mathExamBook:oge-2026-10-31-v2:")

    def test_reviewed_task13_redirects_preserve_query_and_fragment(self):
        source = "trainers/oge-task13-inequalities.html"
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        original = "window.location.replace('/trainers/oge13-inequalities-series.html');"
        shared = "window.location.replace('/trainers/oge13-inequalities-series.html'+window.location.search+window.location.hash);"
        outputs = [builder.sanitize(source, "<script>" + value + "</script>", edition)
                   for value in (original, shared)]
        self.assertEqual(outputs[0], outputs[1])
        self.assertIn("destination.search=location.search;destination.hash=location.hash", outputs[0])
        for unsafe in (shared.replace("oge13-inequalities-series", "unexpected-trainer"),
                       shared + shared, original + shared):
            with self.subTest(unsafe=unsafe), self.assertRaisesRegex(ValueError, "Task-13 redirect changed"):
                builder.sanitize(source, "<script>" + unsafe + "</script>", edition)

    def test_native_shared_adapters_are_not_fixed_book_dependencies(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        output, manifest = builder.build(edition)
        sources = {record["path"] for record in manifest["sourceFiles"]}
        self.assertFalse(sources & builder.REMOVED)
        for name, data in output.items():
            if name.endswith(".html"):
                self.assertNotIn(b"oge-course-shared-mode.js", data)
                self.assertNotIn(b"oge-native-10-14-board.js", data)
                self.assertNotIn(b"learning-bridge.js", data)
                self.assertNotIn(b"oge-learning.js", data)

    def test_public_navigator_tags_are_removed_without_changing_learning_links(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        retained = ('<script src="/assets/retained.js"></script></head>'
                    '<a href="/trainers/oge-task9-equations.html">Practice</a>')
        source = ('<head>'
                  '<script src="/assets/assistant/navigator-data.js?v=test"></script>'
                  '<script defer src="assets/assistant/navigator-widget.js?v=test"></script>'
                  '<link rel="stylesheet" href="https://mathexam.space/assets/assistant/widget.css?v=test">'
                  + retained)
        self.assertEqual(builder.sanitize("index.html", source, edition),
                         "<head>" + retained)

    def test_public_navigator_assets_cannot_enter_the_candidate_closure(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        navigator_assets = {
            "assets/assistant/navigator-data.js",
            "assets/assistant/navigator-widget.js",
            "assets/assistant/widget.css",
        }
        output, manifest = builder.build(edition)
        sources = {record["path"] for record in manifest["sourceFiles"]}
        dependencies = {path for record in manifest["sourceFiles"]
                        for path in record["dependencies"]}
        self.assertFalse(sources & navigator_assets)
        self.assertFalse(dependencies & navigator_assets)
        for asset in navigator_assets:
            self.assertNotIn(edition.prefix + asset, output)
        for name, data in output.items():
            if name.endswith(".html"):
                for asset in navigator_assets:
                    with self.subTest(page=name, asset=asset):
                        self.assertNotIn(asset.encode(), data)

    def test_public_skill_detours_are_excluded_and_unknown_loader_changes_fail(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        source = "trainers/oge-basics/navigation-minimal.js"
        original = (ROOT / source).read_text()
        cleaned = builder.sanitize(source, original, edition)
        self.assertEqual(cleaned, original.replace(builder.PUBLIC_SKILL_SUPPORT_LOADER, "", 1))
        self.assertIn("function fold(nodes,label,before)", cleaned)
        self.assertNotIn("skill-support", cleaned)
        for changed in (
                original.replace("skill-support.js?v=20261110", "skill-support.js?v=unreviewed"),
                original.replace("!window.MathExamBookEdition&&", ""),
                original.replace(builder.PUBLIC_SKILL_SUPPORT_LOADER,
                                 builder.PUBLIC_SKILL_SUPPORT_LOADER * 2)):
            with self.subTest(change=changed[:80]), self.assertRaisesRegex(ValueError, "skill-support loader changed"):
                builder.sanitize(source, changed, edition)
        # Direct includes are optional public UI too; instructional links remain.
        retained = '<a href="/trainers/long-division-stepwise.html">Division</a>'
        included = ('<script defer src="/trainers/oge-basics/skill-support.js?v=20261110"></script>'
                    '<link rel="stylesheet" href="/trainers/oge-basics/skill-support.css?v=20261110">')
        self.assertEqual(builder.sanitize("index.html", included + retained, edition), retained)
        output, manifest = builder.build(edition)
        excluded = {"trainers/oge-basics/skill-support.js", "trainers/oge-basics/skill-support.css"}
        sources = {record["path"] for record in manifest["sourceFiles"]}
        dependencies = {name for record in manifest["sourceFiles"] for name in record["dependencies"]}
        self.assertFalse(sources & excluded)
        self.assertFalse(dependencies & excluded)
        for name in excluded:
            self.assertNotIn(edition.prefix + name, output)
        self.assertNotIn(b"skill-support", output[edition.prefix + source])

    def test_public_fraction_guided_stays_outside_fixed_edition(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        source = "trainers/oge-basics/learning-loader.js"
        original = (ROOT / source).read_text(encoding="utf-8")
        cleaned = builder.sanitize(source, original, edition)
        self.assertNotIn("fraction-guided.js", cleaned)
        self.assertIn("basics-standalone.js", cleaned)
        with self.assertRaisesRegex(ValueError, "Public fraction guided loader changed"):
            builder.sanitize(source, original.replace("fraction-guided.js?v=20261130-guided", "fraction-guided.js?v=unreviewed"), edition)
        output, manifest = builder.build(edition)
        asset = "trainers/oge-basics/fraction-guided.js"
        self.assertNotIn(edition.prefix + asset, output)
        self.assertFalse(any(asset == row["path"] or asset in row["dependencies"] for row in manifest["sourceFiles"]))

    def test_public_fraction_return_is_excluded_from_the_fixed_candidate(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        route = "trainers/oge-task6-fractions.html"
        asset = "assets/oge-fractions-return.js"
        original = (ROOT / route).read_bytes()
        loader = b'<script defer src="/assets/oge-fractions-return.js?v=20261118-drafts"></script>'
        self.assertEqual(original.count(loader), 1)
        output, manifest = builder.build(edition)
        self.assertNotIn(edition.prefix + asset, output)
        self.assertNotIn(asset, {record["path"] for record in manifest["sourceFiles"]})
        self.assertFalse(any(asset in record["dependencies"] for record in manifest["sourceFiles"]))
        self.assertNotIn(asset.encode(), output[edition.prefix + route])

    def _startup_home(self):
        # Exercise all pre-layout contracts on the exact reviewed predecessor.
        current = (ROOT / "index.html").read_bytes()
        self.assertEqual(hashlib.sha256(current).hexdigest(), builder.PUBLIC_DIVISION_HOME_SHA)
        current = builder._undo_home_front(current.decode("utf-8")).encode()
        self.assertEqual(hashlib.sha256(current).hexdigest(), builder.PUBLIC_SEARCH_HOME_SHA)
        current = builder._undo_home_search(current.decode("utf-8")).encode()
        self.assertEqual(hashlib.sha256(current).hexdigest(), builder.PUBLIC_MCKO_HOME_SHA)
        current = builder._undo_home_mcko(current.decode("utf-8")).encode()
        self.assertEqual(hashlib.sha256(current).hexdigest(),
                         "91ef840e668dd2fc205c51651e087c7688d5e05f33e87aadca315e2cbb22e8e3")
        current = builder._undo_home_teacher(current.decode("utf-8")).encode()
        self.assertEqual(hashlib.sha256(current).hexdigest(),
                         "863d1116f2aecbec352563052a2b60a7a62aa6fe8d484bdd0be66360856a52b7")
        current = builder._undo_home_discovery(current.decode("utf-8")).encode()
        self.assertEqual(hashlib.sha256(current).hexdigest(),
                         "e7e7ccb841e94032451d6117418fb0f18046f47f08e2c8ba9d7f94e53b1d5a2b")
        current = builder._undo_home_ribbon(current.decode("utf-8")).encode()
        self.assertEqual(hashlib.sha256(current).hexdigest(),
                         "2a6791f852f7715f11a532ba19796d357c7795d51736bc09a66f2ba1b51eba84")
        current = builder._undo_home_pairs(current.decode("utf-8")).encode()
        self.assertEqual(hashlib.sha256(current).hexdigest(),
                         "b1778b4a9d36e0d6d34641d2e8cc0baf41838eaca0c2bf8e9c6acdb4f5b82221")
        current = builder._undo_home_author(current.decode("utf-8")).encode()
        self.assertEqual(hashlib.sha256(current).hexdigest(),
                         "f16b2a4ef52b1b00d2c9e6a99404d19f23f407d99dc302b3e8b21f12d152587c")
        current = builder._undo_home_proof(current.decode("utf-8")).encode()
        self.assertEqual(hashlib.sha256(current).hexdigest(),
                         "2bf362eeabe558e1a32273f554826694039c9642a28e5e35658abde17398e05d")
        current = builder._undo_home_lesson(current.decode("utf-8")).encode()
        self.assertEqual(hashlib.sha256(current).hexdigest(),
                         "f463a016447c9eabac481aec017665ef00d74957a83db234f259a0e3d68667f3")
        current = builder._undo_home_rates(current.decode("utf-8")).encode()
        self.assertEqual(hashlib.sha256(current).hexdigest(),
                         "346c835db00ef3607fd80c8de1ae7c879b7420ebfc6b9eef349de16c4a9140ba")
        current = builder._undo_home_entrance(current.decode("utf-8")).encode()
        self.assertEqual(hashlib.sha256(current).hexdigest(),
                         "ff776afd77de718d11880a9dfa5a05fa0e3425bbfefdcf9c570e3e5ecaa4841b")
        previous = builder._undo_home_layout(current.decode("utf-8"))
        self.assertEqual(hashlib.sha256(previous.encode()).hexdigest(),
                         "2fb30abcddad55791c02fa2d06a0679acb069790cb6c375865f6028a4c5a4b3c")
        return previous

    def test_front_and_division_link_are_public_only(self):
        live = (ROOT / "index.html").read_text(encoding="utf-8")
        front = live.replace(builder.PUBLIC_DIVISION_LINK, "", 1)
        self.assertEqual(builder.sha(front.encode()), builder.PUBLIC_FRONT_HOME_SHA)
        search = builder._undo_home_front(front)
        self.assertEqual(builder.sha(search.encode()), builder.PUBLIC_SEARCH_HOME_SHA)
        self.assertEqual(builder._undo_home_front(live), search)
        self.assertEqual(builder.strip_public_school_home(front), builder.strip_public_school_home(live))
        for fragment in (builder.PUBLIC_DIVISION_LINK, 'class="mx-doors"', 'id="mx-front-search"',
                         'src="/assets/shell.js"', 'atlas-entrance.js?v=20270102roles', 'href="/assets/school-front.css"'):
            self.assertEqual(live.count(fragment), 1)
            for value in (fragment + '!', fragment * 2):
                with self.subTest(fragment=fragment), self.assertRaises(ValueError):
                    builder.strip_public_school_home(live.replace(fragment, value, 1))
        with patch.object(builder, 'PUBLIC_FRONT_DELTA', ()):
            with self.assertRaisesRegex(ValueError, 'front did not restore search'):
                builder.strip_public_school_home(live)

    def test_search_heading_and_stylesheet_must_match(self):
        live = builder._undo_home_front((ROOT / "index.html").read_text(encoding="utf-8"))
        mcko = builder._undo_home_search(live)
        self.assertEqual(builder.sha(mcko.encode()),
                         "9e51707c54c4b0f1c8122436b0579232c2ecb9fcdaf558df6c1cd5ecb8ff4933")
        self.assertEqual(builder.strip_public_school_home(live), builder.strip_public_school_home(mcko))
        for fragment in ("atlas-entrance.css?v=20270101search", 'aria-labelledby="home-heading"',
                         '<h1 id="home-heading">Тренажёры по математике</h1>',
                         '<p class="picker-kicker">5–11 классы · Бесплатно</p>',
                         '<h2 id="home-title" tabindex="-1">Что сейчас трудно?</h2>'):
            self.assertEqual(live.count(fragment), 1)
            for change in ("", fragment * 2):
                with self.subTest(fragment=fragment, change=change), self.assertRaisesRegex(ValueError, "Public school journey"):
                    builder.strip_public_school_home(live.replace(fragment, change, 1))
        with patch.object(builder, "PUBLIC_MCKO_HOME_SHA", "other"):
            with self.assertRaisesRegex(ValueError, "search did not restore"):
                builder.strip_public_school_home(live)

    def test_home_public_cache_keys_restore_only_reviewed_versions(self):
        mcko = builder._undo_home_search((ROOT / "index.html").read_text(encoding="utf-8"))
        teacher = builder._undo_home_mcko(mcko)
        self.assertEqual(builder.sha(teacher.encode()), builder.PUBLIC_TEACHER_HOME_SHA)
        self.assertEqual(builder.strip_public_school_home(mcko), builder.strip_public_school_home(teacher))
        for change in ("atlas-entrance.js?v=20270101mcko", "school-journey-home.js?v=20270101mcko",
                       "Выбрать ВПР, МЦКО, ОГЭ или ЕГЭ", 'href="/mcko/"'):
            with self.subTest(change=change), self.assertRaises(ValueError):
                builder.strip_public_school_home(mcko.replace(change, change + "x", 1))
        discovery = builder._undo_home_teacher(teacher)
        current = builder._undo_home_discovery(discovery)
        self.assertEqual(builder.strip_public_school_home(discovery), builder.strip_public_school_home(current))
        for key in ("20270101resume", "20261231focus", "mx-explore-percent", "mx-practice-section"):
            with self.subTest(key=key), self.assertRaises(ValueError):
                builder.strip_public_school_home(discovery.replace(key, key + "x", 1))
        with patch.object(builder, "PUBLIC_RIBBON_HOME_SHA", "other"):
            with self.assertRaisesRegex(ValueError, "discovery did not restore"):
                builder.strip_public_school_home(discovery)
        for kind, old in (("js", "20261231ribbon"), ("css", "20261231pairs")):
            prefix = f"/assets/atlas-entrance.{kind}?v="
            new = prefix + "20270101teacher"
            self.assertEqual(teacher.count(new), 1)
            for change in ("", new * 2, new + "x", prefix + old):
                with self.subTest(key=new, change=change), self.assertRaisesRegex(ValueError, "Public school journey"):
                    builder.strip_public_school_home(teacher.replace(new, change, 1))
        self.assertEqual(builder.strip_public_school_home(teacher), builder.strip_public_school_home(current))
        with patch.object(builder, "PUBLIC_DISCOVERY_HOME_SHA", "other"):
            with self.assertRaisesRegex(ValueError, "teacher did not restore"):
                builder.strip_public_school_home(teacher)
        js = "/assets/atlas-entrance.js?v=20261231ribbon"
        author_js = "/assets/atlas-entrance.js?v=20261231author"
        lesson_js = "/assets/atlas-entrance.js?v=20261231lesson"
        pairs_css = "/assets/atlas-entrance.css?v=20261231pairs"
        css = "/assets/atlas-entrance.css?v=20261231proof"
        pairs = current.replace(js, author_js, 1)
        author = pairs.replace(pairs_css, css, 1)
        proof = author.replace(author_js, lesson_js, 1).replace(builder.PUBLIC_AUTHOR_LINKS, "", 1)
        first = proof.replace(css, "/assets/atlas-entrance.css?v=20261231lesson", 1)
        self.assertEqual(builder._undo_home_ribbon(current), pairs)
        self.assertEqual(builder._undo_home_pairs(pairs), author)
        self.assertEqual(builder._undo_home_author(author), proof)
        self.assertEqual(builder._undo_home_proof(proof), first)
        for page, reference in ((current, js), (pairs, author_js), (author, author_js), (proof, lesson_js),
                                (current, pairs_css), (pairs, pairs_css), (author, css), (proof, css)):
            self.assertEqual(page.count(reference), 1)
            self.assertEqual(builder.strip_public_school_home(page), builder.strip_public_school_home(first))
            for changed in ("", reference * 2, reference + "x", reference.split("?")[0]):
                with self.subTest(reference=reference, change=changed), self.assertRaisesRegex(ValueError, "Public school journey"):
                    builder.strip_public_school_home(page.replace(reference, changed, 1))
        # The pre-merge ribbon/proof combination was never published.
        for stale in (css, "/assets/atlas-entrance.css?v=20261231lesson"):
            with self.subTest(stale=stale), self.assertRaisesRegex(ValueError, "Public school journey"):
                builder.strip_public_school_home(current.replace(pairs_css, stale, 1))
        with patch.object(builder, "PUBLIC_PAIRS_HOME_SHA", "other"):
            with self.assertRaisesRegex(ValueError, "ribbon did not restore"):
                builder.strip_public_school_home(current)
        with patch.object(builder, "PUBLIC_AUTHOR_HOME_SHA", "other"):
            with self.assertRaisesRegex(ValueError, "pairs did not restore"):
                builder.strip_public_school_home(pairs)
        with patch.object(builder, "PUBLIC_PROOF_HOME_SHA", "other"):
            with self.assertRaisesRegex(ValueError, "author did not restore"):
                builder.strip_public_school_home(author)
        with patch.object(builder, "PUBLIC_FIRST_LESSON_SHA", "other"):
            with self.assertRaisesRegex(ValueError, "proof did not restore"):
                builder.strip_public_school_home(proof)

    def test_home_teacher_links_require_the_matching_script_and_order(self):
        live = (ROOT / "index.html").read_text(encoding="utf-8")
        mcko = builder._undo_home_search(live)
        teacher = builder._undo_home_mcko(mcko)
        ribbon = builder._undo_home_discovery(builder._undo_home_teacher(teacher))
        pairs = builder._undo_home_ribbon(ribbon)
        author = builder._undo_home_pairs(pairs)
        editor = '      <a href="/pedagogam/konstruktor/">Конструктор тренажёров без кода</a>\n'
        site = '      <a href="/pedagogam/konstruktor/#site">Собрать сайт для класса</a>\n'
        links = editor + site
        for version, page in (("search", live), ("mcko", mcko), ("teacher", teacher),
                              ("ribbon", ribbon), ("pairs", pairs), ("author", author)):
            self.assertEqual(page.count(links), 1)
            # Even the pre-merge ribbon page without either link was never published.
            for change in ("", editor, site, site + editor, links * 2,
                           links.replace("#site", "#other"), links.replace("без кода", "с кодом")):
                with self.subTest(version=version, change=change), self.assertRaisesRegex(ValueError, "Public school journey"):
                    builder.strip_public_school_home(page.replace(links, change, 1))
        with self.assertRaisesRegex(ValueError, "Public school journey"):
            builder.strip_public_school_home(author.replace("20261231author", "20261231lesson", 1))
        with patch.object(builder, "PUBLIC_AUTHOR_LINKS", editor):
            with self.assertRaisesRegex(ValueError, "author did not restore"):
                builder.strip_public_school_home(live)

    def test_home_lesson_references_must_match_together(self):
        mcko = builder._undo_home_search((ROOT / "index.html").read_text(encoding="utf-8"))
        ribbon = builder._undo_home_discovery(builder._undo_home_teacher(builder._undo_home_mcko(mcko)))
        author = builder._undo_home_pairs(builder._undo_home_ribbon(ribbon))
        current = builder._undo_home_proof(builder._undo_home_author(author))
        previous = builder._undo_home_lesson(current)
        self.assertEqual(builder.strip_public_school_home(current),
                         builder.strip_public_school_home(previous))
        restored = current
        for asset, version in (
            ("atlas-entrance.js", "20261230"),
            ("atlas-entrance.css", "20261230"),
            ("assistant/school-discovery.js", "20261227routes"),
        ):
            prefix = f"/assets/{asset}?v="
            new = prefix + "20261231lesson"
            old = prefix + version
            self.assertEqual(current.count(new), 1)
            restored = restored.replace(new, old, 1)
            for change in ("", new * 2, old, new + "x"):
                # Extra search references are rejected by the workshop boundary first.
                expected = "Public school journey"
                if asset == "assistant/school-discovery.js" and change in (new * 2, new + "x"):
                    expected = "Public school workshop has additional references"
                with self.subTest(asset=asset, change=change), self.assertRaisesRegex(ValueError, expected):
                    builder.strip_public_school_home(current.replace(new, change, 1))
        self.assertEqual(previous, restored)
        with patch.object(builder, "PUBLIC_FIRST_LESSON_VERSION", "other"):
            with self.assertRaisesRegex(ValueError, "lesson did not restore rates home"):
                builder.strip_public_school_home(current)

    def test_new_student_rates_are_public_only_and_exact(self):
        live = (ROOT / "index.html").read_text(encoding="utf-8")
        current = builder._undo_home_lesson(live)
        line = builder.PUBLIC_RATES_LINE
        self.assertEqual(current.count(line), 1)
        previous = builder._undo_home_rates(current)
        self.assertEqual(previous, current.replace(line, builder.PREVIOUS_RATES_LINE, 1))
        self.assertEqual(builder.strip_public_school_home(current),
                         builder.strip_public_school_home(previous))
        for change in ("", line * 2, line.replace("500", "501"),
                       line.replace("000", "001"), line.replace("55", "50"),
                       line.replace("Прежние договорённости сохраняются.", "")):
            self.assertNotEqual(line, change)
            with self.subTest(change=change), self.assertRaisesRegex(ValueError, "Public school journey"):
                builder.strip_public_school_home(current.replace(line, change, 1))
            with self.subTest(live_change=change), self.assertRaisesRegex(ValueError, "Public school journey"):
                builder.strip_public_school_home(live.replace(line, change, 1))
        with patch.object(builder, "PREVIOUS_RATES_LINE", ""):
            with self.assertRaisesRegex(ValueError, "rates did not restore atlas home"):
                builder.strip_public_school_home(current)

    def test_public_layout_restores_exact_startup_and_fixed_home(self):
        current = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertEqual(current.encode(), (ROOT / "index.html").read_bytes())
        previous = self._startup_home()
        self.assertNotEqual(current, previous)
        self.assertEqual(builder._undo_home_layout(previous), previous)
        self.assertEqual(builder.restore_geometry_home(current), builder.restore_geometry_home(previous))
        self.assertEqual(builder.strip_public_topic_picker(current), builder.strip_public_topic_picker(previous))
        fixed = builder.strip_public_school_home(current)
        self.assertEqual(fixed, builder.strip_public_school_home(previous))
        self.assertEqual(hashlib.sha256(fixed.encode()).hexdigest(),
                         "761f71864835bbfc13f72bb6c56513043690f2cd0adea4ed9169deafc514689c")
        self.assertNotIn('href="/privacy/"', fixed)
        self.assertNotIn("school-entrance.css", fixed)
        self.assertEqual(builder.strip_public_school_home(fixed), fixed)

    def test_public_layout_rejects_changed_input_and_incorrect_restoration(self):
        current = (ROOT / "index.html").read_text(encoding="utf-8")
        for sample in (
            'href="/privacy/"',
            'href="/assets/school-entrance.css',
            'id="learning-journey"',
            'id="sj-heading"',
            'id="home-picker"',
            'id="home-viewer"',
            'src="/assets/book-continue.js"',
            'src="/assets/study-events.js"',
            'id="mission-title"',
        ):
            self.assertEqual(current.count(sample), 1)
            for replacement in ("", sample * 2, "<!-- changed -->" + sample):
                changed = current.replace(sample, replacement, 1)
                with self.subTest(sample=sample[:60], replacement=replacement[:20]), self.assertRaisesRegex(
                        ValueError, "Public school journey"):
                    builder.strip_public_school_home(changed)
        with self.assertRaisesRegex(ValueError, "unreviewed homepage layout"):
            builder.strip_public_school_home(current + "<!-- unrelated -->")
        with patch.object(builder, "PUBLIC_ATLAS_HOME_DELTA", ()):
            with self.assertRaisesRegex(ValueError, "entrance did not restore"):
                builder.strip_public_school_home(current)
        with patch.object(builder, "PUBLIC_LAYOUT_HOME_DELTA", ()):
            with self.assertRaisesRegex(ValueError, "layout did not restore startup home"):
                builder.strip_public_school_home(current)

    def test_live_school_journey_is_excluded_from_fixed_book_home(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        raw = self._startup_home()
        current_cta = builder.PUBLIC_SCHOOL_HOME_CTA.replace('href="/trainers/"','href="#vybor"')
        for fragment in (builder.PUBLIC_SCHOOL_HOME_INCLUDES,
                         builder.PUBLIC_SCHOOL_HOME_SECTION,
                         current_cta):
            self.assertEqual(raw.count(fragment), 1)
        stripped = builder.strip_public_school_home(raw)
        self.assertEqual(builder.strip_public_school_home(stripped), stripped)
        # SHA-256 of the full original index.html at 85a99711 (before #749).
        self.assertEqual(hashlib.sha256(stripped.encode()).hexdigest(),
                         "761f71864835bbfc13f72bb6c56513043690f2cd0adea4ed9169deafc514689c")
        self.assertIn(builder.BOOK_HOME_HERO, stripped)
        self.assertIn(builder.BOOK_HOME_CTA, stripped)
        self.assertIn('href="/foundations/">Начать с основ', stripped)
        self.assertIn('id="where-to-start"', stripped)
        self.assertNotIn("learning-journey", stripped)
        for broken in (
            raw.replace(builder.PUBLIC_SCHOOL_HOME_INCLUDES, "", 1),
            raw.replace(builder.PUBLIC_SCHOOL_HOME_SECTION, "", 1),
            raw.replace(current_cta, "", 1),
            raw.replace(current_cta, current_cta * 2, 1),
            raw + '<script src="/learning/school-journey.js"></script>',
        ):
            with self.subTest(broken=broken[-100:]), self.assertRaisesRegex(
                    ValueError, "Public school journey"):
                builder.strip_public_school_home(broken)
        output, manifest = builder.build(edition)
        paths = {record["path"] for record in manifest["sourceFiles"]}
        dependencies = {path for record in manifest["sourceFiles"] for path in record["dependencies"]}
        self.assertFalse(builder.PUBLIC_SCHOOL_HOME_ASSETS & paths)
        self.assertFalse(builder.PUBLIC_SCHOOL_HOME_ASSETS & dependencies)
        for asset in builder.PUBLIC_SCHOOL_HOME_ASSETS:
            self.assertNotIn(edition.prefix + asset, output)
        page = output[edition.prefix + "index.html"]
        self.assertNotIn(b"book-continue", page)
        self.assertNotIn(b"learning-journey", page)
        self.assertNotIn(b"school-journey-home", page)
        self.assertNotIn(b"school-discovery", page)
        self.assertNotIn(b"school-home:", page)
        self.assertIn(b'where-to-start', page)
        self.assertEqual(len(output), 240)
        self.assertEqual(manifest["storageNamespace"], "mathExamBook:oge-2026-10-31-v2:")

    def _picker_versions(self, live):
        resume = builder.PUBLIC_PICKER_ASSETS.replace("picker.js?v=20261204", "picker.js?v=20270101resume")
        mcko = builder._undo_home_search(live)
        discovery = builder._undo_home_teacher(builder._undo_home_mcko(mcko))
        return ((live, resume), (mcko, resume), (discovery, resume),
                (builder._undo_home_discovery(discovery), builder.PUBLIC_PICKER_ASSETS),
                (self._startup_home(), builder.PUBLIC_PICKER_ASSETS))

    def test_picker_boundaries_reject_unreviewed_content_and_duplicate_assets(self):
        raw = (ROOT / "index.html").read_text(encoding="utf-8")
        for page, assets in self._picker_versions(raw):
            with self.subTest(revision=builder.sha(page.encode())):
                self._check_picker_boundaries(page, assets)

    def _check_picker_boundaries(self, raw, assets):
        for broken in (
            raw.replace("Что сейчас трудно?", "Подменённая тема", 1),
            raw.replace(builder.PUBLIC_PICKER_VIEWER, builder.PUBLIC_PICKER_VIEWER + "<div id=\"home-viewer\"></div>", 1),
            raw.replace(assets, assets * 2, 1),
            raw.replace(builder.PUBLIC_PICKER_MENU, "", 1),
            builder.PUBLIC_PICKER_VIEWER,
        ):
            with self.subTest(), self.assertRaisesRegex(ValueError, "Public school journey"):
                builder.strip_public_school_home(broken)

    def test_current_picker_version_and_exact_public_deltas_fail_closed(self):
        raw = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertEqual((ROOT / "index.html").read_bytes(), raw.encode("utf-8"))
        for page, assets in self._picker_versions(raw):
            with self.subTest(revision=builder.sha(page.encode())):
                self._check_picker_deltas(page, assets)

    def _check_picker_deltas(self, raw, assets):
        self.assertEqual(raw.count(assets), 1)
        self.assertEqual(hashlib.sha256(builder.strip_public_school_home(raw).encode()).hexdigest(),
                         "761f71864835bbfc13f72bb6c56513043690f2cd0adea4ed9169deafc514689c")
        for broken in (
            raw.replace(assets, builder.PUBLIC_PICKER_LEGACY_ASSETS, 1),
            raw.replace("Ни один ребёнок не должен считать себя безнадёжным.", "Подмена миссии", 1),
            raw.replace('<script defer src="/assets/study-events.js"></script>', '', 1),
            raw.replace('href="/books/oge-links.html"', 'href="/ege-profil/"', 1),
            raw + '<script src="/assets/showcase-events.js"></script>',
            raw.replace("Форматы и стоимость занятий", "Непроверенная кнопка", 1),
        ):
            with self.subTest(broken=broken[-120:]), self.assertRaisesRegex(
                    ValueError, "Public school journey"):
                builder.strip_public_school_home(broken)

    def test_public_bookmark_requires_exact_input_and_position(self):
        raw = (ROOT / "index.html").read_text(encoding="utf-8")
        for page in (raw, self._startup_home()):
            with self.subTest(revision=builder.sha(page.encode())):
                self._check_bookmark(page)

    def _check_bookmark(self, raw):
        loader = '<script defer src="/assets/book-continue.js"></script>\n'
        self.assertEqual(raw.count(loader), 1)
        previous = raw.replace(loader, "", 1)
        for changed in (
            raw.replace(loader, loader * 2, 1),
            raw.replace(loader, loader.replace("defer", "async"), 1),
            raw.replace(loader, loader.replace(".js", ".js?v=other"), 1),
            previous.replace("</head>", loader + "</head>", 1),
            raw.replace(builder.PUBLIC_PRACTICE_LINK, "", 1),
            raw + "<!-- unreviewed content outside the bookmark -->",
        ):
            with self.subTest(), self.assertRaisesRegex(ValueError, "Public school journey"):
                builder.strip_public_school_home(changed)

    def test_home_startup_keeps_the_exact_bookmark_home(self):
        current = self._startup_home()
        self.assertEqual(hashlib.sha256(current.encode()).hexdigest(),
                         "2fb30abcddad55791c02fa2d06a0679acb069790cb6c375865f6028a4c5a4b3c")
        previous = builder._undo_home_startup(current)
        self.assertEqual(builder.strip_public_school_home(current),
                         builder.strip_public_school_home(previous))
        start = current.index(builder.PUBLIC_SPEED_START)
        script = current[start:current.index("</script>\n", start) + len("</script>\n")]
        self.assertEqual(hashlib.sha256(script.encode()).hexdigest(), builder.PUBLIC_SPEED_BLOCK_SHA)
        with self.assertRaises(ValueError):
            builder.strip_public_school_home(current.replace("const searchURL", "let searchURL", 1))
        for block in [script, *(live for live, _ in builder.PUBLIC_SPEED_HOME_DELTA)]:
            self.assertEqual(current.count(block), 1)
            for replacement in ("", block * 2, "<!-- changed -->" + block):
                with self.subTest(block=block[:60]), self.assertRaises(ValueError):
                    builder.strip_public_school_home(current.replace(block, replacement, 1))

    def test_latest_public_home_restores_the_reviewed_geometry_home(self):
        live_home = self._startup_home()
        latest = builder._undo_home_startup(live_home)
        self.assertEqual(hashlib.sha256(latest.encode()).hexdigest(),
                         "97cd22861498fa05f0fbc202e95334f8663318b2902d351b42e84b0134443c98")
        raw = latest.replace(builder.PUBLIC_BOOK_CONTINUE, "", 1)
        self.assertEqual(hashlib.sha256(raw.encode()).hexdigest(),
                         "ad4eda53008dde7709a493a8885a710e0517c1f294f834fa4e6a6ccad1cfaed0")
        main = raw.replace(builder.PUBLIC_PRACTICE_LINK, "", 1)
        self.assertEqual(hashlib.sha256(main.encode()).hexdigest(),
                         "acc513aa6bf17a5345901c7501fbec0cc717868137ddb6e2d6b252215e12c7dd")
        for current in (live_home, latest, raw, main):
            restored = builder.restore_geometry_home(current)
            self.assertEqual(hashlib.sha256(restored.encode()).hexdigest(),
                             "9508e854c1c3bb74077b5e236ce193c96955c5bfc1f3624d981620f12db63ee8")
            self.assertEqual(builder.strip_public_school_home(current),
                             builder.strip_public_school_home(restored))
        for block in [builder.PUBLIC_PRACTICE_LINK] + [live for live, _ in builder.PUBLIC_HOME_DELTA_20261218]:
            source = raw if block == builder.PUBLIC_PRACTICE_LINK else main
            self.assertEqual(source.count(block), 1)
            for replacement in (block * 2, block.replace("<", "<!-- changed -->", 1)):
                with self.subTest(block=block[:60]), self.assertRaisesRegex(ValueError, "Public school journey"):
                    builder.strip_public_school_home(source.replace(block, replacement, 1))
        for changed in (raw.replace(builder.PUBLIC_GEOMETRY_ROW, "", 1),
                        raw.replace(builder.PUBLIC_PRACTICE_LINK, "", 1) + builder.PUBLIC_PRACTICE_LINK):
            with self.assertRaisesRegex(ValueError, "Public school journey"):
                builder.strip_public_school_home(changed)

    def test_geometry_picker_matches_the_single_public_addition_in_1129(self):
        # The video-model workflow uses a shallow checkout. Pin the two reviewed
        # home files directly instead of relying on absent Git parents.
        after = builder.restore_geometry_home((ROOT / "index.html").read_text(encoding="utf-8"))
        row = builder.PUBLIC_GEOMETRY_ROW
        self.assertEqual(after.count(row), 1)
        before = after.replace(row, "", 1)
        self.assertEqual(hashlib.sha256(after.encode()).hexdigest(),
                         "9508e854c1c3bb74077b5e236ce193c96955c5bfc1f3624d981620f12db63ee8")
        self.assertEqual(hashlib.sha256(before.encode()).hexdigest(),
                         "91947c0470c74e9d05edf224913c6c157683731e2e633f5c5f3cd6f531a20106")
        self.assertEqual(builder.strip_public_school_home(after), builder.strip_public_school_home(before))
        for changed in (
            after.replace(row, row * 2, 1),
            after.replace(row, row.replace("/geometry-memory/", "/other/"), 1),
            after.replace(row, row.replace("7–11", "5–9"), 1),
            after.replace(row, row + "<script>alert(1)</script>", 1),
            after.replace(row, "", 1).replace(builder.PUBLIC_PICKER_END, row + builder.PUBLIC_PICKER_END, 1),
            after.replace(builder.PUBLIC_PERCENT_ROW, "", 1),
        ):
            with self.subTest(), self.assertRaisesRegex(ValueError, "Public school journey"):
                builder.strip_public_school_home(changed)

    def test_percentage_entries_are_exact_public_only_variants(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        home = builder.restore_geometry_home((ROOT / "index.html").read_text())
        self.assertEqual(home.count(builder.PUBLIC_PERCENT_ROW), 1)
        # Test the two historical versions in their actual order, before the geometry addition.
        percent = home.replace(builder.PUBLIC_GEOMETRY_ROW, "", 1)
        prior = percent.replace(builder.PUBLIC_PERCENT_ROW, "", 1)
        for raw in (home, percent, prior):
            self.assertEqual(hashlib.sha256(builder.strip_public_school_home(raw).encode()).hexdigest(),
                             "761f71864835bbfc13f72bb6c56513043690f2cd0adea4ed9169deafc514689c")
        for changed in (home.replace("prosto-procenty-6.html", "other.html", 1),
                        home.replace(builder.PUBLIC_PERCENT_ROW, builder.PUBLIC_PERCENT_ROW * 2, 1),
                        home + "<!-- unexpected change outside the picker -->"):
            with self.assertRaisesRegex(ValueError, "Public school journey"):
                builder.strip_public_school_home(changed)

        path = "assets/oge-wayfinding.js"
        current = (ROOT / path).read_text()
        self.assertEqual(current.count(builder.PUBLIC_PERCENT_ENTRY), 1)
        self.assertEqual(current.count(builder.PUBLIC_LESSON_ENTRY), 1)
        percent_only = current.replace(builder.PUBLIC_LESSON_ENTRY, "", 1)
        self.assertEqual(percent_only, builder.PERCENT_GRAPH_WAYFINDING)
        previous = percent_only.replace(builder.PUBLIC_PERCENT_ENTRY, "", 1)
        self.assertEqual(hashlib.sha256(previous.encode()).hexdigest(),
                         "d0c207761fba5c727777c593833d07c5fcca6cd15ffc1a4c574d8f7dde0bb448")
        for raw in (previous, percent_only, current):
            self.assertEqual(builder.sanitize(path, raw, edition), builder.BOOK_GRAPH_WAYFINDING)
        for changed in (current.replace("lesson-practice.js", "other.js", 1),
                        current + builder.PUBLIC_LESSON_ENTRY):
            with self.assertRaisesRegex(ValueError, "Public graph wayfinding"):
                builder.sanitize(path, changed, edition)
        for changed in (current.replace("prosto-procenty-6.html", "other.html", 1),
                        current.replace(builder.PUBLIC_PERCENT_ENTRY, builder.PUBLIC_PERCENT_ENTRY * 2, 1)):
            with self.assertRaisesRegex(ValueError, "Public graph wayfinding"):
                builder.sanitize(path, changed, edition)

    def test_seo_descriptions_restore_only_the_reviewed_book_sources(self):
        restore = builder.seo.restore_seo_description
        self.assertEqual(len(builder.seo.PAGES), 31)
        for file, receipt in builder.seo.PAGES.items():
            with self.subTest(file=file):
                current = (ROOT / file).read_bytes()
                raw = builder.seo.before_metadata(file, current)
                self.assertEqual(restore(file, current + b"!"), current + b"!")
                self.assertEqual(builder.sha(raw), receipt["after"])
                start = receipt["offset"]
                end = start + receipt["length"]
                tag = raw[start:end]
                prior = restore(file, raw)
                self.assertEqual(builder.sha(prior), receipt["before"])
                self.assertEqual(prior, raw[:start] + raw[end:])
                self.assertEqual(restore("other.html", raw), raw)
                for changed in (prior, raw + b"!", raw[:start] + tag + raw[start:],
                                raw[:start] + tag[1:] + raw[end:], raw.replace(b"</body>", b"!</body>", 1)):
                    self.assertNotEqual(changed, raw)
                    self.assertEqual(restore(file, changed), changed)

    def test_litres_inverse_precedes_number_input_and_public_navigation(self):
        pages = builder.litres.LITRES
        scripts = {'trainers/oge-1-5-trainers/practical-variant.js',
                   'trainers/oge-1-5-trainers/practical-variant-buildings.js',
                   'trainers/oge-1-5-trainers/practical-variant-everyday.js'}
        self.assertEqual(len(pages), 41)
        self.assertEqual({path for path in pages if not path.endswith('.html')}, scripts)
        task9 = "trainers/oge-task9-equations.html"
        self.assertEqual(pages[task9]["beforeSha256"], builder.NUMBER_INPUT[task9]["after"])
        for source, rule in pages.items():
            with self.subTest(source=source):
                live = (ROOT / source).read_bytes()
                raw = builder.restore_online_school(source, live.decode()).encode()
                if source in builder.ONLINE_SCHOOL["pages"]:
                    self.assertEqual(builder.sha(builder.seo.restore_seo_description(source, live)),
                                     builder.ONLINE_SCHOOL["pages"][source]["after"])
                    self.assertNotEqual(live, raw)
                    with self.assertRaisesRegex(ValueError, "Public .* changed"):
                        builder.restore_online_school(source, live.decode() + "!")
                self.assertEqual(builder.sha(raw), rule["afterSha256"])
                prior = builder.litres.restore_litres_edits(source, raw)
                self.assertEqual(builder.sha(prior), rule["beforeSha256"])
                self.assertNotEqual(raw, prior)
                if source in scripts:
                    self.assertNotIn(b"assets/assistant/navigator-", prior)
                    self.assertNotIn(b"assets/assistant/navigator-", raw)
                else:
                    self.assertIn(b"assets/assistant/navigator-", prior)
                for edition in (builder.Edition(), builder.Edition("v2", builder.PUBLISHED_V1)):
                    reviewed = builder.sanitize(source, prior.decode(), edition)
                    self.assertEqual(builder.sanitize(source, raw.decode(), edition), reviewed)
                    self.assertEqual(builder.sanitize(source, live.decode(), edition), reviewed)
                    self.assertNotIn("assets/assistant/navigator-", reviewed)
                    self.assertNotIn("data-trainer-download", reviewed)
                # One unreviewed byte cannot be hidden by the inverse.
                changed = raw + b"!"
                self.assertEqual(builder.litres.restore_litres_edits(source, changed), changed)

    def test_litres_keeps_candidate_bytes_and_records_served_hashes(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        current, manifest = builder.build(edition)
        pages = builder.litres.LITRES
        previous = {ROOT / path: builder.litres.restore_litres_edits(
                        path, builder.restore_online_school(path, (ROOT / path).read_text()).encode())
                    for path in pages}
        original = Path.read_bytes
        with patch.object(Path, "read_bytes", lambda p: previous[p] if p in previous else original(p)):
            prior, old_manifest = builder.build(edition)
        # Only the manifest itself tracks the different source page hashes.
        self.assertEqual(set(current), set(prior))
        for name in current:
            if name != edition.prefix + "manifest.json":
                self.assertEqual(builder.sha(current[name]), builder.sha(prior[name]), name)
        sources = {item["path"]: item for item in manifest["sourceFiles"]}
        old_sources = {item["path"]: item for item in old_manifest["sourceFiles"]}
        self.assertEqual(sources.keys(), old_sources.keys())
        for path in pages.keys() & sources.keys():
            school = builder.ONLINE_SCHOOL["pages"].get(path)
            raw = (ROOT / path).read_bytes()
            self.assertEqual(sources[path]["sha256"], builder.sha(raw))
            self.assertEqual(builder.sha(builder.seo.restore_seo_description(path, raw)),
                             school["after"] if school else pages[path]["afterSha256"])
            self.assertEqual(old_sources[path]["sha256"], pages[path]["beforeSha256"])
            self.assertEqual(sources[path]["dependencies"], old_sources[path]["dependencies"])

    def test_public_fraction_intro_and_multiplication_anchor_restore_exact_pages(self):
        for source, digest, fragments in (
            ("trainers/oge-basics/fraction-common-denominator.html",
             "11d94117dadd39aef82890d6bb7cfcec63a6a293d35cebb54758ddae08a62745",
             ('<noscript><style>', '<h1 id="pageTitle">Дроби:', '<summary>Проверить разность</summary>')),
            ("trainers/oge-basics/multiplication-division/index.html",
             "afc95cb9fdf18400ea790d6b6912ad39aff84d63cc5b1f92eeecbe7aa66f7fef",
             (' id="multiplication-table"',)),
        ):
            live = (ROOT / source).read_text(encoding="utf-8")
            previous = builder.restore_online_school(source, live)
            self.assertEqual(builder.sha(previous.encode()), digest)
            for fragment in fragments:
                self.assertEqual(live.count(fragment), 1)
                with self.subTest(fragment=fragment), self.assertRaisesRegex(ValueError, "Public .* changed"):
                    builder.restore_online_school(source, live.replace(fragment, "", 1))

    def test_live_number_inputs_preserve_both_origins_and_reject_other_changes(self):
        for path, expected in (
            ("trainers/oge-task9-equations.html", "b941c4587339740271867642f456874d6cf555ab11d78f8899bbf7205f6bd68b"),
            ("trainers/oge-basics/fraction-common-denominator.html", "deacb8da5ffdcd91b445a6d3d60af82da7de8d6f35345b554061205e0b58926a"),
            ("trainers/oge-task8-powers-roots.html", "b453f4135d42423949321b7fd97c6242e92a902338a96e88bddcbb90bed8a45b"),
            ("trainers/oge-basics/order-of-operations.html", "b9404d9dd8176bef43b7530111fc0ca624370b5b3bdbeb37e2aa7a86b16fe831"),
        ):
            raw = (ROOT / path).read_text()
            old = builder.restore_public_controls(path, raw)
            self.assertEqual(hashlib.sha256(old.encode()).hexdigest(), expected)
            self.assertNotEqual(raw, old)
            for edition in (builder.Edition(), builder.Edition("v2", builder.PUBLISHED_V1)):
                self.assertEqual(builder.sanitize(path, raw, edition), builder.sanitize(path, old, edition))
                fragment = builder.NUMBER_INPUT[path]["changes"][0]["current"]
                for changed in (raw + fragment, raw.replace(fragment, "", 1), old + " "):
                    with self.assertRaisesRegex(ValueError, "Public number input"):
                        builder.sanitize(path, changed, edition)

    def test_online_practice_stays_outside_fixed_edition(self):
        prior = {
            'trainers/oge-course/index.html':
                'c6a71e9f66296009aa1dc74da9f4cf3c55afbac132ef06f3d37fb41004814ee6',
            'trainers/oge-basics/basics-standalone.css':
                'bc8771ec7ab73b950a6f7d4593cb4063f532ea7702f6abd2d91db32da7f86b3e',
            'trainers/oge-basics/basics-standalone.js':
                'c3b34a584637fb1ce227927e7bb2cd23cdf229edf5aaf79bc1469d5771a576ca',
            'trainers/oge-basics/navigation-minimal.css':
                '353aebce0ea32f21ac8f9cf8ce214379e8254f86641df1904688a363a143d881',
            'trainers/oge-basics/navigation-minimal.js':
                'badc64c740fa892907e44ac23c32a1b1e667af65ee6d06c427da1a69eb36a5be',
        }
        for path, digest in prior.items():
            with self.subTest(path=path):
                raw = (ROOT / path).read_text()
                original = builder.strip_live_practice(path, raw)
                self.assertEqual(hashlib.sha256(original.encode()).hexdigest(), digest)
                self.assertEqual(builder.strip_live_practice(path, original), original)
                marker, start, length, _ = builder.PUBLIC_PRACTICE[path]
                self.assertNotIn(marker, original)
                pos = raw.index(start)
                for altered in (raw.replace(marker, "changed", 1),
                                raw + raw[pos:pos + length],
                                raw[:pos + 1] + "!" + raw[pos + 2:]):
                    with self.assertRaisesRegex(ValueError, "Public practice"):
                        builder.strip_live_practice(path, altered)

    def test_live_reader_and_decimal_assets_do_not_change_fixed_controls(self):
        edition = builder.Edition("v2", builder.PUBLISHED_V1)
        course, decimal = "trainers/oge-course/index.html", "trainers/oge-basics/decimal-add-subtract.html"
        for path, expected, markers in (
            (course, "0b7f35603c5c963598090a781ced4165d0b815ed6e9d44229728c0339900378d",
             ("oge-reader-page.js", "oge-reader-page.css", 'max="79"')),
            (decimal, "1fa6b89233b04c952201d24b1ec9ef68b4daeaefd35070337de7b0741bf8d683",
             ("decimal-practice.js", ".dc-table th{font-size:14px;")),
        ):
            raw = (ROOT / path).read_text()
            restored = builder.restore_public_controls(path, raw)
            self.assertEqual(hashlib.sha256(restored.encode()).hexdigest(), expected)
            self.assertEqual(builder.sanitize(path, raw, edition), builder.sanitize(path, restored, edition))
            for marker in markers:
                with self.subTest(marker=marker), self.assertRaisesRegex(ValueError, "Public (reader|decimal)"):
                    builder.sanitize(path, raw.replace(marker, "unreviewed", 1), edition)

        output, manifest = builder.build(edition)
        excluded = {"assets/oge-reader-page.js", "assets/oge-reader-page.css",
                    "trainers/oge-basics/decimal-practice.js"}
        for record in manifest["sourceFiles"]:
            self.assertNotIn(record["path"], excluded)
            self.assertFalse(set(record["dependencies"]) & excluded)
        for name in excluded:
            self.assertNotIn(edition.prefix + name, output)

    def test_workshop_boundaries_fail_closed(self):
        raw = (ROOT / "index.html").read_text(encoding="utf-8")
        for page in (raw, self._startup_home()):
            with self.subTest(revision=builder.sha(page.encode())):
                self._check_workshop_boundaries(page)

    def _check_workshop_boundaries(self, raw):
        assets_start, assets_end, hero_start, hero_end = builder.WORKSHOP_BOUNDARIES
        for marker in builder.WORKSHOP_BOUNDARIES:
            self.assertEqual(raw.count(marker), 1)
            for substitute in ["", marker + "\n" + marker, marker.replace(" -->", "-->")]:
                with self.subTest(marker=marker, substitute=substitute), self.assertRaisesRegex(
                        ValueError, "Public school workshop"):
                    builder.strip_public_school_home(raw.replace(marker, substitute, 1))
        for broken in (
            raw.replace(assets_end, hero_start).replace(hero_start + "\n<section", assets_end + "\n<section"),
            raw.replace(assets_start, assets_start + "\n<script src=\"/assets/unrelated.js\"></script>"),
            raw + '<script src="/assets/school-discovery.js"></script>',
            raw + '<a href="/school-discovery/">Урок</a>',
            raw.replace(hero_end, "<section></section>\n" + hero_end),
        ):
            with self.subTest(broken=broken[-100:]), self.assertRaisesRegex(
                    ValueError, "Public school workshop"):
                builder.strip_public_school_home(broken)

    def test_earlier_journey_and_opt_in_pilot_restore_the_same_home(self):
        raw = (ROOT / "index.html").read_text(encoding="utf-8")
        expected = builder.strip_public_school_home(raw)
        raw, removed = builder.strip_public_topic_picker(raw)
        self.assertTrue(removed)
        assets_start, assets_end, hero_start, hero_end = builder.WORKSHOP_BOUNDARIES
        before_assets, rest = raw.split(assets_start + "\n")
        _, rest = rest.split(assets_end + "\n")
        between, rest = rest.split(hero_start + "\n")
        _, after_hero = rest.split(hero_end + "\n")
        old_hero = builder.BOOK_HOME_HERO.replace(builder.BOOK_HOME_CTA, builder.PUBLIC_SCHOOL_HOME_CTA)
        pilot_hero = old_hero.replace("  </div>\n", builder.PILOT_WORKSHOP_LINK + "  </div>\n", 1)
        for hero in (old_hero, pilot_hero):
            with self.subTest(hero=hero):
                self.assertEqual(builder.strip_public_school_home(before_assets + between + hero + after_hero),
                                 expected)

    def test_no_implicit_write_base(self):
        with self.assertRaisesRegex(ValueError, "explicit full --base"):
            builder.ensure_writable(builder.Edition("v2", builder.PUBLISHED_V1), None)

    def test_check_rejects_a_rehashed_candidate_edit_without_writing(self):
        output, manifest = builder.build(builder.Edition("v2", builder.PUBLISHED_V1))
        with tempfile.TemporaryDirectory(prefix="mathexam-book-reproduce-") as directory:
            root = Path(directory)
            for record in manifest["sourceFiles"] + manifest["generatorInputs"]:
                destination = root / record["path"]
                destination.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(ROOT / record["path"], destination)
            for name, data in output.items():
                destination = root / name
                destination.parent.mkdir(parents=True, exist_ok=True)
                destination.write_bytes(data)
            command = [sys.executable, str(root / "scripts/build-oge-book-edition.py"),
                       "--version", "v2", "--base", builder.PUBLISHED_V1, "--check"]
            pristine = subprocess.run(command, cwd=root, capture_output=True, text=True)
            self.assertEqual(pristine.returncode, 0, pristine.stderr)
            name = "book/oge/2026-10-31/v2/edition-assets/edition.css"
            file = root / name
            file.write_bytes(file.read_bytes() + b"/* accidental post-build edit */")
            record = next(record for record in manifest["files"] if record["path"] == name)
            record.update(bytes=file.stat().st_size, sha256=hashlib.sha256(file.read_bytes()).hexdigest())
            manifest_file = root / "book/oge/2026-10-31/v2/manifest.json"
            manifest_file.write_bytes(builder.encoded(manifest))
            before = {name: (root / name).read_bytes() for name in output}
            forged = subprocess.run(command, cwd=root, capture_output=True, text=True)
            self.assertNotEqual(forged.returncode, 0)
            self.assertIn("Candidate differs from current sources", forged.stderr)
            self.assertEqual({name: (root / name).read_bytes() for name in output}, before)

    def test_stale_tracking_ref_cannot_authorize_published_bytes(self):
        with tempfile.TemporaryDirectory(prefix="mathexam-book-generator-") as directory:
            root = Path(directory)
            def git(*args):
                return subprocess.check_output(["git", *args], cwd=root, stderr=subprocess.STDOUT).decode().strip()
            git("init", "-q")
            git("config", "user.name", "Book generator regression")
            git("config", "user.email", "book-generator-tests@example.invalid")
            git("commit", "--allow-empty", "-qm", "Before fixed editions")
            stale = git("rev-parse", "HEAD")
            git("update-ref", "refs/remotes/origin/main", stale)
            old = root / "book/oge/2026-10-31/v1/manifest.json"
            alias = root / "b/oge26-1/01/index.html"
            for file in [old, alias]:
                file.parent.mkdir(parents=True, exist_ok=True)
                file.write_text("Published immutable fixture\n")
            git("add", "book", "b")
            git("commit", "-qm", "Published v1")
            published = git("rev-parse", "HEAD")
            before = {str(file): file.read_bytes() for file in [old, alias]}
            self.assertEqual(git("ls-tree", "-r", "--name-only", "origin/main", "--", "book", "b"), "")
            with patch.object(builder, "PUBLISHED_V1", published):
                with self.assertRaisesRegex(ValueError, "Edition exists on " + published):
                    builder.ensure_writable(builder.Edition("v1", published), published, root)
                with self.assertRaisesRegex(ValueError, "published-v1 anchor"):
                    builder.ensure_writable(builder.Edition("v2", stale), stale, root)
                builder.ensure_writable(builder.Edition("v2", published), published, root)
            self.assertEqual({str(file): file.read_bytes() for file in [old, alias]}, before)
            self.assertFalse((root / "book/oge/2026-10-31/v2").exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
