"""Integration checks for books/ege/profile.html. Run beside practice.py with CHROMIUM set."""
import json, os
from playwright.sync_api import sync_playwright,expect
from practice import answers,server,button,check_answer,fit


def run(browser,host,width,blocked):
    ctx=browser.new_context(viewport={'width':width,'height':750},locale='ru-RU',service_workers='block')
    if blocked:
        ctx.add_init_script('Object.defineProperty(window,"localStorage",{get(){throw new DOMException("Test","SecurityError")}})')
    p=ctx.new_page()
    p.set_default_timeout(3000)
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(host+'/') else r.abort())
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    url=host+'/books/ege/profile.html'
    p.goto(url+'#try13')
    sel=p.locator
    work=sel('#work')
    proof=sel('#root-selection')
    checked=sel('#root-feedback')
    compare=sel('#root-compare')
    options=proof.get_by_role('checkbox')
    def send(text):
        sel('#root-input').fill(text)
        sel('#root-input').press('Enter')
    expect(proof).to_be_hidden()
    sel('#work-show').click()
    expect(sel('#work-feedback')).to_contain_text('Сначала отправьте')
    expect(sel('.comparison')).to_be_empty()
    sel('#work-value').fill('87')
    sel('#root-toggle').click()
    expect(proof).to_be_visible()
    expect(sel('#work-value')).to_be_hidden()
    expect(compare).to_be_hidden()
    expect(proof.locator('.root-review')).to_be_empty()
    fit(p)
    for text,part in [('π/6; π/6','повтор'),('π/6; 17π/6','пределами'),('π/6; π/2','знаменатель'),('π/6; 5π/6; 13π/6; 3π/2','знаменатель'),
                      ('π/6; 11π/6','не выполняется'),('π/6; 5π/6','неполный'),('1 5 π','углы')]:
        send(text)
        expect(checked).to_contain_text(part)
        expect(proof.locator('.root-review')).to_be_empty()
        expect(compare).to_be_hidden()
    assert p.evaluate("ProfileStore.get(13).errorTags.includes('odz_lost')")
    send('13π/6; pi/6; 5π/6')
    expect(checked).to_contain_text('Список корней верен')
    expect(proof.locator('.root-review')).to_be_empty()
    compare.click()
    expect(proof).to_contain_text('13π/6')
    expect(checked).not_to_contain_text('После разбора')
    expect(options).to_have_count(3)
    for i in range(3): options.nth(i).check()
    expect(proof).to_contain_text('самооценка')
    fit(p)
    if not blocked:
        s=p.evaluate("JSON.parse(ProfileStore.load('mathExam:book:practice:1:profile:13',null))")
        assert s['input']=='87' and s['paper']=='' and not s['correct'] and not any(s['record']) and not s['due']
        p.reload()
        expect(proof).to_be_visible()
        expect(options.last).to_be_checked()
    sel('#root-toggle').click()
    expect(sel('#work-value')).to_have_value('87')
    p.goto(url+'#practice-b-13')
    sel('#root-toggle').click()
    expect(sel('#root-input')).to_have_value('')
    for text,part in [('−5π/3; −π/3; π','знаменатель'),('-5π/3; -π/3; -π','знаменатель'),('-5π/3; -π/3; -2π','знаменатель'),('-5π/3; -π/3; 2π/3','не выполняется'),('π/3; −5π/3; −π/3; π; −π','знаменатель'),('π/3; −5π/3; −π/3','Список корней верен')]:
        send(text)
        expect(checked).to_contain_text(part)
    compare.click()
    expect(proof).to_contain_text('−5π/3')
    fit(p)
    send('-5π/3; -π/3')
    expect(proof.locator('.root-review')).to_be_empty()
    expect(checked).to_contain_text('После разбора')
    sel('#root-toggle').click()
    p.goto(url+'#practice-a-13')
    expect(sel('#work-value')).to_have_value('87')
    for n in range(13,20):
        p.goto(url+'#practice-a-'+str(n))
        row=json.loads(sel('#chapter-questions').text_content())[n-1]
        sel('#work-show').click()
        expect(sel('.comparison')).to_be_empty()
        row=answers('profile',n,0,row)
        check_answer(p,row[2])
        sel('#work-show').click()
        expect(sel('.comparison')).to_contain_text('Сверьте ход решения')
        check_answer(p,row[1])
        expect(sel('#work-feedback')).to_contain_text('Обоснование автоматически не проверено')
        sel('#work-next').click()
        check_answer(p,row[9])
        sel('#work-compare').click()
        expect(sel('.comparison')).to_contain_text('самооценка')
        button(work,'Есть пробел в записи').click()
        expect(sel('.comparison')).to_contain_text('Повторение с')
        button(work,'Дополнил обоснование').click()
        fit(p)
    p.goto(host+'/books/ege/base.html#practice-a-13')
    expect(sel('#work-value')).to_be_visible()
    expect(sel('#root-toggle')).to_have_count(0)
    assert not errors,errors
    ctx.close()
    print(width,blocked,'profile 13–19 OK, A/B proof, no numerical credit, state, retries, base unaffected',flush=True)


