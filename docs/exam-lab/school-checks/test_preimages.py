"""Check point counts independently on the two half-lines and try live controls offline."""
import os
import shutil
import sys
from math import sqrt
from pathlib import Path

from playwright.sync_api import sync_playwright


def roots(a, center=0, b=4, c=3, allowed=lambda x: True):
    result = set()
    for sign in (-1, 1):
        # x = center + y, sign fixes the sign of y in y² − b|y| + c = a.
        discriminant = b*b - 4*(c-a)
        if discriminant >= 0:
            for branch in (-1, 1):
                y = (b*sign + branch*sqrt(discriminant)) / 2
                if sign*y >= 0 and allowed(y+center):
                    result.add(y+center)
    return result


for a in [k/8 for k in range(-24,81)]:
    first = len(roots(a))
    assert first == (0 if a < -1 else 2 if a == -1 else 4 if a < 3 else 3 if a == 3 else 2)
    assert (len(roots(a,1,allowed=lambda x:x!=-2)) == 3) == (a in (0,3))
    assert (len(roots(a,b=6,c=8,allowed=lambda x:-4<x<=5)) == 3) == (0<=a<=3)
assert roots(0,b=6,c=8,allowed=lambda x:-4<x<=5) == {-2,2,4}
assert roots(3,b=6,c=8,allowed=lambda x:-4<x<=5) == {-1,1,5}


def test(page, url, use_help):
    page.goto(url)
    assert page.locator('#demo').is_visible()
    page.locator('#demo button[type=submit]').click()
    assert 'все пять' in page.locator('#demo .feedback').inner_text()
    for i, count in enumerate([0,2,4,3,2], 1):
        page.locator(f'#n{i}').fill(str(count))
    page.locator('#n5').press('Enter')
    assert 'верен' in page.locator('#demo .feedback').inner_text()
    slider = page.locator('#level')
    slider.focus()
    slider.press('Home')
    assert 'нет' in page.locator('#points').inner_text()
    for _ in range(10):
        slider.press('ArrowRight')
    assert page.locator('#marks circle').count()==3
    page.locator('[data-page=guided]').press('Enter')
    page.locator('#levels').fill('3;0')
    page.locator('#levels').press('Enter')
    assert 'первой' in page.locator('#guided .status').inner_text()
    page.locator('[data-page=transfer]').press('Enter')
    page.locator('#transfer button[type=submit]').click()
    assert 'ещё не проверен' in page.locator('#transfer .status').inner_text()
    if use_help:
        page.locator('#transfer summary').first.press('Enter')
        page.locator('#transfer summary').first.press('Enter')
        assert 'открыта помощь' in page.locator('#transfer .status').inner_text()
    page.locator('#firstMove').fill('Рассмотрю обе стороны от нуля.')
    for field, value in [('low','0'),('high','3')]:
        page.locator('#'+field).fill(value)
    page.locator('#includeLow').select_option('yes')
    page.locator('#includeHigh').select_option('no' if use_help else 'yes')
    submit = page.locator('#transfer button[type=submit]')
    submit.press('Enter')
    if use_help:
        assert 'границ' in page.locator('#transfer .feedback').inner_text()
        page.locator('#includeHigh').select_option('yes')
        submit.press('Enter')
    status = page.locator('#transfer .status').inner_text()
    assert ('после помощи' if use_help else 'первой попытки') in status
    page.locator('#transfer summary').last.press('Enter')
    assert page.locator('#transfer .status').inner_text()==status
    page.locator('[data-page=demo]').click()
    page.locator('[data-page=transfer]').click()
    assert page.locator('#firstMove').input_value().startswith('Рассмотрю')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


if __name__ == '__main__':
    url=Path(sys.argv[1]).resolve().as_uri()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN') or shutil.which('chromium'),args=['--no-sandbox'])
        for width in (320,390,1280):
            for assisted in (False,True):
                page=browser.new_page(viewport={'width':width,'height':820},offline=True)
                errors=[]
                page.on('pageerror',lambda error: errors.append(str(error)))
                test(page,url,assisted)
                assert not errors,errors
                page.close()
        browser.close()
    print('315 interval and count checks, both endpoint sets, six offline Chromium journeys passed.')
