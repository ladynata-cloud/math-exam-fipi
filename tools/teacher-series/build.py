"""Build the checked, extra practice series and separate diagnostic sheets. Use --check in CI."""
from pathlib import Path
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
paragraph, start, style = (layout[key] for key in ('paragraph','page_start','STYLE'))
W, H = layout['WIDTH'], layout['HEIGHT']
works = json.loads(subprocess.check_output(['node', str(HERE/'export.mjs')]))
checking = '--check' in sys.argv
labels = 'АБВГ'


def store(path, data):
    if checking:
        assert path.read_bytes() == data, f'Outdated file: {path}'
    else:
        path.parent.mkdir(exist_ok=True, parents=True)
        path.write_bytes(data)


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
        y = start(c,w,'Ответы и критерии',1)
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
        files[rel]=render(w,mode)
        store(OUT/rel,files[rel])
    for keys in (False,True):
        files[wid+('/keys.docx' if keys else '/work.docx')]=word(w,keys)
    for key in ('prompt','answer'):
        rows=[{'question':s['question'], 'values':[v[key] for v in s['variants']]} for s in w['slots']]
        store(OUT/wid/(key+'.json'), (json.dumps({'title':w['title'],'rows':rows}, ensure_ascii=False, indent=2)+'\n').encode())
store(OUT/'series.zip',pack_zip(files))
store(OUT/'catalog.json',(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n').encode())
for role,offset in [('pupils',0),('teacher',2)]:
    with fitz.open(ROOT/'books/ponimanie'/(role+'.pdf')) as source:
        for grade in range(5,12):
            i=grade-5+offset
            with fitz.open() as page:
                page.insert_pdf(source,from_page=i,to_page=i,links=False,annots=False)
                assert page[0].get_text()==source[i].get_text()
                store(OUT/'ponimanie'/f'{grade}-{role}.pdf',page.tobytes(garbage=4,deflate=True,no_new_id=True))
print('Verified',len(works),'worksheets,',len(files),'ZIP entries and 14 diagnostic sheets.')

# Reuse the edition-to-grade map. A multi-grade title cannot imply that every
# edition contains this topic in all grades.
from html.parser import HTMLParser
class Topics(HTMLParser):
    def __init__(self):
        super().__init__()
        self.items=[]
        self.current=None
        self.title=False

    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs)
        if tag=='article' and 'data-book-grades' in attrs:
            by_author={}
            for edition,grades in json.loads(attrs['data-book-grades']).items():
                for author in ['Виленкин','Петерсон','Мерзляк','Макарычев','Атанасян','Погорелов']:
                    if author in edition:
                        by_author[author]=sorted(set(by_author.get(author,[])+grades))
            self.current={'id':attrs['id'],'grade':attrs['data-grade'],'grades':json.loads(attrs['data-grades']),
                          'books':by_author,'title':''}
        if tag=='h2' and self.current:
            self.title=True

    def handle_data(self, text):
        if self.title:
            self.current['title']+=text

    def handle_endtag(self, tag):
        if tag=='h2':
            self.title=False
        if tag=='article' and self.current:
            assert self.current['title']
            self.items.append(self.current)
            self.current=None

topics=Topics()
topics.feed((OUT.parent/'raboty/index.html').read_text())
assert len(topics.items)==len({t['id'] for t in topics.items})==145
data={'topics':topics.items,'practice':catalog}
store(OUT.parent/'catalog-data.js',('// Generated by tools/teacher-series/build.py\nwindow.MathExamTeacherCatalog = '+
     json.dumps(data,ensure_ascii=False,indent=2)+';\n').encode())
