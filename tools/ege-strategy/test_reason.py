"""Run on a static checkout at BASE_URL. Set REASON_OUTPUT for screenshots and portable HTML."""
import os
import re
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

BASE = os.getenv('BASE_URL', 'http://127.0.0.1:8765').rstrip('/')
COURSE = BASE + '/ege-profil/'
LAB = COURSE + 'trainers/expert-eye.html?mode=reason&task='
ANSWERS = {
    13: ('a', 1, ['2;0;5/3;1;1/3', '0;−2/3;2/3;1', '1;5/3;7/3;3']),
    14: ('b', 2, ['12', '1,125', '2/6']),
    15: ('b', 0, ['(2;2,5]', '(-1;0)', '(−2;2)']),
    16: ('a', 2, ['220', '40', '432']),
    17: ('b', 0, ['4', '39', '15']),
    18: ('a', 1, ['(6;+∞) ∪ [4;6)', '[2;inf)U{0}', '(-inf;-2)U{-1}U(1;inf)']),
    19: ('b', 0, ['143', '180', '22'])
}
STAGES = ['own', 'change', 'later']


def click(page, action):
    page.locator('[data-do="' + action + '"]').last.click()


def answer(page, value):
    field = page.locator('#rs-answer')
    field.fill(value)
    field.press('Enter')


def fits(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), page.url


def one_sheet(page):
    assert len(re.findall(rb'/Type\s*/Page\b', page.pdf(prefer_css_page_size=True))) == 1, page.url


def sequence(page, folder):
    page.goto(LAB + '13&clean=1')
    for n, (pick, correct, expected) in ANSWERS.items():
        click(page, 'num-' + str(n))
        click(page, 'scene-pair')
        assert page.locator('.rs-paper').count() == 2
        assert not page.locator('#rs-repair').count()
        fits(page)
        if n == 13:
            page.screenshot(path=folder/'start.png')
        click(page, 'pick-' + ('b' if pick == 'a' else 'a'))
        assert page.locator('.feedback.error').count() == 1
        click(page, 'pick-' + pick)
        for wrong in set(range(3)) - {correct}:
            click(page, 'pickStep-' + str(wrong))
            assert page.locator('#rs-comment.error').is_visible()
            assert not page.locator('.rs-proof').count()
        click(page, 'pickStep-' + str(correct))
        assert 'После исправления' in page.locator('#rs-comment.success').inner_text()
        fits(page)
        if n == 13:
            page.locator('#rs-repair').screenshot(path=folder/'transition.png')
        if n == 19:
            for x in range(1,24):
                page.locator('#rs-slider').fill(str(x))
                assert '= ' + str(x*(24-x)) + ' ·' in page.locator('output#rs-product').inner_text()
        click(page, 'scene-own')
        for i, stage in enumerate(STAGES):
            if i:
                click(page, 'scene-' + stage)
            if stage == 'later':
                assert not page.locator('#rs-answer').count()
                click(page, 'open')
                assert 'раньше' in page.locator('.rs-status').inner_text()
            assert 'scene=' + stage in page.url
            assert not page.locator('.rs-proof,.rs-tips').count()
            trap = page.evaluate('([n,i]) => profileReasonCore().keys[n][i+3][1]', [n,i])
            answer(page, trap)
            assert page.locator('#rs-result').get_attribute('data-code') == 'trap', page.url
            assert 'Была подсказка по ошибке' in page.locator('#rs-result').inner_text()
            draft = 'МОЙ_ЧЕРНОВИК_' + str(n) + '<img src=x onerror="throw 2">'
            page.locator('#rs-draft').fill(draft)
            for count in (1,2):
                click(page, 'hint')
                assert page.locator('.rs-tips li').count() == count
                assert not page.locator('.rs-proof').count()
                fits(page)
            answer(page, expected[i])
            assert 'Верно с подсказкой' in page.locator('#rs-result').inner_text(), page.url
            assert 'Доказательство ещё нужно сверить' in page.locator('#rs-result').inner_text()
            click(page, 'read')
            assert page.locator('#rs-proof li').count() >= 2
            assert page.locator('#rs-proof input[type=checkbox]').count() == 2
            page.locator('#rs-proof input[type=checkbox]').first.check()
            if n == 17 and stage == 'own':
                for k, area in [('1','39'), ('1.5','87,75'), ('2','156')]:
                    page.locator('#rs-scale').fill(k)
                    assert area in page.locator('#rs-triangle output').inner_text()
                page.locator('#rs-triangle').screenshot(path=folder/'scale.png')
            fits(page)
            click(page, 'teacher')
            assert draft in page.locator('dialog.rs-teacher').inner_text()
            assert not page.locator('dialog.rs-teacher img').count()
            click(page,'close')
            assert not page.locator('#reminder').get_by_text(draft).count()
            assert len(page.locator('#reminder article').all()) == 3
        one_sheet(page)
        click(page, 'scene-own')
        assert page.locator('#rs-proof input[type=checkbox]').first.is_checked()
        assert page.locator('#rs-draft').input_value() == draft
        if n == 19:
            with page.expect_download() as work:
                click(page,'download')
            file = folder/'MathExam_EGE_13-19.html'
            work.value.save_as(file)
            html = file.read_text()
            assert 'МОЙ_ЧЕРНОВИК' not in html and 'class-token' not in html
            assert '<script src=' not in html and '<link rel=' not in html
    assert not page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('ege_expert_eye'))")


