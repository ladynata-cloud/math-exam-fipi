"""Protect all sixteen finance returns without adding book UI to the board.

Use EGE_BOOK_LIVE=1 for the deployment check. The online version returns to the
same attempt. A standalone download should link back to the HTTPS page.
"""
from contextlib import nullcontext
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from practice import server, fit

SITE = 'https://mathexam.space'
COURSE = '/ege-profil/start/index.html'
GUIDE = '/books/ege/profile.html#try16'
FILE = 'downloads/trainers/ege-profil-start/ege-profil-start.html'


def run(browser, host, width):
    ctx = browser.new_context(viewport={'width': width, 'height': 740},
                              locale='ru-RU', service_workers='block', reduced_motion='reduce')
    ctx.route('**/*', lambda r: r.continue_()
              if r.request.url.startswith(host + '/') else r.abort())
    p = ctx.new_page()
    p.set_default_timeout(6000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.goto(host + COURSE + '#lesson/applied-percent')
    ids = p.evaluate('ProfileExamMap.get(16).lessonIds')
    assert len(ids) == len(set(ids)) == 16
    assert set(k for k in ids if not k.startswith('finance-lesson-')) == {
        'applied-percent', 'applied-loan-linear', 'applied-loan-equal'}
    for key in ids:
        src = host + COURSE + '#lesson/' + key
        p.goto(src)
        link = p.locator('.lesson-head [data-ege-book] a')
        expect(link).to_have_count(1)
        expect(link).to_be_visible()
        expect(link).to_contain_text('№16')
        expect(link).to_have_attribute('href', GUIDE)
        fit(p)
        link.click()
        expect(p).to_have_url(host + GUIDE)
        expect(p.locator('#work .kicker')).to_contain_text('№16 · А · Первая попытка')
        expect(p.locator('#work-value')).to_be_visible()
        fit(p)
        expect(p.locator('#work a[data-book]')).to_have_attribute(
            'href', p.locator('#n16 a[data-book]').get_attribute('href'))
    p.goto(host + COURSE + '#lesson/geo-angles')
    expect(p.locator('[data-ege-book] a')).to_have_attribute('href', '/books/ege/profile.html#try1')
    p.goto(host + COURSE + '#lesson/bridge-fractions')
    expect(p.locator('.lesson-head h1')).to_be_visible()
    expect(p.locator('[data-ege-book]')).to_have_count(0)
    p.set_content('<iframe src="' + host + COURSE + '#lesson/applied-percent"></iframe>')
    frame = p.frame_locator('iframe')
    expect(frame.locator('.lesson-head h1')).to_be_attached()
    expect(frame.locator('[data-ege-book]')).to_have_count(0)
    assert not errors, errors
    ctx.close()
    print(width, '16 finance, first part, foundation, iframe OK', flush=True)
    return ids


def standalone(browser, ids):
    file = (Path(__file__).resolve().parents[2] / FILE).as_uri()
    ctx = browser.new_context(offline=True, service_workers='block')
    p = ctx.new_page()
    for key in ids:
        p.goto(file + '#lesson/' + key)
        expect(p.locator('.lesson-head [data-ege-book] a')).to_have_attribute('href', SITE + GUIDE)
        expect(p.locator('.lesson-head .eyebrow')).to_contain_text('№16')
    ctx.close()
    print('Offline HTTPS return OK', flush=True)


if __name__ == '__main__':
    live = os.getenv('EGE_BOOK_LIVE') == '1'
    with (nullcontext(SITE) if live else server()) as host, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for width in (360, 1280):
            ids = run(browser, host, width)
        if not live:
            standalone(browser, ids)
        browser.close()
