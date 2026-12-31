"""Synthetic lab checks. The direct demo must be isolated from the learner's draft."""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright, expect


def check(browser, url, width, out):
    touch = width < 500
    context = browser.new_context(viewport=dict(width=width, height=900),
                                  has_touch=touch, reduced_motion="reduce")
    page = context.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    get = page.locator

    def shoot(name):
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), name
        assert page.evaluate("""() => [...document.querySelectorAll('svg text')].every(el=>{
           if(!el.getClientRects().length)return true;
           const r=el.getBoundingClientRect(), s=el.ownerSVGElement.getBoundingClientRect();
           return r.left>=s.left-1 && r.top>=s.top-1 && r.right<=s.right+1 && r.bottom<=s.bottom+1
        })"""), (name, width, 'clipped label')
        if out:
            page.screenshot(path=out / f'{name}-{width}.png', full_page=True)

    def hit(sel):
        el = get(sel)
        if touch:
            el.tap()
        else:
            el.focus()
            page.keyboard.press("Enter")

    def answer(value, phrase):
        get('#entry').fill(value)
        get('#entry').press('Enter')
        expect(get('#checked')).to_contain_text(phrase)

    page.goto(url)
    launcher = get('#maxexam-public-assistant .launcher')
    expect(launcher).to_be_visible()
    assert launcher.bounding_box()['y'] < get('main').bounding_box()['y']
    home = get('[data-mathexam-home-link]')
    expect(home).to_have_attribute('href', '/')
    expect(home).to_have_attribute('target', '_self')
    box = home.bounding_box()
    assert box and box['height'] >= 44 and box['y'] >= 0
    assert box['x'] >= 0 and box['x'] + box['width'] <= width
    home.click(trial=True)
    page.mouse.move(0, 0)
    hit('#maxexam-public-assistant .launcher')
    expect(get('#maxexam-public-assistant .panel')).to_be_visible()
    page.keyboard.press('Escape')
    expect(get('#maxexam-public-assistant .panel')).to_be_hidden()
    page.evaluate("document.activeElement.blur()")
    shoot('first')
    for preset, area in enumerate([25, 29, 32]):
        hit(f'[data-preset="{preset}"]')
        hit('[data-guess="0"]')
        hit('#move')
        expect(get('#observe')).to_contain_text(f'= {area} кв.')
        expect(get('#slider')).to_have_value("100")
        if preset == 0:
            shoot('last')
        hit('#play')
        expect(get('#slider')).to_have_value("0")
    get('#slider').focus()
    page.keyboard.press("ArrowRight")
    expect(get('#slider')).to_have_value('1')
    hit('#rewind')
    hit('[data-preset="0"]')
    hit('[data-guess="1"]')
    hit('#move')
    expect(get('#observe')).to_contain_text("подтвердилась")
    hit('#explain')
    expect(get('#drawing')).to_be_hidden()
    hit('[data-reason="0"]')
    expect(get('#explanation')).to_contain_text("ромба")
    hit('[data-reason="1"]')
    shoot('angles')
    hit('#proofNext')
    hit('[data-reason="1"]')
    expect(get('#explanation')).to_contain_text("a = b")
    hit('[data-reason="2"]')
    shoot('proof')
    hit('#proofNext')
    expect(get('#drawing')).to_be_hidden()
    shoot('screen')
    answer('', 'Запиши')
    answer("?", 'число')
    answer("144", 'квадрат длины')
    hit('#hint')
    hit('#more')
    hit('#hint')
    get('#entry').fill("12,0")
    page.reload()
    expect(get('#entry')).to_have_value("12,0")
    answer("12,0", 'Верно')
    expect(get('#record')).to_contain_text('с подсказкой')
    expect(get('#record')).to_contain_text('неверных попыток — 1')
    hit('#newTask')
    shoot('walk')
    answer('14', 'дорожкам')
    answer('10', 'Верно')
    hit('#newTask')
    shoot('ladder')
    answer('15', 'Верно')
    expect(get('#record')).to_contain_text('с первой попытки')
    expect(get('#hint')).to_be_hidden()
    get('#entry').fill('1')
    expect(get('#checked')).to_be_empty()
    answer('15', 'Верно')
    expect(get('#record')).to_contain_text('повтор ответа')
    hit('[data-task="0"]')
    expect(get('#entry')).to_have_value('12,0')
    # Demo mode must neither read a personal attempt nor overwrite it.
    before = page.evaluate("localStorage.getItem('mx-pythagoras-lab-v1')")
    page.goto(url + '?demo=1')
    expect(get('#slider')).to_have_value("0")
    hit('[data-step="2"]')
    expect(get('#entry')).to_have_value('')
    expect(get('#revisit')).to_be_visible()
    answer("12.00000000000000001", 'квадрат')
    answer("12", 'Верно')
    assert page.evaluate("localStorage.getItem('mx-pythagoras-lab-v1')") == before
    page.goto(url)
    expect(get('#entry')).to_have_value("12,0")
    page.add_init_script("""Object.defineProperty(window,'localStorage',{
        get(){throw new DOMException('not allowed','SecurityError')}})""")
    page.reload()
    expect(get('#saved')).to_contain_text('Сохранение отключено')
    hit('#move')
    expect(get('#observe')).to_contain_text('25 кв.')
    assert not errors, errors
    context.close()
    print('PASS', width, 'touch' if touch else 'keyboard')


def motion_and_tabs(browser, url):
    ctx = browser.new_context()
    old = ctx.new_page()
    old.goto(url)
    page = ctx.new_page()
    page.goto(url)
    page.set_default_timeout(5000)
    page.locator('#slider').focus()
    page.keyboard.press('PageUp')
    pos = int(page.locator('#slider').input_value())
    assert 0 < pos < 100
    page.locator('#play').click()
    page.wait_for_function("Number(document.querySelector('#slider').value)>30")
    page.locator('#play').click()
    paused = int(page.locator('#slider').input_value())
    assert 30 <= paused < 100
    page.reload()
    expect(page.locator('#slider')).to_have_value(str(paused))
    page.locator('#play').click()
    expect(page.locator('#slider')).to_have_value('100')
    old.goto('about:blank')
    page.reload()
    expect(page.locator('#slider')).to_have_value('100')
    ctx.close()
    print('PASS motion, pause, resume, inactive tab')


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('--base', default='http://127.0.0.1:8000')
    args.add_argument('--out', type=Path)
    opts = args.parse_args()
    if opts.out:
        opts.out.mkdir(exist_ok=True, parents=True)
    url = opts.base.rstrip('/') + '/trainers/pythagoras-lab.html'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        for w in (320, 360, 768, 1280):
            check(browser, url, w, opts.out)
        motion_and_tabs(browser, url)
        browser.close()
    print("PYTHAGORAS_LAB_PASS")
