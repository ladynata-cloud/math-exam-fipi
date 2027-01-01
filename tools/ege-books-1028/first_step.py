"""Before the diagnostic. Each of the 40 prerequisite examples is ungraded.

From the repository run python3 tools/ege-books-1028/first_step.py. Requires
Playwright with Chromium. Set EGE_BOOK_LIVE=1 only for a post-release run.
"""
from contextlib import nullcontext
import os
from playwright.sync_api import expect, sync_playwright
from practice import server, fit

PUBLIC = 'https://mathexam.space'
# Independent expected labels allow legitimate distractor reorderings.
KEYS = {
    'base': [
        '70 ₽','2040 г','10','5 − 2 · (−3)','Три пятых','4 · 150 + 80',
        'Уменьшалось','Не обязательно','12','3 м','Вдвое меньше','Высота',
        'В 8 раз','Три четверти','От 120 ₽','3 · 3 · 3 · 3','5 кг','0,4','246','На 1,5','8'
    ],
    'profile': [
        '10² − 6²','(5, −2)','Треть','1/3','1/2','2ˣ = 2³','−9','−2',
        'Только 5','120/v + 0,5','(2, 3)','Оба конца и 0','0, π и 2π','∠SAO','Все числа, кроме 3','80',
        'Нет, двух углов хватит','Только x = 1','Показать допустимый пример с n = 12'
    ],
}


def check(browser, host, width):
    ctx=browser.new_context(viewport={'width':width,'height':690},
                            locale='ru-RU',reduced_motion='reduce',service_workers='block')
    ctx.route('**/*',lambda route: route.continue_()
              if route.request.url.startswith(host+'/') else route.abort())
    if width==320:
        ctx.add_init_script("""for(const k of ['localStorage','sessionStorage']){
        Object.defineProperty(window,k,{get(){throw new DOMException('Off','SecurityError')}})}""")
    page=ctx.new_page()
    page.set_default_timeout(5000)
    errors=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    for level,keys in KEYS.items():
        chapter=host+'/books/ege/'+level+'.html'
        prefix=PUBLIC+('/ege-baza/path/' if level=='base' else '/ege-profil/')
        page.goto(chapter)
        expect(page.locator('[data-first-step]')).to_have_count(len(keys))
        for n,key in enumerate(keys,1):
            fold=page.locator(f'#n{n} [data-first-step="{n}"]')
            status=fold.locator('[role=status]')
            answers=fold.locator('button[aria-pressed]')
            onward=fold.locator('button.go')
            opt=fold.locator('summary')
            pro=level=='profile'
            if pro:
                page.locator(f'#n{n} .formats > summary').click()
            if n==1:
                opt.focus()
                opt.press('Enter')
            else:
                opt.click()
            expect(onward).to_be_hidden()
            expect(status).to_be_empty()
            expect(answers).to_have_count(4 if pro else 2)
            labels=answers.all_text_contents()
            assert labels.count(key)==1, (level,n,labels)
            yes=labels.index(key)
            before=page.evaluate("()=>{try{return JSON.stringify(localStorage)}catch{return ''}}")
            order=[i for i in range(4) if i!=yes]+[yes] if pro else [1-yes,yes,1-yes,yes]
            for index in order:
                choice=answers.nth(index)
                bb=choice.bounding_box()
                assert bb['width']>=44 and bb['height']>=44
                assert choice.evaluate("b => b.scrollWidth <= b.clientWidth"), (level,n,width,key)
                if n==1:choice.press('Enter')
                else:choice.click()
                expect(choice).to_have_attribute('aria-pressed','true')
                expect(fold.locator('button[aria-pressed=true]')).to_have_count(1)
                hint='Попробуйте другой ход.' if pro else 'Попробуйте ещё раз.'
                expect(status).to_contain_text('Верно.' if index==yes else hint)
                if pro:
                    expect(choice).to_be_disabled()
                    if index==yes:
                        expect(fold.locator('button[aria-pressed]:disabled')).to_have_count(4)
                        expect(status).to_contain_text('После исправления')
                assert onward.is_visible()==(index==yes)
                fit(page)
            if pro and width!=320:
                state=page.evaluate("n=>JSON.parse(localStorage.getItem('mathExam:book:practice:1:profile:'+n))",n)
                assert state['hints'] and not state['correct'] and state['ideaTried']==15
            else:
                assert before==page.evaluate("()=>{try{return JSON.stringify(localStorage)}catch{return ''}}")
            url=fold.locator('[data-idea-lesson]').get_attribute('href')
            assert url.startswith(prefix) and '#lesson' in url and 'oge-' not in url
            if width==360:
                help_page=ctx.new_page()
                help_page.goto(host+url[len(PUBLIC):])
                expect(help_page.locator('main h1').first).to_be_visible()
                assert help_page.url==host+url[len(PUBLIC):]
                fit(help_page)
                help_page.close()
            onward.click()
            expect(page.locator('#work-value')).to_be_visible()
            expect(page.locator('#work-value')).to_have_value('')
            assert page.url==chapter+'#try'+str(n)
            expect(page.locator('#work .kicker').first).to_contain_text('Первая попытка')
            page.get_by_role('button',name='К главе',exact=True).click()
            assert page.url==chapter+'#n'+str(n)
            opt.click()
            assert not errors,errors
        print(width,level,len(keys),'OK',flush=True)
    ctx.close()


if __name__=='__main__':
    target=nullcontext(PUBLIC) if os.getenv('EGE_BOOK_LIVE')=='1' else server()
    with target as host, sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for w in (360,320,1280):
            check(browser,host,w)
        browser.close()
