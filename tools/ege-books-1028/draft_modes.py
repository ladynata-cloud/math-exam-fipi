"""Local-only Playwright reproduction for simultaneous №14 drafts from all three modes."""
import os
from extra_helpers import answer
from pathlib import Path
import sys
from contextlib import nullcontext
from practice import server

from playwright.sync_api import expect, sync_playwright


def check(page):
    get = page.locator
    write = get('#written-solution')
    buttons = get('#draft-list button')
    score = get('#topic-score')
    task = get('#task-text')
    expect(get('#jump')).to_have_value('14')
    first = task.inner_html()
    expect(task).to_have_attribute('data-seed', '0')
    write.fill('Запись А')
    get('#hint').click()
    get('[data-mode="variant"]').click()
    for n in range(1,13):
        answer(page,n)
        get('#next').click()
    get('#show-model').click()
    get('#next').click()
    expect(get('#jump')).to_have_value('14')
    second = task.inner_html()
    # Even before submission, the hint in A disqualifies its condition in the full variant.
    expect(task).to_have_attribute('data-seed', '1')
    assert second != first
    write.fill('Запись Б')
    get('#answer-model').fill('13/18')
    get('[data-mode="topic"]').click()
    assert task.inner_html() == first
    expect(write).to_have_value('Запись А')
    expect(buttons).to_have_count(1)
    buttons.filter(has_text='Запись Б').click()
    expect(write).to_have_value('Запись Б')
    expect(get('#answer-model')).to_have_value('13/18')
    assert task.inner_html() == second

    # Select №14 in the mix, then resume the standard deterministic sequence.
    page.evaluate("() => { Math.random = () => { Math.random = () => 0; return 13.5/19; }; }")
    get('[data-mode="mix"]').click()
    expect(get('#jump')).to_have_value('14')
    third = task.inner_html()
    expect(task).to_have_attribute('data-seed', '3')
    assert third not in (first, second)
    write.fill('Запись В')
    get('[data-mode="topic"]').click()
    expect(write).to_have_value('Запись А')
    expect(buttons).to_have_count(2)
    buttons.filter(has_text='Запись В').click()
    expect(write).to_have_value('Запись В')
    assert task.inner_html() == third
    write.fill('Запись В после правки')
    buttons.filter(has_text='Запись Б').click()
    expect(write).to_have_value('Запись Б')
    answer(page,14)
    expect(write).to_be_disabled()
    expect(score).to_have_text('Попыток 1 · баллов за самостоятельные решения 3')
    buttons.filter(has_text='Запись А').click()
    expect(write).to_have_value('Запись А')
    expect(buttons).to_have_count(1)
    answer(page,14)
    expect(score).to_have_text('Попыток 2 · баллов за самостоятельные решения 3')
    buttons.filter(has_text='Запись В после правки').click()
    expect(write).to_have_value('Запись В после правки')
    expect(buttons).to_have_count(0)
    answer(page,14,3)
    expect(score).to_have_text('Попыток 3 · баллов за самостоятельные решения 6')
    get('[data-mode="topic"]').click()
    expect(write).to_have_value('')
    expect(get('#draft-picker')).to_be_hidden()
    expect(score).to_have_text('Попыток 3 · баллов за самостоятельные решения 6')


if __name__ == '__main__':
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / 'books/ege/profile-extra.html'
    # Managed Chromium can disable file:// entirely. Allow loopback-only testing there.
    local_http = os.environ.get('EGE_LOOPBACK') == '1'
    with (server() if local_http else nullcontext()) as site, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        for width, blocked in [(1280, False), (360, True)]:
            with browser.new_context(offline=not local_http, service_workers='block', viewport={'width': width, 'height': 780}) as ctx:
                if local_http:
                    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(site+'/') else r.abort())
                if blocked:
                    ctx.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw Error('blocked')}})")
                errors = []
                page = ctx.new_page()
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.set_default_timeout(5000)
                page.add_init_script('Math.random = () => 0')
                page.goto((site+'/books/ege/profile-extra.html' if local_http else path.resolve(strict=True).as_uri()) + '?m=14')
                check(page)
                assert not errors, errors
        browser.close()
    print('Three №14 drafts, retained help and comparison, one grade per draft OK')
