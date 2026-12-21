#!/usr/bin/env python3
"""Exercise the actual handouts, library and presentation mode with Chromium.

Run a local HTTP server at repository root on port 8751, then run this script
with playwright and PyMuPDF installed. Set CHROMIUM to a system executable
if needed. No learner data, accounts, remote assets or external writes.
"""
from pathlib import Path
import json
import os
import re
import fitz
from playwright.sync_api import sync_playwright, expect

BASE = 'http://127.0.0.1:8751'
HOME = BASE + '/kollegam/'
LIBRARY = HOME + 'oshibki/'
DATA = Path(__file__).parent / 'kollegam'
COUNTS = {n: 3 + len(json.loads((DATA / 'oshibki' / f'{n}.json').read_text(encoding='utf-8')))
          for n in range(5, 12)}


def compact(text):
    return ''.join(text.split())


def viewport(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), page.url


def paper(page, expected, excluded=()):
    pdf = page.pdf(format='A4', prefer_css_page_size=True)
    with fitz.open(stream=pdf, filetype='pdf') as doc:
        assert len(doc) == 1, (page.url, len(doc))
        text = compact(doc[0].get_text())
        for s in expected:
            assert compact(s) in text, (page.url, s, text)
        for s in excluded:
            assert compact(s) not in text, (page.url, s)


def welcome(page):
    page.goto(HOME)
    viewport(page)
    for i, answer in enumerate(('1/6', '1/6')):
        branch = page.locator('.experiment > details').nth(i)
        branch.locator('summary').first.focus()
        page.keyboard.press('Enter')
        branch.locator('.proof summary').click()
        expect(branch.locator('.proof p')).to_contain_text(answer)
        viewport(page)
    expect(page.locator('.pairs dd')).to_have_count(4)
    page.locator('.start-actions .btn').click()
    expect(page.locator('.kits-list a[href*="/urok/"]')).to_have_count(7)
    with page.expect_download() as downloaded:
        page.locator('.bundle').click()
    assert downloaded.value.suggested_filename == 'uroki.zip'
    page.locator('[data-copy=credit] button').click()
    expect(page.locator('[data-copy=credit] [role=status]')).to_have_text('Скопировано')


def classwork(page, grade, wide):
    folder = HOME + f'urok/{grade}/'
    d = json.loads((DATA / f'{grade}.json').read_text(encoding='utf-8'))
    page.goto(folder)
    viewport(page)
    for i, item in enumerate(d['tasks']):
        note = page.locator('.case').nth(i)
        note.locator('summary').first.click()
        expect(note.locator('blockquote')).to_have_text(item['ask'])
        note.locator('.advice summary').click()
        expect(note.locator('.advice details p')).to_have_text(item['check'])
        viewport(page)
    for j, slug in enumerate(('klass', 'povtor')):
        page.goto(folder)
        section = page.locator('.files article').nth(j)
        section.locator('.sharing button').click()
        url = folder + slug + '.html'
        expect(section.locator('[role=status]')).to_have_text('Ссылка скопирована')
        assert page.evaluate('navigator.clipboard.readText()') == url
        section.locator('a.btn').first.click()
        expect(page).to_have_url(url)
        labels = [t['later' if j else 'problem'] for t in d['tasks']]
        if not j:
            labels.append(d['bonus'])
        viewport(page)
        page.locator('.slide-toolbar .btn').click()
        for i, task in enumerate(labels):
            if i:
                page.keyboard.press('ArrowRight')
            expect(page.locator('.slide:visible')).to_have_count(1)
            expect(page.locator('.slide:visible p')).to_have_text(task)
            viewport(page)
            if wide:
                bounds = page.locator('.pager').bounding_box()
                assert bounds['y'] + bounds['height'] <= page.viewport_size['height'], (url, i, bounds)
        expect(page.locator('[data-next]')).to_be_disabled()
        if wide:
            paper(page, labels, [t['key'] for t in d['tasks']])
        page.locator('[data-back]').click()
        expect(page.locator('.slide:visible p')).to_have_text(labels[-2])
        page.keyboard.press('Escape')
        expect(page.locator('.slide:visible')).to_have_count(len(labels))


