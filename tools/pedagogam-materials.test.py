#!/usr/bin/env python3
"""Recompute numeric answers from published questions and check artifact links."""
import ast
import base64
import fitz
import html
from io import BytesIO
from docx import Document
from teacher_percent_word import render_percent_word
from fractions import Fraction as F
from html.parser import HTMLParser
import json
import math
import operator
from pathlib import Path
import re
from urllib.parse import urlsplit
import zipfile
from public_navigator_preservation import restore_public_navigator

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'pedagogam/materialy'
packs=json.loads((OUT/'materials.json').read_text())
ops={ast.Add:operator.add,ast.Sub:operator.sub,ast.Mult:operator.mul,ast.Div:operator.truediv}

def calc(s):
    s=s.strip().rstrip('.').replace('−','-').replace('·','*').replace(':','/').replace(',','.')
    def walk(n):
        if isinstance(n,ast.Constant) and isinstance(n.value,(int,float)):
            return F(str(n.value))
        if isinstance(n,ast.BinOp) and type(n.op) in ops:return ops[type(n.op)](walk(n.left),walk(n.right))
        if isinstance(n,ast.UnaryOp) and isinstance(n.op,ast.USub):return -walk(n.operand)
        raise ValueError(s)
    return walk(ast.parse(s,mode='eval').body)

def first(answer):return F(re.search(r'\d+(?:[,.]\d+)?(?:/\d+)?',answer)[0].replace(',','.'))
def nums(q):return [int(x) for x in re.findall(r'\d+',q)]
checks=0
for pack in packs:
    for v in pack['variants']:
        for i,(q,a) in enumerate(v['tasks']):
            slug=pack['slug']
            if slug=='diagnostika-vychisleniy':
                if i in (0,1,2,3,5):assert calc(q.split(': ',1)[1])==first(a),(q,a)
                elif i==4:
                    x,y=re.findall(r'0,\d+',q);assert calc(x)>calc(y) and f'{x} > {y}' in a
                elif i==6:
                    n,d,total=nums(q);assert F(n,d)*total==first(a)
                else:
                    dividend,divisor,_=nums(q);assert F(dividend,divisor)==first(a)
            elif slug=='obyknovennye-drobi':
                if i==0:
                    total,part=nums(q);assert f'{part}/{total}' in a and f'{total-part}/{total}' in a
                elif i==1:
                    n,d,target,n2,d2,target2=nums(q);expected=[F(n,d)*target,F(n2,d2)*target2]
                    assert expected==[F(x) for x in nums(a)[:2]]
                elif i==2:
                    x,y=re.findall(r'\d+/\d+',q);assert F(x)>F(y) and f'{x} > {y}' in a
                elif i==3:assert calc(q.split(': ',1)[1].split('.')[0])==first(a)
                elif i==4:
                    x,y=re.findall(r'\d+/\d+',q)[:2];assert str(F(x)+F(y)) in a
                elif i==5:
                    x,y=re.findall(r'\d+/\d+',q);assert 1-F(x)-F(y)==first(a)
            elif slug=='procenty':
                ns=nums(q)
                if i==0:expected=ns[0]*F(ns[1],100)
                elif i==1:expected=F(ns[0]*100,ns[1])
                elif i==2:expected=F(ns[1]*100,ns[0])
                elif i==3:
                    discount=ns[0]*F(ns[1],100)
                    assert nums(a)[:2]==[discount,ns[0]-discount],(q,a)
                    expected=discount
                elif i==4:expected=F(ns[1],1)/(1-F(ns[0],100))
                else:
                    assert i==5
                    raised=ns[0]*(1+F(ns[1],100))
                    expected=raised*(1-F(ns[2],100))
                    assert raised in nums(a), (q,a)
                    if expected==ns[0]:
                        assert 'вернулась' in a, (q,a)
                    else:
                        assert nums(a)[1]==abs(ns[0]-expected), (q,a)
                        assert ('дороже' if expected>ns[0] else 'дешевле') in a, (q,a)
                assert expected==first(a),(q,a,expected)
            elif slug=='lineynye-uravneniya':
                if i<5:
                    equation=q if i<4 else q.split(': ',1)[1].split(';')[0]
                    left,right=equation.rstrip('.').split('=')
                    def val(s,x):
                        s=re.sub(r'(\d)x',r'\1*x',s)
                        s=re.sub(r'(\d)\(',r'\1*(',s)
                        return calc(s.replace('x',str(x)))
                    slope=(val(left,1)-val(right,1))-(val(left,0)-val(right,0))
                    root=(val(right,0)-val(left,0))/slope
                else:
                    quantity,extra,total=nums(q);root=F(total-extra,quantity)
                assert f'x = {root}' in a,(q,a,root)
            elif slug=='ravenstvo-treugolnikov':
                # Verify numerical conclusions independently of the proof text.
                values=nums(q)
                if i==4:
                    assert len(values)==3 and sum(values)>2*max(values)
                assert first(a)==(values[0] if i in (0,3) else 180-sum(values) if i==2 else sum(values) if i==4 else F(values[0],2))
            else: raise AssertionError(slug)
            checks+=1

