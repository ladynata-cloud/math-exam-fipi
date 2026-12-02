from pathlib import Path
from fractions import Fraction
from playwright.sync_api import sync_playwright
from math import isqrt
F=Path(__file__).with_name('profile18-critical-levels.html')
# Independent algebraic oracle counts one branch at a=0, else both,
# subtracts exactly one excluded point only on its level.
def oracle(t,a):
    if a<0:return 0
    b=lambda q: (2 if q>0 else 1 if q==0 else 0)
    return (b(t['k']) if a==0 else b(t['k']+a)+b(t['k']-a))-int(t['hole'] is not None and abs((t['hole']-t['h'])**2-t['k'])==a)
math=browser=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    for width in [320,390,768,1280]:
        page=b.new_page(viewport={'width':width,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(F.read_text());page.wait_for_selector('#nav button')
        def ck(v):
            global browser
            assert v, (width,page.locator('#progress').inner_text());browser+=1
        ts=page.evaluate('tasks')
        if width==320:
            for i,t in enumerate(ts):
                for a in [Fraction(j,2) for j in range(-4,29)]:
                    actual=page.evaluate('([i,a])=>rootCount(tasks[i],a)',[i,float(a)])
                    assert actual==oracle(t,a),(i,a,actual,oracle(t,a));math+=1
                for a,expected in zip(t['samples'],t['expected']):
                    assert oracle(t,a)==expected;math+=1
                crit=sorted(set([0,t['k']]+([] if t['hole'] is None else [abs((t['hole']-t['h'])**2-t['k'])])))
                assert t['crit']==crit;math+=1
        ck(page.locator('#graphBox').is_visible());ck(not page.locator('#countStage').is_visible())
        ck(page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        for i,t in enumerate(ts):
            page.locator('#nav button').nth(i).click();ck(page.locator('#formula').inner_text()==t['formula']);ck(page.locator('#graphBox').is_visible()==(i==0))
            page.locator('#levels').fill('x');page.locator('#checkLevels').click();ck('целые числа' in page.locator('#levelStatus').inner_text())
            if i==1:
                page.locator('#levels').fill('0;9');page.locator('#checkLevels').click();ck('запрещённую точку' in page.locator('#levelStatus').inner_text());ck(not page.locator('#countStage').is_visible());page.locator('#hintBtn').click();ck(page.locator('#graphBox').is_visible());ck(page.locator('#graph circle').count()==1);page.locator('#aSlider').fill('5');ck(page.locator('#aValue').inner_text()=='5')
            page.locator('#levels').fill(';'.join(map(str,t['crit'])));page.locator('#checkLevels').click();ck(page.locator('#countStage').is_visible());ck(page.locator('#levels').is_disabled())
            page.locator('#checkCounts').click();ck('Заполни' in page.locator('#countStatus').inner_text())
            if i==1:
                for j,n in enumerate(t['expected']):page.locator('#r'+str(j)).fill(str(n+1 if j==3 else n))
                page.locator('#checkCounts').click();ck('кандидат запрещён' in page.locator('#countStatus').inner_text());ck(not page.locator('#proofBox').is_visible())
            for j,n in enumerate(t['expected']):page.locator('#r'+str(j)).fill(str(n))
            page.locator('#checkCounts').click();ck(page.locator('#proofBox').is_visible());ck(not page.locator('#solution').is_visible())
            page.locator('#proof').fill('Моё обоснование '+str(i));ck(page.locator('#checkCounts').is_disabled())
            if i==1:
                page.locator('#solutionBtn').click();ck(page.locator('#solution').is_visible());ck('с помощью' in page.locator('#progress').inner_text());ck('подсказок/разборов: 2' in page.locator('#progress').inner_text())
            else:ck('верно с первой содержательной попытки без запроса подсказки' in page.locator('#progress').inner_text().splitlines()[i])
        page.locator('#nav button').nth(1).click();ck(page.locator('#proof').input_value()=='Моё обоснование 1');ck(page.locator('#solution').is_visible());ck(not errors);ck(page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        page.close();page=b.new_page(viewport={'width':width,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(F.read_text());page.locator('#nav button').nth(2).click();page.locator('#levels').fill('0');page.locator('#checkLevels').click();ck(not page.locator('#graphBox').is_visible())
        page.locator('#levels').fill('0;4');page.locator('#checkLevels').click()
        for j,n in enumerate(ts[2]['expected']):page.locator('#r'+str(j)).fill(str(n))
        page.locator('#checkCounts').click();ck('исправлено после обратной связи, без запроса подсказки' in page.locator('#progress').inner_text());ck('подсказок/разборов: 0' in page.locator('#progress').inner_text().splitlines()[2]);ck(not errors);page.close()
    b.close()
print(f'MATH {math}/{math}; CHROMIUM {browser}/{browser}; 4 widths')
