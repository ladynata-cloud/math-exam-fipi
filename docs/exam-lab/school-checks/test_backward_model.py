"""Brute-force integer certificates and offline pupil journeys for backward-model."""
import os
import shutil
import sys
from itertools import product
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


def solutions(cost_a, cost_b, budget):
    # Enumerate independently by type counts, including the empty allocation.
    xs = range(1 + min(cap // row for cap, row in zip(budget, cost_a)))
    ys = range(1 + min(cap // row for cap, row in zip(budget, cost_b)))
    return {(x, y) for x, y in product(xs, ys)
            if all(x * a + y * b <= cap for a, b, cap in zip(cost_a, cost_b, budget))}


def arithmetic():
    a, b = (2, 5), (4, 2)
    group = lambda pairs,k: {(x,y) for x,y in pairs if x+y==k}
    assert group(solutions(a,b,(16,22)),5) == {(4,1),(3,2),(2,3)}
    assert (b[0]-a[0], a[1]-b[1]) == (2,3)
    assert (8-3,(8-3)*2+3*4,(8-3)*5+3*2)==(5,22,31)
    assert {y for _,y in group(solutions(a,b,(27,30)),8)} == {4,5}
    assert group(solutions(a,b,(32,40)),11) == {(6,5)}
    cases=[(a,b,(34,39),11,{(5,6)}), ((3,7),(6,2),(42,45),9,{(4,5),(5,4)}),
           ((2,7),(5,3),(63,90),18,{(9,9)}), ((4,2),(1,5),(63,75),22,{(13,9),(12,10)})]
    for small, big, budget, top, winners in cases:
        possible = solutions(small,big,budget)
        assert max(sum(p) for p in possible) == top
        assert group(possible,top) == winners
        assert not group(possible,top+1)
    assert max(y for y in range(20) if 2*(19-y)+5*y<=63)==8
    assert min(y for y in range(20) if 7*(19-y)+3*y<=90)==11
    assert min(y for y in range(24) if 4*(23-y)+y<=63)==10
    assert max(y for y in range(24) if 2*(23-y)+5*y<=75)==9


def check_browser(file):
    errors=[]
    with sync_playwright() as p:
        binary=os.environ.get('CHROMIUM_PATH') or os.environ.get('CHROMIUM') or shutil.which('chromium')
        browser=p.chromium.launch(executable_path=binary,args=['--no-sandbox'])
        for width in (320,390,1280):
            context=browser.new_context(offline=True,viewport={'width':width,'height':820})
            page=context.new_page()
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.goto(file.as_uri())
            values={1:[],2:[2,3],3:[5,22,31],4:[5,4],5:[6,5],6:[11,5,6],7:[9,5,4],
                    8:[3],9:[18,9,9,8,11],10:[22,13,9] if width<1000 else [22,12,10]}
            for step, answers in values.items():
                expect(page.locator('#panel .note')).to_have_text(f'ЕГЭ база №21 · {step} из 10')
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                if step==1:
                    page.locator('#form button').click()
                    assert 'времени' in page.locator('#msg').inner_text()
                if step in (1,2):
                    page.locator('#mix').press('Home')
                    page.locator('#mix').press('ArrowRight')
                    assert 'Б: 1' in page.locator('#reading').inner_text()
                if step>=6:
                    page.locator('#first').fill('Проверю целое число предметов.')
                if step==4:
                    page.locator('#n0').fill('5')
                    page.locator('#n1').fill('3')
                    page.locator('#form button').click()
                    assert 'минимальное' in page.locator('#msg').inner_text()
                    page.locator('#correct').click()
                    page.locator('#m1').fill('7')
                    page.locator('#m2').fill('2')
                    page.locator('#mini button').click()
                    assert 'шесть' in page.locator('#msg').inner_text()
                    page.locator('#m2').fill('3')
                    page.locator('#m2').press('Enter')
                    page.locator('#back').click()
                    assert page.locator('#n1').input_value()=='3'
                if step==6:
                    for idx,n in enumerate([8,5,3]):page.locator('#n'+str(idx)).fill(str(n))
                    page.locator('#form button').click()
                    assert 'допустима' in page.locator('#msg').inner_text()
                if step==8:
                    page.locator('#choice').select_option('3')
                    page.locator('#n0').fill('3')
                    page.locator('#form button').click()
                    assert 'остальные' in page.locator('#msg').inner_text()
                    page.locator('#choice').select_option('2')
                if step==9:
                    page.locator('#hint').click()
                    assert page.locator('#first').get_attribute('readonly') is not None
                if step in (9,10):page.locator('#proof').fill('Из большей партии удалю лишние объекты. <b>Текст</b>.')
                for i,n in enumerate(answers):page.locator('#n'+str(i)).fill(str(n))
                if step==3:
                    page.locator('#n0').fill('5x')
                    page.locator('#form button').click()
                    assert 'Заполните' in page.locator('#msg').inner_text()
                    page.locator('#n0').fill('5')
                page.locator('#form button').click()
                msg=page.locator('#msg').inner_text()
                assert ('с помощью' in msg if step in (4,9) else
                        'после обратной связи' in msg if step in (1,6,8) else
                        'С первой попытки' in msg), (step,msg)
                if step in (9,10):
                    assert 'Обоснование оценивает преподаватель' in msg
                    page.locator('#teacher summary').click()
                    page.locator('#key').click()
                    assert '<b>Текст</b>' in page.locator('#solution').inner_text()
                    assert not page.locator('#solution b').count()
                page.reload()
                if step<10:page.locator('#next').click()
                else:page.locator('#summary').click()
            assert '10 из 10' in page.locator('#heading').inner_text()
            page.locator('#backToTransfer').click()
            assert 'экспедицию' in page.locator('#heading').inner_text()
            context.close()
        browser.close()
    assert not errors,errors


if __name__=='__main__':
    dest=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[3]/'exam-lab/methods/backward-model.html'
    arithmetic()
    check_browser(dest)
    print('All ten stages, integer bounds, every optimal witness, feedback, correction, return and transfer passed; 320/390/1280px offline.')