# Two valid non-congruent triangles with AB=5, AC=4, angle ABC=30 degrees.
ax,ay=5*math.cos(math.pi/6),2.5
bases=[ax-math.sqrt(16-ay*ay),ax+math.sqrt(16-ay*ay)]
assert 0<bases[0]<bases[1]
for base in bases:assert math.isclose(math.hypot(ax-base,ay),4)
for sides in [(5,6,7),(4,7,8)]:assert sum(sides)-max(sides)>max(sides)

class Links(HTMLParser):
    def __init__(self):super().__init__();self.urls=[]
    def handle_starttag(self,tag,attrs):
        if tag in ('a','link'):
            self.urls.extend(v for k,v in attrs if k=='href')

link_count=0
for page in [ROOT/'pedagogam/index.html',*OUT.glob('*/index.html')]:
    parser=Links();parser.feed(page.read_text())
    for href in parser.urls:
        url=urlsplit(href)
        if url.scheme and url.netloc!='mathexam.space':continue
        if not url.path:continue
        path=ROOT/url.path.lstrip('/') if url.path.startswith('/') else page.parent/url.path
        if url.path.endswith('/'):path=path/'index.html'
        assert path.is_file(),(page,href)
        link_count+=1
# The class handout has two different links per topic, left to right.
# Check the PDF annotations in reading order, independently of the viewer.
guides = ROOT / 'downloads/pedagogam'
with fitz.open(guides / 'MathExam-QR.pdf') as leaflet:
    assert len(leaflet) == 1
    links = sorted(leaflet[0].get_links(), key=lambda v: (v['from'].y0, v['from'].x0))
    expected = [
        f'https://mathexam.space/pedagogam/class.html?set={topic}&hints={mode}'
        for topic in ('procenty', 'drobi', 'delenie', 'uravneniya', 'treugolniki')
        for mode in (1, 0)
    ]
    assert [v.get('uri') for v in links] == expected + ['https://mathexam.space/pedagogam/#lesson-board']

# Page numbers in the combined edition differ from the counters on the source sheets.
with fitz.open(guides / 'MathExam-Teacher-Studio.pdf') as book:
    assert len(book) == 35
    assert [entry[2] for entry in book.get_toc()] == [1, 2, 6, 18, 22, 26, 34]
    for number, page in enumerate(book, 1):
        targets = {2, 6, 18, 22, 24, 26, 34} if number == 1 else {1}
        if number == 5:
            targets.add(16)
        if 22 <= number <= 25:
            targets.update([number + 4, number + 8])
        assert {link['page'] + 1 for link in page.get_links()} == targets, number
    assert 'К-46' in book[15].get_text()
    assert 'ЛИСТ 07' in book[23].get_text()
    assert 'Неизвестное ребро' in book[31].get_text()

