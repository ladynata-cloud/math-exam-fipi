"""Shared school typography for full A4, half-sheet handouts and answer keys.

The source is a finite worksheet bank, not arbitrary TeX. Parse its plain
notation as nested boxes. Never evaluate expressions when drawing a PDF.
"""
from dataclasses import dataclass
from pathlib import Path
from functools import lru_cache
import re

from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics as metrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor

W, H, L, R = 595.276, 841.89, 43, 552
INK, TEAL, MUTED, HAIR = map(HexColor, ('#192B31', '#145B52', '#415763', '#AABBB9'))
FONT = Path('/usr/share/fonts/truetype/dejavu')
SERIF, SANS, BOLD = 'WorkSerif', 'WorkSans', 'WorkBold'
for name, filename in ((SERIF,'DejaVuSerif'), (SANS,'DejaVuSans'), (BOLD,'DejaVuSans-Bold')):
    metrics.registerFont(TTFont(name, str(FONT / (filename + '.ttf'))))


def label(c, x, y, s, size, font=SANS, color=INK, right=False):
    if isinstance(c, Formula):
        c.leaves.append((x,y,s,size,font,color))
        return
    c.setFillColor(color)
    c.setFont(font, size)
    (c.drawRightString if right else c.drawString)(x, y, s)


def line(c, y, color=HAIR, width=.45, left=L, right=R):
    c.setStrokeColor(color)
    c.setLineWidth(width)
    c.line(left, y, right, y)


class Formula:
    """Tag each text run separately, even across PDF drawing operators."""
    def __init__(self, canvas):
        self.canvas = canvas
        self.leaves = []

    def __getattr__(self, name):
        return getattr(self.canvas, name)

    def finish(self, source):
        cursor = 0
        for idx, (x,y,token,size,font,color) in enumerate(self.leaves):
            end = source.index(token,cursor)+len(token)
            if idx==len(self.leaves)-1:
                end = len(source)
            raw = source[cursor:end]
            cursor = end
            if token!=raw:
                self.canvas.addLiteral('/Span << /ActualText <FEFF'+raw.encode('utf-16-be').hex()+'> >> BDC')
            padded = token if raw=="/"+token and token.isdigit() else token+" "*(len(raw)-len(token))
            label(self.canvas,x,y,padded,size,font,color)
            if token!=raw:
                self.canvas.addLiteral('EMC')


@dataclass
class Box:
    width: float
    up: float
    down: float
    draw: object


@lru_cache(8192)
def literal(s, size, font=SERIF):
    if any(ord(g) not in metrics.getFont(font).face.charToGlyph for g in s):
        raise ValueError('Missing glyph in ' + s)
    return Box(metrics.stringWidth(s, font, size), .56*size, .54*size,
               lambda c,x,y: label(c,x,y-.32*size,s,size,font))


def joined(parts):
    if len(parts) == 1:
        return parts[0]
    def draw(c,x,y):
        for b in parts:
            b.draw(c,x,y)
            x += b.width
    return Box(sum(t.width for t in parts), max(t.up for t in parts), max(t.down for t in parts), draw)


def fraction(a,b,size):
    w = max(a.width,b.width) + .32*size
    gap = size*.085
    def draw(c,x,y):
        a.draw(c,x+(w-a.width)/2,y+a.down+gap)
        line(c,y,INK,size*.052,x,x+w)
        b.draw(c,x+(w-b.width)/2,y-b.up-gap)
    return Box(w,a.up+a.down+gap,b.up+b.down+gap,draw)


def radical(body,size):
    lead = size*.92
    up, down = body.up+.13*size, body.down-.06*size
    w = lead+body.width+.11*size
    def draw(c,x,y):
        c.setStrokeColor(INK)
        c.setLineWidth(size*.058)
        tip, top = y-down+.06*size, y+up-.045*size
        c.lines([(x+.03*size,y,x+.23*size,y+.13*size),
                 (x+.41*size,tip,x+.78*size,top),
                 (x+.76*size,top,x+w,top)])
        c.setLineWidth(size*.105)
        c.line(x+.21*size,y+.13*size,x+.415*size,tip-.015*size)
        body.draw(c,x+lead,y)
    return Box(w,up,down,draw)


def shifted(body,size,expo):
    shift = (.51 if expo else -.36)*size
    return Box(body.width+.04*size, body.up+shift, body.down-shift,
               lambda c,x,y:body.draw(c,x+.035*size,y+shift))


