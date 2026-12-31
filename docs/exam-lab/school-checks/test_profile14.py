"""Offline mathematical and headless interaction checks for the skew hinge lab."""
from fractions import Fraction as F
from pathlib import Path
from math import isqrt
import os
import sys
import shutil

from playwright.sync_api import sync_playwright


CASES = [
    ('lesson', 'ABCS', (15, 20, 25, 9), 9, '6/8'),
    ('transfer', 'DEFK', (20, 15, 25, 10), 16, '10,0'),
    ('later', 'MNPK', (65, 156, 169, 80), 25, '.8'),
    ('week', 'LPMQ', (13, 15, 14, 16), 5, '3/5'),
]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def mathematical_checks():
    for name, _, (leg, other, hinge, height), target, _ in CASES:
        foot = F(leg**2 + hinge**2 - other**2, 2 * hinge)
        assert foot == target
        vertical2 = leg**2 - foot**2
        assert vertical2.denominator == 1
        vertical = isqrt(vertical2.numerator)
        assert vertical**2 == vertical2
        slope = F(height, vertical)
        assert slope == {'lesson': F(3, 4), 'transfer': F(5, 6),
                         'later': F(4, 3), 'week': F(4, 3)}[name]
        for half in range(2 * hinge + 1):
            position = F(half, 2)
            horizontal_ray = [foot - position, vertical, 0]
            sloping_ray = [foot - position, vertical, height]
            hinge_ray = [hinge, 0, 0]
            assert (dot(horizontal_ray, hinge_ray) == 0) == (position == target)
            assert (dot(sloping_ray, hinge_ray) == 0) == (position == target)
        if name in ('later','week'):
            hyp = isqrt(height**2 + vertical**2)
            assert hyp**2 == height**2 + vertical**2
            assert F(height if name == 'later' else vertical, hyp) == (
                F(4, 5) if name == 'later' else F(3, 5))


def check_lab(file):
    errors = []
    with sync_playwright() as p:
        executable = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
        browser = p.chromium.launch(executable_path=executable, args=['--no-sandbox'])
        for width in [320, 390, 1280]:
            context = browser.new_context(viewport={'width': width, 'height': 800})
            page = context.new_page()
            page.on('pageerror', lambda err: errors.append(str(err)))
            requests = []
            page.on('request', lambda req: requests.append(req.url))
            for name, points, _, foot, result in CASES:
                a,b,c,s = points
                page.goto(file.as_uri()+'#'+name)
                assert page.locator('#tabs [aria-current]').get_attribute('href') == '#'+name
                assert page.locator('#hint').is_disabled()
                assert page.locator('#proofBox').is_hidden()
                assert page.locator('#teacherKey').is_hidden()
                assert 'stroke-dasharray' in page.locator('#drawing').inner_html()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.locator('#view').click()
                assert page.locator('#viewLabel').inner_text() == 'Вид на основание сверху'
                page.locator('#view').click()
                page.locator(f'[data-ray="{b}"]').click()
                page.locator(f'[data-ray="{s}"]').click()
                if name=='lesson':
                    page.locator('#check').click()
                    assert 'Середина' in page.locator('#feedback').inner_text()
                    page.locator('#hint').click()
                    assert 'относительно' in page.locator('#feedback').inner_text()
                    page.locator(f'[data-ray="{s}"]').click()
                    page.locator(f'[data-ray="{a}"]').click()
                    page.locator('#check').click()
                    assert 'вдоль' in page.locator('#feedback').inner_text()
                    page.locator(f'[data-ray="{a}"]').click()
                    page.locator(f'[data-ray="{s}"]').click()
                page.locator('#distance').fill(str(foot))
                page.locator('#distance').press('Tab')
                page.locator('#check').click()
                assert page.locator('#proofBox').is_visible()
                assert page.locator('#proof').input_value() == ''
                if name == 'transfer':
                    page.locator('#proof').fill('Оба луча перпендикулярны ребру.')
                if name=='later':
                    page.locator('#answer').fill('1/0')
                    page.locator('#checkAnswer').click()
                    assert 'Введите' in page.locator('#numericFeedback').inner_text()
                    page.locator('#answer').fill('2')
                    page.locator('#checkAnswer').click()
                    assert 'синуса' in page.locator('#numericFeedback').inner_text()
                    assert page.locator('#result').is_hidden()
                if name=='week':
                    page.locator('#teacher summary').click()
                    page.locator('#reveal').click()
                    assert '13²' in page.locator('#teacherKey').inner_text()
                page.locator('#answer').fill(result)
                page.locator('#answer').press('Enter')
                assert page.locator('#result').is_visible()
                classification={'lesson':'С подсказкой','transfer':'С первой попытки',
                                'later':'После обратной связи','week':'С открытым ключом'}[name]
                assert classification in page.locator('#score').inner_text()
                assert 'Числовой ответ верен' in page.locator('#numericFeedback').inner_text()
                page.reload()
                expected_note = 'Оба луча перпендикулярны ребру.' if name == 'transfer' else ''
                assert page.locator('#proof').input_value() == expected_note
                assert classification in page.locator('#score').inner_text()
                page.locator('#board summary').click()
                assert len(page.locator('#boardText').inner_text()) > 80
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert all(not url.startswith(('https://','http://')) for url in requests)
            context.close()
        browser.close()
    assert not errors, errors


if __name__ == '__main__':
    mathematical_checks()
    file = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).with_name('profile14.html').resolve()
    check_lab(file)
    print('4 exact geometric models, 940 scalar projection checks; 4 end-to-end paths on 3 widths, score persistence and offline access passed.')
