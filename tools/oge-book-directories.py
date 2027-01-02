"""Validate the six directory lookups, without writing to either published book.

No options: check source and the 36 links before Jekyll runs.
--site DIR: compare actually rendered catalogues AND all protected files.
--live: check the six public routes and their 34 published referrers.
"""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
import json
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
PREFIX = '/book/oge/2026-10-31/'
EDITIONS = ('v1', 'v2')
ORIGIN = 'https://mathexam.space'
SOURCES = ROOT / 'books/oge-directories'
PAGES = {
    'oge': ('oge/', '/oge/', [7, 5, 67, 68, 69, 70, 53, 54, 55, 56, 57, 2, 58, 59, 60, 71, 61, 62, 63, 64, 65, 66]),
    'catalogue': ('trainers/', '/trainers/', [52, 54, 7, 14, 17, 16, 15, 49, 40, 39, 41, 18,
                                             42, 46, 44, 47, 43, 48, 45, 51, 50, 34, 36, 33, 37, 35, 20, 21,
                                             19, 38, 25, 26, 29, 28, 30, 31, 32, 24, 22, 23, 27]),
    'practice': ('trainers/oge-1-5-trainers/', '/trainers/oge-1-5-trainers/practice-1-5-map.html',
                 [5, 7, 4, 6, 9, 10, 12, 13, 11, 8, 3]),
}


def check(ok, message):
    if not ok:
        raise ValueError(message)


class Links(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.hrefs = []
        self.feed(text)
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            self.hrefs.append(dict(attrs).get('href'))


def get(route):
    url = ORIGIN + route
    with urlopen(Request(url, headers={'Cache-Control': 'no-cache'}), timeout=25) as response:
        check(response.status == 200 and response.url == url, url)
        return response.read()


def inventory(root):
    return {p.relative_to(root).as_posix() for part in ('book', 'b')
            for p in (root / part).rglob('*') if p.is_file()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    opt = parser.add_mutually_exclusive_group()
    opt.add_argument('--site', type=Path)
    opt.add_argument('--live', action='store_true')
    args = parser.parse_args()
    if args.site:
        protected = inventory(ROOT)
        additions = {PREFIX[1:] + v + '/' + suffix + 'index.html'
                     for v in EDITIONS for suffix, _, _ in PAGES.values()}
        check(inventory(args.site) == protected | additions, 'Unexpected build inventory')
        for name in protected:
            check((ROOT / name).read_bytes() == (args.site / name).read_bytes(), name)
        print(f'Unchanged protected files: {len(protected)}')
    for edition in EDITIONS:
        verify_edition(edition, args)
    print('OGE_BOOK_DIRECTORIES_OK')


def verify_edition(edition, args):
    base = PREFIX + edition + '/'
    archive = ROOT / base[1:]
    urls = {int(r['id']): r['frozenUrl'].removeprefix(ORIGIN)
            for r in json.loads((archive / 'url-map.json').read_text(encoding='utf-8'))}
    check(len(urls) == 71 and len(set(urls.values())) == 71, 'Unexpected edition map')
    dirs = {base + d for d, _, _ in PAGES.values()}
    hits = Counter()
    for p in archive.rglob('*.html'):
        for href in Links(p.read_text(encoding='utf-8')).hrefs:
            if href and href.startswith(ORIGIN) and href[len(ORIGIN):] in dirs:
                route = '/' + p.relative_to(ROOT).as_posix().removesuffix('index.html')
                hits[route, href[len(ORIGIN):]] += 1
    check(Counter(dst for _, dst in hits) == Counter({base+'oge/': 16, base+'trainers/': 1,
                                                     base+'trainers/oge-1-5-trainers/': 1}), hits)
    sources = {src for src, _ in hits}
    check(len(sources) == 17 and sum(hits.values()) == 19, hits)
    if args.live:
        with ThreadPoolExecutor(5) as pool:
            for src, data in zip(sorted(sources), pool.map(get, sorted(sources))):
                file = ROOT / src[1:] / 'index.html' if src.endswith('/') else ROOT / src[1:]
                check(file.read_bytes() == data, src)
    layout = (ROOT / '_layouts/oge-edition-directory.html').read_text(encoding='utf-8')
    seen = set()
    sitemap = (ROOT / 'sitemap.xml').read_text(encoding='utf-8')
    for name, (suffix, canonical, ids) in PAGES.items():
        route = base + suffix
        check(not (ROOT / route[1:] / 'index.html').exists(), 'Archive collision ' + route)
        check(ORIGIN + route not in sitemap, route)
        _, metadata, content = (SOURCES / edition / (name+'.html')).read_text(encoding='utf-8').split('---\n', 2)
        config = dict(line.split(': ', 1) for line in metadata.splitlines())
        check(config['layout'] == 'oge-edition-directory' and config['permalink'] == route, name)
        check(config['canonical'] == canonical, name)
        check(config['edition'] == edition, 'Mismatched edition ' + route)
        include = 'oge-directories/' + name + '.html'
        check(content.strip() == '{% include ' + include + ' %}', name)
        body = (ROOT / '_includes' / include).read_text(encoding='utf-8')
        page = layout.replace('{{ content }}', content.replace(content.strip(), body))
        page = page.replace('{{ page.edition }}', edition)
        for key in ('title', 'intro', 'canonical'):
            page = page.replace('{{ page.' + key + ' }}', config[key])
        if args.site or args.live:
            actual = get(route) if args.live else (args.site / route[1:] / 'index.html').read_bytes()
            check(actual.decode().strip() == page.strip(), 'Unmatched render ' + route)
        check('<meta name="robots" content="noindex,follow">' in page, name)
        check('<link rel="canonical" href="' + ORIGIN + canonical + '">' in page, name)
        check(not any(t in page.lower() for t in ('<script', '<iframe', '<form', 'refresh', '{{', '{%')), name)
        anchors = Links(page).hrefs
        # The site-wide return header precedes the frozen edition links.
        # Pin both controls separately and retain exact order for every edition URL.
        check(anchors[:2] == [ORIGIN+'/', '/books/'], 'Site navigation '+route)
        check((ROOT/'index.html').is_file() and (ROOT/'books/index.html').is_file(), 'Return target')
        check(anchors[2:] == [urls[key] for key in (1, 52, 7, 14, *ids)], route)
        seen.update(anchors[2:])
    check(seen == set(urls.values()), 'Missing entry')
    for href in seen:
        file = ROOT / href[1:] / 'index.html' if href.endswith('/') else ROOT / href[1:]
        check(href.startswith(base) and file.is_file(), href)
    print(edition, 'live' if args.live else 'rendered' if args.site else 'source',
          len(hits), 'pairs,', sum(hits.values()), 'anchors,', len(seen), 'distinct edition targets')



if __name__ == '__main__':
    main()