def library(page):
    page.goto(LIBRARY)
    cases = page.locator('.case:visible')
    expect(cases).to_have_count(21)
    page.locator('#grade').select_option('7')
    expect(cases).to_have_count(COUNTS[7])
    page.locator('#query').fill('3(х+3)')
    expect(cases).to_have_count(1)
    expect(cases.first).to_have_id('case-7-3')
    page.locator('#query').fill('zzz')
    expect(cases).to_have_count(0)
    page.locator('button[type=reset]').click()
    expect(cases).to_have_count(21)
    page.locator('#query').fill('1/11')
    expect(cases.first).to_have_id('case-10-1')
    page.locator('#case-10-1 button').click()
    page.locator('button[type=reset]').click()
    page.locator('#grade').select_option('5')
    expect(cases).to_have_count(COUNTS[5])
    page.locator('#case-5-3 button').click()
    page.locator('.back-to-selection').click()
    page.locator('#selection-link').click()
    expect(cases).to_have_count(2)
    page.locator('.jump').focus()
    page.keyboard.press('Enter')
    expect(page.locator('main')).to_be_focused()
    expect(page).to_have_url(LIBRARY + '#pick=5-3,10-1')
    viewport(page)
    page.locator('#copy-pupil').click()
    expect(page.locator('.selection [role=status]')).to_have_text('Ссылка скопирована')
    assert page.evaluate('navigator.clipboard.readText()') == HOME + 'list.html#set=5-3,10-1'
    tasks = cases.locator('.advice > p:nth-of-type(2)').all_text_contents()
    answers = cases.locator('.advice details p').all_text_contents()
    assert len(tasks) == len(answers) == 2
    page.locator('#pupil-link').click()
    page.locator('.jump').focus()
    page.keyboard.press('Enter')
    expect(page).to_have_url(HOME + 'list.html#set=5-3,10-1')
    page.reload()
    expect(page.locator('.slide')).to_have_count(2)
    assert page.locator('.slide p').all_text_contents() == tasks
    paper(page, tasks, answers)
    page.go_back()
    expect(cases).to_have_count(2)
    page.locator('#case-5-3 button').click()
    expect(cases).to_have_count(1)
    page.locator('#clear-list').click()
    expect(cases).to_have_count(21)
    page.goto(LIBRARY + '#case-6-2')
    expect(page.locator('#case-6-2 blockquote')).to_be_visible()
    page.goto(HOME + 'list.html#set=5-1,invalid')
    expect(page.locator('.slide')).to_have_count(0)
    expect(page.locator('#list-help')).to_contain_text('полную ссылку')


