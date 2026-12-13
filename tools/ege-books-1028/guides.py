"""Check navigation, links and separated history for both book indexes."""
import os
import xml.etree.ElementTree as ET
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from routes import Handler, ROOT

urls = [x.text for x in ET.parse(ROOT/'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
s = ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT)))
Thread(target=s.serve_forever,daemon=True).start()
site = 'http://127.0.0.1:'+str(s.server_port)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
    for width in [320,360,768,1280]:
        ctx = b.new_context(viewport={'width':width,'height':780})
        page=ctx.new_page()
        page.set_default_timeout(4500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*',lambda route: route.continue_() if route.request.url.startswith(site+'/') else route.abort())
        for level,num,sample,other in [('base',21,15,'ege-profil'),('profile',19,13,'ege-baza')]:
            path='/books/ege/'+level+'.html'
            page.goto(site+'/books/')
            page.locator(f'a[href="ege/{level}.html"]').click()
            page.wait_for_url(site+path)
            assert page.locator('link[rel=canonical]').get_attribute('href')=='https://mathexam.space'+path
            assert urls.count('https://mathexam.space'+path)==1
            assert page.locator('article').count()==num
            assert not page.locator('#last').is_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,path)
            for href in page.locator('a[href]').evaluate_all('(links)=>links.map(a=>a.href)'):
                if not href.startswith(site+'/'):continue
                dest=urlsplit(href)
                f=ROOT/dest.path.lstrip('/')
                assert (f/'index.html' if f.is_dir() else f).exists() and other not in href,(level,href)
                if dest.path==path and dest.fragment: assert page.locator('#'+dest.fragment).count()==1
            for n in range(1,num+1):
                page.locator(f'.jump a[href="#n{n}"]').click()
                assert page.locator(f'#n{n} .study').get_attribute('data-n')==str(n)
            page.locator(f'#n{sample} .study').click()
            page.wait_for_url(site+f'/books/ege/{level}-{sample}.html')
            page.locator('#answer').wait_for(state='visible')
            page.go_back()
            assert str(sample) in page.locator('#resume').inner_text()
            page.locator('#resume').click()
            page.locator('#answer').wait_for(state='visible')
            page.go_back()
            if level=='profile':
                page.locator('.warm').click()
                for val,part in [('9991','Разность'),('9400','уголка'),('9409','Верно')]:
                    page.locator('#value').fill(val);page.locator('#value').press('Enter')
                    assert part in page.locator('#feedback').inner_text()
                page.locator('#fresh').click()
                for val,ok in [('9409',False),('39204',True)]:
                    page.locator('#value').fill(val);page.locator('#value').press('Enter')
                    assert ('Верно' in page.locator('#feedback').inner_text())==ok
            assert not errors, errors
        ctx.close()
        print(width,'OK')
    ctx=b.new_context(java_script_enabled=False)
    for level,n in [('base',21),('profile',19)]:
        page=ctx.new_page();page.goto(site+'/books/ege/'+level+'.html')
        assert page.locator('article .study').count()==n
        page.close()
    b.close()
s.shutdown();s.server_close()