def routes(page):
    page.goto(COURSE)
    assert page.locator('[data-exam-number]:visible').count() == 19
    assert page.locator('.study-stage').count() == 14
    assert page.locator('a[href*="mode=reason"]').count() == 8
    for n in ANSWERS:
        page.goto(COURSE + '#number-' + str(n))
        plan = page.locator('#number-' + str(n) + ' .number-plan').first
        if plan.get_attribute('open') is None:
            plan.locator('summary').first.click()
        plan.locator('a[href*="mode=reason"]').click()
        assert page.url == LAB + str(n), page.url
        links = page.locator('#rs-lab footer nav a')
        assert links.nth(1).is_visible()
        book = links.nth(1).evaluate('(a)=>a.href')
        links.first.click()
        assert page.url.endswith('/2027/' + str(n))
        page.wait_for_function("!document.querySelector('#main').innerText.includes('Загружаем темы')")
        assert str(n) in page.locator('#main').inner_text()[:450], page.locator('#main').inner_text()[:180]
        page.goto(book)
        assert page.locator('#n' + str(n)).is_visible()
    page.goto(COURSE + '?c=class-token')
    assert page.locator('a[href*="mode=reason"]').evaluate_all(
        "as => as.every(a=>a.href.includes('clean=1') && !a.href.includes('class-token'))")