def expanded_bank(page):
    page.goto(LIBRARY)
    cases = page.locator('.case')
    expect(page.locator('.results')).to_contain_text(str(sum(COUNTS.values())))
    page.locator('.directory > summary').click()
    expect(page.locator('.topic-grid details')).to_have_count(13)
    expect(page.locator('.topic-grid a')).to_have_count(200)
    page.locator('.topic-grid summary').first.click()
    target = page.locator('.topic-grid a').first
    expected = int(target.locator('span').text_content())
    target.click()
    expect(cases).to_have_count(expected)
    page.locator('button[type=reset]').click()
    page.locator('.featured').click()
    expect(cases).to_have_count(21)
    expect(page.locator('#topic')).to_have_value('5-88')
    page.locator('button[type=reset]').click()
    page.locator('#query').fill('1/2 + 1/3')
    expect(page.locator('#case-6-2')).to_be_visible()
    page.locator('#query').fill('ОДЗ')
    expect(page.locator('#case-8-3')).to_be_visible()
    page.locator('#query').fill('векторы')
    first = cases.first.get_attribute('id')
    cases.first.locator('.permalink').click()
    expect(cases).to_have_count(1)
    expect(cases.first).to_have_id(first)
    expect(cases.first.locator('blockquote')).to_be_visible()
    page.go_back()
    expect(page.locator('#query')).to_have_value('векторы')
    page.locator('button[type=reset]').click()
    page.locator('#grade').select_option('11')
    page.locator('#subject').select_option('analysis')
    expect(page.locator('.case:not([data-subject=analysis])')).to_have_count(0)
    page.locator('#topic').select_option('11-91')
    expect(page.locator('#case-11-91')).to_be_visible()
    page.reload()
    expect(page.locator('#topic')).to_have_value('11-91')
    expect(page.locator('#case-11-91')).to_be_visible()
    page.locator('#case-11-91 button').click()
    page.locator('button[type=reset]').click()
    page.locator('#grade').select_option('6')
    page.locator('#query').fill('724')
    page.locator('#case-6-4 button').click()
    page.locator('#part').select_option('later')
    page.locator('#pupil-link').click()
    expect(page.locator('.slide')).to_have_count(2)
    page.go_back()
    expect(page.locator('#query')).to_have_value('724')
    expect(page.locator('#part')).to_have_value('later')
    expect(page.locator('#selection-link')).to_contain_text('(2)')
    page.locator('#selection-link').click()
    expect(cases).to_have_count(2)
    expect(cases.last).to_have_attribute('data-number', 'Задание 2')
    data = [json.loads((DATA / 'oshibki' / f'{g}.json').read_text(encoding='utf-8'))[i-4]
            for g, i in ((6, 4), (11, 91))]
    for part in ('problem', 'practice', 'later'):
        suffix = '6-4,11-91' + ('' if part == 'practice' else '&part=' + part)
        page.locator('#part').select_option(part)
        page.locator('#copy-list').click()
        expect(page).to_have_url(LIBRARY + '#pick=' + suffix)
        assert page.evaluate('navigator.clipboard.readText()') == page.url
        page.locator('#copy-pupil').click()
        assert page.evaluate('navigator.clipboard.readText()') == HOME + 'list.html#set=' + suffix
        page.locator('#pupil-link').click()
        expect(page.locator('.slide')).to_have_count(2)
        tasks = [d[part] for d in data]
        assert page.locator('.slide p').all_text_contents() == tasks
        page.locator('.slide-toolbar .btn').click()
        page.keyboard.press('ArrowRight')
        expect(page.locator('.slide:visible p')).to_have_text(tasks[1])
        viewport(page)
        paper(page, tasks, [t[k] for t in data for k in ('wrong', 'ask', 'check', 'key', 'solution')])
        page.go_back()
        expect(cases).to_have_count(2)
    # Capture the exact print DOM while the browser's blocking print call would run.
    page.evaluate("() => { window.print=()=>window.notes=document.querySelector('.print-notes').cloneNode(true) }")
    page.locator('#print-list').click()
    page.evaluate('document.body.append(window.notes)')
    with fitz.open(stream=page.pdf(format='A4'), filetype='pdf') as pdf:
        text = compact(' '.join(s.get_text() for s in pdf))
        for t in data:
            for field in ('skill', 'wrong', 'ask', 'check', 'key', 'solution'):
                assert compact(t[field]) in text, (field, t[field])
        assert 'Печатьразборов' not in text and 'Библиотекаученическихошибок' not in text
    page.evaluate('window.notes.remove()')
    page.goto(LIBRARY + '#pick=6-4,invalid')
    expect(page.locator('.results')).to_contain_text('Часть номеров')
    page.goto(HOME + 'list.html#set=6-4&part=solution')
    expect(page.locator('.slide')).to_have_count(0)
    expect(page.locator('#list-help')).to_contain_text('полную ссылку')


def teacher_practice(page):
    page.goto(LIBRARY)
    page.locator('#grade').select_option('7')
    query = page.locator('#query')
    query.fill('Линейные уравнения и проверка корня')
    expect(page.locator('.case')).to_have_count(3)  # Original classroom packet only.
    open_exercise(page, '7-17', 'Один отрицательный член', 'Откуда взялось слагаемое')
    open_exercise(page, '6-45', 'Треугольник и ось', 'Если принять прямую m за ось Ox')
    open_exercise(page, '8-21', 'Решить новые уравнения', 'Как это видно по знаку дискриминанта')


