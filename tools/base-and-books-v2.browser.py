"""Check all base entry points and both book banks on the local tree at 360px."""
import runpy,os,sys
from pathlib import Path
env=runpy.run_path(str(Path(__file__).with_name('exam-return.browser.py')))['page'].__globals__
root,visit,page,fits=(env[k] for k in ('root','visit','page','fits'))
def read(p):return p.evaluate("JSON.parse(localStorage.getItem('mathexam.ledger.v1')||'[]')")
def start(p,slug):
    visit(p,'/ege-baza/path/index.html#lesson='+slug)
    p.wait_for_function("window.MathExamBridge?.enabled()&&document.querySelector('#answer')")
def answer(p,slug):
    return p.evaluate("""slug=>{
      const s=JSON.parse(localStorage.getItem('mathexam.ege-baza.path.v1')).lessons[slug],t=PathData.task(slug,s.seed);
      if(t.rule==='digits22'){
        for(let i=10010;i<100000;i+=22)if(PathData.correct(t,String(i)))return String(i);
      }
      return String(t.answer).replace('.',',');
    }""",slug)
def submit(p,value):
    p.fill('#answer',value)
    p.locator('#answerForm button[type="submit"],#answerForm .primary').first.click()
def all_topics():
    for n in range(1,22):
        p=page(360)
        visit(p,'/ege-baza/'+next((root/'ege-baza').glob(str(n)+'-*')).name+'/')
        link=p.locator('a.mx-primary').first
        dest=link.get_attribute('href')
        assert '/path/' in dest,(n,dest)
        link.click()
        p.wait_for_function("window.MathExamBridge?.enabled()&&document.querySelector('#answer')")
        assert p.evaluate("PathData.meta.find(m=>m.id===location.hash.split('=')[1])?.pos")==n,(n,dest)
        field=p.locator('#answer')
        if field.is_visible():
            field.fill('985')
            p.reload();field.wait_for()
            assert field.input_value()=='985',(n,dest)
        fits(p)
        print(n,dest,flush=True)
        p.close()
def cases():
    for slug in ['round','integers','reasoning']:
        p=page(360);start(p,slug)
        value=answer(p,slug)
        if slug!='round':
            p.locator('#taskNote summary').first.click()
            p.fill('#note','Проверю все возможности.')
        submit(p,'99999')
        assert 'Пока неверно' in p.inner_text('#feedback') and not p.locator('#ege-remediation').count()
        assert read(p)[0]['status']=='in_progress'
        p.reload();p.locator('#answer').wait_for()
        assert p.input_value('#answer')=='99999'
        if slug!='round':assert p.input_value('#note')=='Проверю все возможности.'
        submit(p,value)
        r=read(p)[0]
        assert r['method']=='self_fixed',(slug,value,r,p.inner_text('#feedback'))
        if slug!='round':assert r['proof']=='proof_pending' and 'сверки' in p.inner_text('#feedback')
        print(slug,value,r['status'],flush=True)
        p.close()
    p=page(360);start(p,'fractions');original=p.url
    value=answer(p,'fractions')
    submit(p,'987')
    p.click('#baseRequest')
    p.click('#ege-remediation a')
    p.click('#ege-return a')
    p.wait_for_url(original)
    assert p.input_value('#answer')=='987'
    p.reload();submit(p,value)
    assert read(p)[0]['method']=='assisted',read(p)
    p.close()
    print('Remediation, return, reload, correct with help',flush=True)
def books():
    for level in ('base','profile'):
        for bank in ('a','b'):
            p=page(360)
            visit(p,'/books/ege/'+level+'.html#practice-'+bank+'-1')
            p.locator('#work-value').wait_for()
            p.fill('#work-value','9999');p.click('#work-check')
            assert read(p)[0]['status']=='in_progress',(bank,read(p))
            p.reload();p.locator('#work-value').wait_for()
            assert p.input_value('#work-value')=='9999'
            if level=='profile' and bank=='a':
                p.fill('#work-value','50');p.click('#work-check')
                assert read(p)[0]['method']=='self_fixed',read(p)
            p.emulate_media(media='print')
            assert p.evaluate('document.body.innerText.length>120')
            p.close()
        p=page(360)
        visit(p,'/books/ege/repeat/?level='+level)
        assert p.evaluate('!!window.MathExamBridge')
        p.close()
    print('Two books, two banks, print and repeat')
if __name__=='__main__':
    with env['sync_playwright']() as pw:
        env['browser']=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for fn in [all_topics,cases,books]:
            if len(sys.argv)==1 or fn.__name__ in sys.argv[1:]:fn()
        env['browser'].close()
        assert not(env['missing'] or env['errors']),(env['missing'],env['errors'][:2])
