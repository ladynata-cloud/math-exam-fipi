"""Check the substitution lesson against independent arithmetic and pupil journeys."""
from fractions import Fraction
from pathlib import Path
from shutil import which
import os
import sys

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[3]
PAGE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / 'exam-lab/methods/substitution.html'
# Each accepted answer below is computed independently of the lesson's data.
integers = range(-15, 16)
guided = [x for x in integers if (x - 2)**4 - 5*(x - 2)**2 + 4 == 0]
solo = [x for x in integers if (x + 1)**4 - 10*(x + 1)**2 + 9 == 0]
choice = [x for x in integers if x*(x + 1)*(x - 2)*(x - 3) == 40]
power = [x for x in integers if Fraction(9)**x - 10*Fraction(3)**x + 9 == 0]
exam = [x for x in integers if Fraction(4)**x - 9*Fraction(2)**(x + 1) + 32 == 0]
assert (guided, solo, choice, power, exam) == ([0, 1, 3, 4], [-4, -2, 0, 2], [-2, 4], [0, 2], [1, 4])
for x in integers:
    assert (x-2)**4-5*(x-2)**2+4 == ((x-2)**2-1)*((x-2)**2-4)
    assert (x+1)**4-10*(x+1)**2+9 == ((x+1)**2-1)*((x+1)**2-9)
    assert x*(x+1)*(x-2)*(x-3)-40 == (x*(x-2)-8)*(x*(x-2)+5)
    assert Fraction(9)**x-10*Fraction(3)**x+9 == (Fraction(3)**x-1)*(Fraction(3)**x-9)
    assert Fraction(4)**x-9*Fraction(2)**(x+1)+32 == (Fraction(2)**x-2)*(Fraction(2)**x-16)
assert [x for x in exam if 3 <= 2**x <= 17] == [4]
assert 3**2-2*3-3 == 0 and (-1)**2-2*(-1)-3 == 0 and 6+3 == 3**2
for dur, rate, delta in [(3, 2, 56), (2, 3, 72)]:
    p = rate**dur
    assert p**2-p == delta and p > 0 and 1-p < 0


def entered(values):
    return '; '.join(str(x) for x in reversed(values))


def fill_numbers(page, *values):
    for i, value in enumerate(values):
        page.locator('#ans'+str(i)).fill(value)


def check_answer(page):
    page.locator('#check').click()


def complete(page):
    check_answer(page)
    expect(page.locator('#finish')).to_be_visible()


def advance(page, stage):
    page.locator('#next').click()
    expect(page.locator('#stages')).to_have_value(str(stage-1))
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    assert page.locator('#statement').bounding_box()['width'] > 240


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN') or which('chromium') or which('google-chrome'), args=['--no-sandbox'])
    for width in (320, 390, 1280):
        page = browser.new_page(viewport={'width': width, 'height': 820})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(PAGE.as_uri()+'?attempt=width'+str(width))
        picks=page.locator('#first button')
        picks.nth(1).click()
        picks.nth(2).click()
        check_answer(page)
        fill_numbers(page,'9')
        complete(page)
        advance(page,2)
        slider=page.locator('#slider')
        slider.focus()
        slider.press('Home')
        slider.press('ArrowRight')
        slider.press('ArrowRight')
        expect(page.locator('#coords')).to_have_text('x = -2, t = 4')
        assert page.locator('#dot').get_attribute('cy')=='109'
        fill_numbers(page,'2; −2','1')
        complete(page)
        advance(page,3)
        page.locator('#move').fill('x⁴')
        check_answer(page)
        expect(page.locator('#repair')).to_be_visible()
        page.locator('#repair').click()
        page.locator('#microAnswer').fill('9')
        page.locator('#microAnswer').press('Enter')
        expect(page.locator('#microMsg')).to_contain_text('целое выражение')
        assert page.locator('#feedback').bounding_box()['width'] > 240
        page.locator('#back').click()
        expect(page.locator('#move')).to_be_focused()
        expect(page.locator('#move')).to_have_value('x⁴')
        page.locator('#move').fill('t = х²')
        check_answer(page)
        fill_numbers(page,'16')
        complete(page)
        expect(page.locator('#result')).to_contain_text('после подсказки')
        advance(page,4)
        fill_numbers(page,'4;1',entered(guided))
        complete(page)
        advance(page,5)
        fill_numbers(page,'3;−1','3;−1','6')
        check_answer(page)
        expect(page.locator('#feedback')).to_contain_text('неотрицателен')
        page.locator('#ans1').fill('3')
        complete(page)
        advance(page,6)
        assert page.locator('#hint').is_hidden()
        page.locator('#ans0').fill(entered(solo))
        page.reload()
        expect(page.locator('#ans0')).to_have_value(entered(solo))
        complete(page)
        expect(page.locator('#result')).to_contain_text('с первой попытки')
        advance(page,7)
        page.locator('#move').fill('3^(x)')
        check_answer(page)
        fill_numbers(page,'1;9',entered(power))
        complete(page)
        advance(page,8)
        page.locator('#first button').nth(1).click()
        check_answer(page)
        expect(page.locator('#feedback')).to_contain_text('40')
        page.locator('#first button').nth(2 if width==320 else 0).click()
        check_answer(page)
        fill_numbers(page,'8;-5',entered(choice))
        complete(page)
        advance(page,9)
        page.locator('#move').fill('2ˣ')
        check_answer(page)
        fill_numbers(page,entered(exam),'4.000000000000000001')
        check_answer(page)
        expect(page.locator('#finish')).to_be_hidden()
        page.locator('#ans1').fill('4x')
        check_answer(page)
        expect(page.locator('#feedback')).to_contain_text('число')
        page.locator('#ans1').fill('8/2')
        check_answer(page)
        expect(page.locator('#finish')).to_be_visible()
        expect(page.locator('#proof')).to_have_value('')
        page.locator('#proof').fill('При t = 2ˣ > 0 получаем (t − 2)(t − 16) = 0. Отрезку соответствует 3 ≤ t ≤ 17, поэтому остаётся 16.')
        expect(page.locator('#proof')).to_have_value('При t = 2ˣ > 0 получаем (t − 2)(t − 16) = 0. Отрезку соответствует 3 ≤ t ≤ 17, поэтому остаётся 16.')
        advance(page,10)
        page.locator('#move').fill('Обозначу показание в середине за u.')
        check_answer(page)
        fill_numbers(page,'2')
        page.locator('#proof').fill('u² − u = 56, откуда u = 8, отрицательный корень невозможен.')
        complete(page)
        expect(page.locator('#progress')).to_contain_text('10 из 10')
        page.locator('#newTransfer').click()
        expect(page.locator('#statement')).to_contain_text('72')
        page.locator('#move').fill('За два равных промежутка показание умножается на один и тот же множитель.')
        check_answer(page)
        fill_numbers(page,'3')
        page.locator('#proof').fill('u² − u = 72. u = 9, значит, за час множитель 3.')
        complete(page)
        page.reload()
        expect(page.locator('#finish')).to_be_visible()
        page.locator('#newTransfer').click()
        expect(page.locator('#finish')).to_be_visible()
        assert '56' in page.locator('#proof').input_value()
        assert not errors, errors
        page.close()
    browser.close()
print('Substitution: mathematical identities, ten stages and two transfer variants passed at 320, 390 and 1280 px.')
