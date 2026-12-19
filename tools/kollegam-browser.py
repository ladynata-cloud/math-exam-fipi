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
    expect(cases).to_have_count(3)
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
    expect(p.locator('.case')).to_have_count(21)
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
            for grade in range(5, 12):
                classwork(p, grade, width > 900)
        fallback(browser)
        assert not errors, errors
        browser.close()
        print('KOLLEGAM_BROWSER_OK: 2 widths, 49 slides, sharing, selections, paper, keyboard and fallbacks')


if __name__ == '__main__':
    main()
