"""Check ten Euclidean figures, mathematical answers and observable student actions."""
from itertools import permutations
from math import dist, hypot, isclose, sqrt
from pathlib import Path
import os
import shutil
import sys

from playwright.sync_api import sync_playwright

from method_draft_checks import check_drafts

root = Path(__file__).resolve().parents[3]
lesson = (Path(sys.argv[1]) if len(sys.argv) > 1 else root / "exam-lab/methods/similarity.html").resolve()
# Compute each requested value independently of the trainer configuration.
first = 16 / 2
altitude = sqrt(4 * 9)
def chords(part, other, given):
    return part * other / given
chord_roots = [a for a in range(1, 13) if a * (13-a) == 3*12]
answers = [first, altitude, 4*6/3, sqrt(9*(9+7)), chords(3,10,5), 12**2/9,
           24*3/8, hypot(5,12), max(chord_roots), 6*(6+9)/5-5]
assert answers == [8,6,8,12,6,16,9,13,9,13]
pairs = [('ADE','ABC'),('ACH','CBH'),'sas',('AHC','ACB'),('APC','DPB'),
         ('ACH','CBH'),('AEB','CED'),'pyth',('APD','CPB'),('PAD','PCB')]
repairs = [6,4,6,18,4,12,5,10,8,12]

def verify_geometry(g, t, i):
    pts = g['points']
    if 'circle' in g:
        x,y,r = g['circle']
        for k in 'ABCD':
            assert isclose(dist(pts[k], [x,y]),r)
        pa,pb,pc,pd=[dist(pts['P'],pts[k]) for k in 'ABCD']
        assert isclose(pa*pb,pc*pd)
        if i==9:
            assert isclose(pb-pa,9) and isclose(pd-pc,13)
    for trio in g.get('rights',[]):
        a,b,c = (pts[k] for k in trio)
        assert abs(sum((a[j]-b[j])*(c[j]-b[j]) for j in (0,1)))<1e-8
    for a,b in ([t['pair']]+t.get('also',[]) if 'pair' in t else []):
        ratio=[dist(pts[a[k]],pts[a[(k+1)%3]])/dist(pts[b[k]],pts[b[(k+1)%3]]) for k in range(3)]
        assert isclose(max(ratio),min(ratio))
    if i==6:
        assert isclose(dist(pts['E'],pts['A']),8)
        assert isclose(10*dist(pts['A'],pts['B']),24)
        assert isclose(10*dist(pts['C'],pts['D']),9)
    if i==2:
        assert not isclose(dist(pts['E'],pts['D'])/dist(pts['E'],pts['B']),2)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN') or shutil.which('chromium'),args=['--no-sandbox'])
    for width in (320,390,1280):
        page=browser.new_page(viewport={'width':width,'height':850})
        failures=[]
        page.on('pageerror',lambda e:failures.append(str(e)))
        page.goto(lesson.as_uri())
        for i,(work,n) in enumerate(zip(pairs,answers)):
            page.wait_for_function('index === '+str(i))
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            task=page.evaluate('tasks[index]')
            verify_geometry(page.evaluate('scene(tasks[index])'),task,i)
            if i==1:
                for k in (1,7,12,4):
                    page.locator('#slider').fill(str(k))
                    assert f'AH = {k}, HB = {13-k}' in page.locator('#measure').inner_text()
                    verify_geometry(page.evaluate('scene(tasks[index])'),task,i)
            if i==9:
                assert not page.locator('#structured').is_visible()
                assert not page.locator('#proofCard').is_visible()
                if width==320:
                    page.locator('#guideOpening').click()
                else:
                    page.locator('#opening').fill('Сравню внешний отрезок первой секущей и всю длину второй.')
                    page.locator('#submitOpening').click()
            if isinstance(work,tuple):
                page.locator('#left').fill(work[0])
                page.locator('#right').fill(work[1][::-1])
            else:page.locator('#strategy').select_option('pyth' if i==2 else 'aa')
            if width==320:
                page.locator('#check').click()
                assert not page.locator('#answer').is_disabled()
                assert not page.locator('#next').is_visible()
                page.locator('#hint').click()
                page.locator('#repair').click()
                page.locator('#clinicAnswer').fill('999')
                page.locator('#clinicCheck').click()
                assert page.locator('#clinic').is_visible()
                page.locator('#clinicAnswer').fill(str(repairs[i]))
                page.locator('#clinicCheck').click()
                assert not page.locator('#clinic').is_visible()
            if isinstance(work,tuple):
                # Any simultaneous permutation, including exchanging the triangles, is legitimate.
                for p in permutations(range(3)):
                    a,b=[''.join(word[k] for k in p) for word in work]
                    assert page.evaluate('([a,b])=>[tasks[index].pair,...tasks[index].also||[]].some(([x,y])=>matches(b,a,y,x))',[a,b])
                page.locator('#left').fill(work[1][::-1])
                page.locator('#right').fill(work[0][::-1])
            else:page.locator('#strategy').select_option(work)
            if width==320:
                page.locator('#answer').fill('1234');page.locator('#check').click()
                assert 'Ход верный' in page.locator('#message').inner_text()
                page.locator('#answer').fill('3xyz');page.locator('#check').click()
                assert not page.locator('#answer').is_disabled()
                page.locator('#answer').fill(str(int(n)*2)+'/2')
            else:page.locator('#answer').fill(str(int(n))+',0')
            page.locator('#answer').press('Enter')
            assert page.locator('#answer').is_disabled()
            page.locator('#proof').fill('Обоснование геометрического перехода.')
            assert page.locator('#grade').input_value()==''
            text=page.locator('#record').inner_text()
            assert ('самостоятельно' in text)==(width!=320)
            if i==9:
                page.locator('summary').first.click();page.locator('#key').click()
                page.locator('#grade').select_option(label='Обосновано полностью')
            page.reload()
            assert page.locator('#answer').is_disabled()
            assert page.locator('#proof').input_value().startswith('Обоснование')
            if i<9:page.locator('#next').click()
            else:assert page.locator('#grade').input_value()=='Обосновано полностью'
        assert not failures,failures
        page.close()
    check_drafts(browser, lesson)
    browser.close()
print('Passed all ten tasks at 320, 390 and 1280 px; Euclidean figures, saved responses, proof rubric, individual help and transfer.')
