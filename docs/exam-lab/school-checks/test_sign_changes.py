"""Numerical sign comparisons and offline browser regression for ten inequality lessons."""
import math
import os
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

PAGE = (Path(sys.argv[1]) if len(sys.argv)>1 else
        Path(__file__).resolve().parents[3] / 'exam-lab/methods/sign-changes.html').resolve()

assert [u for u in range(-2,3) if 2**u>1]==[1,2]
assert [u for u in range(-2,3) if (.5)**u>1]==[-2,-1]
assert (3**3-3**1,(3-1)*(3-1))==(24,4)
assert sum(value-10>0 for value in (24,4))==1
log=lambda base,arg:math.log(arg)/math.log(base)
for i in range(-72,73):
    x=i/8
    domain=x-1>0 and 5-x>0
    assert domain==(1<x<5)
    assert (domain and math.isclose(log(3,x-1),log(3,5-x)))==(x==3)
    direct=x+1>0 and 7-x>0 and log(.5,x+1)>=log(.5,7-x)
    assert direct==(-1<x<=3)
    direct=x>-3 and (x+3)**(x-2)>=(x+3)**0
    assert direct==(-3<x<=-2 or x>=2)
    direct=x!=1 and log(2,abs(x-1))<log(2,3)
    assert direct==(-2<x<4 and x!=1)
    direct=x!=1 and (.25**(x*x)-.25**4)/(x-1)>0
    assert direct==(x< -2 or 1<x<2)
    direct=x+4>0 and 2*x+1>0 and x!=2 and (log(1/3,x+4)-log(1/3,2*x+1))/(x-2)>=0
    assert direct==(-.5<x<2 or x>=3)
    direct=x+3>0 and x+3!=1 and x+4>0 and 2*x+5>0 and log(x+3,x+4)<=log(x+3,2*x+5)
    assert direct==(-2.5<x< -2 or x>=-1)
def sign(x):
    return int(x>0)-int(x<0)
for base in (.2,.5,1,1.1,2,3):
    for left in (.5,1,1.5,2,5):
        for right in (.5,1,1.5,2,5):
            assert sign(base**left-base**right)==sign((base-1)*(left-right))
            if base!=1:
                assert sign(log(base,left)-log(base,right))==sign((base-1)*(left-right))
print('Ten answer models, 145 boundary probes and 275 direct sign comparisons verified.')

answers=[['1; 2'],['−1; −2'],['(1;5)','3'],['(-1;3]'],['24','4','1'],
         ['(-3;-2]∪[2;+∞)'],['(-2;1)∪(1;4)'],['(-∞;-2)∪(1;2)'],
         ['(−1/2;2)∪[3;+∞)'],['(-5/2;-2) ∪ [-1;+∞)']]
repairs=['1','2','0','-2','1','1','2','4','0','-2']
def check_board_cards(browser):
    """Use a real clipboard on a secure test origin. All network traffic stays local."""
    origin='https://lesson.test'
    path='/exam-lab/methods/sign-changes.html'
    context=browser.new_context(viewport={'width':320,'height':820},
                                permissions=['clipboard-read','clipboard-write'])
    def offline(route):
        if route.request.url.split('?')[0]==origin+path:
            route.fulfill(content_type='text/html; charset=utf-8',body=PAGE.read_bytes())
        else:
            route.abort()
    context.route('**/*',offline)
    page=context.new_page()
    page.goto(origin+path+'?room=PRIVATE_ROOM_SENTINEL')
    for i in range(10):
        page.locator('#stage').select_option(str(i))
        page.wait_for_function('(i)=>document.querySelector("#phase").textContent.startsWith((i+1)+" из 10")',arg=i)
        card=page.locator('#boardPrompt').input_value()
        assert 'Шаг '+str(i+1)+' из 10' in card
        assert card.endswith('https://mathexam.space'+path+'#step-'+str(i+1))
        assert page.locator('#question').inner_text() in card and 'PRIVATE_ROOM_SENTINEL' not in card
        if i==4:assert 'bᵘ − bᵛ' in card
        if i==5:assert 'x > −3' in card
        if i==8:assert 'основание ⅓' in card and 'Знаменатель — x − 2' in card
        if i==9:assert 'основание x + 3' in card
        if i>=5:
            page.locator('#first').fill('PRIVATE_FIRST_SENTINEL')
            page.locator('#proofArea').locator('summary').click()
            page.locator('#proof').fill('PRIVATE_PROOF_SENTINEL')
        page.locator('#answer-0').fill('PRIVATE_ANSWER_SENTINEL')
        if not page.locator('#copyBoard').is_visible():page.locator('#boardCard summary').click()
        page.locator('#copyBoard').click()
        page.wait_for_function('(i)=>document.querySelector("#boardMessage").textContent==="Условие шага "+(i+1)+" скопировано."',arg=i)
        copied=page.evaluate('navigator.clipboard.readText()')
        assert copied==card and 'PRIVATE_' not in copied
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    # A browser that denies clipboard access must select the current card for manual copying.
    page.evaluate('Object.defineProperty(navigator,"clipboard",{value:undefined,configurable:true})')
    page.locator('#copyBoard').click()
    assert 'выделен' in page.locator('#boardMessage').inner_text()
    assert page.locator('#boardPrompt').evaluate('e=>e.selectionStart===0 && e.selectionEnd===e.value.length')
    context.close()
    print('All ten stage-specific board cards matched the real clipboard, with private notes/answers omitted; denied clipboard fallback selected the whole card.')