def open_exercise(page, key, title, question):
    grade = page.locator('#grade')
    grade.select_option(key.split('-')[0])
    query = page.locator('#query')
    query.fill(title)
    case = page.locator('#case-' + key)
    case.locator('button').click()
    page.locator('#part').select_option('later')
    case.locator('.reason > summary').click()
    link = case.locator('.next')
    expect(link).to_contain_text('в новой вкладке')
    expect(link).to_have_attribute('rel', 'noopener')
    link.focus()
    with page.context.expect_page() as opened:
        page.keyboard.press('Enter')
    exercise = opened.value
    assert exercise.evaluate('window.opener === null')
    if key == '6-45':
        expect(exercise.get_by_role('heading', name=title, exact=True)).to_be_visible()
        expect(exercise.locator('body')).to_contain_text('Отметь A′')
    elif key == '8-21':
        expect(exercise.locator('.topic-title')).to_contain_text('§ 20. Дискриминант')
        expect(exercise.locator('#extra-start')).to_have_text(title)
        exercise.locator('#extra-start').press('Enter')
        expect(exercise.locator('#work')).to_contain_text('2x² + 9x − 5 = 0')
        exercise.locator('#roots-back').click()
    else:
        expect(exercise.locator('#problem h2')).to_have_text(title)
    exercise.close()
    expect(grade).to_have_value(key.split('-')[0])
    expect(query).to_have_value(title)
    expect(case.locator('button')).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('#part')).to_have_value('later')
    expect(case.locator('.advice p').last).to_contain_text(question)
    viewport(page)


def every_card(page):
    page.goto(LIBRARY)
    for n, count in COUNTS.items():
        page.locator('#grade').select_option(str(n))
        expect(page.locator('.case')).to_have_count(count)
        # Compare actual text after the student's erroneous step, with all instructions open.
        items = page.locator('.case').evaluate_all("""cards => cards.map(c => {
          for (const summary of c.querySelectorAll('summary')) summary.click();
          const fields = [...c.querySelectorAll('p,blockquote')];
          const visible = fields.every(p => p.getClientRects().length && p.scrollWidth <= p.clientWidth + 1);
          return [visible, ...fields.map(p => p.textContent)];
        })""")
        packet = json.loads((DATA / f'{n}.json').read_text(encoding='utf-8'))['tasks']
        extra = json.loads((DATA / 'oshibki' / f'{n}.json').read_text(encoding='utf-8'))
        for i, t in enumerate(packet + extra):
            keys = ('wrong', 'problem', 'why', 'ask', 'practice', 'check')
            if 'afterPractice' in t:
                keys += ('afterPractice',)
            keys += ('solution', 'later', 'key')
            assert items[i] == [True] + [t[k] for k in keys], (n, i + 1, items[i])
        viewport(page)


def fallback(browser):
    context = browser.new_context(java_script_enabled=False, viewport={'width': 320, 'height': 720})
    p = context.new_page()
    p.goto(HOME)
    p.locator('.experiment summary').first.click()
    expect(p.locator('.proof summary').first).to_be_visible()
    p.locator('a[href="/kollegam/urok/6/"]').first.click()
    expect(p.locator('.for-class').first).to_be_visible()
    p.locator('.for-class').first.click()
    expect(p.locator('.slide:visible')).to_have_count(4)
    p.goto(LIBRARY)
    expect(p.locator('.case')).to_have_count(sum(COUNTS.values()))
    p.locator('.case .reason summary').first.click()
    expect(p.locator('blockquote').first).to_be_visible()
    viewport(p)
    context.close()
    p = browser.new_page()
    p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:undefined})")
    p.goto(HOME + 'urok/6/')
    p.locator('.sharing button').first.click()
    expect(p.locator('[role=status]').first).to_contain_text('вручную')
    assert p.evaluate('getSelection().toString()') == HOME + 'urok/6/klass.html'
    p.close()


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        context = browser.new_context(permissions=['clipboard-write', 'clipboard-read'], reduced_motion='reduce')
        context.route(re.compile('^https://'), lambda route: route.abort())
        errors = []
        p = context.new_page()
        p.set_default_timeout(4000)
        p.on('pageerror', lambda e: errors.append(str(e)))
        for width, height in ((320, 720), (1280, 720)):
            p.set_viewport_size(dict(width=width, height=height))
            welcome(p)
            library(p)
            expanded_bank(p)
            every_card(p)
            teacher_practice(p)
            for grade in range(5, 12):
                classwork(p, grade, width > 900)
        fallback(browser)
        assert not errors, errors
        browser.close()
        print(f'KOLLEGAM_BROWSER_OK: 2 widths, {sum(COUNTS.values())} cards, 49 slides, 3 stages, print, sharing, keyboard and fallbacks')


if __name__ == '__main__':
    main()
