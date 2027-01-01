"""Follow the primary study action, independently of the original exam-mode tests."""
import os
from playwright.sync_api import sync_playwright,expect
from practice import server, fit


def check(browser, host, width):
    context=browser.new_context(viewport={'width': width,'height':800},reduced_motion='reduce')
    context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(host+'/') else r.abort())
    p=context.new_page()
    p.set_default_timeout(4800)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(host+'/ege-baza/index.html#map')
    expect(p.locator('[data-exam-position] .study-steps')).to_have_count(21)
    expect(p.locator('[data-exam-position] .exam-start')).to_have_count(21)
    fit(p)
    hrefs=[]
    for number in range(1,22):
        p.goto(host+'/ege-baza/index.html#task?pos='+str(number))
        cards=p.locator(f'[data-exam-task="{number}"] [data-journey-item]')
        cards.first.wait_for()
        assert cards.count()==cards.locator('a.study-steps').count()
        hrefs.extend(cards.locator('a.study-steps').evaluate_all('(links)=>links.map(a=>a.href)'))
        fit(p)
    assert len(set(hrefs))==113 and len(hrefs)==113,len(hrefs)
    for level,count in [('base',21),('profile',19)]:
        for i in range(1,count+1):
            p.goto(host+'/books/ege/'+level+'.html#n'+str(i))
            chapter=p.locator(f'#n{i}')
            if level=='base':
                a=chapter.locator('.links a').first
                assert 'по шагам' in a.inner_text(),(level,i,a.inner_text())
            else:
                a=chapter.locator('a.button')
                expect(a).to_have_count(1)
                expect(a).to_be_visible()
                expect(a).to_have_text(('Открыть лабораторию №' if i==19 else 'Решать №')+str(i))
                if i in (13,19):
                    # The dedicated lesson and lab are now primary. Their step-by-step
                    # exercises must still be reachable through the secondary menu.
                    a.click()
                    p.wait_for_url(host+f'/books/ege/profile-{i}.html')
                    expect(p.locator('#answer' if i==13 else '[data-stage="0"] .task')).to_be_visible()
                    fit(p)
                    p.go_back()
                    menu=chapter.locator('details.more-formats')
                    a=menu.locator('a.second-try')
                    expect(a).not_to_be_visible()
                    menu.get_by_text('Ещё форматы',exact=True).click()
                    expect(a).to_be_visible()
                    expect(a).to_contain_text(f'№{i} по шагам')
                expect(a).to_have_attribute('data-n',str(i))
                if i>=13:
                    expect(a).to_have_attribute('href',f'second-try.html#p{i}')
                else:
                    assert '?guide=steps#lesson/' in a.get_attribute('href')
            a.click()
            if level=='base':
                if i==12:
                    expect(p.locator('[data-construct=yes]')).to_be_visible()
                    p.locator('[data-construct=yes]').click()
                expect(p.locator('#stepAnswerForm')).to_be_visible()
                expect(p.locator('#answerForm')).not_to_be_visible()
                expect(p.locator('#new')).to_be_visible()
            elif i<=12:
                expect(p.locator('#current-step')).to_contain_text('Шаг 1')
                expect(p.locator('[data-ege-book] a')).to_have_attribute('href',f'/books/ege/profile.html#try{i}')
            else:
                expect(p.locator('#guided .metrics')).to_contain_text('Шаг 1')
                expect(p.locator('#panel')).not_to_be_visible()
            fit(p)
            print(width, level, i, 'OK', flush=True)
    assert not errors,errors
    context.close()


if __name__=='__main__':
    with server() as host,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for width in [320,1280]:
            check(browser,host,width)
        browser.close()
        print('BOOK_ENTRY_STEPS OK')
