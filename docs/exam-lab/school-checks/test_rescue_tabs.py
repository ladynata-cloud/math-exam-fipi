"""Exercise real learner controls with multiple tabs and the original storage format."""
import os
from pathlib import Path
import sys
from zipfile import ZipFile
from playwright.sync_api import expect, sync_playwright


def check(browser, content, use_locks=True):
    ctx = browser.new_context()
    ctx.route('**/*', lambda route: route.abort())
    ctx.route('https://rescue.test/exam-lab/rescue.html?**',
              lambda route: route.fulfill(body=content, content_type='text/html'))
    if not use_locks:
        ctx.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
    errors = []
    def new(url, stale=False):
        page = ctx.new_page()
        page.on('pageerror', lambda err: errors.append(str(err)))
        if stale:
            # Simulate an inactive tab which has not yet received the storage event.
            page.add_init_script("addEventListener('storage',e=>e.stopImmediatePropagation(),true)")
        page.goto('https://rescue.test/exam-lab/rescue.html?' + url)
        return page
    def settle(page):
        page.wait_for_function('()=>pendingSaves.size===0')
    def saved(page, scope):
        return page.evaluate("(scope)=>JSON.parse(localStorage.getItem(storage))[scope]", scope)
    for vector in (True, False):
        args = ('attempt=stale-vector#lesson' if vector else 'probe=2&attempt=stale-gap#gapPanel')
        first, stale = new(args), new(args, stale=True)
        settle(stale)
        idea, answer, submit = ('#idea','#answer','#check') if vector else ('#gapIdea','#gapValue','#gapSubmit')
        correct = '5' if vector else '-4'
        first.locator(idea).fill('Мой первоначальный ход')
        first.locator(answer).fill(correct)
        first.locator(submit).click()
        settle(first)
        scope = 'lesson' if vector else 'probe2'
        get_part = lambda p: p if vector else p['parts']['entry']
        winner = get_part(saved(first, scope))
        assert winner['done'] and winner['tries']==1 and winner['first']==correct
        stale.locator(answer).fill('17')
        settle(stale)
        first.reload()
        assert get_part(saved(first, scope))==winner
        if vector:
            expect(first.locator('#answer')).to_be_disabled()
            expect(first.locator('#idea')).to_have_value('Мой первоначальный ход')
        else:
            expect(first.locator('#gapForm')).to_be_hidden()
            expect(first.locator('#gapIdea')).to_have_value('Мой первоначальный ход')
        # A genuinely new attempt still starts with editable, empty fields.
        address = first.locator('#fresh' if vector else '#gapShare').get_attribute('href')
        fresh = new(address.split('?',1)[1])
        expect(fresh.locator(answer)).to_be_editable()
        expect(fresh.locator(answer)).to_have_value('')
        fresh.close()
        first.close()
        stale.close()
    # Different diagnostics share a storage envelope but must retain their own work.
    one = new('probe=1&attempt=collection#gapPanel')
    two = new('probe=2&attempt=collection#gapPanel')
    for page, value in ((one,'105'),(two,'-4')):
        page.locator('#gapIdea').fill('Наблюдение для ' + value)
        page.locator('#gapValue').fill(value)
    two.locator('#gapSubmit').click()
    one.locator('#gapSubmit').click()
    settle(one)
    assert saved(one,'probe2')['parts']['entry']['done']
    assert saved(one,'probe1')['parts']['entry']['first']=='105'
    assert saved(one,'probe1')['parts']['entry']['done']
    assert saved(one,'probe2')['parts']['entry']['idea']=='Наблюдение для -4'
    one.close();two.close()
    # Both numbered questions are confirmed before either renderer sees its peer's write.
    for index in range(5):
        first = new(f'probe=1&attempt=same-time-{index}#gapPanel')
        second = new(f'probe=2&attempt=same-time-{index}#gapPanel')
        for tab, value in ((first,'105'),(second,'-4')):
            tab.locator('#gapIdea').fill('Собственное наблюдение для '+value)
            tab.locator('#gapValue').fill(value)
            settle(tab)
        due = first.evaluate('Date.now()+180')
        for tab in (first,second):
            tab.evaluate("(t)=>setTimeout(()=>document.querySelector('#gapSubmit').click(),t-Date.now())",due)
        for tab in (first,second):
            expect(tab.locator('#gapForm')).to_be_hidden()
            settle(tab)
        for tab in (first,second):
            for key,value in (('probe1','105'),('probe2','-4')):
                tab.wait_for_function("""([key,value])=>{
                   const part=JSON.parse(localStorage.getItem(storage))[key]?.parts?.entry;
                   return part?.done && part.first===value && part.tries===1;
                }""",arg=[key,value])
            tab.reload()
            expect(tab.locator('#gapForm')).to_be_hidden()
            tab.close()
    # Two different review dates from one topic keep both work and each tab's view.
    first = new('probe=2&attempt=two-dates#gapPanel')
    first.locator('#gapValue').fill('-4');first.locator('#gapSubmit').click()
    first.locator('#gapNext').click()
    first.locator('#gapValue').fill('5');first.locator('#gapSubmit').click()
    settle(first)
    third = new('probe=2&attempt=two-dates#gapPanel')
    first.locator('#gapReviews button').nth(0).click()
    first.locator('#gapIdea').fill('Горизонтальный шаг первого дня')
    settle(first)
    third.locator('#gapReviews button').nth(1).click()
    settle(third)
    expect(first.locator('#gapPhase')).to_have_text('Через 1 день')
    expect(first.locator('#gapIdea')).to_have_value('Горизонтальный шаг первого дня')
    third.locator('#gapIdea').fill('Конечная координата третьего дня')
    first.locator('#gapValue').fill('5');first.locator('#gapSubmit').click()
    third.locator('#gapValue').fill('-4');third.locator('#gapSubmit').click()
    settle(first);settle(third)
    for page, phase, idea in ((first,'Через 1 день','Горизонтальный шаг первого дня'),
                              (third,'Через 3 дня','Конечная координата третьего дня')):
        page.reload()
        expect(page.locator('#gapPhase')).to_have_text(phase)
        expect(page.locator('#gapIdea')).to_have_value(idea)
        expect(page.locator('#gapForm')).to_be_hidden()
    parts=saved(first,'probe2')['parts']
    assert parts['d1']['first']=='5' and parts['d3']['first']=='-4'
    assert parts['d1']['tries']==parts['d3']['tries']==1
    first.close();third.close()
    # Historical solutions have no journal or completion date.
    old = new('attempt=legacy#lesson')
    settle(old)
    old.evaluate("""()=>localStorage.setItem(storage,JSON.stringify({lesson:{
     idea:'Старая запись',raw:'5',first:'5',tries:1,done:true,solo:true,fixed:[]}}))""")
    old.reload()
    expect(old.locator('#idea')).to_have_value('Старая запись')
    expect(old.locator('#answer')).to_be_disabled()
    assert 'completedDay' not in saved(old,'lesson')
    old.close()
    if use_locks:
        # Hold the storage lock, submit, then close the writing tab before it can commit.
        locker, pupil = new('attempt=interruption#lesson'), new('attempt=interruption#lesson')
        settle(pupil)
        locker.evaluate("""()=>{navigator.locks.request(storage,()=>new Promise(resolve=>{
          window.releaseWriteLock=resolve;
        }));}""")
        locker.wait_for_function('()=>typeof window.releaseWriteLock==="function"')
        pupil.locator('#idea').fill('Ход до закрытия вкладки')
        pupil.locator('#answer').fill('5')
        pupil.locator('#check').click()
        expect(pupil.locator('#answer')).to_be_disabled()
        pupil.close()
        resumed = new('attempt=interruption#lesson')
        expect(resumed.locator('#idea')).to_have_value('Ход до закрытия вкладки')
        expect(resumed.locator('#answer')).to_be_disabled()
        locker.evaluate('()=>window.releaseWriteLock()')
        settle(resumed)
        recovered = saved(resumed, 'lesson')
        assert recovered['done'] and recovered['first']=='5' and recovered['tries']==1
        assert not resumed.evaluate("()=>Object.keys(localStorage).some(k=>k.startsWith(storage+'.pending.'))")
        resumed.close();locker.close()
        # Both tabs submit the same numeric answer under a held lock. Keep the
        # first pupil's recorded reason even if the second tab then opens the key.
        one = new('attempt=simultaneous#lesson')
        two = new('attempt=simultaneous#lesson', stale=True)
        settle(one)
        settle(two)
        one.evaluate("""()=>{navigator.locks.request(storage,()=>new Promise(resolve=>{
          window.releaseWriteLock=resolve;
        }));}""")
        one.wait_for_function('()=>typeof window.releaseWriteLock==="function"')
        for page, idea in ((one,'Первый ход до блокировки'),(two,'Конкурирующий ход')):
            page.locator('#idea').fill(idea)
            page.locator('#answer').fill('5')
            page.locator('#check').click()
        two.get_by_text('Репетитору и для доски', exact=True).click()
        two.locator('#keyBtn').click()
        one.evaluate('()=>window.releaseWriteLock()')
        settle(one)
        settle(two)
        winner = saved(one, 'lesson')
        assert winner['idea']=='Первый ход до блокировки' and winner['first']=='5'
        assert winner['tries']==1 and winner['done'] and winner['solo']
    assert not errors, errors
    ctx.close()

