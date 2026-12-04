"""Audit the constructive number theory lesson with an enumeration oracle and Chromium."""
import argparse
import os
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
LESSON = ROOT / 'exam-lab/methods/examples.html'


def reference_cases():
    cases = []
    triples = {sum(range(a, a + 3)) for a in range(1, 202)}
    quads = {sum(range(a, a + 4)) for a in range(1, 202)}
    for number in range(202):
        cases.append(('recognise', [str(number)], number > 3 and number % 2 == 1 and number not in triples))
        cases.append(('choose', ['counter', str(number)], number >= 12 and number % 2 == 0 and number not in quads))
    for a in range(1, 100):
        p = [a, a + 1]
        cases.append(('partial', [' '.join(map(str, p))], sum(p) in set(range(5, 210, 5)) - set(range(3, 210, 3))))
        q = [a, a + 2, a + 4]
        cases.append(('alone', [' '.join(map(str, q))],
                      a % 2 == 1 and sum(q) in set(range(9, 310, 9)) - set(range(27, 310, 27))))
        r = list(range(a, a + 4))
        cases.append(('guided', [' '.join(map(str, r))], sum(r) == 34))
    feasible90 = [(n, a) for n in range(1, 91) for a in range(1, 91) if sum(range(a, a + n)) == 90]
    feasible128 = [(n, a) for n in range(1, 129) for a in range(1, 129, 2)
                   if sum(range(a, a + 2*n, 2)) == 128]
    assert max(feasible90) == (12, 2) and all(n != 6 for n, a in feasible90)
    assert max(feasible128) == (8, 9)
    for n in range(1, 17):
        for a in range(1, 34):
            cases.append(('exam', ['21 22 23 24', 'no', f'{n} {a}'], (n, a) == max(feasible90)))
            cases.append(('transfer', [str(n), str(a)], (n, a) == max(feasible128)))
    for v in ['5abc', '7.5', '−7', '7/1', '', '1,', '7 11']:
        cases.append(('recognise', [v], False))
    for v in ['12,,13', '0 1', '12 14', '13 12', '12;13;14', '12e0 13']:
        cases.append(('partial', [v], False))
    cases.extend([('partial', ['12; 13'], True), ('partial', ['2,3'], True),
                  ('choose', ['fits', '16'], False), ('exam', ['20 21 22 23', 'no', '12 2'], False),
                  ('exam', ['21 22 23 24', 'yes', '12 2'], False),
                  ('recognise', ['1' + '0'*90 + '1'], True)])
    return cases


def enter(page, *values):
    for i, value in enumerate(values):
        field = page.locator(f'#entry{i}')
        if field.evaluate("e => e.tagName === 'SELECT'"):
            field.select_option(value)
        else:
            field.fill(value)


def ui(page, url):
    page.goto(url)
    assert page.locator('#stage option').count() == 10
    page.locator('#answerForm button[type=submit]').click()
    assert 'Сумма ряда равна 6' in page.locator('#feedback').inner_text()
    page.locator('#start').focus()
    for _ in range(4):
        page.keyboard.press('ArrowRight')
    page.locator('#answerForm button[type=submit]').click()
    assert page.locator('#expression').inner_text() == '5 + 6 + 7 = 18'
    assert 'после обратной связи' in page.locator('#record').inner_text()
    steps = [
        ('slide', ['20']), ('recognise', ['7']), ('guided', ['7 8 9 10']),
        ('partial', ['22 23']), ('alone', ['13 15 17']), ('masked', ['no','3']),
        ('choose', ['counter', '16']), ('exam', ['21 22 23 24', 'no', '12 2']),
        ('transfer', ['8', '9'])]
    # 22+23 = 45 fails the second divisibility test. Repair after a targeted micro-task.
    for stage, values in steps:
        page.locator('#next').click()
        page.wait_for_function('(s) => document.querySelector("#stage").value===s', arg=stage)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if page.locator('#first').is_visible():
            page.locator('#first').fill('Сначала проверю ограничения.')
        if stage == 'slide':
            page.locator('#length').focus()
            page.keyboard.press('ArrowRight')
            assert page.locator('.bar').count() == 4
        if stage in ('alone', 'transfer', 'exam'):
            assert page.locator('#hint').is_hidden()
        enter(page, *values)
        page.locator('#answerForm button[type=submit]').click()
        if stage == 'partial':
            assert 'на 3' in page.locator('#feedback').inner_text()
            page.locator('#remediate').click()
            page.locator('#micro').fill('3')
            page.locator('#microCheck').click()
            assert 'Пока' in page.locator('#microMsg').inner_text()
            page.locator('#micro').fill('1')
            page.locator('#micro').press('Enter')
            assert page.locator('#clinic').is_hidden()
            assert page.locator('#entry0').input_value() == '22 23'
            enter(page, '2 3')
            page.locator('#answerForm button[type=submit]').click()
            assert 'решено с помощью' in page.locator('#record').inner_text()
        assert 'issue' not in page.locator('#feedback').get_attribute('class')
        if stage == 'choose':
            page.locator('#reason').fill('У суммы четырёх соседей остаток 2 при делении на 4.')
            page.reload()
            assert page.locator('#reason').input_value().startswith('У суммы')
            assert page.locator('#first').get_attribute('readonly') is not None
            assert 'с первой попытки' in page.locator('#record').inner_text()
    page.locator('#board summary').click()
    assert '128 фонарей' in page.locator('#boardText').input_value()
    assert '144' not in page.locator('#boardText').input_value()
    assert page.locator('#next').is_hidden()
    assert 'первой попытки' in page.locator('#record').inner_text()
    page.locator('#teacher summary').click()
    page.locator('#key').click()
    assert '144' in page.locator('#solution').inner_text()
    assert 'первой попытки' in page.locator('#record').inner_text()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default=LESSON.as_uri())
    args = parser.parse_args()
    cases = reference_cases()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),
                                     args=['--no-sandbox'])
        for width in (320, 390, 1280):
            page = browser.new_page(viewport={'width': width, 'height': 850}, reduced_motion='reduce')
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            ui(page, args.url)
            if width == 320:
                failures = page.evaluate('cases => cases.filter(([id,v,ok])=>(check(id,v,1)==="")!==ok)', cases)
                assert not failures, failures[:5]
            assert not errors, errors
            page.close()
        browser.close()
    print(f'{len(cases)} independent property checks; ten lessons in Chromium at 320, 390 and 1280 px.')

if __name__ == '__main__':
    main()
