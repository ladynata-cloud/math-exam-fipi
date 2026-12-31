"""Check the six first-move problems independently and exercise their normal learner UI."""
from fractions import Fraction
from io import BytesIO
from itertools import combinations, product
from math import cos, isclose, pi, sin
import os
from pathlib import Path
import re
import shutil
import sys

import fitz
from playwright.sync_api import expect, sync_playwright


# Angular ticks are multiples of π/6 on the closed interval [0, 2π].
# sin x (2 cos x − 1) = 0, then 2 + sin x ≥ 1, then cos x (2 sin x + 1) = 0.
ROOTS = {
    'lesson': {0, 2, 6, 10, 12},
    'second': {2, 10},
    'later': {3, 7, 9, 11},
}


def arithmetic():
    """Evaluate the original two sides, without applying the learner's cancellation."""
    equations = {
        'lesson': lambda x: (sin(2*x), sin(x)),
        'second': lambda x: ((2 + sin(x))*cos(x), (2 + sin(x))/2),
        'later': lambda x: (sin(2*x), -cos(x)),
    }
    checks = 0
    for index in range(721):
        x = pi*index/360
        for stage, sides in equations.items():
            left, right = sides(x)
            expected = Fraction(index, 60) in ROOTS[stage]
            assert isclose(left, right, rel_tol=0, abs_tol=1e-10) == expected, (stage, x)
            checks += 1
    for k in range(-640, 641):
        x = Fraction(k, 64)
        # Bringing all terms to one side gives (x − 2)(4 − x) ≥ 0.
        assert ((x-2)*(x+3) >= (x-2)*(2*x-1)) == (2 <= x <= 4)
        # The original expression has a hole at x = 1, even from the allowed side.
        original = x != 1 and (x-1)*(x+2)/(x-1) <= 4
        assert original == (x < 1 or 1 < x <= 2)
        checks += 2
    # t = 2**x has positive range and strictly preserves order. Work with
    # rational t on both sides of every critical value; t = 1, 2, 8 ↔ x = 0, 1, 3.
    assert tuple(2**x for x in (0, 1, 3)) == (1, 2, 8)
    for k in range(1, 769):
        t = Fraction(k, 64)
        original = t != 2 and (t-1)*(t-2)*(t-8)/(t-2) <= 0
        assert original == (1 <= t < 2 or 2 < t <= 8)
        checks += 1
    return checks


INTERVALS = {
    'transfer': '[2;4]',
    'fourth': '(−∞;1) ∪ (1;2]',
    'week': '[0;1) U (1;3]',
}
IDEAS = {
    'lesson': 'Раскрою синус двойного угла и перенесу обе части влево.',
    'second': 'Сначала найду наименьшее значение общего множителя.',
    'transfer': 'Перенесу всё налево и исследую знак произведения.',
    'fourth': 'Запишу область определения исходного выражения.',
    'later': 'Запишу синус двойного угла и рассмотрю нули множителей.',
    'week': 'Обозначу два в степени икс через новую положительную переменную.',
}


def start(page, url, stage):
    page.goto(url + '#' + stage)
    expect(page.locator('#work')).to_be_hidden()
    expect(page.locator('#formula')).to_be_visible()
    page.locator('#first').fill(IDEAS[stage])
    page.locator('#commit').click()
    expect(page.locator('#work')).to_be_visible()


def tick(page, value):
    page.locator(f'button[data-k="{value}"]').click()


def supply_answer(page, stage):
    if stage in ROOTS:
        for value in sorted(ROOTS[stage]):
            tick(page, value)
    else:
        page.locator('#interval-answer').fill(INTERVALS[stage])


def check_answer(page, expected, *, accepted):
    page.locator('#check').click()
    if accepted:
        expect(page.locator('#done')).to_be_visible()
        expect(page.locator('#statusline')).to_contain_text(expected, ignore_case=True)
    else:
        expect(page.locator('#done')).to_be_hidden()
        expect(page.locator('#feedback')).to_have_text(expected)


