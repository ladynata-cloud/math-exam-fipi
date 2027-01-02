"""End-to-end book entrances for #1028. Separate scopes, no account or board."""
from contextlib import nullcontext
from urllib.parse import urlsplit
import json
import os
from playwright.sync_api import sync_playwright, expect
from practice import server, button, check_answer, answers

PUBLIC = 'https://mathexam.space'


def run(browser, host, width):
    ctx = browser.new_context(viewport={'width':width,'height':810}, locale='ru-RU',
                              reduced_motion='reduce', service_workers='block')
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(host+'/') else r.abort())
    page=ctx.new_page()
    page.set_default_timeout(6200)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def fits():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width,page.url)
    for level,total,folder,lab,sample in [('base',21,'ege-baza',20,15),('profile',19,'ege-profil',19,13)]:
        prefix='/books/ege/'+level
        guide=prefix+'.html'
        page.goto(host+'/'+folder+'/')
        for dest in [guide,prefix+'-'+str(lab)+'.html']:
            expect(page.locator('a[href="'+dest+'"]:visible').first).to_be_visible()
        fits()
        page.locator('a[href="'+guide+'"]:visible').first.click()
        expect(page.locator('article')).to_have_count(total)
        rows=json.loads(page.locator('#chapter-questions').text_content())
        page.locator('a[href="#division"]').click()
        for i,c in enumerate('3016'):
            digit=page.locator('#div-digit')
            digit.fill('9')
            digit.press('Enter')
            expect(page.locator('#div-more')).to_be_hidden()
            digit.fill(c)
            digit.press('Enter')
            expect(page.locator('#div-note')).to_contain_text('Верно')
            fits()
            if i<3: page.locator('#div-more').click()
        page.goto(host+guide)
        for n in range(1,total+1):
            row=answers(level,n,0,rows[n-1])
            if level=='profile':
                chapter=page.locator(f'#n{n}')
                menu=chapter.locator('.more-formats')
                expect(menu.locator('summary')).to_have_text('Ещё форматы')
                expect(chapter.locator('a.button')).to_be_visible()
                formats=['extra']+(['notebook'] if n>=13 else [])
                for kind in formats:
                    if not menu.evaluate('d=>d.open'):
                        menu.locator('summary').click()
                    link=f'profile-{kind}.html?task={n}&from=book'
                    menu.locator('a[href="'+link+'"]').click()
                    expect(page).to_have_url(host+'/books/ege/'+link)
                    expect(page.locator('dialog iframe')).to_have_count(0)
                    if kind=='extra':
                        expect(page.locator('#jump')).to_have_value(str(n))
                        expect(page.locator('#task-text')).not_to_be_empty()
                    else:
                        expect(page.locator('#title')).to_contain_text(f'{n}.1')
                        expect(page.locator('#select option')).to_have_count(30)
                    fits()
                    page.locator('#return-to-guide a').first.click()
                    expect(page).to_have_url(host+guide)
                if not menu.evaluate('d=>d.open'):
                    menu.locator('summary').click()
            a=page.locator(f'#n{n} a.study')
            link=a.get_attribute('href')
            p=page.locator(f'#n{n} a[data-book]').get_attribute('href')
            a.click()
            if n==sample:
                expect(page.locator('#answer')).to_be_visible()
                if level=='profile':
                    path=PUBLIC+'/ege-profil/part-two/index.html#lesson/p14-circle-selection'
                else:
                    path=PUBLIC+'/ege-baza/path/index.html#lesson=percent'
                expect(page.locator('a[href="'+path+'"]').first).to_be_attached()
                page.goto(host+path[len(PUBLIC):])
            else:
                page.wait_for_url(host+link)
            more=page.locator('[data-ege-book]')
            expect(more).to_be_visible()
            fits()
            if n==lab:
                go=more.locator('a[href="'+prefix+'-'+str(lab)+'.html"]')
                go.click()
                expect(page.locator('h1').first).to_be_visible()
                expect(page.locator('a[href="'+level+'.html#try'+str(lab)+'"]').first).to_be_attached()
                fits()
                page.go_back()
            more.locator('a[href="'+guide+'#try'+str(n)+'"]').click()
            expect(page.locator('#work')).to_be_visible()
            problem=page.locator('#work .problem')
            def exact_prompt(expected):
                assert problem.text_content()==expected,(level,n,width,problem.text_content(),expected)
                assert not problem.locator('button,input,textarea,[data-bridge-ui]').count()
            exact_prompt(row[0])
            check_answer(page,row[2])
            exact_prompt(row[0])
            expect(page.locator('[data-bridge-ui="1"] > #work-question')).to_be_visible()
            expect(page.locator('#work-feedback')).to_contain_text('Пока неверно.')
            expect(page.locator('#work-feedback')).not_to_contain_text(row[3])
            page.locator('#work-question').click()
            exact_prompt(row[0])
            diagnostic={13:'знаменатель',14:'плоскости',15:'границу',19:'В наборе'}
            if level=='profile' and n in diagnostic:
                expect(page.locator('#work-feedback')).to_contain_text(diagnostic[n])
            else:
                expect(page.locator('#work-feedback')).to_have_text(row[3])
            expect(page.locator('#work-next')).to_have_count(0)
            page.locator('#work-repair').click()
            repair=page.locator('#repair-value')
            repair.fill(str(row[5]))
            repair.press('Enter')
            button(page,'К моей попытке').click()
            expect(page.locator('#work-value')).to_have_value(str(row[2]))
            check_answer(page,str(row[1]))
            expect(page.locator('#work-feedback')).to_contain_text('с помощью')
            page.locator('#work-next').click()
            exact_prompt(row[8])
            check_answer(page,str(row[9]))
            expect(page.locator('#work-feedback')).to_contain_text('без подсказки')
            expect(page.locator('#work a[data-book]')).to_have_attribute('href',p)
            assert urlsplit(p).fragment.startswith('page=')
            fits()
            assert not errors,errors
            print(width,level,n,link,p,'OK',flush=True)
            page.goto(host+guide)
    ctx.close()


if __name__=='__main__':
    target=nullcontext(PUBLIC) if os.getenv('EGE_BOOK_LIVE')=='1' else server()
    with target as site, sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for width in [360,1280]:
            run(browser,site,width)
        browser.close()
