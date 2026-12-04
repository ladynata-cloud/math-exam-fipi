"""Independent geometry checks and local Chromium interaction checks for profile17.html."""
import argparse
import math
import os
from pathlib import Path
import shutil
from playwright.sync_api import expect, sync_playwright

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
    # Construct an equilateral apex across the base, independently of the slider.
    for theta in range(1, 180):
        left = complex(4, 0)
        right = 4 * complex(math.cos(math.radians(theta)), math.sin(math.radians(theta)))
        apex = left + (right-left)*rot.conjugate()
        assert close(abs(apex), 8*math.cos(math.radians(theta/2 - 60)))
        assert close(abs(apex), 8) == (theta == 120)
        if theta == 60:
            assert close(abs(apex)**2, 48)
            checks += 1
        checks += 2
    return checks

def ui(page, url):
    n = 0
    offline = url.startswith('file:')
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
    # A recorded initial conjecture survives opening the key, rewrites, retry and reload.
    page.goto(url+'#week')
    page.get_by_role('button',name='Свой способ',exact=True).click()
    page.locator('#own').fill('Новая версия после разбора.');page.locator('#ownSave').click()
    page.locator('#retry').click();page.reload()
    assert 'равенство произведений' in page.locator('#record').inner_text(); n+=1
    assert 'Новая версия' not in page.locator('#record').inner_text(); n+=1
    page.goto(url+'#lesson')
    assert 'поворот M вокруг B на 60°' in page.locator('#record').inner_text(); n+=1
    page.set_viewport_size({'width':320,'height':750})
    page.locator('#angleLab summary').first.click()
    page.locator('#transferCheck').click()
    assert 'заполните' in page.locator('#transferResult').inner_text(); n+=1
    page.locator('#transferProof').fill('Хочу применить Птолемея.');page.locator('#transferSquare').fill('64');page.locator('#transferAngle').fill('60')
    page.locator('#transferCheck').click()
    assert 'противоположных углов' in page.locator('#transferResult').inner_text(); n+=1
    assert 'до помощи' in page.locator('#transferRecord').inner_text(); n+=1
    page.locator('#angleModel summary').click();page.locator('#theta').fill('120')
    assert '8,000' in page.locator('#measure').inner_text(); n+=1
    page.locator('#theta').fill('60')
    assert '6,928' in page.locator('#measure').inner_text(); n+=1
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'); n+=1
    page.locator('#angleKey summary').click();page.locator('#transferProof').fill('Проведу высоты через O.')
    page.locator('#transferSquare').fill('48');page.locator('#transferAngle').fill('120');page.locator('#transferCheck').click()
    assert 'проверить' in page.locator('#transferResult').inner_text(); n+=1
    page.reload();page.locator('#angleLab summary').first.click()
    assert page.locator('#transferProof').input_value()=='Проведу высоты через O.'; n+=1
    assert 'Птолемея' in page.locator('#transferRecord').inner_text() and '64' in page.locator('#transferRecord').inner_text(); n+=1
    state=page.evaluate("JSON.parse((offlineFile?sessionStorage:localStorage).getItem(offlineFile?tabKey:storage))")
    assert state['angleTransfer']['checks']==2 and state['angleTransfer']['key'] and state['angleTransfer']['model']; n+=1
    # An old snapshot has no provable first text or opening chronology.
    del state['week']['initialMove']
    page.evaluate("s => (offlineFile?sessionStorage:localStorage).setItem(offlineFile?tabKey:storage,JSON.stringify(s))",state)
    page.goto(url+'#week');page.reload()
    assert 'неизвестен' in page.locator('#record').inner_text(); n+=1
    # Opening help in another tab must mark the next submission as assisted.
    page.evaluate("""()=>{localStorage.removeItem(storage); if(offlineFile){
      sessionStorage.removeItem(tabKey);history.replaceState(null,'');
      for(const key of Object.keys(localStorage))if(key.startsWith(fileScope+'.help.'))localStorage.removeItem(key);
    }}""")
    page.goto(url+'#lesson');page.reload()
    second=page.context.new_page();second.goto(url+'#lesson')
    page.locator('#teacher summary').click();page.locator('#keyBtn').click()
    second.get_by_role('button',name='Свой способ',exact=True).click()
    second.locator('#own').fill('Отражу вершину.');second.locator('#ownSave').click()
    assert 'после открытия ключа' in second.locator('#record').inner_text(); n+=1
    page.locator('#angleLab summary').first.click();page.locator('#angleKey summary').click()
    second.locator('#angleLab summary').first.click();second.locator('#transferProof').fill('Проведу высоты.')
    second.locator('#transferSquare').fill('48');second.locator('#transferAngle').fill('120');second.locator('#transferCheck').click()
    assert 'после помощи' in second.locator('#transferRecord').inner_text(); n+=1
    page.reload()
    if offline:
        assert 'Отражу вершину.' not in page.locator('#record').inner_text(); n+=1
        assert 'Отражу вершину.' in second.locator('#record').inner_text(); n+=1
        for tab in (page,second):
            assert not tab.evaluate("Object.values(localStorage).some(s=>s.includes('Отражу вершину.')||s.includes('Проведу высоты.'))"); n+=1
        with second.expect_popup() as opened:
            second.evaluate("window.open(location.href,'_blank')")
        pupil=opened.value
        pupil.wait_for_load_state('domcontentloaded')
        assert 'Отражу вершину.' not in pupil.locator('#record').inner_text(); n+=1
        assert not pupil.evaluate("Object.values(sessionStorage).some(s=>s.includes('Отражу вершину.')||s.includes('Проведу высоты.'))"); n+=1
        pupil.close()
    else:
        assert 'Отражу вершину.' in page.locator('#record').inner_text(); n+=1
    second.close()
    assert not errors,errors;n+=1
    return n

