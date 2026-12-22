"""Run with Python, Playwright and Chromium after starting python -m http.server 8317 from the repository root."""
import os
from playwright.sync_api import sync_playwright
import shutil

solutions = [[2],[-1],[1],[.5,0],[-.5,1],[.25,-2],[-.25,-1],
             [.125,0],[-.125,0],[.25,-2],[-.25,2],[.125,1,-1],
             [-.125,-1,1],[.125,-1,0],[2],[-3],[2,0],[-2,1]]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(reduced_motion='reduce',viewport={'width':360,'height':780})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(os.getenv('GAME_URL','http://127.0.0.1:8317/games/functions/'))
    page.set_default_timeout(2500)
    for i, solution in enumerate(solutions):
        assert f'Миссия {i+1} /' in page.text_content('#chapter')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        inputs = page.locator('input[type=number]')
        if i == 16:
            inputs.nth(1).fill('2')
        page.click('#launch')
        page.wait_for_selector('#launch:enabled')
        assert 'Посадка' not in page.inner_text('#msg')
        page.click('#hint')
        print(i+1, page.inner_text('#msg'))
        assert 'Точка' in page.inner_text('#msg')
        for j, value in enumerate(solution):
            inputs.nth(j).fill(str(value))
        page.click('#launch')
        page.wait_for_selector('#launch:enabled')
        assert '★★★' in page.inner_text('#msg'), page.inner_text('#msg')
        page.click('#launch')
    page.click('#closeBtn')
    page.reload()
    assert '54 / 54' in page.inner_text('#score')
    assert '18 /' in page.text_content('#chapter')
    page.click('#mapBtn')
    page.locator('#levels button').first.click()
    page.locator('input[type=range]').press('ArrowRight')
    assert page.input_value('input[type=number]') == '1'
    assert not errors, errors
    print('SPACE_PASS')
