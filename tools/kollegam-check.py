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


def check_target(route, href):
    url = urlsplit(urljoin(ORIGIN + route, href))
    if url.netloc != 'mathexam.space':
        return  # External contacts are outside this offline test.
    require(local(url.path).is_file(), f'{route}: missing destination {href}')
    anchor = unquote(url.fragment)
    if not anchor:
        return
    if url.path == LIBRARY and (anchor == 'chosen' or re.fullmatch(r'grade=([5-9]|10|11)', anchor)):
        return  # JS filter and selection, not element IDs.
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


def main():
    home, library = check_page(HOME), check_page(LIBRARY)
    require(len(library.cases) == 21, 'Expected 21 cases')
    custom = check_page(HOME + 'list.html', pupil=True)
    require(len(custom.slides) == 21, 'Expected 21 standalone practice questions')
    all_text = ' '.join(custom.text)
    for j, slide in enumerate(custom.slides):
        n, i = j // 3 + 5, j % 3
        task = json.loads((ROOT / 'tools' / 'kollegam' / f'{n}.json').read_text(encoding='utf-8'))['tasks'][i]
        require(slide.attrs['data-key'] == f'{n}-{i+1}', 'Unexpected selection order')
        check_text('practice', ' '.join(slide.text), [task['practice']])
        check_text('practice', all_text, [], [task[k] for k in ('wrong', 'check', 'key', 'solution', 'why', 'ask')])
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
    print('KOLLEGAM_CHECK_OK: 7 lessons, 21 cases, 14 pupil views + practice sheet, 21 PDFs, 7 DOCX, ZIP and sitemap')


if __name__ == '__main__':
    main()
