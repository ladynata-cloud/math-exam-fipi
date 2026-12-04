"""Exact polynomial identities, domain edges and classroom journeys for square bounds."""
from fractions import Fraction
from pathlib import Path
from shutil import which
import os
import sys

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[3]
page_path = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else root / 'exam-lab/methods/square-bounds.html'

# Coefficients and extrema independently recovered by completing the square.
for a, b, c in [(1,-12,29), (2,12,13), (1,-10,28), (1,-6,15), (1,-13,49), (1,-9,29)]:
    center = Fraction(-b, 2*a)
    floor = c - a*center*center
    for k in range(-48,49):
        x = Fraction(k,4)
        assert a*x*x+b*x+c == a*(x-center)**2+floor
        assert a*x*x+b*x+c >= floor
    assert a*center**2+b*center+c == floor
for h in range(1,7):
    assert 4**2 + 2*4*h + h*h == (4+h)**2
for x in range(-20,21):
    assert x*x-14*x == (x-7)**2-49
    assert x*(14-x) == 49-(x-7)**2
for div in (1, 2, 4, 10, 100):
    selected = [Fraction(k,div) for k in range(div,3*div+1)]
    assert min((x*x-10*x+28, x) for x in selected) == (7,3)
    x = Fraction(3)+Fraction(1,div)
    assert x*x-6*x+15 == 6 + Fraction(1, div*div) > 6
# All branch changes on [1,6], using exact squared-distance comparisons.
for a in [Fraction(k,8) for k in range(0,120)]:
    left = 4 <= a <= 8
    right = 4 <= a <= 13
    assert (int(left)+int(right)-int(a==4)==2) == (4<a<=8)
for b,c,expected in [(13,49,([6,7],7)),(9,29,([4,5],9))]:
    pairs=[(n*n-b*n+c,n) for n in range(1,11)]
    best=min(pairs)[0]
    assert ([n for v,n in pairs if v==best],best)==expected

