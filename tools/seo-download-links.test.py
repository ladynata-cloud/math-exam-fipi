"""Check the original download routes and updated geometry catalogue before JS.
Run from a checkout with Python 3.10+. An optional argument selects a second
build root that contains its own downloads/ tree (the site stays unchanged).
"""
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import sys
from urllib.parse import urljoin, urlsplit
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
BUILD = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT
SITE = 'https://mathexam.space'
ENTRIES = {e['slug']: e for e in json.loads((BUILD / 'downloads/trainers-manifest.json').read_bytes())['trainers']}
CASES = json.loads((ROOT / 'tools/fixtures/seo-download-links.json').read_bytes())


class Document(HTMLParser):
    def __init__(self, raw):
        super().__init__()
        self.links = []
        self.dependencies = []
        self.feed(raw.decode('utf-8'))
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'a' and a.get('href'):
            self.links.append(a['href'])
        if tag in ('script', 'img') and a.get('src') and not a['src'].startswith('data:'):
            self.dependencies.append(a['src'])
        if tag == 'link' and a.get('rel') == 'stylesheet':
            self.dependencies.append(a['href'])


def check_download(slug, destinations):
    entry = ENTRIES[slug]
    html = (BUILD / entry['downloadHtml'][1:]).read_bytes()
    doc = Document(html)
    assert not doc.dependencies, (slug, doc.dependencies)
    missing = Counter(SITE + route for route in destinations) - Counter(doc.links)
    assert not missing, (slug, missing)
    for route in destinations:
        path = urlsplit(route).path
        file = ROOT / path[1:]
        if path.endswith('/'):
            file /= 'index.html'
        assert file.is_file(), (slug, route)
    for ref in doc.links:
        if ref.startswith(('#', '?')):
            continue
        absolute = urljoin(SITE + entry['downloadHtml'], ref)
        assert not absolute.startswith(SITE + '/downloads/trainers/') or urlsplit(absolute).path.endswith('.zip'), (slug, ref)
    with ZipFile(BUILD / entry['package'][1:]) as archive:
        assert archive.testzip() is None, slug
        name = slug + '.html'
        assert archive.namelist().count(name) == 1
        if slug != 'geometry-course':
            assert archive.read(name) == html, slug
            return
        for entrypoint in ('index.html', name):
            links = Document(archive.read(entrypoint)).links
            local = [h for h in links if h and not h.startswith('#') and not urlsplit(h).scheme]
            assert set(local) == {route.removeprefix('/geometry-course/') for route in destinations}
            assert all(h in archive.namelist() for h in local), entrypoint
            assert not any(h.startswith(SITE + '/geometry-course/atlas/') for h in links)
            # Duplicate buttons also have to keep pointing to the very same lesson.
            mapped = [urljoin(SITE + entry['sourceHtml'], h) if h in local else h for h in links]
            assert mapped == doc.links, entrypoint


course = json.loads((ROOT / 'geometry-course/data/course.json').read_bytes())
atlas = ['atlas/' + unit['id'] + '.html' for unit in course['units']]
legacy = [item['href'] for item in json.loads((ROOT / 'geometry-course/data/legacy.json').read_bytes())]
assert len(set(atlas)) == 63 and len(set(legacy)) == 70
# The catalogue now links to both grade 7 entrypoints instead of itself.
other = ['grade7/index.html', 'legacy7.html', 'teacher-atlas.html', 'first-steps/index.html', 'textbook/index.html']
check_download('geometry-course', ['/geometry-course/' + h for h in atlas + legacy + other])
assert len(CASES) == 33 and sum(map(len, CASES.values())) == 49
assert sum(len({h.split('#')[0] for h in paths}) for paths in CASES.values()) == 43
for name, paths in CASES.items():
    check_download(name, paths)
print('DOWNLOAD_LINKS_OK: 138 + 43 source/target pairs, 34 HTML files and 34 ZIPs')
