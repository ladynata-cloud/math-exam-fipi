#!/usr/bin/env python3
"""Build the original, four-variant teacher worksheets and their public catalog.

The source modules contain original exercises; publisher books are never bundled.
Run from any directory. Requires reportlab. The alg-roots pack also uses XeLaTeX with
Liberation Serif, DejaVu Sans and Latin Modern Math. Output PDFs have deterministic metadata.
"""
from pathlib import Path
import argparse
import hashlib
import html
import importlib.util
import json
import re
import zipfile
import teacher_print
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'pedagogam/raboty'
BANK = ROOT / 'tools/teacher-banks'
WIDTH, HEIGHT, LEFT, RIGHT = 595.276, 841.89, 43, 552
CONTENT = RIGHT - LEFT
INK, GREEN = colors.HexColor('#20352d'), colors.HexColor('#246246')
FONT = Path('/usr/share/fonts/truetype/dejavu')
pdfmetrics.registerFont(TTFont('TeacherSans', str(FONT / 'DejaVuSans.ttf')))
pdfmetrics.registerFont(TTFont('TeacherBold', str(FONT / 'DejaVuSans-Bold.ttf')))
pdfmetrics.registerFontFamily('TeacherSans', normal='TeacherSans', bold='TeacherBold')
FILES = {'sr': ('samostoyatelnaya.pdf', 'samostoyatelnaya-otvety.pdf'),
         'kr': ('kontrolnaya.pdf', 'kontrolnaya-otvety.pdf')}


def load_packs(school=True):
    packs = []
    for path in sorted(BANK.glob('*.py')):
        spec = importlib.util.spec_from_file_location(path.stem, path)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        packs.extend(module.build())
    if not packs or len({p['id'] for p in packs}) != len(packs):
        raise ValueError('Empty bank or duplicate identifiers')
    coverage_path = ROOT / 'tools/teacher-textbook-coverage.json'
    if coverage_path.exists():
        coverage = json.loads(coverage_path.read_text())
        by_id = {p['id']: p for p in packs}
        for p in packs:
            numbers = [int(n) for n in re.findall(r'\d+', p['grade'])]
            original = list(range(min(numbers), max(numbers)+1))
            p.setdefault('book_grades', {b: original[:] for b in p['books']})
        aliases = coverage.get('existing_title_aliases', {})
        for book in coverage['books']:
            title = aliases.get(book['title'], book['title'])
            for pid in book['pack_ids']:
                pack = by_id[pid]
                if title not in pack['books']:
                    pack['books'].append(title)
                pack['book_grades'][title] = book['pack_grades'][pid]
                pack['source_refs'].append({
                    'path': 'tools/teacher-textbook-coverage.json',
                    'sections': title + ': ' + pack['title'] + '. Оглавление, страницы PDF ' +
                        ', '.join(map(str, book['checked_pdf_pages'])) + '. ' +
                        book.get('pack_prerequisite_notes', {}).get(pid, '')})
        for override in coverage.get('existing_book_grade_overrides', []):
            for pid, grades in override['pack_grades'].items():
                by_id[pid]['book_grades'][override['book']] = grades
        for pack in packs:
            grades = sorted({g for gs in pack['book_grades'].values() for g in gs})
            # Enumerate the actual grades; never fill gaps such as 8, 10–11.
            runs, start, last = [], grades[0], grades[0]
            for grade in grades[1:]:
                if grade == last + 1:
                    last = grade
                else:
                    runs.append(str(start) if start == last else f'{start}–{last}')
                    start = last = grade
            runs.append(str(start) if start == last else f'{start}–{last}')
            pack['grade'] = ', '.join(runs) + (' класс' if len(grades) == 1 else ' классы')
    packs.sort(key=lambda p: (int(re.search(r'\d+', p['grade'])[0]), p['subject'], p['id']))
    if school:
        from school_edition import apply
        apply(packs)
    return packs


def para(c, text, y, *, size=12, leading=17, bold=False, width=CONTENT, x=LEFT):
    text = html.escape(str(text)).replace('\n', '<br/>')
    # Plain school notation remains selectable and searchable in the PDF.
    text = re.sub(r'\^([23456789])\b', r'<super>\1</super>', text)
    p = Paragraph(text, ParagraphStyle('p', fontName='TeacherBold' if bold else 'TeacherSans',
                  fontSize=size, leading=leading, textColor=INK))
    _, h = p.wrap(width, HEIGHT)
    if y - h < 46:
        raise ValueError(f'PDF page overflow: {text[:100]}')
    p.drawOn(c, x, y - h)
    return y - h


