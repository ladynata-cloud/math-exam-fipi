"""Print the keys for the three editable assignments from the same source as Word."""
import re
from reportlab.pdfgen.canvas import Canvas
from teacher_print import H, W, L, R, TEAL, HAIR, INK, MUTED, BOLD, SANS, label, layout, line, head


def graph_key(c, graph, x, y):
    """Show the construction points and clip the actual line to the student grid."""
    scale = 11
    bound = graph['range']
    span = scale * bound
    k, b = graph['k'], graph['b']
    c.setLineWidth(.4)
    c.setStrokeColor(HAIR)
    for n in range(-bound, bound + 1):
        c.line(x + n*scale, y - span, x + n*scale, y + span)
        c.line(x - span, y + n*scale, x + span, y + n*scale)
    c.setStrokeColor(INK)
    c.setLineWidth(.8)
    c.line(x - span, y, x + span + 4, y)
    c.line(x, y - span, x, y + span + 4)
    for s in [-1, 1]:
        c.line(x + span + 1, y + 2*s, x + span + 4, y)
        c.line(x + 2*s, y + span + 1, x, y + span + 4)
    label(c, x + span + 6, y - 3, 'x', 8)
    label(c, x - 2, y + span + 6, 'y', 8)
    label(c, x + (3 if k*b>0 else -8), y - 8 if b>0 else y + 2, '0', 7)
    for tick in (-4, -2, 2, 4):
        txt = str(tick).replace('-', '−')
        label(c, x + tick*scale - 2*len(txt), y - 8 if k*tick+b>0 else y + 2, txt, 7)
        left = (tick-b)/k>0
        label(c, x-2 if left else x+2, y + tick*scale - 2, txt, 7, right=left)
    x1, x2 = sorted([(-bound-b)/k, (bound-b)/k])
    x1, x2 = max(x1, -bound), min(x2, bound)
    c.setLineWidth(1.5)
    c.setStrokeColor(TEAL)
    c.line(x + scale*x1, y + scale*(k*x1+b), x + scale*x2, y + scale*(k*x2+b))
    c.setFillColor(INK)
    for u,v in graph['points']:
        c.circle(x + u*scale, y + v*scale, 2.4, fill=1, stroke=0)


def render_word_key(source, path):
    path.parent.mkdir(parents=True,exist_ok=True)
    c = Canvas(str(path), pagesize=(W,H), invariant=1, pageCompression=1)
    c.setTitle(source['title']+' · Дополнительная самостоятельная работа · Решения')
    c.setAuthor('MathExam')
    subject = 'Геометрия' if source['bankId'].startswith('geo-') else 'Алгебра'
    pack = dict(source,subject=subject,sr_minutes=source['minutes'])
    for variant in source['variants']:
        y = head(c,pack,'sr',variant,H,False,True)
        tasks = variant['tasks']
        heights = []
        for task in tasks:
            width = R-L-183 if 'graph' in task else R-L-8
            rows = [layout(re.sub(r'\[\[(.*?)\]\]',r'\1',text),size,width)
                    for text,size in [(task['answer'],12)] + [(step,11.2) for step in task['solution']]]
            height = max(159 if 'graph' in task else 0,23+sum(h+5 for h,_ in rows))
            heights.append((rows,height))
        rubric_height, rubric = layout(source['teacherNote'],10.5,R-L)
        bottom = 82 + rubric_height
        gap = (y-bottom-sum(h for _,h in heights))/len(tasks)
        if gap < 6:
            raise ValueError(('Word answer sheet overflow', source['id'], variant['name'], gap))
        for i,(task,(rows,height)) in enumerate(zip(tasks,heights),1):
            y -= .35*gap
            label(c,L,y-11,f'Задание {i}',10,BOLD,TEAL)
            label(c,R,y-11,'1 балл' if task['points']==1 else '2 балла',9,SANS,MUTED,True)
            cursor = y-23
            for h,paint in rows:
                paint(c,L,cursor)
                cursor -= h+5
            if 'graph' in task:
                graph_key(c,task['graph'],R-90,y-85)
            y -= height + .65*gap
            line(c,y,HAIR if i<len(tasks) else TEAL)
        label(c,L,bottom-17,'Критерии оценивания',10,BOLD,TEAL)
        rubric(c,L,bottom-26)
        line(c,45,TEAL)
        label(c,L,30,'Всего 6 баллов',9,BOLD,TEAL)
        label(c,R,30,'MathExam   ·   Дополнительная работа Word',9,SANS,MUTED,True)
        c.showPage()
    c.save()
    return path
