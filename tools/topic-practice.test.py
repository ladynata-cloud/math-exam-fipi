"""Regression checks for existing search entries. Run from a checkout with Python 3."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree
import json
import re
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://mathexam.space'
MUL = '/trainers/oge-basics/multiplication-division/'
PILOTS = {
    '/topics/procenty/': [250 * 12 // 100, 45 * 100 // 15, 18 * 100 // 60, 640 * 100 // 80],
    '/topics/delenie-ugolkom/': [636 // 3, 624 // 3, 1005 // 5, 1232 // 4],
    '/exam-lab/methods/examples.html': ['odd2', 'four', 'five', 'six'],
}
ROUTES = {*PILOTS, '/topics/oge-geometriya/', '/geometry-course/textbook/',
          '/topics/obyknovennye-drobi/', '/topics/lineynye-uravneniya/',
          '/trainers/college-stereometry/lessons/',
          MUL+'multiplication-ladder.html', MUL+'course-column-three-by-two.html'}


def source(route):
    return (ROOT / route[1:] / 'index.html' if route.endswith('/')
            else ROOT / route[1:]).read_text(encoding='utf-8')


class Scan(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.nodes = []
        self.feed(text)
        self.close()

    def handle_starttag(self, tag, attrs):
        self.nodes.append((tag, dict(attrs)))

    def tags(self, name):
        return [a for tag, a in self.nodes if tag == name]


class Practice(unittest.TestCase):
    def test_discovery(self):
        urls = [e.text for e in ElementTree.parse(ROOT / 'sitemap.xml').iterfind('.//{*}loc')]
        index = Scan(source('/topics/'))
        cards = [a for a in index.tags('article') if 'data-topic-route' in a]
        self.assertEqual(len(cards), 10)
        targets = {urlsplit(a['href']).path for a in index.tags('a') if 'href' in a}
        for path in ROUTES:
            with self.subTest(path=path):
                self.assertIn(path, targets)
                self.assertEqual(urls.count(BASE+path), 1)
                page = Scan(source(path))
                self.assertEqual([a['href'] for a in page.tags('link') if a.get('rel') == 'canonical'],
                                 [BASE+path])
                self.assertFalse(any('noindex' in a.get('content', '').lower()
                                     for a in page.tags('meta') if a.get('name') == 'robots'))

    def test_work_and_feedback(self):
        for path, answers in PILOTS.items():
            raw = source(path)
            page = Scan(raw)
            ids = [a['id'] for tag, a in page.nodes if 'id' in a]
            self.assertEqual(len(ids), len(set(ids)))
            self.assertEqual(len(page.tags('h1')), 1)
            self.assertIn('tp-print', ids)
            [questions] = [json.loads(a['data-questions']) for a in page.tags('div')
                           if 'data-questions' in a]
            self.assertEqual([q['answer'] for q in questions], answers)
            for q in questions:
                self.assertTrue(q['hint'] and q['solution'] and q['hint'] != q['solution'])
                self.assertIn('<li>'+q['prompt']+'</li>', raw)
            self.assertEqual(sum('live-search-entry.js' in a.get('src','')
                                 for a in page.tags('script')), 1)

    def test_offline_preserves_workshop(self):
        sys.path.insert(0, str(ROOT / 'docs/exam-lab/school-checks'))
        from build_school import WEB_ASSETS, offline_examples
        raw = source('/exam-lab/methods/examples.html')
        offline = offline_examples(raw)
        self.assertNotIn('tp-interactive', offline)
        self.assertNotIn('topic-practice.css', offline)
        self.assertIn('<h1>Когда числа стоят подряд</h1>', offline)
        scripts = lambda text: re.findall(r'<script>(.*?)</script>', text, re.S)
        self.assertTrue(scripts(offline))
        self.assertEqual(scripts(offline), scripts(raw))
        for modified in [raw.replace(WEB_ASSETS,''), raw+WEB_ASSETS,
                         raw.replace('<!-- web-practice:start -->','<!-- web-practice:start --><script>x()</script>')]:
            with self.assertRaises(ValueError):
                offline_examples(modified)


if __name__ == '__main__':
    unittest.main()
