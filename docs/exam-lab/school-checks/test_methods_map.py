"""Check all ten starts, transfers, weekly probes and returns on the site and in the extracted ZIP."""
import argparse
import hashlib
import mimetypes
import os
import re
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
from build_methods_bundle import COURSE_PAGES, FILES
from build_school import PROOF_ASSETS
from check_packaged_proofs import check_proofs

TITLES = {
 'reverse':['Известен только финиш','Рама для плаката','Сколько воды было?'],
 'aux':['Сосчитайте всех вместе','Дороги до развилки','Четыре плёнки'],
 'small':['Начните с короткой полоски','Двоичные коды','Шаг на одну или три'],
 'graph':['Превратите знакомства в граф','Отчёт пяти команд','Два проекта мостов'],
 'mod':['Достижима ли отметка?','Обмен в конверте','Счёт на табло'],
 'extreme':['Выбрать ближайшего','Максимум на кольце','Чужое среднее'],
 'pattern':['Прямые режут плоскость','Узлы ромба','Встреча парами'],
 'counterexample':['Кому досталась кратность?','Что следует из равенства диагоналей?','Квадрат стёр различие?'],
 'contradiction':['Тринадцать жетонов','Два из семи','Соседи в двадцатке'],
 'gap':['Рассадите зрителей','Календарь тренировок','Номера с промежутками'],
}
def main(site,archive,assets,exe):
    n=0
    def check(x,label):
        nonlocal n
        assert x,label;n+=1
    with TemporaryDirectory(prefix='methods-offline-') as tmp,ZipFile(archive) as z,sync_playwright() as pw:
        extracted=Path(tmp)
        check(set(z.namelist())==set(FILES.values()) and z.testzip() is None,'complete methods archive; ZIP CRC')
        z.extractall(extracted)
        for source in PROOF_ASSETS:
            check((site/source).read_bytes()==(extracted/FILES[source]).read_bytes(),source+' source bytes')
        for source,name in COURSE_PAGES.items():
            source_html=(site/source).read_text()
            offline_html=(extracted/name).read_text()
            scripts=lambda text:re.findall(r'<script\b(?![^>]*\bsrc=)[^>]*>(.*?)</script\s*>',text,re.I|re.S)
            check(scripts(source_html)==scripts(offline_html),source+' lesson scripts')
            check('/assets/assistant/navigator-' not in offline_html,name+' offline assets')
            canonical='https://mathexam.space/'+(source.removesuffix('index.html') if name=='index.html' else source)
            check(f'rel="canonical" href="{canonical}"' in source_html,source+' canonical')
            check(bool(re.search(r'<a href="/"[^>]*data-mathexam-home-link',source_html)),source+' home')
            check(source_html.count('/assets/assistant/navigator-data.js?v=20261105-site1')==1 and source_html.count('/assets/assistant/navigator-widget.js?v=20261105-site1')==1,source+' navigator pair')
        browser=pw.chromium.launch(executable_path=exe,args=['--no-sandbox'])
        for offline in [False,True]:
            calls=[];js_errors=[]
            ctx=browser.new_context(offline=offline)
            if not offline:
                def respond(route):
                    path=urlsplit(route.request.url).path.lstrip('/')
                    if path.endswith('/'): path+='index.html'
                    candidate=site/path
                    if not candidate.is_file(): candidate=assets/path
                    if candidate.is_file() and any(candidate.resolve().is_relative_to(root.resolve()) for root in (assets,site)):
                        route.fulfill(body=candidate.read_bytes(),content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream')
                    else: route.fulfill(status=404,body='Unavailable in local release fixture')
                ctx.route('**/*',respond)
            ctx.on('request',lambda req:calls.append(req.url))
            page=ctx.new_page()
            page.on('pageerror',lambda e:js_errors.append(str(e)))
            start=(extracted/'index.html').as_uri() if offline else 'https://mathexam.space/exam-lab/methods/'
            page.goto(start)
            check(page.locator('.method').count()==10,'ten questions')
            check(page.locator('a[href*="MathExam_10_Strategies.zip"]').count()==(0 if offline else 1),'download visibility')
            courses = page.locator('.course-start')
            expected_courses = set(COURSE_PAGES.values()) - {
                'index.html', 'strategies.html', 'ideas-proof.html',
                'ideas-models.html', 'ideas-patterns.html',
            }
            links = courses.evaluate_all('(links) => links.map(a => a.href)')
            check({Path(urlsplit(h).path).name for h in links} == expected_courses,
                  'complete encyclopedia on web and offline')
            for href in links:
                page.goto(href)
                check(page.locator('h1:visible').count() >= 1, 'open course ' + href)
                check(page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'course viewport')
                page.goto(start)
            page.locator('#course-exam').select_option('profile10')
            direct = page.locator('.course[data-course="profile-diagnosis"] .course-start')
            check(direct.is_visible() and direct.evaluate('a=>a.hash') == '#speed', 'speed diagnostic')
            page.locator('#course-section').select_option('geometry')
            check(page.locator('#course-empty').is_visible(), 'empty intersection of filters')
            page.locator('#course-empty-reset').click()
            check(page.locator('.course:visible').count() == len(expected_courses), 'recover from empty choice')
            for bucket,count in [('start',4),('structure',3),('proof',3),('',10)]:
                page.locator('#need').select_option(bucket)
                check(page.locator('.method:visible').count()==count,'map filter '+bucket)
            for width in [320,390,768,1280]:
                page.set_viewport_size({'width':width,'height':850})
                check(page.evaluate('document.documentElement.scrollWidth<=innerWidth'),'map width '+str(width))
            for code,expected in TITLES.items():
                for phase,title in zip(('lesson','transfer','week'),expected):
                    card=page.locator('#'+code)
                    if phase!='lesson': card.locator('summary').click()
                    link=card.locator(f'a[data-phase="{phase}"]')
                    if not link.is_visible():card.locator('summary').click()
                    target=link.evaluate('a=>a.href')
                    link.click()
                    check(page.url==target,code+' '+phase+' navigation')
                    # A fresh page or restored history entry can display its previous title
                    # until the hash-selected exercise has rendered.
                    page.wait_for_function("(expected)=>document.getElementById('title')?.innerText===expected",arg=title)
                    check(page.locator('#title').inner_text()==title,'right task '+title)
                    back=page.get_by_role('link',name=re.compile('Карта.*стратег'))
                    check(back.count()==1,'one back control '+code)
                    back.click()
                    check(page.locator('.method').count()==10,code+' return to map')
            if offline:
                check_proofs(page,start)
                check(not [u for u in calls if u.startswith(('http:','https:','ws:','wss:'))],'zero network requests')
            check(not js_errors,js_errors)
            ctx.close()
        browser.close()
    print(f'PASS: {n} assertions, 30 exact routes and returns × web/offline, four widths; offline network requests 0; SHA256 {hashlib.sha256(archive.read_bytes()).hexdigest()}')
if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--site',type=Path,required=True,help='tree with exam-lab/methods (full repository or release tree)')
    ap.add_argument('--archive',type=Path,required=True)
    ap.add_argument('--assets',type=Path,help='full MathExam repository (defaults to --site)')
    ap.add_argument('--chrome',default=os.environ.get('CHROMIUM') or os.environ.get('CHROMIUM_BIN') or shutil.which('chromium'))
    a=ap.parse_args();main(a.site,a.archive,a.assets or a.site,a.chrome)
