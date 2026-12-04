"""Recalculate the nine answers and exercise the offline diagnostic routes."""
import os
import shutil
import sys
import tempfile
from fractions import Fraction as Q
from pathlib import Path

from playwright.sync_api import sync_playwright


def expected_values():
    probability = [Q(12, 12 + 18), Q(3, 3 + 9), Q(5, 5 + 15)]
    speed = [
        Q(120) / (Q(60, 30) + Q(60, 60)),
        Q(84) / (2 + Q(1, 2) + Q(7, 2)),
        (Q(1, 2) * 24 + Q(3, 2) * 40) / 2,
    ]
    # A quadratic's vertex and its two endpoints are the only candidates.
    first = max((x - 2) ** 2 - 3 for x in (-1, 2, 4))
    second = max((-3, -1, 2), key=lambda x: 12 - (x + 1) ** 2)
    third = max(10 - (x - 1) ** 2 for x in (2, 4))
    return {'probability': probability, 'speed': speed, 'extremum': [first, second, third]}


def submit(page, value):
    page.locator('#answer').fill(value)
    page.locator('#answer').press('Enter')


def width_fits(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


def check_mini(page, route, index):
    assert page.locator('#back').is_visible()
    width_fits(page)
    if route == 'probability':
        page.locator('#try').click()
        assert 'Найдите' in page.locator('#feedback').inner_text()
        for cell in ((0, 1) if index == 1 else (0, 2)):
            page.locator(f'[data-id="{cell}"]').click()
        page.locator('#try').click()
        total = page.locator('#total')
        total.fill('1')
        total.press('Enter')
        assert 'Сложите' in page.locator('#feedback').inner_text()
        total.fill('10' if index == 1 else '9')
        total.press('Enter')
    elif route == 'speed':
        page.locator('#d').fill('18')
        page.locator('#t').fill('3')
        page.locator('#t').press('Enter')
        assert 'Километры' in page.locator('#feedback').inner_text()
        page.locator('#d').fill('36')
        if index == 1:
            page.locator('#t').press('Enter')
            assert 'полчаса' in page.locator('#feedback').inner_text()
            page.locator('#t').fill('3,5')
        page.locator('#t').press('Enter')
    else:
        observed = page.locator('#observed')
        observed.fill('8')
        observed.press('Enter')
        assert 'Передвиньте' in page.locator('#feedback').inner_text()
        slider = page.locator('#probe')
        slider.press('Home')
        if index != 2:
            slider.press('ArrowRight')
            slider.press('ArrowRight')
        observed.fill('0' if index == 1 else ('7' if index == 2 else '8'))
        observed.press('Enter')
    assert 'Шаг выполнен' in page.locator('#feedback').inner_text()
    page.locator('#back').press('Enter')
    assert page.locator('#move').get_attribute('readonly') is not None
    assert 'исходному' in page.locator('#feedback').inner_text()


def run(file):
    values = expected_values()
    wrong = {'probability': ['3/10','3/5','5/12'],
             'speed': ['45','168/11','72'],
             'extremum': ['−3','12','10']}
    errors, external = [], []
    with sync_playwright() as p:
        binary = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
        browser = p.chromium.launch(executable_path=binary, args=['--no-sandbox'])
        for width, assist in [(320, True), (390, False), (1280, True)]:
            context = browser.new_context(viewport={'width': width, 'height': 850}, offline=True)
            page = context.new_page()
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('request', lambda req: external.append(req.url) if req.url.startswith('http') else None)
            for route, answers in values.items():
                page.goto(file.as_uri()+'#'+route)
                for i, correct in enumerate(answers):
                    assert f'{i+1} из 3' in page.locator('.eyebrow').inner_text()
                    width_fits(page)
                    question = page.locator('#lesson > p').nth(1).inner_text()
                    page.locator('#move').fill(f'Проверю предположение {i+1} <b>здесь</b>')
                    submit(page, '2x')
                    assert 'Введите число' in page.locator('#feedback').inner_text()
                    assert page.locator('#move').is_editable()
                    if assist:
                        submit(page, wrong[route][i])
                        check_mini(page, route, i)
                        assert page.locator('#answer').input_value() == wrong[route][i]
                        assert page.locator('#lesson > p').nth(1).inner_text() == question
                    elif i == 1:
                        submit(page, '74')
                        assert 'не сошёлся' in page.locator('#feedback').inner_text()
                    if route == 'probability' and i != 2:
                        page.locator('#format').click()
                        page.locator('#num').fill(str(correct.numerator))
                        page.locator('#den').fill('0')
                        page.locator('#den').press('Enter')
                        assert 'ненулевым' in page.locator('#feedback').inner_text()
                        page.locator('#den').fill(str(correct.denominator))
                        page.locator('#den').press('Enter')
                    else:
                        answer = '0,25' if route == 'probability' else str(correct)
                        submit(page, answer)
                    badge = ('С помощью' if assist else
                             ('После своей повторной попытки' if i == 1 else 'С первой попытки'))
                    assert badge in page.locator('.feedback.good').inner_text()
                    page.reload()
                    assert page.locator('#next').is_visible()
                    page.locator('#next').click()
                assert page.locator('#heading').inner_text() == 'Три задачи пройдены'
                page.locator('#tutor summary').click()
                assert '<b>здесь</b>' in page.locator('#teacher').inner_text()
                assert page.locator('#teacher b').count() == 0
                page.locator('#restart').click()
                submit(page, str(answers[0]))
                assert 'Повтор знакомого условия' in page.locator('.feedback.good').inner_text()
            context.close()
        if 'data-mathexam-home-link' in file.read_text() and 'navigator-data.js' in file.read_text():
            from build_methods_bundle import pack_page
            from build_school import rewrite_html
            src = 'exam-lab/methods/profile-diagnosis.html'
            raw = file.read_text()
            variants = [pack_page(src, raw), rewrite_html(src, 'methods/profile-diagnosis.html', raw,
                        {src:'methods/profile-diagnosis.html', 'exam-lab/methods/index.html':'methods/index.html',
                         'exam-lab/rescue.html':'rescue.html'}).decode()]
            for variant in variants:
                with tempfile.TemporaryDirectory() as tmp:
                    offline = Path(tmp) / 'lesson.html'
                    offline.write_text(variant)
                    page = browser.new_page(offline=True)
                    for route in values:
                        page.goto(offline.as_uri()+'#'+route)
                        link = page.locator('#teacher a[data-course="'+route+'"]')
                        assert link.get_attribute('href').startswith('https://mathexam.space/ege-profil/trainers/')
                        assert '(на сайте)' in link.text_content()
                    page.close()
        browser.close()
    assert not errors, errors
    assert not external, external
    print('9 independent mathematical answers; all three offline routes, corrections, return, fresh and repeated answers passed at 320/390/1280px.')


if __name__ == '__main__':
    default = Path(__file__).resolve().parents[3] / 'exam-lab/methods/profile-diagnosis.html'
    run(Path(sys.argv[1]).resolve() if len(sys.argv)>1 else default)
