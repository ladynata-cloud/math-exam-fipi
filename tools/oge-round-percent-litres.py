"""Browser regression test for the LitRes book (pages 11, 12 and 34).

Run python tools/oge-round-percent-litres.py with Playwright. Override
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH to use a locally installed Chromium.
"""
import os
import re
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
EXERCISES = 'summary:has-text("Выбрать упражнение")'


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def draw(page, values):
    # Reproduce a specific question with the site's own generator. All later
    # random draws pass through. No answer, DOM or progress data is injected.
    page.evaluate("""values => {
        const orig = Math.random;
        Math.random = () => values.length ? values.shift() : orig();
    }""", values)


def percent(page, key):
    page.goto(f'/b/oge26-2/{key}/')
    assert page.is_checked('#litres')
    page.click('#practice')
    page.wait_for_selector('.bh-toggle')
    path = 'percent-meaning' if key == 46 else 'percent-of-number-and-whole'
    assert page.url.endswith(f'/percentages/{path}.html')
    page.click(EXERCISES)
    label = 'Один процент' if key == 46 else 'Число по проценту'
    return page.locator('.chip:visible').filter(has_text=label)


def answer(page, value):
    page.fill('#practice-in', str(value))
    page.click('#p-check')
    feedback = page.inner_text('#p-fb')
    print(value, feedback)
    return feedback


def counts(page, solo, supported):
    assert page.inner_text('#s-ind') == str(solo)
    assert page.inner_text('#s-sup') == str(supported)
    assert page.inner_text('#s-rev') == '0'


def reload_percent(page):
    page.reload()
    page.wait_for_selector('.bh-toggle')
    page.click(EXERCISES)


def series(page, help_last=False):
    chip = percent(page, 46)
    chip.click()
    for i in range(3):
        if i:
            page.click('#p-next')
        question = page.inner_text('#p-q .prompt')
        print(question)
        number = max(map(int, re.findall(r'\d+', question)))
        assert number >= 100
        assisted = help_last and i == 2
        if assisted:
            page.click('.bh-toggle')
            assert 'сто равных частей' in page.inner_text('#p-fb')
        feedback = answer(page, str(number / 100).replace('.', ','))
        assert ('Верно, с поддержкой' if assisted else 'Самостоятельно') in feedback
        counts(page, i + 1 - int(assisted), int(assisted))
        assert ('✓' in chip.inner_text()) == (i == 2 and not help_last)
    reload_percent(page)
    counts(page, 3 - int(help_last), int(help_last))
    assert ('✓' in chip.inner_text()) == (not help_last)


def units(page):
    chip = percent(page, 46)
    draw(page, [.22, .40])
    chip.click()
    assert '300 тысяч жителей' in page.inner_text('#p-q .prompt')
    feedback = answer(page, '3 кг')
    assert feedback and 'Самостоятельно' not in feedback and 'Верно' not in feedback
    assert page.is_enabled('#p-check') and page.is_disabled('#p-next')
    counts(page, 0, 0)
    assert 'Самостоятельно' in answer(page, '3')
    counts(page, 1, 0)


def reverse_price(page):
    chip = percent(page, 47)
    draw(page, [.79, .34, .30])
    chip.click()
    question = page.inner_text('#p-q .prompt')
    assert '15%' in question and '460 ₽' in question and 'до повышения' in question
    assert 'снизить новую цену на 15%' in answer(page, '391')
    counts(page, 0, 0)
    page.click('.bh-toggle')
    assert 'Прежняя цена' in page.inner_text('#p-fb')
    assert 'Верно, с поддержкой' in answer(page, '400')
    reload_percent(page)
    counts(page, 0, 1)


def rounding(page, place):
    page.goto(f'/trainers/rounding-stepwise.html?place={place}')
    name = 'десятков' if place == 1 else 'сотен'
    assert page.input_value('#place') == str(place)
    assert page.inner_text('#prompt').endswith(name)
    page.click('#rounding-options summary')
    draw(page, [.75, .055] if place == 1 else [.055])
    page.click('#med' if place == 1 else '#easy')
    assert page.inner_text('#prompt') == f'Округли число 149 до {name}'
    for digit in (2 - place, 3 - place):
        page.click(f'[data-i="{digit}"]')
    expected = '9' if place == 1 else '4'
    assert f'Цифра справа — {expected}' in page.inner_text('#fb')
    page.click('#up' if place == 1 else '#keep')
    correct = '150' if place == 1 else '100'
    page.fill('#ans', '1 ' + correct[1:])
    page.click('#check')
    print(page.input_value('#ans'), page.inner_text('#fb'))
    assert 'Проверь запись' in page.inner_text('#fb')
    assert page.text_content('#total') == page.text_content('#right') == '0'
    page.fill('#ans', correct)
    page.click('#check')
    assert 'Верно!' in page.inner_text('#fb')
    page.reload()
    assert page.text_content('#total') == page.text_content('#right') == '1'
    assert f'149 до {name} → {correct}' in page.text_content('#history')


def progress(page):
    return page.evaluate("JSON.parse(localStorage.getItem('mathExamCourseProgress.v1') || '{}')")


