"""Build the extra practice series and its release manifest. Use --check in CI."""
from pathlib import Path
import hashlib
import io
import json
import runpy
import subprocess
import sys
import zipfile

import fitz
from docx import Document
from docx.shared import Mm, Pt
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from xml.sax.saxutils import escape

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / 'pedagogam/praktikum'
sys.path.insert(0,str(HERE.parent))
layout = runpy.run_path(str(HERE.parent/'build-pedagogam-materials.py'))
paragraph, style = layout['paragraph'], layout['STYLE']
W, H = layout['WIDTH'], layout['HEIGHT']
works = json.loads(subprocess.check_output(['node', str(HERE/'export.mjs')]))
checking = '--check' in sys.argv
labels = 'АБВГ'


# Pin every published byte, including font subsets and ZIP metadata. The
# system font build and compression library can differ on another runner.
# Additionally compare fresh builds by their complete page commands, text,
# font names and uncompressed Word parts, independently of the manifest.
manifest = HERE / 'artifacts.json'
hashes = {}


def check_pdf(name, published, fresh):
    with fitz.open(stream=published, filetype='pdf') as saved, fitz.open(stream=fresh, filetype='pdf') as built:
        assert not saved.is_repaired and saved.metadata == built.metadata, name
        assert len(saved) == len(built), name
        for a, b in zip(saved, built):
            page = f'{name} page {a.number+1}'
            assert (a.mediabox, a.cropbox, a.rotation) == (b.mediabox, b.cropbox, b.rotation), page
            assert a.read_contents() == b.read_contents(), f'Outdated print layout: {page}'
            assert a.get_text() == b.get_text(), f'Outdated text: {page}'
            assert a.get_fonts() == b.get_fonts(), f'Unexpected fonts: {page}'
            assert not a.get_images() and not a.get_links() and not a.first_annot, page


def check_bundle(published, expected):
    with zipfile.ZipFile(io.BytesIO(published)) as saved:
        assert saved.namelist() == list(expected) and saved.testzip() is None, 'Damaged or stale archive'
        for name, payload in expected.items():
            member = saved.read(name)
            if name.endswith('.docx'):
                with zipfile.ZipFile(io.BytesIO(payload)) as word_zip:
                    check_bundle(member, {part: word_zip.read(part) for part in word_zip.namelist()})
            else:
                # All XML, styles, relationships, images and the actual PDFs served on the site.
                assert member == payload, f'Outdated archive member: {name}'


def store(path, data):
    if checking:
        published = path.read_bytes()
        if path.suffix == '.pdf':
            check_pdf(path, published, data)
        elif path.suffix == '.zip':
            check_bundle(published, files)
        else:
            assert published == data, f'Outdated file: {path}'
    else:
        path.parent.mkdir(exist_ok=True, parents=True)
        path.write_bytes(data)
        published = data
    hashes[path.relative_to(OUT).as_posix()] = hashlib.sha256(published).hexdigest()
    return published


def pack_zip(files):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w') as out:
        for name, payload in files.items():
            out.writestr(zipfile.ZipInfo(name), payload, compress_type=zipfile.ZIP_DEFLATED)
    return buf.getvalue()


