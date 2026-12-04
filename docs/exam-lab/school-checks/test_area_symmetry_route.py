"""Verify area computations from the actual diagrams, then cover the pupil flow."""
from math import isclose
import os
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

from method_draft_checks import check_drafts

root = Path(__file__).resolve().parents[3]
lesson = (Path(sys.argv[1]) if len(sys.argv)>1 else root/'exam-lab/methods/area-symmetry.html').resolve()

def area(p, name):
    coords=[p[c] for c in name]
    return abs(sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(coords,coords[1:]+coords[:1])))/2

def evidence(page, i):
    fig=page.evaluate('getScene()');p=fig['points']
    for triple in fig.get('rights', [fig['right']] if 'right' in fig else []):
        a,b,c=(p[x] for x in triple)
        assert isclose(sum((a[k]-b[k])*(c[k]-b[k]) for k in range(2)),0,abs_tol=1e-8)
    if i==0:assert area(p,'ABP')==30
    if i==1:
        assert area(p,'ABC')==12
        if p['K'][1]==-3:assert area(p,'ABK')==12
    if i==2:assert area(p,'ABD')-area(p,'ABC')==4
    if i==3:assert area(p,'ACD')==18 and area(p,'ABC')==45
    if i==4:assert area(p,'ABCD')==44 and area(p,'ABC')==area(p,'ADC')
    if i==5:assert area(p,'ABCD')==66 and area(p,'ABP')==33
    if i==6:assert area(p,'MCND')==100
    if i==7:assert area(p,'ACD')+area(p,'BCD')==36
    if i==8:assert [area(p,s) for s in ('AOB','BOC','COD','AOD')]==[6,9,15,10]
    if i==9:assert area(p,'ABC')==65 and isclose(area(p,'ABMQ'),52)

answers=[30,12,4,18,44,33,100,36,10,52]
first=['ВА',None,'1','2/5','CA','0,5','sum','diff','2/3','2/5']
repairs=['20','5','3','7','34','14','34','28','7','3/5']
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN') or shutil.which('chromium'),args=['--no-sandbox'])
    for width in (320,390,1280):
        page=browser.new_page(viewport={'width':width,'height':860});errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(lesson.as_uri())
        for i in range(10):
            page.wait_for_function('index==='+str(i))
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            evidence(page,i)
            if i>=8:
                assert not page.locator('#work').is_visible()
                if width==320:page.locator('#guide').click()
                else:
                    page.locator('#opening').fill('Сравню две площади и объясню переход.')
                    page.reload();assert page.locator('#opening').input_value().startswith('Сравню')
                    page.locator('#submitOpening').click()
            if width==320:
                if i in (6,7):page.locator('#operation').select_option('equal')
                elif i!=1:page.locator('#first').fill('999')
                page.locator('#check').click();assert not page.locator('#next').is_visible()
                page.locator('#hint').click()
                page.locator('#clinic').click();page.locator('#miniAnswer').fill('123')
                page.locator('#miniCheck').click();assert page.locator('#mini').is_visible()
                page.locator('#miniAnswer').fill(repairs[i]);page.locator('#miniCheck').click()
                assert page.locator('#mini').is_hidden()
            if i in (0,1,5):
                for v in {0:[-4,0,10,14],1:[-6,-1,-3],5:[3,14,9]}[i]:
                    page.locator('#slider').fill(str(v));evidence(page,i)
            if i in (6,7): page.locator('#operation').select_option(first[i])
            elif i!=1:page.locator('#first').fill(first[i])
            if width==320:
                page.locator('#answer').fill('2xx');page.locator('#check').click()
                assert not page.locator('#answer').is_disabled()
                page.locator('#answer').fill('3000');page.locator('#check').click()
                assert not page.locator('#answer').is_disabled()
            page.locator('#answer').fill(str(answers[i]*2)+'/2')
            page.locator('#answer').press('Enter')
            assert page.locator('#answer').is_disabled()
            assert ('самостоятельно' in page.locator('#record').inner_text()) == (width!=320)
            page.locator('#proof').fill('Покажу общую высоту и сравню площади.')
            page.reload();assert page.locator('#answer').is_disabled()
            assert page.locator('#proof').input_value().startswith('Покажу')
            if i<9:page.locator('#next').click()
            else:
                assert page.locator('#grade').input_value()==''
                page.locator('summary').first.click();page.locator('#key').click()
                page.locator('#grade').select_option(label='Обосновано полностью')
                page.reload();assert page.locator('#grade').input_value()=='Обосновано полностью'
        assert not errors,errors
        page.close()
    check_drafts(browser, lesson)
    browser.close()
print('Ten area routes passed at 320, 390 and 1280 px. Numeric answers, polygon areas, moving feet, mirror, correction, cold transfer and restored proof records verified.')
