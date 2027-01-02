"""Independent HTML, schema, link and preservation checks for a metadata-only PR.

python3 tools/verify-seo-metadata.py --base origin/main --skip-branch origin/rebuild/v2 \
    --xsd /path/to/sitemap.xsd
Requires lxml. Use https://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd.
"""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import unquote, urlsplit

from lxml import etree, html

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://mathexam.space'
CATALOG = re.compile(rb'<!-- mx-catalog-static-index:start -->.*?<!-- mx-catalog-static-index:end -->\n', re.S)
HEAD_END = re.compile(rb'</head\s*>|<body\b|<main\b|<noscript\b', re.I)
# Retain every executable script (including those with literal markup in JS).
SCRIPT = re.compile(rb'<script\b[^>]*>.*?</script\s*>', re.I | re.S)
TAG = re.compile(rb'<title\b[^>]*>.*?</title\s*>|<(?:meta|link)\b[^>]*>', re.I | re.S)
SEO = re.compile(rb"""\s(?:name|property|rel)\s*=\s*["'](?:description|(?:og|twitter):[\w:-]+|canonical)["']""", re.I)


def preserved(raw):
    split = HEAD_END.search(raw)
    assert split
    head, rest = raw[:split.start()], raw[split.start():]
    # Keep all non-SEO tags, styles and script contents, regardless of position.
    def remove(match):
        tag = match[0]
        if tag.lower().startswith(b'<script'):
            return b'' if re.search(rb"""\btype=["']application/ld\+json["']""", tag.split(b'>', 1)[0], re.I) else tag
        return b'' if tag.lower().startswith(b'<title') or SEO.search(tag) else tag
    keep = re.sub(SCRIPT.pattern + b'|' + TAG.pattern, remove, head, flags=re.I | re.S)
    return re.sub(rb'>\s+<', b'><', keep.rstrip()), rest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base')
    parser.add_argument('--skip-branch')
    parser.add_argument('--xsd', type=Path)
    args = parser.parse_args()
    cmd = ['node', 'tools/sync-seo-metadata.mjs', '--check']
    if args.skip_branch:
        cmd.append('--skip-branch=' + args.skip_branch)
    run = subprocess.run(cmd, cwd=ROOT, check=True, stdout=subprocess.PIPE)
    report = json.loads(run.stdout)
    sitemap = etree.parse(ROOT / 'sitemap.xml')
    if args.xsd:
        etree.XMLSchema(etree.parse(args.xsd)).assertValid(sitemap)
    ns = '{http://www.sitemaps.org/schemas/sitemap/0.9}'
    assert sitemap.getroot().tag == ns + 'urlset'
    locations = [node.text for node in sitemap.findall(ns + 'url/' + ns + 'loc')]
    assert len(set(locations)) == len(locations) == report['pages']
    paths = {urlsplit(url).path for url in locations}
    assert '/trainers/oge-task13-inequalities.html' not in paths
    assert {'/', '/oge/', '/ege-baza/', '/ege-profil/', '/trainers/', '/catalog/', '/zadaniya/'} <= paths
    starts = json.loads((ROOT / 'tools/exam_start_topics.json').read_text())
    titles, descriptions, images, schemas, counts = set(), set(), set(), [], Counter()
    # Verify the separate navigator rollout before comparing every original script.
    import hashlib
    navigator = json.loads((ROOT/'assets/assistant/page-rollout.json').read_text())['snippet'].encode()
    additions = json.loads((ROOT/'tools/public-navigator-seo-pages.json').read_text())
    for url in locations:
        path = urlsplit(url).path
        assert url == ORIGIN + path and not path.endswith('/index.html'), url
        assert not path.startswith(('/docs/', '/private/', '/tests/', '/downloads/', '/board-server/', '/assistant-service/')), path
        file = unquote(path[1:]) + ('index.html' if path.endswith('/') else '')
        raw = (ROOT / file).read_bytes()
        page = html.document_fromstring(raw.decode('utf-8'))
        assert page.xpath('//head/link[@rel="canonical"]/@href') == [url], path
        assert not page.xpath('//head/meta[@http-equiv="refresh"]'), path
        title, = page.xpath('//head/title/text()')
        desc, = page.xpath('//head/meta[@name="description"]/@content')
        for key, seen in [(title, titles), (desc, descriptions)]:
            key = ' '.join(key.casefold().split())
            assert key and key not in seen, (path, key)
            seen.add(key)
        if path in starts:
            section, num = path.split('/')[1:3]
            counts[section] += 1
            assert title.startswith('Задание ' + num.split('-')[0] + ' ') and '2027 по математике: ' in title, path
            assert title.endswith(' — разбор и тренажёр | MathExam') and 135 <= len(desc) <= 160, path
            assert starts[path] in desc and 'Бесплатный интерактивный тренажёр без регистрации' in desc, path
        data = page.xpath('//head/script[@type="application/ld+json"]/text()')
        schemas.extend(data)
        frozen = file in report['skipped'] or path == '/'
        if not frozen:
            for field, expected in [('title', title), ('description', desc), ('url', url),
                                    ('site_name', 'MathExam'), ('locale', 'ru_RU')]:
                assert page.xpath(f'//head/meta[@property="og:{field}"]/@content') == [expected], (path, field)
            assert page.xpath('//head/meta[@property="og:type"]/@content'), path
            image, = page.xpath('//head/meta[@property="og:image"]/@content')
            assert image.startswith(ORIGIN + '/') and (ROOT / unquote(urlsplit(image).path[1:])).is_file(), (path, image)
            images.add(image)
            nodes = []
            for payload in data:
                obj = json.loads(payload)
                nodes.extend(obj if isinstance(obj, list) else obj.get('@graph', [obj]))
            crumbs, = [n['itemListElement'] for n in nodes if n.get('@type') == 'BreadcrumbList']
            assert crumbs[-1]['item'] == url, path
            assert [item['position'] for item in crumbs] == list(range(1, len(crumbs) + 1)), path
            if not path.startswith(('/articles/', '/pedagogam/', '/privacy/', '/partners/', '/novinki/', '/kollegam/')):
                assert any(n.get('@type') == 'LearningResource' and n.get('inLanguage') == 'ru'
                           and n.get('isAccessibleForFree') is True and n.get('learningResourceType') == 'practice'
                           for n in nodes), path
        if path == '/catalog/':
            links = page.xpath('//details[@class="mx-catalog-static-index"]//a/@href')
            assert len(links) == len(set(links)) == report['links']
            assert set(starts) <= set(links) <= paths
            for card in json.loads((ROOT / 'catalog/catalog.json').read_text()):
                target = re.sub(r'/index\.html$', '/', urlsplit(card['url']).path)
                if target in paths:
                    assert target in links, target
        if args.base:
            before = subprocess.check_output(['git', 'show', args.base + ':' + file], cwd=ROOT)
            headings = lambda doc: re.findall(rb'<h1\b[^>]*>.*?</h1\s*>', doc, re.I | re.S)
            assert headings(before) == headings(raw), file + ' H1'
            if frozen:
                assert before == raw, file
            else:
                if file in additions:
                    assert raw.count(navigator + b'</body>') == 1, file
                    raw = raw.replace(navigator + b'</body>', b'</body>')
                    assert hashlib.sha256(raw).hexdigest() == additions[file], file
                if path == '/catalog/':
                    raw, matched = CATALOG.subn(b'', raw)
                    assert matched == 1
                assert preserved(before) == preserved(raw), file
                def executable(document):
                    return [s for s in SCRIPT.findall(document) if b'application/ld+json' not in s.split(b'>', 1)[0]]
                assert executable(before) == executable(raw), file
    assert counts == {'oge': 25, 'ege-baza': 21, 'ege-profil': 19}
    subprocess.run(['node', '-e', "JSON.parse(require('node:fs').readFileSync(0,'utf8')).forEach(s=>JSON.parse(s))"],
                   input=json.dumps(schemas).encode(), check=True)
    print(f'{len(paths)} pages, {len(links)} catalog links, {len(images)} images, {len(schemas)} JSON-LD blocks')


if __name__ == '__main__':
    main()
