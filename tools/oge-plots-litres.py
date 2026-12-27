"""Run with Python Playwright and CHROMIUM_PATH or a bundled Chromium."""
import math
import os
import re
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DIR = '/trainers/oge-1-5-trainers/'
DIAG = DIR + 'practice-1-5-entry-diagnostic-2026.html'
MAP = DIR + 'practice-1-5-map.html'
ANSWERS = ['16', '10', '123', '2', '96', '7', '670', '4', '2040', '600']


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *args):
        pass


def submit(page, answers):
    page.click('#start-btn')
    for i, answer in enumerate(answers):
        assert page.inner_text('#current-num') == str(i + 1)
        assert not page.is_visible('#review-box')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if i == 6:
            assert page.locator('#question-visual').evaluate('el => el.scrollWidth <= el.clientWidth + 1')
        if i == 3:
            page.select_option('#answer-control', answer)
        else:
            page.fill('#answer-control', answer)
        page.click('#next-btn' if i < 9 else '#finish-btn')
    page.wait_for_selector('#result:visible')


def diagnostic(page):
    page.goto(DIAG)
    attempt = ANSWERS.copy()
    attempt[5] = '6'
    submit(page, attempt)
    assert page.inner_text('#score-val') == '9'
    assert page.locator('#topic-results h4').first.inner_text() == 'Квартиры'
    assert '6 · Квартиры' in page.inner_text('#review-btn')
    page.click('#review-btn')
    assert '13,2 м²' in page.inner_text('#correction-hint')
    assert not page.is_visible('#review-box .answer-pill')
    print('6 →', page.inner_text('#correction-hint'))
    with page.expect_popup() as opened:
        page.click('#review-box a[href*="practice=packages"]')
    practice = opened.value
    assert practice.url.endswith('/trainers/oge-basics/rounding.html?practice=packages')
    question = practice.inner_text('#practicePrompt')
    litres, capacity = map(int, re.findall(r'\d+', question))
    result = math.ceil(litres / capacity)
    practice.fill('#practiceAnswer input', str(result - 1))
    practice.click('#checkTask')
    assert practice.is_visible('#practiceFeedback.bad')
    practice.fill('#practiceAnswer input', str(result))
    practice.click('#checkTask')
    assert practice.is_visible('#practiceFeedback.good')
    print(question, result - 1, '→', result, practice.inner_text('#practiceFeedback'))
    practice.close()
    page.fill('#correction-answer', '8')
    page.click('#correction-form button')
    assert 'меньше' in page.inner_text('#correction-hint')
    page.fill('#correction-answer', '7')
    page.click('#correction-form button')
    assert 'Исправлено с подсказкой' in page.inner_text('#correction-status')
    page.click('#back-results')
    assert page.inner_text('#score-val') == '9'
    page.reload()
    page.click('#resume-btn')
    assert page.inner_text('#score-val') == '9'
    page.click('#review-btn')
    assert 'Первый ответ — 6' in page.inner_text('#review-box')
    page.click('#back-results')
    page.click('#retry-btn')
    assert page.input_value('#variant-select') == '1'
    submit(page, ['11', '15', '129', '2', '96', '8', '700', '8', '2 800', '1000'])
    assert page.inner_text('#score-val') == '10'
    print('Вариант 1 → 9/10. Возврат из тренировки, исправление и восстановление исходных 9/10. Вариант 2 → 10/10.')


def all_hints(page):
    page.goto(DIAG)
    submit(page, ['1 6', '14', '60', '1', '48', '6', '470', '2', '360', '594'])
    assert page.inner_text('#score-val') == '0'
    page.click('#review-btn')
    page.click('details:has(#stepper) > summary')
    for i, answer in enumerate(ANSWERS):
        page.locator('#stepper button').nth(i).click()
        assert not page.is_visible('#review-box .answer-pill')
        hint = page.inner_text('#correction-hint')
        print('Задание', i + 1, hint)
        assert hint and not page.input_value('#correction-answer')
        if i == 8:
            page.click('#review-box summary')
            assert page.is_visible('#review-box .answer-pill')
        if i == 3:
            page.select_option('#correction-answer', answer)
        else:
            page.fill('#correction-answer', answer)
        page.click('#correction-form button')
        expected = 'после просмотра решения' if i == 8 else 'с подсказкой'
        assert expected in page.inner_text('#correction-status')
    page.click('#back-results')
    assert page.inner_text('#score-val') == '0'
    page.goto(MAP)
    assert 'пройдена · 0 / 10' in page.inner_text('[data-diagnostic]')
    assert 'лучший результат 10 / 10' in page.inner_text('[data-diagnostic]')
    page.goto(DIAG)
    page.click('#start-btn')
    page.once('dialog', lambda dialog: dialog.accept())
    page.click('button[data-mode="teacher"]')
    assert page.is_visible('#review-box .answer-pill')
    page.click('button[data-mode="diagnostic"]')
    page.click('details:has(#stepper) > summary')
    page.locator('#stepper button').last.click()
    page.once('dialog', lambda dialog: dialog.accept())
    page.click('#finish-btn')
    assert 'с помощью' in page.inner_text('#level-title')
    assert page.evaluate('JSON.parse(localStorage["mathExamCourseProgress.v1"]).practiceEntryDiagnostic2026.attempts') == 3