def check_drafts(browser, lesson):
    """Use separate browser tabs to reproduce and protect the homework and transfer journeys."""
    from tempfile import TemporaryDirectory
    from urllib.parse import urlsplit

    key = 'mx.method.square-bounds.v1'
    for offline in (True, False):
        context = browser.new_context(offline=offline, viewport={'width': 390, 'height': 844})
        url = lesson.as_uri() if offline else 'https://lesson.test/exam-lab/methods/square-bounds.html'
        if not offline:
            def serve(route):
                if urlsplit(route.request.url).path == '/exam-lab/methods/square-bounds.html':
                    route.fulfill(body=lesson.read_bytes(), content_type='text/html; charset=utf-8')
                else:
                    route.abort()
            context.route('**/*', serve)
        solved_tab, transfer_tab, stale = context.new_page(), context.new_page(), context.new_page()
        solved_tab.goto(url + '#segment')
        transfer_tab.goto(url + '#transfer')
        stale.goto(url + '#segment')
        solved_tab.locator('#ans0').fill('7')
        solved_tab.locator('#ans1').fill('3')
        proof = 'Вершина правее всего отрезка. К ней ближе всего x = 3.'
        solved_tab.locator('#proof').fill(proof)
        solved_tab.locator('#check').click()
        expect(solved_tab.locator('#finish')).to_be_visible()
        transfer_tab.locator('#move').fill('Исследую целые значения с двух сторон вершины.')
        transfer_tab.locator('#check').click()
        stale.locator('#proof').fill('Черновик из ранее открытой вкладки.')
        stale.locator('#ans0').fill('99')
        stale.locator('#mentor summary').click()
        solved_tab.reload()
        transfer_tab.reload()
        expect(solved_tab.locator('#proof')).to_have_value(proof)
        expect(solved_tab.locator('#ans0')).to_have_value('7')
        expect(solved_tab.locator('#ans1')).to_have_value('3')
        expect(solved_tab.locator('#result')).to_contain_text('с первой попытки')
        expect(transfer_tab.locator('#move')).to_have_value('Исследую целые значения с двух сторон вершины.')
        assert transfer_tab.locator('#move').evaluate('el=>el.readOnly')
        solved_tab.locator('#proof').fill('После проверки я уточнил довод о конце отрезка.')
        solved_tab.reload()
        expect(solved_tab.locator('#proof')).to_have_value('После проверки я уточнил довод о конце отрезка.')
        # One tab can open the next transfer version without moving the other tab to a different assignment.
        next_version = context.new_page()
        next_version.goto(url + '#transfer')
        next_version.locator('#ans0').fill('6;7')
        next_version.locator('#ans1').fill('7')
        next_version.locator('#proof').fill('6 и 7 равноудалены от вершины 6,5.')
        next_version.locator('#check').click()
        next_version.locator('#newTransfer').click()
        expect(next_version.locator('#formula')).to_contain_text('29')
        transfer_tab.reload()
        expect(transfer_tab.locator('#formula')).to_contain_text('49')
        expect(transfer_tab.locator('#finish')).to_be_visible()
        next_version.reload()
        expect(next_version.locator('#move')).to_have_value('')
        if offline:
            left_copy = context.new_page()
            right_copy = context.new_page()
            left_copy.goto(url + '?attempt=parallel#segment')
            right_copy.goto(url + '?attempt=parallel#transfer')
            left_copy.locator('#proof').fill(proof)
            right_copy.locator('#move').fill('Проверю двух соседей.')
            right_copy.locator('#check').click()
            assert left_copy.evaluate('fileEpoch') != right_copy.evaluate('fileEpoch')
            for page in (left_copy, right_copy):
                assert page.evaluate("localStorage.getItem(markerFor(fileEpoch)) === '1'")
                page.add_init_script("for(const k of Object.keys(localStorage)) if(k.includes('.parallel:') && k.includes(':step:'))localStorage.removeItem(k)")
            left_copy.reload()
            right_copy.reload()
            expect(left_copy.locator('#proof')).to_have_value(proof)
            expect(right_copy.locator('#move')).to_have_value('Проверю двух соседей.')
        # Two independently entered fields in the same problem survive concurrent input events.
        left_tab, right_tab = context.new_page(), context.new_page()
        left_tab.goto(url + '?attempt=same#segment')
        right_tab.goto(left_tab.url)
        clock = left_tab.evaluate('Date.now() + 500')
        schedule = """([id,value,time])=>setTimeout(()=>{const field=document.getElementById(id);field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));},Math.max(0,time-Date.now()))"""
        left_tab.evaluate(schedule, ['ans0', '7', clock])
        right_tab.evaluate(schedule, ['ans1', '3', clock])
        expect(left_tab.locator('#ans0')).to_have_value('7')
        expect(right_tab.locator('#ans1')).to_have_value('3')
        left_tab.reload()
        expect(left_tab.locator('#ans0')).to_have_value('7')
        expect(left_tab.locator('#ans1')).to_have_value('3')
        # An actual help control takes effect before a delayed native details.toggle event.
        right_tab.locator('#mentor summary').click()
        left_tab.locator('#proof').fill(proof)
        left_tab.locator('#check').click()
        expect(left_tab.locator('#result')).to_contain_text('после подсказки')
        draft_tab = context.new_page()
        draft_tab.goto(url + '?attempt=other#segment')
        expect(draft_tab.locator('#ans0')).to_have_value('')
        draft_tab.evaluate("""()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.endsWith(':proof')){Storage.prototype.setItem=original;throw Error('temporary')}return original.call(this,k,v)}}""")
        draft_tab.locator('#proof').fill('Запись после временного отказа.')
        expect(draft_tab.locator('#saveNote')).to_be_visible()
        draft_tab.locator('#ans1').fill('3')
        expect(draft_tab.locator('#saveNote')).to_be_hidden()
        draft_tab.reload()
        expect(draft_tab.locator('#proof')).to_have_value('Запись после временного отказа.')
        # Earlier releases wrote all stages together. A downloaded copy can claim the unscoped work explicitly.
        legacy_tab = context.new_page()
        legacy_tab.goto(url + '?attempt=old#segment')
        legacy_tab.evaluate("""key=>localStorage.setItem(key+'.old',JSON.stringify({segment:{values:['7','3'],proof:'Моя старая запись'},'transfer-b':{move:'Ищу вторую целую точку',firstOK:true,values:['4;5','9']},variant:1}))""", key)
        legacy_tab.reload()
        if offline:
            expect(legacy_tab.locator('#proof')).to_have_value('')
            expect(legacy_tab.locator('#restoreOld')).to_be_visible()
            legacy_tab.locator('#ans0').fill('8')
            legacy_tab.locator('#restoreOld').click()
            expect(legacy_tab.locator('#ans0')).to_have_value('8')
        else:
            expect(legacy_tab.locator('#ans0')).to_have_value('7')
            expect(legacy_tab.locator('#restoreOld')).to_be_hidden()
        expect(legacy_tab.locator('#proof')).to_have_value('Моя старая запись')
        legacy_tab.goto(url + '?attempt=old#transfer')
        expect(legacy_tab.locator('#formula')).to_contain_text('29')
        expect(legacy_tab.locator('#move')).to_have_value('Ищу вторую целую точку')
        legacy_tab.goto(url + '?attempt=old&version=1#transfer')
        expect(legacy_tab.locator('#formula')).to_contain_text('49')
        expect(legacy_tab.locator('#move')).to_have_value('')
        legacy_tab.locator('#move').fill('Независимая задача первого варианта.')
        legacy_tab.goto(url + '?attempt=old&version=2#transfer')
        expect(legacy_tab.locator('#move')).to_have_value('Ищу вторую целую точку')
        if offline:
            with TemporaryDirectory() as folder:
                copy = Path(folder) / lesson.name
                copy.write_bytes(lesson.read_bytes())
                separate = context.new_page()
                separate.goto(copy.as_uri() + '?attempt=old#segment')
                expect(separate.locator('#proof')).to_have_value('')
                expect(separate.locator('#restoreOld')).to_be_hidden()
                separate.locator('#proof').fill('Другая физическая копия.')
                legacy_tab.goto(url + '?attempt=old#segment')
                expect(legacy_tab.locator('#proof')).to_have_value('Моя старая запись')
            draft_tab.evaluate("history.replaceState({...history.state,otherLesson:17}, '')")
            draft_tab.locator('#proof').fill('Возвращаюсь к той же работе после reload.')
            draft_tab.add_init_script("for(const k of Object.keys(localStorage)) if(k.includes('.other:') && k.endsWith(':proof'))localStorage.removeItem(k)")
            draft_tab.reload()
            expect(draft_tab.locator('#proof')).to_have_value('Возвращаюсь к той же работе после reload.')
            assert draft_tab.evaluate('history.state.otherLesson') == 17
            draft_tab.add_init_script("for(const k of Object.keys(localStorage)) if(k.includes('.other:') && k.endsWith(':v1'))localStorage.setItem(k,JSON.stringify({time:1,value:'устарело'}))")
            draft_tab.reload()
            expect(draft_tab.locator('#ans1')).to_have_value('3')
            # A transiently empty file store on entry has a positive departure receipt in the same tab.
            transient = context.new_page()
            transient.goto(url + '?attempt=return#segment')
            transient.locator('#proof').fill('Сравню расстояния до вершины.')
            transient.add_init_script('localStorage.clear()')
            for _ in range(2):
                transient.reload()
                expect(transient.locator('#proof')).to_have_value('Сравню расстояния до вершины.')
            draft_tab.evaluate('localStorage.clear()')
            draft_tab.reload()
            expect(draft_tab.locator('#proof')).to_have_value('')
            assert draft_tab.evaluate('history.state?.otherLesson') == 17
            assert draft_tab.evaluate('history.state?.squareDraft == null')
            generation = context.new_page()
            generation.goto(url + '?attempt=generation#segment')
            generation.locator('#proof').fill('Доказательство до очистки.')
            after_clear = context.new_page()
            after_clear.goto(generation.url)
            after_clear.evaluate('localStorage.clear()')
            after_clear.reload()
            after_clear.locator('#ans1').fill('3')
            generation.reload()
            expect(generation.locator('#proof')).to_have_value('')
            expect(generation.locator('#ans1')).to_have_value('3')
            generation.locator('#proof').fill('Временная запись с положительной квитанцией.')
            generation.add_init_script('localStorage.clear(); sessionStorage.clear()')
            generation.reload()
            expect(generation.locator('#proof')).to_have_value('')
            assert generation.evaluate('history.state?.squareDraft == null')
        context.close()
    context = browser.new_context(offline=True)
    context.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}})")
    tab = context.new_page()
    tab.goto(lesson.as_uri() + '#segment')
    tab.locator('#proof').fill('Только в открытой вкладке.')
    expect(tab.locator('#saveNote')).to_be_visible()
    assert tab.evaluate('history.state?.squareDraft == null')
    tab.reload()
    expect(tab.locator('#proof')).to_have_value('')
    context.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN') or which('chromium') or which('google-chrome'), args=['--no-sandbox'])
    for width in (320,390,1280):
        page=browser.new_page(viewport={'width':width,'height':820})
        errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(page_path.as_uri()+'?attempt=width'+str(width))
        page.locator('#fillCorner').click()
        expect(page.locator('#fillCorner')).to_have_attribute('aria-pressed','true')
        assert page.locator('#corner').get_attribute('width')=='26'
        answers=[('4','6'),('5','25'),('-7','-49'),('-7','6'),('-5','-3'),('7','3'),('49','7'),('6','0'),('4','8','1','2'),('6; 7','7')]
        for idx,fields in enumerate(answers):
            expect(page.locator('#stages')).to_have_value(str(idx))
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            assert page.locator('#statement').bounding_box()['width'] > 240
            if idx==1:
                slider=page.locator('#slider')
                slider.focus()
                slider.press('End')
                slider.press('ArrowLeft')
                expect(page.locator('#coords')).to_contain_text('10x')
                assert page.locator('#corner').get_attribute('width')=='65'
                page.locator('#fillCorner').click()
            if idx==2:
                page.locator('#ans0').fill('7')
                page.locator('#ans1').fill('49')
                page.locator('#check').click()
                page.locator('#repair').click()
                page.locator('#microAnswer').fill('-4')
                page.locator('#microAnswer').press('Enter')
                expect(page.locator('#microMsg')).to_contain_text('Знак')
                assert page.locator('#feedback').bounding_box()['width'] > 240
                page.locator('#back').click()
                expect(page.locator('#ans0')).to_be_focused()
                expect(page.locator('#ans0')).to_have_value('7')
            if idx in (6,8,9):
                page.locator('#move').fill(['Свяжу стороны через периметр.','Внешнее выражение — квадрат разности.','Проверю целые значения около центра.'][(6,8,9).index(idx)])
                page.locator('#check').click()
            if idx==7:
                picks=page.locator('#first button')
                picks.nth(1).click()
                page.locator('#check').click()
                expect(page.locator('#feedback')).to_contain_text('поведение')
                picks.nth(2 if width==320 else 0).click()
                page.locator('#check').click()
            for k,value in enumerate(fields):
                page.locator('#ans'+str(k)).fill(value)
            if idx==5:
                page.reload()
                expect(page.locator('#ans0')).to_have_value('7')
                page.locator('#check').click()
                expect(page.locator('#proof')).to_be_focused()
            if idx==8:
                page.locator('#ans3').fill('2.00000000000000001')
                page.locator('#check').click()
                expect(page.locator('#feedback')).to_contain_text('оба x')
                page.locator('#ans3').fill('4/2')
            if idx in (5,8,9):
                page.locator('#proof').fill({5:'Вершина правее всех точек отрезка, ближе всех x=3.',8:'От левого конца до центра 2, от правого 3. При 4 < a ≤ 8 есть два различных корня.',9:'6 и 7 одинаково удалены от 6,5 и расположены ближе остальных.'}[idx])
            page.locator('#check').click()
            expect(page.locator('#finish')).to_be_visible()
            if idx in (2,7,8):
                expect(page.locator('#result')).to_contain_text('после подсказки')
            if idx<9:
                page.locator('#next').click()
        expect(page.locator('#progress')).to_contain_text('10 из 10')
        page.locator('#newTransfer').click()
        expect(page.locator('#formula')).to_contain_text('29')
        page.locator('#move').fill('Найду вершину квадрата.')
        page.locator('#check').click()
        page.locator('#ans0').fill('5;4')
        page.locator('#ans1').fill('9')
        page.locator('#proof').fill('При целых n ближайшими к 4,5 являются 4 и 5.')
        page.locator('#check').click()
        expect(page.locator('#finish')).to_be_visible()
        page.reload()
        expect(page.locator('#proof')).to_have_value('При целых n ближайшими к 4,5 являются 4 и 5.')
        assert not errors, errors
        page.close()
    check_drafts(browser, page_path)
    browser.close()
print('Square bounds: exact identities, boundary and attainment cases, ten stages and two transfer variants passed at 320, 390 and 1280 px.')

print('Two-tab drafts, assistance order, revisions, historical data, separate file copies, storage denial and deliberate clearing passed.')
