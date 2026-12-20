#!/usr/bin/env python3
"""Independent question-derived math and delivered Word package contracts."""
from fractions import Fraction
import fitz
import hashlib
import json
from pathlib import Path
import re
import zipfile
from lxml import etree
import sympy as S
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'pedagogam/raboty'
source=json.loads((OUT/'word-packs.json').read_text())
manifest=json.loads((OUT/'word-manifest.json').read_text())
NS={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
    'm':'http://schemas.openxmlformats.org/officeDocument/2006/math',
    'v':'urn:schemas-microsoft-com:vml',
    'r':'http://schemas.openxmlformats.org/package/2006/relationships'}
x,y,k=S.symbols('x y k')
checks=0
def require(condition,message):
    global checks
    checks+=1
    assert condition,message
def maths(text):return re.findall(r'\[\[(.*?)\]\]',text)
def plain(text):return re.sub(r'\[\[(.*?)\]\]',r'\1',text)
def expr(text):
    normalized=text.replace('−','-').replace('·','*').replace('°','').replace(':','/')
    require(bool(re.fullmatch(r'[0-9xyk+*/().\s-]+',normalized)),('expression alphabet',text))
    return parse_expr(normalized,local_dict={'x':x,'y':y,'k':k},transformations=standard_transformations+(implicit_multiplication_application,))
def equal(a,b,label):require(S.simplify(a-b)==0,label)
def numeric_solution_lines(task,substitutions):
    for step in task['solution']:
        for equation in maths(step):
            parts=equation.split('=')
            if len(parts)>1:
                values=[expr(p).subs(substitutions) for p in parts]
                for value in values[1:]:equal(value,values[0],(task['id'],'solution',equation))

require(len(source['packs'])==3,'three topics')
require({p['title'] for p in source['packs']}=={'Минус перед скобками','Сумма углов треугольника','Линейные графики ОГЭ'},'approved subjects')
require(hashlib.sha256((ROOT/source['bankPath']).read_bytes()).hexdigest()==source['bankSha256'],'existing bank unchanged')
bank={p['id']:p for p in json.loads((ROOT/source['bankPath']).read_text())}
require(len(bank)==145,'existing topic count')
# The independent templates replace all 48 previous questions. Preserve
# provenance per question without borrowing values from outdated PDF tasks.
origins=ROOT/'tools/teacher-word-origins.json'
require(hashlib.sha256(origins.read_bytes()).hexdigest()=='7bad11cf131b5c0c39887106940bdf194511ddbac7a77cbbc72c6d6279c35f73','reviewed Word revision')
records=json.loads(origins.read_text())['changes']
require(len(records)==48,'48 documented changes')
current_prompts={t['q'] for p in bank.values() for v in p['variants'] for kind in ('sr','kr') for t in v[kind]}

def check_signs(task,number):
    values=maths(task['prompt'])
    require(len(values)==(2 if number==4 else 1),'expression with optional substitution')
    formula=values[0].split('=')
    require('− (' in formula[0] or '−(' in formula[0], 'minus before brackets')
    original=expr(formula[0])
    results=maths(task['answer'])
    answer=expr(results[0])
    equal(original,answer,(task['id'],'expanded answer'))
    require('(' not in results[0] and S.Poly(answer,x).total_degree()==1,'simplified polynomial')
    if number==3:
        wrong=expr(formula[1])
        require(original!=wrong and S.simplify(original-wrong).is_positive,'real error to diagnose')
        equal(wrong.subs(x,0),-answer.subs(x,0),'opposite constant sign')
        equal(S.diff(wrong,x),S.diff(original,x),'unchanged coefficient')
    if number==4:
        given=expr(values[-1].split('=')[1])
        require(given<0 and len(results)==2,'substitute negative argument')
        equal(expr(results[-1]),original.subs(x,given),'numerical answer')
    for step in task['solution']:
        for chain in maths(step):
            parts=chain.split('=')
            if len(parts)>1:
                expected=original if 'x' in parts[0] else original.subs(x,given)
                for part in parts:equal(expr(part),expected,(task['id'],'every transformation'))


def check_angles(task,number):
    angles=list(map(int,re.findall(r'(\d+)°',task['prompt'])))
    require(all(0<a<180 for a in angles),'positive given angles')
    outputs=[expr(a) for a in maths(task['answer'])]
    require(all(0<a<180 and a.is_Integer for a in outputs),'valid degree measures')
    if number==1:
        c,=outputs
        equal(sum(angles)+c,180,'triangle sum')
        expected='тупоугольный' if max(*angles,c)>90 else 'остроугольный'
        require(expected in task['answer'] and max(*angles,c)!=90,'classification by angles')
    if number==2:
        small,large=outputs
        equal(large+small,90,'complementary angles')
        equal(large-small,angles[0],'given difference')
    if number==3:
        base,apex=outputs
        require('∠A = ∠C' in task['answer'] and '∠B =' in task['answer'],'equal base angles')
        equal(base*2+apex,180,'isosceles triangle sum')
        equal(base-apex,angles[0],'given apex difference')
    if number==4:
        half,=outputs
        exterior,a=angles
        equal(a+2*half+(180-exterior),180,'exterior angle and bisector')
    numeric_solution_lines(task,{})


