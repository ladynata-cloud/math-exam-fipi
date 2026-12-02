"""Exercise all Rubin textbook entries, six variants and saved learner journeys in Chromium."""
from fractions import Fraction
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import re
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
EDITIONS = {94: (7, 8), 74: (8, 9), 54: (9, 9), 29: (10, 9), 5: (11, 9)}
REVISED = {'74-1.4', '54-2.7', '29-11', '29-12'}


def guided_answers(key, variant, condition):
    """Compute from the displayed data, and verify diversity against the reviewed fixtures."""
    numbers = [int(n) for n in re.findall(r'-?\d+', condition)]
    if key == '74-1.4':
        zero, pole, divisor_zero, divisor_constant = numbers
        assert zero == divisor_zero and zero != pole
        assert (zero, pole) == (variant + 2, variant + 5)
        gap = (4, 2, 5, 8, 10, 20)[variant]
        x = pole + gap
        value = Fraction(x - zero, x - pole) / Fraction(x - divisor_zero, divisor_constant)
        assert value == (Fraction(1, 2), 1, Fraction(2, 5), Fraction(1, 4),
                         Fraction(1, 5), Fraction(1, 10))[variant]
        return [pole, zero, value]
    if key == '54-2.7':
        zero, pole, cutoff = numbers
        assert cutoff == 0 and zero != pole
        strict = '<' in condition
        assert strict == (variant in (2, 4)) and (zero > pole) == (variant % 2 == 1)
        values = [Fraction(x - zero, x - pole) for x in range(-100, 101) if x != pole]
        count = sum((val < cutoff if strict else val <= cutoff) for val in values)
        assert count == (3, 4, 4, 6, 6, 8)[variant]
        return [zero, pole, count]
    if key == '29-11':
        dividend, divisor, minimum, upper = numbers
        quotient, remainder = divmod(dividend, divisor)
        assert dividend == divisor * quotient + remainder
        assert minimum == 0 <= remainder < upper == divisor
        assert quotient == -4 - variant
        return [quotient, remainder]
    if key == '29-12':
        x, y, divisor = numbers
        residues = [x % divisor, y % divisor]
        assert tuple(residues) == ((2, 5), (3, 4), (4, 3))[variant % 3]
        return [*residues, x * y % divisor]
    a = variant + 2
    return {
        '94-1.6': [-2 * (variant + 3), 3 + a],
        '29-19': [a, a**3 - 2*a + 5],
        '5-1.4': [a, a*a],
    }[key]


def check_return(page, textbook_url, index, condition, step):
    page.reload()
    assert page.locator('#condition').inner_text() == condition
    assert page.locator('#step-count').inner_text() == step
    expect(page.locator('#assistance')).to_contain_text('Использована помощь')
    page.locator('#back').click()
    page.wait_for_url(textbook_url)
    page.locator('#main .skill-row').nth(index).get_by_text('Разобрать и решить', exact=True).click()
    assert page.locator('#condition').inner_text() == condition
    assert page.locator('#step-count').inner_text() == step
    expect(page.locator('#assistance')).to_contain_text('Использована помощь')


def check_guided(page, key, variant, url, index):
    condition = page.locator('#condition').inner_text()
    fractions = {'74-1.4': 2, '54-2.7': 1}
    if key in fractions:
        assert page.locator('#condition math mfrac').count() == fractions[key]
    answers = guided_answers(key, variant, condition)
    journey = variant == 1 and key in REVISED
    for i, value in enumerate(answers):
        field = page.locator('#answer')
        step = page.locator('#step-count').inner_text()
        if key == '74-1.4' and i == 2:
            x = re.search(r'x\s*=\s*(\d+)', page.locator('#prompt').inner_text())
            assert x and int(x[1]) == answers[0] + (4, 2, 5, 8, 10, 20)[variant]
        field.fill('9999')
        field.press('Enter')
        assert page.locator('#feedback').inner_text()
        assert page.locator('#exercise').is_visible()
        assert page.locator('#step-count').inner_text() == step
        if journey and i == 0:
            page.locator('#help summary').click()
            assert page.locator('#hint').is_visible()
            expect(page.locator('#assistance')).to_contain_text('Использована помощь')
        # The classroom parser accepts both ordinary fractions and decimal commas.
        field.fill('0,5' if key == '74-1.4' and variant == 0 and i == 2 else str(value))
        field.press('Enter')
        if journey and i == 0:
            next_step = page.locator('#step-count').inner_text()
            assert next_step != step
            check_return(page, url, index, condition, next_step)
    assert page.locator('#result').inner_text() == 'Все шаги верны.'
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    check_independent(page, key, variant, journey)
    return condition, tuple(answers)


