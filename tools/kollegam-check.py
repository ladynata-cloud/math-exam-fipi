#!/usr/bin/env python3
"""Check published teacher cases, pupil handouts and downloads against their JSON.

Run python3 tools/kollegam-check.py with PyMuPDF and python-docx installed.
Independent of both generators. No browser, network or file writes.
"""
from collections import Counter
from dataclasses import dataclass, field
from functools import lru_cache
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from docx import Document
import fitz


ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://mathexam.space'
HOME = '/kollegam/'
LIBRARY = HOME + 'oshibki/'
GRADES = range(5, 12)
MAKARYCHEV = '/school/makarychev7/'
# These fragments select exercises dynamically. kollegam-browser opens each one.
PRACTICE_ROUTES = {
    '6-45': '/trainers/symmetry-6.html#task-2',
    '8-21': '/school/merzlyak/#g8/p20',
}
NOTES = ('wrong', 'why', 'ask', 'practice', 'check')
DOWNLOADS = ('klass.pdf', 'povtor.pdf', 'uchitel.pdf', 'listy.docx')


def require(ok, message):
    if not ok:
        raise AssertionError(message)


def clean(text):
    return ' '.join(text.split())  # NBSP in Word and line wraps in PDF


def check_text(name, text, expected, forbidden=()):
    text = clean(text)
    for value in expected:
        require(clean(value) in text, f'{name}: missing {value!r}')
    for value in forbidden:
        require(clean(value) not in text, f'{name}: unexpected {value!r}')


@dataclass
class Block:
    attrs: dict
    text: list = field(default_factory=list)
    links: list = field(default_factory=list)


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids, self.hrefs, self.assets, self.canonicals = [], [], [], []
        self.noindex = False
        self.text, self.slides, self.cases = [], [], {}
        self.current = None
        self.feed(path.read_text(encoding='utf-8'))
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a:
            self.ids.append(a['id'])
        classes = a.get('class', '').split()
        if tag == 'article' and 'case' in classes:
            key = a['data-key']
            require(key not in self.cases, f'Duplicate case {key}')
            self.current = self.cases[key] = Block(a)
        if tag == 'section' and 'slide' in classes:
            self.current = Block(a)
            self.slides.append(self.current)
        if tag == 'a' and 'href' in a:
            self.hrefs.append(a['href'])
            if self.current:
                self.current.links.append(a['href'])
        if 'src' in a:
            self.assets.append(a['src'])
        if tag == 'link':
            if 'canonical' in a.get('rel', '').split():
                self.canonicals.append(a['href'])
            elif a.get('rel') == 'stylesheet':
                self.assets.append(a['href'])
        if tag == 'meta' and a.get('property') == 'og:image':
            self.assets.append(a['content'])
        if tag == 'meta' and a.get('name') == 'robots':
            self.noindex |= 'noindex' in a['content'].lower()

    def handle_endtag(self, tag):
        if tag in ('article', 'section'):
            self.current = None

    def handle_data(self, data):
        self.text.append(data)
        if self.current:
            self.current.text.append(data)


def local(route):
    return ROOT / unquote(route).lstrip('/') / ('index.html' if route.endswith('/') else '')


@lru_cache(None)
def page(route):
    return Page(local(route))


@lru_cache(None)
def makarychev_tasks():
    # Cross-check chapter-derived links against data.js as consumed by the browser.
    source = local(MAKARYCHEV + 'data.js').read_text(encoding='utf-8')
    course = json.loads(source.split('window.MakarychevCourse=', 1)[1].strip().removesuffix(';'))
    return {f"{MAKARYCHEV}#lesson/{lesson['id']}/{index}": task
            for lesson in course['lessons'] for index, task in enumerate(lesson['tasks'])}


def check_target(route, href):
    url = urlsplit(urljoin(ORIGIN + route, href))
    if url.netloc != 'mathexam.space':
        return  # External contacts are outside this offline test.
    require(local(url.path).is_file(), f'{route}: missing destination {href}')
    anchor = unquote(url.fragment)
    if not anchor:
        return
    if url.path == LIBRARY and (anchor.startswith('topic=') and 'case-' + anchor[6:] in page(LIBRARY).ids):
        return
    if url.path == LIBRARY and (anchor == 'chosen' or re.fullmatch(r'grade=([5-9]|10|11)', anchor)):
        return  # JS filter and selection, not element IDs.
    if route == LIBRARY and href in PRACTICE_ROUTES.values():
        return
    if url.path == MAKARYCHEV and anchor.startswith('lesson/'):
        require(href in makarychev_tasks(), f'{route}: missing exercise {href}')
        return
    target = page(url.path)
    if anchor.startswith('unit/') and '#' + anchor in target.hrefs:
        return  # Vilenkin's dynamic routes are listed in the textbook contents.
    require(anchor in target.ids, f'{route}: missing fragment {href}')


