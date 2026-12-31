"""Check the book's practical sheets in Chromium with local HTTP responses only.

Run python tools/oge-plots-reopen.py. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
when using a system Chromium instead of Playwright's bundled browser.
"""
from pathlib import Path
import os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
COURSE = 'mathExamCourseProgress.v1'


def serve(route):
    url = urlsplit(route.request.url)
    path = (ROOT / url.path.lstrip('/')).resolve()
    if path.is_dir():
        path /= 'index.html'
    if url.netloc == 'mathexam.space' and ROOT in path.resolve().parents and path.is_file():
        route.fulfill(path=path)
    else:
        route.abort()


def card(page, n):
    return page.locator(f'.pv-question[data-question="{n}"]')


def submit(page, n, answer, ok=True):
    row = card(page, n)
    row.locator('[data-pv-field]').first.fill(str(answer))
    row.locator('.pv-check').click()
    page.wait_for_function('(args) => document.querySelector(args[0]).dataset.result === args[1]',
                           arg=[f'.pv-question[data-question="{n}"]', 'correct' if ok else 'incorrect'])
    return row.locator('.pv-feedback').inner_text()


def stored(page, key=COURSE):
    return page.evaluate('key => JSON.parse(localStorage.getItem(key) || "{}")', key)


def run(browser, width, entry):
    context = browser.new_context(viewport={'width': width, 'height': 850}, is_mobile=width == 360,
                                  has_touch=width == 360, service_workers='block')
    context.route('**/*', serve)
    context.route_web_socket('**/*', lambda socket: socket.close())
    errors = []

    def open_book():
        page = context.new_page()
        page.set_default_timeout(4000)
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(f'https://mathexam.space/b/oge26-2/{entry}/')
        page.locator('#practice').click()
        card(page, 2).wait_for()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        return page

    def reopen(page):
        page.close()
        return open_book()

    page = open_book()
    if entry in ('06', '12'):
        land = entry == '06'
        topic = 'practiceLandPlotsTrainer' if land else 'practiceTariffsTrainer'
        own = 'landPlotsTrainer.v2' if land else 'tariffsTrainer.v2'
        kind, n, right = ('geom', 2, 32) if land else ('count', 3, 4)
        wrong_n, mistake, corrected = (4, 225, 125) if land else (2, 0, 350)
        assert 'первой проверки' in submit(page, n, right)
        submit(page, wrong_n, mistake, False)
        assert card(page, wrong_n).locator('[data-pv-field]').is_disabled()
        card(page, wrong_n).locator('.pv-original summary').click()
        assert str(corrected) in card(page, wrong_n).locator('.pv-original').inner_text()
        previous = stored(page, own)
        assert previous['perType'][kind] == 1
        page.reload()
        assert 'новый вариант' in submit(page, n, right)
        assert 'первой проверки' not in submit(page, wrong_n, corrected)
        page = reopen(page)
        assert 'новый вариант' in submit(page, n, right)
        assert stored(page, own) == previous
        assert stored(page)[topic]['solved'] == 0
        page.get_by_role('button',name='Новый вариант',exact=True).click()
        assert page.url.endswith('?v=2')
        assert stored(page, own)['vcount'] == 2
        assert stored(page, own)['perType'][kind] == 1
        # 26 squares of 4 m² each, or four months over 3 GB.
        assert 'первой проверки' in submit(page, n, 104 if land else 4)
        assert stored(page, own)['perType'][kind] == 2
        # A hint alone must never change the course. Revisit the same URL
        # in a fresh tab, so neither the DOM nor sessionStorage can help.
        page.goto(page.url.split('?')[0] + '?v=1')
        other, correct = (3, 12) if land else (4, 100)
        before = stored(page)
        card(page, other).locator('.pv-help-button').click()
        assert stored(page) == before
        page = reopen(page)
        if not page.url.endswith('?v=1'):
            page.goto(page.url.split('?')[0] + '?v=1')
        assert 'с помощью' in submit(page, other, correct)
        assert stored(page, own)['perType'][kind] == 2
    else:
        n, right = {'04': (2, 12), '08': (4, None), '09': (3, 17),
                    '10': (3, 15), '11': (2, '15,84')}[entry]
        prompt = card(page, n).locator('.pv-question-condition').inner_text()
        if entry == '08':
            right = '0,7' if 'длины меньшей' in prompt else '1,4'

        def same_question():
            if entry == '08':
                # Random paper problems have no variant number. Re-select the
                # exact displayed ratio and format, not a different sheet.
                page.evaluate('''target => {
                  const question=()=>document.querySelector('.pv-question[data-question="4"]');
                  for(let i=0;i<240;i++){
                    const row=question();
                    if(row.querySelector('.pv-question-condition').innerText===target)return;
                    row.querySelector('button.pv-button').click();
                  }
                  throw Error('Ratio was not regenerated');
                }''', prompt)
            assert card(page, n).locator('.pv-question-condition').inner_text() == prompt

        before = stored(page)
        card(page, n).locator('.pv-help-button').click()
        assert stored(page) == before
        page = reopen(page)
        same_question()
        assert 'с помощью' in submit(page, n, right)
        previous = stored(page)
        page.reload()
        same_question()
        if entry in ('09', '10'):
            assert card(page, n).locator('[data-pv-field]').first.is_disabled()
            assert card(page, n).get_attribute('data-result') == 'correct'
        else:
            assert 'первой проверки' not in submit(page, n, right)
        if entry == '08':
            count = lambda data: data['topics']['practicePaperSheetsTrainer']['perType']['ratio']
            assert count(previous) == count(stored(page))
            assert count(previous)['solvedCount'] == 1
        elif entry == '11':
            assert stored(page)['practiceStovesTrainer'] == previous['practiceStovesTrainer']
            assert 'первой проверки' in submit(page, 5, 68)
        elif entry == '04':
            assert stored(page)['practiceApartmentsTrainer'] == previous['practiceApartmentsTrainer']
    assert not errors, errors
    print(width, entry, 'PASS', flush=True)
    context.close()


if __name__ == '__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        for size in (360, 1366):
            for entry in ['06', '12', '04', '08', '09', '10', '11']:
                run(browser, size, entry)
        browser.close()
