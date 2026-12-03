"""Verify the nine strategy tasks, model construction and offline browser flows."""
import itertools
import os
import sys
import shutil
from collections import Counter
from functools import lru_cache
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

html=Path(sys.argv[1] if len(sys.argv)>1 else Path(__file__).with_name('ideas-models.html')).resolve()

def pairs(vals):
    a,b,c=vals
    return a+b,b+c,a+c
for bounds, sums, answer in [(11,(8,5,7),5),(22,(21,17,20),12)]:
    answers={vals for vals in itertools.product(range(bounds),repeat=3) if pairs(vals)==sums}
    assert len(answers)==1 and next(iter(answers))[0]==answer
sol=set()
for a,b,c in itertools.product(range(1,32),repeat=3):
    d=31-b-c
    if d>0 and (a+c+d,a+b+d,a+b+c)==(29,27,24):sol.add((a,b,c,d))
assert sol=={(6,8,10,13)}

def tilings(n):
    @lru_cache(None)
    def place(mask):
        if mask==(1<<(2*n))-1:return 1
        pos=next(i for i in range(2*n) if not mask&(1<<i))
        adj=[]
        if pos%n<n-1:adj.append(pos+1)
        if pos<n:adj.append(pos+n)
        return sum(place(mask|1<<pos|1<<other) for other in adj if not mask&(1<<other))
    return place(0)
assert [tilings(n) for n in range(1,7)]==[1,2,3,5,8,13]
assert sum('11' not in ''.join(bits) for bits in itertools.product('01',repeat=7))==34
assert sum(sum(seq)==7 for k in range(1,8) for seq in itertools.product((1,3),repeat=k))==9