def check_page(route, pupil=False):
    p = page(route)
    require(p.canonicals == [ORIGIN + route], f'{route}: wrong canonical')
    require(p.noindex == pupil, f'{route}: wrong indexing setting')
    require(len(p.ids) == len(set(p.ids)), f'{route}: duplicate ID')
    for href in p.hrefs + p.assets:
        check_target(route, href)
    return p


def check_case(p, task, key, case_id, cross_link):
    block = p.cases[key]
    require(block.attrs['id'] == case_id and block.attrs['data-grade'] == key.split('-')[0],
            f'{case_id}: wrong ID or grade')
    check_text(case_id, ' '.join(block.text), [v for k, v in task.items() if k != 'url'])
    require(task['url'] in block.links and cross_link in block.links, f'{case_id}: wrong exercise or cross-link')


def read_pdf(path, count):
    with fitz.open(path) as pdf:
        require(len(pdf) == count, f'{path.name}: expected {count} pages')
        pages, links = [], []
        for sheet in pdf:
            require(abs(sheet.rect.width - 595) < 1 and abs(sheet.rect.height - 842) < 1,
                    f'{path}: expected A4')
            pages.append(sheet.get_text())
            links.extend(link.get('uri') for link in sheet.get_links())
        return pages, links


def check_lesson(n, library):
    d = json.loads((ROOT / 'tools' / 'kollegam' / f'{n}.json').read_text(encoding='utf-8'))
    tasks = d['tasks']
    route = f'{HOME}urok/{n}/'
    folder = local(route).parent
    require(d['grade'] == n and len(tasks) == 3, f'{n}: invalid source')
    teacher = check_page(route)
    require(len(teacher.cases) == 3, f'{route}: case count')
    fields = ('title', 'hook', 'opening', 'ready', 'bonus', 'bonusKey')
    check_text(route, ' '.join(teacher.text), [d[k] for k in fields])
    for i, t in enumerate(tasks, 1):
        key = f'{n}-{i}'
        check_case(teacher, t, key, f'zadacha-{i}', LIBRARY + '#case-' + key)
        check_case(library, t, key, 'case-' + key, route + f'#zadacha-{i}')
    for filename in DOWNLOADS:
        require(route + filename in teacher.hrefs, f'{route}: missing link to {filename}')

    answers = [t[k] for t in tasks for k in ('solution', 'key')]
    guidance = [t[k] for t in tasks for k in NOTES + ('label',)]
    pages, links = read_pdf(folder / 'uchitel.pdf', 2)
    teacher_notes = [d[k] for k in ('title', 'bonus', 'bonusKey', 'opening', 'ready')]
    check_text(route + 'uchitel.pdf p1', pages[0], answers + teacher_notes)
    check_text(route + 'uchitel.pdf p2', pages[1], guidance + [t['skill'] for t in tasks])
    expected_links = [ORIGIN + route] * 2 + [ORIGIN + t['url'] for t in tasks]
    require(Counter(links) == Counter(expected_links), f'{route}: teacher PDF links')

    # The explicit page break separates the two editable, answer-free handouts.
    sheets = [[]]
    for p in Document(folder / 'listy.docx').paragraphs:
        if p.paragraph_format.page_break_before:
            sheets.append([])
        sheets[-1].append(p.text)
    require(len(sheets) == 2, f'{route}: expected two Word worksheets')

    first = [t['problem'] for t in tasks] + [d['bonus']]
    repeat = [t['later'] for t in tasks]
    for name, items, other, sheet in [('klass', first, repeat, sheets[0]), ('povtor', repeat, first, sheets[1])]:
        base = route + name
        pupil = check_page(base + '.html', pupil=True)
        require(base + '.html' in teacher.hrefs and ORIGIN + base + '.html' in teacher.text,
                f'{base}: missing pupil link')
        require(set(pupil.hrefs) == {'/', '#content', base + '.pdf'}, f'{base}: unexpected classroom links')
        require(len(pupil.slides) == len(items), f'{base}: slide count')
        for slide, problem in zip(pupil.slides, items):
            check_text(base, ' '.join(slide.text), [problem])
        pages, links = read_pdf(folder / (name + '.pdf'), 1)
        require(not links, f'{base}: links in pupil PDF')
        forbidden = answers + guidance + [d['bonusKey'], d['opening'], d['hook'], d['ready']] + other
        for kind, text in [('HTML', ' '.join(pupil.text)), ('PDF', pages[0]), ('Word', ' '.join(sheet))]:
            label = base + ' ' + kind
            check_text(label, text, items + [f'{n} класс'], forbidden)
            # Classwork and follow-up are compared by task number.
            positions = [clean(text).index(clean(item)) for item in items]
            require(positions == sorted(positions), f'{label}: task order')