def point(text):
    return tuple(expr(v) for v in text.strip('()').split(';'))


def check_graphs(task,number):
    equations=maths(task['prompt'])
    function=expr(equations[0].split('=')[1])
    require(S.Poly(function,x).total_degree()==1,'linear source formula')
    results=maths(task['answer'])
    if number==1:
        given=expr(equations[-1].split('=')[1]);expected=function.subs(x,given)
        equal(expr(results[0]),expected,task['id'])
        numeric_solution_lines(task,{x:given,y:expected})
    elif number==2:
        px,py=point(equations[1])
        roots=S.solve(function.subs(x,px)-py,k)
        require(len(roots)==1,'unique slope')
        equal(expr(results[0].split('=')[1]),roots[0],task['id'])
        numeric_solution_lines(task,{k:roots[0]})
    elif number==3:
        graph=task['graph'];require(graph['range']==6,'shared grid scale')
        equal(S.diff(function,x),graph['k'],'plotted slope')
        equal(function.subs(x,0),graph['b'],'plotted intercept')
        pts=[point(text) for text in results]
        require(len(pts)==2 and pts[0]!=pts[1],'two distinct construction points')
        for px,py in pts:equal(function.subs(x,px),py,'point lies on line')
        require(pts==[tuple(p) for p in graph['points']],'drawn points equal teacher answer')
        require(all(-6<=c<=6 for pt in pts for c in pt),'construction points visible on grid')
        substitutions=maths(task['solution'][0])
        require(len(substitutions)==4,'two explicit construction substitutions')
        for offset in [0,2]:
            px=expr(substitutions[offset].split('=')[1]);py=expr(substitutions[offset+1].split('=')[1])
            equal(function.subs(x,px),py,'teacher construction substitution')
            require((px,py)==pts[offset//2],'substitution matches construction point')
    else:
        first,second,area=results
        points=[point(first),point(second)]
        require(points[0][1]==0 and points[1][0]==0,'ordered Ox/Oy intercepts')
        for px,py in points:equal(function.subs(x,px),py,'axis intercept on source line')
        equal(abs(S.det(S.Matrix(points)))/2,expr(area),'triangle area')
        for step,(px,py) in zip(task['solution'][:2],points):
            numeric_solution_lines(dict(task,solution=[step]),{x:px,y:py})
        numeric_solution_lines(dict(task,solution=task['solution'][2:]),{})


ids=set();count=0
for pack in source['packs']:
    require(pack['bankId'] in bank,'linked topic')
    require(len(pack['variants'])==4,pack['id'])
    require([v['name'] for v in pack['variants']]==['1','2','3','4'],'variant identities')
    prompts=[]
    for variant in pack['variants']:
        tasks=variant['tasks']
        require(len(tasks)==4,'four questions')
        require([t['points'] for t in tasks]==[1,1,2,2],'equivalent scoring')
        for number,task in enumerate(tasks,1):
            require(task['id'] not in ids,'unique question identity');ids.add(task['id']);count+=1
            origin=task['origin']
            require((origin['bankId'],origin['variant'],origin['question'],origin['mode'])==
                    (pack['bankId'],variant['name'],number,'independent'),'explicit provenance')
            record=records[task['id']]
            require(record['previous']!=record['current']==plain(task['prompt']),'changed question')
            require(record['current'] not in current_prompts,'independent supplement')
            require(len(task['solution'])>0,'teacher explanation')
            prompts.append(task['prompt'])
            {'minus-pered-skobkami':check_signs,'summa-uglov-treugolnika':check_angles,
             'lineynye-grafiki-oge':check_graphs}[pack['id']](task,number)
    require(len(set(prompts))==16,'distinct numerical variants')
require(count==48 and ids==set(records),'48 verified questions')

def check_editable_math():
    from docx import Document
    from teacher_word_math import append_text
    doc=Document()
    def formula(text,tex=False):
        p=doc.add_paragraph()
        append_text(p,text,tex=tex)
        return p._p
    def content(p,path):
        return ''.join(p.xpath('.//'+path+'//m:t/text()'))
    p=formula('Найдите (x − 3)²/x, 1/2π и 3/√(x + 2) при x > 0.')
    require(len(p.xpath('.//m:f'))==3,'three editable fractions')
    require(content(p,'m:num/m:sSup/m:e')=='(x − 3)','power of entire bracket')
    require(content(p,'m:num/m:sSup/m:sup')=='2','power inside numerator')
    require(content(p,'m:den')=='x2x + 2','coefficient does not absorb following factor')
    require(content(p,'m:den/m:rad/m:e')=='x + 2','radicand in denominator')
    p=formula('log_(1/3)(x) и 4^(−3/2), aₙ₊₁.')
    require(content(p,'m:sSub/m:sub/m:f/m:den')=='3','fractional log base')
    require(content(p,'m:sSup/m:sup/m:f/m:num')=='3','fractional exponent')
    require(content(p,'m:sSub/m:sub').endswith('n+1'),'full sequence index')
    p=formula(r'а) $\sqrt{\frac{25}{64}}$ $\qquad$ б) $\frac{\sqrt{(x-3)^2}}{\sqrt{7}-2}$',True)
    require(content(p,'m:rad/m:e/m:f/m:num')=='25','nested TeX fraction')
    require(content(p,'m:f/m:num/m:rad/m:e/m:sSup/m:e')=='(x−3)','power under a radical')
    require(content(p,'m:f/m:den/m:rad/m:e')=='7','nested TeX denominator')
    require(not re.search(r'[$\\^_]', ''.join(p.xpath('.//m:t/text()|.//w:t/text()'))),'no raw TeX')
    p=formula('Скорость 30 км/ч.\nВремя 1/2 ч.')
    require('км/ч' in p.text and len(p.xpath('.//w:br'))==1,'units and manual line breaks')


check_editable_math()


def check_printable_keys(pack,path):
    # Validate every distributed answer, worked step and scoring rule in the
    # PDF itself, not only the inputs to the renderer.
    compact=lambda s:re.sub(r'\s+','',plain(s))
    with fitz.open(path) as pdf:
        require(len(pdf)==4,'four teacher pages')
        for page,variant in zip(pdf,pack['variants']):
            fields=['Вариант '+variant['name'],pack['title'],'Ответы и решения']
            for i,task in enumerate(variant['tasks'],1):
                fields.extend([f'Задание {i}',task['answer'],*task['solution']])
            fields.extend(['Критерии оценивания',pack['teacherNote'],'Всего 6 баллов'])
            text=compact(page.get_text())
            start=0
            for field in fields:
                position=text.find(compact(field),start)
                require(position>=0,(path,variant['name'],field,'printed teacher content'))
                start=position+len(compact(field))
            for x0,y0,x1,y1,*data in page.get_text('words'):
                require(20<x0<x1<page.rect.width-20 and 15<y0<y1<page.rect.height-15,'printable margins')
            graph=variant['tasks'][2].get('graph')
            if graph:
                lines=[d for d in page.get_drawings() if d['width']==1.5 and d['items'][0][0]=='l']
                require(len(lines)==1,'one answer graph')
                _,a,b=lines[0]['items'][0]
                require(a.x!=b.x and abs((a.y-b.y)/(b.x-a.x)-graph['k'])<.001,'printed slope')
                dots=[d for d in page.get_drawings() if d['type']=='f' and d['items'][0][0]=='c']
                require(len(dots)==2,'both construction points printed')
                for dot in dots:
                    u,v=(dot['rect'].tl+dot['rect'].br)/2
                    require(abs(v-a.y+graph['k']*(u-a.x))<.001,'printed marker lies on graph')


for pack in source['packs']:
    check_printable_keys(pack,OUT.parent/'compact'/pack['bankId']/'word-otvety.pdf')

require(manifest['tasks']==48 and manifest['variants']==12 and len(manifest['files'])==7,'artifact counts')
require(hashlib.sha256((OUT/'word-packs.json').read_bytes()).hexdigest()==manifest['sourceSha256'],'manifest source identity')
for row in manifest['files']:
    path=OUT/row['path'];data=path.read_bytes()
    require(len(data)==row['bytes'] and hashlib.sha256(data).hexdigest()==row['sha256'],'delivered file identity')
    with zipfile.ZipFile(path) as z:
        require(z.testzip() is None,'DOCX CRC')
        require('[Content_Types].xml' in z.namelist() and 'word/document.xml' in z.namelist(),'DOCX structure')
        for name in z.namelist():
            if name.endswith('.xml') or name.endswith('.rels'):etree.fromstring(z.read(name))
            require(not name.startswith('word/media/'),'editable vectors and math, no bitmap content')
            if name.endswith('.rels'):
                rels=etree.fromstring(z.read(name))
                require(not rels.xpath('//*[@TargetMode="External"]'),'no external relationship')
        tree=etree.fromstring(z.read('word/document.xml'))
        text=''.join(tree.xpath('//w:t/text()|//m:t/text()',namespaces=NS))
        require('[[' not in text and ']]' not in text,'no authoring markup leaks')
        require(not tree.xpath('//w:ins|//w:del|//w:documentProtection',namespaces=NS),'clean editable file')
        page_breaks=tree.xpath('//w:br[@w:type="page"]',namespaces=NS)
        require(len(page_breaks)==row['expectedPages']-1,'explicit variant page boundaries')
        titles=tree.xpath('//w:p[w:pPr/w:pStyle[@w:val="Title"]]',namespaces=NS)
        require(len(titles)==row['expectedPages'],'descriptive Word Title style on every sheet')
        if row['role']=='student':
            require('Ответ:' not in text and 'Ответы и решения' not in text,'no teacher answer in student file')
            require(not tree.xpath('//v:line[@strokeweight="1.5pt"]|//v:oval',namespaces=NS),'blank construction grid')
        if row.get('topic'):
            pack=next(p for p in source['packs'] if p['id']==row['topic'])
            for variant in pack['variants']:
                for task in variant['tasks']:
                    expected=plain(task['prompt']) if row['role']=='student' else plain(task['answer'])
                    require(expected in text,(row['path'],task['id'],'delivered question or answer'))
                    if row['role']=='answers':
                        require(all(plain(s) in text for s in task['solution']),'complete teacher solution')
                        require(pack['teacherNote'] in text,'teacher criteria')
        if row.get('topic')=='lineynye-grafiki-oge':
            groups=tree.xpath('//v:group',namespaces=NS);require(len(groups)==4,'one native grid per variant')
            for i,group in enumerate(groups):
                require(group.xpath('./v:line[@from="240,32"][@to="240,440"]/v:stroke[@startarrow="block"]',namespaces=NS),'visible upward vertical axis')
                for box in group.xpath('./v:rect[v:textbox]',namespaces=NS):
                    require('width:50;' in box.get('style'),'signed labels have enough width')
                    require(box.get('filled')=='t' and box.get('fillcolor')=='#FFFFFF','readable label background')
                if row['role']=='answers':
                    line=group.xpath('./v:line[@strokeweight="1.5pt"]',namespaces=NS)
                    require(len(line)==1,'one plotted answer line')
                    require(all(group.index(box)>group.index(line[0]) for box in group.xpath('./v:rect[v:textbox]',namespaces=NS)),'labels render above the plotted line')
                    require(Fraction(line[0].get('from').split(',')[0])<Fraction(line[0].get('to').split(',')[0]),'left-to-right VML line for office import')
                    for endpoint in ['from','to']:
                        px,py=map(Fraction,line[0].get(endpoint).split(','))
                        mx=(px-240)/32;my=(240-py)/32
                        graph=pack['variants'][i]['tasks'][2]['graph']
                        require(my==mx*graph['k']+graph['b'],'actual Word line endpoints match question')
                        require(max(abs(mx),abs(my))==6,'line clipped to grid boundary')
                    markers=group.xpath('./v:oval',namespaces=NS)
                    require(len(markers)==2,'both points drawn')
                    for marker,(px,py) in zip(markers,graph['points']):
                        require(f'left:{236+32*px};top:{236-32*py};' in marker.get('style'),'drawn point matches solution')
        if row['role']=='error-review':
            for field in ['Условие задания','Мой ответ и место ошибки','Почему появилась ошибка','Исправленное решение','Проверка и следующий шаг']:
                require(field in text,'blank error-review fields')
            require('Ответ:' not in text,'blank error review')
        settings=etree.fromstring(z.read('word/settings.xml'))
        require(not settings.xpath('//w:documentProtection|//w:trackRevisions',namespaces=NS),'no edit restriction')

with zipfile.ZipFile(OUT/source['archive']) as z:
    require(z.testzip() is None,'archive CRC')
    require(set(z.namelist())=={r['path'] for r in manifest['files']},'exact seven-file archive membership')
    for row in manifest['files']:require(z.read(row['path'])==(OUT/row['path']).read_bytes(),'archive bytes equal downloads')
require(hashlib.sha256((OUT/source['archive']).read_bytes()).hexdigest()==manifest['archive']['sha256'],'archive hash')
frozen=[]
for path in sorted(OUT.rglob('*')):
    if path.suffix in ['.pdf','.zip'] and path.name!=source['archive']:
        frozen.append([str(path.relative_to(OUT)),hashlib.sha256(path.read_bytes()).hexdigest()])
require(len(frozen)==source['preservedPdfCollection']['files'],'preserved PDF/archive path set')
require(hashlib.sha256(json.dumps(frozen,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()==source['preservedPdfCollection']['sha256'],'all existing PDF/archive bytes preserved')
from teacher_editable import build as check_complete_word
check_complete_word(check=True)
print(json.dumps({'status':'PASS','checks':checks,'questions':count,'docx':7,'variants':12,'nativeGraphPages':8,'preservedPdfAndArchives':len(frozen)},ensure_ascii=False))
