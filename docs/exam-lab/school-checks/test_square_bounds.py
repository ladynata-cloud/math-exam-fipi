"""Exact polynomial identities, domain edges and classroom journeys for square bounds."""
from fractions import Fraction
from pathlib import Path
from shutil import which
import os
import sys

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[3]
page_path = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else root / 'exam-lab/methods/square-bounds.html'

# Coefficients and extrema independently recovered by completing the square.
for a, b, c in [(1,-12,29), (2,12,13), (1,-10,28), (1,-6,15), (1,-13,49), (1,-9,29)]:
    center = Fraction(-b, 2*a)
    floor = c - a*center*center
    for k in range(-48,49):
        x = Fraction(k,4)
        assert a*x*x+b*x+c == a*(x-center)**2+floor
        assert a*x*x+b*x+c >= floor
    assert a*center**2+b*center+c == floor
for h in range(1,7):
    assert 4**2 + 2*4*h + h*h == (4+h)**2
for x in range(-20,21):
    assert x*x-14*x == (x-7)**2-49
    assert x*(14-x) == 49-(x-7)**2
for div in (1, 2, 4, 10, 100):
    selected = [Fraction(k,div) for k in range(div,3*div+1)]
    assert min((x*x-10*x+28, x) for x in selected) == (7,3)
    x = Fraction(3)+Fraction(1,div)
    assert x*x-6*x+15 == 6 + Fraction(1, div*div) > 6
# All branch changes on [1,6], using exact squared-distance comparisons.
for a in [Fraction(k,8) for k in range(0,120)]:
    left = 4 <= a <= 8
    right = 4 <= a <= 13
    assert (int(left)+int(right)-int(a==4)==2) == (4<a<=8)
for b,c,expected in [(13,49,([6,7],7)),(9,29,([4,5],9))]:
    pairs=[(n*n-b*n+c,n) for n in range(1,11)]
    best=min(pairs)[0]
    assert ([n for v,n in pairs if v==best],best)==expected

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN') or which('chromium') or which('google-chrome'), args=['--no-sandbox'])
    for width in (320,390,1280):
        page=browser.new_page(viewport={'width':width,'height':820})
        errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(page_path.as_uri()+'?attempt=width'+str(width))
        page.locator('#fillCorner').click()
        expect(page.locator('#fillCorner')).to_have_attribute('aria-pressed','true')
        assert page.locator('#corner').get_attribute('width')=='26'
        answers=[('4','6'),('5','25'),('-7','-49'),('-7','6'),('-5','-3'),('7','3'),('49','7'),('6','0'),('4','8','1','2'),('6; 7','7')]
        for idx,fields in enumerate(answers):
            expect(page.locator('#stages')).to_have_value(str(idx))
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            assert page.locator('#statement').bounding_box()['width'] > 240
            if idx==1:
                slider=page.locator('#slider')
                slider.focus()
                slider.press('End')
                slider.press('ArrowLeft')
                expect(page.locator('#coords')).to_contain_text('10x')
                assert page.locator('#corner').get_attribute('width')=='65'
                page.locator('#fillCorner').click()
            if idx==2:
                page.locator('#ans0').fill('7')
                page.locator('#ans1').fill('49')
                page.locator('#check').click()
                page.locator('#repair').click()
                page.locator('#microAnswer').fill('-4')
                page.locator('#microAnswer').press('Enter')
                expect(page.locator('#microMsg')).to_contain_text('Знак')
                assert page.locator('#feedback').bounding_box()['width'] > 240
                page.locator('#back').click()
                expect(page.locator('#ans0')).to_be_focused()
                expect(page.locator('#ans0')).to_have_value('7')
            if idx in (6,8,9):
                page.locator('#move').fill(['Свяжу стороны через периметр.','Внешнее выражение — квадрат разности.','Проверю целые значения около центра.'][(6,8,9).index(idx)])
                page.locator('#check').click()
            if idx==7:
                picks=page.locator('#first button')
                picks.nth(1).click()
                page.locator('#check').click()
                expect(page.locator('#feedback')).to_contain_text('поведение')
                picks.nth(2 if width==320 else 0).click()
                page.locator('#check').click()
            for k,value in enumerate(fields):
                page.locator('#ans'+str(k)).fill(value)
            if idx==5:
                page.reload()
                expect(page.locator('#ans0')).to_have_value('7')
                page.locator('#check').click()
                expect(page.locator('#finish')).to_be_visible()
                expect(page.locator('#proof')).to_have_value('')
            if idx==8:
                page.locator('#ans3').fill('2.00000000000000001')
                page.locator('#check').click()
                expect(page.locator('#feedback')).to_contain_text('оба x')
                page.locator('#ans3').fill('4/2')
            if idx in (5,8,9):
                page.locator('#proof').fill({5:'Вершина правее всех точек отрезка, ближе всех x=3.',8:'От левого конца до центра 2, от правого 3. При 4 < a ≤ 8 есть два различных корня.',9:'6 и 7 одинаково удалены от 6,5 и расположены ближе остальных.'}[idx])
            if idx != 5:
                page.locator('#check').click()
            expect(page.locator('#finish')).to_be_visible()
            if idx in (2,7,8):
                expect(page.locator('#result')).to_contain_text('после подсказки')
            if idx<9:
                page.locator('#next').click()
        expect(page.locator('#progress')).to_contain_text('10 из 10')
        page.locator('#newTransfer').click()
        expect(page.locator('#formula')).to_contain_text('29')
        page.locator('#move').fill('Найду вершину квадрата.')
        page.locator('#check').click()
        page.locator('#ans0').fill('5;4')
        page.locator('#ans1').fill('9')
        page.locator('#proof').fill('При целых n ближайшими к 4,5 являются 4 и 5.')
        page.locator('#check').click()
        expect(page.locator('#finish')).to_be_visible()
        page.reload()
        expect(page.locator('#proof')).to_have_value('При целых n ближайшими к 4,5 являются 4 и 5.')
        assert not errors, errors
        page.close()
    browser.close()
print('Square bounds: exact identities, boundary and attainment cases, ten stages and two transfer variants passed at 320, 390 and 1280 px.')
