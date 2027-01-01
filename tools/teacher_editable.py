"""Build the two complete, unnumbered DOCX libraries and check them against source.

Run after the PDF and supplemental Word builds. Only the two ZIPs are published.
The established book-specific downloads keep their own numbering and filenames.
"""
import argparse
from functools import lru_cache
from importlib import import_module
from io import BytesIO
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor
from lxml import etree

from teacher_percent_word import render_percent_word
from teacher_word_math import append_text

word = import_module('build-pedagogam-docx')
BASE = Path(__file__).resolve().parents[1] / 'pedagogam'
WORKS = BASE / 'raboty'
OUTPUT = BASE / 'compact'
KINDS = {'sr': 'Самостоятельная работа', 'kr': 'Контрольная работа'}
FILES = ('zadaniya-word.zip', 'otvety-word.zip')
TEAL = RGBColor.from_string('195B50')


def documents():
    for pack in json.loads((WORKS/'bank.json').read_text()):
        for kind, label in KINDS.items():
            yield pack, kind, f'{label[:1]}Р'
    for pack in json.loads((WORKS/'word-packs.json').read_text())['packs']:
        yield pack, 'word', 'Дополнительная СР'
    percent, = [p for p in json.loads((BASE/'materialy/materials.json').read_text()) if p['slug']=='procenty']
    yield percent, 'procenty', 'Дополнительная СР'


def filename(pack, label):
    title = re.sub(r'[<>:"/\\|?*]', ' ', pack['title'])
    title = ' '.join(title.split()).strip(' .')
    return f'{pack["grade"]}/{label} — {title}.docx'


@lru_cache(None)
def outline(ident, rows=0, cols=0):
    """Use the PDF drawing routine for the optional sketch or graph paper only."""
    import fitz
    from reportlab.pdfgen import canvas
    from teacher_print import grid
    pdf = import_module('build-pedagogam-textbook-pdfs')
    stream = BytesIO()
    c = canvas.Canvas(stream, pagesize=(596, 842), invariant=1)
    if rows:
        width = min(255, cols*max(5.2,88/rows))
        height = width*rows/cols
        grid(c, 3, 839, rows, cols, height)
        crop = (0, 0, width+6, height+6)
    else:
        y = pdf.sketch(c, ident, 814, False)
        if y == 814:
            return None
        crop = (372, 23, 567, 842-y+3)
    c.showPage()
    c.save()
    with fitz.open(stream=stream.getvalue(), filetype='pdf') as drawing:
        img = drawing[0].get_pixmap(matrix=fitz.Matrix(3,3), clip=crop)
        return img.tobytes('png'), crop[2]-crop[0]



@lru_cache(None)
def pie_picture(template):
    import fitz
    from reportlab.pdfgen.canvas import Canvas
    from teacher_print import draw_pie
    w = 119 if template else 45
    stream = BytesIO()
    c = Canvas(stream,pagesize=(w,w))
    draw_pie(c,w/2,w/2,w/2-2,template)
    c.showPage()
    c.save()
    with fitz.open(stream=stream.getvalue(),filetype='pdf') as pdf:
        return pdf[0].get_pixmap(matrix=fitz.Matrix(4,4)).tobytes('png'), w

def picture(p, drawing, scale=1):
    blob, width = drawing
    p.add_run().add_picture(BytesIO(blob), width=Pt(width*scale))


def area(p, lines):
    """Writing rules stay with the question even when a teacher edits the text."""
    p.paragraph_format.space_after = Pt(6)
    for _ in range(lines):
        r = p.add_run('\n' + '_' * 99)
        r.font.size = Pt(9)
        r.font.color.rgb = RGBColor.from_string('A4B8B7')


