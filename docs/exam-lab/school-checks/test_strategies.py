"""Run with Python, Playwright and local Chromium. Pass the HTML path if it lives elsewhere."""
import itertools
import os
import sys
from pathlib import Path
from math import gcd
from collections import deque
from playwright.sync_api import sync_playwright, expect

html = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).with_name("strategies.html")).resolve()
if not html.exists():
    raise SystemExit(f"Missing HTML: {html}")
phases = ["lesson", "transfer", "later", "week"]
reverse = [
    (7, lambda n: 3 * (2 * n + 5), 57, ['÷3','−5','÷2']),
    (9, lambda n: 6 * (n + 3), 72, ['÷6','−3']),
    (40, lambda n: 4 * (n - 7), 132, ['÷4','+7']),
    (33, lambda n: 2 * (n-6) / 3, 18, ['×3','÷2','+6']),
]
mods = [
    (8, 16, 6, -9, [0,0], False),
    (13, 31, 5, -5, [2,8], False),
    (26, 34, 8, -12, [0,12], True),
    (22, 40, 9, -15, [0,0], True),
]
gaps = [(1,10,2),(1,17,3),(2,20,5),(0,19,4)]
for n,f,target,_ in reverse:
    assert [i for i in range(-120,150) if f(i)==target] == [n]
for start, goal, pos, neg, minimum, possible in mods:
    assert (goal-start)%gcd(pos,abs(neg))==0 if possible else (goal-start)%gcd(pos,abs(neg))!=0
    q=deque([start]); seen={start}
    while q:
        x=q.popleft()
        for i,d in enumerate((pos,neg)):
            y=x+d
            if minimum[i] and x<minimum[i] or y<-100 or y>120 or y in seen: continue
            seen.add(y); q.append(y)
    assert (goal in seen)==possible
for lo,hi,gap in gaps:
    optimum=1+(hi-lo)//gap
    for k in (optimum,optimum+1):
        feasible=any(all(b-a>=gap for a,b in zip(group,group[1:])) for group in itertools.combinations(range(lo,hi+1),k))
        assert feasible==(k==optimum)
print('Arithmetic verified for all 12 tasks')

def task(page,method,phase):
    page.goto(html.as_uri()+f"?method={method}&phase={phases[phase]}")
    assert page.locator('#phase').input_value()==str(phase)
def click(page,id_): page.locator('#'+id_).click()
def first(page):
    page.locator('#first').fill('Проверю переход, а затем обосную результат.')
    click(page,'firstSave')
    assert page.locator('#first').get_attribute('readonly') is not None
def submit(page):
    page.locator('#reason').fill('Пояснение к решению для разбора на занятии.')
    click(page,'check')
    assert 'Ответ проверен.' in page.locator('#msg').inner_text()
    assert 'предстоит оценить преподавателю' in page.locator('#record').inner_text()
def bclick(page,name): page.locator('#workbench').get_by_role('button',name=name,exact=True).click()
def nfield(page,i,n): page.locator(f'#a{i}').fill(str(n))
def status(page,text): expect(page.locator('#record')).to_contain_text(text, timeout=2500)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in (320,390,1280):
        context=browser.new_context(viewport={'width':width, 'height':860},offline=True)
        page=context.new_page()
        errors=[]; external=[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.on('request',lambda req:external.append(req.url) if req.url.startswith(('http:','https:')) else None)
        for i,(n,_,target,moves) in enumerate(reverse):
            task(page,'reverse',i)
            if i>0:
                assert not page.locator('#workbench').is_visible() and not page.locator('#answerbox').is_visible()
            if i==0:
                if width == 320:
                    click(page,'help');assert page.locator('#hintmsg').inner_text() == page.evaluate('t.hints[0]')
                click(page,'check');assert 'Заполните' in page.locator('#msg').inner_text()
                bclick(page,'÷2');assert page.locator('.frac').inner_text().split()==['57','2']
                bclick(page,'Отменить ход')
            first(page)
            for move in moves:bclick(page,move)
            assert page.locator('.trail .chip').last.inner_text()==str(n)
            if i==2:
                click(page,'help');click(page,'help'); assert page.locator('#help').is_disabled()
            mode = 'с подсказкой' if i==2 or (i==0 and width==320) else 'самостоятельно с первой попытки'
            nfield(page,0,n);submit(page);status(page,mode)
            if i==0:
                page.reload();status(page,mode)
                page.locator('#teacher summary').click()
                status(page,'Ключ был открыт');status(page,'Решено: '+mode)
                page.locator('#rating').select_option(index=2)
                status(page,'Идея верна')
                page.locator('#boardCard summary').click()
                assert page.locator('#boardText').inner_text().startswith('Задуманное число')
                assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
                click(page,'next');assert page.locator('#phase').input_value()=='1'
        for i,(start,goal,pos,neg,_,possible) in enumerate(mods):
            task(page,'mod',i);first(page);d=gcd(pos,abs(neg))
            nfield(page,0,d);nfield(page,1,start%d);nfield(page,2,goal%d)
            page.locator('#a3').select_option('Да' if possible else 'Нет')
            if possible:
                click(page,'check');assert 'Постройте' in page.locator('#msg').inner_text()
                for _ in range((goal-start)//pos):
                    bclick(page,('Привезти 8' if i==2 else '+9'))
            submit(page)
            if possible:status(page,'после повторной попытки')
            if i==1:
                bclick(page,'8 → 3');bclick(page,'8 → 3')
                assert page.get_by_role('button',name='8 → 3').is_disabled()
        for i,(lo,hi,gap) in enumerate(gaps):
            task(page,'gap',i);first(page)
            chosen=list(range(hi,lo-1,-gap))
            if i==0:
                bclick(page,'1');bclick(page,'2');nfield(page,0,2);click(page,'check')
                assert 'слишком близкая пара' in page.locator('#msg').inner_text()
                bclick(page,'1');bclick(page,'2')
            for x in chosen:bclick(page,str(x))
            nfield(page,0,len(chosen));submit(page)
            assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
        task(page,'gap',3);page.emulate_media(media='print');page.locator('#boardCard').evaluate('e=>e.open=true')
        assert page.locator('#boardText').is_visible() and not page.locator('#teacher').is_visible()
        assert not errors and not external,(errors,external)
        context.close();print('Chromium offline: all 12 flows, hints, transfer, proof, persistence and print;',width,'px')
    browser.close()
