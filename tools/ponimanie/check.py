"""Check both editions against topics.json. Needs PyMuPDF and the site files."""
import json
from html import escape
from pathlib import Path
from zipfile import ZipFile

import fitz

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / 'books' / 'ponimanie'
topics = json.loads((HERE / 'topics.json').read_text(encoding='utf-8'))
guide = (OUT / 'index.html').read_text(encoding='utf-8')
board = (OUT / 'class.html').read_text(encoding='utf-8')


def clean(text):
    return ''.join(text.split())


def page_text(page):
    assert abs(page.rect.width - 595) < 1 and abs(page.rect.height - 842) < 1
    assert all(page.rect.contains(fitz.Rect(w[:4])) for w in page.get_text('words'))
    result = clean(page.get_text())
    assert '\ufffd' not in result
    return result


assert guide.count('class="lesson"') == 7 and board.count('class="frame"') == 21
assert 'teacher.pdf' not in board and '<script' not in board
assert [d['grade'] for d in topics] == list(range(5, 12))
for path in ['books', 'kollegam', 'pedagogam']:
    assert 'href="/books/ponimanie/"' in (ROOT / path / 'index.html').read_text(encoding='utf-8')

with fitz.open(OUT / 'teacher.pdf') as teachers, fitz.open(OUT / 'pupils.pdf') as pupils:
    assert len(teachers) == 10 and len(pupils) == 7
    # A Fit destination can be a 1-based string or a 0-based page index in PyMuPDF.
    def destination(link):
        v = link['page']
        return int(v)-1 if isinstance(v, str) else v
    assert [destination(a) for a in teachers[0].get_links()] == list(range(1, 10))
    for page in teachers:
        page_text(page)
    for i,d in enumerate(topics):
        grade = d['grade']
        t = page_text(teachers[i+2])
        p = page_text(pupils[i])
        assert not pupils[i].get_links()
        assert f'pupils.pdf#page={i+1}"' in guide
        assert any(a.get('uri') == f'https://mathexam.space/books/ponimanie/#g{grade}'
                   for a in teachers[i+2].get_links())
        for key in ['start', 'change', 'later']:
            assert escape(d[key]) in guide and escape(d[key]) in board
            assert clean(d[key]) in t and clean(d[key]) in p, (grade, key)
            assert f'href="class.html#g{grade}-{key}"' in guide
            assert board.count(f'id="g{grade}-{key}"') == 1
        for key in ['focus', 'error', 'first', 'second', 'third']:
            assert escape(d[key]) in guide and escape(d[key]) not in board
            assert clean(d[key]) in t and clean(d[key]) not in p, (grade, key)
        path, fragment = d['practice'].split('#')
        assert d['practice'] in guide
        assert f'id="{fragment}"' in (ROOT / path.lstrip('/')).read_text(encoding='utf-8')
assert 'href="cards.zip"' in guide
with ZipFile(OUT / 'cards.zip') as cards:
    assert len(cards.namelist()) == 21 and cards.testzip() is None
    for d in topics:
        for n, key in enumerate(['start', 'change', 'later'], 1):
            name = f'MathExam-{d["grade"]:02}-{n}.pdf'
            with fitz.open(stream=cards.read(name), filetype='pdf') as card:
                assert len(card) == 1 and not card[0].get_links()
                text = page_text(card[0])
                wanted = {key, 'start'} if key == 'change' else {key}
                for other in topics:
                    for field in ['start', 'change', 'later', 'first', 'second', 'third', 'error', 'focus']:
                        assert (clean(other[field]) in text) == (d == other and field in wanted), (name, field)
print('PONIMANIE_OK: 21 tasks, 7 practice anchors, 10 teacher and 7 pupil pages, 21 separate PDFs')
