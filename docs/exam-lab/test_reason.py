from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
html=Path(sys.argv[1] if len(sys.argv)>1 else Path(__file__).with_name('base21-bounded-search.html')).read_text(encoding='utf-8')
checks=0

def check(value):
    global checks
    assert value, f'assertion {checks+1}'
    checks+=1

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width in (320,390,768,1280):
        p=browser.new_page(viewport={'width':width,'height':900}); errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_content(html)
        def submit(x,y,n):
            for k,v in [('x',x),('y',y),('answer',n)]:p.locator('#'+k).fill(str(v))
            p.locator('button[type=submit]').click()
        submit(8,11,19)
        check(p.locator('#reason').is_enabled())
        check(p.locator('#x').is_disabled())
        check(p.locator('#help').is_disabled())
        check('Первая попытка' in p.locator('#feedback').inner_text())
        p.locator('#reason').fill('y=11 — наибольшее допустимое')
        p.locator('#next').click()
        check(p.locator('#reason').input_value()=='')
        p.locator('#reason').fill('N убывает при росте y')
        submit(2,18,20)
        check(p.locator('#reason').is_enabled())
        check('Первая попытка' in p.locator('#feedback').inner_text())
        p.locator('#next').click()
        submit(13,13,26)
        check('не лучший' in p.locator('#feedback').inner_text())
        submit(27,4,31)
        check('после помощи' in p.locator('#feedback').inner_text())
        p.locator('#next').click()
        notes=p.locator('#notes').inner_text()
        check('y=11 — наибольшее допустимое' in notes)
        check('после числового зачёта' in notes)
        check('N убывает при росте y' in notes)
        check('до числового зачёта' in notes)
        check('не записано' in notes)
        check('1 из 2' in p.locator('#summary').inner_text())
        check(p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        p.locator('#restart').click()
        check(p.locator('#reason').is_enabled())
        check(p.locator('#reason').input_value()=='')
        check(not errors)
        p.close()
    p=browser.new_page(); p.set_content(html)
    math=0
    for j,(s,b,t,minimum) in enumerate([(7,11,177,True),(8,13,250,True),(9,14,299,False),(5,12,164,True),(8,11,173,False)]):
        feasible=[(x,y,x+y) for x in range(t//s+1) for y in range(t//b+1) if s*x+b*y==t]
        expected=sorted(feasible,key=lambda q:q[2],reverse=not minimum)[0]
        c=dict(s=s,b=b,t=t,min=minimum)
        actual=p.evaluate('c=>best(c)',c)
        assert (actual['x'],actual['y'],actual['n'])==expected; math+=1
        for x,y,n in feasible:
            assert p.evaluate('([c,x,y,n])=>assess(c,x,y,n)',[c,x,y,n])==('correct' if n==expected[2] else 'suboptimal'); math+=1
    browser.close()
    print(f'MATH {math}/{math}')
print(f'BROWSER {checks}/{checks} on 4 widths')
