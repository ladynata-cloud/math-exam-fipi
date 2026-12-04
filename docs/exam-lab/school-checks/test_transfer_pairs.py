"""Check balanced task pairs, representative solutions and separation of printable keys."""
from fractions import Fraction
from math import isclose, pi, sin, sqrt
from pathlib import Path
import os
import shutil
import sys

import fitz
from playwright.sync_api import sync_playwright


def verify_math():
    for sign, start, roots in [(1, 0, [0, 1, 4, 7, 8]), (-1, -4, [-4, -3, 0, 3, 4])]:
        # x = n*pi/4 covers every root (sin x=0 or cos x=±sqrt(2)/2).
        actual = [n for n in range(start, start+9) if isclose(sin(2*n*pi/4), sign*sqrt(2)*sin(n*pi/4), abs_tol=1e-10)]
        assert actual == roots
    assert Fraction(6,8) == Fraction(3,4) and Fraction(12,9) == Fraction(4,3)
    for step in range(-400,401):
        x = Fraction(step,20)
        if x not in (1,4):
            value = (x+2)*(x-1)**2/((x-1)*(x-4))
            assert (value<=0) == (x<=-2 or 1<x<4)
        if x not in (-1,-4):
            value = (x-2)*(x+1)**2/((x+1)*(x+4))
            assert (value>=0) == (-4<x<-1 or x>=2)
    for principal,rate,total in [(600,10,720),(900,8,1044)]:
        debt = Fraction(principal)
        payments = []
        for year in range(3):
            principal_payment = Fraction(principal,3)
            payments.append(principal_payment + debt*rate/100)
            debt -= principal_payment
        assert sum(payments) == total and debt == 0
    for a,b,expected in [(10,15,6),(12,24,8)]:
        assert Fraction(a*b,a+b) == expected
    for left,right,hole,level,remaining in [(-3,1,3,8,-5),(-2,4,-5,12,7)]:
        for height in range(-2,31):
            xs = [Fraction(k,2) for k in range(-80,81)]
            roots = [x for x in xs if x!=hole and abs(x-left)+abs(x-right)==height]
            assert (len(roots)==1) == (height==level)
            if height==level:
                assert roots==[remaining]
    for other,answer in [(8,27),(7,23)]:
        reachable = {0}
        for n in range(1,151):
            if n-5 in reachable or n-other in reachable:
                reachable.add(n)
        assert max(set(range(1,151))-reachable)==answer


def pdf_text(page):
    with fitz.open(stream=page.pdf(prefer_css_page_size=True),filetype='pdf') as printed:
        assert len(printed)==1
        return printed[0].get_text()


def verify_browser(file):
    with sync_playwright() as runtime:
        browser = runtime.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
        context = browser.new_context(offline=True, viewport={'width':320,'height':750})
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.goto(file.as_uri())
        assert page.locator('.sheet').count()==14 and page.locator('.key').count()==14
        for number in range(13,20):
            for version,letter in [('a','А'),('b','Б')]:
                task_id=f'p{number}-{version}'
                page.select_option('#line',str(number))
                page.select_option('#variant',version)
                active=page.locator('.sheet:visible')
                assert active.count()==1 and active.get_attribute('id')==task_id
                assert page.locator('.key:visible').count()==0
                page.locator('#teacher summary').click()
                assert page.locator('.key:visible').get_attribute('data-for')==task_id
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                # Even with the teacher panel open, normal printing includes only the pupil's prompt.
                sheet=pdf_text(page)
                assert f'Задание {number} · вариант {letter}' in sheet and 'Мой первый ход' in sheet
                assert 'Что проверить.' not in sheet and sheet.count('Мой первый ход')==1
                page.evaluate('window.print=()=>{}');page.locator('#print-key').click()
                key=pdf_text(page)
                assert f'№{number} · вариант {letter}' in key and 'Что проверить.' in key
                assert 'Мой первый ход' not in key and key.count('Что проверить.')==1
                page.evaluate("window.dispatchEvent(new Event('afterprint'))")
        page.goto(file.as_uri()+'#p17-b');assert page.locator('.sheet:visible').get_attribute('id')=='p17-b'
        page.reload();assert page.locator('.sheet:visible').get_attribute('id')=='p17-b'
        assert not errors,errors
        browser.close()


if __name__=='__main__':
    verify_math()
    page_path=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[3]/'exam-lab/transfer-pairs.html'
    verify_browser(page_path.resolve())
    print('All seven mathematical pairs, 14 student worksheets and 14 separate teacher keys passed.')
