"""Local-only Playwright reproduction for simultaneous №14 drafts from all three modes."""
import os
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright
from extra_fields import solve


def check(page):
    get = page.locator
    write = get('#written-solution')
    buttons = get('#draft-list button')
    score = get('#topic-score')
    task = get('#task-text')
    expect(get('#jump')).to_have_value('14')
    first = task.inner_html()
    write.fill('Запись А')
    get('#hint').click()
    get('[data-mode="variant"]').click()
    for _ in range(13):
        solve(page)
        get('#next').click()
    expect(get('#jump')).to_have_value('14')
    second = task.inner_html()
    write.fill('Запись Б')
    get('#show-model').click()

    get('[data-mode="topic"]').click()
    assert task.inner_html() == first
    expect(write).to_have_value('Запись А')
    expect(buttons).to_have_count(1)
    buttons.filter(has_text='Запись Б').click()
    expect(write).to_have_value('Запись Б')
    expect(get('#model')).to_be_visible()
    assert task.inner_html() == second

    # Draw №14 from the unmastered topics.
    page.evaluate('Math.random=()=>13.5/19')
    get('[data-mode="mix"]').click()
    expect(get('#jump')).to_have_value('14')
    third = task.inner_html()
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
    expect(get('#model')).to_be_visible()
    solve(page)
    expect(score).to_have_text('Попыток 1 · баллов за самостоятельные решения 0')
    buttons.filter(has_text='Запись А').click()
    expect(write).to_have_value('Запись А')
    expect(buttons).to_have_count(1)
    get('#show-model').click()
    solve(page)
    expect(score).to_have_text('Попыток 2 · баллов за самостоятельные решения 0')
    buttons.filter(has_text='Запись В после правки').click()
    expect(write).to_have_value('Запись В после правки')
    expect(buttons).to_have_count(0)
    solve(page)
    expect(score).to_have_text('Попыток 3 · баллов за самостоятельные решения 3')
    get('[data-mode="topic"]').click()
    expect(write).to_have_value('')
    expect(get('#draft-picker')).to_be_hidden()
    expect(score).to_have_text('Попыток 3 · баллов за самостоятельные решения 3')


if __name__ == '__main__':
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / 'books/ege/profile-extra.html'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        for width, blocked in [(1280, False), (360, True)]:
            with browser.new_context(offline=True, service_workers='block', viewport={'width': width, 'height': 780}) as ctx:
                if blocked:
                    ctx.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw Error('blocked')}})")
                errors = []
                page = ctx.new_page()
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.set_default_timeout(5000)
                # Exercise the exact files offline even if Chromium disallows file URLs.
                local='https://mathexam.test'
                root=path.resolve(strict=True).parents[2]
                assets={'/books/ege/profile-extra.html':path}
                for source in ['books/ege/profile-extra.js','ege-profil/exam-map.js',
                               'ege-profil/exam/profile-bank.js','ege-profil/shared/math-parser.js',
                               'ege-profil/shared/profile-store.js']:
                    assets['/'+source]=root/source
                def load(route):
                    url=route.request.url.split('?')[0]
                    file=assets.get(url.removeprefix(local))
                    if file and url.startswith(local+'/'):
                        route.fulfill(path=file)
                    else:
                        route.abort()
                page.route('**/*',load)
                page.goto(local+'/books/ege/profile-extra.html?m=14')
                check(page)
                assert not errors, errors
        browser.close()
    print('Three №14 drafts, retained help and comparison, one grade per draft OK')