# Preserve parenthesized subexpressions while line-breaking Russian prose.
# Restrict denominator matching so 3/4x and 3/4π retain their coefficient.
ATOM = r'(?:Sосн|Pосн|Sбок|@\d+@[²³]?|[0-9]+(?:,[0-9]+)?|[a-zA-Zπ]+[²³]?|Sосн|Pосн|Sбок)'
PRODUCT = r'(?:\d*Sосн|Pосн|\d*Sбок|\d*√?@\d+@|\d*√\d+|\d*[A-Za-zπ]+[²³]?|\d+|Sосн|Pосн|Sбок)'
MATH = re.compile(
    rf'(?P<frac>(?:[a-zA-Z]\^\d+|(?:{PRODUCT}·)*{PRODUCT})/(?:√?{ATOM}))'
    rf'|(?P<root>√{ATOM})|(?P<script>[\^_]{ATOM})|(?P<group>@\d+@)')
GROUPS = re.compile(r'\([^()]*\)')


def grouped(text):
    groups = []
    def stash(m):
        groups.append(m[0][1:-1])
        return '@%d@' % (len(groups)-1)
    if '@' in text:
        raise ValueError(text)
    while GROUPS.search(text):
        text = GROUPS.sub(stash,text)
    def restore(s):
        while '@' in s:
            s = re.sub(r'@(\d+)@', lambda m: '('+groups[int(m[1])]+')',s)
        return s
    return text, groups, restore


def composition(text,size,groups):
    def inner(s,scale):
        if re.fullmatch(r'@\d+@',s):
            s = groups[int(s[1:-1])]
        return composition(s,size*scale,groups)
    parts, start = [], 0
    for m in MATH.finditer(text):
        if m.start()>start:
            parts.append(literal(text[start:m.start()],size))
        s = m[0]
        if m.lastgroup=='frac':
            a,b = s.split('/')
            parts.append(fraction(inner(a,.89),inner(b,.89),size))
        elif m.lastgroup=='root':
            parts.append(radical(inner(s[1:],1),size))
        elif m.lastgroup=='script':
            parts.append(shifted(inner(s[1:],.74),size,s[0]=='^'))
        else:
            parts.extend([literal('(',size),inner(s,1),literal(')',size)])
        start = m.end()
    if start<len(text) or not parts:
        parts.append(literal(text[start:],size))
    return joined(parts)


def words(text,size):
    if not re.search(r'[/√^_]',text):
        return [(s,literal(s,size)) for s in text.split()]
    text, groups, restore = grouped(text)
    return [(restore(s),composition(s,size,groups)) for s in text.split()]


def layout(text,size,limit):
    # Keep operators and short prepositions with the following word.
    space = size*.325
    lines, row, width = [], [], 0
    for s, box in words(text,size):
        if box.width > limit:
            raise ValueError(('Unbreakable expression',s,limit))
        if row and width+box.width>limit:
            carry = []
            if len(row)>1 and row[-1][0] in ('во','+','−','·',':','=','<','>','≥','≤','и','в','с','к','от','на','за','по','из'):
                carry.append(row.pop())
            lines.append(row)
            row = carry
            width = sum(b.width+space for _,b in row)
        row.append((s,box))
        width += box.width+space
    if row:
        lines.append(row)
    rows = []
    height = 0
    for row in lines:
        top = max(b.up for _,b in row)
        bottom = max(b.down for _,b in row)
        height += top
        rows.append((row,height))
        height += bottom + size*.23
    def paint(c,x,y):
        for row, dy in rows:
            dx = x
            for s,b in row:
                # Accessible text keeps the original unambiguous linear notation.
                special = bool(re.search(r'[/√^_]',s))
                if special:
                    formula = Formula(c)
                    b.draw(formula,dx,y-dy)
                    formula.finish(s)
                else:
                    b.draw(c,dx,y-dy)
                dx += b.width+space
    return height-size*.23,paint


def grid(c,x,y,rows,cols,room):
    step = min(13.9,room/rows,300/cols)
    if step<5:
        raise ValueError(('grid too small',rows,room))
    c.setLineWidth(.35)
    c.setStrokeColor(HAIR)
    c.lines([(x,y-i*step,x+cols*step,y-i*step) for i in range(rows+1)]+
            [(x+i*step,y,x+i*step,y-rows*step) for i in range(cols+1)])



def draw_pie(c, x, y, radius, template=False):
    c.saveState()
    c.setLineWidth(.9)
    c.setStrokeColor(INK)
    c.setFillColor(INK)
    c.circle(x,y,radius,fill=0)
    if template:
        c.line(x,y,x+radius,y)
    else:
        c.line(x-radius,y,x+radius,y)
        c.line(x,y-radius,x,y+radius)
        c.setLineWidth(.7)
        from math import sqrt
        for d in range(0, int(radius), 3):
            a = (sqrt(2*radius*radius - d*d) - d)/2
            c.line(x+d,y,x+d+a,y+a)
            if d:
                c.line(x,y+d,x+a,y+d+a)
    c.circle(x,y,1.3,fill=1)
    c.restoreState()