def render(pack, kind, teacher):
    if kind == 'procenty':
        return render_percent_word(pack, teacher)
    if kind == 'word':
        return (WORKS/pack['teacherFile' if teacher else 'studentFile']).read_bytes()
    title = pack['title']
    subject = pack['subject']
    roots = pack['id'] == 'alg-roots'
    role = 'Ответы и решения' if teacher else 'Задания'
    doc = word.document(f'{title} · {KINDS[kind]} · {role}')
    doc.core_properties.subject = role
    doc.styles['Title'].font.size = Pt(16 if len(title) < 60 else 14)
    doc.styles['Normal'].paragraph_format.line_spacing = 1.05
    for idx, variant in enumerate(pack['variants']):
        tasks = variant[kind]
        score = sum(t['points'] for t in tasks)
        heading = doc.add_paragraph(style='Title')
        heading.paragraph_format.page_break_before = bool(idx)
        append_text(heading, title, size=16)
        note = KINDS[kind] + '   ·   Вариант ' + variant['name']
        if teacher:
            note += '   ·   ' + role
        h = word.paragraph(doc, note, keep=True)
        h.runs[0].bold = True
        h.runs[0].font.color.rgb = TEAL
        extra = ''
        if roots:
            extra = '   ·   ' + ('Стандартный уровень' if idx < 2 else 'Повышенный уровень')
        info = f"{subject}   ·   {pack.get('print_grade',pack['grade'])}{extra}   ·   {pack[kind+'_minutes']} минут   ·   {score} баллов"
        if roots and kind == 'kr':
            info = info.replace('14 баллов','11 баллов и 3 отдельно')
            if idx>=2:
                info=info.replace('40–45','50–55')
        word.paragraph(doc, info, keep=True).runs[0].font.size = Pt(10)
        sketch = None
        if not teacher:
            word.paragraph(doc, 'Фамилия и имя ______________________________________    Дата ______________', keep=True)
            if subject == 'Геометрия':
                instruction = 'Сделайте чертёж и обоснуйте решение. Ответы с π и корнями оставьте в точном виде.'
                if pack.get('instruction','').startswith(('Используйте линейку','Выполните построения','Сделайте чертёж.')):
                    instruction=pack['instruction']
                sketch = outline(pack['id'])
            else:
                instruction = pack.get('instruction') or 'Запишите ход решения. Поясните, как получили ответ.'
            if roots:
                instruction = 'Покажите ход решения. Работайте без калькулятора.'
            word.paragraph(doc, instruction, keep=True).runs[0].font.size = Pt(10)
            if sketch:
                guide = word.paragraph(doc, 'Схема обозначений. Используйте данные условия.     ', keep=True)
                guide.runs[0].font.size = Pt(9)
                picture(guide, sketch, .75)
        for number, task in enumerate(tasks, 1):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(4 if teacher else 9)
            p.paragraph_format.keep_together = True
            p.add_run(f'{number}.  ').bold = True
            if teacher:
                if not roots:
                    append_text(p, task['a'], size=11)
                    p.add_run('\n')
                append_text(p, task['solution'], tex=roots, size=11)
            else:
                append_text(p, task['q'], tex=roots, size=11)
            pts = task['points']
            unit = 'балл' if pts == 1 else 'балла'
            tag = p.add_run(f' [{pts} {unit}]')
            tag.font.color.rgb, tag.font.size = TEAL, Pt(9)
            if teacher:
                if 'rubric' in task:
                    p.add_run('\n'+task['rubric']).font.size = Pt(9)
                continue
            q = task['q'].lower()
            if task.get('pie'):
                p.add_run('\n')
                picture(p,pie_picture(False))
                area(p,2)
            elif task.get('template_circle'):
                p.add_run('\n')
                picture(p,pie_picture(True))
            elif task.get('workspace') == 'grid' or ('построй' in q and 'график' in q):
                p.add_run('\n')
                picture(p, outline('grid', task.get('grid_rows', 12), task.get('grid_columns',18)))
            elif task.get('workspace') == 'blank':
                p.paragraph_format.space_after = Pt(80)
            else:
                count = 2 if len(tasks)==7 else 4 if kind == 'sr' else 3
                if sketch or subject == 'Геометрия':
                    count -= 1
                area(p, count)
        if teacher and not roots:
            text = ('За задания 1 и 2 дайте по 1 баллу, за задания 3 и 4 — по 2 балла. '
                    if kind == 'sr' else 'За каждое верно выполненное задание дайте 2 балла. ')
            if len(tasks)==7:
                text = 'За № 1–3 дайте по 1 баллу. За № 4–7 — по 2 балла, включая объяснение ошибки в № 7. '
            text += ('В задании на 2 балла дайте 1 за верный способ с вычислительной ошибкой или существенный шаг доказательства. '
                     'При неверном способе или отсутствии решения поставьте 0. Принимайте другие верные способы. '
                     'Одну ошибку учитывайте один раз.')
            word.paragraph(doc, 'Критерии оценивания', keep=True, before=8).runs[0].bold = True
            word.paragraph(doc, text).runs[0].font.size = Pt(10)
        if teacher:
            if roots:
                marks=('7–8 → «5»     6 → «4»     4–5 → «3»     0–3 → «2»' if kind=='sr' else '№ 1–5.   10–11 → «5»     8–9 → «4»     6–7 → «3»     0–5 → «2»')
                word.paragraph(doc,marks,before=3).runs[0].font.size=Pt(10)
            advice = pack.get('guide','')
            if advice:
                p=word.paragraph(doc,advice,before=4)
                p.runs[0].font.size=Pt(9.5)
                p.runs[0].font.color.rgb=TEAL
        else:
            scoreline = f'Баллы ______ из {score}               Отметка ______'
            if roots and kind=='kr':
                scoreline = '№ 1–5  _____ из 11        Отметка _____       № 6 отдельно  _____ из 3'
            word.paragraph(doc,scoreline,before=5).runs[0].bold=True
    return word.normalized_docx(doc)