def saved_work(page):
    page.goto(LAB + '14&scene=own')
    for value in ['8','9','10']:
        answer(page,value)
    assert page.locator('.rs-tips li').count() == 1
    assert 'трёх попыток' in page.locator('#rs-result').inner_text()
    page.reload()
    answer(page,'12')
    assert 'с подсказкой' in page.locator('#rs-result').inner_text()
    page.goto(LAB + '19&scene=own')
    answer(page,'1/0')
    assert 'прочитать' in page.locator('#rs-result').inner_text()
    answer(page,'144')
    click(page,'hint')
    page.locator('#rs-draft').fill('МОЙ_ЧЕРНОВИК')
    page.reload()
    assert page.locator('#rs-draft').input_value() == ''
    assert page.locator('#rs-answer').input_value() == '144'
    assert page.locator('.rs-tips li').count() == 1
    answer(page,'143')
    assert 'с подсказкой' in page.locator('#rs-result').inner_text()
    click(page,'read')
    page.reload()
    assert 'с подсказкой' in page.locator('#rs-result').inner_text()
    page.locator('#rs-answer').fill('140')
    assert not page.locator('#rs-result .success').count()
    answer(page,'143')
    assert 'после просмотра' in page.locator('#rs-result').inner_text()
    click(page,'scene-change')
    answer(page,'210')
    answer(page,'180')
    assert 'после исправления' in page.locator('#rs-result').inner_text()
    page.reload()
    assert 'с подсказкой по ошибке' in page.locator('#rs-result').inner_text()
    click(page,'teacher')
    assert 'с подсказкой по ошибке' in page.locator('dialog.rs-teacher').inner_text()
    click(page,'close')
    page.evaluate("() => { const old=Date.now(); Date.now=()=>old + 8*86400000; }")
    click(page,'scene-later')
    assert 'Прошла неделя' in page.locator('.rs-status').inner_text()
    click(page,'open')
    answer(page,'22')
    assert 'с первой попытки' in page.locator('#rs-result').inner_text()
    page.go_back()
    assert page.locator('#rs-answer').input_value() == '180'
    page.go_forward()
    assert 'через неделю' in page.locator('.rs-status').inner_text()
    for suffix in ['&clean=1', '&c=class-token', '&wl=1&hints=0']:
        page.goto(LAB + '19&scene=own' + suffix)
        assert page.locator('#rs-answer').input_value() == ''
        assert not page.locator('#rs-proof').count()
        if 'hints=0' in suffix:
            for value in ['144','1430','144']:
                answer(page,value)
                assert page.locator('#rs-result').inner_text().strip() == 'Ответ пока не совпал.'
            assert not page.locator('.rs-tips').count()
            answer(page, '143')
            assert 'после исправления' in page.locator('#rs-result').inner_text()
            assert 'подсказк' not in page.locator('#rs-result').inner_text()
            assert not page.locator('[data-do="read"],[data-do="hint"]').count()
            click(page,'scene-pair')
            click(page,'pick-b')
            assert not page.locator('#rs-repair p.feedback').count()
            click(page,'pickStep-1')
            assert page.locator('#rs-comment').inner_text().strip() == 'Этот переход не подходит.'
            click(page,'pickStep-0')
            assert not page.locator('#rs-slider').count()
    page.goto(LAB + '19&scene=own&hints=0')
    assert page.locator('#rs-answer').input_value() == ''
    answer(page,'144')
    assert 'различных' not in page.locator('#rs-result').inner_text()
    page.goto(LAB + '19&scene=own')
    assert page.locator('#rs-answer').input_value() == '143'
    assert 'МОЙ_ЧЕРНОВИК' not in page.evaluate("JSON.stringify(localStorage)")
    page.evaluate("localStorage.setItem('ege_expert_eye_reason_v1:16:own','invalid')")
    page.goto(LAB+'16&scene=own')
    assert page.locator('#rs-answer').input_value() == ''
    answer(page,'220')
    assert 'с первой попытки' in page.locator('#rs-result').inner_text()


def languages(page):
    # Swap order of the named parameters and lengthen the actual labels in memory.
    page.route("**/reason-ru.js*", lambda route: route.fulfill(
        response=(res := route.fetch()), body=res.text()+"""
const makeOriginal = profileReasonRu;
window.testBank = makeOriginal();
profileReasonRu = () => window.testBank;
"""))
    page.goto(LAB + '18&scene=own&clean=1')
    answer(page,'[4;inf)')
    click(page,'hint')
    page.locator('#rs-draft').fill('Моя запись')
    old = page.locator('#rs-result').inner_text()
    page.evaluate("""() => {
      window.originalWords = {...testBank.ui};
      testBank.ui.level = '{stage} · номер {n}';
      testBank.ui.verify = 'Длинная проверочная подпись кнопки проверки ответа ученика';
      testBank.ui.hint2 = 'Вторая дополнительная формулировка';
    }""")
    click(page,'scene-own')
    assert page.locator('#rs-result').inner_text() == old
    assert page.locator('#rs-focus').inner_text().endswith('18')
    assert page.locator('.rs-tips li').count() == 1
    assert page.locator('#rs-answer').input_value() == '[4;inf)'
    assert page.locator('#rs-draft').input_value() == 'Моя запись'
    fits(page)
    page.evaluate("Object.assign(testBank.ui,originalWords)")
    click(page,'scene-own')
    answer(page,'[4;inf)')
    assert page.locator('#rs-result').get_attribute('data-code') == 'trap'
    answer(page,'[4;6)U(6;inf)')
    assert 'с подсказкой' in page.locator('#rs-result').inner_text()
    click(page, 'scene-pair')
    click(page, 'pick-a')
    click(page, 'pickStep-0')
    original = page.locator('.rs-options button').all_text_contents()
    page.evaluate("testBank.ui.patch = 'Дополнительный длинный текст для проверки порядка вариантов'")
    click(page, 'scene-pair')
    assert page.locator('.rs-options button').all_text_contents() == original
    assert page.locator('[data-do="pickStep-0"]').get_attribute('aria-pressed') == 'true'
    fits(page)
    click(page,'pickStep-1')
    assert 'После исправления' in page.locator('#rs-comment').inner_text()
    page.unroute("**/reason-ru.js*")


