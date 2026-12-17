"""Book practice. Numerical oracles, 21 written samples, return to A/B and blocked storage."""
import os
from playwright.sync_api import sync_playwright, expect
from practice import server, fit

answers = {
    'b8': ['42', '31', '421'], 'b9': ['2', '10', '4,86'],
    'b14': ['1,54', '1.75', '0,3'], 'p5': [',6', '0.30', '0,4'],
    'p8': ['7', '8,5', '-7']
}
lines = {'p13': [0,4,5], 'p14': [0,5,6], 'p15': [0,3,4], 'p16': [0,3,5],
         'p17': [0,3,4], 'p18': [0,4,6], 'p19': [0,4,5]}
pages = dict(zip([*answers, *lines],[31,34,53,26,35,55,58,64,68,72,77,82]))


def test(b, host, width, blocked):
    ctx = b.new_context(viewport={'width': width, 'height': 750},reduced_motion='reduce')
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(host+'/') else r.abort())
    if blocked:
        ctx.add_init_script("Object.defineProperty(window,'sessionStorage',{get(){throw Error('blocked')}})")
    p = ctx.new_page()
    p.set_default_timeout(5100)
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    nav = host+'/books/ege/'
    tabs = p.locator('#tabs button')
    feed = p.locator('.feedback')
    field = p.locator('#answer')
    review = p.locator('.solution')
    for key, page in pages.items():
        chapter = ('base' if key.startswith('b') else 'profile')+'.html'
        origin = 'b' if width in (320,768) else 'a'
        start = nav+chapter+'#practice-'+origin+'-'+key[1:]
        p.goto(start)
        anchor = p.locator('#work a.second-try')
        expect(anchor).to_be_visible()
        assert anchor.get_attribute('href').endswith('second-try.html?from='+origin+'#'+key)
        p.locator('#work-value').fill('381')
        anchor.click()
        expect(p.locator('#back')).to_have_attribute('href', start[len(nav):])
        expect(p.locator('#book')).to_have_attribute('href','../kurs-molodogo-egeshnika-'+
            ('baza' if key.startswith('b') else 'profil')+'.pdf#page='+str(page))
        if blocked:
            expect(p.locator('#storage')).to_contain_text('отключено')
        found = []
        for i in range(3):
            tabs.nth(i).click()
            expect(review).to_have_count(0)
            fit(p)
            if key in answers:
                for v in (['', '224','5','2 4'] if key=='b8' else ['', '1/3', '1e0', 'NaN','1.2.3']):
                    field.fill(v)
                    field.press('Enter')
                    expect(feed).not_to_be_empty()
                    expect(review).to_have_count(0)
                bad = '1' if key=='b8' else '99999'
                field.fill(bad)
                field.press('Enter')
                expect(feed).to_have_class('feedback bad')
                expect(review).to_have_count(0)
                if i==0:
                    p.get_by_role('button',name='Подсказка',exact=True).click()
                    expect(p.locator('#panel .hint')).not_to_be_empty()
                    if not blocked:
                        p.reload()
                        expect(field).to_have_value(bad)
                ans=answers[key][i]
                field.fill(ans.lstrip('-'))
                if ans.startswith('-'):
                    p.get_by_role('button',name='Сменить знак').click()
                field.press('Enter')
                expect(feed).to_contain_text('После помощи' if not i else 'После исправления')
                expect(review).to_be_visible()
                fit(p)
                field.fill('')
                expect(review).to_have_count(0)
                expect(feed).to_be_empty()
                expect(tabs.nth(i)).not_to_contain_text('Верно')
            else:
                choices = p.locator('.pick')
                count=choices.count()
                # Answer only through visible line controls. No dependency on sample order.
                for j in range(count):
                    choices.nth(j).click()
                    if review.count():
                        assert 'верно' in feed.text_content()
                        found.append((j+1)%count)
                        expect(review.locator('li')).to_have_count(3)
                        fit(p)
                        break
                else:
                    raise AssertionError((key,i))
        if key in lines:
            assert sorted(found)==lines[key],(key,found)
        p.locator('#return').click()
        p.wait_for_url(start)
        expect(p.locator('#work-value')).to_have_value('381')
        fit(p)
    with b.new_context() as private:
        private.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}})")
        private.route('**/*',lambda r:r.continue_() if r.request.url.startswith(host+'/') else r.abort())
        home=private.new_page()
        home.goto(nav+'base.html#practice-a-9')
        home.locator('#work-value').fill('7151')
        with private.expect_page() as fresh:
            home.locator('#work .second-try').click()
        second=fresh.value
        expect(second.locator('#keep')).to_be_visible()
        expect(second.locator('#topic')).to_contain_text('озера')
        second.close()
        expect(home.locator('#work-value')).to_have_value('7151')
    assert not errors, errors
    ctx.close()
    print(width, 'storage off' if blocked else 'session', 'OK',flush=True)


if __name__=='__main__':
    with server() as host, sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for w in [320,360,768,1280]:
            test(browser,host,w,w==768)
        browser.close()
