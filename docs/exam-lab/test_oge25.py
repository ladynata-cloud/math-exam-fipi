import os
from pathlib import Path
from fractions import Fraction as F
from playwright.sync_api import sync_playwright
p=Path(__file__).with_name('oge25-parallel.html')
math=0
for a,b,l,r,n,d in [(15,5,6,8,48,1),(18,8,6,8,312,5),(22,9,5,12,930,13)]:
    k=a-b; x=F(l*l,k); h=F(l*r,k); A=(0,0); B=(x,h); C=(x+b,h); D=(a,0); E=(k,0)
    assertions=[l*l+r*r==k*k,x*x+h*h==l*l,(a-C[0])**2+h*h==r*r, (A[0]-B[0])*(E[0]-B[0])+(A[1]-B[1])*(E[1]-B[1])==0, (E[0]-B[0],E[1]-B[1])==(D[0]-C[0],D[1]-C[1]),F((a+b)*h,2)==F(n,d),abs(sum(u[0]*v[1]-u[1]*v[0] for u,v in zip([A,B,C,D],[B,C,D,A])))/2==F(n,d)]
    assert all(assertions);math+=len(assertions)
checks=0
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in [320,390,768,1280]:
        page=browser.new_page(viewport={'width':width,'height':850});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(p.read_text(),wait_until="load");
        def ck(x):
            global checks
            assert x, (width, page.locator('#stage').inner_text(),page.locator('#feedback').inner_text());checks+=1
        def build(side,length):
            page.locator('#side').select_option(side)
            page.locator('#baseLength').fill(length)
            page.locator('#buildBtn').click()
        ck(page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        ck(page.locator('#diagram polyline').count()==0)
        page.locator('#show').click();ck(page.locator('#proof').is_hidden())
        page.locator('#answer').fill('1/0');page.locator('#check').click();ck('ненулевым' in page.locator('#feedback').inner_text())
        for _ in range(3):page.locator('#hintBtn').click()
        ck(page.locator('#diagram polyline').count()==1);ck(page.locator('#hintBtn').is_disabled())
        build('CD','10')
        ck(page.locator('#buildBtn').is_disabled())
        page.locator('#answer').fill('48');page.locator('#check').click();ck('Число верное' in page.locator('#feedback').inner_text())
        reason = 'BE параллельна CD. <b>Мой черновик</b>'
        page.locator('#reason').fill(reason);page.locator('#show').click()
        ck(page.locator('#proof').is_visible())
        ck(page.locator('#reason').evaluate('element => element.readOnly'))
        page.locator('#next').click()
        ck(not page.locator('#reason').evaluate('element => element.readOnly'))
        ck(page.locator('#diagram polyline').count()==0);ck(page.locator('#hint').is_hidden());ck(page.locator('#answer').input_value()=='')
        ck('CE' in page.locator('#buildPrompt').inner_text() and 'ED' in page.locator('#baseLabel').inner_text())
        build('AB','20/2')
        ck(page.locator('#buildBtn').is_disabled())
        ck('ECD' in page.locator('#diagram').get_attribute('aria-label'))
        page.locator('#answer').fill('62,4');page.locator('#check').click();ck('Число верное' in page.locator('#feedback').inner_text());page.locator('#show').click();page.locator('#next').click()
        ck('AD = 22' in page.locator('#condition').inner_text() and 'AB = 5' in page.locator('#condition').inner_text())
        build('BC','13');ck('не пересечёт AD' in page.locator('#buildFeedback').inner_text())
        build('CD','9');ck('оставшуюся' in page.locator('#buildFeedback').inner_text())
        build('CD','13');ck(page.locator('#buildBtn').is_disabled())
        for wrong in ('118,8', '71,53846153846'):
            page.locator('#answer').fill(wrong);page.locator('#check').click()
            ck('Проверь' in page.locator('#feedback').inner_text())
        ck('без округления' in page.locator('#feedback').inner_text())
        page.locator('#answer').fill('1860 / 26');page.locator('#check').click()
        ck('Число верное' in page.locator('#feedback').inner_text())
        page.locator('#show').click()
        ck(page.locator('#proof .fraction span').all_text_contents()==['60','13','930','13'])
        ck(page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        page.locator('#next').click()
        ck('3 из 3' in page.locator('#result').inner_text() and '1 из 2' in page.locator('#result').inner_text());notes = page.locator('#written li')
        ck(notes.count() == 3)
        ck(reason in notes.nth(0).inner_text())
        ck(notes.nth(0).locator('b').count() == 0)
        ck('3 из 3' in notes.nth(0).inner_text())
        ck('не записано' in notes.nth(1).inner_text())
        ck('0 из 3' in notes.nth(1).inner_text())
        page.locator('#restart').click()
        ck(page.locator('#written li').count() == 0)
        ck(page.locator('#baseLength').input_value()=='' and page.locator('#side').input_value()=='')
        # Numeric guesses and viewing the solution must never earn construction credit.
        for value in ('48','62,4','930/13'):
            page.locator('#answer').fill(value);page.locator('#check').click()
            ck(page.locator('#buildBtn').is_disabled())
            page.locator('#show').click();page.locator('#next').click()
        ck('3 из 3' in page.locator('#result').inner_text() and '0 из 2' in page.locator('#result').inner_text())
        ck(all('не проверялось' in row for row in page.locator('#written li').all_text_contents()))
        page.locator('#restart').click()
        ck(page.locator('#reason').input_value() == '')
        ck(page.locator('#summary').is_hidden());ck('1 / 3' in page.locator('#stage').inner_text());ck(not errors)
        page.close()
    browser.close()
print(f'{math}/{math} exact math; {checks}/{checks} Chromium checks, 4 widths')
