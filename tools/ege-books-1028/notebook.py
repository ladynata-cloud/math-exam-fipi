"""Check the paper notebook, the four-way first steps and the delayed root lab."""
import os
from playwright.sync_api import sync_playwright, expect
from practice import server, fit


def check_notebook(page, root):
    page.goto(root + 'profile-notebook.html?task=13&from=book')
    expect(page.locator('#title')).to_contain_text('13.1')
    # Verify all keyed answers in the actual forms. Values below challenge the
    # references independently with different notation, order and witnesses.
    page.evaluate("""() => {
      const el=id=>document.getElementById(id);
      const tasks=JSON.parse(el('data').textContent);
      const variants={'13.1':'-7pi/3; -8pi/3','14.3':'√387','15.1':'(2;4) ∪ (-5;-3) ∪ (-∞;-5)',
        '18.2':'3; 2.9; 2; -2','19.2':'нет; 12 16 20 24 48; 508','19.3':'да; нет; 2; 19 17 18'};
      if(tasks.length!==30)throw Error('missing tasks');
      for (const [i,t] of tasks.entries()){
        el('select').value=i;el('select').onchange();
        const check=(condition,label)=>{if(!condition)throw Error(t.n+' '+label)};
        const send=value=>{
          el('answer').value=value;el('answer').dispatchEvent(new Event('input'));
          el('form').requestSubmit();
        };
        check(!el('paper')&&!el('compare'),'paper bypass');
        send(t.ans);
        check(el('guide')&&!el('transfer'),'first check');
        send({'angles':'99π','interval':'{99}',example:'нет; нет; 0; 18 18 18'}[t.kind]||'99');
        check(!el('transfer')&&el('feedback').textContent,'wrong final answer');
        send(variants[t.n]||t.out);
        check(el('transfer')?.disabled,'criteria gate');
        const boxes=document.querySelectorAll('#checklist input');
        check(boxes.length===3,'checklist length');
        for(const [j,box] of [...boxes].entries()){
          check(el('transfer').disabled,'partial checklist');
          box.click();
        }
        el('transfer').click();
        const wrong={angles:'99π',interval:'{99}'}[t.vkind]||'99';
        send(wrong);
        check(!el('reveal-transfer')&&!el('feedback').querySelector('details'),'first spoiler');
        send(wrong);
        check(el('reveal-transfer')&&el('feedback').innerHTML.includes(t.vhint),'second spoiler');
        el('reveal-transfer').click();
        check(el('feedback').innerHTML.includes(t.vwhy),'explicit solution');
        send(t.n==='18.2'?'22/5; 3; (1+√61)/2; (1-√61)/2':t.va);
        check(el('retry')&&el('support').innerText.includes('С опорой'),'transfer');
        check(document.documentElement.scrollWidth<=innerWidth,'overflow');
      }
    }""")
    expect(page.locator('#counts')).to_contain_text('30 из 30')
    page.reload()
    expect(page.locator('#counts')).to_contain_text('30 из 30')


def check_book(page, root):
    page.goto(root + 'profile.html#n13')
    expect(page.locator('article .formats')).to_have_count(19)
    expect(page.locator('article .idea-options button')).to_have_count(76)
    page.locator('#n13 .formats > summary').click()
    page.locator('#n13 .first-idea summary').click()
    wrong = page.locator('#n13 .idea-options').get_by_text('0 и π', exact=True)
    wrong.click()
    expect(wrong).to_be_disabled()
    page.reload()
    page.locator('#n13 .formats > summary').click()
    page.locator('#n13 .first-idea summary').click()
    expect(wrong).to_be_disabled()
    page.locator('#n13 [data-try]').click()
    for i, (wrong, correct) in enumerate([
        ('π/3; π; 5π/3','5π/3; π/3'), ('π/6; 5π/6; 3π/2','5π/6; π/6'),
        ('−2π/3; 0; 2π/3','2π/3; -2π/3')
    ]):
        field=page.locator('#work-value')
        field.fill(wrong)
        field.press('Enter')
        expect(page.locator('#work-feedback')).to_contain_text('знаменатель')
        field.fill(correct)
        field.press('Enter')
        if i==0:
            expect(page.locator('#work-feedback')).to_contain_text('с помощью')
            page.locator('#work-next').click()
        elif i==1:
            page.locator('#work-compare').click()
            page.get_by_text('Всё обосновал', exact=True).click()
            page.get_by_text('Потренироваться сейчас', exact=True).click()
    assert page.evaluate("ProfileStore.get(13).errorTags.includes('odz_lost')")
    fit(page)


def check_lab(page, root):
    page.goto(root + 'profile-13.html')
    expect(page.locator('.sheet:visible')).to_have_count(0)
    page.locator('nav a[href="#paper"]').click()
    expect(page.locator('.sheet:visible')).to_have_count(2)
    assert page.evaluate("""Object.values(JSON.parse(localStorage.getItem(
        'mathexam:book:20261212:pro')).work).filter(r=>r.seen).length===6""")
    page.locator('[data-step="4"]').click()
    field=page.locator('#answer')
    field.fill('−2pi; -4π/3; 0; 2π/3; -2π/3')
    field.press('Enter')
    expect(page.locator('#solution')).to_be_visible()
    page.locator('#checkproof').click()
    page.locator('[data-step="5"]').click()
    expect(field).to_be_hidden()
    page.locator('#early').click()
    field.fill('π')
    page.evaluate('Date.now=()=>new Date().getTime()+73*3600000')
    page.locator('[data-step="5"]').click()
    expect(field).to_have_value('')
    expect(page.locator('#waiting')).to_be_hidden()
    fit(page)


if __name__=='__main__':
    with server() as site,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        errors=[]
        for width in (390,1280):
            page=browser.new_page(viewport={'width':width,'height':866})
            page.set_default_timeout(4000)
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(site+'/') else r.abort())
            for check in (check_notebook,check_book,check_lab):
                check(page,site+'/books/ege/')
                assert not errors, errors
            print(width,'30 written tasks, 19 first steps, 3 domain traps and lab delay OK')
            page.close()
        browser.close()
