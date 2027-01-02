"""Check all packaged navigation and open the extracted school with networking disabled."""
import argparse
import hashlib
import io
import os
import re
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from urllib.parse import unquote,urlsplit
import zipfile
import fitz
from playwright.sync_api import sync_playwright
from build_school import WEB_ASSETS, offline_examples, ATTACHMENTS, COINS, LEGACY_HTML, METHOD_PAGES, NAVIGATOR, REFERENCE_PDFS, CLASSROOM, LAB_PAGES

def test(archive,repo,tutor_test,chrome):
    checked=0
    def check(condition,detail):
        nonlocal checked
        assert condition,detail
        checked+=1
    with zipfile.ZipFile(archive) as z, tempfile.TemporaryDirectory(prefix="mathexam-school-") as tmp:
        root=Path(tmp)
        names=z.namelist()
        check(len(names)==len(set(names)) and z.testzip() is None,'ZIP integrity')
        check(all(not Path(n).is_absolute() and '..' not in Path(n).parts for n in names),'relative entries')
        check(all(name in names for name in METHOD_PAGES), 'all four strategy atlas pages present')
        check(z.read('review-timing.js') == (repo/'exam-lab/review-timing.js').read_bytes(),
              'independent review calendar bundled verbatim')
        z.extractall(root)
        for src in [r[0] for r in ATTACHMENTS]+REFERENCE_PDFS:
            data=(root/src).read_bytes()
            check(data==(repo/src).read_bytes(),src+' original bytes')
            if src.endswith('.pdf'):
                with fitz.open(stream=data,filetype="pdf") as doc:
                    check(doc.page_count>0 and len(doc[0].get_text())>100,src+' printable PDF')
            if src.endswith('.zip'):
                with zipfile.ZipFile(io.BytesIO(data)) as packed:
                    check(packed.testzip() is None,src+' nested ZIP')
                    if src.startswith(COINS):
                        check(set(packed.namelist())=={'index.html','student.pdf'},'student-only coins ZIP')
                        check(packed.read('student.pdf')==(root/COINS/'student.pdf').read_bytes(),'original coin handout')
                    if 'repayment' in src:
                        check(sum(n.endswith('.pdf') for n in packed.namelist())==2,'credit PDFs')
                    if 'two-draws' in src:
                        check(sum(n.endswith('.html') for n in packed.namelist())==3,'probability student handouts')
        attempted=[]
        errors=[]
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox'])
            ctx=browser.new_context(offline=True)
            page=ctx.new_page()
            page.on("request",lambda req:attempted.append(req.url) if req.url.startswith(('https:','http:','ws:','wss:')) else None)
            page.on("websocket",lambda ws:attempted.append(ws.url))
            page.on("pageerror",lambda exc:errors.append(str(exc)))
            index=(root/'index.html').as_uri()
            page.goto(index)
            check(page.locator('a[href*="MathExam_School_Labs.zip"]').count()==0,'no archive self-reference')
            card_links=page.locator('.route h3 a').evaluate_all('(links)=>links.map(a=>a.href)')
            offline_links=[link for link in card_links if link.startswith('file:')]
            check(len(offline_links)>=14,'existing and new labs in map')
            card_exams=page.locator('.route h3 a').evaluate_all(
                '(links)=>links.map(link=>link.closest(".route").dataset.exam)')
            check(page.locator('.route:visible').count()==0,'start at exam selection')
            page.locator('#exam').select_option('oge')
            page.locator('#number').select_option('25')
            check(page.locator('.route:visible').count()==2,'OGE filter')
            check(page.get_by_role('link',name='Открыть полную карту ОГЭ (на сайте)').get_attribute('href')
                  =='https://mathexam.space/oge/','labelled online map from offline catalogue')
            gate=page.locator('.route a[href="oge25.html"]')
            gate.click()
            page.locator('nav a[href="index.html?exam=oge"]').press('Enter')
            check(page.url==index+'?exam=oge' and page.locator('#exam').input_value()=='oge'
                  and gate.is_visible(),'offline OGE №25 returns to OGE routes')
            page.locator('button[type=reset]').click()
            check(page.locator('.route:visible').count()==0 and page.locator('#number').is_disabled(),
                  'return to exam selection')
            for href in offline_links:
                page.goto(index)
                position=card_links.index(href)
                page.locator('#exam').select_option(card_exams[position])
                page.locator('.route h3 a').nth(position).click()
                page.wait_for_url(href, wait_until="domcontentloaded")
                check(page.url==href and page.locator('main').count()>0,'open map card '+href)
            legacy_widgets={'oge25-parallel.html':'#condition','base21-bounded-search.html':'#heading','profile-two-draws.html':'#card h1','profile-fraction-bridge.html':'#question','profile16-repayment-plans.html':'#heading','profile18-critical-levels.html':'#formula','profile18-preimages.html':'#points','index.html':'#task'}
            for name in (n for n in names if n.endswith('.html')):
                school_page = name not in LEGACY_HTML
                src=(repo/('exam-lab/'+name if school_page else name)).read_text(encoding='utf-8')
                bundled=(root/name).read_text(encoding='utf-8')
                scripts=lambda doc:re.findall(r'<script\b(?![^>]*\btype="application/ld\+json")[^>]*>(.*?)</script\s*>',doc,re.I|re.S)
                if school_page:
                    check(src.count(NAVIGATOR)==1 and 'navigator-widget.js' not in bundled,name+' offline navigator removal')
                    src=src.replace(NAVIGATOR,'',1)
                if school_page or name == 'docs/exam-lab/profile16-repayment-plans.html':
                    check(src.count(CLASSROOM) == 1 and '/learning/classroom.' not in bundled,
                          name+' classroom assets are web-only')
                    without_classroom=src.replace(CLASSROOM,'',1)
                    check(scripts(src) == [''] + scripts(without_classroom), name+' one extra classroom script')
                    src=without_classroom
                if name in LAB_PAGES:
                    check((repo/'exam-lab/lab-route.css').read_text() in bundled, name+' route styles embedded')
                if name == 'methods/examples.html':
                    # Verify the added resource separately AND keep byte-for-byte
                    # equality of all exercise scripts (including empty scripts).
                    check(src.count(WEB_ASSETS)==1 and WEB_ASSETS not in bundled,
                          name+' web-only practice assets')
                    check(scripts(src)==['']+scripts(bundled),name+' one extra web script')
                    src=offline_examples(src)
                check(scripts(src)==scripts(bundled),name+' original exercise scripts')
                addr=(root/name).as_uri()
                page.goto(addr)
                anchors=page.locator('a[href]').evaluate_all("""els=>els.map(a=>({href:a.href,label:a.textContent.trim()}))""")
                for anchor in anchors:
                    href=anchor['href']
                    target=urlsplit(href)
                    if target.scheme=='file':
                        dest=Path(unquote(target.path))
                        check(dest.is_relative_to(root) and dest.is_file(),name+' -> '+href)
                    elif target.scheme in ('http','https'):
                        check(target.scheme=='https' and 'на сайте' in anchor['label'],name+' -> labelled web link '+href)
                if name in LEGACY_HTML:
                    check(bool(page.locator(legacy_widgets[Path(name).name]).inner_text()),name+' active original exercise')
                    page.locator('.offline-nav a').click()
                    page.wait_for_url(index, wait_until="domcontentloaded")
                    check(page.url==index,name+' working back link')
                for width in [320,1240] if school_page else []:
                    page.set_viewport_size({'height':800,'width':width})
                    check(page.evaluate('document.documentElement.scrollWidth<=innerWidth'),name+' width '+str(width))
            if 'help.html' in names:
                guide=(root/'help.html').as_uri()
                page.goto(guide)
                topics=page.locator('#topic option').evaluate_all('(els)=>els.map(el=>el.value)')
                check(len(topics)>=7,'help topics')
                dialogues=0
                for topic in topics:
                    page.goto(guide+'#'+topic)
                    count=page.locator('#prompts button').count()
                    for pos in range(count):
                        page.goto(guide+'#'+topic)
                        page.locator('#prompts button').nth(pos).click()
                        if page.locator('#stuck').is_disabled():
                            page.click('#mark')
                            page.click('#verify')
                            check(page.locator('#stuck').is_enabled(),'model attempt unlocks help')
                        page.click('#stuck')
                        check(page.locator('#cue').is_visible() and len(page.locator('#cue').inner_text())>12,'small help step '+topic)
                        target=page.locator('#go').evaluate('node=>node.href')
                        page.click('#go')
                        check(page.url==target and bool(page.locator('main').inner_text()),'help opens lab '+topic)
                        dialogues+=1
                check(dialogues>=14,'help dialogues')
            page.goto((root/COINS/'index.html').as_uri())
            check(page.locator('#board').is_visible() and page.locator('#moves button').count()>0,'coin board visible')
            page.locator('#moves button').first.click()
            check(bool(page.locator('#history').inner_text()),'coin move recorded')
            check(page.locator('a[href="student.pdf"]').count()==1,'legacy student PDF link')
            # Complete a real transfer. An early review is optional, and
            # assigned links and reviews after the interval must open directly.
            trig=(root/'profile13.html').as_uri()
            page.goto(trig+'#transfer')
            check(page.locator('.lab-notes').is_hidden() and page.locator('.lab-review').is_hidden(),
                  'no answer guide or review schedule before the first attempt')
            page.fill('#idea','Равные высоты')
            page.click('#start')
            page.fill('#proof','Совпадение или симметрия относительно вертикальной оси')
            page.fill('#angles','-pi/4; pi/12; 5pi/12')
            page.click('#check')
            page.reload()
            check(page.locator('.lab-review').is_visible(), 'saved review dates')
            page.click('.lab-notes summary')
            check(page.locator('.lab-write').is_visible(), 'writing guide after a correct answer')
            page.select_option('#mode','later')
            page.click('.lab-later [value="wait"]')
            check(page.url.endswith('#transfer') and page.input_value('#mode')=='transfer',
                  'keep working when review postponed')
            page.select_option('#mode','week')
            page.click('.lab-later [value="open"]')
            page.wait_for_url(trig+'#week')
            page.goto(trig+'#later')
            check(page.input_value('#mode')=='later' and not page.locator('.lab-later').count(),
                  'direct review link opens immediately')
            page.goto(trig+'#transfer')
            page.clock.set_fixed_time(page.evaluate('Date.now()') / 1000 + 8*86400)
            page.click('#next')
            page.wait_for_url(trig+'#later')
            check(not page.locator('.lab-later').count(), 'no prompt after the review date')
            check(not attempted, 'unexpected external requests '+repr(attempted))
            check(not errors,'offline browser errors '+repr(errors))
            browser.close()
        subprocess.run([sys.executable,str(tutor_test),str(root/'tutor.html'),'--integrated'],check=True,env={**os.environ,'CHROMIUM_BIN':chrome})
    print(f'PASS {checked} bundle checks; no external requests. SHA256 {hashlib.sha256(archive.read_bytes()).hexdigest()}')
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive',type=Path)
    parser.add_argument('--repo',type=Path,required=True)
    parser.add_argument('--tutor-test',type=Path)
    parser.add_argument('--chrome',default=os.environ.get('CHROMIUM_BIN') or shutil.which('chromium'))
    args=parser.parse_args();test(args.archive,args.repo,args.tutor_test or args.repo/'docs/exam-lab/school-checks/test_tutor.py',args.chrome)