def destination(link):
    # MuPDF exposes some internal Fit links as one-based named destinations.
    page_number = link.get('page')
    return int(page_number) if isinstance(page_number, str) else page_number + 1


def check_book(n, tasks, library, qr):
    route = LIBRARY + f'oshibki-{n}.pdf'
    require(route in library.hrefs, f'{route}: missing download')
    with fitz.open(local(route)) as book:
        require(len(book) == len(tasks) + 1, f'{route}: wrong number of pages')
        index = book[0]
        bookmarks = book.get_toc()
        require(bookmarks[0] == [1, 'Оглавление', 1], f'{route}: missing contents')
        require([i for level, _, i in bookmarks if level == 2] == list(range(2, len(book) + 1)),
                f'{route}: missing case bookmark')
        titles = {i: title for level, title, i in bookmarks if level == 2}
        seen = set()
        topics = {}
        for number in range(2, len(book) + 1):
            sheet = book[number - 1]
            require(abs(sheet.rect.width - 595) < 1 and abs(sheet.rect.height - 842) < 1, f'{route}: A4')
            text = sheet.get_text()
            m = re.search(r'Разбор № (\d+)', text)
            require(m is not None, f'{route} p{number}: no number')
            i = int(m.group(1))
            require(1 <= i <= len(tasks) and i not in seen, f'{route}: unexpected ID {i}')
            seen.add(i)
            t = tasks[i - 1]
            key = f'{n}-{i}'
            require(titles[number] == t['skill'], f'{key}: title bookmark')
            check_text(key, text, [t[k] for k in ('skill', 'problem', 'wrong', 'why', 'ask', 'solution',
                                                   'practice', 'check', 'later', 'key')])
            topics.setdefault(library.cases[key].attrs['data-subject'] + '/' + library.cases[key].text[3], number)
            urls = sheet.get_links()
            pupil = ORIGIN + HOME + 'list.html#set=' + key
            require(Counter(l['uri'] for l in urls if 'uri' in l) ==
                    Counter([pupil, pupil, ORIGIN + LIBRARY + '#case-' + key]), f'{key}: wrong links')
            require([destination(l) for l in urls if 'page' in l] == [1], f'{key}: contents backlink')
            if qr:
                from PIL import Image
                import zxingcpp
                pix = sheet.get_pixmap(matrix=fitz.Matrix(2.5, 2.5), clip=fitz.Rect(480, 718, 565, 790))
                code = zxingcpp.read_barcode(Image.frombytes('RGB', (pix.width, pix.height), pix.samples))
                require(code and code.text == pupil, f'{key}: QR code')
        require(sorted(destination(l) for l in index.get_links() if 'page' in l) == sorted(topics.values()),
                f'{route}: topic destinations')