def paper(page):
    q = page.locator('.pv-question[data-question="4"]')
    for _ in range(40):
        if 'меньшей стороны' in q.inner_text():
            break
        q.get_by_text('Другие числа для этого вопроса').click()
    assert 'меньшей стороны' in q.inner_text()
    for value in ['1 4/20', '1\u202f4 / 20', '14/0', '0,7 0', '14 / 20']:
        q.locator('[data-pv-field]').first.fill(value)
        q.locator('.pv-check').click()
        print(value, '→', q.locator('.pv-feedback').inner_text().splitlines()[0])
        assert q.get_attribute('data-result') == ('correct' if value == '14 / 20' else 'incorrect')
    assert 'после исправления' in q.locator('.pv-feedback').inner_text()


def apartments(page):
    plan = page.locator('.pv-figure-scroll:has(svg)').first
    assert plan.is_visible()
    plan.evaluate('el => el.scrollLeft = el.scrollWidth')
    assert plan.evaluate('el => el.scrollLeft + el.clientWidth >= el.scrollWidth - 1')
    q = page.locator('.pv-question[data-question="2"]')
    assert '14 штук' in q.inner_text()
    for value, message in [('11', '154'), ('13', 'минимум'), ('12', '168')]:
        q.locator('[data-pv-field]').first.fill(value)
        q.locator('.pv-check').click()
        feedback = q.locator('.pv-feedback').inner_text()
        print(value, '→', feedback)
        assert message in feedback
        assert q.get_attribute('data-result') == ('correct' if value == '12' else 'incorrect')
    assert 'после исправления' in feedback


def roads(page):
    # First basket. A nearby price belongs to a different store.
    totals = [3 * bread + 2 * meat + 3 * potatoes
              for bread, meat, potatoes in [(26, 360, 16), (28, 350, 15), (35, 330, 22), (25, 400, 17)]]
    assert totals == [846, 829, 831, 926]
    q = page.locator('.pv-question[data-question="5"]')
    assert 'картофеля' in q.inner_text()
    for value in [831, 830, 828, 829.01, 829]:
        q.locator('[data-pv-field]').first.fill(str(value))
        q.locator('.pv-check').click()
        assert q.get_attribute('data-result') == ('correct' if value == min(totals) else 'incorrect')
    assert 'после исправления' in q.locator('.pv-feedback').inner_text()


def price(page):
    page.locator('summary:has-text("Выбрать навык")').click()
    page.locator('[data-skill=change]:visible').first.click()
    before, after = map(int, re.findall(r'\d+', page.inner_text('#practice-answer-label')))
    page.fill('#practice-input', str(abs(after - before)))
    page.click('#practice-check')
    assert 'разниц' in page.inner_text('#practice-feedback')
    assert 'процент' in page.inner_text('#practice-feedback')
    page.fill('#practice-input', str(abs(after - before) * 100 // before))
    page.click('#practice-check')
    assert 'исправления' in page.inner_text('#practice-feedback')


def topics(page):
    page.goto(MAP)
    page.click('a[href="#plots"]')
    assert 0 <= page.locator('#plots').bounding_box()['y'] < 600
    entries = page.locator('#plots + p + .grid a')
    assert entries.count() == 8
    for i in range(8):
        item = entries.nth(i)
        link = item.get_attribute('href')
        item.click()
        assert page.url.endswith(DIR + link)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        assert page.locator('input:visible, select:visible').count() > 0
        print(link, page.locator('h1:visible').first.inner_text())
        if link.endswith('paper-sheets.html'):
            paper(page)
        elif link.endswith('apartments.html'):
            apartments(page)
        elif link.endswith('roads-grid.html'):
            roads(page)
        page.go_back()
    page.click('a[href="percent-table-trainer.html"]')
    assert page.is_visible('#practice-input')
    price(page)


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        origin = f'http://127.0.0.1:{server.server_port}'
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
        for width, height in [(360, 800), (1366, 900)]:
            print('Chromium', browser.version, width, height)
            context = browser.new_context(viewport={'width': width, 'height': height},
                                          is_mobile=width < 600, base_url=origin)
            errors = []
            context.route('**/*', lambda r: r.continue_() if r.request.url.startswith(origin + '/') else r.abort())
            context.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
            context.on('page', lambda tab: tab.on('pageerror', lambda e: errors.append(str(e))))
            page = context.new_page()
            page.set_default_timeout(5000)
            diagnostic(page)
            if width == 360:
                all_hints(page)
            topics(page)
            assert not errors, errors
            context.close()
        browser.close()
        server.shutdown()
        print('PASS')
