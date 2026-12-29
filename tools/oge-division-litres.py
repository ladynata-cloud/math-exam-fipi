"""Check division steps and honest credit in local Chromium. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH to override the browser."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
from urllib.parse import urlsplit
root=Path(__file__).resolve().parents[1]
def run(browser,w,name):
    ctx=browser.new_context(viewport={'width':w,'height':800},is_mobile=w<500,has_touch=w<500)
    p=ctx.new_page()
    def route(r):
        f=root/urlsplit(r.request.url).path[1:]
        if f.is_file() and root in f.resolve().parents:r.fulfill(path=f)
        else:r.abort()
    p.route('**/*',route)
    p.set_default_timeout(10000)
    p.goto('https://mathexam.space/trainers/oge-basics/multiplication-division/'+name+'.html')
    q=p.locator
    steps=[]
    for i in range(15):
        if q('#nextBtn:visible').count():break
        if q('#commaBtn:visible').count():q('#commaBtn').click()
        if q('#bringBtn:visible').count():q('#bringBtn').click()
        if q('#commaBtn:visible').count():q('#commaBtn').click()
        part=int(q('#partialValue').inner_text());d=int(q('#divisorDisplay').inner_text())
        digit,rem=divmod(part,d);steps.append(digit)
        if not i:p.get_by_text("Нужна помощь?",exact=True).first.click();q("#hint1").click()
        q('#multiples .multiple').nth(digit).click()
        for n in [digit*d,rem]:
            a=q('#answerArea input')
            if n==0:
                for bad in ['', '  ', '0 0','0,0000000001']:
                    a.fill(bad);a.press('Enter')
                    assert q('#feedback.bad.show').count(),(name,w,steps,bad,q('#phaseText').inner_text())
            if not i:
                a.fill(str(n+1));a.press('Enter')
                assert q('#feedback.bad.show').count()
                if not q("#hint2").is_visible():p.get_by_text("Нужна помощь?",exact=True).first.click()
                q("#hint2").click()
                print(q('#taskTitle').inner_text(),q('#feedback').inner_text(),q('#hintStack').inner_text())
            a.fill(str(n));a.press('Enter')
    assert q('#nextBtn:visible').count() and q('#supported').text_content()=='1' and q('#independent').text_content()=='0'
    if 'zero-in' in name:assert 0 in steps
    print(w,name,steps,'ok')
    ctx.close()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
    for w in [360,1366]:
        for name in ['long-division-zero-in-quotient','long-division-one-digit','long-division-two-digit','long-division-with-remainder','decimal-division-natural','long-division-mixed-checkpoint']:
            run(b,w,name)
    b.close()
