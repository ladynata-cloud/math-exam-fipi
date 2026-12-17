"""Browser regression for the book exercises. Run alongside guides.py on the PR.

Uses the supplied task banks only as UI fixtures; mathematical review is separate.
Set CHROMIUM to the browser binary if Playwright was installed without it.
"""
from contextlib import contextmanager
from functools import partial
from http.server import ThreadingHTTPServer
import json
import os
from threading import Thread

from playwright.sync_api import sync_playwright, expect
from routes import Handler, ROOT


@contextmanager
def server():
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT))) as http:
        Thread(target=http.serve_forever, daemon=True).start()
        try:
            yield 'http://127.0.0.1:' + str(http.server_port)
        finally:
            http.shutdown()


def fit(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), page.url


def check_answer(page, value):
    field = page.locator('#work-value')
    field.fill(value)
    field.press('Enter')


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def exercise(page, url, level, n, bank, row, blocked):
    page.goto(url + (f'#practice-b-{n}' if bank else f'#try{n}'))
    chapter = page.locator(f'#n{n}')
    work = page.locator('#work')
    expect(work).to_be_visible()
    label = f'№{n} · {"Б" if bank else "А"} · Первая попытка'
    expect(work.locator('.kicker')).to_have_text(label)
    expect(work.locator('.problem')).not_to_be_empty()
    expect(work.locator('a[data-book]')).to_have_attribute('href', chapter.locator('a[data-book]').get_attribute('href'))
    expect(work.locator('a.study')).to_have_attribute('href', chapter.locator('a.study').get_attribute('href'))
    if (level,n) in [('profile',19),('base',20)]:
        expect(work.locator('.lab-link')).to_have_attribute('href', f'{level}-{n}.html')
    fit(page)
    check_answer(page, row[2])
    expect(work.locator('#work-feedback')).to_have_text(row[3])
    expect(page.locator('#work-next')).to_have_count(0)
    page.locator('#work-repair').click()
    repair = page.locator('#repair-value')
    repair.fill(row[5])
    repair.press('Enter')
    button(page, 'К моей попытке').click()
    expect(page.locator('#work-value')).to_have_value(row[2])
    if n==1:
        # Changing the variant must not reset the draft.
        work.locator('.other-bank').click()
        work.locator('.other-bank').click()
        expect(page.locator('#work-value')).to_have_value(row[2])
        if not blocked:
            page.reload()
            expect(page.locator('#work-value')).to_have_value(row[2])
        else:
            expect(page.locator('#work .storage')).to_contain_text('недоступно')
    check_answer(page, row[1])
    expect(work.locator('#work-feedback')).to_contain_text('с помощью')
    page.locator('#work-next').click()
    expect(work.locator('.kicker')).to_contain_text('Другая задача')
    expect(page.locator('#work-value')).to_have_value('')
    expect(work.locator('.comparison')).to_be_empty()
    if n==2:
        page.locator('#work-show').click()
    check_answer(page, row[9])
    if n==2:
        expect(work.locator('#work-feedback')).to_contain_text('после разбора')
    else:
        expect(work.locator('#work-feedback')).to_contain_text('без подсказки')
        page.locator('#work-compare').click()
    button(page, 'Всё обосновал').click()
    expect(work.locator('.comparison')).to_contain_text('Повторение с')
    button(page, 'Потренироваться сейчас').click()
    check_answer(page, row[13])
    expect(work.locator('.comparison')).to_contain_text('Досрочная попытка не засчитана')
    button(page, 'К главе').click()
    expect(work).to_be_hidden()
    assert page.url.endswith(f'#n{n}')
    chapter.locator('[data-try]').click()
    expect(work.locator('.kicker')).to_contain_text('Повторение')
    fit(page)
    button(page, 'К главе').click()


