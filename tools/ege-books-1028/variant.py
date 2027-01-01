"""Test the book profile trainer, bridge to the book and objective checks on a phone."""
from contextlib import nullcontext
import os
import re

from playwright.sync_api import expect, sync_playwright
from practice import fit, server
from extra_fields import current, solve


def verify(browser, site):
    with browser.new_context(viewport={'width': 360, 'height': 780}, locale='ru-RU',
                             reduced_motion='reduce', service_workers='block') as ctx:
        # Fixed draws for reproducible wording and SVGs.
        ctx.add_init_script('''{
            const line = new URL(location.href).searchParams.get('m');
            Math.random = () => ['7', '16'].includes(line) ? 0.99 : 0.21;
        }''')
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
            task = current(page)
            expect(page.locator('#difficulty')).to_have_value('exam')
            if n == 4:
                before = page.locator('#topic-score').inner_text()
                field.fill('1 / 6')
                submit.click()
                expect(feedback).to_contain_text('десятичную')
                assert page.locator('#topic-score').inner_text() == before
                assert '/' not in task['answer']
                solve(page)
                expect(feedback).to_contain_text('1 из 1')
            if n == 7:
                before = page.locator('#topic-score').inner_text()
                for invalid in ('', ' ', '1/0', '0x0', '−', '1 2'):
                    field.fill(invalid)
                    submit.click()
                    assert page.locator('#topic-score').inner_text() == before
                    expect(feedback).not_to_be_empty()
                solve(page)
                expect(feedback).to_contain_text('1 из 1')
            if n == 11:
                graph = page.locator('#task-visual svg')
                expect(graph).to_be_visible()
                assert graph.locator('circle').count() >= 2
                assert graph.locator('text').count() >= 4
                expect(graph).to_have_attribute('aria-label', re.compile('.{10,}'))
            if n in (12, 15):
                assert '− -' not in page.locator('#task-text').inner_text()
            if n == 15:
                assert task['fields'][0]['kind'] == 'interval'
                assert 'границ' in page.locator('#theory').text_content().lower()
            if n == 16:
                assert len(task['fields']) == 2 and 'model' in task['solution']
            if n == 19:
                expect(page.locator('#topic-group')).to_contain_text('до 4 б.')
                assert sum(f['kind']=='witness' for f in task['fields']) == 2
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