def equations(page, mode):
    key = 'oge-t9-uravneniya'
    if mode == 'blocked':
        page.add_init_script("""Object.defineProperty(window, 'localStorage', {
            get() {throw new Error('Storage denied');}
        });""")
    page.goto('/trainers/oge-task9-equations.html')
    card = page.locator('[data-task-id=exam-demo-2027]')
    assert '3(x + 8) − 2(x − 8) = 8' in card.locator('.task-q').inner_text()
    field = card.locator('input.ans').first
    assert field.input_value() == ''

    def submit(value):
        field.fill(value)
        card.locator('.btn-row button').first.click()
        text = card.locator('.fb').first.inner_text()
        print(repr(value), text)
        return text

    # The step-by-step helper has its own counters. Read the marathon total.
    results = page.locator('#pane-mara .counters').filter(has_text='из 140')
    if mode == 'correct':
        before = progress(page)
        assert 'Не разобрала ответ' in submit('')
        assert progress(page) == before
        assert 'знак не тот' in submit('32')
        assert 'Решено: 0 из 140' in results.text_content()
        assert '✓ верно' in submit('-32')
        assert 'Решено: 1 из 140' in results.text_content()
        assert 'без подсказок: 1' in results.text_content()
        saved = progress(page)
        assert saved[key]['solvedByType']['LB'] == 1
        page.click('.minimal-hint:visible')
        assert page.locator('button.reveal:enabled:visible').count() == 0
        assert progress(page) == saved
        return
    page.click('.minimal-hint:visible')
    if mode == 'hint':
        card.get_by_text('Подсказка', exact=True).first.click()
        page.reload()
        assert '✓ верно' in submit('-32')
        assert 'Решено: 1 из 140' in results.text_content()
        assert 'без подсказок: 0' in results.text_content()
        assert progress(page)[key]['solvedByType']['LB'] == 1
        return
    for _ in range(5 if mode == 'shown' else 1):
        page.locator('button.reveal:enabled:visible').first.click()
    assert 'подсмотрено, шаг не засчитан' in card.inner_text()
    if mode == 'shown':
        assert 'x = −32' in card.inner_text()
    if mode == 'blocked':
        assert 'Не удалось сохранить' in card.inner_text()
    if mode != 'partial':
        assert '✓ верно' in submit('-32')
        assert 'Решено: 0 из 140' in results.text_content()
        assert 'показан разбор: 1' in results.text_content()
        if mode == 'blocked':
            return
    saved = progress(page)
    assert saved[key]['maraHelp'] == {'exam-demo-2027': 'shown'}
    page.reload()
    assert field.input_value() == '' and 'Шаг уже показан' in card.inner_text()
    assert '✓ верно' in submit('-32')
    print('После обновления', results.text_content())
    assert 'Решено: 0 из 140' in results.text_content()
    assert 'показан разбор: 1' in results.text_content()
    assert progress(page) == saved
    # Simulate the documented reset (delete this trainer's branch only).
    page.evaluate("""key => {
        const name = 'mathExamCourseProgress.v1';
        const data = JSON.parse(localStorage.getItem(name));
        delete data[key];
        localStorage.setItem(name, JSON.stringify(data));
    }""", key)
    page.reload()
    assert '✓ верно' in submit('-32')
    assert 'без подсказок: 1' in results.text_content()
    assert progress(page)[key]['solvedByType']['LB'] == 1


def brief(page):
    page.goto('/books/oge-practice/?edition=75&t=d07&p=34')
    assert page.input_value('#answer') == ''
    for val, message in [('', 'Введи одно число'), ('5', 'Попробуй ещё раз'),
                         ('8', 'Получилось после тренировки')]:
        page.fill('#answer', val)
        page.click('#form [type=submit]')
        assert message in page.inner_text('#feedback')
        if val == '5':
            assert 'значение всей скобки' in page.inner_text('#tip')
        assert '0 из 3' in page.inner_text('#overall')
    page.click('#next')
    page.click('#help')
    page.click('#explain')
    assert not page.is_visible('#answer')
    page.reload()
    assert 'не идёт в самостоятельный зачёт' in page.inner_text('#feedback')


def run(browser, origin):
    errors = []
    for test, args in [(rounding, (1,)), (rounding, (2,)), (series, (False,)),
                       (series, (True,)), (reverse_price, ()), (equations, ('correct',)),
                       (equations, ('shown',)), (equations, ('partial',)),
                       (equations, ('blocked',)), (equations, ('hint',)), (brief, ()), (units, ())]:
        print(test.__name__, args, flush=True)
        page = browser.new_page(base_url=origin, viewport={'width': 1366, 'height': 900})
        page.set_default_timeout(5000)
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(origin + '/') else r.abort())
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
        test(page, *args)
        page.close()
        assert not errors, errors
    print('PASS')


if __name__ == '__main__':
    handler = partial(Handler, directory=str(ROOT))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        try:
            run(browser, f'http://127.0.0.1:{server.server_port}')
        finally:
            browser.close()
            server.shutdown()