assert sum(len(v['tasks']) for p in packs for v in p['variants'])==128
percent, = [p for p in packs if p['slug']=='procenty']
assert [v['name'] for v in percent['variants']]==['А','Б','В','Г']
assert len({q for v in percent['variants'] for q,a in v['tasks']})==24
page=(OUT/'procenty/index.html').read_text()
assert 'Четыре варианта' in page and '/pedagogam/compact/procenty/samostoyatelnaya.pdf' in page
def clean(text):return ''.join(text.split())
with fitz.open(OUT/'procenty/zadaniya.pdf') as sheets, fitz.open(OUT/'procenty/otvety.pdf') as keys:
    assert len(sheets)==4 and len(keys)==5
    for index,v in enumerate(percent['variants']):
        assert len(v['tasks'])==6
        sheet=clean(sheets[index].get_text())
        key=clean(keys[index].get_text())
        assert 'Вариант'+v['name'] in sheet and 'вариант'+v['name'] in key
        for no,(q,a) in enumerate(v['tasks'],1):
            assert clean(f'{no}. {q}') in sheet and clean(a) not in sheet, q
            assert clean(f'{no}. {a}') in key, a
            assert html.escape(q) in page and html.escape(a) in page
    for field in ['teacher','rubric','route']:
        assert clean(percent[field]) in clean(keys[4].get_text())

for teacher in [False, True]:
    raw=render_percent_word(percent, teacher)
    assert raw==render_percent_word(percent, teacher)
    edited=Document(BytesIO(raw))
    text='\n'.join(paragraph.text for paragraph in edited.paragraphs)
    assert (percent['rubric'] in text)==teacher
    for variant in percent['variants']:
        assert 'Вариант '+variant['name'] in text
        for question,solution in variant['tasks']:
            assert (question in text)!=teacher and (solution in text)==teacher

with zipfile.ZipFile(OUT/'mathexam-5-komplektov.zip') as z:
    assert len(z.namelist())==20 and z.testzip() is None
    for p in packs:
        for filename in ('index.html','zadaniya.pdf','otvety.pdf') + (() if p['slug']=='procenty' else ('compact.pdf',)):
            rel=p['slug']+'/'+filename
            published=(OUT/rel).read_bytes()
            expected=published
            if filename=='index.html':
                expected=restore_public_navigator('pedagogam/materialy/'+rel, published)
                assert expected != published and b'/assets/assistant/navigator-' not in expected, rel
            assert z.read(rel)==expected, rel
# Both versions of the workshop must produce the same offline pupil exercise.
grid = ROOT / 'downloads/pedagogam'
catalog = 'https://mathexam.space/pedagogam/50-trenazherov/'
with zipfile.ZipFile(grid / 'MathExam-Web.zip') as z:
    assert z.testzip() is None
    assert len(z.namelist()) == len(set(z.namelist()))
    home = z.read('START.html').decode()
    for target in re.findall(r'href="([^"#]+)', home):
        assert target in z.namelist(), target
    assert 'teacher/masterskaya.html' in home and 'teacher/editor.html' in home
    assert z.read('class/uchenik.pdf') == (grid / 'grid-sheet.pdf').read_bytes()
    assert z.read('teacher/editor.html') == (grid / 'grid-editor.html').read_bytes()
    pupil = z.read('class/trenazher.html')
    assert catalog.encode() in pupil and b'id="goTeacher"' not in pupil
    for source in [grid / 'grid-editor.html', ROOT / 'school-discovery/grid-area.html']:
        template = re.search(r"const studentTemplate='([^']+)'", source.read_text())
        assert base64.b64decode(template[1], validate=True) == pupil, source
prompts = list((ROOT / 'downloads/trainer-practice-50').glob('*-deepseek-prompt.md'))
assert len(prompts) == 50
for prompt in prompts:
    assert catalog in prompt.read_text().split('## Запрос', 1)[1], prompt
print(f'PEDAGOGAM_MATERIALS_OK: {checks} recomputed numeric tasks; SSA counterexample; {link_count} local links; exact ZIP contents.')

if __name__ == '__main__':
    import subprocess
    import sys
    subprocess.run([sys.executable, str(ROOT/'scripts/validate-raboty-invariants.py')], check=True)