def competing_drafts(browser,host):
    ctx=browser.new_context(viewport={'width':390,'height':820},service_workers='block')
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(host+'/') else r.abort())
    ctx.set_default_timeout(5000)
    a,b=ctx.new_page(),ctx.new_page()
    for page in (a,b):
        page.goto(host+'/books/ege/profile.html#try13')
    a.locator('#work-value').fill('π/3')
    b.locator('#work-value').fill('2π/3')
    expect(b.locator('#work .storage')).to_contain_text('другой вкладке')
    with b.expect_popup() as new:
        button(b.locator('#work'),'В тетрадь №13').click()
    expect(new.value.locator('#title')).to_contain_text('13.1')
    new.value.close()
    expect(b.locator('#work-value')).to_have_value('2π/3')
    a.reload()
    expect(a.locator('#work-value')).to_have_value('π/3')
    ctx.close()


def delayed_review(browser,host):
    ctx=browser.new_context(viewport={'width':390,'height':820},service_workers='block')
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(host+'/') else r.abort())
    ctx.add_init_script("Date.now=()=>new Date().getTime()+Number(sessionStorage.days||0)*86400000")
    page=ctx.new_page()
    page.set_default_timeout(5000)
    page.goto(host+'/books/ege/profile-13.html')
    field=page.locator('#answer')
    def solve(answer):
        field.fill(answer)
        field.press('Enter')
        page.locator('#key').click()
        page.locator('#checkproof').click()
    page.locator('[data-step="3"]').click()
    solve('0; 2π/3; π; 4π/3; 2π')
    page.locator('#next').click()
    solve('−2π; −4π/3; −2π/3; 0; 2π/3')
    page.locator('#next').click()
    expect(field).to_be_hidden()
    page.locator('#early').click()
    page.locator('#proof').fill('Досрочная попытка')
    solve('−π/2; π/6; π/2; 5π/6')
    assert not page.evaluate('ProfileStore.get(13).revisitPassedClean')
    page.reload()
    expect(page.locator('#proof')).to_have_value('Досрочная попытка')
    page.evaluate("sessionStorage.days='4'")
    page.reload()
    expect(field).to_have_value('')
    expect(page.locator('#proof')).to_have_value('')
    assert page.evaluate("ProfileStore.load('lesson13').earlyWork.proof")== 'Досрочная попытка'
    solve('−π/2; π/6; π/2; 5π/6')
    assert page.evaluate("ProfileStore.get(13).status")== 'mastered'
    fit(page)
    ctx.close()
    print('Early draft preserved, clean revisit after 72 hours OK',flush=True)


if __name__=='__main__':
    with server() as site,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        delayed_review(browser,site)
        competing_drafts(browser,site)
        for width,blocked in [(320,False),(1280,False),(360,True)]:
            run(browser,site,width,blocked)
        browser.close()
