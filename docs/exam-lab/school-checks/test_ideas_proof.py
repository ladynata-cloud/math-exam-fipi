"""Independent finite checks and Chromium tests of the two strategy laboratories."""
import argparse
from itertools import combinations, product
from math import dist, isclose
from pathlib import Path
import os
import shutil
from playwright.sync_api import sync_playwright

def maths():
    n=0
    for a,b in product(range(1,49),repeat=2):
        multiple=lambda k: k in range(0,48**2+1,12)
        assert ((a*b)%12==0 and a%12!=0 and b%12!=0)==(multiple(a*b) and not multiple(a) and not multiple(b));n+=1
        equal=lambda x,y: (x-y)%12==0
        assert (a*a%12==b*b%12 and a%12!=b%12)==(equal(a*a,b*b) and not equal(a,b));n+=1
    for d,c in product(range(-4,8),range(1,13)):
        if d>=c:continue
        points=[(0,0),(8,0),(c,4),(d,4)]
        def right(i):
            vertex=points[i];prev=points[i-1];nxt=points[(i+1)%4]
            return sum((x-v)*(y-v) for x,v,y in zip(prev,vertex,nxt))==0
        witness=isclose(dist(points[0],points[2]),dist(points[1],points[3])) and not all(right(i) for i in range(4))
        assert witness==((c*c+16==(8-d)**2+16) and (d!=0 or c!=8));n+=1
    for a in range(14):
        for b in range(14-a):
            for c in range(14-a-b):
                assert max(a,b,c,13-a-b-c)>=4;n+=1
    for groups in product(range(6),repeat=7):
        assert len(set(groups))<7;n+=1
    for selected in combinations(range(1,21),11):
        assert any(b==a+1 for a,b in zip(selected,selected[1:]));n+=1
    return n

def ui(page,url):
    n=0;errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    ids=['counterexample','counter-transfer','counter-week','contradiction','proof-transfer','proof-week']
    for w in [320,390,768,1280]:
        page.set_viewport_size({'width':w,'height':830})
        for i in ids:
            page.goto(url+'#'+i)
            assert page.locator('#hint').is_disabled();n+=1
            assert page.locator('#keyText').is_hidden();n+=1
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');n+=1
    page.goto(url+'#counterexample')
    def enter(key,val):page.locator('#'+key).fill(str(val))
    def tryit():page.locator('#try').click()
    def said(text):return text in page.locator('#feedback').inner_text()
    enter('a','0');tryit();assert said('Введите натуральные');n+=1
    enter('a','2');enter('b','5');tryit();assert said('Предпосылка нарушена');n+=1
    enter('a','12');tryit();assert said('заключение тоже верно');n+=1
    enter('a','4');enter('b','9');tryit();assert said('Контрпример построен');n+=1
    assert 'без подсказки' in page.locator('#rec').inner_text();n+=1
    page.goto(url+'#counter-transfer');tryit();assert said('прямоугольником');n+=1
    enter('d',7);enter('c',6);tryit();assert said('левее');n+=1
    enter('d',1);tryit();assert said('разной длины');n+=1
    page.locator('#hint').click();enter('d',2);tryit();assert said('= 52');n+=1
    assert 'после подсказки' in page.locator('#rec').inner_text();n+=1
    page.reload();assert 'D(2; 4)' in page.locator('#rec').inner_text();n+=1
    page.goto(url+'#counter-week');enter('a',1);enter('b',13);tryit();assert said('тоже равны');n+=1
    enter('b',2);tryit();assert said('Предпосылка нарушена');n+=1
    enter('b',5);tryit();assert said('Контрпример построен');n+=1
    for k,expected in [('contradiction',(4,3,12)),('proof-transfer',(6,1,6)),('proof-week',(10,1,10))]:
        page.goto(url+'#'+k)
        tryit();assert said('Сначала сформулируйте');n+=1
        enter('assumption','Предположим, что указанной пары или коробки нет.');tryit()
        assert page.locator('#v0').is_visible();n+=1
        for i,value in enumerate(expected):enter('v'+str(i),value)
        assert page.locator('#modelVisual .chips span').count()==expected[0];n+=1
        enter('v2',99);tryit();assert said('умножением');n+=1
        enter('v2',expected[2]);tryit();assert said('проверит преподаватель');n+=1
        page.locator('#oral').check();page.locator('#storeReason').click()
        assert 'сохранено' in page.locator('#reasonStatus').inner_text();n+=1
        page.locator('#teacher > summary').click();page.locator('#grade').select_option('2')
        assert '2 из 2' in page.locator('#rec').inner_text();n+=1
        page.locator('#keyBtn').click();assert page.locator('#keyText').is_visible();n+=1
        page.evaluate("dispatchEvent(new Event('beforeprint'))");page.emulate_media(media='print')
        assert page.locator('#printOnly').is_visible() and page.locator('#keyText').is_hidden();n+=1
        page.emulate_media(media='screen')
    page.locator('#retry').click();assert page.locator('#hint').is_disabled();n+=1
    assert not errors,errors;n+=1
    return n

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('file',nargs='?',default=str(Path(__file__).with_name('ideas-proof.html')))
    args=parser.parse_args()
    print('Math:',maths())
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
        try:print('Chromium:',ui(b.new_page(),Path(args.file).resolve().as_uri()))
        finally:b.close()
