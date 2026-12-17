"""Guided book steps: interactions, arithmetic, progress, and separation from independent work."""
import json
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright
from practice import server, fit

html = (Path(__file__).resolve().parents[2] / 'books/ege/second-try.html').read_text()
guides = json.loads(re.search('<script id="lessons"[^>]*>(.*?)</script>', html, re.S)[1])
expected = {
    'b8': ['1,3 4 2,4 3 2,4','2 4 3 14 1,3','2,3 2 1 3 1,2,4'],
    'b14': ['20 8 1 25 3.85 1.54','2 2 7 12 16 1.75','0.75 6 7 2.5 7.5 0.3'],
    'b9': ['', '', '3 6 3 13.5 3600 4.86'],
    'p5': ['5 1,3,4 1,2,4 0.6','2,5 6 36 6 120 0.3','2,4 21 189 35 560 0.4'],
    'p8': ['2,5,7,9 2 1,3,4 7','2 6 0.5 2.5 8.5','1,2 5 10 5 -7'],
    'p13': ['-0.5 1,4 1 2,3 2,3,4 -4'],
    'p14': ['1,3 25 12 13 3 60/13'],
    'p15': ['4 3,5 5 2 1 2,4 3,4,5'],
    'p16': ['440 1,2 528 2.2 960 88 719.4'],
    'p17': ['2 2 3 180 12 27'],
    'p18': ['0 1 7 1 3 1,5 6 1,2,4'],
    'p19': ['3 28 25 117 8 8 2 108'],
}


def lake(p, i):
    box = p.locator('#lakeLesson')
    hit = box.locator('.hit')
    nxt = box.locator('#next')
    hit.first.click()
    assert box.locator('#msg svg').is_visible()
    assert not nxt.is_visible()
    for row in [[range(1,7), [0,7,8,9], range(1,9)], [range(2,6), [1,6], range(0,9)]][i]:
        for x in row:
            hit.nth(x).press('Space')
        assert nxt.is_visible()
        fit(p)
        nxt.click()
    for ans in [['38','62','0,2','0,04','1.52','2,48','2'], ['27','49','2500','0.25','6,75','12.25','10']][i]:
        if box.locator('#slider').count():
            box.locator('#slider').press('End')
            assert box.locator('#readout').inner_text().startswith(['2,47','12,24'][i])
        field = box.locator('#num')
        field.fill('777')
        field.press('Enter')
        assert not nxt.is_visible()
        field.fill(ans)
        field.press('Enter')
        assert nxt.is_visible()
        nxt.click()
        fit(p)
    assert ['2 км²','10 га'][i] in box.locator('#complete').inner_text()


def run(browser, url, width, blocked=False):
    ctx = browser.new_context(viewport={'width':width,'height':750},reduced_motion='reduce')
    if blocked:
        ctx.add_init_script("Object.defineProperty(window,'sessionStorage',{get(){throw Error('blocked')}})")
    p = ctx.new_page()
    p.set_default_timeout(3000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    g = p.locator('#guided')
    count = 0
    for key, items in expected.items():
        p.goto(url+'#'+key)
        p.wait_for_function("document.querySelector('#topic').textContent && document.querySelector('#level').innerText.includes('№'+location.hash.slice(2)+' /')")
        assert g.is_visible() and not p.locator('#answer').count()
        for i, sequence in enumerate(items):
            if i:
                g.locator('.questionset button').nth(i).click()
            if key=='b9' and i<2:
                lake(p,i)
                assert g.locator('#transferAnswer').is_visible()
                count += 10
                continue
            assert len(guides[key][i])==len(sequence.split())
            for j, a in enumerate(sequence.split()):
                assert ('Шаг %d из' % (j+1)) in g.locator('.metrics').inner_text(),(key,i,j)
                fit(p)
                picks = g.locator('[data-pick]')
                check = g.locator('button[type=submit]')
                if j==0:
                    check.click()
                    assert g.locator('.bad').is_visible()
                    g.get_by_text('Подсказка к шагу',exact=True).click()
                    assert g.locator('.result').inner_text().strip()
                if picks.count():
                    for v in reversed(a.split(',')):
                        g.locator('[data-pick="'+v+'"]').click()
                else:
                    field=g.locator('#stepAnswer')
                    field.fill('1/0')
                    field.press('Enter')
                    assert g.locator('.bad').is_visible()
                    field.fill({'-0.5':'−1/2','60/13':'120/26'}.get(a,a.replace('.',',')))
                check.click()
                assert not g.locator('.bad').count(), (key,i,j,a,g.locator('.result').inner_text())
                assert g.locator('.result').inner_text().strip()
                fit(p)
                if width==320 and not blocked and i==j==0:
                    p.reload()
                    assert g.locator('.cta .primary').is_visible()
                    assert not g.locator('button[type=submit]').count()
                g.locator('.cta .primary').click()
                count+=1
            assert g.locator('.learned li').count()==len(sequence.split())
            fit(p)
        if key in ['b8','b14','b9','p5','p8']:
            stage=g.locator('.transferCard')
            new=stage.locator('#transferAnswer')
            assert new.input_value()==''
            new.fill('999')
            new.press('Enter')
            assert stage.locator('.bad').is_visible()
            new.fill(dict(b8='3',b14='1,45',b9='3',p5='24/45',p8='-3')[key])
            new.press('Enter')
            assert 'Верно после исправления' in stage.inner_text(),key
            new.fill('')
            assert not stage.locator('.result').inner_text()
            fit(p)
        print(width,key,count,flush=True)
        p.locator('#solo').click()
        assert p.locator('#panel').is_visible()
        if key=='p5':
            p.locator('#answer').fill('0,4')
            p.locator('#answer').press('Enter')
            assert 'После помощи' in p.locator('.feedback').inner_text()
        p.locator('#learn').click()
        assert g.is_visible()
    assert not errors,errors
    assert count==137,count
    ctx.close()


if __name__=='__main__':
    with server() as host,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for width in [320,1280]:
            run(browser,host+'/books/ege/second-try.html',width,width==1280)
        browser.close()
        print('GUIDED_BOOK_STEPS OK')
