"""Check real lesson transitions in an isolated browser. CHROMIUM may supply an executable."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = 'https://mathexam.space'
PRACTICE = HOST+'/books/oge-practice/'
ROWS = [r for r in json.loads((ROOT/'docs/reports/oge-published-20261118-links.json').read_text())['rows']
        if r['kind']!='external']
assert len(ROWS)==75

def profile(browser,w):
    ctx=browser.new_context(viewport={'width':w,'height':800}, service_workers='block')
    errors=[]
    def local(route):
        u=urlsplit(route.request.url)
        if u.hostname!='mathexam.space':
            route.abort()
            return
        f=ROOT/u.path.lstrip('/')
        if f.is_dir():f/='index.html'
        if f.is_file() and ROOT in f.resolve().parents:
            route.fulfill(path=f)
        else:
            if route.request.resource_type in ['script','stylesheet','document']:
                errors.append(u.path)
            route.fulfill(status=404)
    ctx.route('**/*',local)
    page=ctx.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(5000)
    return ctx,page,errors

def fits(p):
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),p.url

def destinations(browser,w):
    ctx,p,errors=profile(browser,w)
    for r in ROWS:
        p.goto(r['printed'])
        if r['kind']=='fixed-alias':
            a=p.locator('#practice')
            assert a.evaluate('a=>a.href')==r['recommended'],r
            a.click()
        host=p.locator('[data-oge-school]')
        host.wait_for()
        k=host.get_attribute('data-oge-school')
        if r['kind']=='fixed-alias':
            assert k==r['id'] or (r['id']=='01' and k=='d04'),(k,r)
        else:
            assert p.url.split('#')[0].split('?')[0]==r['recommended'].split('?')[0],(p.url,r)
        links=host.locator('a')
        assert links.count()==3
        assert all(links.nth(i).bounding_box()['height']>=43 for i in range(3)),r
        fits(p)
        check=links.last
        u=check.evaluate('a=>a.href')
        assert u.startswith(PRACTICE) and 'school=check' in u
        check.click()
        p.locator('#check-input').wait_for()
        assert p.evaluate('location.search.includes("school=check")')
        assert p.evaluate("school.checkData(new URL(location).searchParams.get('t')).grades.length===0")
        fits(p)
        # Use the two visible return links, including the warm-up for home entries.
        p.get_by_role('button',name='К трём задачам',exact=True).click()
        assert p.locator('#task').is_visible()
        p.locator('#school-check').click()
        assert p.locator('#check-input').is_visible()
        p.reload()
        assert p.locator('#check-input').is_visible()
        fits(p)
    assert not errors, sorted(set(errors))
    print(w,'75 printed entries → full practice → checkpoint → warm-up → checkpoint after F5',flush=True)
    ctx.close()

def pairs(browser,w,help_mode):
    ctx,p,errors=profile(browser,w)
    p.goto(PRACTICE+'?school=plan')
    assert p.locator('[data-lesson]').count()==76
    n=p.evaluate("""assisted=>{
      const send = v=>{const input=document.getElementById('check-input');input.value=v;input.form.requestSubmit()};
      if(new Set(school.order).size!==76)throw Error('duplicate');
      let total=0;
      for(const k of school.order){
        school.open('check',k);
        const ok=(b,l)=>{if(!b)throw Error(k+' '+l)};
        for(const [i,q] of ogeBookMastery[k].entries()){
          ok(q.length===6&&decimal(q[1])!==null&&decimal(q[4])!==decimal(q[1]),'bad question');
          ok(document.documentElement.scrollWidth<=innerWidth+1,'width');
          send('');send('2 3');ok(!school.checkData(k).misses,'blank and bad format');
          if(assisted){
            send(q[4]);
            ok(document.querySelector('#school .msg').innerText.includes(q[5]),'cue');
            document.querySelector('#school form .actions button:nth-child(2)').click();
            ok(document.querySelector('#school .msg').innerText.includes(q[2]),'hint');
          }
          send(q[1].replace('.',','));
          const g=school.checkData(k).grades;
          ok(g[i]===(assisted?'help':'solo'),'credit');
          ok(document.documentElement.scrollWidth<=innerWidth+1,'answer width');
          if(!i)document.querySelector('#school .steps button').click();
          total++;
        }
        const index=school.order.indexOf(k);
        const next=[...document.querySelectorAll('#school button')]
          .find(button=>button.textContent.startsWith('Следующий урок · '));
        if(index+1<school.order.length){
          ok(next,'missing next lesson');
          next.click();
          ok(active===school.order[index+1]&&!document.getElementById('task').hidden,'wrong next lesson');
        }else ok(!next,'last lesson should have results');
      }
      return total;
    }""",help_mode)
    assert n==152 and not errors,errors
    print(w,n,'corrected' if help_mode else 'solo',flush=True)
    ctx.close()

def restore(browser):
    ctx,p,errors=profile(browser,360)
    p.goto(PRACTICE+'?school=check&t=d07&edition=75')
    p.fill('#check-input','999')
    p.press('#check-input','Enter')
    assert p.get_by_role('button',name='Повторить ·',exact=False).first.is_visible()
    p.reload()
    assert p.locator('#school .msg').inner_text()
    p.get_by_role('button',name='Повторить ·',exact=False).first.click()
    assert 't=d04' in p.url
    p.click('#school-check')
    p.reload()
    p.get_by_role('button',name='Назад ·',exact=False).click()
    assert 't=d07' in p.url and 'school=check' in p.url
    p.fill('#check-input',p.evaluate("ogeBookMastery.d07[0][1]"))
    p.press('#check-input','Enter')
    assert p.evaluate("school.checkData('d07').grades[0]")== 'fixed'
    p.get_by_role('button',name='Вторая задача →').click()
    p.evaluate("""()=>{Storage.prototype.setItem=()=>{throw new DOMException('Quota','QuotaExceededError')}}""")
    p.fill('#check-input',p.evaluate("ogeBookMastery.d07[1][1]"))
    p.press('#check-input','Enter')
    assert p.evaluate("school.checkData('d07').grades")==['fixed','solo']
    p.goto(PRACTICE+'?t=16')
    p.evaluate("""()=>{for(const n of [5,4,7]){ $('answer').value=String(n);$('form').requestSubmit();$('next').click() }}""")
    p.evaluate('()=>{Date.now=()=>performance.timeOrigin+3*86400000;school.open("plan")}')
    p.get_by_role('button',name='Повторить после перерыва',exact=False).first.click()
    assert 'school=' not in p.url and 'review=1' in p.url
    p.reload()
    assert p.locator('#recall').is_visible()
    assert not errors,errors
    print('Return to original question, F5, quota and deferred recall OK',flush=True)
    ctx.close()

def book_page(browser):
    ctx,p,errors=profile(browser,320)
    p.goto(PRACTICE+'?edition=75&open=1&p=28')
    assert p.evaluate("active==='08'")
    p.locator('#book-note>button').click()
    assert p.evaluate("active==='67'")
    p.locator('#book-note summary').click()
    for value,hint in [('14','делится ли'),('48','половина'),('24','после сокращения')]:
        p.locator('#book-note').get_by_role('button',name=value,exact=True).click()
        assert hint in p.locator('#book-note [role=status]').inner_text()
        assert p.evaluate("record.grades.length===0&&school.checkData('67').grades.length===0")
        fits(p)
    p.locator('#book-note>button').click()
    assert p.evaluate("active==='16'")
    p.locator('#school-links .return').click()
    assert p.evaluate("active==='67'")
    assert not errors,errors
    print('Page 28 → paper or fractions, three denominators, no credit for reading, return OK',flush=True)
    ctx.close()

def extras(browser):
    ctx,p,errors=profile(browser,360)
    p.goto(PRACTICE+'?school=plan')
    for k in ['01','07','14','19','42','52','d04']:
        p.evaluate("""k=>{
          school.learn(k);
          const send=v=>{$('answer').value=v;$('form').requestSubmit()};
          for(let i=0;i<3;i++){
            send(item().answer);
            if(i<2)$('next').click();
          }
        }""",k)
        assert p.locator('#continueLesson').evaluate("e=>e.firstElementChild.id==='course'&&e.children[1].id==='school-check'&&e.firstElementChild.classList.contains('primary')")
        with p.expect_popup() as popup:
            p.locator('#continueLesson #course').click()
        tab=popup.value
        tab.set_default_timeout(5000)
        tab.wait_for_load_state()
        tab.reload()
        link=tab.get_by_role('link',name='К проверке по книге')
        link.wait_for()
        assert parse_qs(urlsplit(link.get_attribute('href')).query)['t']==[k]
        fits(tab)
        link.click()
        tab.wait_for_selector('#check-input')
        assert tab.evaluate('school.checkData("01").grades.length')==0
        tab.close()
    assert not errors,errors
    print('7 optional extensions return to their original checks after a reload',flush=True)
    ctx.close()

def report(browser):
    ctx,p,errors=profile(browser,360)
    p.goto(PRACTICE+'?school=plan')
    assert p.locator('.unit summary b').all_inner_texts()==[f'{i:02d}' for i in range(1,12)]
    p.evaluate("""()=>{
        const saved={'oge-t10-veroyatnost':{runs:1,best:6,total:8},practiceEntryDiagnostic2026:{lastScore:9}};
        localStorage.setItem('mathExamCourseProgress.v1',JSON.stringify(saved));
        put('school.2.probe',[0,2,1,1,2]);
        school.open('check','04');
        for(const [i,q] of ogeBookMastery['04'].entries()){
            if(!i)document.querySelector('#school form .actions button:nth-child(2)').click();
            $('check-input').value=q[1];$('check-input').form.requestSubmit();
            if(!i)document.querySelector('#school .steps button').click();
        }
        school.open('plan');
    }""")
    p.get_by_role('button',name='Из входной пробы',exact=False).click()
    assert 't=16' in p.url,p.url
    p.click('#school-home')
    p.get_by_role('button',name='Итоги для учителя').click()
    box=p.locator('#school textarea')
    box.wait_for()
    summary=box.input_value()
    assert '№10' in summary and '6 из 8' in summary and '9 из 10' in summary and 'с подсказкой, самостоятельно' in summary,summary
    with p.expect_download() as download:
        p.get_by_role('button',name='Сохранить в файл').click()
    assert Path(download.value.path()).read_text(encoding='utf-8-sig')==summary
    assert p.evaluate("school.checkData('53').grades.length===0")
    fits(p)
    assert not errors,errors
    print('Diagnostic, probe queue, full trainer counters and separate classroom report OK',flush=True)
    ctx.close()

def diagnosis(browser,w):
    ctx,p,errors=profile(browser,w)
    p.goto(HOST+'/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html')
    p.wait_for_selector('[data-oge-school]')
    p.click('#start-btn')
    for i,x in enumerate(['16','10','60','2','96','7','670','4','2040','600']):
        if i==4:
            assert p.evaluate("""()=>{
              const labels=[...document.querySelectorAll('#question-visual svg text')].map(n=>n.getBoundingClientRect());
              return labels.length===4&&labels.every((a,i)=>labels.slice(i+1).every(b=>a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top));
            }""")
        if i==3:p.select_option('#answer-control',x)
        else:p.fill('#answer-control',x)
        p.click('#next-btn' if i<9 else '#finish-btn')
    assert p.inner_text('#score-val')=='9'
    p.click('#review-btn')
    assert p.locator('[data-book-return="13"] a').first.get_attribute('href').endswith('practice-1-5-tires.html')
    assert not p.locator('.answer-pill').first.is_visible()
    assert '100%' in p.locator('#correction-hint').inner_text()
    p.fill('#correction-answer','123')
    p.locator('#correction-form button[type="submit"]').click()
    assert 'исправ' in p.locator('#correction-status').inner_text().lower()
    p.click('#back-results')
    assert p.inner_text('#score-val')=='9'
    assert p.locator('#result').is_visible() and p.locator('#retry-btn').is_visible()
    p.click('#retry-btn')
    assert p.locator('#variant-select').input_value()=='1'
    p.goto(PRACTICE+'?school=plan')
    assert 'Диагностика №1–5 · 9 из 10' in p.locator('#school').inner_text()
    p.goto(HOST+'/trainers/oge-task23-geometry-calculations.html')
    p.wait_for_selector('[data-oge-school]')
    p.evaluate("()=>{curFilter='rhombAng';setTab('train')}")
    p.wait_for_selector('svg[data-ac-caption]')
    assert p.locator('svg[data-ac-caption]').first.evaluate("s=>[...s.querySelectorAll('text')].some(e=>e.textContent.startsWith('AC = ')&&+e.getAttribute('x')===s.viewBox.baseVal.width/2)")
    assert not errors,errors
    print(w,'9/10 → tyres → next attempt, tile and AC labels OK',flush=True)
    ctx.close()

def two_tabs(browser):
    ctx, first, errors = profile(browser, 360)
    stale = ctx.new_page()
    stale.on('pageerror', lambda error: errors.append(str(error)))
    # A suspended tab can resume before it processes its queued storage event.
    stale.add_init_script("""const originalOn = window.addEventListener;
      window.addEventListener = function(type, listener, options) {
        if (type !== 'storage') originalOn.call(this, type, listener, options);
      };""")
    checkpoint = PRACTICE + '?t=d07&school=check'
    for tab in (first, stale):
        tab.goto(checkpoint)
        tab.locator('#check-input').wait_for()
    first.get_by_role('button', name='Подсказка', exact=True).click()
    stale.locator('#check-input').fill('7')
    stale.locator('#check-input').press('Enter')
    assert stale.evaluate("school.checkData('d07').hint")
    stale.locator('#check-input').fill('3')
    stale.locator('#check-input').press('Enter')
    assert stale.evaluate("school.checkData('d07').grades") == ['help']
    first.reload()
    first.get_by_role('button', name='Вторая задача', exact=False).click()
    first.locator('#check-input').fill('5')
    first.locator('#check-input').press('Enter')
    # An old action cannot erase the already completed stage.
    stale.get_by_role('button', name='Вторая задача', exact=False).click()
    stale.reload()
    assert stale.evaluate("school.checkData('d07').grades") == ['help', 'solo']
    assert not errors, errors
    print('Late events across two tabs keep help, mistakes and finished grades', flush=True)
    ctx.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        try:
            two_tabs(b)
            book_page(b)
            extras(b)
            report(b)
            restore(b)
            for width in [360,1280]:
                for fn in [diagnosis,destinations]:
                    fn(b,width)
                pairs(b,width,width==360)
        finally:b.close()
