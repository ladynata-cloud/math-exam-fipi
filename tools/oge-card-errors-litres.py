"""Run python tools/oge-card-errors-litres.py with Playwright and Chromium.

Uses the bundled browser unless PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH is set.
The expected answers and cue fragments are independent of the site's data.
"""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]

# Card ID, first cue, optional second cue, (mistake, other mistake, correction).
# Cards 32 and 57 have a single targeted mistake per question.
CASES = [
    ('04', 'масштаб один раз', 'количество клеток',
     [('24', '48', '12'), ('35', '70', '17,5'), ('36', '72', '18')]),
    ('16', 'Общий знаменатель', 'Части пока разного размера',
     [('12', '2', '5'), ('9', '2', '4'), ('20', '2', '7')]),
    ('32', 'сотни, десятки и единицы', None,
     [('24', None, '204'), ('26', None, '206'), ('38', None, '308')]),
    ('43', 'величина прибавки', 'число процентов как рубли',
     [('60', '415', '460'), ('150', '770', '900'), ('72', '612', '672')]),
    ('47', 'длину одного процента', 'весь путь должен быть длиннее',
     [('3', '4,32', '300'), ('0,4', '4.9', '40'), ('1,5', '0,96', '150')]),
    ('56', 'Строгий знак', 'справа от границы',
     [('6', '7', '5'), ('8', '9', '7'), ('9', '10', '8')]),
    ('57', 'сосчитай промежутки', None,
     [('25', None, '22'), ('53', None, '48'), ('55', None, '51')]),
    ('64', 'Квадрат длины', 'сумма катетов',
     [('144', '8', '12'), ('225', '9', '15'), ('576', '18', '24')]),
    ('d01', 'квадрат длины касательной', 'Лежит ли T на отрезке AO?',
     [('64', '4', '8'), ('144', '6', '12'), ('576', '16', '24')]),
    ('d07', 'значение всей скобки', 'прибавить к обеим частям',
     [('5', '2', '8'), ('2', '−2', '6'), ('9', '7', '11')]),
]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def submit(page, value):
    page.fill('#answer', value)
    page.click('#form button[type=submit]')


def check_mistake(page, expected):
    tip = page.inner_text('#tip')
    assert page.inner_text('#feedback') == 'Попробуй ещё раз.'
    assert expected in tip, (expected, tip)
    assert page.is_visible('#answer') and not page.is_visible('#next')
    assert not page.inner_text('#proof')
    assert '0 из 3' in page.inner_text('#overall')
    return tip


def check_cards(page):
    mistakes = pairs = corrections = 0
    for card, first, second, questions in CASES:
        page.goto(f'/books/oge-practice/?edition=75&t={card}')
        for n, (wrong, other, answer) in enumerate(questions, start=1):
            print(card, n, wrong, other, '→', answer, flush=True)
            step = f'Задача {n} из 3'
            assert page.inner_text('#step') == step
            assert not page.inner_text('#tip') and not page.inner_text('#proof')
            assert not page.is_visible('#explain')
            submit(page, wrong)
            initial = check_mistake(page, first)
            assert not page.is_visible('#explain')
            mistakes += 1
            if other is not None:
                expected = second
                if card == '16' and n == 2:
                    expected = 'Сколько девятых в одной трети?'
                submit(page, other)
                tip = check_mistake(page, expected)
                assert tip != initial and page.is_visible('#explain')
                page.reload()
                assert page.inner_text('#step') == step
                assert check_mistake(page, expected) == tip
                assert page.is_visible('#explain')
                pairs += 1
                mistakes += 1
            submit(page, answer)
            assert page.inner_text('#feedback') == 'Получилось после тренировки.'
            assert page.inner_text('#proof') and not page.inner_text('#tip')
            assert not page.is_visible('#answer')
            assert '0 из 3' in page.inner_text('#overall')
            assert page.locator('.track span.guided').count() == n
            corrections += 1
            if n < 3:
                page.click('#next')
        assert '0 из 3' in page.inner_text('#summary')
    assert (pairs, mistakes, corrections) == (24, 54, 30)
    print(f'{pairs} paired cues restored, {mistakes} mistakes, {corrections} corrections')


if __name__ == '__main__':
    handler = partial(QuietHandler, directory=str(ROOT))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        origin = f'http://127.0.0.1:{server.server_port}'
        browser = pw.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        context = browser.new_context(base_url=origin, viewport={'width': 360, 'height': 800},
                                      is_mobile=True)
        context.route('**/*', lambda r: r.continue_() if r.request.url.startswith(origin + '/') else r.abort())
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.set_default_timeout(5000)
        check_cards(page)
        assert not errors, errors
        browser.close()
        server.shutdown()
        print('PASS')