def head(c,pack,kind,variant,top,compact,teacher):
    title = 'Самостоятельная работа' if kind=='sr' else 'Контрольная работа'
    title += '   ·   Вариант '+variant['name']
    if compact:
        label(c,L,top-40,title,12.2,BOLD,TEAL)
        label(c,R,top-40,'MathExam',9,BOLD,TEAL,True)
        y = top-49
    else:
        label(c,L,top-39,'MathExam',10,BOLD,TEAL)
        label(c,L,top-72,title,16,BOLD,TEAL)
        y = top-93
    line(c,y,TEAL,1)
    size = min(15 if compact else 18,(R-L)/metrics.stringWidth(pack['title'],BOLD,1))
    if '√' in pack['title']:
        _, paint = layout(pack['title'],size,R-L)
        paint(c,L,y-6)
    else:
        label(c,L,y-size-6,pack['title'],size,BOLD)
    y -= size+22+(4 if '√' in pack['title'] else 0)
    label(c,L,y,('Рекомендуемый класс: ' if 'print_grade' in pack else '')+pack.get('print_grade',pack['grade'])+'   ·   '+pack['subject'],9,SANS,MUTED)
    time = str(pack[kind+'_minutes'])+' минут'
    label(c,R,y,('Ответы и решения    ·    '+time) if teacher else time,9,BOLD,TEAL,True)
    y -= 9
    line(c,y)
    if not compact and not teacher:
        y -= 23
        label(c,L,y,'Фамилия и имя',10)
        label(c,R-115,y,'Дата',10)
        line(c,y-2,MUTED,.5,L+88,R-133)
        line(c,y-2,MUTED,.5,R-82,R)
    if not teacher:
        instruction = pack.get('instruction') or 'Запишите ход решения. Поясните, как получили ответ.'
        if pack['subject']=='Геометрия' and pack['id'] not in ('summa-uglov-treugolnika',) and not pack.get('instruction','').startswith(('Используйте линейку','Выполните построения','Сделайте чертёж.')):
            instruction = 'Сделайте чертёж и обоснуйте решение. Ответы с π и корнями оставьте в точном виде.'
        if instruction:
            font = min(9.35,(R-L)/metrics.stringWidth(instruction,SANS,1))
            label(c,L,y-16,instruction,font,SANS,MUTED)
            y -= 16
    return y-11


def row_label(c,i,points,y,size):
    label(c,L,y,str(i)+'.',size,BOLD,TEAL)


def row_points(c,points,y):
    label(c,R,y,str(points)+(' балл' if points==1 else ' балла'),8.5,SANS,MUTED,True)


def student(c,pack,tasks,top,bottom,compact):
    y = top
    for size in ([12,11.5,11,10.75,10.5] if compact else [12.6,12,11.5,11]):
        lines = [layout(t['q'],size,368 if t.get('pie') else 435) for t in tasks]
        lines = [(max(45,h) if t.get('pie') else h,paint) for t,(h,paint) in zip(tasks,lines)]
        free = top-bottom-sum(h for h,_ in lines)
        if free>=len(tasks)*(5 if compact else 34):
            break
    else:
        raise ValueError(('Not enough room for questions',pack['id'],free))
    weights = [1 if compact else t.get('workspace_weight', 2.5 if t.get('grid_rows',0)>12 else
               1.65 if t.get('workspace') in ('blank','grid') or 'построй' in t['q'].lower() else
               1.4 if i==len(tasks) or 'докажите' in t['q'].lower() else
               .83 if t['points']==1 else 1) for i,t in enumerate(tasks,1)]
    for i,(task,(height,paint),weight) in enumerate(zip(tasks,lines,weights),1):
        space = free*weight/sum(weights)
        if compact:
            y -= .45*space
        row_label(c,i,task['points'],y-size*.89,size-.4)
        paint(c,L+24,y)
        if task.get('pie'):
            draw_pie(c,L+424,y-22,20)
        row_points(c,task['points'],y-size*.89)
        y -= height
        if not compact:
            room = space-14
            if task.get('template_circle'):
                draw_pie(c,L+106,y-space/2,min(76,room/2),True)
            elif task.get('workspace')=='grid':
                grid(c,L+24,y-5,task['grid_rows'],task['grid_columns'],room)
            elif 'построй' in task['q'].lower() and 'график' in task['q'].lower():
                grid(c,L+24,y-5,12,18,room)
            elif task.get('workspace')!='blank':
                count = max(1,int(room/19))
                for n in range(1,count+1):
                    line(c,y-room*n/count,HAIR,.36,L+24,R)
        y -= (.55 if compact else 1)*space


