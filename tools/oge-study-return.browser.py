"""Exercise only local, isolated copies. Start on the public URL, as a pupil would."""
import json, os, runpy
from pathlib import Path

env=runpy.run_path(str(Path(__file__).with_name('exam-return.browser.py')))['page'].__globals__
root, visit, page, fits = (env[k] for k in ('root','visit','page','fits'))
routes=json.loads((root/'scripts/bridge-registry.json').read_text())['hosts']
sheets=next(x['routes'] for x in routes if x['file']=='assets/oge-practical-week.js')
sheets=[s for s in sheets if 'practical-variant.js' in (root/s[1:]).read_text()]
assert len(sheets)==7
button='[data-oge-study-open]'
modal='dialog[data-oge-study]'
def detour(p,opener,back=False):
    opener.click()
    dlg=p.locator(modal)
    dlg.wait_for()
    frame=dlg.frame_locator('iframe')
    frame.locator('body').wait_for()
    assert not frame.locator('[data-oge-study-open],script[data-mathexam-bridge]').count()
    assert len(frame.locator('body').inner_text().strip())>25
    assert dlg.evaluate('d=>d.clientWidth<=innerWidth && d.scrollWidth<=d.clientWidth+1')
    if back:
        p.go_back()
    else:
        dlg.locator('button').click()
    dlg.wait_for(state='detached')

def worksheets():
    for path in sheets:
        p=page(360)
        visit(p,path)
        p.wait_for_function("window.MathExamBridge?.enabled() && document.querySelectorAll('.pv-question').length===5")
        p.wait_for_load_state('networkidle')
        cards=p.locator('.pv-question')
        assert not p.locator(button).count()
        for i in range(5):
            c=cards.nth(i)
            f=c.locator('[data-pv-field]').last
            assert f.is_editable(),(path,i)
            f.focus()
            if f.evaluate("e=>e.tagName==='SELECT'"):
                f.select_option(index=1)
            else:
                f.fill('1')
            expected=f.input_value()
            assert expected
            initial_url=p.url
            before=c.locator('.pv-question-condition').inner_text()
            c.locator('.pv-help-button').click()
            opener=c.locator(button)
            opener.wait_for()
            assert c.evaluate('c=>c.__practicalQuestion.capture().helpUsed')
            p.wait_for_function('''n=>{
                const rows=JSON.parse(localStorage.getItem('mathexam.ledger.v1')||'[]');
                return rows.length===n && rows[0].id.split(':')[3]===String(n);
            }''',arg=i+1)
            assert p.evaluate("JSON.parse(localStorage.getItem('mathexam.ledger.v1'))[0].status")=='assisted'
            if i==2:
                opener.click()
                p.locator(modal).wait_for()
                p.reload()
                p.wait_for_load_state('networkidle')
            else:
                detour(p,opener,i==1)
            assert f.input_value()==expected,(path,i,'draft')
            assert f.evaluate('e=>e===document.activeElement'),(path,i,'focus')
            assert p.evaluate("JSON.parse(localStorage.getItem('mathexam.ledger.v1'))[0].status")=='assisted'
            assert before==c.locator('.pv-question-condition').inner_text(),(path,i,'prompt')
            assert c.evaluate('c=>c.__practicalQuestion.capture().helpUsed')
            assert not c.get_attribute('data-result')
            assert p.url==initial_url,(path,i,p.url,initial_url)
            fits(p)
        p.close()
        print(path,'5 questions',flush=True)

def five_drafts():
    for path in sheets:
        p=page(360)
        visit(p,path)
        p.wait_for_load_state('networkidle')
        cards=p.locator('.pv-question')
        fields=cards.locator('[data-pv-field]')
        for i,f in enumerate(fields.all()):
            if f.evaluate("e=>e.tagName==='SELECT'"):
                f.select_option(index=1)
            else:
                f.fill(str(980+i))
        snapshot=lambda:fields.evaluate_all('a=>a.map(el=>el.value)')
        expected=snapshot()
        assert len(expected)>=5 and all(expected)
        c=cards.nth(3)
        c.locator('.pv-help-button').click()
        detour(p,c.locator(button))
        p.reload()
        p.wait_for_load_state('networkidle')
        assert snapshot()==expected and c.locator('.pv-help-panel').is_visible(),path
        other=cards.nth(1)
        other.locator('.pv-check').click()
        other.locator('.pv-feedback').get_by_text('Пока неверно. Попробуй исправить ответ.',exact=True).wait_for()
        assert not other.locator('.pv-help-panel').is_visible()
        assert not other.locator('.pv-original').count()
        if other.locator('[aria-label="Исправленный ответ"]').count():
            scores=p.evaluate('localStorage.getItem("mathExamCourseProgress.v1")')
            other.locator('[aria-label="Исправленный ответ"]').fill('991234')
            other.get_by_text('Проверить без зачёта').click()
            other.get_by_text('Пока неверно. Попробуй ещё раз.',exact=True).wait_for()
            assert scores==p.evaluate('localStorage.getItem("mathExamCourseProgress.v1")')
        p.close()
    print('7 complete sheets, all drafts, help and neutral retry')

