"""Finite reachable sets as independent oracles plus student journeys in Chromium."""
import argparse
import os
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

PAGE = Path(__file__).resolve().parents[3] / 'exam-lab/methods/remainders.html'


def reached(start, limit, moves):
    seen = {start}
    pending = [start]
    while pending:
        for nxt in moves(pending.pop()):
            if nxt <= limit and nxt not in seen:
                pending.append(nxt)
                seen.add(nxt)
    return seen


def properties():
    c = []
    reach = reached(0, 500, lambda x: (x+10, x+14))
    for n in range(500):
        c.append(('counter', [str(n)], n > 14 and n % 2 == 0 and n not in reach))
    for s in ['1e4', '16.1', '16x', '16 18', '16/2', '']:
        c.append(('counter', [s], False))
    for n in range(1, 18):
        ok = [m for m in range(1, 19) if all((x+step) % m == x % m for step in (6, 9) for x in range(20))]
        c.append(('lab', [str(n)], n == max(ok)))
        c.append(('select', [str(n)], n > 1 and 29 % n != 3 % n and
                  all(y % n == 3 % n for y in reached(3, 74, lambda x: (x+8, x+12)))))
    for a in range(12):
        for b in range(12):
            c.append(('construct', [f'{a} {b}'], sum([6]*a+[10]*b) == 28))
            c.append(('choose', ['17', f'{a} {b}'], 2+sum([6]*a+[9]*b) == 17))
    hits = reached(0, 600, lambda x: (x+9, x+15))
    largest = max(i for i in range(3, 600, 3) if i not in hits)
    assert largest == 21 and all(n in hits for n in (24,27,30,57))
    for n in range(101):
        c.append(('exam', ['3 2', str(n)], n == largest))
    unary = reached(2, 99, lambda x: (x+3, x*2))
    two = set(range(10, 100))
    assert min(two-unary) == 12 and len(unary & two) == 60
    paths = [(2,)]
    for p in paths:
        x = p[-1]
        for n in (x*2, x+3):
            if n <= 22:
                paths.append(p+(n,))
        c.append(('transfer', ['12','60',' '.join(map(str,p))], x == 22))
    c.extend([('transfer',['12','60','2 22'],False), ('transfer',['12','60','4 7 10 13 16 19 22'],False),
              ('exchange',['no','3','5'],True),('exchange',['no','3','10'],False),('exchange',['yes','3','5'],False),
              ('counter',['1'+'0'*100],False)])
    return c


def enter(page, *values):
    for i, v in enumerate(values):
        f = page.locator('#entry'+str(i))
        if f.evaluate("e => e.tagName==='SELECT'"):
            f.select_option(v)
        else:
            f.fill(v)


def journey(page,url):
    page.goto(url)
    assert page.locator('#undo').is_disabled()
    for b in ['moveA','undo','moveB','moveA']:
        page.locator('#'+b).click()
    assert page.locator('#display').inner_text() == '13'
    check = page.locator('#answerForm [type=submit]')
    check.click()
    for s,values in [
        ('lab',['3']),('select',['4']),('construct',['3 1']),('necessary',['no','8']),('counter',['18']),
        ('exchange',['no','3','5']),('choose',['17','1 1']),('exam',['3 2','21']),
        ('transfer',['12','60','2 5 8 11 22'])]:
        page.locator('#next').click()
        page.wait_for_function("s=>document.querySelector('#stage').value===s",arg=s)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if s == 'lab':
            page.locator('#moveB').click()
            assert page.locator('.now').inner_text() == '0'
            page.locator('#modulus').select_option('3')
            assert page.locator('.now').inner_text() == '1'
            page.locator('#moveA').click()
            assert page.locator('.now').inner_text() == '1'
            enter(page,'2')
            check.click()
            assert '+9' in page.locator('#feedback').inner_text()
            page.locator('#remediate').click()
            page.locator('#micro').fill('0')
            page.locator('#micro').press('Enter')
            assert page.locator('#clinic').is_hidden() and page.locator('#entry0').input_value() == '2'
        if page.locator('#first').is_visible():
            page.locator('#first').fill('Сначала исследую возможные остатки.')
        if s in ['counter','exam','transfer']:
            assert page.locator('#hint').is_hidden()
        enter(page,*values)
        check.click()
        assert 'issue' not in page.locator('#feedback').get_attribute('class')
        if s == 'lab':
            assert 'с помощью' in page.locator('#record').inner_text()
        if s == 'exchange':
            page.locator('#reason').fill('Вес изменяется на 0 или на 5.')
            page.reload()
            assert 'на 5' in page.locator('#reason').input_value()
    assert page.locator('#next').is_hidden()
    assert 'с первой попытки' in page.locator('#record').inner_text()
    page.locator('#board summary').click()
    assert '60' not in page.locator('#boardText').input_value()
    page.locator('#teacher summary').click()
    page.locator('#key').click()
    assert 'остаются' in page.locator('#solution').inner_text() or 'остаётся 60' in page.locator('#solution').inner_text()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default=PAGE.as_uri())
    args=parser.parse_args()
    cases=properties()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),
                                     args=['--no-sandbox'])
        for width in (320,390,1280):
            p=browser.new_page(viewport={'width':width,'height':850},reduced_motion='reduce')
            errors=[]
            p.on('pageerror',lambda e: errors.append(str(e)))
            journey(p,args.url)
            if width==320:
                bad=p.evaluate('cases=>cases.filter(([id,v,ok])=>(check(id,v,1)==="")!==ok)',cases)
                assert not bad,bad[:5]
            assert not errors,errors
            p.close()
        browser.close()
    print(f'{len(cases)} oracle comparisons; three viewport widths, all ten tasks passed.')

if __name__=='__main__':
    main()