def file_recovery(browser,path):
    context=browser.new_context()
    page=context.new_page()
    url=path.as_uri()
    page.goto(url+'#lesson')
    page.evaluate("""()=>{
       sessionStorage.clear();history.replaceState({testPeerField:'сохранить'},'');
       localStorage.setItem(storage,JSON.stringify({lesson:{
         ...blank(),moves:1,proof:'Существующая запись',numbers:['8','7'],
         initialMove:{text:'Ранее выбранный ход',afterKey:true},key:true
       }}));
    }""")
    page.reload()
    assert page.locator('#proof').input_value()=='Существующая запись'
    assert 'после открытия ключа' in page.locator('#record').inner_text()
    assert page.locator('#num1').input_value()=='7'
    # Simulate a browser returning no shared localStorage on the next file navigation.
    page.add_init_script("""const original=Storage.prototype.getItem;
    Storage.prototype.getItem=function(k){
      if(this===localStorage && k==='mathexam.profile17.chords.v1')return null;
      return original.call(this,k);
    };""")
    for i in range(8):
        note='Обоснование из своей вкладки '+str(i)
        page.locator('#proof').fill(note)
        page.locator('#check').click()
        assert 'Обе длины верны' in page.locator('#feedback').inner_text()
        assert page.evaluate("readSaved().lesson.solved")
        page.goto(url+'#week')
        expect(page.locator('#name')).to_contain_text('Где заканчивается')
        page.goto(url+'#lesson')
        expect(page.locator('#name')).to_contain_text('Соберите')
        page.reload()
        assert page.locator('#num1').input_value()=='7' and page.locator('#proof').input_value()==note
        assert 'Ранее выбранный ход' in page.locator('#record').inner_text()
    # Remove a confirmed session key just before file reload. The backup belongs
    # to this history entry; unrelated state and genuine retry semantics survive.
    page.evaluate("sessionStorage.removeItem(tabKey)")
    page.reload()
    assert page.locator('#proof').input_value()==note and page.locator('#num1').input_value()=='7'
    assert page.evaluate("entryDraft().tab===window.name && JSON.parse(entryDraft().raw).lesson.solved")
    page.evaluate("history.replaceState({...history.state,testPeerField:'сохранить'},'')")
    page.locator('#retry').click()
    assert page.evaluate("history.state.testPeerField==='сохранить' && !JSON.parse(entryDraft().raw).lesson.solved")
    page.evaluate("sessionStorage.removeItem(tabKey);window.name=''")
    page.reload()
    assert page.locator('#proof').input_value()=='' and page.locator('#num1').input_value()==''
    assert 'Ранее выбранный ход' in page.locator('#record').inner_text()
    assert page.evaluate("history.state.testPeerField==='сохранить'")
    context.close()
    context=browser.new_context()
    context.add_init_script("Object.defineProperty(window,'sessionStorage',{get(){throw Error('unavailable')}})")
    page=context.new_page();page.goto(url+'#lesson')
    assert 'перепишите решение' in page.locator('#saveNotice').inner_text()
    page.get_by_role('button',name='Свой способ',exact=True).click()
    page.locator('#own').fill('Мой первый ход в памяти');page.locator('#ownSave').click()
    assert 'Мой первый ход в памяти' in page.locator('#record').inner_text()
    assert not page.evaluate("Object.values(localStorage).some(v=>v.includes('Мой первый ход в памяти'))")
    assert not page.evaluate("Boolean(entryDraft())")
    context.close()


