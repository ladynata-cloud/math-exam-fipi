"""Ordinary public entries. Use native checks, isolated browser storage, no grading mocks."""
import json, os, runpy, sys
from pathlib import Path
env=runpy.run_path(str(Path(__file__).with_name('exam-return.browser.py')))['page'].__globals__
root,visit,page,fits=(env[k] for k in ('root','visit','page','fits'))
routes=json.loads((root/'scripts/bridge-registry.json').read_text())['hosts']
urls=[path for row in routes for path in row['routes']]
def url(n):
    if n==13:return '/trainers/oge13-inequalities-series.html'
    if n==19:return '/trainers/task19-trainer.html'
    return next(r for r in urls if r.startswith('/trainers/oge-task'+str(n)+'-'))
# Freeze only random draws in this test context, as in the native generator tests.
seed='let testSeed=591205;Math.random=()=>((testSeed=(Math.imul(1664525,testSeed)+1013904223)>>>0)/4294967296)'
selector='[data-mx-row]:visible'
def ready(p):
    p.locator(selector).first.wait_for()
    p.wait_for_timeout(110)
def row(p):
    controls=p.locator(selector).first
    return controls.locator('xpath=preceding-sibling::*[1]') if controls.locator('[data-mx-support]:is([data-mx-support="7"],[data-mx-support="11"],[data-mx-support="22"],[data-mx-support="24"])').count() else controls.locator('..')
def rows(p):return p.evaluate("JSON.parse(localStorage.getItem('mathexam.ledger.v1')||'[]')")
def status(p,n):
    prefix='oge19:statement:' if n==19 else 'oge'+str(n)+':row:'
    return next((r for r in rows(p) if r['id'].startswith(prefix)),None)
def question(p,n):
    return row(p).inner_text().split('Повторить ·')[0].split('Хочешь подсказку?')[0][:70]
def note(p,n):
    control=p.locator('[data-mx-proof="'+str(n)+'"]').first
    if not control.is_visible():
        p.locator('.ocp-writing > summary').first.click()
    return control
def direct(n):
    p=page(360)
    p.add_init_script(seed)
    visit(p,url(n))
    ready(p);fits(p)
    return p
def numeric(p,n):
    return row(p).locator('input:not([type=hidden],[type=checkbox],[type=range],[type=radio]):visible')
def put(p,n,good):
    if n==7:
        right=p.evaluate('BANK[marIdx].key-1')
        row(p).locator('.optbtn').nth(right if good else (right+1)%4).click()
        return
    if n==19:
        truth=p.evaluate('Task19Data.cards.find(c=>c.id===JSON.parse(localStorage.getItem("mathExam.task19.visualHints.v1")).current.id).truth')
        p.locator('#btnTrue' if truth==good else '#btnFalse').click()
        return
    if n==13:
        answer=p.evaluate('correctZones(current())') if good else [True,False,False]
        for i,v in enumerate(answer):
            el=p.locator('#chips .chip').nth(i)
            if v!=(el.get_attribute('aria-pressed')=='true'):el.click()
    elif n==11:
        key=p.evaluate("M4.task.key.join('')")
        p.fill('#m4-answer',key if good else key[1:]+key[0])
    elif n==22:
        # y=−x²+2x+2 on x≥−1 and −x−4 on x<−1.
        # Exactly two intersections for −3<m<−1 and m=3.
        r=row(p)
        if not r.locator('.ab-row').count():r.locator('.ab-add').first.click()
        numeric(p,n).first.fill('3' if good else '991')
        if good:
            r.locator('.ab-add').last.click()
            r.locator('.ab-bracket').first.select_option('(')
            r.locator('.ab-bracket').last.select_option(')')
            numeric(p,n).nth(1).fill('-3');numeric(p,n).nth(2).fill('-1')
    else:
        # Dice, change in altitude, linear expression, two cyclists and an altitude.
        ans={8:'64',9:'-32',10:'0,08',14:'666',20:'3',21:'56',23:'120/13'}
        if n in (12,15,16,17,18,25):
            value=p.evaluate({12:'cur.answer',15:'__oge15.debug().tr.t.ans',16:'trTask.ans',17:'CUR.ans',
                              18:'TR.task.ans',25:'trS.b.ans.map(a=>a.v)'}[n])
            values=value if isinstance(value,list) else [value]
            answers=[str(round(v,9)) if isinstance(v,float) else str(v) for v in values]
        else:answers=[ans[n]]
        for i,a in enumerate(answers):numeric(p,n).nth(i).fill(a if good else '991')
    row(p).get_by_text('Проверить',exact=True).filter(visible=True).last.click()
