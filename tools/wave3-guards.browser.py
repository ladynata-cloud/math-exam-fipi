"""Exercise real controls with a fresh origin and without a network connection."""
from pathlib import Path
import os
import runpy
import tempfile
import zipfile

import fitz
from playwright.sync_api import sync_playwright, expect

env=runpy.run_path(str(Path(__file__).with_name('exam-return.browser.py')))['page'].__globals__
root,visit,page,serve=(env[k] for k in ('root','visit','page','serve'))
offline=root/'downloads/trainers'
sheet='/trainers/oge-1-5-trainers/practice-1-5-apartments.html'


def local(p,group,fragment=''):
    p.set_default_timeout(8000)
    p.on('pageerror',lambda err:env['errors'].append(str(err)))
    p.on('request',lambda r:env['errors'].append(r.url) if r.url.startswith(('http:','https:')) else None)
    p.add_init_script("Object.defineProperty(window,'sessionStorage',{get(){throw Error('blocked')}})")
    p.goto((offline/group/(group+'.html')).as_uri()+fragment)


def manual(browser):
    p=browser.new_page(offline=True)
    local(p,'oge-task6-fractions')
    p.fill('#ans','-0,62')
    p.press('#ans','Enter')
    p.click('#check')
    p.click('#settings summary')
    assert p.evaluate('streak')==1
    p.click('#task6-manual-help')
    for _ in range(2):
        assert p.evaluate('streak===0 && guidedTasks.has(order[pos])')
        assert p.evaluate("window.name.startsWith('MathExam/v3/') && MathExamBridge.read('oge6:'+order[pos]).status==='assisted'")
        if not _:p.reload()
    p.fill('#ans','1,8')
    p.press('#ans','Enter')
    assert p.evaluate("streak===0 && currentRecord().status==='supported'")
    p.close()


def written(browser):
    p=browser.new_page(offline=True)
    local(p,'ege-profil-part-two','#work19/more/H12')
    p.fill('#bd-answer','74')
    p.press('#bd-answer','Enter')
    p.fill('[data-vector]','12 10 74')
    p.press('[data-vector]','Enter')
    expect(p.locator('[data-result]').first).to_contain_text('Обоснование требует сверки')
    assert p.evaluate("MathExamBridge.read('work19:more/H12').status==='proof_pending'")
    p.close()
    p=browser.new_page(offline=True)
    local(p,'ege-baza-practice','#lesson=integers')
    p.locator('#answer').wait_for()
    answer='45342' if '45341527' in p.inner_text('body') else '71236'
    before=p.evaluate('PathCourse.state().lessons.integers.independent')
    p.fill('#answer',answer)
    p.locator('#answerForm button[type="submit"],#answerForm .primary').first.click()
    expect(p.locator('#feedback')).to_contain_text('Обоснование требует сверки')
    assert p.evaluate('PathCourse.state().lessons.integers.independent')==before
    assert p.evaluate("JSON.parse(window.name.slice('MathExam/v3/'.length))['mathexam.ledger.v1'][0].status==='proof_pending'")
    p.close()


def oge_numbers(browser):
    # Reuse the exact seed and public input controls of the web tests. No draft
    # or written explanation is supplied in these offline checks.
    row=runpy.run_path(str(Path(__file__).with_name('oge-row.browser.py')))
    for n in (20,21,22,23,24,25):
        p=browser.new_page(offline=True,viewport={'width':360,'height':850})
        p.add_init_script(row['seed'])
        local(p,Path(row['url'](n)).stem)
        if n==24:
            p.locator('#courseSettings > summary').click()
            p.locator('#tabs').get_by_role('button',name='Разбор',exact=True).click()
            p.locator('#view .mcard').filter(has_text='Подобие треугольников в трапеции').press('Enter')
            for i in range(p.evaluate('curTask().steps.length')):
                p.locator(f"""button[onclick="pickCard({{type:'s',i:{i}}})"]""").click()
        else:
            p.locator('[data-mx-proof]').first.wait_for(state='attached')
            row['put'](p,n,True)
        p.wait_for_function("""n=>{
          const rows=JSON.parse(window.name.slice('MathExam/v3/'.length)||'{}')['mathexam.ledger.v1'];
          return rows?.some(r=>r.id.startsWith('oge'+n+':')&&r.answer==='correct'&&
            r.status==='proof_pending'&&r.streak===0);
        }""",arg=n)
        p.close()
        print('file:// OGE',n,'proof pending',flush=True)