def graphs(target):
    n=len(target)
    possible=list(itertools.combinations(range(n),2))
    for edges in itertools.combinations(possible,sum(target)//2):
        ds=Counter(x for pair in edges for x in pair)
        if [ds[i] for i in range(n)]==target:yield edges

def components(edges,n):
    sets=[{i} for i in range(n)]
    for a,b in edges:
        x=next(group for group in sets if a in group);y=next(group for group in sets if b in group)
        if x!=y:
            x.update(y);sets.remove(y)
    return len(sets)
assert next(graphs([3,3,2,2,2]))
assert not list(graphs([4,4,2,1,1]))
assert {components(edges,6) for edges in graphs([2,2,2,2,1,1])}=={1,2}
print('Arithmetic: independent enumeration of auxiliary equations, tilings, codes, routes and labelled graphs passed.')

def click(page,sel):page.locator('#'+sel).click()
def first(page):
    page.locator('#first').fill('Начну с малого примера и запишу общий довод.')
    click(page,'saveFirst')
def exp(page,label):
    page.locator('#experiment').get_by_role('button',name=label,exact=True).click()
def submit(page,x,ok=True):
    page.locator('#value').fill(str(x));click(page,'check')
    if ok:expect(page.locator('#msg')).to_contain_text('Проверено:')
def edge(page,a,b):
    exp(page,'АБВГДЕ'[a]);exp(page,'АБВГДЕ'[b])
def cell(page,row,col):
    page.locator('#experiment').get_by_role('button',name=f'Ряд {row}, клетка {col}',exact=True).click()
with sync_playwright() as p:
    path=os.getenv('CHROMIUM') or shutil.which('chromium')
    browser=p.chromium.launch(executable_path=path,args=['--no-sandbox'])
    for width in (320,390,1280):
        ctx=browser.new_context(offline=True,viewport={'width':width,'height':860})
        page=ctx.new_page();errors=[];external=[]
        page.on('pageerror',lambda err:errors.append(str(err)))
        page.on('request',lambda req:external.append(req.url) if req.url.startswith(('http:','https:')) else None)
        for topic in ('aux','small','graph'):
            for stage,suffix in enumerate(('','-transfer','-week')):
                page.goto(html.as_uri()+'#'+topic+suffix)
                expect(page.locator('#phases a[aria-current]')).to_have_attribute('href','#'+topic+suffix)
                if stage:expect(page.locator('#experiment')).to_be_hidden()
                first(page);expect(page.locator('#experiment')).to_be_visible()
                if topic=='aux':
                    if stage==0:
                        exp(page,'2 ч');expect(page.locator('#experiment')).to_contain_text('16 кор.')
                    exp(page,'А');assert page.locator('.chip.lit').count()==(3 if stage==2 else 2)
                    if stage==1:
                        submit(page,999,False);expect(page.locator('#msg')).to_contain_text('ветвь')
                        click(page,'hint');click(page,'hint');assert page.locator('#hint').is_disabled()
                    submit(page,[5,12,6][stage])
                elif topic=='small':
                    if stage==0:
                        exp(page,'2');cell(page,1,1);cell(page,2,2)
                        expect(page.locator('#experiment')).to_contain_text('общей стороной')
                        cell(page,2,1);cell(page,1,2);cell(page,2,2);exp(page,'Сохранить укладку')
                        exp(page,'Сохранить укладку');expect(page.locator('#experiment')).to_contain_text('уже есть')
                        exp(page,'Начать новый пример');cell(page,1,1);cell(page,1,2);cell(page,2,1);cell(page,2,2)
                        exp(page,'Сохранить укладку');expect(page.locator('#experiment')).to_contain_text('размера: 2')
                    elif stage==1:
                        page.locator('#experiment .row').first.get_by_role('button',name='2',exact=True).click()
                        actions=page.locator('#experiment .row').last
                        for _ in range(2):actions.get_by_role('button',name='1',exact=True).click()
                        exp(page,'Сохранить пример');expect(page.locator('#experiment')).to_contain_text('Две единицы подряд запрещены')
                        exp(page,'Отменить ход');actions.get_by_role('button',name='0',exact=True).click()
                        exp(page,'Сохранить пример');expect(page.locator('#experiment')).to_contain_text('размера: 1')
                    else:
                        page.locator('#experiment .row').first.get_by_role('button',name='4',exact=True).click()
                        actions=page.locator('#experiment .row').last
                        actions.get_by_role('button',name='3',exact=True).click()
                        actions.get_by_role('button',name='3',exact=True).click()
                        expect(page.locator('#experiment')).to_contain_text('проходит мимо цели')
                        actions.get_by_role('button',name='1',exact=True).click()
                        exp(page,'Сохранить пример');expect(page.locator('#experiment')).to_contain_text('3 + 1')
                    submit(page,[13,34,9][stage])
                elif stage==0:
                    submit(page,6,False);expect(page.locator('#msg')).to_contain_text('Схема ещё')
                    for a,b in [(0,1),(0,2),(0,3),(1,2),(1,4),(3,4)]:edge(page,a,b)
                    submit(page,6)
                elif stage==1:
                    page.locator('#decision').select_option('Да');submit(page,2,False)
                    expect(page.locator('#msg')).to_contain_text('четырьмя матчами')
                    page.locator('#decision').select_option('Нет');submit(page,2)
                else:
                    for a,b in [(0,1),(1,2),(2,3),(3,0),(4,5)]:edge(page,a,b)
                    exp(page,'Сохранить первый проект')
                    for a,b in [(4,0),(0,1),(1,2),(2,3),(3,5)]:edge(page,a,b)
                    submit(page,5)
                assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
                page.locator('#proof').fill('Пример и математическое обоснование обсуждаются с преподавателем.')
                page.locator('#teacher summary').click()
                expect(page.locator('#progress')).to_contain_text('Ключ открывался')
                page.locator('#grade').select_option(index=3)
                expect(page.locator('#progress')).to_contain_text('Обоснование полное')
        page.locator('#card summary').click();page.emulate_media(media='print')
        assert page.locator('#cardText').is_visible() and not page.locator('#key').is_visible()
        assert not errors and not external,(errors,external)
        ctx.close();print('All nine flows, design and evidence checks passed offline at',width,'px')
    browser.close()
