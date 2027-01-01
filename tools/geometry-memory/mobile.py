"""Exercise the course on the assembled site. Usage and optional browsers in README.md."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SIZES = [(320, 568), (360, 740), (390, 844), (412, 915), (844, 390), (1280, 800)]
base = os.environ.get('COURSE_ORIGIN', '').rstrip('/')
evidence = os.environ.get('GEOMETRY_SCREENSHOTS')


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, *args):
        pass

    def copyfile(self, *args):
        try:
            super().copyfile(*args)
        except (BrokenPipeError, ConnectionResetError):
            pass  # normal on dismissing a playing video


def verify(browser, engine, width, height):
    touch = width < 1000
    page = browser.new_page(viewport={'width':width, 'height':height}, has_touch=touch, is_mobile=touch)
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    course = base + '/geometry-memory/'
    def click(selector):
        target = page.locator(selector).first
        target.tap() if touch else target.click()

    def act(action, value=None):
        click(f'[data-do="{action}"]'+('' if value is None else f'[data-v="{value}"]'))

    def check(stage):
        page.evaluate('document.fonts.ready')
        page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
        dims = page.evaluate("""() => {
            const doc=document.documentElement,d=document.querySelector('dialog[open]')
            return [doc.clientWidth,doc.scrollWidth,d?.clientWidth||0,d?.scrollWidth||0]
        }""")
        if dims[1]>dims[0]+1:
            print(page.evaluate("""[...document.querySelectorAll('body *')].filter(x=>x.getBoundingClientRect().right>document.documentElement.clientWidth+1).slice(0,10).map(x=>[x.id,x.className,x.tagName,x.getBoundingClientRect().right])"""))
        assert dims[1] <= dims[0]+1 and dims[3] <= dims[2]+1, (engine, width, stage, dims)
        assert not errors, (stage, errors)
        if evidence:
            Path(evidence).mkdir(exist_ok=True,parents=True)
            page.screenshot(path=str(Path(evidence)/f'{engine}-{width}-{stage}.png'),animations='disabled')

    if width in (320,390,1280):
        for source, track in [('geometry-course','p'),('stereo-course','s')]:
            page.goto(base+'/'+source+'/',wait_until='domcontentloaded')
            selector = ('.hero ' if track=='p' else '.stereo-hero ')+f'a[href="/geometry-memory/?track={track}"]'
            page.wait_for_selector(selector)
            check(source)
            click(selector)
            page.wait_for_selector('.sheet')
            assert page.locator('.picker .selected').get_attribute('data-v') == track
            assert page.locator('#backCourse').get_attribute('href') == '/'+source+'/'
            check('start-'+track)
        page.goto(base+'/#geometriya',wait_until='domcontentloaded')
        click('#geometriya a[href="/geometry-memory/"]')
        page.wait_for_function('document.querySelector(".sheet") || [...document.querySelectorAll("iframe")].some(frame=>frame.src.includes("/geometry-memory/"))')
        if not page.locator('.sheet').count():
            page.frame_locator('iframe[src*="/geometry-memory/"]').locator('.sheet').wait_for()
        page.goto(base+'/courses/',wait_until='domcontentloaded')
        assert page.locator('a[href^="/geometry-memory/?track="]').count() >= 2
    page.goto(course+'?topic=core-18')
    check('question')
    if width<=412:
        y=page.locator('[data-do="reveal"]').bounding_box()
        assert y['y']+y['height']<=height, (engine,width,y)
    act('reveal')
    check('answer')
    assert page.locator('.diagram').bounding_box()['y'] < height
    act('model')
    check('model')
    before=page.locator('#scene').inner_html()
    slider=page.locator('#yaw')
    slider.scroll_into_view_if_needed()
    slider.click(position={'x':15,'y':12})
    assert page.locator('#scene').inner_html()!=before
    act('select3')
    act('reset3')
    act('close')
    act('video')
    page.wait_for_function('document.getElementById("movie").currentTime>0.05 || !document.getElementById("fallback").hidden')
    fallback=page.locator('#fallback').is_visible()
    assert not fallback or engine=='webkit', (width, 'unexpected playback fallback')
    initial=page.locator('#nowSpeaking').text_content()
    act('cue','2')
    if not fallback:
        page.wait_for_function('s=>document.getElementById("nowSpeaking").textContent!==s',arg=initial)
    else:
        assert page.locator('#fallback .diagram').count()==1
    check('video')
    act('close')
    act('practice','yes')
    check('exercise')
    assert page.locator('.sheet svg.diagram').count()==0
    click('.memory-sketch summary')
    page.locator('.memory-sketch svg.diagram').wait_for(state='visible')
    check('sketch')
    click('.memory-sketch summary')
    page.locator('.memory-sketch svg.diagram').wait_for(state='detached')
    page.fill('#number','60')
    act('nudge')
    assert 'наклонной' in page.locator('#nudge').inner_text()
    check('hint')
    act('close')
    assert page.input_value('#number')=='60'
    click('#practice [type=submit]')
    assert '30' in page.locator('.banner.bad').inner_text()
    check('mistake')
    act('next')
    act('reveal')
    act('practice','yes')
    assert '20' in page.locator('.question h2').inner_text()
    page.fill('#number','10,0')
    click('#practice [type=submit]')
    assert page.locator('.banner.good').count()
    act('next')
    assert page.locator('section.empty').count()
    act('nav','topics')
    click('#bookPicker summary')
    page.select_option('#book',label='Атанасян · 10–11 классы')
    page.select_option('#point',index=19)
    assert page.locator('#match [data-v="core-19"]').count()
    check('book')
    click('#match [data-do="detail"][data-v="core-19"]')
    check('notes')
    act('close')
    click('#bookPicker summary')
    page.fill('#find','биссектрис')
    assert page.locator('.topics .item').count()>=2
    check('search')
    act('nav','progress')
    check('progress')
    act('nav','test')
    act('launch')
    for _ in range(5):
        act('unknown')
    assert 'Верно 0 из 5' in page.locator('.testBox').inner_text()
    check('test')
    act('newTest')
    act('methods')
    act('beginMethods','p')
    act('methodSelect')
    check('method')
    act('methodNext')
    page.goto(course+'?topic=ninth-03')
    act('reveal')
    act('practice','yes')
    act('choose','Да')
    assert page.locator('.banner.good').count()
    act('next')
    assert page.locator('#backCourse').get_attribute('href')=='/geometry-course/'
    assert not errors, errors
    print(engine, width, height, 'PASS', 'step fallback' if fallback else 'MP4 + captions',flush=True)
    page.context.close()


if __name__=='__main__':
    if not base:
        srv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
        threading.Thread(target=srv.serve_forever,daemon=True).start()
        base=f'http://127.0.0.1:{srv.server_port}'
    with sync_playwright() as pw:
        for name in sys.argv[1:] or ['chromium']:
            engine=getattr(pw,name)
            browser=engine.launch(executable_path=os.getenv(name.upper()+'_PATH') or engine.executable_path)
            for w,h in SIZES:
                if not os.getenv('VIEWPORT') or str(w) in os.getenv('VIEWPORT').split(','):
                    verify(browser,name,w,h)
            browser.close()