def profile_dialogs(page, url):
    page.goto(url+'#try14')
    work=page.locator('#work')
    button(work,'В тетрадь №14').click()
    paper=page.frame_locator('#paper30 iframe')
    expect(paper.locator('#title')).to_contain_text('14.1')
    expect(paper.locator('#select option')).to_have_count(30)
    expect(paper.locator('#source a')).to_have_attribute('href', '../kurs-molodogo-egeshnika-profil.pdf#page=61')
    paper.locator('#answer').fill('777')
    paper.locator('#help').click()
    paper.locator('#back').click()
    expect(paper.locator('#answer')).to_have_value('777')
    assert paper.locator('html').evaluate('el=>el.scrollWidth<=innerWidth')
    page.locator('#paper30 form button').click()
    expect(page.locator('#paper30')).not_to_be_visible()
    button(work,'В тетрадь №14').click()
    expect(paper.locator('#answer')).to_have_value('777')
    paper.locator('#answer').press('Escape')
    expect(page.locator('#paper30')).not_to_be_visible()
    button(work,'Ещё №14').click()
    more=page.frame_locator('#extra iframe')
    expect(more.locator('#jump')).to_have_value('14')
    expect(more.locator('#jump option')).to_have_count(19)
    expect(more.locator('#task-text')).not_to_be_empty()
    assert more.locator('html').evaluate('el=>el.scrollWidth<=innerWidth')
    page.locator('#extra form button').click()
    page.goto(url+'#try19')
    button(work,'В тетрадь №19').click()
    expect(paper.locator('#title')).to_contain_text('19.1')
    assert paper.locator('html').evaluate('el=>el.scrollWidth<=innerWidth')
    page.locator('#paper30 form button').click()
    button(work,'Ещё №19').click()
    expect(more.locator('#jump')).to_have_value('19')
    assert more.locator('html').evaluate('el=>el.scrollWidth<=innerWidth')
    page.locator('#extra form button').click()
    fit(page)


def run(browser, site, width, blocked):
    ctx=browser.new_context(viewport={'width':width,'height':780}, locale='ru-RU', service_workers='block')
    ctx.add_init_script('''{
       const realNow=Date.now;
       Date.now=()=>realNow()+(window.practiceDays||0)*86400000;
    }''')
    if blocked:
        ctx.add_init_script('''Object.defineProperty(window,'localStorage',{
            get(){throw new DOMException('Blocked for test','SecurityError');}
        });''')
    page=ctx.new_page()
    page.set_default_timeout(5000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(site+'/') else r.abort())
    count=0
    requested=[]
    page.on('request',lambda req:requested.append(req.url))
    for level,limit in [('base',21),('profile',19)]:
        url=site+f'/books/ege/{level}.html'
        page.goto(url)
        expect(page.locator('[data-try]')).to_have_count(limit)
        for bank,element in enumerate(['chapter-questions','chapter-b']):
            records=json.loads(page.locator('#'+element).text_content())
            assert len(records)==limit
            for n,row in enumerate(records,1):
                if width!=360 and n not in (1,2,limit,limit-1):
                    continue
                if width==360 and blocked and n not in (1,limit):
                    continue
                exercise(page,url,level,n,bank,row,blocked)
                count+=1
        if not blocked:
            page.goto(url+'#practice-a-1')
            page.evaluate('window.practiceDays=4')
            button(page,'К главе').click()
            page.locator('#n1 [data-try]').click()
            expect(page.locator('#work-value')).to_have_value('')
            expect(page.locator('#work')).to_contain_text('досрочно')
            check_answer(page,json.loads(page.locator('#chapter-questions').text_content())[0][13])
            expect(page.locator('#n1 .result-label')).to_contain_text('знакомая задача')
            page.evaluate('window.practiceDays=0')
        if level=='profile':
            assert not any(s in target for target in requested for s in ('/profile-notebook.html', '/profile-extra.html'))
            expect(page.locator('dialog iframe')).to_have_count(0)
            profile_dialogs(page,url)
            for resource in ['profile-extra.html','profile-notebook.html']:
                assert sum(x.endswith('/'+resource) for x in requested)==1

            page.goto(url+'#square')
            expect(page.locator('#work')).to_be_hidden()
            expect(page.locator('#calc')).to_be_visible()
            for val,part in [('9991','Разность'),('9400','уголка'),('9409','Верно')]:
                page.locator('#value').fill(val)
                page.locator('#value').press('Enter')
                expect(page.locator('#feedback')).to_contain_text(part)
            page.locator('#fresh').click()
            page.locator('#value').fill('39204')
            page.locator('#value').press('Enter')
            expect(page.locator('#feedback')).to_contain_text('Верно')
            if blocked:
                page.goto(site+'/books/ege/profile-extra.html?m=12')
                expect(page.locator('#jump')).to_have_value('12')
                expect(page.locator('#stateinfo')).to_contain_text('только до закрытия')
                expect(page.locator('#return-to-guide')).to_be_visible()
                page.goto(site+'/books/ege/profile-notebook.html#19.2')
                expect(page.locator('#title')).to_contain_text('19.2')
                expect(page.locator('#save')).to_contain_text('недоступно')
                expect(page.locator('#return-to-guide')).to_be_visible()

        assert not errors, errors
    ctx.close()
    print(f'width={width}, storage blocked={blocked}, exercises={count}, dialogs OK', flush=True)


if __name__=='__main__':
    with server() as site, sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        for width,blocked in [(320,False),(360,False),(768,False),(1280,False),(360,True)]:
            run(browser,site,width,blocked)
        browser.close()