def triangle_sketch(c, pack_id, y, compact):
    """Label-only guide; every numerical datum remains in the task text."""
    is_right = pack_id == 'geo-pryamougolnye-treugolniki'
    is_isosceles = pack_id == 'geo-ravnobedrennyy-treugolnik'
    ox, oy = RIGHT - 130, y - 77
    points = {'A': (0, 60), 'B': (110, 0), 'C': (0, 0)} if is_right else {
        'A': (55 if is_isosceles else 40, 60), 'B': (0, 0), 'C': (110, 0)}
    c.setStrokeColor(INK)
    c.setLineWidth(1)
    for a, b in [('A', 'B'), ('B', 'C'), ('C', 'A')]:
        c.line(ox + points[a][0], oy + points[a][1], ox + points[b][0], oy + points[b][1])
    if is_right:
        c.line(ox, oy + 8, ox + 8, oy + 8)
        c.line(ox + 8, oy + 8, ox + 8, oy)
    elif is_isosceles:
        # Identical single ticks mark AB = AC, without supplying a length.
        for bx in (0, 110):
            mx, my = (55 + bx) / 2, 30
            dy = -3.5 if bx == 0 else 3.5
            c.line(ox + mx - 4, oy + my - dy, ox + mx + 4, oy + my + dy)
    c.setFillColor(INK)
    c.setFont('TeacherSans', 13 if compact else 10)
    for label, (x, z) in points.items():
        c.drawString(ox + x - 4, oy + z + 6 if label == 'A' else oy + z - 14, label)
    note = 'Схема обозначений, не в масштабе.\nДополнительные отрезки постройте\nпо условию конкретной задачи.'
    if not compact:
        para(c, note, y - 12, size=9, leading=13, width=CONTENT - 165)
    return y - 103


def sketch(c, pack_id, y, compact):
    pack = {'id': pack_id}
    if pack['id'] in ('geo-prostranstvo-parallelnost','geo-prostranstvo-perpendikulyarnost'):
        # Conventional labels are the same for all variants; the investigated
        # edges rotate in the exercise text. The sketch gives no numerical answer.
        points = {'A':(0,0),'B':(88,0),'C':(121,28),'D':(33,28),
                  'A₁':(0,57),'B₁':(88,57),'C₁':(121,85),'D₁':(33,85)}
        ox,oy=RIGHT-158,y-91
        hidden={frozenset(e) for e in [('A','D'),('D','C'),('D','D₁')]}
        for u,v in [('A','B'),('B','C'),('C','D'),('D','A'),('A₁','B₁'),('B₁','C₁'),('C₁','D₁'),('D₁','A₁'),('A','A₁'),('B','B₁'),('C','C₁'),('D','D₁')]:
            c.setDash(3,3) if frozenset((u,v)) in hidden else c.setDash()
            c.setStrokeColor(INK)
            c.line(ox+points[u][0],oy+points[u][1],ox+points[v][0],oy+points[v][1])
        c.setDash()
        if pack_id == 'geo-prostranstvo-perpendikulyarnost':
            # Mark each upright against one edge of each base. Project
            # equal fractions of both edges, just as for the cube itself.
            c.setLineWidth(.85)
            for name, horizontal in zip('ABCD', 'BADC'):
                for suffix in ('', '₁'):
                    x, z = points[name + suffix]
                    dx = (points[horizontal + suffix][0] - x) / 9
                    dz = (points[name + ('' if suffix else '₁')][1] - z) / 9
                    x += ox
                    z += oy
                    c.lines([(x + dx, z, x + dx, z + dz),
                             (x + dx, z + dz, x, z + dz)])
        c.setFont('TeacherSans',13 if compact else 9)
        for label,(x,z) in points.items():
            c.drawString(ox+x-7,oy+z-13 if label in ('A','B','C','D') else oy+z+5,label)
        if not compact:
            para(c,'Схема куба для задач.\nВсе отношения заданы в условиях;\nдлины с рисунка не измеряйте.',y-10,size=9,leading=13,width=CONTENT-183)
        y -= 116
    elif pack['id'] in ('geo-mediany-bissektrisy-vysoty', 'geo-ravnobedrennyy-treugolnik',
                       'geo-pryamougolnye-treugolniki'):
        y = triangle_sketch(c, pack['id'], y, compact)
    return y


COMPACT = OUT.parent / 'compact'


def make_pdf(pack, kind, teacher=False, compact=False):
    folder = (COMPACT if compact else OUT) / pack['id']
    folder.mkdir(parents=True, exist_ok=True)
    dest = folder / FILES[kind][int(teacher)]
    if pack['id'] == 'alg-roots':
        import hashlib
        # These six reviewed XeLaTeX PDFs were compiled on the cloud build host.
        hashes = {'pedagogam/compact/alg-roots/kontrolnaya.pdf': '5c6429658e7a2b2a4488d4b760954c3f0626813b4f9acc2f11f51ba45370212e', 'pedagogam/compact/alg-roots/samostoyatelnaya.pdf': '51c605f3f0518f7d1bd2a04ca85bb64e93e6d4aff19d0c5758fc3fe7b8d0ddf7', 'pedagogam/raboty/alg-roots/kontrolnaya-otvety.pdf': 'a17d27bb6c71e56006d50c7a37a661e9a18d6434e6abba9c1d1cacff773e9d56', 'pedagogam/raboty/alg-roots/kontrolnaya.pdf': 'be6747b395a71632bfef875184c3eca40650e4d5538b3ed12f161100fb52607c', 'pedagogam/raboty/alg-roots/samostoyatelnaya-otvety.pdf': 'a5eb6f02eb082219d70c95014e37cace6f365f84eadb59a19b405bd0474cac36', 'pedagogam/raboty/alg-roots/samostoyatelnaya.pdf': '98be6f823fb1c9b9d1666fa72f3990cb39e3c2a1c2a95309443e2966e1101779'}
        assert hashlib.sha256(dest.read_bytes()).hexdigest() == hashes[dest.relative_to(OUT.parents[1]).as_posix()]
        return dest
    return teacher_print.render(pack, kind, dest, compact=compact, teacher=teacher, sketch=sketch)


