"""Arithmetic and browser acceptance for the stand-alone critical-parameters course."""
import math
import os
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

PAGE = (Path(sys.argv[1]) if len(sys.argv)>1 else
        Path(__file__).resolve().parents[3] / 'exam-lab/methods/parameters.html').resolve()

# Count the roots of real polynomial equations independently of the lesson's JS.
def poly(a,b,c):
    if a==0:return [] if b==0 else [-c/b]
    d=b*b-4*a*c
    if d<0:return []
    if d==0:return [-b/(2*a)]
    return [(-b-math.sqrt(d))/(2*a),(-b+math.sqrt(d))/(2*a)]

def count(roots,condition):
    return sum(condition(x) for x in set(roots))

# Quarter steps probe both sides and exact end points of every change.
for i in range(-48,81):
    a=i/4
    assert len(poly(1,0,1-a)) == (0 if a<1 else 1 if a==1 else 2)
    assert count(poly(1,-4,5-a),lambda x:x>=0) == (0 if a<1 else 1 if a==1 or a>5 else 2)
    assert count(poly(1,-2,1-a),lambda x:0<=x<=3) == (0 if a<0 or a>4 else 2 if 0<a<=1 else 1)
    assert (count(poly(1,-6,9-a),lambda x:x>1)==2) == (0<a<4)
    valid_u=[u for u in poly(1,-4,1-a) if u>=0]
    assert all(abs(u*u-4*math.sqrt(u*u)+1-a)<1e-8 for u in valid_u)
    assert (len(valid_u)==2)==(-3<a<=1)
    abs_roots=[] if a<2 else [3+(a-2),3-(a-2)]
    assert (count(abs_roots,lambda x:x<=5)==2)==(2<a<=4)
    assert (count(poly(1,-4,7-a),lambda t:0<=t<=5)==2)==(3<a<=7)
    assert (len(poly(a-2,-4,1))==1)==(a in (2,6))
    assert (count(poly(1,-6,8-a),lambda x:x>=0 and x!=2)==1)==(a in (-1,0) or a>8)
    finite={t for t in ((7-a)/2,(a+7)/2) if 0<=t<8 and abs(t-2)+abs(t-5)==a}
    assert (a!=3 and len(finite)==1)==(7<a<9)
assert all(abs(t-2)+abs(t-5)==3 for t in [2,2.25,3,3.8,4,5])
print('All 10 mathematical models verified, with 129 levels per model.')

answers=[['1'],['5; 1','2'],['4 1 0','1'],['0','0','4','0'],
         ['−3','0','1','1'],['2','0','4','1'],['3','0','7','1'],
         ['6;2'],['(8; +∞) ∪ {0; −1}'],['7','0','9','0','бесконечно много']]
with sync_playwright() as pw:
    chrome=os.environ.get('CHROME_BIN') or shutil.which('chromium')
    browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox'])
    for width in (320,390,1280):
        page=browser.new_page(viewport={'width':width,'height':820},reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(PAGE.as_uri())
        ids=lambda name: page.locator('#'+name)
        for index,entries in enumerate(answers):
            page.wait_for_function('(i)=>document.querySelector("#stage").value===String(i)',arg=index)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            if index==0:
                ids('sweep').click()
                page.wait_for_function('document.querySelector("#level").value==="1"')
                ids('sweep').click()
                assert ids('sweep').get_attribute('aria-pressed')=='false'
            if index in (0,1):
                ids('level').focus();ids('level').press('Home')
                for _ in range(2 if index==0 else 10):ids('level').press('ArrowRight')
                assert page.locator('svg circle.point').count()==(1 if index==0 else 2)
                if index==1:
                    ids('level').press('ArrowRight')
                    assert page.locator('svg circle.point').count()==1
            if index>=5:ids('first').fill('Найду, где меняется число допустимых решений.')
            if index==7:
                ids('answer-0').fill('6');ids('check').click()
                assert 'коэффициент' in ids('feedback').inner_text()
                assert ids('first').get_attribute('readonly') is not None
                ids('help').click();ids('micro').fill('0');ids('micro').press('Enter')
                assert 'коэффициент' in ids('microFeedback').inner_text()
                ids('micro').fill('3');ids('micro').press('Enter')
                assert 'Верно' in ids('microFeedback').inner_text()
                ids('back').click();assert ids('answer-0').input_value()=='6'
                page.reload();assert ids('answer-0').input_value()=='6'
            if index==8:
                for wrong,fragment in [('{−1;0} ∪ [8;+∞)','x(x − 6)'),('−1; a>8','a = 0')]:
                    ids('answer-0').fill(wrong);ids('check').click()
                    assert fragment in ids('feedback').inner_text()
                ids('proofArea').locator('summary').click();ids('proof').fill('Вершина и два ограничения задают три особых уровня.')
            for j,value in enumerate(entries):
                el=ids('answer-'+str(j))
                if el.evaluate('e=>e.tagName')=='SELECT':el.select_option(value)
                else:el.fill(value)
            ids('check').click()
            assert ids('feedback').inner_text().startswith('Верно.'),(index,ids('feedback').inner_text())
            ids('next').click()
        assert ids('stats').get_attribute('open') is not None
        progress=ids('results').locator('li').all_text_contents()
        assert len(progress)==10 and 'с помощью' in progress[7] and 'с помощью' in progress[8]
        assert all('с первой попытки' in progress[i] for i in [0,1,2,3,4,5,6,9])
        page.goto(PAGE.as_uri()+'#exam');page.wait_for_function('document.querySelector("#stage").value==="8"')
        assert ids('proof').input_value().startswith('Вершина')
        # Multiple mathematically equivalent answer notations; malformed bounds stay invalid.
        for value in ('0;−1;8<a','a=-1;a=0;a>8','{0;−1}∪(8;10]∪(10;+∞)','[0;0]∪{−1}∪(8;+∞)'):
            assert page.evaluate('v=>equal(parseUnion(v),lessons[8].fields[0])',value),value
        for value in ('{−1;0}∪[8;+∞)','0;8<a','{−1;0}∪(8;9)∪(9;+∞)'):
            assert not page.evaluate('v=>equal(parseUnion(v),lessons[8].fields[0])',value),value
        for value in ('(8;+∞]','eight','{2;;3}','[7;3]'):
            assert page.evaluate('v=>parseUnion(v)===null',value)
        # A fresh tab checks the full correction-to-original flow for every lesson.
        other=browser.new_page(viewport={'width':width,'height':820})
        for i,key in enumerate(['3','5','4','1','1','2','1','3','1','3']):
            other.goto(PAGE.as_uri()+'#step-'+str(i+1))
            other.wait_for_function('(i)=>document.querySelector("#stage").value===String(i)',arg=i)
            other.locator('#help').click()
            other.locator('#micro').fill('bad');other.locator('#micro').press('Enter')
            assert 'Введите число' in other.locator('#microFeedback').inner_text()
            other.locator('#micro').fill('99');other.locator('#micro').press('Enter')
            assert 'Верно' not in other.locator('#microFeedback').inner_text()
            other.locator('#micro').fill(key);other.locator('#micro').press('Enter')
            assert 'Верно' in other.locator('#microFeedback').inner_text()
            other.locator('#back').click()
            assert not other.locator('#repair').is_visible()
            assert other.evaluate('document.activeElement.id')=='answer-0'
            assert other.evaluate('document.documentElement.scrollWidth <= innerWidth')
        other.close()
        assert not errors,errors
        page.close()
        print(f'{width}px: 10-stage completion, independent work, graph, keyboard, targeted repair, draft, reload, proofs and set notation verified.')
    browser.close()
