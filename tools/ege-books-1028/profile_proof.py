"""Integration checks for books/ege/profile.html. Run beside practice.py with CHROMIUM set."""
import json, os
from playwright.sync_api import sync_playwright,expect
from practice import server,button,check_answer,fit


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
    for text,part in [('π/6; π/6; 5π/6','дважды'),('π/6; 5π/6; 17π/6','пределами'),('π/6; 5π/6; π/2','знаменатель'),
                      ('π/6; 5π/6; 11π/6','не выполняется'),('π/6; 5π/6','неполный'),('1 5 π','углы')]:
        send(text)
        expect(checked).to_contain_text(part)
        expect(proof.locator('.root-review')).to_be_empty()
    expect(compare).to_be_hidden()
    send('13π/6; π/6; 5π/6')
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
        s=p.evaluate("JSON.parse(localStorage.getItem('mathExam:book:practice:1:profile:13'))")
        assert s['input']=='87' and s['paper']=='' and not s['correct'] and not any(s['record']) and not s['due']
        p.reload()
        expect(proof).to_be_visible()
        expect(options.last).to_be_checked()
    sel('#root-toggle').click()
    expect(sel('#work-value')).to_have_value('87')
    p.goto(url+'#practice-b-13')
    sel('#root-toggle').click()
    expect(sel('#root-input')).to_have_value('')
    for text,part in [('−5π/3; −π/3; π','знаменатель'),('-5π/3; -π/3; -π','знаменатель'),('-5π/3; -π/3; 2π/3','не выполняется'),('π/3; −5π/3; −π/3','Список корней верен')]:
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
        check_answer(p,{13:'88π',15:'{88}',19:'88 99'}.get(n,'988'))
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


if __name__=='__main__':
    with server() as site,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for width,blocked in [(320,False),(1280,False),(360,True)]:
            run(browser,site,width,blocked)
        browser.close()
