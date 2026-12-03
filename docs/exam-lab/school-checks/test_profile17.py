"""Independent geometry checks and local Chromium interaction checks for profile17.html."""
import argparse
import math
import os
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

def close(x, y):
    return math.isclose(x, y, abs_tol=1e-9, rel_tol=1e-10)

def check_geometry():
    # A triangle is built from given sides and a 120-degree included angle.
    # Complex positions below are independent of the screen coordinate formulas.
    checks = 0
    rot = complex(.5, math.sqrt(3) / 2)
    for u in range(1, 46):
        for v in range(1, 46):
            q, p = 0j, complex(u, 0)
            r = complex(-v / 2, v * math.sqrt(3) / 2)
            # Equilateral apex across PR from Q.
            apex = p + (r-p)*rot.conjugate()
            for x, y in [
                (abs(p-r)**2, u*u+u*v+v*v),
                (abs(apex-p), abs(apex-r)),
                (abs(apex-p), abs(p-r)),
                (abs(apex-q), u+v),
                (abs(apex-q)*abs(p-r), abs(q-p)*abs(apex-r)+abs(q-r)*abs(apex-p)),
                (abs(q-(p+(apex-p)*rot)), abs(q-r)),
            ]:
                assert close(x,y), (u,v,x,y)
                checks += 1
            for center in [p, r]:
                # Independently apply the correct signed rotation in THIS orientation,
                # examine both directions to locate the straight broken path.
                options = [center+(q-center)*z for z in (rot,rot.conjugate())]
                assert any(close(abs(x-q)+abs(apex-x), abs(apex-q)) and
                           close(abs(x-q),abs(q-center)) for x in options)
                checks += 1
    for u,v,d in [(3,5,7),(7,8,13),(8,7,13),(5,16,19)]:
        assert d*d==u*u+u*v+v*v
        checks+=1
    return checks

def ui(page, url):
    n = 0
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(url)
    for width in [320,390,768,1280]:
        page.set_viewport_size({'width':width,'height':860})
        for case,label in [('lesson','Соберите'),('transfer','Треугольник'),('later','Восстановите'),('week','Где заканчивается')]:
            page.goto(url+'#'+case)
            assert label in page.locator('#name').inner_text(); n+=1
            assert page.locator('#proofBox').is_hidden(); n+=1
            assert page.locator('#hint').is_disabled(); n+=1
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'); n+=1
    page.goto(url+'#lesson')
    def point(p):
        page.locator('#pad').get_by_role('button',name=p,exact=True).click()
    def enter(i,answer):
        page.locator('#num'+str(i)).fill(answer)
    def check(label):
        nonlocal n
        assert label in page.locator('#feedback').inner_text()
        n+=1
    # Both directions, wrong number, rejected text, saved proof, teacher attribution.
    point('M');point('B');page.locator('#apply').click()
    assert 'Сопоставьте' in page.locator('#moveMsg').inner_text(); n+=1
    page.locator('#stage text').filter(has_text='X').wait_for(state='visible'); n+=1
    assert page.locator('#proofBox').is_visible(); n+=1
    enter(0,'8км');enter(1,'7');page.locator('#check').click();check('оба поля')
    enter(0,'8');page.locator('#check').click();check('обоснование')
    page.locator('#proof').fill('Четырёхугольник вписан. Тождество Птолемея после сокращения даёт нужную сумму.')
    enter(1,'11');page.locator('#check').click();check('вторую длину')
    enter(1,'7');page.locator('#check').click();check('Обе длины верны')
    assert 'после повторной попытки' in page.locator('#record').inner_text(); n+=1
    page.locator('#hint').click();assert 'поворот' in page.locator('#hintText').inner_text();n+=1
    page.reload();assert page.locator('#num1').input_value()=='7'; n+=1
    assert 'Птолемея' in page.locator('#proof').input_value(); n+=1
    page.locator('#clearSel').click();point('M');point('C');page.locator('#angle').select_option('-60');page.locator('#apply').click()
    assert 'Сопоставьте' in page.locator('#moveMsg').inner_text();n+=1
    page.locator('#teacher summary').click();page.locator('#keyBtn').click()
    assert page.locator('#key').is_visible() and 'Ключ открыт' in page.locator('#record').inner_text();n+=1
    page.locator('#grade').select_option('2');assert '2 из 2' in page.locator('#record').inner_text();n+=1
    page.evaluate("window.dispatchEvent(new Event('beforeprint'))");page.emulate_media(media='print')
    assert page.locator('#printCard').is_visible() and page.locator('#teacher').is_hidden();n+=1
    assert 'Птолемея' not in page.locator('#printCard').inner_text(); n+=1
    page.emulate_media(media='screen')
    page.goto(url+'#transfer');page.get_by_role('button',name='Окружность',exact=True).click()
    point('P');point('Q');point('R');page.locator('#apply').click()
    assert page.locator('#stage circle.circ').count()==1;n+=1
    page.locator('#oral').check();enter(0,'15');enter(1,'13');page.locator('#check').click();check('Обе длины верны')
    assert 'без подсказок с первой попытки' in page.locator('#record').inner_text(); n+=1
    page.locator('#retry').click();assert page.locator('#proofBox').is_hidden();n+=1
    for case,ans in [('later',['7','13']),('week',['21','19'])]:
        page.goto(url+'#'+case);page.get_by_role('button',name='Свой способ',exact=True).click()
        page.locator('#own').fill('Попробую доказать равенство произведений через подобие.');page.locator('#ownSave').click()
        page.locator('#oral').check();enter(0,ans[0]);enter(1,ans[1]);page.locator('#check').click();check('Обе длины верны')
        assert 'без подсказок с первой попытки' in page.locator('#record').inner_text();n+=1
    assert not errors,errors;n+=1
    return n

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('file',nargs='?',default=str(Path(__file__).with_name('profile17.html')))
    args=parser.parse_args()
    print('Geometry:',check_geometry())
    with sync_playwright() as pw:
        executable=os.environ.get('CHROMIUM') or shutil.which('chromium') or shutil.which('google-chrome')
        browser=pw.chromium.launch(executable_path=executable,args=['--no-sandbox'])
        try:
            page=browser.new_page()
            print('Chromium:',ui(page,Path(args.file).resolve().as_uri()))
        finally:
            browser.close()