def metadata_key(pack, kind, teacher):
    """Detect stale source data without requiring a local copy of historical releases."""
    from hashlib import sha256
    fields = ['grade', 'print_grade', 'title', 'variants', 'guide', 'instruction', 'sr_minutes', 'kr_minutes', 'subject']
    body = {k: pack[k] for k in fields if k in pack} if kind in KINDS else pack
    return sha256(json.dumps([body,kind,teacher],sort_keys=True,ensure_ascii=False).encode()).hexdigest()


def verify(raw, pack, kind, teacher):
    with ZipFile(BytesIO(raw)) as doc:
        assert doc.testzip() is None
        xml = etree.fromstring(doc.read('word/document.xml'))
    text = ''.join(xml.itertext())
    assert not re.search(r'\$|\\(?:sqrt|frac|qquad)|\[\[|\]\]|\ufffd', text), pack['title']
    assert all('Вариант ' + v['name'] in text for v in pack['variants']), pack['title']
    if kind in KINDS:
        assert ('Ответы и решения' in text) == teacher
        assert text.count('балл]') + text.count('балла]') == sum(len(v[kind]) for v in pack['variants'])
        assert len(list(xml.iter(qn('w:pageBreakBefore')))) == 4
        for tag, body in [('f','num'),('f','den'),('rad','e'),('sSup','sup'),('sSub','sub')]:
            for formula in xml.iter(qn('m:'+tag)):
                child = formula.find(qn('m:'+body))
                assert child is not None and ''.join(child.itertext()).strip(), (pack['title'], tag)
        if pack['id']=='alg-roots':
            assert len(list(xml.iter(qn('m:rad')))) > 15 and len(list(xml.iter(qn('m:f')))) > 3


def build(check):
    for teacher, archive in enumerate(FILES):
        path = OUTPUT/archive
        expected = set()
        with ZipFile(path, 'r' if check else 'w') as bundle:
            for pack, kind, label in documents():
                name = filename(pack, label)
                assert name not in expected, name
                expected.add(name)
                mark = metadata_key(pack,kind,bool(teacher)).encode()
                if check:
                    raw = bundle.read(name)
                    assert bundle.getinfo(name).comment == mark, name
                    # Rebuild the editable body independently of ZIP metadata, thumbnails
                    # and OS-specific drawing compression. Verify all task and key text.
                    with ZipFile(BytesIO(raw)) as published, ZipFile(BytesIO(render(pack,kind,teacher))) as fresh:
                        assert published.read('word/document.xml') == fresh.read('word/document.xml'), name
                else:
                    raw = render(pack,kind,teacher)
                    zi = ZipInfo(name, word.STAMP)
                    zi.comment = mark
                    bundle.writestr(zi,raw,compress_type=ZIP_DEFLATED)
                verify(raw,pack,kind,teacher)
            assert len(expected)==len(bundle.namelist())==294 and expected==set(bundle.namelist())
        assert '/pedagogam/compact/'+archive in (WORKS/'index.html').read_text()
        print(f'EDITABLE_OK {archive} {len(expected)} DOCX')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    build(parser.parse_args().check)
