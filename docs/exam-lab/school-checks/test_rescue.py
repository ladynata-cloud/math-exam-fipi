"""Verify the exact vector equations and work through the independent and remedial UI."""
import os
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
                target={'lesson':0,'transfer':1,'later':2,'week':3}[key]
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
    browser.close()
print(f"{mc} exact mathematical and {bc} offline Chromium checks passed.")