def supplementary_works():
    from teacher_word_keys import render_word_key
    # Three editable assignments have their own variants. Keep native Word
    # sources and keys intact, and offer the exact same questions as PDFs.
    for source in json.loads((OUT / 'word-packs.json').read_text())['packs']:
        folder = COMPACT / source['bankId']
        subject = 'Геометрия' if source['bankId'].startswith('geo-') else 'Алгебра'
        variants = [{'name': v['name'], 'sr': [
            {'q': t['prompt'].replace('[[','').replace(']]',''), 'points': t['points']}
            for t in v['tasks']]} for v in source['variants']]
        instruction = source['instruction']
        render_word_key(source, folder/'word-otvety.pdf')
        pack = dict(source, subject=subject, variants=variants, instruction=instruction, sr_minutes=source['minutes'])
        teacher_print.render(pack,'sr',folder/'word-full.pdf')
        yield teacher_print.render(pack,'sr',folder/'word-compact.pdf',compact=True)
    materials = json.loads((OUT.parent / 'materialy/materials.json').read_text())
    source = next(m for m in materials if m['slug']=='procenty')
    variants = [{'name': v['name'], 'sr': [{'q': q, 'points': 2} for q,a in v['tasks']]}
                for v in source['variants']]
    pack = dict(source, id='procenty', subject='Математика', sr_minutes='20–25', variants=variants,
                instruction='Укажите, что принято за 100 %. Запишите вычисления и единицы. Задание 6 — дополнительное.',
                score_note='Задания 1–5 · 10 баллов     Задание 6 · 2 балла')
    yield teacher_print.render(pack,'sr',COMPACT/'procenty'/FILES['sr'][0],compact=True)


