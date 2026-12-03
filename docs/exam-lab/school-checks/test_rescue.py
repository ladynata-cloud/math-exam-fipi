"""Verify the exact vector equations and work through the independent and remedial UI."""
import os
from datetime import datetime, timezone
from fractions import Fraction as F
import sys
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright, expect

html = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().with_name("rescue.html")
# Independent dot product and a second oracle: for a perpendicular turn, |AC|²=|AB|²+|BC|².
cases = {
    'lesson': ((-2,3),(2,1),lambda n:(4,n),5),
    'transfer': ((0,0),(3,2),lambda n:(-1,2+n),6),
    'later': ((-4,-2),(2,1),lambda n:(-1,n),7),
    'third': ((1,-2),(4,2),lambda n:(-4,n),8),
    'week': ((-1,3),(2,7),lambda n:(n,1),10),
}
def dist2(A,B):
    return sum((a-b)**2 for a,b in zip(A,B))
mc = bc = 0
for A,B,cand,solution in cases.values():
    for n in range(-250,251):
        C = cand(n)
        dot=sum((a-b)*(c-b) for a,b,c in zip(A,B,C))
        assert (dot==0) == (dist2(A,C) == dist2(A,B)+dist2(B,C)) == (n==solution)
        mc+=1

def ok(v):
    global bc
    assert v
    bc+=1
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN') or which('chromium'),args=['--no-sandbox'])
    for w in (320,390,1280):
        for key, (_,_,_,n) in cases.items():
            page=browser.new_page(viewport={'width':w,'height':850})
            errs=[];requests=[]
            page.on('pageerror',lambda e:errs.append(str(e)))
            page.on('request',lambda r:requests.append(r.url))
            page.goto(html.as_uri()+'#'+key)
            ok(page.locator('#mode').input_value()==key)
            ok(not page.locator('#extra').is_visible() and not page.locator('#repair').is_visible())
            ok(page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
            page.locator('#idea').fill('Сравню направления.')
            page.locator('#answer').fill('2x')
            page.locator('#check').click()
            ok('Введите число' in page.locator('#result').inner_text())
            ok(page.evaluate('s.tries')==0)
            if w!=1280:
                if w==390:page.locator('#stuck').click()
                else:
                    page.locator('#answer').fill('0');page.locator('#check').click()
                ok(page.locator('#repair').is_visible())
                ok(page.locator('#answer').is_disabled())
                page.locator('#model summary').click()
                page.locator('#slider').fill(str(n))
                ok('Угол прямой' in page.locator('#reading').inner_text())
                page.locator('#slider').fill(str(n-1))
                ok('Угол прямой' not in page.locator('#reading').inner_text())
                page.locator('#model summary').click()
                target={'lesson':0,'transfer':1,'later':2,'third':1,'week':3}[key]
                for j, correct in enumerate(([3,-2],[2],[2])):
                    answers=correct if j<target else [0]*len(correct)
                    for i,a in enumerate(answers):
                        page.locator('#field'+str(i)).fill(str(a))
                    page.locator('#testStep').click()
                    if j==target:
                        ok(page.locator('#rebuild').is_visible())
                        ok(page.locator('#remedyFigure svg').is_visible())
                        for i,a in enumerate(([-4,4],[3],[-3])[j]):
                            page.locator('#field'+str(i)).fill(str(a))
                        page.locator('#testStep').click()
                        break
                ok(not page.locator('#repair').is_visible())
                ok(page.locator('#answer').is_enabled())
                ok('исходной задаче' in page.locator('#result').inner_text())
            page.locator('#answer').fill(str(n));page.locator('#answer').press('Enter')
            ok('Верно' in page.locator('#result').inner_text())
            ok(('с первой попытки' in page.locator('#record').inner_text())==(w==1280))
            page.reload()
            expect(page.locator('#answer')).to_have_value(str(n));ok(page.locator('#answer').is_disabled())
            page.locator('summary').filter(has_text='Репетитору').click()
            page.locator('#keyBtn').click();ok(page.locator('#keys').is_visible())
            page.emulate_media(media='print')
            ok(page.locator('#printTask').is_visible() and not page.locator('#keys').is_visible())
            ok(not errs and all(x.startswith('file:') for x in requests))
            page.close()
    # D07: valid near-integers must not receive credit; adapt only to the specific alternative.
    for w in (320,390,1280):
        for key, (_,B,_,n) in cases.items():
            page=browser.new_page(viewport={'width':w,'height':850})
            page.goto(html.as_uri()+'#'+key)
            page.locator('#idea').fill('Сначала найду приращения.')
            page.locator('#answer').fill(str(n)+'.00000000000000001')
            page.locator('#check').click()
            ok(page.evaluate('s.tries===1 && !s.done && s.assisted'))
            ok(page.locator('#repair').is_visible())
            page.locator('#field0').fill('3.00000000000000001')
            page.locator('#field1').fill('-2')
            page.locator('#testStep').click()
            ok(page.locator('#rebuild').is_visible())
            page.locator('#field0').fill('-8/2')
            page.locator('#field1').fill('4')
            page.locator('#testStep').click()
            ok(not page.locator('#repair').is_visible())
            page.locator('#answer').fill(str(2*n)+'/2')
            page.locator('#check').click()
            ok(page.evaluate('s.done && !s.solo'))
            page.close()
            page=browser.new_page(viewport={'width':w,'height':850})
            page.goto(html.as_uri()+'#'+key)
            alt=B[1]+n if key=='transfer' else n-B[0 if key=='week' else 1]
            page.locator('#answer').fill(str(alt))
            page.locator('#check').click()
            ok('Возможно, вы нашли' in page.locator('#result').inner_text())
            ok(page.evaluate('s.first')==str(alt))
            page.close()
    # Independent numeric oracles for the entry, repair, transfer, and three reviews.
    expected = [
        [34+71,180-62,123-48,180-111,32+61,180-2*(180-116)],
        [1-5,1-(-2),-2+7,3-(-2),2-6,-4-3],
        [3**3,2**2,2**2*F(1,2),2**3,3,3],
        [F(3,12),2+3,F(15,20),F(2,8),1-F(7,28),15*F(4,10)],
        [F(3,5)*F(2,4),F(3,5),F(2,6)*F(1,5),F(2,4)*F(1,3),F(2,5)*F(3,4),F(3,4)**2],
        [(18-10)//-2,(-2)*(-1-3),(14+1)//3,8-3,(13-1)//2,18//-3+4],
        [F(1,2**3),F(1,5),F(3**2,3**4),F(1,4),-3,160//2**3],
        [F(1-5,3-1),F(6,2),-3,F(-2,4),F(2-1,2-(-2)),4*3],
        [2*36//3**2,15//3,2*54//6**2,90//6,12/F(1,2),7],
        [F(120,1)/(F(60,30)+F(60,60)),90//3,36//3,150/F(5,2),(12+2*18)//3,12/(F(6,3)+F(6,6))],
        [5,-3,3-(-4),-8,(2+8)//2,1-2*(-1)],
        [max(x*x for x in range(-2,4)),max(4,1),min(10-(x+1)**2 for x in range(-3,3)),16,min((x-5)**2 for x in range(1,4)),max(range(1,5),key=lambda x:9-(x-2)**2)]
    ]
    page=browser.new_page(viewport={'width':320,'height':760},timezone_id='Asia/Novosibirsk')
    errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.clock.install(time=datetime(2028,2,28,5,tzinfo=timezone.utc))
    submit=lambda answer:(page.locator('#gapValue').fill(str(answer)),page.locator('#gapSubmit').click())
    for i,answers in enumerate(expected,1):
        page.goto(html.as_uri()+f'?probe={i}&attempt=topic-{i}#gapPanel')
        ok(page.locator('#gapPanel').evaluate('el=>el.open'))
        ok(page.locator('#gapSuspect').is_hidden())
        ok(page.locator(f'#gapLink{i}').get_attribute('href').endswith(f'#fipi/2027/{i}'))
        ok(page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        submit('2x');ok('Введите' in page.locator('#gapMessage').inner_text())
        page.locator('#gapIdea').fill('Намечу действие и проверю.')
        submit(-123);ok(page.locator('#gapSuspect').is_visible());ok(not page.locator('#gapForm').is_visible())
        ok(page.locator('#gapIdea').get_attribute('readonly') is not None)
        ok('Намечу действие' in page.locator('#gapIdea').input_value())
        page.locator('#gapNext').click()
        if i==5:
            ok(page.locator('#bagTiles span').count()==6);page.locator('#bagDraw').click()
            ok(page.locator('#bagTiles span').count()==5);page.reload();ok(page.locator('#bagTiles span').count()==5)
        submit(answers[1]);page.locator('#gapNext').click();submit(answers[0])
        page.locator('#gapNext').click();submit(answers[2]);ok(page.locator('#gapReviews button').count()==3)
        ok(page.locator('#gapRecord').inner_text().endswith('Перенос — верно с первой попытки.'))
        ok(page.locator('#gapReviews button').first.inner_text().startswith('29.02.2028'))
        for j,value in enumerate(answers[3:]):
            page.locator('#gapReviews button').nth(j).click()
            if j==1: page.locator('#gapHelp').click()
            submit(value)
            label=page.locator('#gapReviews button').nth(j).inner_text()
            ok('открыто заранее' in label and ('самостоятельно' in label)==(j!=1))
        page.reload();ok('решено 28.02.2028' in page.locator('#gapReviews').inner_text())
        ok(page.locator('#gapShare').get_attribute('href').endswith('#gapPanel'))
        ok(page.locator('#gapShare').get_attribute('href')!=page.url)
    page.locator('#gapOverview summary').click()
    page.locator('#gapMapRows li').last.wait_for(state='visible')
    ok(page.locator('#gapMapRows li').count()==12)
    ok('перенос — с первой попытки без помощи' in page.locator('#gapMapRows li').last.inner_text())
    ok('Ещё не проверено' in page.locator('#gapMapRows li').first.inner_text())
    page.locator('#gapMapRows button').first.click();ok(page.locator('#gapTopic').input_value()=='1')
    ok('probe=1' in page.url and 'attempt=topic-12' in page.url)
    # The vector calendar uses the lesson date even after early practice. Old records have no invented dates.
    page.goto(html.as_uri()+'?attempt=calendar#lesson');page.locator('#answer').fill('5');page.locator('#check').click()
    page.locator('#vectorCalendar summary').click();ok('29.02.2028' in page.locator('#dueList').inner_text())
    ok('02.03.2028' in page.locator('#dueList').inner_text());ok('06.03.2028' in page.locator('#dueList').inner_text())
    page.locator('#dueList a').last.click();page.locator('#answer').fill('10');page.locator('#check').click()
    ok('открыто до назначенного дня' in page.locator('#dueList').inner_text())
    page.goto(html.as_uri()+'?attempt=calendar#third');page.locator('#answer').fill('8');page.locator('#check').click();page.reload()
    ok(page.locator('#answer').is_disabled());ok(not errors)
    page.close()
    browser.close()
print(f"{mc} exact mathematical and {bc} offline Chromium checks passed.")