def answers(c,pack,tasks,top,bottom):
    for size in [11.4,11,10.5,10,9.75]:
        items = [(layout(t['a'],size+.35,435),layout(t['solution'],size,478)) for t in tasks]
        space = (top-bottom-sum(a[0]+b[0]+6 for a,b in items))/len(tasks)
        if space>=8:
            break
    else:
        raise ValueError(('Not enough room for answers',pack['id'],space))
    y=top
    for i,(task,((h1,ans),(h2,sol))) in enumerate(zip(tasks,items),1):
        y -= space*.38
        row_label(c,i,task['points'],y-size*.91,size)
        ans(c,L+24,y)
        row_points(c,task["points"],y-size*.91)
        sol(c,L+24,y-h1-6)
        y -= h1+h2+6+space*.62
        if i<len(tasks):
            line(c,y+space*.1,HAIR,.36,L+24,R)
    line(c,bottom,TEAL,.7)
    label(c,L,bottom-17,'Критерии оценивания',9.5,BOLD,TEAL)
    rubric = (['За задания 1 и 2 поставьте по 1 баллу за верное выполнение. Задания 3 и 4 оцените по 2 балла.']
              if len(tasks)==4 else ['За каждое верно выполненное задание поставьте 2 балла.'])
    rubric += ['В задании на 2 балла поставьте 1 балл за верный способ с вычислительной ошибкой или за',
               'существенный шаг доказательства, 0 баллов — за неверный способ или отсутствие решения.',
               'Принимайте другие верные способы. За одну и ту же ошибку снижайте балл только один раз.']
    if len(tasks)==7:
        rubric[0] = 'За № 1–3 дайте по 1 баллу. За № 4–7 — по 2 балла, включая объяснение ошибки в № 7.'
    for i,s in enumerate(rubric):
        label(c,L,bottom-33-i*13,s,9.15,SANS,MUTED)
    from reportlab.lib.utils import simpleSplit
    advice = pack.get('guide','')
    guide = simpleSplit(advice, SANS, 9.2, R-L)
    assert len(guide)<=3, (pack['id'],guide)
    for i,ln in enumerate(guide):
        label(c,L,bottom-92-i*12,ln,9.2,SANS,TEAL)


def render(pack,kind,dest,*,compact=False,teacher=False,sketch=None):
    dest.parent.mkdir(parents=True,exist_ok=True)
    c=canvas.Canvas(str(dest),pagesize=(W,H),invariant=1,pageCompression=1)
    c.setTitle(pack['title']+' · '+('Самостоятельная работа' if kind=='sr' else 'Контрольная работа')+
               (' · Решения' if teacher else ' · Компактная печать' if compact else ' · Лист для решения'))
    c.setAuthor('MathExam')
    for index,variant in enumerate(pack['variants']):
        top = H/2 if compact and index%2 else H
        bottom = top-(H/2 if compact else H)
        y=head(c,pack,kind,variant,top,compact,teacher)
        tasks = variant[kind]
        if sketch and not teacher:
            c.saveState()
            if compact:
                if pack['id'] in ('geo-prostranstvo-parallelnost','geo-prostranstvo-perpendikulyarnost',
                                  'geo-mediany-bissektrisy-vysoty','geo-ravnobedrennyy-treugolnik',
                                  'geo-pryamougolnye-treugolniki'):
                    label(c,L,y-21,'Обозначения на чертеже',10,BOLD,TEAL)
                    label(c,L,y-37,'Используйте только данные из условия задачи.',9,SANS,MUTED)
                c.translate(R*.45,y*.45)
                c.scale(.55,.55)
                y -= (y-sketch(c,pack['id'],y,compact))*.55
            else:
                y = sketch(c,pack['id'],y,compact)
            c.restoreState()
        if teacher:
            answers(c,pack,tasks,y,176)
        else:
            student(c,pack,tasks,y,bottom+(54 if compact else 64),compact)
        y = bottom+(45 if compact else 50)
        line(c,y,TEAL,.8)
        total=str(sum(t['points'] for t in tasks))+' баллов'
        label(c,L,y-14,pack.get('score_note',('Всего ' if teacher else 'Максимум ')+total),9,BOLD,TEAL)
        label(c,R,y-14,'mathexam.space' if teacher else 'Решения запишите в тетради' if compact else
              'Баллы __________       Отметка __________',9,SANS,MUTED,True)
        if not compact or index%2:
            c.showPage()
        else:
            c.saveState()
            c.setDash(3,4)
            line(c,H/2,MUTED,.46,34,W-34)
            c.restoreState()
    c.save()
    return dest