def revisit(browser):
    with browser.new_context() as ctx:
        ctx.route('**/*',serve)
        p=ctx.new_page()
        p.set_default_timeout(8000)
        visit(p,sheet)
        card=p.locator('.pv-question').nth(2)
        card.locator('[data-pv-field]').last.fill('123')
        card.locator('.pv-help-button').click()
        card.locator('[data-oge-study-open]').click()
        modal=p.locator('dialog[data-oge-study]')
        modal.frame_locator('iframe').locator('body').wait_for()
        p.go_back()
        expect(modal).to_have_count(0)
        assert p.url==env['origin']+sheet
        p.close()
        p=ctx.new_page()
        visit(p,sheet)
        card=p.locator('.pv-question').nth(2)
        expect(card.locator('[data-pv-field]').last).to_have_value('123')
        assert card.evaluate('c=>c.__practicalQuestion.capture().helpUsed')
        assert p.evaluate("JSON.parse(localStorage.getItem('mathexam.ledger.v1'))[0].assisted")
        for slug,value in [('round','18'),('practice-change','657')]:
            visit(p,'/ege-baza/path/index.html#lesson='+slug)
            p.fill('#answer',value)
            p.click('#startSteps')
        keys=p.evaluate("JSON.parse(sessionStorage.getItem('mathexam.return.v1')).map(r=>r.id)")
        assert {'base:resume:round','base:resume:practice-change'}<=set(keys),keys
        visit(p,'/ege-baza/path/index.html#lesson=round')
        expect(p.locator('#answer')).to_have_value('18')


def book():
    p=page(390)
    visit(p,'/books/ege/profile.html#try13')
    condition=p.locator('#work .problem')
    expect(condition).to_be_visible()
    expected=condition.text_content()
    p.fill('#work-value','π/3; π; 5π/3')
    p.click('#work-check')
    question=p.locator('#work-question')
    expect(question).to_be_visible()
    assert question.evaluate('e=>e.parentElement.dataset.bridgeUi==="1" && !e.closest(".problem")')
    assert condition.text_content()==expected
    p.emulate_media(media='print')
    expect(question).to_be_hidden()
    with fitz.open(stream=p.pdf(format='A4'),filetype='pdf') as doc:
        text=' '.join(' '.join(page.get_text() for page in doc).split())
        assert len(text)>100
        for label in ['Наводящий вопрос','Разобрать мою ошибку','Показать опору к этой задаче']:
            assert label not in text
    p.close()


def folder(browser):
    with tempfile.TemporaryDirectory() as directory:
        with zipfile.ZipFile(offline/'oge-1-5-trainers/oge-1-5-trainers-package.zip') as z:
            z.extractall(directory)
        p=browser.new_page(offline=True)
        p.set_default_timeout(8000)
        p.on('pageerror',lambda err:env['errors'].append(str(err)))
        p.on('request',lambda r:env['errors'].append(r.url) if r.url.startswith(('http:','https:')) else None)
        p.goto((Path(directory)/Path(sheet).name).as_uri())
        card=p.locator('.pv-question').nth(2)
        card.locator('[data-pv-field]').last.fill('123')
        card.locator('.pv-help-button').click()
        p.wait_for_function("JSON.parse(sessionStorage.getItem('mathexam.ledger.v1'))?.rows?.[0]?.assisted")
        p.reload()
        expect(card.locator('[data-pv-field]').last).to_have_value('123')
        assert card.evaluate('c=>c.__practicalQuestion.capture().helpUsed')
        p.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=env['browser']=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN'))
        for check in [manual,written,oge_numbers,revisit,book,folder]:
            if check==book:book()
            else:check(browser)
            print(check.__name__,'OK',flush=True)
        browser.close()
        assert not env['errors'] and not env['missing'],(env['errors'],env['missing'])
