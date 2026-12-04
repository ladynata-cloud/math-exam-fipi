from pathlib import Path
from playwright.sync_api import sync_playwright

HTML = Path(__file__).with_name('base21-bounded-search.html').read_text(encoding='utf-8')
DATA = [(7,11,177,True,8,11,19),(8,13,250,True,2,18,20),(9,14,299,False,27,4,31)]
M=0
B=0

def oracle(s,b,t,minimum):
    feasible=[(x,y,x+y) for x in range(t//s+1) for y in range(t//b+1) if s*x+b*y==t]
    return sorted(feasible, key=lambda q:q[2], reverse=not minimum)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page()
    page.set_content(HTML)
    for j,(s,b,t,minimum,x,y,n) in enumerate(DATA):
        solutions=oracle(s,b,t,minimum)
        assert solutions[0]==(x,y,n); M+=1
        assert page.evaluate('(j)=>best(cases[j])',j)==dict(x=x,y=y,n=n); M+=1
        actual=page.evaluate('(j)=>candidates(cases[j])',j)
        assert sorted((q['x'],q['y'],q['n']) for q in actual)==sorted(solutions); M+=1
        outcomes=page.evaluate('''j=>{let c=cases[j],a=[];for(let x=0;x<=Math.floor(c.t/c.s);x++)for(let y=0;y<=Math.floor(c.t/c.b);y++)a.push([x,y,assess(c,x,y,x+y)]);return a}''',j)
        for xx,yy,result in outcomes:
            expected='total' if s*xx+b*yy!=t else 'correct' if xx+yy==n else 'suboptimal'
            assert result==expected; M+=1
        assert page.evaluate('([j,x,y,n])=>assess(cases[j],x,y,n+1)',[j,x,y,n])=='count'; M+=1
    assert oracle(5,12,164,True)[0]==(4,12,16); M+=1
    assert oracle(8,11,173,False)[0]==(12,7,19); M+=1
    for width in (320,390,768,1280):
        page=browser.new_page(viewport={'width':width,'height':900}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(HTML)
        def check(flag):
            global B
            assert flag, (width, page.locator('#feedback').text_content()); B+=1
        def fill(x,y,n,reason='Проверил целочисленные варианты.'):
            for k,v in [('x',x),('y',y),('answer',n),('reason',reason)]:page.locator('#'+k).fill(str(v))
            page.locator('button[type=submit]').click()
        check(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        check(page.locator('#visual').is_hidden());check(page.locator('#next').is_hidden())
        fill('2.5',2,4);check('целых' in page.locator('#feedback').inner_text())
        fill(0,0,0);check('вместимость' in page.locator('#feedback').inner_text())
        fill(8,11,20);check('Сложи' in page.locator('#feedback').inner_text())
        fill(19,4,23);check('не лучший' in page.locator('#feedback').inner_text())
        page.locator('#help').click();check('16' in page.locator('#hint').inner_text());check(page.locator('#visual').is_hidden())
        page.locator('#help').click();check('остаток' in page.locator('#hint').inner_text());check(page.locator('#visual').is_hidden())
        page.locator('#help').click();check(page.locator('#visual').is_visible());check(page.locator('.tile').count()==17);check(page.locator('.yes').count()==2)
        fill(8,11,19);check('после помощи' in page.locator('#feedback').inner_text());check(page.locator('#x').is_disabled());check(page.locator('#help').is_disabled());check(page.locator('#next').is_visible())
        page.locator('#next').click();check(page.locator('#visual').is_hidden());check(page.locator('#hint').inner_text()=='');check(page.locator('#x').input_value()=='');check(page.locator('#reason').input_value()=='');check(page.locator('#help').is_enabled())
        fill(2,18,20,'Моя первая попытка');check('Первая попытка' in page.locator('#feedback').inner_text());page.locator('#next').click()
        check(page.locator('#visual').is_hidden());check('наибольшее' in page.locator('#question').inner_text());fill(13,13,26);check('не лучший' in page.locator('#feedback').inner_text());fill(27,4,31,'Сравнил варианты');check('после помощи' in page.locator('#feedback').inner_text());page.locator('#next').click()
        check(page.locator('#done').is_visible());check('1 из 2' in page.locator('#summary').inner_text());check('Моя первая попытка' in page.locator('#notes').inner_text());check('Сравнил варианты' in page.locator('#notes').inner_text());check(page.evaluate('document.documentElement.scrollWidth<=innerWidth'));check(not errors)
        page.locator('#restart').click();check(page.locator('#task').is_visible());check(page.locator('#done').is_hidden());check(page.locator('#reason').input_value()=='');check(page.locator('#visual').is_hidden());page.close()
    browser.close()
print(f'MATH {M}/{M}; BROWSER {B}/{B} on 4 widths')