def starts():
    for n in [1,2,3,4,5,*range(7,15),20,21,22,23,25]:
        p=page(360)
        path='/oge/'+next((root/'oge').glob(str(n)+'-*')).name+'/'
        visit(p,path)
        p.locator('#mx-note-1 button').click()
        p.fill('#mx-note-1 textarea','Мой первый ход')
        assert not p.locator(button).is_visible()
        p.locator('.mx-pair').first.locator('details summary').first.click()
        detour(p,p.locator(button))
        assert p.evaluate("MathExamBridge.read(location.pathname+'mx-note-1').status==='assisted'")
        assert p.evaluate("!MathExamBridge.read(location.pathname+'mx-note-2')")
        assert p.input_value('#mx-note-1 textarea')=='Мой первый ход'
        p.reload()
        p.locator('#mx-note-1 button').click()
        assert p.input_value('#mx-note-1 textarea')=='Мой первый ход'
        assert p.locator('.mx-pair').nth(1).locator(button).count()==0
        fits(p)
        p.close()
        print('OGE',n,flush=True)

def isolation():
    p=page(360)
    visit(p,sheets[0])
    p.wait_for_load_state('networkidle')
    card=p.locator('.pv-question').nth(2)
    field=card.locator('[data-pv-field]').first
    field.fill('123')
    field.evaluate('el=>el.setSelectionRange(1,1)')
    card.locator('.pv-help-button').click()
    card.locator(button).click()
    p.locator(modal).wait_for()
    assert '123' not in p.locator(modal+' iframe').get_attribute('src')
    p.keyboard.press('Escape')
    p.locator(modal).wait_for(state='detached')
    assert field.input_value()=='123' and field.evaluate('el=>el.selectionStart')==1
    card.locator(button).click()
    p.locator(modal).wait_for()
    # A stale record must not overwrite the native worksheet, even with the
    # same ordinal in the same tab and no usable value in the new field.
    p.evaluate('''()=>{
      const k='mathexam.return.v1', r=JSON.parse(sessionStorage.getItem(k));
      r[0].draft.prompt+=' (другой вариант)';
      r[0].draft.entries[0][1]='987';
      sessionStorage.setItem(k,JSON.stringify(r));
    }''')
    p.reload()
    p.wait_for_load_state('networkidle')
    assert field.input_value()=='123'
    p.close()
    p=page(360)
    p.add_init_script("Storage.prototype.setItem=function(){throw new Error('storage unavailable')}")
    visit(p,sheets[0])
    p.wait_for_load_state('networkidle')
    field=p.locator('[data-pv-field]').first
    field.fill('21')
    p.locator('.pv-help-button').first.click()
    p.locator(button).first.click()
    assert 'перезагрузки' in p.locator(modal+' small').inner_text()
    p.locator(modal+' button').click()
    assert field.input_value()=='21'
    p.close()

def exclusions():
    for suffix in ('?board=1','?teacher=1','?exam=1','?embed=1','?room=test',''):
        p=page(360)
        if not suffix:p.add_init_script('window.MATHEXAM_BRIDGE_OFF=true')
        visit(p,sheets[0]+suffix)
        p.wait_for_load_state('networkidle')
        assert not p.evaluate("!!window.MathExamBridge")
        assert not p.locator('script[src="/assets/oge-study-return.js"]').count()
        p.close()

if __name__=='__main__':
    with env['sync_playwright']() as pw:
        env['browser']=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        try:
            worksheets()
            five_drafts()
            starts()
            isolation()
            exclusions()
        finally:
            print('Errors',env['errors'][:2],'Missing',env['missing'],flush=True)
            env['browser'].close()
    assert not env['errors'] and not env['missing']

    # Exercise the other v2 adapters in the same CI job, with independent
    # browsers and isolated storage. Propagate every failing exit code.
    import subprocess, sys
    for suite in ('oge-row.browser.py','base-and-books-v2.browser.py','oge-compat-v2.browser.py'):
        subprocess.run([sys.executable,str(Path(__file__).with_name(suite))],cwd=root,check=True)