def independent_paths(page, url):
    for stage in IDEAS:
        start(page, url, stage)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), stage
        supply_answer(page, stage)
        check_answer(page, 'с первой попытки без помощи', accepted=True)
        page.reload()
        expect(page.locator('#done')).to_be_visible()
        expect(page.locator('#first')).to_have_value(IDEAS[stage])
        expect(page.locator('#statusline')).to_contain_text('с первой попытки без помощи', ignore_case=True)


def check_wrong_answers(page, url):
    start(page, url, 'lesson')
    # Blind cancellation leaves just cos x = 1/2. All three zeros of sin x
    # must also be selected, including the distinct right end of the interval.
    for value in (2, 10):
        tick(page, value)
    check_answer(page, re.compile(r'.+'), accepted=False)
    for value in (0, 6):
        tick(page, value)
    check_answer(page, re.compile(r'.+'), accepted=False)
    tick(page, 12)
    check_answer(page, 'после исправления', accepted=True)

    start(page, url, 'transfer')
    for value in ('(−∞;4]', '(2;4)', '[2;4] ∪ [10;11]'):
        page.locator('#interval-answer').fill(value)
        check_answer(page, re.compile(r'.+'), accepted=False)
    supply_answer(page, 'transfer')
    check_answer(page, 'после исправления', accepted=True)

    for stage, forbidden in [('fourth', '(−∞;2]'), ('week', '[0;3]')]:
        start(page, url, stage)
        page.locator('#interval-answer').fill(forbidden)
        check_answer(page, re.compile(r'.+'), accepted=False)
        supply_answer(page, stage)
        check_answer(page, 'после исправления', accepted=True)


def checked_moves(page, url):
    correct = dict(lesson=1, second=0, transfer=1, fourth=0, later=1, week=0)
    for stage, index in correct.items():
        page.goto(url + '#' + stage)
        expect(page.locator('#self-review')).to_be_hidden()
        page.locator('#try-move').click()
        options = page.locator('#move-choices button')
        options.nth(1 - index).click()
        expect(page.locator('#move-result')).not_to_have_text(re.compile('^Верно'))
        options.nth(index).click()
        expect(page.locator('#move-result')).to_contain_text('Верно')
        page.reload()
        expect(options.nth(index)).to_have_attribute('aria-pressed', 'true')
        page.locator('#commit').click()
        supply_answer(page, stage)
        check_answer(page, 'с помощью', accepted=True)
        page.locator('#self-review summary').click()
        expect(page.locator('#self-key')).to_be_visible()


def help_paths(page, url):
    page.goto(url + '#lesson')
    page.locator('#stuck').click()
    expect(page.locator('#work')).to_be_visible()
    page.locator('#bridge').click()
    page.locator('#mini-input').fill('3π')
    page.locator('#mini-check').click()
    wrong = page.locator('#mini-feedback').inner_text()
    assert wrong.strip()
    page.locator('#mini-input').fill('2pi')
    page.locator('#mini-check').click()
    assert page.locator('#mini-feedback').inner_text().strip() not in ('', wrong)
    supply_answer(page, 'lesson')
    check_answer(page, 'с помощью', accepted=True)

    start(page, url, 'transfer')
    page.locator('#hint').click()
    supply_answer(page, 'transfer')
    check_answer(page, 'с помощью', accepted=True)


def open_enclosing_details(locator):
    """Reach collapsible teacher controls using the same summary as a reader."""
    for panel in locator.locator('xpath=ancestor::details').all():
        if not panel.evaluate('el => el.open'):
            panel.locator(':scope > summary').click()


