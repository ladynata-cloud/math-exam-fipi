"""Browser acceptance across the actual MathExam homepage, catalogue and lesson files."""
import argparse
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
from threading import Thread
from urllib.parse import urlparse, parse_qs
from urllib.request import build_opener, ProxyHandler
from urllib.error import HTTPError
import zipfile

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            # A page change can interrupt a previously requested image transfer.
            pass


@contextmanager
def serve(root):
    # Read the candidate worktree without generating files or changing site state.
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(root))) as http:
        thread = Thread(target=http.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{http.server_port}'
        finally:
            http.shutdown()
            thread.join()


def test_in_browser(origin, binary):
    assertions = 0
    def check(value, message):
        nonlocal assertions
        assert value, message
        assertions += 1

    expected_labs = {'first-move.html','profile13.html','profile14.html','profile17.html','oge25.html',
                     'base21.html','rescue.html','strategies.html','tutor.html','help.html'}
    catalogue = origin+'/exam-lab/'
    all_links = set()
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=binary, args=['--no-sandbox'])
        for js, width in [(True,320),(True,1280),(False,390)]:
            context = browser.new_context(java_script_enabled=js,viewport={'width':width,'height':850})
            netloc=urlparse(origin).netloc
            def local_only(route):
                u=urlparse(route.request.url)
                if ((u.scheme in ('http','https') and u.netloc!=netloc) or
                    any(fragment in u.path for fragment in ('/metrika/', '/analytics/', '/analytics.js'))):
                    route.abort()
                else:
                    route.continue_()
            context.route('**/*',local_only)
            page = context.new_page()
            page.set_default_timeout(6500)
            page.on('pageerror',lambda er: errors.append((page.url,str(er))))
            page.on('response',lambda r: errors.append((r.url, str(r.status))) if
                    r.status>=400 and urlparse(r.url).path.startswith('/exam-lab/') else None)
            if js:
                page.goto(origin+'/#otkryt-21',wait_until='domcontentloaded')
                expect(page.locator('#home-view-link')).to_have_attribute('href', origin+'/trainers/oge-task6-fractions.html')
                check(page.locator('#home-viewer').is_visible(),'Historical compact link #otkryt-21')
                # Leave the full-screen historical viewer through its own link.
                page.locator('#home-view-back').click()
                expect(page.locator('#home-viewer')).to_be_hidden()
            page.goto(origin+'/',wait_until='domcontentloaded')
            page.locator('#home-title').click()
            page.locator('a.picker-card[href="#ekzameny"]').click()
            page.locator('#ekzameny a[href="/exam-lab/"]').click()
            if js and urlparse(page.url).fragment.startswith('otkryt-'):
                frame=page.frame_locator('#home-view-stage iframe')
                expect(frame.locator('h1')).to_contain_text('Школа решения сложных задач')
                with page.expect_popup() as standalone:
                    page.locator('#home-view-link').click()
                page=standalone.value
            page.wait_for_url('**/exam-lab/')
            check(urlparse(page.url).path=='/exam-lab/', 'Landing from the rendered homepage')
            check('Школа решения сложных задач' in page.locator('h1:visible').first.inner_text(),'Landing title')
            check(page.locator('#filters').is_visible()==js,'Progressive enhancement of filter controls')
            cards=page.locator('article.route')
            count=cards.count()
            check(count>=16,'Expected integrated programme inventory')
            check(page.locator('article.route:visible').count()==(0 if js else count),
                  'Choose a track with JavaScript, retain static routes without it')
            check(page.evaluate('document.documentElement.scrollWidth <= innerWidth'),'Landing fits viewport')
            page.locator('a[href="#routes"]').click()
            if js:
                page.goto(catalogue+'?exam=oge&number=13&method=model&level=bridge&from=book#proof')
                check(page.locator('#number option').evaluate_all('(options)=>options.map(o=>o.value)')==['','25'],
                      'Only actual OGE numbers')
                visible=page.locator('article.route:visible')
                check(visible.count()>0 and visible.evaluate_all('(cards)=>cards.every(c=>c.dataset.exam==="oge")'),
                      'Old mixed URL opens only OGE routes')
                incoming=urlparse(page.url)
                check(parse_qs(incoming.query)=={'exam':['oge'],'from':['book']} and incoming.fragment=='proof',
                      'Incompatible filters are cleared while source and fragment survive')
                check(page.get_by_text('Некоторые фильтры из ссылки здесь недоступны.',exact=False).is_visible(),
                      'An explanation appears when an old filter is cleared')
                check(page.get_by_role('link',name='Открыть полную карту ОГЭ').get_attribute('href')=='/oge/',
                      'Direct full OGE map')
                page.goto(catalogue+'?exam=profile&method=model')
                check(page.locator('#method').input_value()=='model','Valid method deep link without a number')
                page.goto(catalogue+'#routes')
                for param,value in [('exam','profile'),('number','17'),('method','construct'),('level','proof')]:
                    page.locator('select[name="'+param+'"]').select_option(value)
                    check(parse_qs(urlparse(page.url).query)[param]==[value],f'Deep link for {param}')
                filtered=page.url
                expect(page.locator('article.route:visible')).to_have_count(1)
                check(page.locator('article.route:visible a').get_attribute('href')=='./profile17.html','Combined track, method, number, level')
                page.reload(wait_until='domcontentloaded')
                check(page.locator('article.route:visible').count()==1,'Restore filters after refresh')
                page.locator('article.route:visible a').click()
                check(urlparse(page.url).path=='/exam-lab/profile17.html','Enter filtered lab')
                page.go_back(wait_until='domcontentloaded')
                check(page.url==filtered and page.locator('article.route:visible').count()==1,'Restore via browser Back')
                page.locator('#exam').select_option('base')
                check(page.locator('article.route:visible').evaluate_all('(cards)=>cards.length>0&&cards.every(c=>c.dataset.exam==="base")'),
                      'Change exam clears incompatible choices and shows base routes')
                check(parse_qs(urlparse(page.url).query)=={'exam':['base']},'Change exam recomputes the URL')
                page.get_by_role('button',name='Сбросить').click()
                check(page.locator('article.route:visible').count()==0 and not urlparse(page.url).query
                      and page.locator('#number').is_disabled(),'Reset returns to exam selection')
                page.go_back(wait_until='domcontentloaded')
                check(page.locator('#exam').input_value()=='base','Back restores filters before reset')
                page.locator('#exam').select_option('profile')
                mixed=page.locator('article.route a[href="./first-move.html"]')
                for number in ('13', '15', '14'):
                    page.locator('#number').select_option(number)
                    check(mixed.is_visible()==(number in ('13','15')), 'Mixed route belongs to exam '+number)
                page.get_by_role('button',name='Сбросить').click()
            hrefs=page.locator('a[href]').evaluate_all('(as)=>as.map(a=>a.href)')
            all_links.update(u.split('#')[0] for u in hrefs if urlparse(u).netloc==urlparse(origin).netloc)
            linked={urlparse(u).path.split('/')[-1] for u in hrefs if urlparse(u).path.startswith('/exam-lab/')}
            check(expected_labs<=linked,'All new lesson and tutor pages are linked')
            for file in sorted(expected_labs):
                locator=page.locator('a[href="./'+file+'"]').first
                if js:
                    exam=locator.evaluate('(a)=>a.closest(".route")?.dataset.exam')
                    if exam:
                        page.locator('#exam').select_option(exam)
                locator.click()
                check(urlparse(page.url).path=='/exam-lab/'+file,'HTML target of '+file)
                check(bool(page.locator('h1:visible').first.inner_text().strip()),'Lesson title of '+file)
                check(page.locator('a[href="/"]').first.is_visible(),'Homepage entrance from '+file)
                check(page.evaluate('document.documentElement.scrollWidth<=innerWidth'),'Viewport of '+file)
                if file == 'profile13.html':
                    page.locator('a[href="./first-move.html"]').click()
                    check(urlparse(page.url).path=='/exam-lab/first-move.html','Independent route from №13')
                    page.go_back(wait_until='domcontentloaded')
                if file == 'strategies.html':
                    page.locator('a[href="./methods/"]').click()
                    page.wait_for_load_state('domcontentloaded')
                    check(page.locator('.method').count()==10, 'Ten strategies from the original course')
                    check(page.locator('a[download]').is_visible(), 'Strategy ZIP offered at the hub')
                    all_links.add(page.locator('a[download]').evaluate('(a)=>a.href'))
                    for slug in ('ideas-models', 'ideas-patterns', 'ideas-proof'):
                        link = page.locator('a[href^="./'+slug+'.html#"][data-phase=lesson]').first
                        all_links.add(link.evaluate('(a)=>a.href.split("#")[0]'))
                        link.click()
                        check(urlparse(page.url).path.endswith('/methods/'+slug+'.html'), 'Strategy lesson '+slug)
                        page.go_back(wait_until='domcontentloaded')
                    page.go_back(wait_until='domcontentloaded')
                back = './index.html?exam=oge' if file == 'oge25.html' else './index.html'
                page.locator('a[href="'+back+'"]').first.click()
                # A committed navigation can precede the catalogue markup and its filter setup.
                page.wait_for_load_state('domcontentloaded')
                check(page.locator('#routes').is_visible(),'Return to map from '+file)
                if file == 'oge25.html':
                    check(parse_qs(urlparse(page.url).query)=={'exam':['oge']},'Return with the OGE filter')
                    if js:
                        check(page.locator('#exam').input_value()=='oge' and locator.is_visible(),
                              'OGE №25 remains available after the return')
                        check(page.locator('article.route:visible').evaluate_all(
                            '(cards)=>cards.every(card=>card.dataset.exam==="oge")'),'Only OGE routes after return')
            # Native details only expose their links when opened; actually click the published routes.
            atlas=page.locator('details').filter(has_text='Атлас методов профильного ЕГЭ').first
            if width==1280:
                for n in range(13,20):
                    if not atlas.evaluate('e=>e.open'): atlas.locator('summary').click()
                    atlas.locator('li a').filter(has_text='№'+str(n)).click()
                    check(urlparse(page.url).fragment=='fipi/2027/'+str(n),f'Atlas route {n}')
                    topics={13:'Уравнения',14:'Стереометрия',15:'Неравенства',16:'Экономическая задача',
                            17:'Планиметрия',18:'параметром',19:'Числа и их свойства'}
                    expect(page.get_by_role('heading',level=1)).to_contain_text(topics[n])
                    page.go_back(wait_until='domcontentloaded')
            materials=page.locator('details').filter(has_text='Материалы для занятия').first
            if not materials.evaluate('e=>e.open'):materials.locator('summary').click()
            kit=materials.locator('a[download]')
            check(kit.is_visible(),'Offline kit is discoverable after opening materials')
            if width==320:
                with page.expect_download() as download_info:
                    kit.click()
                downloaded=download_info.value
                check(downloaded.failure() is None,'HTTP download of offline kit')
                with zipfile.ZipFile(downloaded.path()) as archive:
                    check(archive.testzip() is None and len(archive.namelist())>=9, 'Readable offline ZIP')
            materials.locator('a[href="./tutor.html"]').click()
            check(urlparse(page.url).path=='/exam-lab/tutor.html','Tutor kit from expanded materials')
            page.locator('a[href="./index.html"]').first.click()
            page.locator('a[data-mathexam-home-link]').click()
            check(urlparse(page.url).path=='/','Direct home from catalogue')
            context.close()
        browser.close()
    for u in sorted(all_links):
        try:
            with build_opener(ProxyHandler({})).open(u, timeout=12) as resp:
                suffix=Path(urlparse(u).path).suffix
                if suffix=='.zip': valid=resp.read(4)==b'PK\x03\x04'
                elif suffix=='.pdf': valid=resp.read(5)==b'%PDF-'
                else: valid='text/html' in resp.headers.get('Content-Type','')
                check(resp.status==200 and valid, f'HTTP resource {u}')
        except HTTPError as failure:
            raise AssertionError(f'Missing catalogue resource {u} ({failure.code})') from failure
    check(not errors,f'Browser errors: {errors[:8]}')
    print(f'PASS {assertions} integration checks, {len(all_links)} same-site HTTP destinations, 320/1280 px JS, 390 px JS off.')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path, help='Checkout root containing index.html and exam-lab/')
    parser.add_argument('--chromium',default=os.environ.get('CHROMIUM_BIN') or shutil.which('chromium') or shutil.which('google-chrome'))
    args=parser.parse_args()
    root=(args.root or Path(__file__).resolve().parents[3]).resolve()
    if not (root/'exam-lab/index.html').is_file():
        parser.error('Pass --root pointing to the checkout with exam-lab/index.html')
    with serve(root) as site:
        test_in_browser(site,args.chromium)