def check_bank(library, qr):
    custom = check_page(HOME + 'list.html', pupil=True)
    require(set(custom.hrefs) == {'/', '#content'}, 'Unexpected pupil destination')
    base = ROOT / 'tools' / 'kollegam'
    subjects, all_prompts, expected = set(), [], {}
    for n in GRADES:
        packet = json.loads((base / f'{n}.json').read_text(encoding='utf-8'))['tasks']
        extra = json.loads((base / 'oshibki' / f'{n}.json').read_text(encoding='utf-8'))
        require(len(extra) >= 97, f'{n}: missing new cases')
        require(len({t['topic'] for t in extra}) >= 15, f'{n}: topic coverage')
        areas = {t['section'] for t in extra}
        require({'equations', 'probability', 'stats'} <= areas, f'{n}: coverage')
        require(('geometry' if n < 11 else 'stereo') in areas, f'{n}: geometry coverage')
        subjects.update(areas)
        if n == 7:
            linked = {t['id'] for t in extra if 'makarychev7' in t}
            require({11, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 26, 27, 28, 30, 33} <= linked,
                    'Missing Makarychev follow-up')
        for pos, t in enumerate(packet + extra, 1):
            key = f'{n}-{pos}'
            expected[key] = t
            if pos <= 3:
                continue  # check_lesson independently verifies all 21 original cross-links and texts.
            card = library.cases[key]
            require(t['id'] == pos and card.attrs['id'] == 'case-' + key, f'{key}: ID')
            require(card.attrs['data-subject'] == t['section'] and card.attrs['data-grade'] == str(n),
                    f'{key}: wrong filters')
            require('#case-' + key in card.links and '?' in t['ask'], f'{key}: permalink or question')
            check_text(key, ' '.join(card.text),
                       [v for k, v in t.items() if k not in ('section', 'id', 'makarychev7', 'url')])
            if key in PRACTICE_ROUTES:
                require(t.get('url') == PRACTICE_ROUTES[key] and card.links.count(t['url']) == 1,
                        f'{key}: wrong exercise link')
            if 'makarychev7' in t:
                links = [url for url in card.links if url.startswith(MAKARYCHEV)]
                require(len(links) == 1, f'{key}: expected one exercise')
                exercise = makarychev_tasks()[links[0]]
                require(exercise['id'] == t['makarychev7'], f'{key}: wrong exercise')
                check_text(key, ' '.join(card.text), [exercise['title']])
        check_book(n, packet + extra, library, qr)
    bundle = LIBRARY + 'oshibki-5-11.zip'
    require(bundle in library.hrefs, 'Missing teacher PDF bundle')
    with ZipFile(local(bundle)) as archive:
        books = [f'oshibki-{n}.pdf' for n in GRADES]
        require(archive.namelist() == books, 'Wrong PDF bundle')
        for book in books:
            require(archive.read(book) == local(LIBRARY + book).read_bytes(), f'Stale {book} in bundle')
    require(len(subjects) == 13, 'Missing subject')
    require(list(library.cases) == list(expected), 'Missing or reordered cases')
    require(len(custom.slides) == len(expected), 'Wrong number of exercise sets')
    all_text = ' '.join(custom.text)
    for (key, task), slide in zip(expected.items(), custom.slides):
        require(slide.attrs['data-key'] == key, f'{key}: unexpected selection order')
        prompts = [task[k] for k in ('problem', 'practice', 'later')]
        require(clean(' '.join(slide.text)) == clean(' '.join(['№ ' + key] + prompts)),
                f'{key}: missing, extra or reordered pupil content')
        all_prompts.extend(prompts)
        if 'url' in task:
            check_text('practice', all_text, [], [task[k] for k in ('wrong', 'check', 'key', 'solution', 'why', 'ask')])
    repeated = [s for s, count in Counter(clean(t) for t in all_prompts).items() if count > 1]
    require(not repeated, f'Repeated assignments: {repeated[:8]}')
    return len(expected)


def main():
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--qr', action='store_true', help='Decode every printed QR with Pillow and zxing-cpp.')
    home, library = check_page(HOME), check_page(LIBRARY)
    total = check_bank(library, parser.parse_args().qr)
    for route in [HOME, '/pedagogam/']:
        check_text(route, ' '.join(page(route).text), [f'{total} разбор'])
    for link in (LIBRARY, HOME + 'uroki.zip', '/topics/procenty/', '/ege-profil/trigonometry/',
                 '/oge/geometry/task-15-external-angle.html', '/pedagogam/'):
        require(link in home.hrefs, f'Missing link on teacher landing page: {link}')
    for link in (LIBRARY, HOME + '#uroki'):
        require(link in page('/pedagogam/').hrefs, f'Missing workshop link: {link}')
        check_target('/pedagogam/', link)
    public = [HOME, LIBRARY]
    files = {}
    for n in GRADES:
        route = f'{HOME}urok/{n}/'
        require(route in home.hrefs and route in library.hrefs, f'Missing entry for grade {n}')
        public.append(route)
        check_lesson(n, library)
        for name in DOWNLOADS:
            files[f'{n}-klass/{name}'] = local(route + name)
    with ZipFile(ROOT / 'kollegam' / 'uroki.zip') as archive:
        require(sorted(archive.namelist()) == sorted(files), 'Unexpected ZIP contents')
        for name, path in files.items():
            require(archive.read(name) == path.read_bytes(), f'Outdated ZIP entry {name}')
    urls = [e.text for e in ET.parse(ROOT / 'sitemap.xml').findall('.//{*}loc')]
    require(sorted(url for url in urls if url.startswith(ORIGIN + HOME)) == sorted(ORIGIN + r for r in public),
            'Wrong /kollegam/ sitemap entries')
    print(f'KOLLEGAM_CHECK_OK: 7 lessons, {total} cases, {3*total} tasks, 14 pupil views + bank, 28 PDFs, 7 DOCX, both ZIPs and sitemap')


if __name__ == '__main__':
    main()
