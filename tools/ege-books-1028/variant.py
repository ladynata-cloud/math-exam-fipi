"""Test the book profile trainer, bridge to the book and objective checks on a phone."""
from contextlib import nullcontext
import os
import re
from extra_helpers import answer

from playwright.sync_api import expect, sync_playwright
from practice import fit, server


def verify(browser, site):
    with browser.new_context(viewport={'width': 360, 'height': 780}, locale='ru-RU',
                             reduced_motion='reduce', service_workers='block') as ctx:
        ctx.add_init_script('Math.random = () => 0')
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(site + '/') else r.abort())
        page = ctx.new_page()
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        for n in range(1, 20):
            page.goto(f'{site}/books/ege/profile-extra.html?m={n}#task-text')
            expect(page.locator('#topic-group')).to_contain_text(f'№{n}')
            expect(page.locator('#task-text')).not_to_be_empty()
            start = page.locator('#chapter-check')
            expect(start).to_have_attribute('href', f'/books/ege/profile.html#try{n}')
            expect(page.locator('#chapter-back')).to_have_attribute('href', f'/books/ege/profile.html#n{n}')
            fit(page)
            field = page.locator('#short-answer')
            feedback = page.locator('#feedback')
            submit = page.locator('#check-short')
            expect(page.locator('#difficulty')).to_be_visible()
            expect(page.locator('#difficulty')).to_have_value('exam')
            if n in (4, 7):
                for invalid in ('', ' ', '1/0', '0x0', '−', '1 2', '1 / 6'):
                    field.fill(invalid)
                    submit.click()
                    expect(feedback).to_contain_text('Попытка не потрачена')
                    if '/' in invalid:
                        expect(feedback).to_contain_text('десятичную')
                assert page.evaluate('n=>ProfileStore.get(n).attempts',n) == 0
                answer(page,n)
                expect(feedback).to_contain_text('Верно.')
                expect(feedback).to_contain_text('В зачёт 1 из 1')
            if n == 11:
                graph = page.locator('#task-visual svg')
                expect(graph.locator('circle')).to_have_count(2)
                expect(graph).to_have_attribute('aria-label', re.compile('Точки'))
                answer(page,n)
                expect(feedback).to_contain_text('Верно.')
            if n in (12, 15):
                assert '− -' not in page.locator('#task-text').inner_text()
            if n == 15:
                expect(page.locator('#answer-set')).to_be_visible()
                expect(feedback).not_to_contain_text('логарифм')
            if n == 16:
                expect(page.locator('#task-text')).to_contain_text('тремя равными')
            if n == 19:
                expect(page.locator('#checks label')).to_have_count(6)
                expect(page.locator('[data-grade]')).to_have_count(0)
            if n in (6, 7, 13, 15, 16, 18, 19):
                if n >= 13:
                    page.locator('#written-solution').fill('Моя проба')
                with ctx.expect_page() as other:
                    start.click()
                episode = other.value
                expect(episode.locator('#work .kicker')).to_contain_text(f'№{n} ·')
                expect(episode.locator('#work-value')).to_be_visible()
                episode.close()
                if n >= 13:
                    expect(page.locator('#written-solution')).to_have_value('Моя проба')
            assert not errors, errors
        print('19 lines, 7 book links, 360 px, drafts, №4, №7, №11, №12, №15 OK')


if __name__ == '__main__':
    live = os.environ.get('EGE_BOOK_LIVE') == '1'
    target = nullcontext('https://mathexam.space') if live else server()
    with target as site, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        try:
            verify(browser, site)
        finally:
            browser.close()
