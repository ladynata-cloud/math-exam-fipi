"""Check all first-term checkpoints and return routes using Playwright."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
ROUTE = ROOT / 'geometry-pogorelov' / 'semester'

# Independent arithmetic, including the notation used by Russian pupils.
ANSWERS = {
    7: [('38-12', '38+26'), ('180-128', '52/2'), ('2', '7'), ('18/2', '74/2')],
    8: [('7*2', '7'), ('13*2', '26-8'), ('169-25', '12'), ('3/5', '0,8')],
    9: [('4*9', '6'), ('84/2', '(360-84)/2'), ('9+64-24', '3+8+7'), ('360/8', '40/8')],
}


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_route(page, base):
    page.goto(base)
    page.get_by_role('link', name='Первое полугодие · 7–9 классы').click()
    for grade, pairs in ANSWERS.items():
        term = page.locator(f'#grade-{grade}')
        term.locator(':scope > summary').click()
        links = term.locator('li a').evaluate_all('(links) => links.map(a => a.getAttribute("href"))')
        assert len(links) == len(set(links)) == {7: 16, 8: 15, 9: 14}[grade]
        assert all((ROUTE / urlsplit(link).path).is_file() for link in links)

        for checkpoint, (first, last) in zip(term.locator('.practice').all(), pairs, strict=True):
            checkpoint.locator(':scope > summary').click()
            original = checkpoint.locator(':scope > form')
            inputs = original.locator('.step input')
            assert inputs.nth(0).is_visible() and not inputs.nth(1).is_visible()
            inputs.nth(0).fill('999')
            inputs.nth(0).press('Enter')
            assert inputs.nth(0).get_attribute('aria-invalid') == 'true'
            assert not inputs.nth(1).is_visible()
            assert original.locator('.feedback').inner_text()
            checkpoint.locator('details summary').click()
            assert checkpoint.locator('details p').is_visible()
            inputs.nth(0).fill(first)
            inputs.nth(0).press('Enter')
            inputs.nth(1).fill(last)
            inputs.nth(1).press('Enter')
            assert 'Оба шага верны' in original.locator('.feedback').inner_text()
            checkpoint.get_by_role('button', name='Решить ещё раз').click()
            assert inputs.nth(0).input_value() == '' and not inputs.nth(1).is_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

        for image in term.locator('img').all():
            assert image.evaluate('img => img.complete && img.naturalWidth > 0')
        term.locator('.practice a').first.click()
        assert page.locator('.stage-nav button').count() == 6
        page.get_by_role('link', name=f'К полугодию · {grade} класс').click()
        assert page.locator(f'#grade-{grade}').get_attribute('open') is not None


def check_resume(page, origin):
    url = origin + '/geometry-pogorelov/semester/#grade-8'
    page.goto(url)
    form = page.locator('form[data-checkpoint="8-67"]')
    card = form.locator('..')
    card.locator(':scope > summary').click()
    inputs = form.locator('input')
    def answer(step, value):
        inputs.nth(step).fill(value)
        inputs.nth(step).press('Enter')
    answer(0, '0,6005')
    assert inputs.first.get_attribute('aria-invalid') == 'true' and not inputs.last.is_visible()
    answer(0, '6/10')
    page.reload()
    card.locator(':scope > summary').click()
    assert inputs.first.input_value() == '6/10' and inputs.last.is_enabled()
    answer(1, '0,7995')
    assert inputs.last.get_attribute('aria-invalid') == 'true'
    answer(1, '4/5')
    assert 'с помощью' in form.locator('.feedback').inner_text()
    page.reload()
    card.locator(':scope > summary').click()
    assert 'с помощью' in form.locator('.feedback').inner_text()
    form.get_by_role('button', name='Решить ещё раз').click()
    answer(0, '0,6')
    answer(1, '0,8')
    assert 'самостоятельно' in form.locator('.feedback').inner_text()


def check_sine_workshop(page, origin):
    url = origin + '/geometry-pogorelov/semester/#sinus-kosinus'
    page.goto(url)
    page.evaluate("localStorage.removeItem('mathexam.pogorelov.semester.8-67-inverse')")
    main = page.locator('form[data-checkpoint="8-67"]')
    inverse = page.locator('form[data-checkpoint="8-67-inverse"]')
    card = main.locator('..')
    assert card.get_attribute('open') is not None
    assert card.locator('xpath=ancestor::details[@id="grade-8"]').get_attribute('open') is not None
    # Completed original-format work must continue to reveal the transfer task.
    assert inverse.is_visible()
    main.get_by_role('button', name='Решить ещё раз').click()
    assert not inverse.is_visible()
    model = card.locator('.sine-model')
    assert model.locator('[data-angle="A"]').is_visible()
    assert not model.locator('[data-angle="B"]').is_visible()
    assert not model.locator('.sine-picked').count()
    assert model.locator('[data-observation]').inner_text() == ''

    def answer(form, index, value):
        field = form.locator('.step input').nth(index)
        field.fill(value)
        field.press('Enter')
        return form.locator('.feedback').inner_text()

    def point(side, contains):
        button = model.get_by_role('button', name=side, exact=True)
        button.focus()
        button.press('Space')
        assert contains in model.locator('[data-observation]').inner_text()
        assert model.locator('[data-edge="' + side + '"]').evaluate("edge => edge.classList.contains('sine-picked')")
        assert model.locator('.sine-picked').count() == 1

    assert 'касается вершины A' in answer(main, 0, '8/10')
    assert 'больше единицы' in answer(main, 0, '10/6')
    assert 'два катета' in answer(main, 0, '6/8')
    assert 'длина нужного катета' in answer(main, 0, '6')
    point('AB', 'гипотенуза')
    point('AC', 'проходит через вершину A')
    point('BC', 'Верно')
    answer(main, 0, '3/5')
    assert model.locator('[data-angle="B"]').is_visible()
    assert not model.locator('.sine-picked').count()
    assert 'касается вершины B' in answer(main, 1, '3/5')
    assert 'больше единицы' in answer(main, 1, '10/8')
    assert 'два катета' in answer(main, 1, '8/6')
    point('BC', 'проходит через вершину B')
    point('AC', 'Верно')
    assert 'с помощью' in answer(main, 1, '0,8')
    assert inverse.is_visible()
    assert inverse.locator('input').first.input_value() == ''
    assert 'записал долю' in answer(inverse, 0, '5/13')
    assert 'вся гипотенуза' in answer(inverse, 0, '26')
    answer(inverse, 0, '2*5')
    assert 'длина нужного катета' in answer(inverse, 1, '24')
    assert 'больше единицы' in answer(inverse, 1, '26/24')
    assert 'синус угла R' in answer(inverse, 1, '5/13')
    assert inverse.locator('input').last.get_attribute('aria-invalid') == 'true'
    assert 'с помощью' in answer(inverse, 1, 'sqrt(26^2-10^2)/26')
    page.reload()
    assert 'с помощью' in main.locator('.feedback').inner_text()
    assert 'с помощью' in inverse.locator('.feedback').inner_text()
    inverse.get_by_role('button', name='Повторить обратную задачу').click()
    answer(inverse, 0, '10')
    assert 'самостоятельно' in answer(inverse, 1, '36/39')
    assert 'с помощью' in main.locator('.feedback').inner_text()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


if __name__ == '__main__':
    handler = partial(QuietHandler, directory=str(ROOT))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=os.getenv('GEOMETRY_CHROMIUM'))
            for width in [360, 1180]:
                page = browser.new_page(viewport={'width': width, 'height': 800})
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                check_route(page, f'http://127.0.0.1:{server.server_port}/geometry-pogorelov/')
                check_resume(page, f'http://127.0.0.1:{server.server_port}')
                check_sine_workshop(page, f'http://127.0.0.1:{server.server_port}')
                assert not errors, errors
                page.close()
            browser.close()
        server.shutdown()
    print('PASS: 45 lesson links, 12 two-step problems, 3 grade return journeys and two sine workshops at both widths.')