with sync_playwright() as pw:
    chrome=os.environ.get('CHROME_BIN') or shutil.which('chromium')
    browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox'])
    for width in (320,390,1280):
        page=browser.new_page(viewport={'width':width,'height':820},reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(PAGE.as_uri())
        ids=lambda name:page.locator('#'+name)
        for i,entries in enumerate(answers):
            page.wait_for_function('(i)=>document.querySelector("#stage").value===String(i)',arg=i)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,i)
            if i==0:
                ids('sweep').click()
                page.wait_for_function('document.querySelector("#level").value==="-1"')
                ids('sweep').click()
            if i in (0,1):
                ids('level').focus();ids('level').press('Home')
                assert ('ниже' if i==0 else 'выше') in ids('observation').inner_text()
                ids('level').press('End')
                assert ('выше' if i==0 else 'ниже') in ids('observation').inner_text()
            if i>=5:ids('first').fill('Отмечу границы и сравню знаки на интервалах.')
            if i==6:
                ids('answer-0').fill('(-2;4)');ids('check').click()
                assert 'аргумент' in ids('feedback').inner_text()
                ids('help').click();ids('micro').fill('2');ids('micro').press('Enter')
                assert 'Верно' in ids('microFeedback').inner_text()
                ids('back').click();page.reload();assert ids('answer-0').input_value()=='(-2;4)'
                assert ids('first').get_attribute('readonly') is not None
            if i==8:
                ids('answer-0').fill('(-1/2;2)');ids('symbols').get_by_role('button',name='Вставить знак объединения').click()
                assert ids('answer-0').input_value()=='(-1/2;2)∪'
                ids('proofArea').locator('summary').click();ids('proof').fill('Положительность аргументов и ненулевой знаменатель определяют область.')
            if i==9:
                ids('answer-0').fill('(-2.5;-2] ∪ [-1;+∞)');ids('check').click()
                assert 'основание' in ids('feedback').inner_text()
            for j,value in enumerate(entries):ids('answer-'+str(j)).fill(value)
            ids('check').click()
            assert ids('feedback').inner_text().startswith('Верно.'),(i,ids('feedback').inner_text())
            ids('next').click()
        progress=ids('results').locator('li').all_text_contents()
        assert len(progress)==10 and 'с помощью' in progress[6] and 'с помощью' in progress[9]
        assert all('с первой попытки' in progress[i] for i in [0,1,2,3,4,5,7,8])
        page.goto(PAGE.as_uri()+'#exam');page.wait_for_function('document.querySelector("#stage").value==="8"')
        assert ids('proof').input_value().startswith('Положительность')
        for value in ('−1/2 < х < 2 или 3 ≤ x','2>x>-.5∪x>=3','(-0,5;2) ∪ x≥3','х≥3 ∪ (-1/2;2)','[3;4]∪(4;+∞)∪(-0,5;2)'):
            assert page.evaluate('v=>equal(parseUnion(v),lessons[8].fields[0])',value),value
        for value in ('[-.5;2)∪[3;+∞)','(-.5;2]∪[3;+∞)','(-.5;2)∪(3;+∞)'):
            assert not page.evaluate('v=>equal(parseUnion(v),lessons[8].fields[0])',value),value
        other=browser.new_page(viewport={'width':width,'height':820})
        for i,key in enumerate(repairs):
            other.goto(PAGE.as_uri()+'#step-'+str(i+1))
            other.wait_for_function('(i)=>document.querySelector("#stage").value===String(i)',arg=i)
            other.locator('#help').click();other.locator('#micro').fill('x');other.locator('#micro').press('Enter')
            assert 'Введите число' in other.locator('#microFeedback').inner_text()
            other.locator('#micro').fill('99');other.locator('#micro').press('Enter')
            assert 'Верно' not in other.locator('#microFeedback').inner_text()
            other.locator('#micro').fill(key);other.locator('#micro').press('Enter')
            assert 'Верно' in other.locator('#microFeedback').inner_text()
            other.locator('#back').click()
            assert other.evaluate('document.activeElement.id')=='answer-0'
        assert not errors,errors
        other.close();page.close()
        print(f'{width}px: 10 lessons, 10 targeted repairs, animation, switch of monotonicity, first moves, drafts, proof, excluded boundaries and ∪ input verified.')
    check_board_cards(browser)
    browser.close()