def revised_work(page, url):
    start(page, url, 'week')
    supply_answer(page, 'week')
    check_answer(page, 'с первой попытки без помощи', accepted=True)
    proof = page.locator('#proof')
    grade = page.locator('#grade')
    open_enclosing_details(proof)
    proof.fill('Положим t = 2 в степени x. Значение t = 2 исключается из исходной ОДЗ.')
    open_enclosing_details(grade)
    grade.select_option('part')
    proof.fill('Пусть t = 2ˣ > 0, t ≠ 2. Тогда (t−1)(t−8) ≤ 0, откуда 1 ≤ t ≤ 8. '
               'Монотонность даёт отрезок от 0 до 3 включительно, кроме x = 1.')
    expect(grade).to_have_value('')
    grade.select_option('full')
    page.reload()
    expect(proof).to_have_value(re.compile('Монотонность'))
    expect(grade).to_have_value('full')
    page.locator('#interval-answer').fill('[0;3]')
    expect(page.locator('#done')).to_be_hidden()
    expect(grade).to_have_value('')
    check_answer(page, re.compile(r'.+'), accepted=False)
    supply_answer(page, 'week')
    check_answer(page, 'с первой попытки без помощи', accepted=True)


def witnesses(page, url):
    examples = {
        'lesson': ('π/3', '2π'),
        'second': ('0', '1'),
        'transfer': ('3', '0'),
        'fourth': ('2', '1'),
        'later': ('π', 'π/2'),
        'week': ('2', '1'),
    }
    for stage, (bad, good) in examples.items():
        start(page, url, stage)
        page.locator('#audit > summary').click()
        feedback = page.locator('#audit-msg')
        bad_answers = [bad]
        if stage == 'lesson':
            # Multiplication and whitespace must never concatenate integer factors.
            bad_answers.extend(['2*3π/23', '1 2π/6'])
        for wrong in bad_answers:
            page.locator('#witness').fill(wrong)
            page.locator('#audit-check').click()
            rejected = feedback.inner_text()
            assert rejected.strip() and 'Довод верен' not in rejected, (stage, wrong, rejected)
        page.locator('#witness').fill(good)
        page.locator('#audit-check').click()
        expect(feedback).to_contain_text('Довод верен')


def equivalent_answers(page, url):
    # Decompositions are deliberately out of order; singleton points may close
    # an endpoint or repair a split interval but must never fill an excluded hole.
    answers = {
        'transfer': '(3;4] U {3} U [2;3)',
        'fourth': '(1;2] ∪ (−∞;0] ∪ (0;1)',
        'week': '(1;3) U {3} U [0;1)',
    }
    for stage, value in answers.items():
        start(page, url, stage)
        page.locator('#interval-answer').fill(value)
        check_answer(page, 'с первой попытки без помощи', accepted=True)
    page.locator('#interval-answer').fill(answers['week'] + ' U {1}')
    check_answer(page, re.compile(r'.+'), accepted=False)


def interval_oracle(page, url):
    page.goto(url + '#week')
    bounds = range(-2, 3)
    probes = [n/2 for n in range(-4, 5)]
    expected = {'{' + str(n) + '}': [value == n for value in probes] for n in bounds}
    for low, high in combinations(bounds, 2):
        for left, right in product('[(', '])'):
            label = f'{left}{low};{high}{right}'
            expected[label] = [low < value < high or (value == low and left == '[')
                               or (value == high and right == ']') for value in probes]
    count = 0
    for left, left_mask in expected.items():
        pairs = [left + ' ∪ ' + right for right in expected]
        parsed = page.evaluate('(items) => items.map(item => intervalSet(item))', pairs)
        for right, ranges in zip(expected, parsed):
            actual = [any((a < value or (ac and a == value)) and
                          (value < b or (bc and b == value)) for a, b, ac, bc in ranges)
                      for value in probes]
            assert actual == [a or b for a, b in zip(left_mask, expected[right])], (left, right)
            count += len(probes)
    print(f'{count} union, endpoint and singleton probes passed.', flush=True)


