"""Run the public widget flows in Chromium, with all traffic confined to the checkout."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from math import atan2, degrees, hypot
import os
from pathlib import Path
import shutil
import threading
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

@contextmanager
def site():
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=ROOT))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield 'http://127.0.0.1:' + str(server.server_port)
    finally:
        server.shutdown()
        server.server_close()
        thread.join()

def submit(page):
    page.get_by_role('button', name='Проверить', exact=True).last.click()

def fill(page, label, value):
    page.get_by_label(label, exact=True).fill(str(value))

def active_step(page, label):
    page.get_by_role('button', name=label, exact=True).click()

def exercise(page, base, kind, variant):
    b = variant == 'b'
    page.goto(f'{base}/widgets/play.html?kind={kind}&variant={variant}')
    expect(page.locator('h1')).to_be_visible()
    discussion = page.get_by_text('Обсудить ещё один вопрос', exact=True)
    expect(discussion).to_have_count(0)
    if kind == 'formula':
        area = page.locator('.step').first
        for n in range(1, 5):
            area.get_by_role('button', name=str(n), exact=True).click()
            assert area.locator('line').count() == 3*n+1
        fill(page, 'Множитель при n', 4)
        fill(page, 'Сколько прибавить', 0)
        submit(page)
        expect(page.get_by_role('status').last).to_contain_text('даёт 8')
        page.get_by_text('Нужна подсказка?', exact=True).click()
        expect(page.locator('#factor')).to_have_value('4')
        fill(page, 'Множитель при n', 3)
        fill(page, 'Сколько прибавить', 1)
        submit(page)
        active_step(page, 'Попробовать с треугольниками')
        for n in range(1, 5):
            area = page.locator('.step').last
            area.get_by_role('button', name=str(n), exact=True).click()
            assert area.locator('line').count() == 2*n+1
        fill(page, 'Число треугольников', 9 if b else 7)
        page.get_by_label('Число треугольников').press('Enter')
    elif kind == 'price':
        active_step(page, '1200 ₽' if b else '1000 ₽')
        expect(page.get_by_role('status')).to_contain_text('до скидки')
        active_step(page, '900 ₽' if b else '800 ₽')
        active_step(page, 'Рассчитать цену')
        fill(page, 'Новая цена в рублях', 225 if b else 160)
        submit(page)
        expect(page.get_by_role('status').last).to_contain_text('только прибавка')
        # Replacing a prior answer, including by paste, must retain every new digit.
        fill(page, 'Новая цена в рублях', '0009607')
        expect(page.locator('#price-total')).to_have_value('0009607')
        submit(page)
        expect(page.get_by_role('button', name='Решить новый пример')).to_have_count(0)
        fill(page, 'Новая цена в рублях', 1125 if b else 960)
        submit(page)
        active_step(page, 'Решить новый пример')
        fill(page, 'Цена после двух скидок в рублях', 330 if b else 520)
        submit(page)
        expect(page.get_by_role('status').last).to_contain_text('сложили проценты')
        fill(page, 'Цена после двух скидок в рублях', 360 if b else 540)
        submit(page)
    else:
        def pair(x, y):
            step = page.locator('.step').last
            step.get_by_label('Первое число').fill(str(x))
            step.get_by_label('Второе число').fill(str(y))
            submit(page)
        pair(2, 1)
        expect(page.get_by_role('status').last).to_contain_text('нечётными')
        pair(1, 5 if b else 3)
        expect(page.get_by_role('status').last).to_contain_text('нацело')
        pair(1, 1)
        active_step(page, 'Проверить другое утверждение')
        pair(2, 2)
    result = 'Получилось после исправления' if kind == 'price' else 'Новый пример решён с первой попытки'
    expect(page.get_by_role('heading', name=result)).to_be_visible()
    oral_answers = {
        'formula': ('17 спичек.', '31 спичка.'),
        'price': ('На 25%.', '50 ₽.'),
        'counter': ('Подходит 5.', 'Например, 1 и 5.')
    }
    solution = page.get_by_text('Сверить объяснение', exact=True)
    answer = page.get_by_text(oral_answers[kind][int(b)], exact=False)
    expect(solution).to_be_hidden()
    discussion.press('Enter')
    expect(solution).to_be_visible()
    expect(answer).to_be_hidden()
    solution.press('Enter')
    expect(answer).to_be_visible()
    assert page.get_by_role('link', name='Другой набор задач').get_attribute('href').endswith('variant=' + ('a' if b else 'b'))
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert page.evaluate('localStorage.length + sessionStorage.length') == 0

def builder(page, base):
    page.goto(base+'/widgets/builder.html')
    form = page.locator('#settings')
    form.locator('summary').click()
    form.locator('#kind').select_option('price')
    form.locator('#variant').select_option('b')
    form.locator('#theme').select_option('plum')
    form.locator('#title').fill('Чек <без разметки> & пример')
    form.locator('#align').select_option('center')
    form.locator('#width').select_option('narrow')
    form.locator('#position').select_option('before')
    form.locator('#anchor').fill('sample')
    form.locator('#days').select_option('weekend')
    form.locator('#path').fill('/host')
    active_step(page, 'Применить настройки')
    assert not page.locator('#preview iframe').count()
    page.locator('#preview summary').click()
    expect(page.frame_locator('#preview iframe').locator('h1')).to_have_text('Найдите ошибку в чеке')
    assert page.frame_locator('#preview iframe').locator('body').get_attribute('data-theme') == 'plum'
    assert page.locator('#preview .sample').evaluate("e => !!e.previousElementSibling?.hasAttribute('data-mx-study')")
    code = page.locator('#snippet').input_value()
    # Replay the exact export as it would appear on another MathExam page.
    html = '<!doctype html><meta charset=utf-8><p id="sample">Урок</p>'+code
    page.route('**/host*', lambda route: route.fulfill(content_type='text/html', body=html))
    page.clock.install(time='2030-01-05T12:00:00Z')  # 2030-01-05, Saturday noon UTC
    page.goto(base+'/host')
    expect(page.locator('summary')).to_have_text('Чек <без разметки> & пример')
    assert page.locator('summary *').count() == 0
    assert page.locator('#sample').evaluate("e=>!!e.previousElementSibling?.hasAttribute('data-mx-study')")
    page.locator('summary').press('Enter')
    frame = page.frame_locator('iframe')
    expect(frame.locator('h1')).to_be_visible()
    before = page.locator('iframe').element_handle()
    page.locator('summary').click()
    page.locator('summary').click()
    assert before.evaluate('e=>e===document.querySelector("iframe")')
    page.goto(base+'/host-other')
    expect(page.locator('[data-mx-study]')).to_be_hidden()
    page.clock.set_system_time('2030-01-07T12:00:00Z')  # Monday
    page.goto(base+'/host')
    expect(page.locator('[data-mx-study]')).to_be_hidden()
    page.goto(base+'/widgets/builder.html')
    page.locator('#settings summary').click()
    page.locator('#show').select_option('inline')
    active_step(page, 'Применить настройки')
    expect(page.frame_locator('#preview iframe').locator('h1')).to_be_visible()

def analytics(browser, base):
    ctx = browser.new_context()
    page = ctx.new_page()
    page.add_init_script("window.calls=[];window.ym=(...args)=>window.calls.push(args)")
    seen = []
    def network(route):
        u = urlsplit(route.request.url)
        seen.append((u.hostname, u.path, route.request.method))
        if u.hostname == 'mathexam.space':
            response = route.fetch(url=base + u.path + ('?'+u.query if u.query else ''))
            return route.fulfill(response=response)
        return route.abort()
    ctx.route('**/*', network)
    url = 'https://mathexam.space/widgets/'
    page.goto(url)
    assert page.evaluate("calls.some(c=>c[1]==='init' && c[2].webvisor===false && c[2].clickmap===false)")
    assert not page.evaluate("calls.some(c=>c[1]==='reachGoal')")
    # Cancel navigation at window after the document-level tracker observes the click.
    page.evaluate("""() => window.addEventListener('click', e => e.preventDefault())""")
    target=page.get_by_role('link', name='Соберите формулу')
    target.evaluate('a=>a.click()')
    assert not page.evaluate("calls.some(c=>c[1]==='reachGoal')")
    target.focus()
    target.press('Enter')
    target.press('Enter')
    assert page.evaluate("calls.filter(c=>c[1]==='reachGoal')") == [[113810914,'reachGoal','widget_activity_open']]
    page.goto(url)
    page.evaluate("() => window.addEventListener('click', e => e.preventDefault())")
    page.get_by_role('link',name='Где впервые сломалось доказательство?').press('Enter')
    assert page.evaluate("calls.filter(c=>c[1]==='reachGoal')") == [[113810914,'reachGoal','widget_activity_open']]
    seen.clear()
    proof(page,'https://mathexam.space','b')
    assert not page.evaluate('calls.length')
    assert all(host=='mathexam.space' and method=='GET' for host, _, method in seen)
    exercise(page, 'https://mathexam.space', 'price', 'a')
    assert not page.evaluate('calls.length')
    assert all(host=='mathexam.space' and method=='GET' for host, _, method in seen)
    for endpoint in ['builder.html','play.html']:
        page.goto(url+endpoint)
        assert not page.evaluate('calls.length')
    ctx.close()

def proof(page, base, variant):
    b = variant == 'b'
    page.goto(base+'/widgets/play.html?kind=proof&variant='+variant)
    page.get_by_role('button', name='1. BM', exact=False).click()
    expect(page.get_by_role('status').last).to_contain_text('определением')
    page.locator('.proof-options button').nth(3 if b else 2).click()
    expect(page.get_by_role('status').last).to_contain_text('предыдущей')
    page.locator('.proof-options button').nth(2 if b else 1).click()
    active_step(page, 'Проверить на чертеже')
    check = page.get_by_role('button',name='Проверить мой чертёж')
    check.click()
    expect(page.get_by_role('status').last).to_contain_text('симметричен')
    slider = page.get_by_label('Положение вершины A')
    slider.press('Home')
    for i in range(9):
        x = -2 + i*0.5
        reading = page.locator('.proof-measures').inner_text()
        nums = [hypot(x+3,3),hypot(x-3,3)] if b else [degrees(atan2(-x,3)-atan2(-3-x,3)),degrees(atan2(3-x,3)-atan2(-x,3))]
        for n in nums:
            assert f'{n:.1f}'.replace('.',',') in reading,(x,n,reading)
        corner = page.locator('.proof-figure path').last
        if x == 0:
            expect(corner).to_be_visible()
        else:
            expect(corner).to_be_hidden()
        slider.press('ArrowRight')
    pos=page.locator('.proof-figure .apex').bounding_box()
    page.mouse.move(pos['x']+pos['width']/2,pos['y']+pos['height']/2)
    page.mouse.down()
    page.mouse.move(pos['x']-pos['width'],pos['y']+pos['height']/2,steps=4)
    page.mouse.up()
    assert float(slider.input_value()) < 2
    slider.press('Home')
    check.click()
    active_step(page, 'Исправить доказательство')
    active_step(page, 'AM — общая сторона')
    expect(page.get_by_role('status').last).to_contain_text('контрпримере')
    active_step(page, 'AB = AC')
    active_step(page, 'Самостоятельная задача')
    field=page.get_by_label('Площадь KDT в квадратных единицах' if b else 'Величина угла PNQ в градусах')
    notes=page.locator('#proof-reason')
    notes.fill('Мой локальный черновик')
    field.fill('12' if b else '45')
    active_step(page,'Проверить число и сверить доводы')
    expect(notes).to_have_value('Мой локальный черновик')
    expect(page.get_by_text('Число верно. Сверьте своё обоснование')).to_have_count(0)
    field.fill(('18' if b else '90') + '.000000000000000000001')
    field.press('Enter')
    expect(page.get_by_text('Число верно. Сверьте своё обоснование')).to_have_count(0)
    field.fill('0018,00000' if b else '090.0')
    field.press('Enter')
    expect(page.get_by_role('heading',name='Число верно. Сверьте своё обоснование')).to_be_visible()
    assert page.locator('.step').last.locator('li').count()==3
    assert page.get_by_role('link',name='Другой набор задач').get_attribute('href').endswith('a' if b else 'b')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


def main():
    with site() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        context = browser.new_context(viewport={'width': 360, 'height': 820}, timezone_id='UTC')
        context.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base+'/') else r.abort())
        errors = []
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        for kind in ['formula','price','counter']:
            for variant in ['a','b']:
                exercise(page,base,kind,variant)
        page.set_viewport_size({'width':320,'height':720})
        proof(page,base,'a')
        page.goto(base+'/trainers/oge-course/')
        page.locator('#skill-course-topics summary').click()
        page.get_by_role('link',name='К №25 · Найти пробел в доказательстве').click()
        expect(page.locator('.proof-options')).to_be_visible()
        page.goto(base+'/widgets/builder.html')
        page.select_option('#kind','proof')
        page.select_option('#variant','b')
        active_step(page,'Применить настройки')
        page.locator('#preview summary').click()
        expect(page.frame_locator('#preview iframe').locator('.proof-options button')).to_have_count(4)
        page.set_viewport_size({'width':1280,'height':900})
        proof(page,base,'b')
        page.goto(base+'/lessons/')
        expect(page.locator('[data-mx-study] summary')).to_be_visible()
        assert not page.locator('[data-mx-study] iframe').count()
        page.locator('[data-mx-study] summary').click()
        expect(page.frame_locator('[data-mx-study] iframe').locator('h1')).to_be_visible()
        page.set_viewport_size({'width': 1280, 'height': 900})
        builder(page,base)
        assert not errors, errors
        analytics(browser,base)
        browser.close()
    print('PASS: eight learning routes, retry/transfer, mobile, embed, builder and private analytics')

if __name__ == '__main__':
    main()
