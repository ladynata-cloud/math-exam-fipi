"""Check invariant hints in the browser, and verify the companion ZIP.

Run python3 tools/ege-books-1028/invariant.py from the checkout.
Set EGE_BOOK_LIVE=1 for the post-deployment run.
"""
from contextlib import nullcontext
import os
from pathlib import Path
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright
from practice import server, fit

SITE = 'https://mathexam.space'
SOURCE = '/ege-profil/part-two/index.html'
STEM = '/downloads/trainers/ege-profil-part-two/ege-profil-part-two'
ROOT = Path(__file__).resolve().parents[2]


def check(browser, url, width):
    ctx = browser.new_context(viewport={'width': width, 'height': 765}, locale='ru-RU',
                              service_workers='block', reduced_motion='reduce')
    if url.startswith('file:'):
        ctx.set_offline(True)
    p = ctx.new_page()
    p.set_default_timeout(8000)
    errors = []
    p.on('pageerror', lambda err: errors.append(str(err)))
    for i, (c, answer) in enumerate(zip([1, 2, 3, 2, 4, 3], [29, 29, 28, 46, 34, 55]), 1):
        n = i + 7
        total = sum(range(1, n+1))
        assert total - (n-1)*c == answer
        p.goto(url + f'#task/numbers-invariant-{i}/guided')
        expect(p.locator('#step-answer')).to_be_visible()
        expect(p.locator('main')).to_contain_text(f'a + b − {c}')
        for j, (value, text) in enumerate([(c, f'a + b − {c}.'),
                                           (n-1, 'количество записей'),
                                           (total, f'от 1 до {n}.')], 1):
            form = p.locator('#step-form')
            expect(form).to_contain_text(f'Шаг {j} из 3')
            entry = p.locator('#step-answer')
            entry.fill('999')
            p.locator('#step-hint').click()
            expect(p.locator('#step-form + .hint')).to_contain_text(text)
            expect(entry).to_have_value('999')
            fit(p)
            entry.fill(str(value))
            entry.press('Enter')
        expect(p.locator('#step-form')).to_have_count(0)
        expect(p.locator('main')).to_contain_text('Шаги пройдены')
        assert not errors, errors
    print('6 tasks, 18 hints, saved drafts and submissions OK', width, url, flush=True)
    ctx.close()


if __name__ == '__main__':
    live = os.getenv('EGE_BOOK_LIVE') == '1'
    with (nullcontext(SITE) if live else server()) as host, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for width in (360, 1280):
            check(browser, host + SOURCE, width)
        if not live:
            offline = ROOT / (STEM[1:] + '.html')
            with ZipFile(ROOT / (STEM[1:] + '-package.zip')) as archive:
                assert archive.testzip() is None
                assert archive.read(offline.name) == offline.read_bytes()
            check(browser, offline.as_uri(), 360)
        browser.close()
