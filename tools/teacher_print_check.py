"""Independent checks of the student PDFs, including the two-up cut sheets.

Read the files as published, without importing the layout or build modules.
The main textbook validator also checks each answer key and the mathematical
claims in the original bank.
"""
from pathlib import Path
import json
import re
import unicodedata
import zipfile

import fitz


BASE = Path(__file__).resolve().parents[1] / 'pedagogam'
WORKS = BASE / 'raboty'
COMPACT = BASE / 'compact'
NAMES = {'sr': 'samostoyatelnaya.pdf', 'kr': 'kontrolnaya.pdf'}
WIDTH, HEIGHT = 595.276, 841.89
HALF = HEIGHT / 2


def clean(text):
    # ActualText preserves the original notation, including exponent markers.
    return ''.join(text.split())


def check_sheet(page, cut, context):
    assert abs(page.rect.width-WIDTH) < .1 and abs(page.rect.height-HEIGHT) < .1, context
    assert not page.rotation, context
    text = page.get_text()
    assert all(s not in text for s in ('\ufffd', '\x00', 'Ответы и решения', 'Ответы, решения',
                                       'Критерии', 'Решения и критерии', 'Рекомендации учителю')), context
    for block in page.get_text('dict')['blocks']:
        for row in block.get('lines', []):
            for span in row['spans']:
                x0, y0, x1, y1 = span['bbox']
                offset = HALF if cut and y0 >= HALF else 0
                height = HALF if cut else HEIGHT
                assert 20 <= x0 <= x1 <= WIDTH-20, (context, span)
                assert 15 <= y0-offset < y1-offset <= height-10, (context, span)
    drawings = page.get_drawings()
    if cut:
        # ReportLab uses a dashed stroke, XeLaTeX a row of short strokes.
        center = [d for d in drawings if abs(d['rect'].y0-HALF) < .4 and d['rect'].height < .6]
        dashes = [d['rect'] for d in center if 2 <= d['rect'].width <= 5]
        assert (any(d['rect'].width > 480 and re.search(r'\[\s*\d', d['dashes'] or '') for d in center)
                or (len(dashes) >= 70 and min(r.x0 for r in dashes) < 50
                    and max(r.x1 for r in dashes) > WIDTH-55)), (context, 'cut mark')
    return drawings


def check_roots(full, pair, offset, drawings, tasks, context):
    # The full-page validator checks each visible glyph against the TeX bank.
    # Compare the complete student body including question numbers and scores.
    def body(page, top, bottom):
        text = page.get_text(clip=(40, top, 555, bottom))
        return ''.join(unicodedata.normalize('NFKC', text).split())
    expected = body(full, 172, 800)
    actual = body(pair, offset+95, offset+412)
    assert actual == expected and actual, (context, 'root expressions')
    source = ''.join(task['q'] for task in tasks)
    bars = [d['rect'] for d in drawings if d['rect'].height < .01
            and offset+95 < d['rect'].y0 < offset+403 and 2 < d['rect'].width < 250]
    assert actual.count('√') == source.count(r'\sqrt'), context
    assert len(bars) == source.count(r'\sqrt') + source.count(r'\frac'), (context, 'math bars')


def check_pair(full_path, cut_path, pack, kind, variants):
    percent = cut_path.parent.name == 'procenty'
    roots = cut_path.parent.name == 'alg-roots'
    title = 'Квадратные корни' if roots else pack['title']
    with fitz.open(full_path) as full, fitz.open(cut_path) as compact:
        assert len(full) == len(variants) == 2*len(compact), (full_path, cut_path)
        for page_index, sheet in enumerate(compact):
            drawings = check_sheet(sheet, True, (cut_path, page_index+1))
            for half in (0, 1):
                index = page_index*2 + half
                name, tasks = variants[index]
                context = (cut_path, name)
                dy = half*HALF
                page = full[index]
                lines = check_sheet(page, False, (full_path, index+1))
                original = page.get_text()
                reduced = sheet.get_text(clip=(0, dy, WIDTH, dy+HALF))
                heading = sheet.get_text(clip=(40, dy+15, 555, dy+47))
                assert 'MathExam' in heading and 'Вариант '+name in heading, context
                assert 'Дата' in original and ('Имя' if percent else 'Фамилия и имя') in original, context
                assert 'Дата' not in reduced and 'Фамилия' not in reduced, context
                # Do not count header/footer rules as handwriting space. A graph
                # grid also provides working space, as does a blank drawing area.
                assert any(180 < d['rect'].y0 < HEIGHT-60 and d['rect'].width > 440
                           for d in lines) or all(t.get('workspace') in ('grid', 'blank') for t in tasks), context
                assert not any(dy+120 < d['rect'].y0 < dy+375 and d['rect'].width > 440
                               for d in drawings), (context, 'writing rules on compact page')
                for is_compact, text in enumerate((original, reduced)):
                    assert text.count('Вариант ') == 1 and 'Вариант '+name in text, context
                    grade = pack.get('print_grade', pack['grade'])
                    assert clean(title) in clean(text) and clean(grade) in clean(text), context
                    if not percent or is_compact:
                        assert ('Самостоятельная работа' if kind == 'sr' else 'Контрольная работа') in text, context
                    if roots:
                        from teacher_roots_check import check_marks
                        check_marks(text, tasks, False, index+1)
                    elif not percent:
                        total = sum(t['points'] for t in tasks)
                        assert re.search(rf'Максимум:?\s*{total}\s*баллов', text), context
                    if not roots:
                        content = clean(text)
                        start = 0
                        for number, task in enumerate(tasks, 1):
                            question = clean(f"{number}. {task['q']}")
                            at = content.find(question, start)
                            assert at >= 0, (context, number, 'question differs from source', question)
                            start = at + len(question)
                if roots:
                    check_roots(page, sheet, dy, drawings, tasks, context)