def check_private(browser,content):
    ctx=browser.new_context()
    ctx.route('**/*',lambda route:route.fulfill(body=content,content_type='text/html'))
    ctx.add_init_script("""Object.defineProperty(navigator,'locks',{value:undefined});
        Object.defineProperty(window,'indexedDB',{value:undefined})""")
    a,b=ctx.new_page(),ctx.new_page()
    for tab,topic,value in ((a,1,'105'),(b,2,'-4')):
        tab.goto(f'https://rescue.test/exam-lab/rescue.html?probe={topic}&attempt=private#gapPanel')
        expect(tab.locator('#saveMode')).to_contain_text('только в этой вкладке')
        tab.locator('#gapIdea').fill('Первый ход номера '+str(topic))
        tab.locator('#gapValue').fill(value)
        tab.locator('#gapSubmit').click()
        expect(tab.locator('#gapForm')).to_be_hidden()
    for tab,topic,value in ((a,1,'105'),(b,2,'-4')):
        tab.reload()
        expect(tab.locator('#gapForm')).to_be_hidden()
        assert tab.evaluate("(k)=>JSON.parse(sessionStorage.getItem(storage))[k].parts.entry.first",'probe'+str(topic))==value
        assert tab.evaluate("()=>localStorage.getItem(storage)") is None
    with b.expect_popup() as opened:
        b.evaluate("window.open(location.href,'_blank')")
    pupil=opened.value
    expect(pupil.locator('#saveMode')).to_contain_text('только в этой вкладке')
    expect(pupil.locator('#gapForm')).to_be_visible()
    assert not pupil.evaluate("Object.values(sessionStorage).some(v=>v.includes('Первый ход номера 2'))")
    pupil.close()
    expect(b.locator('#gapForm')).to_be_hidden()
    assert b.evaluate("JSON.parse(sessionStorage.getItem(storage)).probe2.parts.entry.idea")=='Первый ход номера 2'
    ctx.close()
    ctx=browser.new_context()
    ctx.route('**/*',lambda route:route.fulfill(body=content,content_type='text/html'))
    ctx.add_init_script("""for(const key of ['localStorage','sessionStorage'])
        Object.defineProperty(window,key,{get(){throw Error('blocked')}})""")
    page=ctx.new_page()
    page.goto('https://rescue.test/exam-lab/rescue.html?attempt=memory#lesson')
    expect(page.locator('#saveMode')).to_contain_text('Перед закрытием или обновлением страницы')
    page.locator('#answer').fill('5')
    page.locator('#check').click()
    expect(page.locator('#answer')).to_be_disabled()
    ctx.close()


if __name__=='__main__':
    html = Path(sys.argv[1]).resolve()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'), args=['--no-sandbox'])
        check(browser, html.read_bytes())
        check(browser, html.read_bytes(), use_locks=False)
        check_private(browser, html.read_bytes())
        if len(sys.argv)>2:
            with ZipFile(sys.argv[2]) as bundle:
                check(browser, bundle.read('rescue.html'))
                check_private(browser, bundle.read('rescue.html'))
        browser.close()
    print('RESCUE_TWO_TABS_OK: active and stale tabs, simultaneous topics, independent review dates, isolated-tab fallback, new attempts, legacy records and closure during a pending save.')
