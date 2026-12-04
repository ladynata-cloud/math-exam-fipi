"""Independent enumeration and mobile/desktop journeys for the recurrence course."""
from itertools import product
import os
from pathlib import Path
from shutil import which
import sys

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[3]
page_path = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else root / 'exam-lab/methods/recurrence.html'


def routes(total, steps, forbidden=None):
    return [seq for size in range(total//min(steps)+1) for seq in product(steps, repeat=size)
            if sum(seq)==total and (not forbidden or all(pair != forbidden for pair in zip(seq,seq[1:])))]


def bags(total, allowed):
    # One count vector per multiset. No use of the lesson's recurrence.
    return [counts for counts in product(*(range(1+total//p) for p in allowed))
            if sum(c*p for c,p in zip(counts,allowed))==total]


def trains(length):
    return [path for path in product('ABC',repeat=length+1) if path[0]==path[-1]=='A'
            and all(a!=b for a,b in zip(path,path[1:]))]


assert len(routes(4,(1,3)))==3
assert len(routes(0,(1,3)))==1
assert len(routes(3,(1,3)))==2
for total, steps, forbidden, expected in [(6,(1,3),None,[4,2]),(12,(2,5),None,[2,2]),(5,(1,2),(2,2),[4,2])]:
    full=routes(total,steps,forbidden)
    assert [sum(p[-1]==step for p in full) for step in steps]==expected
assert len(routes(12,(2,3),(3,3)))==7
ways=routes(6,(1,3,5))
assert len(ways)==8 and len(set(tuple(sorted(row)) for row in ways))==4
small=bags(9,[1,3,5])
assert len(small)==6 and sum(row[-1]==0 for row in small)==4
assert [len(bags(15, list(range(1,m+1,2)))) for m in range(1,16,2)] == [1,6,13,19,23,25,26,27]
assert [len(trains(n)) for n in (2,4,5)] == [2,6,10]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN') or which('chromium') or which('google-chrome'), args=['--no-sandbox'])
    for width in (320,390,1280):
        page=browser.new_page(viewport={'width':width,'height':820})
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(page_path.as_uri()+'?attempt=width'+str(width))
        def move(length):
            page.locator('#moves button[data-step="'+str(length)+'"]').click()
        for idx,fields in enumerate([('3',),('4','2','6'),('1','0','2'),('2','2','4'),('4','2','6'),('7',),('8','4'),('4','2','6'),('13','27'),('6',)]):
            expect(page.locator('#stages')).to_have_value(str(idx))
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            assert page.locator('#statement').bounding_box()['width'] > 240
            if idx==0:
                move(3)
                move(1)
                expect(page.locator('#foundPaths')).to_contain_text('3 + 1')
                page.locator('#clearWalk').click()
                move(1)
                move(3)
                expect(page.locator('#foundPaths')).to_contain_text('1 + 3')
            if idx==1:
                slider=page.locator('#target')
                slider.focus()
                slider.press('Home')
                expect(page.locator('#moves button[data-step="3"]')).to_be_disabled()
                slider.press('End')
                move(3)
                expect(page.locator('#walkState')).to_contain_text('на 5')
            if idx==2:
                page.locator('#ans0').fill('0')
                page.locator('#check').click()
                expect(page.locator('#feedback')).to_contain_text('пустой путь')
                assert page.locator('#feedback').bounding_box()['width'] > 240
                page.locator('#repair').click()
                page.locator('#microAnswer').fill('1')
                page.locator('#microAnswer').press('Enter')
                expect(page.locator('#microMsg')).to_contain_text('пустого')
                page.locator('#back').click()
                expect(page.locator('#ans0')).to_be_focused()
            if idx==4:
                move(2)
                expect(page.locator('#moves button[data-step="2"]')).to_be_disabled()
                page.locator('#undoMove').click()
                move(1)
                move(1)
                expect(page.locator('#moves button[data-step="2"]')).to_be_enabled()
                page.reload()
                expect(page.locator('#walkState')).to_contain_text('1 + 1 = 2')
            if idx==6:
                move(5)
                move(1)
                page.locator('#clearWalk').click()
                move(1)
                move(5)
                expect(page.locator('#foundPaths')).to_contain_text('2:')
                page.locator('#mode').select_option('set')
                expect(page.locator('#foundPaths')).to_have_text('1: 1 + 5')
            if idx==7:
                picks=page.locator('#first button')
                picks.nth(1).click()
                page.locator('#check').click()
                expect(page.locator('#feedback')).to_contain_text('перестановки')
                picks.nth(2 if width==320 else 0).click()
                page.locator('#check').click()
            if idx in (5,8,9):
                page.locator('#move').fill({5:'Разберу по числу длинных.',8:'Отделю наборы с наибольшей частью.',9:'Различаю окончание на А и вне А.'}[idx])
                page.locator('#check').click()
            if idx==8:
                page.locator('#calculator summary').click()
                page.locator('#smallSum').select_option('10')
                page.locator('#smallMax').select_option('5')
                page.locator('#calc').click()
                expect(page.locator('#smallValue')).to_contain_text('Всего 7')
                page.locator('#ans0').fill('13')
                page.locator('#ans1').fill('4')
                page.locator('#check').click()
                expect(page.locator('#feedback')).to_contain_text('шестью')
            for k,value in enumerate(fields):
                page.locator('#ans'+str(k)).fill(value)
            if idx in (5,8,9):
                page.locator('#proof').fill({5:'При двух длинных беру два из четырёх мест. Есть ещё вариант из коротких.',8:'Разбиваю наборы на с частью m и без неё. Пустая сумма задаёт 1 набор.',9:'Из любой другой станции есть один путь на А, а с А есть два пути вне А.'}[idx])
            page.locator('#check').click()
            expect(page.locator('#finish')).to_be_visible()
            if idx in (2,7,8):expect(page.locator('#result')).to_contain_text('после подсказки')
            if idx<9:page.locator('#next').click()
        expect(page.locator('#progress')).to_contain_text('10 из 10')
        page.locator('#newTransfer').click()
        expect(page.locator('#statement')).to_contain_text('5 перегонов')
        page.locator('#move').fill('Продолжу пары чисел.')
        page.locator('#check').click()
        page.locator('#ans0').fill('10')
        page.locator('#proof').fill('После четырёх перегонов было 10 путей вне А. Каждый возвращается одним способом.')
        page.locator('#check').click()
        expect(page.locator('#finish')).to_be_visible()
        page.reload()
        expect(page.locator('#finish')).to_be_visible()
        assert not errors,errors
        page.close()
    browser.close()
print('Recurrence: direct route/multiset enumeration including 27 partitions, ten stages and two transfer variants passed at 320, 390 and 1280 px.')
