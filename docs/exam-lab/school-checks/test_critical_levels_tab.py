import json
"""Exercise the real lesson and its offline copy using separate synthetic student tabs."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import os
import sys
from playwright.sync_api import sync_playwright

KEY = 'mathexam.profile18.critical-levels.tab.v1'
ROUTE = 'docs/exam-lab/profile18-critical-levels.html'
COUNTS = [0, 2, 4, 3, 4, 3, 2]
PROOF = 'При a = 5 запрещена точка 2, а точка −2 остаётся.'


def exercise(context, url):
    page = context.new_page()
    page.goto(url)
    page.locator('#nav button').nth(1).click()
    page.locator('#levels').fill('0;9')
    page.locator('#checkLevels').click()
    page.locator('#levels').fill('0;5;9')
    page.reload()
    assert 'новое ограничение' in page.locator('#name').inner_text()
    assert page.locator('#levels').input_value() == '0;5;9'
    assert not page.locator('#levels').is_disabled()
    page.locator('#checkLevels').click()
    for i, n in enumerate(COUNTS):
        page.locator(f'#r{i}').fill(str(n))
    page.locator('#checkCounts').click()
    page.locator('#proof').fill(PROOF)
    page.locator('#solutionBtn').click()
    page.locator('#rootOffer').click()
    page.locator('[data-point=hole]').click()
    page.locator('#transferLevel').fill('1')
    page.locator('#transferMirror').fill('5')
    page.locator('#checkTransfer').click()
    page.locator('#transferLevel').fill('7')
    page.reload()
    assert page.locator('#proof').input_value() == PROOF
    assert page.locator('#levels').is_disabled()
    assert page.locator('#r3').is_disabled()
    assert page.locator('#solution').is_visible()
    assert page.locator('#rootOffer').get_attribute('aria-expanded') == 'true'
    assert page.locator('#forbiddenPoint').get_attribute('fill') == 'white'
    assert page.locator('#transferLevel').input_value() == '7'
    assert page.locator('#transferMirror').input_value() == '5'
    assert not page.locator('#checkTransfer').is_disabled()
    page.locator('#checkTransfer').click()
    assert 'после исправления' in page.locator('#transferMessage').inner_text()
    status = page.locator('#progress').inner_text()
    assert 'исправлено после обратной связи, без запроса подсказки' in status
    assert 'эталон открыт' in status and 'подсказок/разборов: 2' in status
    page.locator('#nav button').nth(2).click()
    page.locator('#levels').fill('0;4')
    page.goto('about:blank')
    page.go_back()
    assert page.locator('#levels').input_value() == '0;4'
    page.locator('#nav button').nth(1).click()
    assert page.locator('#checkTransfer').is_disabled()
    assert page.locator('#transferMirror').input_value() == '5'
    assert page.locator('#proof').input_value() == PROOF
    # A separately opened tab has its own record. No proof is put in localStorage.
    fresh = context.new_page()
    fresh.goto(url)
    assert 'Учимся искать' in fresh.locator('#name').inner_text()
    assert not fresh.locator('#levels').input_value()
    assert page.evaluate('localStorage.length') == 0
    fresh.close()
    page.locator('summary').filter(has_text='Новая работа').click()
    page.once('dialog', lambda dialog: dialog.dismiss())
    page.locator('#resetDraft').click()
    assert page.locator('#proof').input_value() == PROOF
    page.once('dialog', lambda dialog: dialog.accept())
    with page.expect_navigation():
        page.locator('#resetDraft').click()
    assert 'Учимся искать' in page.locator('#name').inner_text()
    assert not page.locator('#levels').input_value()
    page.close()


def check_snapshot_order(browser, url, key, preimages):
    """A stale, nonempty primary must not undo a later proof or a confirmed reset."""
    field = '#firstMove' if preimages else '#levels'
    first = 'Сначала сравню ветви.' if preimages else '0;4'
    edited = 'Сопоставлю обе границы.' if preimages else '0;4;9'
    context = browser.new_context(offline=True)
    page = context.new_page()
    page.goto(url)
    page.evaluate("history.replaceState({otherLesson:17}, '')")
    if preimages:
        page.locator('[data-page=transfer]').click()
    page.locator(field).fill(first)
    old = page.evaluate('key=>sessionStorage.getItem(key)', key)
    assert old
    page.locator(field).fill(edited)
    page.add_init_script('sessionStorage.setItem(' + json.dumps(key) + ',' + json.dumps(old) + ')')
    page.reload()
    assert page.locator(field).input_value() == edited
    if preimages:
        page.locator('#newLesson summary').click()
        page.locator('#resetLesson').click()
        page.reload()
        assert page.locator('#demo').is_visible()
    else:
        page.locator('summary').filter(has_text='Новая работа').click()
        page.once('dialog', lambda dialog: dialog.dismiss())
        page.locator('#resetDraft').click()
        assert page.locator(field).input_value() == edited
        page.once('dialog', lambda dialog: dialog.accept())
        with page.expect_navigation():
            page.locator('#resetDraft').click()
    assert page.locator(field).input_value() == ''
    assert page.evaluate('history.state.otherLesson') == 17
    assert edited not in str(page.evaluate('history.state'))
    # An older first-party snapshot has no revision field.
    legacy = json.loads(old)
    legacy.pop('revision', None)
    context.close()
    context = browser.new_context(offline=True)
    page = context.new_page()
    page.add_init_script('sessionStorage.setItem(' + json.dumps(key) + ',' + json.dumps(json.dumps(legacy)) + ')')
    page.goto(url)
    assert page.locator(field).input_value() == first
    page.locator(field).fill(edited)
    page.evaluate('sessionStorage.clear()')
    page.reload()
    assert page.locator(field).input_value() == ''
    assert edited not in str(page.evaluate('history.state'))
    context.close()


def run(page_file):
    root = page_file.parents[2]
    with ZipFile(root / 'downloads/exam-lab/MathExam_School_Labs.zip') as archive:
        standalone = archive.read(ROUTE)
        preimages = archive.read('docs/exam-lab/profile18-preimages.html')
    source = page_file.read_bytes()
    # The ZIP builder rewrites links for files on disk. It must preserve the entire lesson script.
    assert standalone.split(b'<script>')[-1] == source.split(b'<script>')[-1]
    with TemporaryDirectory() as temp, sync_playwright() as driver:
        archived = Path(temp) / 'parameter.html'
        archived.write_bytes(standalone)
        browser = driver.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'), args=['--no-sandbox'])
        for width, url in [(320, 'https://lesson.test/' + ROUTE), (1280, archived.as_uri())]:
            context = browser.new_context(viewport={'width':width, 'height':850}, offline=url.startswith('file:'))
            if url.startswith('https:'):
                context.route(url, lambda route: route.fulfill(content_type='text/html; charset=utf-8', body=source))
            if url.startswith('file:'):
                # Simulate Chromium assigning the reloaded file an empty session store.
                context.add_init_script(f"sessionStorage.removeItem('{KEY}')")
            exercise(context, url)
            context.close()
        # Malformed state or blocked browser storage must not prevent solving the task.
        url = 'https://lesson.test/' + ROUTE
        for init in [f"sessionStorage.setItem('{KEY}', '{{')",
                     f"sessionStorage.setItem('{KEY}', JSON.stringify({{version:1, idx:6,rows:[{{countOK:true}}]}}))",
                     "Object.defineProperty(window, 'sessionStorage', {get(){throw new Error('blocked')}})"]:
            context = browser.new_context()
            context.route(url, lambda route: route.fulfill(content_type='text/html; charset=utf-8', body=source))
            context.add_init_script(init)
            page = context.new_page()
            page.goto(url)
            page.locator('#levels').fill('0;4')
            page.locator('#checkLevels').click()
            assert page.locator('#r0').is_visible()
            context.close()
        preimage_path = Path(temp) / 'preimages.html'
        preimage_path.write_bytes(preimages)
        check_snapshot_order(browser, archived.as_uri(), KEY, False)
        check_snapshot_order(browser, preimage_path.as_uri(), 'mathexam.profile18.preimages.session.v1', True)
        browser.close()
    print('Critical levels: live markup and offline ZIP, reload, back, other tab, reset, format and unavailable storage passed.')


if __name__ == '__main__':
    run(Path(sys.argv[1]).resolve())