def check_pairs(packs):
    assert len({p['id'] for p in packs}) == len(packs) >= 145
    files, word_full = set(), set()
    count = 0
    for pack in packs:
        for kind, filename in NAMES.items():
            rel = Path(pack['id']) / filename
            variants = [(v['name'], v[kind]) for v in pack['variants']]
            assert [name for name, _ in variants] == ['1', '2', '3', '4']
            check_pair(WORKS / rel, COMPACT / rel, pack, kind, variants)
            files.add(rel)
            count += len(variants)
    words = json.loads((WORKS / 'word-packs.json').read_text())['packs']
    assert len({p['bankId'] for p in words}) == len(words) >= 3
    for pack in words:
        folder = Path(pack['bankId'])
        rel = folder / 'word-compact.pdf'
        full = folder / 'word-full.pdf'
        variants = [(v['name'], [dict(t, q=t['prompt'].replace('[[', '').replace(']]', ''))
                                 for t in v['tasks']]) for v in pack['variants']]
        assert [name for name, _ in variants] == ['1', '2', '3', '4']
        check_pair(COMPACT / full, COMPACT / rel, pack, 'sr', variants)
        word_full.add(full)
        files.add(rel)
        count += len(variants)
    materials = json.loads((BASE / 'materialy/materials.json').read_text())
    percent, = [p for p in materials if p['slug'] == 'procenty']
    variants = [(v['name'], [{'q': q} for q, _ in v['tasks']]) for v in percent['variants']]
    assert [name for name, _ in variants] == ['А', 'Б', 'В', 'Г']
    rel = Path('procenty') / NAMES['sr']
    check_pair(BASE / 'materialy/procenty/zadaniya.pdf', COMPACT / rel, percent, 'sr', variants)
    files.add(rel)
    count += len(variants)
    expected = files | word_full | {p.with_name('word-otvety.pdf') for p in word_full}
    found = {f.relative_to(COMPACT) for f in COMPACT.rglob('*.pdf')}
    assert found == expected, ('unexpected or missing print files', found ^ expected)
    with zipfile.ZipFile(COMPACT / 'kompaktnye.zip') as archive:
        paths = {f.as_posix() for f in files}
        assert len(archive.namelist()) == len(paths) == 2*len(packs)+len(words)+1
        assert set(archive.namelist()) == paths, set(archive.namelist()) ^ paths
        for path in paths:
            assert archive.read(path) == (COMPACT / path).read_bytes(), path
    with zipfile.ZipFile(COMPACT / 's-mestom.zip') as archive:
        paths = {path for path in files if path.name != 'word-compact.pdf'} | word_full
        assert len(archive.namelist())==len(paths)
        for path in paths:
            full = (COMPACT/path if path in word_full else BASE/'materialy/procenty/zadaniya.pdf'
                    if path.parts[0]=='procenty' else WORKS/path)
            assert archive.read(path.as_posix())==full.read_bytes(), path
    keys = {p.relative_to(WORKS): p for p in WORKS.glob('*/*-otvety.pdf')}
    keys.update({p.with_name('word-otvety.pdf'): COMPACT/p.with_name('word-otvety.pdf') for p in word_full})
    keys[Path('procenty/otvety.pdf')] = BASE/'materialy/procenty/otvety.pdf'
    with zipfile.ZipFile(COMPACT / 'otvety.zip') as archive:
        assert len(keys) == len(files) == len(archive.namelist())
        for rel, path in keys.items():
            assert archive.read(rel.as_posix()) == path.read_bytes(), rel
    assert count == 4 * len(files)
    print(f'TEACHER_PRINT_PAIRS_OK works={len(files)} variants={count} pages={count*3//2}')


if __name__ == '__main__':
    check_pairs(json.loads((WORKS / 'bank.json').read_text()))