def render(w, mode):
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=(W, H), invariant=1)
    c.setAuthor('MathExam')
    c.setTitle(w['title']+' · '+{'work':'Рабочие листы','compact':'Карточки','keys':'Проверка'}[mode])
    points = sum(s['points'] for s in w['slots'])
    if mode=='keys':
        y = paragraph(c, 'MathExam   /   Ответы и критерии   /   '+w['grade'], H-38,10,14,bold=True)
        y = paragraph(c, w['title'], y-9,18,23,bold=True)-14
        y = paragraph(c, 'Варианты по порядку • А, Б, В, Г. Максимум — '+str(points)+' баллов.', y, 11, 14, bold=True)-7
        y = paragraph(c, 'В заданиях за 2 балла дайте 1 за верный ход и 1 за результат. Если требуется объяснение, один ответ не даёт полного балла.', y,10,13)-12
        for s in w['slots']:
            ans = '     '.join(f"{labels[i]}) {v['answer']}" for i,v in enumerate(s['variants']))
            y = paragraph(c,f"{s['num']}.  {ans}    ·    {s['points']} б.",y,10,14,bold=True)-3
            y = paragraph(c,s['teacherTrap'],y,10,13)-10
        c.showPage()
    else:
        half = mode=='compact' and w['id']!='triangles-congruence'
        for i,letter in enumerate(labels):
            offset = H/2 if half and i%2 else 0
            bottom = (H/2 if half and not offset else 0) + 32
            y = paragraph(c, w['title'],H-offset-34,12 if half else 16,16 if half else 20,bold=True)
            y = paragraph(c,f"Вариант {letter}    /    {w['grade']}    /    {w['minutes']}     ·     MathExam    /    Имя __________________", y-5,9,13)-8
            qs = [f"{s['num']}. {s['variants'][i]['prompt']}  ({s['points']} б.)" for s in w['slots']]
            if half:
                # Use the available half sheet for legible type and working space.
                for font, leading in [(12,17),(11,15),(10,13)]:
                    face = ParagraphStyle('card',parent=style,fontSize=font,leading=leading)
                    height = sum(Paragraph(escape(q),face).wrap(layout['CONTENT'],1000)[1] for q in qs)
                    gap = min(22,(y-max(48,bottom)-height)/len(qs))
                    if gap >= 5:
                        break
                assert gap >= 5, (w['id'],letter,gap)
                for q in qs:
                    y = paragraph(c,q,y,font,leading)-gap
            else:
                y = paragraph(c,'Покажите первый шаг и запишите решение. В задачах с величинами укажите единицы.',y,10,14)-9
                room = y - bottom - sum(Paragraph(escape(q),style).wrap(layout['CONTENT'],1000)[1] for q in qs)
                space = room/len(qs)
                assert space >= 34
                for q in qs:
                    y = paragraph(c,q,y)
                    c.setLineWidth(.35)
                    c.setStrokeColorRGB(.74,.8,.76)
                    for step in range(20,int(space)-5,19):
                        c.line(44,y-step,W-44,y-step)
                    y -= space
            assert y>=bottom-.1, (w['id'], letter, mode, y-bottom)
            if not half or offset:
                c.showPage()
            else:
                c.saveState()
                c.setDash(3,4)
                c.line(44,H/2,W-44,H/2)
                c.restoreState()
    c.save()
    with fitz.open(stream=buf.getvalue(),filetype='pdf') as pdf:
        assert len(pdf) == (1 if mode=='keys' else 2 if half else 4)
        for page in pdf:
            assert all(min(x,y,W-r,H-b)>27 for x,y,r,b,*_ in page.get_text('words'))
            assert '\ufffd' not in page.get_text()
        def norm(s):
            return ''.join(s.split())
        for i in range(4):
            for slot in w['slots']:
                variant = slot['variants'][i]
                if mode=='keys':
                    assert norm(labels[i]+') '+variant['answer']) in norm(pdf[0].get_text())
                else:
                    assert norm(variant['prompt']) in norm(pdf[i//2 if half else i].get_text()), (w['id'],i,variant)
    return buf.getvalue()


def word(w, keys):
    doc = Document()
    page = doc.sections[0]
    page.page_width, page.page_height = Mm(210), Mm(297)
    page.top_margin = page.bottom_margin = page.left_margin = page.right_margin = Mm(16)
    doc.styles['Normal'].font.name='DejaVu Sans'
    doc.styles['Normal'].font.size=Pt(11)
    for i,letter in enumerate(labels):
        if i: doc.add_page_break()
        doc.add_heading(w['title'],1)
        doc.add_paragraph(f"{'Ответы' if keys else 'Задания'} · {letter} · {w['grade']} · MathExam")
        for s in w['slots']:
            v=s['variants'][i]
            text = v['answer']+' · '+s['teacherTrap'] if keys else v['prompt']
            doc.add_paragraph(f"{s['num']}. {text} ({s['points']} б.)")
    buf=io.BytesIO()
    doc.save(buf)
    with zipfile.ZipFile(buf) as docx:
        return pack_zip({name:docx.read(name) for name in docx.namelist()})


catalog=[]
files={}
for w in works:
    wid=w['id']
    w['minutes']=f"{w['durationMin']} минут"
    w['diaryPrompt'] += ' Вопрос к первому заданию. ' + w['slots'][0]['question']
    catalog.append({k:w[k] for k in ('id','title','grade','umk','minutes','diaryPrompt')})
    for mode in ['compact','work','keys']:
        rel=wid+'/'+mode+'.pdf'
        files[rel]=store(OUT/rel,render(w,mode))
    for keys in (False,True):
        files[wid+('/keys.docx' if keys else '/work.docx')]=word(w,keys)
    for key in ('prompt','answer'):
        rows=[{'question':s['question'], 'values':[v[key] for v in s['variants']]} for s in w['slots']]
        store(OUT/wid/(key+'.json'), (json.dumps({'title':w['title'],'rows':rows}, ensure_ascii=False, indent=2)+'\n').encode())
store(OUT/'series.zip',pack_zip(files))
store(OUT/'catalog.json',(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n').encode())
if checking:
    pinned = json.loads(manifest.read_text())
    stale = sorted(k for k in pinned.keys() | hashes.keys() if pinned.get(k) != hashes.get(k))
    assert not stale, f'Changed release bytes: {stale}'
else:
    manifest.write_text(json.dumps(hashes, sort_keys=True, indent=2)+'\n')
print('Verified',len(works),'worksheets and',len(files),'ZIP entries.')
