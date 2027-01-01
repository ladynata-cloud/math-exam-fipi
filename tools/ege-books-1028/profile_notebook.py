"""Exercise the first step, exact result, personal checklist and transfer for all 30 tasks."""
from playwright.sync_api import sync_playwright
from practice import server, fit
import os
import json


def run(browser, site, width=390, blocked=False):
    ctx=browser.new_context(viewport={'width':width,'height':866},locale='ru-RU',service_workers='block')
    if blocked:
        ctx.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}})")
    page=ctx.new_page()
    page.set_default_timeout(3000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(site+'/books/ege/profile-notebook.html?task=14&from=book')
    loc=page.locator
    assert '14.1' in loc('#title').inner_text()
    def send(value):
        loc('#answer').fill(value)
        loc('#answer').press('Enter')
    witness={'19.1':';6 10','19.2':';12 16 24 28 40;96 92 88 84 76 72','19.3':';17 19 18'}
    for i,t in enumerate(json.loads(loc('#data').text_content())):
        n=t['n']
        loc('#select').select_option(str(i))
        assert not loc('#paper').count() and not loc('#checklist').count()
        fit(page)
        if 'construction' in t:
            loc('#buildHelp').click()
            assert loc('#construction').inner_text()==t['construction']
        send(t['ans'])
        assert 'Сверьте свой ответ' in loc('#action').inner_text(), (n,errors)
        send(t['expected'] if n in witness else '989')
        assert not loc('#checklist').count()
        if n=='15.5':
            send('(-inf;0) U (0;log3(2)/log3(2)]')
            assert not loc('#checklist').count()
        send(t['expected']+witness.get(n,''))
        assert loc('#checklist input').count()==3, (n,loc('#action').inner_text(),errors)
        fit(page)
        for box in loc('#checklist input').all():
            assert loc('#transfer').is_disabled()
            box.check()
        loc('#transfer').click()
        send('999')
        assert not loc('#explainTransfer').count()
        send('998')
        assert loc('#explainTransfer').is_visible()
        loc('#explainTransfer').click()
        fit(page)
        send(t['va'])
        assert loc('#forward').is_visible(), (n,loc('#action').inner_text(),errors)
        fit(page)
    assert '30 из 30' in loc('#counts').inner_text()
    assert not errors, errors
    ctx.close()


if __name__=='__main__':
    with server() as site, sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        run(browser,site)
        run(browser,site,320,True)
        browser.close()
    print('30 notebooks with and without browser storage OK')