def self_fix(n):
    p=direct(n)
    try:
        if n==15:p.wait_for_timeout(450)
        before=question(p,n)
        if n>=20:note(p,n).fill('Сначала обосную переход.')
        put(p,n,False);p.wait_for_timeout(140)
        if n==19:
            assert not p.inner_text('#answerExplanation')
            assert 'Пока неверно' in p.inner_text('#resultTitle')
        else:
            prefix='Пока не совпадает.' if n in (13,22) else 'Пока неверно.'
            assert prefix+' Попробуй исправить ответ.' in row(p).inner_text(),row(p).inner_text()[-420:]
            a=status(p,n)
            assert a and a.get('error') and not a.get('assisted'),rows(p)
        p.reload();ready(p)
        if n==15:p.wait_for_timeout(450)
        assert question(p,n)==before,(before,question(p,n))
        if n>=20:assert note(p,n).input_value()=='Сначала обосную переход.'
        if n not in [7,11,13,19]:assert numeric(p,n).first.input_value()=='991',n
        if n==11:assert len(p.input_value('#m4-answer'))==3
        if n==13:assert p.locator('#chips .chip').first.get_attribute('aria-pressed')=='true'
        put(p,n,True);p.wait_for_timeout(210)
        a=rows(p)[0] if n==19 else status(p,n)
        assert a and a.get('method')=='self_fixed',(rows(p),row(p).inner_text()[-340:])
        if n>=20:assert a['proof']==a['status']=='proof_pending'
        fits(p)
        print('self_fixed',n,flush=True)
    finally:p.close()
def proof(n):
    p=direct(n)
    try:
        before=question(p,n)
        p.fill('#ans','31')
        row(p).get_by_text('Перейти к доказательству №24').click()
        row(p).locator('a[href*="oge-task24-proofs.html?route="]').first.click()
        ready(p)
        assert p.evaluate('curTask().id')==('t10' if n==16 else 't7')
        note(p,24).fill('Уточню, откуда следует равенство углов.')
        p.reload();ready(p)
        assert note(p,24).input_value().startswith('Уточню')
        for _ in range(12):
            if p.evaluate('ST.solvedNow'):break
            i=p.evaluate('curTask().steps.findIndex((_,i)=>canPlace(curTask(),i))')
            assert i>=0
            p.locator('button[onclick="pickCard({type:\'s\',i:'+str(i)+'})"]').first.click()
            ready(p)
        assert p.evaluate('ST.solvedNow')
        assert any(r.get('proof')=='proof_pending' for r in rows(p))
        p.get_by_text('← Вернуться к чертежу №'+str(n)).first.click()
        p.wait_for_url('**'+url(n));ready(p)
        assert p.input_value('#ans')=='31' and before==question(p,n),(before,question(p,n),p.input_value('#ans'))
        p.reload();ready(p)
        assert p.input_value('#ans')=='31' and before==question(p,n)
        fits(p);print('proof',n,flush=True)
    finally:p.close()
def support(n):
    p=direct(n)
    try:
        r=row(p);prompt=question(p,n)
        if n in [8,9,10,12,14,16,17,18,20,21,23]:numeric(p,n).first.fill('911')
        if n>=20:note(p,n).fill('Моя запись')
        p.locator(selector).first.locator('[data-mx-support]').click()
        d=p.locator('dialog[data-mx-study]')
        d.wait_for()
        assert len(d.frame_locator('iframe').locator('body').inner_text().strip())>24
        if n%2:d.locator('button').click()
        else:p.go_back()
        d.wait_for(state='detached')
        assert status(p,n)['method']=='assisted'
        p.reload();ready(p)
        assert question(p,n)==prompt,(n,prompt,question(p,n))
        if n>=20:assert note(p,n).input_value()=='Моя запись'
        if n in [8,9,10,12,14,16,17,18,20,21,23]:
            assert numeric(p,n).first.input_value()=='911'
            put(p,n,True);p.wait_for_timeout(110)
            assert status(p,n).get('answer')=='correct' and status(p,n)['method']=='assisted',rows(p)
        print('support',n,flush=True)
    finally:p.close()
if __name__=='__main__':
    tests={'self_fix':self_fix,'proof':proof,'support':support}
    with env['sync_playwright']() as pw:
        env['browser']=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        bad=[]
        for name,fn in tests.items():
            if len(sys.argv)>1 and name!=sys.argv[1]:continue
            for n in ([int(k) for k in sys.argv[2:]] or ([16,17] if name=='proof' else list(range(7,26)))):
                if name=='self_fix' and n==24:continue
                try:fn(n)
                except Exception as exc:
                    bad.append((name,n));print(name,n,'FAIL',str(exc)[:381],flush=True)
        env['browser'].close()
        assert not (bad or env['errors'] or env['missing']),(bad,env['errors'][:3],env['missing'])