def finish_pairs(packs):
    paths = [COMPACT / p['id'] / FILES[k][0] for p in packs for k in FILES]
    paths.extend(supplementary_works())
    zip_files(COMPACT / 'kompaktnye.zip', paths, COMPACT)
    # Keep every answer separate, including the four supplements.
    with zipfile.ZipFile(COMPACT / 'otvety.zip', 'w') as keys:
        for path in sorted(paths):
            rel = path.relative_to(COMPACT)
            if path.name == 'word-compact.pdf':
                key = path.with_name('word-otvety.pdf')
            elif rel.parts[0] == 'procenty':
                key = OUT.parent / 'materialy/procenty/otvety.pdf'
            else:
                key = OUT / rel.with_name(path.stem + '-otvety.pdf')
            info = zipfile.ZipInfo((rel.parent / key.name).as_posix(), (2026,12,20,0,0,0))
            keys.writestr(info, key.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(COMPACT / 's-mestom.zip', 'w', compression=zipfile.ZIP_DEFLATED) as z:
        for path in sorted(paths):
            rel = path.relative_to(COMPACT)
            full = (path.with_name('word-full.pdf') if path.name=='word-compact.pdf' else
                    OUT.parent/'materialy/procenty/zadaniya.pdf' if rel.parts[0]=='procenty' else OUT/rel)
            info = zipfile.ZipInfo(rel.as_posix().replace('word-compact.pdf','word-full.pdf'), (2026,12,19,0,0,0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info,full.read_bytes())
    # Refresh the cross-format fingerprints after a complete, consistent build.
    source = OUT/'word-packs.json'
    manifest = OUT/'word-manifest.json'
    digest = lambda b: hashlib.sha256(b).hexdigest()
    data = json.loads(source.read_text())
    meta = json.loads(manifest.read_text())
    assert meta['sourceSha256']==digest(source.read_bytes())
    listed = [[p.relative_to(OUT).as_posix(),digest(p.read_bytes())] for p in sorted(OUT.rglob('*'))
              if p.suffix in ('.pdf','.zip') and p.name!=data['archive']]
    assert len(listed)==data['preservedPdfCollection']['files']==5*len(packs)+1
    checksum = digest(json.dumps(listed,ensure_ascii=False,separators=(',',':')).encode())
    source.write_text(source.read_text().replace(data['bankSha256'],digest((OUT/'bank.json').read_bytes()))
                      .replace(data['preservedPdfCollection']['sha256'],checksum))
    manifest.write_text(manifest.read_text().replace(meta['sourceSha256'],digest(source.read_bytes())))


def zip_files(dest, paths, root=OUT):
    with zipfile.ZipFile(dest, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for path in sorted(paths):
            info = zipfile.ZipInfo(path.relative_to(root).as_posix(), (2026, 11, 5, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, path.read_bytes())


def read_numbering():
    return json.loads((OUT / 'numbering.json').read_text())


def work_heading(registry, work_id, grade=None):
    work = registry['works'][work_id]
    contexts = [(c['grade'], c[work['kind']].index(work_id) + 1)
                for c in registry['collections'] if not c['bookId']
                and (grade is None or c['grade'] == grade) and work_id in c[work['kind']]]
    title = 'Самостоятельная работа' if work['kind'] == 'sr' else 'Контрольная работа'
    if len(contexts) == 1:
        title += f' № {contexts[0][1]}'
    title += (' · Word' if work['format'] == 'docx' else '') + ' · 4 варианта'
    label = '; '.join(f'{g} класс — № {n}' for g, n in contexts)
    return html.escape(title), html.escape(label)


def numbering_markup(bank_ids=None):
    registry = read_numbering()
    if bank_ids is not None:
        registry['works'] = {key: value for key, value in registry['works'].items()
                             if value['bankId'] in bank_ids}
        ids = set(registry['works'])
        registry['collections'] = [dict(c, references={key: value for key, value in c.get('references', {}).items() if key in ids})
                                   for c in registry['collections'] if ids.intersection(c['sr'] + c['kr'])]
        # Keep full sequence arrays: dropping preceding works would change numbers.
    # Authoring provenance stays in numbering.json. The page carries only fields
    # needed for selection, labels and downloads; no duplicate source inventories.
    work_keys = ('id', 'bankId', 'kind', 'format', 'title', 'grades', 'studentUrl', 'teacherUrl')
    collection_keys = ('id', 'grade', 'bookId', 'bookTitle', 'title', 'sr', 'kr', 'references', 'orderBasis', 'scopeNote')
    registry = {'schemaVersion': registry['schemaVersion'],
                'books': [{key: b[key] for key in ('id', 'title', 'grades')} for b in registry['books']],
                'works': {id: {key: w[key] for key in work_keys} for id, w in registry['works'].items()},
                'collections': [{key: c[key] for key in collection_keys} for c in registry['collections']]}
    data = json.dumps(registry, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    # Download buttons start disabled. This small guard remains available when
    # a runtime script cannot load, so the page never offers an unnumbered file
    # under an already numbered heading. Source URLs are inert metadata only.
    guard = '''<script>(function(){
function unavailable(){
document.querySelectorAll('[data-numbered-role],[data-numbered-archive],[data-numbered-pack]').forEach(function(button){button.disabled=true;});
document.documentElement.dataset.workNumberingReady='false';
var status=document.getElementById('numbering-download-status');
if(status){status.hidden=false;status.dataset.error='true';status.setAttribute('aria-busy','false');status.textContent='Скачивание с номерами пока недоступно. Проверьте соединение и обновите страницу.';}
}
window.addEventListener('error',function(event){
if((event.target&&event.target.matches&&event.target.matches('script[data-numbering-runtime]'))||/\\/pedagogam\\/raboty\\/(numbering-catalog|numbered-downloads)\\.js(?:\\?|$)/.test(event.filename||''))unavailable();
},true);
}());</script>'''
    return ('<script type="application/json" id="work-numbering-data">' + data + '</script>'
            + guard
            + '<script defer data-numbering-runtime src="/pedagogam/raboty/numbered-downloads.js"></script>'
            '<script defer data-numbering-runtime src="/pedagogam/raboty/numbering-catalog.js"></script>')


def page_html(packs):
    esc = html.escape
    numbering = read_numbering()
    word_source = OUT / 'word-packs.json'
    word_data = json.loads(word_source.read_text()) if word_source.exists() else None
    word_packs = {p['bankId']: p for p in word_data['packs']} if word_data else {}
    grades = [f'{n} класс' for n in range(5,12)]
    books = sorted(set(b for p in packs for b in p['books']))
    options = lambda values: ''.join(f'<option value="{esc(v, quote=True)}">{esc(v)}</option>' for v in values)
    # Only the ten editorially reviewed topics get standalone HTML guides.
    topic_pages = {}
    for part in ('lower', 'upper'):
        source = ROOT / ('tools/teacher-topic-content-' + part + '.json')
        if source.exists():
            topic_pages.update({item['id']: item['heading'] for item in json.loads(source.read_text())})
    topic_nav = '<details class="note" data-numbered-topic-nav><summary>Рекомендации и тренажёры к темам подборки</summary><ul>' + ''.join(
        '<li><a data-numbered-bank-id="' + pid + '" href="/pedagogam/raboty/' + pid + '/">' + esc(heading) + '</a></li>'
        for pid, heading in topic_pages.items()) + '</ul></details>' if topic_pages else ''
    cards = []
    for p in packs:
        base = '/pedagogam/raboty/' + p['id'] + '/'
        compact = '/pedagogam/compact/' + p['id'] + '/'
        word = word_packs.get(p['id'])
        search = esc(' '.join([p['title'], p['grade'], p['subject'], *p['books'],
                              *([word['title'], 'Word DOCX'] if word else [])]), quote=True)
        links = ''
        for kind in ('sr', 'kr'):
            work_id = p['id'] + ':' + kind
            heading, label = work_heading(numbering, work_id)
            links += (f'<div class="work" data-work-id="{work_id}"><h3 class="work-heading">{heading}</h3>'
                      f'<p class="work-number-label">{label}</p>'
                      f'<div class="print-pair">'
                      f'<button type="button" data-numbered-source="{base}{FILES[kind][0]}" data-numbered-role="student" disabled>С местом для решения <span>PDF · 1 вариант на листе</span></button>'
                      f'<button type="button" data-compact-source="{compact}{FILES[kind][0]}" data-numbered-role="compact" disabled>Компактно <span>PDF · 2 варианта на листе</span></button></div>'
                      f'<noscript><p>PDF без номера подборки · <a href="{base}{FILES[kind][0]}" download>С местом для решения</a> · '
                      f'<a href="{compact}{FILES[kind][0]}" download>Компактно</a> · <a href="{base}{FILES[kind][1]}" download>Ответы</a></p></noscript>'
                      f'<button type="button" class="numbering-answer" data-numbered-source="{base}{FILES[kind][1]}" data-numbered-role="teacher" disabled>Ответы и решения PDF</button></div>')
        if word:
            work_id = 'word:' + word['id']
            heading, label = work_heading(numbering, work_id)
            links += (f'<div class="work word-work" data-work-id="{work_id}"><h3 class="work-heading">{heading}</h3>'
                      f'<p class="work-number-label">{label}</p><p class="word-title">{esc(word["title"])}</p>'
                      f'<p>{esc(word["grade"])}. В каждом варианте по четыре задания. В Word их можно изменить.</p>'
                      f'<div class="print-pair"><a href="{compact}word-full.pdf" download>С местом для решения <span>PDF · 1 вариант на листе</span></a>'
                      f'<a href="{compact}word-compact.pdf" download>Компактно <span>PDF · 2 варианта на листе</span></a></div>'
                      f'<a class="numbering-answer" href="{compact}word-otvety.pdf" download>Ответы и решения PDF</a>'
                      f'<p class="numbering-small">Номер подборки добавляется только в файлы Word.</p>'
                      f'<button type="button" class="button" data-numbered-source="/pedagogam/raboty/{esc(word["studentFile"])}" data-numbered-role="student" disabled>Задания Word</button> '
                      f'<button type="button" class="numbering-answer" data-numbered-source="/pedagogam/raboty/{esc(word["teacherFile"])}" data-numbered-role="teacher" disabled>Ответы и решения Word</button></div>')
        topic_link = ('<p><a data-numbered-topic href="' + base + '">Описание работы, рекомендации и тренажёры</a></p>') if p['id'] in topic_pages else ''
        numbers = [int(n) for n in re.findall(r'\d+', p['grade'])]
        applies = sorted({g for gs in p.get('book_grades', {}).values() for g in gs}) or list(range(min(numbers),max(numbers)+1))
        book_grades = p.get('book_grades', {book: applies for book in p['books']})
        if word:
            word_grades = [int(n) for n in re.findall(r'\d+', word['grade'])]
            applies = sorted(set(applies) | set(range(min(word_grades), max(word_grades)+1)))
        timing = "" if p["id"] == "alg-roots" else "около "
        counts = {
            k: (len(items), sum(t['points'] for t in items))
            for k, items in ((kind, p['variants'][0][kind]) for kind in ('sr', 'kr'))
        }
        test_info = (f'Контрольная — {counts["kr"][0]} заданий, {counts["kr"][1]} баллов, {timing}{p["kr_minutes"]} минут.')
        if p['id']=='alg-roots':
            test_info = ('Контрольная — 11 баллов за № 1–5. № 6 оценивается отдельно из 3 баллов. '
                         'Варианты 1–2 рассчитаны на 40–45 минут, варианты 3–4 на 50–55 минут.')
        recommendation = (f'<p class="numbering-small">Ориентир для печати — {esc(p["print_grade"])}. '
                          'Учитывайте порядок изучения темы в своём учебнике.</p>') if p.get('print_grade') else ''
        cards.append(f'<article class="pack" data-subject="{esc(p["subject"], quote=True)}" data-grade="{esc(p["grade"], quote=True)}" data-grades="{esc(json.dumps(applies), quote=True)}" '
                     f'data-books="{esc(json.dumps(p["books"], ensure_ascii=False), quote=True)}" '
                     f'data-book-grades="{esc(json.dumps(book_grades, ensure_ascii=False), quote=True)}" '
                     f'data-search="{search}" id="{esc(p["id"])}">'
                     f'<p class="kicker">{esc(p["grade"])} · {esc(p["subject"])}</p>'
                     f'<h2>{esc(p["title"])}</h2>{recommendation}{topic_link}'
                     f'<details class="books"><summary>Учебники: {len(p["books"])}</summary><ul>'+''.join(f'<li>{esc(b)}</li>' for b in p['books'])+'</ul></details>'
                     f'<div class="numbering-reference" hidden></div>{links}<details><summary>Темы учебника и оценивание</summary>'
                     f'<p>{esc(p["scope_note"])}</p><p>Выберите учебник в фильтре: над работами появятся подтверждённые темы и разделы именно этого издания.</p>'
                     f'<p>Самостоятельная: {counts["sr"][0]} задания, {counts["sr"][1]} баллов, {timing}{p["sr_minutes"]} минут. '
                     f'{test_info} '
                     'Четыре варианта одинаковы по структуре и баллам. '
                     'Критерии есть в файлах с ответами. Время и шкалу отметок можно изменить.</p>'
                     f'<p>{esc(p["guide"])}</p></details><p class="numbering-small"><button type="button" class="numbering-answer" data-numbered-source="{base}komplekt.zip" data-numbered-pack="{p["id"]}" disabled>Скачать комплект ZIP</button> · Листы с местом для решения и ответы</p></article>')
    word_downloads = (f'<p class="downloads"><button type="button" class="button" data-numbered-source="{esc(word_data["archive"])}" data-numbered-archive="docx" disabled>Скачать Word подборки</button> '
                      f'<a href="{esc(word_data["errorReviewFile"])}" download>Лист работы над ошибками Word</a></p>'
                      '<p>С нумерацией по учебникам можно скачать три дополнительные работы Word. Темы — '
                      + ', '.join(f'<a href="#{esc(p["bankId"])}">{esc(p["title"])}</a>' for p in word_data['packs'])
                      + '. В архив входят показанные работы Word: отдельные задания и ответы, по четыре варианта каждой работы, а также пустой лист работы над ошибками.</p>') if word_data else ''
    formats = 'PDF и Word' if word_data else 'PDF'
    word_description = ' К каждой работе есть редактируемая версия Word.' if word_data else ''
    return f'''<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Самостоятельные и контрольные работы по математике · 4 варианта · {formats} | MathExam</title>
<meta name="description" content="Самостоятельные и контрольные по математике для 5–11 классов. Четыре варианта в PDF с местом для решения или по два на листе. Ответы отдельно.{word_description}">
<link rel="canonical" href="https://mathexam.space/pedagogam/raboty/">
<meta property="og:title" content="Самостоятельные и контрольные · 4 варианта · {formats}">
<meta property="og:description" content="Математика 5–11 классов: задания для печати и отдельные решения для преподавателя.{word_description}">
<meta property="og:type" content="website"><meta property="og:url" content="https://mathexam.space/pedagogam/raboty/">
<meta property="og:site_name" content="MathExam"><meta property="og:locale" content="ru_RU">
<link rel="stylesheet" href="/assets/site.css"><link rel="stylesheet" href="/pedagogam/raboty/numbering.css"><style>
body{{background:#f4f7f2;color:#20352d}}main{{max-width:1120px;margin:auto;padding:32px 20px 70px}}
h1{{font-size:clamp(27px,5vw,44px);line-height:1.15}}h2{{font-size:23px;line-height:1.25}}h3{{font-size:16px;margin:0 0 9px}}
.intro{{max-width:790px;font-size:19px;line-height:1.55}}.filters{{display:flex;gap:15px;flex-wrap:wrap;margin:28px 0 16px;padding:18px;background:#e5eee1;border-radius:14px}}
label{{display:flex;flex-direction:column;gap:6px;flex:1 1 210px;min-width:0}}input,select{{font:inherit;padding:12px;border:1px solid #9cac99;border-radius:8px;max-width:100%;background:white}}
button{{font:inherit;padding:12px 16px;border:1px solid #246246;border-radius:8px;color:#246246;background:white;cursor:pointer}}
.grid{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}}.pack{{padding:23px;background:white;border:1px solid #d2ded0;border-radius:15px;min-width:0;overflow-wrap:anywhere}}
.kicker,.books{{font-size:14px;color:#53664f}}.work{{padding:16px 0;border-top:1px solid #dce4d9}}.button{{display:inline-block;background:#246246;color:white;padding:10px 13px;border-radius:8px;text-decoration:none;margin:0 9px 9px 0}}
.print-pair{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:8px;margin:10px 0}}
.print-pair>*{{display:flex;flex-direction:column;justify-content:center;box-sizing:border-box;text-decoration:none;text-align:center;color:#1a543c;background:#f6faf6;border:1px solid #69927b;border-radius:9px;padding:10px 6px;font-size:15px;font-weight:600;line-height:1.4}}
.print-pair>*:first-child{{background:#205b43;color:white;border-color:#205b43}}.print-pair span{{display:block;font-size:13px;font-weight:400;margin-top:3px}}
.print-pair>*:hover{{box-shadow:inset 0 0 0 1px currentColor}}.print-pair>*:focus-visible{{outline:3px solid #a76609;outline-offset:2px}}
.work .numbering-answer{{font-size:15px;min-height:34px}}.downloads a:not(.button){{display:inline-block;max-width:100%;padding-block:6px;margin-right:14px}}
details{{font-size:14px}}summary{{cursor:pointer;font-weight:bold}}.note{{padding:18px;background:#e9efe5;border-radius:12px;line-height:1.55}}[hidden]{{display:none!important}}
@media(max-width:650px){{.grid{{grid-template-columns:1fr}}main{{padding:22px 14px 50px}}.pack{{padding:18px}}.site-nav{{flex-wrap:wrap}}}}
@media print{{.filters,header,.downloads{{display:none}}.grid{{display:block}}.pack{{break-inside:avoid;margin-bottom:12px}}}}
.all-works{{margin:24px 0}}.bundle-grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:16px}}
.bundle-grid>div{{background:white;border:1px solid #c9dacc;border-radius:14px;padding:18px 20px}}
.bundle-grid h3{{font-size:18px}}.bundle-grid a{{display:block;color:#1c5742;padding:8px 0;text-underline-offset:3px}}
.bundle-grid a:focus-visible{{outline:3px solid #246246;outline-offset:2px}}.bundle-grid p{{margin:8px 0 0}}
</style></head><body>
<header class="site-header"><div class="container"><a class="logo" href="/">∑ MathExam</a>
<nav class="site-nav" aria-label="Основные разделы"><a href="/pedagogam/">Педагогам</a><a href="/courses/">Учебные курсы</a><a href="/trainers/">Тренажёры</a></nav></div></header>
<main><p><a href="/pedagogam/">← Все материалы для преподавателей</a></p>
<h1>Самостоятельные и контрольные работы</h1>
<p class="intro">Каждую работу можно распечатать в двух форматах. Для записи решений на листе выберите один вариант на А4. Для работы в тетради распечатайте по два варианта на листе и разрежьте его пополам. Задания и номера вариантов совпадают.</p>
<form id="filters" class="filters" role="search" onsubmit="return false"><label>Класс<select id="grade"><option value="">Все классы</option>{options(grades)}</select></label>
<label>Учебник<select id="book"><option value="">Все учебники</option>{options(books)}</select></label>
<label>Тема или номер<input id="search" type="search" placeholder="Дроби, СР 3 или КР 2"></label><button type="reset">Сбросить фильтры</button></form>
<p id="numbering-note">У каждого класса и учебника свои номера работ. Поиск их не меняет.</p>
<p class="downloads"><a class="button" href="#catalog">К работам</a> <button type="button" data-numbered-source="/pedagogam/raboty/mathexam-raboty-pdf.zip" data-numbered-archive="pdf" disabled>Листы с местом для решения и ответы · ZIP подборки</button></p>
<section class="all-works" aria-labelledby="all-works-heading">
<h2 id="all-works-heading">Все 294 работы · по 4 варианта</h2>
<p class="numbering-small">Школьная редакция от 21 декабря 2026 года. Рекомендации к теме и начислению баллов есть в файлах с решениями.</p>
<p>В архивы входят 145 самостоятельных, 145 контрольных и 4 дополнительные самостоятельные. Номеров по учебнику здесь нет. Выбор класса и учебника выше действует только на подборку.</p>
<div class="bundle-grid">
<div><h3>Задания без ответов</h3>
<a href="/pedagogam/compact/s-mestom.zip" download>По одному варианту на листе · PDF</a>
<a href="/pedagogam/compact/kompaktnye.zip" download>По два варианта на листе · PDF</a>
<a href="/pedagogam/compact/zadaniya-word.zip" download>Задания для редактирования · Word</a></div>
<div><h3>Для учителя</h3>
<a href="/pedagogam/compact/otvety.zip" download>Ответы и решения · PDF</a>
<a href="/pedagogam/compact/otvety-word.zip" download>Ответы и решения · Word</a>
<p class="numbering-small">Все файлы сгруппированы по темам. Каждый комплект скачивается как ZIP.</p></div>
</div></section>
<details class="note"><summary>Дополнительная самостоятельная «Проценты и целое» · 6–9 классы</summary>
<p>Варианты А, Б, В и Г · 20–25 минут · <a href="/pedagogam/materialy/procenty/zadaniya.pdf" download>С местом для решения</a> · <a href="/pedagogam/compact/procenty/samostoyatelnaya.pdf" download>Компактно</a> · <a href="/pedagogam/materialy/procenty/otvety.pdf" download>Ответы учителю</a></p></details>
{word_downloads}
<details class="note"><summary>Что входит в подборку</summary><p>Подборка охватывает указанные темы учебников, а не все упражнения и дополнительные разделы каждого издания. Порядок тем у разных авторов отличается: выбирайте работу после изучения нужного материала. Задания составлены для MathExam; исходные сборники издательств в архив не входят.</p></details>
{topic_nav}
<p><a id="numbering-selection-link" href="/pedagogam/raboty/">Ссылка на выбранную подборку</a></p>
<details id="numbering-contents" hidden><summary>Содержание подборки</summary><div class="numbering-contents-body"></div></details>
<details class="numbering-policy"><summary>Как устроены номера и соответствие учебнику</summary><p>Самостоятельные и контрольные нумеруются отдельно с № 1 в каждой подборке. Общая подборка класса и подборка к конкретному учебнику имеют свои последовательности. Номера принадлежат материалам MathExam; это не номера работ или упражнений издательства.</p><p>При выборе учебника показываются подтверждённые темы и параграфы. В некоторых источниках подтверждено только тематическое соответствие: это указано в описании. Отдельные работы Word имеют собственные номера. Поиск оставляет исходные номера, поэтому в результатах могут быть пропуски.</p><p>При скачивании номер и выбранная подборка добавляются в задания и ответы. В ZIP выбранной подборки входят показанные работы с теми же номерами и оглавление. Для подготовки файлов нужен JavaScript.</p></details>
<noscript><style>[data-numbered-role],[data-numbered-archive],[data-numbered-pack],.filters,#numbering-download-status{{display:none}}</style><p>Без JavaScript доступны файлы без номера подборки. <a href="/pedagogam/raboty/mathexam-raboty-pdf.zip" download>Все листы с местом для решения и ответы · ZIP</a>.</p></noscript>
<p id="count" role="status" aria-live="polite">Комплектов: {len(packs)}. В каждом — самостоятельная и контрольная.</p>
<div id="catalog" class="grid">{''.join(cards)}</div><p id="empty" hidden>По этому сочетанию ничего не найдено. Измените класс, учебник или тему.</p>
<details class="note" style="margin-top:30px"><summary>Источники и границы подборки</summary><p>Темы сверены с картами и прочитанными оглавлениями конкретных учебников, указанными в каждом комплекте. Открытые методические пособия и издательские фрагменты использованы для сверки школьного формата. Дополнительно предоставленные сборники Ершовой и Голобородько просмотрены по оглавлениям и выборке работ. Полные тексты всех сборников получить не удалось. В теме «Квадратные корни» для 8 класса предусмотрены стандартный и повышенный уровни.</p><p>Для числовых и символьных ответов предусмотрена автоматическая проверка. Доказательства и объяснения требуют отдельной проверки учителем. Работы ещё не проходили апробацию в классах.</p><p><a href="istochniki.html">Что удалось найти в открытых источниках</a></p></details>
</main><div id="numbering-download-status" role="status" aria-live="polite" aria-busy="true">Готовлю скачивание с номерами. Если кнопки остаются недоступны, обновите страницу.</div>
{numbering_markup()}<script defer src="/assets/assistant/navigator-data.js?v=20261105-site1"></script><script defer src="/assets/assistant/navigator-widget.js?v=20261105-site1"></script></body></html>'''


def build_pack(pack):
    assert len(pack['variants']) == 4, pack['id']
    paths = [make_pdf(pack, kind, teacher) for kind in FILES for teacher in (False, True)]
    for kind in FILES:
        make_pdf(pack, kind, compact=True)
    zip_files(OUT / pack['id'] / 'komplekt.zip', paths)
    return {'id': pack['id'], 'title': pack['title'], 'grade': pack['grade'],
            'subject': pack['subject'], 'books': pack['books'],
            'files': [{'path': p.relative_to(OUT).as_posix(),
                       'sha256': hashlib.sha256(p.read_bytes()).hexdigest()} for p in paths]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pack', help='Rebuild one PDF set, its manifest entry and both archives.')
    options = parser.parse_args()
    packs = load_packs()
    OUT.mkdir(parents=True, exist_ok=True)
    if options.pack:
        selected = next((p for p in packs if p['id'] == options.pack), None)
        if selected is None:
            parser.error(f'Unknown pack: {options.pack}')
        manifest_file = OUT / 'manifest.json'
        manifest = json.loads(manifest_file.read_text())
        index = next(i for i, row in enumerate(manifest) if row['id'] == options.pack)
        manifest[index] = build_pack(selected)
        saved = json.loads((OUT / 'bank.json').read_text())
        saved[next(i for i, p in enumerate(saved) if p['id'] == options.pack)] = selected
        (OUT / 'bank.json').write_text(json.dumps(saved, ensure_ascii=False, indent=2) + '\n')
        (OUT / 'index.html').write_text(page_html(saved))
        paths = [OUT / f['path'] for row in manifest for f in row['files']]
        zip_files(OUT / 'mathexam-raboty-pdf.zip', paths)
        finish_pairs(saved)
        manifest_file.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
        return
    manifest = [build_pack(pack) for pack in packs]
    paths = [OUT / f['path'] for row in manifest for f in row['files']]
    (OUT / 'bank.json').write_text(json.dumps(packs, ensure_ascii=False, indent=2) + '\n')
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    (OUT / 'index.html').write_text(page_html(packs))
    research = json.loads((ROOT / 'tools/teacher-source-research.json').read_text())
    received = json.loads((ROOT / 'tools/teacher-uploaded-source-review.json').read_text())
    received_rows = ''.join('<tr><td>'+html.escape(r['title'])+' ('+str(r['year'])+')</td><td>'+html.escape('; '.join(r['notes']))+'</td></tr>' for r in received['sources'])
    received_html = '<h2>Дополнительно предоставленные сборники</h2><p>Сверены титулы, оглавления, отдельные ответы и 12 образцов уровня А. Полная постраничная проверка этих книг не проводилась. Для старого издания алгебры 2005 года обнаружен пропуск страниц 54–55; доступно также издание 2013 года.</p><div class="scroll"><table><thead><tr><th>Издание</th><th>Результат осмотра</th></tr></thead><tbody>'+received_rows+'</tbody></table></div><p>В каждом формате сохранены одни и те же задания. Время указано ориентировочно, его можно изменить с учётом подготовки класса.</p>'
    rows = ''.join('<tr><td>'+html.escape(r['title'])+'</td><td>'+html.escape(r['read_scope'])+
                   '</td><td>'+html.escape(r['notes'])+'</td><td><a href="'+html.escape(r['url'],quote=True)+
                   '">Официальный источник</a></td></tr>' for r in research)
    (OUT / 'istochniki.html').write_text('''<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Источники подборки работ для преподавателей | MathExam</title>
<meta name="description" content="Официальные методические материалы и издательские фрагменты для сверки тем самостоятельных и контрольных работ MathExam.">
<link rel="canonical" href="https://mathexam.space/pedagogam/raboty/istochniki.html">
<style>body{font:17px/1.55 system-ui,sans-serif;max-width:1100px;margin:auto;padding:25px;color:#20352d}table{border-collapse:collapse;width:100%;font-size:14px}td,th{border:1px solid #c4d0c0;padding:12px;text-align:left;vertical-align:top;overflow-wrap:anywhere}a{color:#246246}.scroll{overflow:auto}</style></head><body>
<p><a href="/pedagogam/raboty/">← Самостоятельные и контрольные работы</a></p><h1>Источники и образцы школьного контроля</h1>
<p>Состояние поиска: 5 ноября 2026 года. Полный открытый текст найден не для каждого пособия. Ниже указано, что удалось прочитать: описание, фрагмент, оглавление или полную книгу. Карточка издательства не считается прочитанным сборником.</p>
<p>Из этих книг не копировались готовые варианты. Они помогают сверять темы, методы и формат; опубликованные задания составлены для MathExam. В теме «Квадратные корни» для 8 класса варианты 3 и 4 имеют повышенную сложность.</p>
<div class="scroll"><table><thead><tr><th>Пособие</th><th>Что прочитано</th><th>Примечание</th><th>Ссылка</th></tr></thead><tbody>'''+rows+'</tbody></table></div>'+received_html+'<script defer src="/assets/assistant/navigator-data.js?v=20261105-site1"></script><script defer src="/assets/assistant/navigator-widget.js?v=20261105-site1"></script></body></html>')
    zip_files(OUT / 'mathexam-raboty-pdf.zip', paths)
    finish_pairs(packs)
    print(f'Built {len(packs)} topic packs; {len(paths)} PDFs; {len(paths) * 4} PDF pages.')


if __name__ == '__main__':
    main()
