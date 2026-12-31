"""Offline Chromium regression. Optional CHROMIUM=/path/to/chromium."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
URL = 'https://mathexam.test/books/oge-practice/?edition=75&t='
KEYS = '02 04 05 06 09 59 60 64 71 d01 d02 d03'.split()
# Each entry gives the expected answer, then representative mistakes.
WORK = {
    'd03': [
        [(2,), ('MON', 'KOL', 'LOM', 'KON'), (0,), (1,)],
        [('AC', 'AB', 'AD', 'BD'), (0,), (1,), ('ACD', 'CAD', 'ADC')],
    ],
    'd01': [
        [('25', '7', '24'), (1,), (2,), ('7', '9', '16', '25'), ('24', '576', '18', '7')],
        [(0,), ('10', '20', '12'), ('6', '12', '8', '4'), ('8', '64', '4', '10'), ('80', '160', '10', '40')],
    ]
}


def inspect(scene):
    assert scene.is_visible()
    assert scene.get_attribute('aria-label')
    assert scene.evaluate("""svg=>{
      const area=svg.getBoundingClientRect();
      const boxes=[...svg.querySelectorAll('text')].map(t=>t.getBoundingClientRect());
      return !/NaN|undefined|Infinity/.test(svg.outerHTML)
        && document.documentElement.scrollWidth<=innerWidth
        && boxes.every((r,i)=>r.left>=area.left-1 && r.top>=area.top-1
          && r.right<=area.right+1 && r.bottom<=area.bottom+1 &&
          boxes.slice(i+1).every(s=>s.left>=r.right-1 || s.right<=r.left+1 ||
            s.top>=r.bottom-1 || s.bottom<=r.top+1))
        && [...svg.querySelectorAll('path[data-right-angle]')].every(p=>{
          const len=p.getTotalLength(), a=p.getPointAtLength(0),
            b=p.getPointAtLength(len/2), c=p.getPointAtLength(len);
          return p.getAttribute('fill')==='none' && len>=15 &&
            Math.abs((a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y))<0.03;
        });
    }"""), scene.evaluate("e=>e.outerHTML")


def warmups(p):
    for key in KEYS:
        p.goto(URL + key)
        items = p.eval_on_selector('#bank', "(el,k)=>JSON.parse(el.textContent).find(c=>c.key===k).problems", key)
        assert len(items) == 3
        for j, item in enumerate(items):
            scene = p.locator('#drawing .ob-figure')
            inspect(scene)
            if key in ('04', '06', '09', '60', '64', 'd01'):
                assert scene.locator('path[data-right-angle]').count()
            p.fill('#answer', item['wrong'])
            p.press('#answer', 'Enter')
            assert p.locator('#tip').inner_text(), (key, j)
            inspect(scene)
            p.fill('#answer', item['answer'])
            p.press('#answer', 'Enter')
            assert p.locator('#form').is_hidden(), (key, j)
            if j < 2:
                p.click('#next')
    p.goto(URL + '16')
    assert p.locator('#bookMini').is_hidden()
    assert not p.locator('#drawing .ob-figure').count()


def workshop(p, key, guided):
    p.goto(URL + key)
    panel = p.locator('#bookMini')
    panel.locator('.ob-toggle').click()
    for r, steps in enumerate(WORK[key]):
        for i, (answer, *wrong) in enumerate(steps):
            assert f'Шаг {i+1} из {len(steps)}' in panel.locator('.ob-meta').inner_text()
            inspect(panel.locator('svg'))
            options = panel.locator('.ob-options button')
            field = panel.locator('input')
            if guided:
                if isinstance(answer, int):
                    for j in range(options.count()):
                        if j != answer:
                            options.nth(j).click()
                            assert panel.locator('.ob-cue').inner_text()
                else:
                    for bad in ['', *wrong]:
                        field.fill(bad)
                        field.press('Enter')
                        assert panel.locator('.ob-cue').inner_text()
                panel.get_by_text('Подсказка к шагу', exact=True).click()
                assert panel.locator('.ob-cue').inner_text()
            if isinstance(answer, int):
                options.nth(answer).click()
            elif key == 'd03' and guided:
                for letter in answer[::-1]:
                    panel.locator('.ob-keys').get_by_text(letter, exact=True).click()
                panel.locator('button[type=submit]').click()
            else:
                field.fill(answer if key == 'd03' else answer+',0')
                field.press('Enter')
            assert panel.locator('.ob-good').is_visible(), (key, i, answer)
            inspect(panel.locator('svg'))
            if i == 1:
                p.reload()
                assert panel.locator('.ob-good').is_visible()
            panel.locator('button.primary').click()
        assert panel.locator('li').count() == len(steps)
        assert ('с помощью' if guided else 'с первой попытки') in panel.locator('.ob-panel .ob-status').inner_text()
        if not r:
            panel.locator('button.primary').click()
    panel.get_by_text('Повторить оба задания', exact=True).click()
    panel.get_by_text('Подсказка к шагу', exact=True).click()
    panel.get_by_text('Разобрать этот шаг', exact=True).click()
    assert panel.locator('.ob-good').is_visible()
    assert '0 из 3' in p.locator('#overall').inner_text()


def probes(p):
    for key in KEYS + ['55']:
        p.goto(URL + key + '&school=check')
        cards = p.evaluate('k=>window.ogeBookMastery[k]', key)
        for i, card in enumerate(cards):
            scene = p.locator('#school .ob-figure')
            if key == '55' and i == 1:
                assert not scene.count()
            else:
                inspect(scene)
            p.fill('#check-input', card[4])
            p.press('#check-input', 'Enter')
            assert p.locator('#school .msg').inner_text().strip()
            p.fill('#check-input', card[1])
            p.press('#check-input', 'Enter')
            if not i:
                p.locator('#school').get_by_text('Вторая задача →', exact=True).click()
    p.goto(URL + '04&school=start')
    for i, answer in enumerate(['48', '7', '300', '8', '103']):
        if i in (0, 4):
            inspect(p.locator('#school .ob-figure'))
        p.fill('#check-input', answer)
        p.press('#check-input', 'Enter')


def run():
    html = (ROOT/'books/oge-practice/index.html').read_text(encoding='utf8')
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for w in (360, 1280):
            page = browser.new_page(viewport={'width': w, 'height': 800})
            page.set_default_timeout(3500)
            page.on('pageerror', lambda err: errors.append(str(err)))
            page.route('**/*', lambda r: r.fulfill(status=200, content_type='text/html', body=html)
                       if r.request.url.startswith(URL) else r.abort())
            if w == 360:
                warmups(page)
                probes(page)
                page.evaluate('localStorage.clear()')
            for key in WORK:
                workshop(page, key, w == 360)
            page.close()
        browser.close()
    assert not errors, errors
    print('OK: 36 + 27 diagrams, 4 workshops × 2 viewports, hints, mistakes, reloads, scores.')


if __name__ == '__main__':
    run()