def test_reason():
    with TemporaryDirectory() as tmp, sync_playwright() as api:
        folder = Path(os.getenv('REASON_OUTPUT', tmp))
        folder.mkdir(parents=True, exist_ok=True)
        browser = api.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
        page = browser.new_page(viewport={'width':1150,'height':850})
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda e: errors.append(e.stack))
        routes(page)
        sequence(page,folder)
        saved_work(page)
        page.goto(COURSE + 'trainers/expert-eye.html?task=13b&c=class-token')
        assert page.locator('#draft svg').is_visible()
        for i, number in enumerate([13,13,15,16]):
            page.locator('#cases button').nth(i).click()
            assert 'task=' + str(number) in page.locator('#reason-link').get_attribute('href')
        page.get_by_text('На доску',exact=True).click()
        assert page.locator('.study-qr svg').is_visible()
        one_sheet(page)
        page.goto(LAB + '13&c=class-token')
        page.get_by_text('На доску',exact=True).click()
        click(page,'num-16')
        click(page,'scene-change')
        assert parse_qs(urlparse(page.locator('.study-qr a').get_attribute('href')).query) == {
            'mode':['reason'], 'task':['16'], 'scene':['change'], 'clean':['1']}
        assert 'class-token' not in page.locator('.study-nav a').last.get_attribute('href')
        for width in [768,390,360,320]:
            page.set_viewport_size({'width':width,'height':800})
            page.goto(LAB + '14&clean=1')
            for n in ANSWERS:
                click(page,'num-'+str(n))
                click(page,'scene-pair')
                fits(page)
                click(page,'pick-'+ANSWERS[n][0])
                fits(page)
                click(page,'scene-own')
                fits(page)
            if width == 390:
                page.locator('#rs-lab').screenshot(path=folder/'mobile.png')
        languages(page)
        page.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw Error('blocked')}})")
        page.goto(LAB + '16&scene=own')
        answer(page,'220')
        assert 'с первой попытки' in page.locator('#rs-result').inner_text()
        assert 'недоступно' in page.locator('#rs-stats').text_content()
        offline = browser.new_page(offline=True,viewport={'width':360,'height':780})
        offline.on('pageerror', lambda e: errors.append(e.stack))
        offline.set_default_timeout(4000)
        offline.goto((folder/'MathExam_EGE_13-19.html').resolve().as_uri())
        for n, (_,_,values) in ANSWERS.items():
            click(offline,'num-'+str(n))
            for i,stage in enumerate(STAGES):
                click(offline,'scene-'+stage)
                if stage=='later':
                    click(offline,'open')
                answer(offline,values[i])
                assert 'с первой попытки' in offline.locator('#rs-result').inner_text()
                fits(offline)
            click(offline,'scene-pair')
        one_sheet(offline)
        assert not errors, errors
        browser.close()
    print('OK: 7 pairs, 21 tasks, 42 hints, routes, book, storage, class, QR, print, offline, text replacement.')


if __name__ == '__main__':
    test_reason()