def transfer_help_order(browser,path):
    for url in (path.as_uri(),'https://lesson.test/profile17.html'):
        for help_first in (True,False):
            ctx=browser.new_context()
            if url.startswith('https:'):
                ctx.route('**/*',lambda route:route.abort())
                ctx.route(url,lambda route:route.fulfill(path=str(path),content_type='text/html'))
            teacher,pupil=ctx.new_page(),ctx.new_page()
            teacher.goto(url);pupil.goto(url)
            for tab in (teacher,pupil):tab.locator('#angleLab>summary').click()
            pupil.locator('#transferProof').fill('Сравню углы и соответствующие хорды.')
            pupil.locator('#transferSquare').fill('48');pupil.locator('#transferAngle').fill('120')
            # Keep the native details activation, but pause its later notification.
            # The pupil can submit in another window before that task is dispatched.
            teacher.evaluate("document.addEventListener('toggle',e=>e.stopImmediatePropagation(),true)")
            if not help_first:pupil.locator('#transferCheck').click()
            teacher.locator('#angleKey>summary').click()
            expect(teacher.locator('#angleKey')).to_have_attribute('open','')
            assert teacher.evaluate('Boolean(readSaved().angleTransfer.key)')
            if help_first:pupil.locator('#transferCheck').click()
            label='после помощи' if help_first else 'до помощи'
            expect(pupil.locator('#transferRecord')).to_contain_text(label)
            teacher.reload();pupil.reload()
            expect(pupil.locator('#transferRecord')).to_contain_text(label)
            expect(pupil.locator('#transferProof')).to_have_value('Сравню углы и соответствующие хорды.')
            ctx.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('file',nargs='?',default=str(Path(__file__).with_name('profile17.html')))
    args=parser.parse_args()
    print('Geometry:',check_geometry())
    with sync_playwright() as pw:
        executable=os.environ.get('CHROMIUM') or shutil.which('chromium') or shutil.which('google-chrome')
        browser=pw.chromium.launch(executable_path=executable,args=['--no-sandbox'])
        try:
            page=browser.new_context().new_page()
            path=Path(args.file).resolve()
            print('Chromium offline:',ui(page,path.as_uri()))
            ctx=browser.new_context()
            ctx.route('**/*',lambda route:route.abort())
            ctx.route('https://lesson.test/exam-lab/profile17.html',lambda route:route.fulfill(path=str(path),content_type='text/html'))
            print('Chromium HTTPS:',ui(ctx.new_page(),'https://lesson.test/exam-lab/profile17.html'))
            ctx.close()
            file_recovery(browser,path)
            transfer_help_order(browser,path)
            print('Offline tab isolation, historical data, private transfer, eight confirmed reloads, missing-session-key recovery, retry and blocked storage passed.')
        finally:
            browser.close()
