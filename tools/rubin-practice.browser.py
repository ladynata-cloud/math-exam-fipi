"""Check every mapped entry and all six variants of each new Rubin workshop."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
COUNTS = {94:8, 74:9, 54:9, 29:9, 5:9}


def answers(key,v):
    a=v+2
    return {
        '94-1.6': [-2*(v+3), 3+a],
        '74-1.4': [v+5, a, '1/2'],
        '54-2.7': [a, a+3, 3],
        '29-11': [-4, 3+v],
        '29-12': [2, 5, ((7+v+2)*(2*(7+v)+5))%(7+v)],
        '29-19': [a, a**3-2*a+5],
        '5-1.4': [a,a*a],
    }[key]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        entry=f'http://127.0.0.1:{server.server_port}/school/index.html'
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE_PATH'))
            page=browser.new_page(viewport={'width':390,'height':840})
            page.set_default_timeout(7000)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(entry+'#books')
            page.locator('#book-search').fill('Рубин')
            assert page.locator('#main .card').count()==5
            for source,count in COUNTS.items():
                url=entry+'#book/source-'+str(source)
                page.goto(url)
                page.wait_for_function("document.querySelectorAll('#main .skill-row').length === " + str(count))
                mapping=page.evaluate("(n)=>WorkshopCurriculum.books.find(b=>b.id==='source-'+n).mapping",source)
                assert len({row['section'] for row in mapping})==count
                for index,row in enumerate(mapping):
                    page.goto(url)
                    card=page.locator('#main .skill-row').nth(index)
                    card.get_by_text('Разобрать и решить',exact=True).click()
                    if row.get('externalPath'):
                        key=page.url.split('#')[-1]
                        assert page.locator('#heading').is_visible()
                        for variant in range(6):
                            for value in answers(key,variant):
                                field=page.locator('#answer')
                                field.fill('9999')
                                field.press('Enter')
                                assert page.locator('#feedback').inner_text()
                                assert page.locator('#exercise').is_visible()
                                field.fill(str(value))
                                field.press('Enter')
                            assert page.locator('#result').inner_text()=='Все шаги верны.'
                            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                            if variant<5: page.locator('#again').click()
                        page.locator('#back').click()
                        assert page.url.endswith('#book/source-'+str(source))
                    else:
                        page.wait_for_url('**#lesson/'+row['skill'])
                        assert page.locator('#main h1').count()
            assert not errors, errors
            browser.close()
        server.shutdown()
    print('PASS: 5 editions, 44 section-page links, 7 guided tasks, 42 variants, retries and return.')