def free_angles(page, url):
    def enter(value):
        entry = page.locator('#raw-roots')
        open_enclosing_details(entry)
        entry.fill(value)
        page.locator('#apply-roots').click()

    start(page, url, 'second')
    enter('5π/3; 7π/3')
    expect(page.locator('#raw-msg')).to_contain_text('вне этого отрезка')
    check_answer(page, re.compile(r'.*вне заданного отрезка.*'), accepted=False)
    enter('5π/3; π/3')
    check_answer(page, 'после исправления', accepted=True)

    start(page, url, 'later')
    enter('π//2')
    check_answer(page, re.compile(r'Исправьте запись углов.*'), accepted=False)
    enter('π/2; 7π/6; 3π/2; 11π/6')
    check_answer(page, 'с первой попытки без помощи', accepted=True)

    start(page, url, 'lesson')
    complete = '2π; 5π/3; π; 0; π/3'
    enter(complete + '; π/4')
    check_answer(page, re.compile(r'.*π/4.*исходное уравнение.*'), accepted=False)
    enter(complete)
    check_answer(page, 'после исправления', accepted=True)


def paper_and_keys(page, url):
    # The native print dialog is replaced only for collection of the rendered
    # pages. The real print stylesheet and Chromium PDF generation are used.
    page.goto(url + '#second')
    page.evaluate('window.print = () => {}')
    page.on('dialog', lambda dialog: dialog.accept())
    page.locator('#teacher > summary').click()
    page.locator('#print-student').click()
    page.emulate_media(media='print')
    expect(page.locator('#active')).to_be_hidden()
    expect(page.locator('#paper')).to_be_visible()
    with fitz.open(stream=BytesIO(page.pdf(format='A4')), filetype='pdf') as pdf:
        student = ' '.join(' '.join(p.get_text() for p in pdf).split())
    assert 'Похожая запись' in student and 'Последняя проверка' in student, student
    assert 'Оба множителя проверены' not in student, 'student handout exposes worked solutions'
    page.emulate_media(media='screen')
    page.locator('#first').fill(IDEAS['second'])
    page.locator('#commit').click()
    supply_answer(page, 'second')
    check_answer(page, 'с первой попытки без помощи', accepted=True)

    start(page, url, 'week')
    open_enclosing_details(page.locator('#key'))
    page.locator('#key').click()
    expect(page.locator('#key-text')).to_be_visible()
    supply_answer(page, 'week')
    check_answer(page, 'с помощью', accepted=True)

    page.evaluate('window.print = () => {}')
    page.locator('#print-key').click()
    page.emulate_media(media='print')
    with fitz.open(stream=BytesIO(page.pdf(format='A4')), filetype='pdf') as pdf:
        key = ' '.join(' '.join(p.get_text() for p in pdf).split())
    assert 'Оба множителя проверены' in key and 'Точки 0 и 3 допустимы' in key
    page.emulate_media(media='screen')
    start(page, url, 'later')
    supply_answer(page, 'later')
    check_answer(page, 'с помощью', accepted=True)
    page.goto(url + '#second')
    expect(page.locator('#statusline')).to_contain_text('с первой попытки без помощи', ignore_case=True)


def clean_context(browser, width):
    context = browser.new_context(offline=True, viewport={'width': width, 'height': 840})
    page = context.new_page()
    page.set_default_timeout(3000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    return context, page, errors


def browser_checks(path):
    url = path.resolve().as_uri()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN') or shutil.which('chromium'),
                                    args=['--no-sandbox'])
        try:
            for width in (320, 1280):
                context, page, errors = clean_context(browser, width)
                independent_paths(page, url)
                assert not errors, errors
                context.close()
            for scenario in (check_wrong_answers, checked_moves, help_paths, revised_work, witnesses,
                             equivalent_answers, interval_oracle, free_angles, paper_and_keys):
                context, page, errors = clean_context(browser, 390)
                scenario(page, url)
                assert not errors, errors
                context.close()
        finally:
            browser.close()


if __name__ == '__main__':
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[3] / 'exam-lab/first-move.html'
    print(f'{arithmetic()} original-equation and inequality checks passed.', flush=True)
    browser_checks(target)
    print('All six first-move learner paths passed in offline Chromium.')