def independent_answers(key, variant, condition):
    numbers = [int(n) for n in re.findall(r'-?\d+', condition.replace('−', '-'))]
    if key == '74-1.4':
        coefficient, constant, pole, zero, divisor, x = numbers
        assert pole == 17 + variant and zero == 11 + variant
        assert coefficient * zero == constant and x not in (pole, zero)
        return [pole, zero, Fraction(coefficient * x - constant, x - pole) / Fraction(x - zero, divisor)]
    if key == '54-2.7':
        low, high, zero, pole, cutoff = numbers
        strict = '>' in condition
        assert low == cutoff == 0 and strict == (variant % 2 == 0)
        values = [Fraction(x - zero, x - pole) for x in range(low, high + 1) if x != pole]
        return [pole, sum((v > cutoff if strict else v >= cutoff) for v in values)]
    if key == '29-11':
        dividend, divisor = numbers
        quotient, remainder = divmod(dividend, divisor)
        assert quotient == -11 - variant
        return [quotient, remainder]
    if key == '29-12':
        x, y, divisor = numbers
        return [x * y % divisor]
    if key == '94-1.6':
        first, second, exponent = numbers
        assert 'b²' in condition
        return [first * second, 2 + exponent]
    if key == '29-19':
        linear, constant, zero = numbers
        assert 'x²' in condition
        return [zero**2 + linear * zero - constant]
    assert key == '5-1.4'
    base, numerator, denominator = numbers
    root = 3 + variant
    assert root**denominator == base
    return [root**numerator]


def check_independent(page, key, variant, journey):
    page.locator('#try-independent').click()
    form = page.locator('#independent')
    fields = form.locator('input')
    expected = independent_answers(key, variant, page.locator('#independent-prompt').inner_text())
    assert fields.count() == len(expected)
    assert not page.locator('#help').is_visible()
    assert not form.locator('details').count()
    if journey:
        for i in range(len(expected)):
            fields.nth(i).fill('9999')
        fields.last.press('Enter')
        response = page.locator('#independent-feedback').inner_text()
        assert response and response != 'Самостоятельная проба выполнена.'
        assert not re.search(r'(?<!\w)[+−-]?\d+', response), 'Independent retry discloses a numeric answer'
        page.reload()
        assert form.is_visible() and page.locator('#independent-feedback').inner_text() == response
        assert all(field.input_value() == '9999' for field in fields.all())
    for i, value in enumerate(expected):
        fields.nth(i).fill(str(value))
    fields.last.press('Enter')
    assert page.locator('#independent-feedback').inner_text() == 'Самостоятельная проба выполнена.'
    assert page.locator('#again').is_visible()


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        entry = f'http://127.0.0.1:{server.server_port}/school/index.html'
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE_PATH'))
            page = browser.new_page(viewport={'width': 390, 'height': 840})
            page.set_default_timeout(7000)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(entry + '#books')
            page.locator('#book-search').fill('Рубин')
            assert page.locator('#main .card').count() == 5
            seen = set()
            for source, (grade, count) in EDITIONS.items():
                url = entry + '#book/source-' + str(source)
                page.goto(url)
                page.wait_for_function("n => document.querySelectorAll('#main .skill-row').length === n", arg=count)
                grade_link = page.get_by_role('link', name=f'Все общие темы · {grade} класс', exact=True)
                grade_link.click()
                expect(page).to_have_url(entry + f'?course={grade}#course/{grade}')
                expect(page.locator('#main h1')).to_contain_text(f'{grade} класс')
                page.go_back()
                expect(page).to_have_url(url)
                expect(grade_link).to_be_visible()
                mapping = page.evaluate("(n)=>WorkshopCurriculum.books.find(b=>b.id==='source-'+n).mapping", source)
                assert len({row['section'] for row in mapping}) == count
                for index, row in enumerate(mapping):
                    page.goto(url)
                    card = page.locator('#main .skill-row').nth(index)
                    card.get_by_text('Разобрать и решить', exact=True).click()
                    if row.get('externalPath'):
                        page.wait_for_url('**/school/rubin/practice.html#*')
                        expect(page.locator('#heading')).to_be_visible()
                        key = page.url.split('#')[-1]
                        assert key not in seen
                        seen.add(key)
                        results = []
                        for variant in range(6):
                            results.append(check_guided(page, key, variant, url, index))
                            if variant < 5:
                                page.locator('#again').click()
                        assert len({condition for condition, _ in results}) == 6, key
                        assert len({answers for _, answers in results}) == 6, key
                        page.locator('#back').click()
                        assert page.url.endswith('#book/source-' + str(source))
                    else:
                        page.wait_for_url('**#lesson/' + row['skill'])
                        assert page.locator('#main h1').count()
            assert len(seen) == 7 and REVISED <= seen
            assert not errors, errors
            browser.close()
        server.shutdown()
    print('PASS: 5 editions, 44 section-page links, 42 variants, 4 help/reload/return journeys and 42 independent probes.')
