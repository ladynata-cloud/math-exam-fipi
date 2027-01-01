"""Run against a local checkout. Requires Chromium, Playwright and PyMuPDF."""
import argparse
import os
from pathlib import Path
from shutil import which
from urllib.parse import parse_qs, urlsplit

import fitz
from playwright.sync_api import sync_playwright
from test_school_http import serve


def run(root, binary):
    with serve(root) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=binary, args=['--no-sandbox'])
        page = browser.new_page(viewport={'width': 390, 'height': 700})
        errors, requests = [], []
        page.set_default_timeout(5000)
        page.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
        page.on('pageerror', lambda exc: errors.append((page.url, str(exc))))
        page.on('request', lambda r: requests.append(urlsplit(r.url).path))
        page.on('response', lambda r: errors.append((r.url, r.status)) if r.status >= 400 else None)

        def visit(address):
            page.goto('about:blank')  # Each issued link opens a fresh lesson, even when only its hash differs.
            requests.clear()
            page.goto(origin + address)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), address

        def pupil():
            assert page.is_visible('.mx-classbar')
            assert not page.locator('[data-role=teacher-only]:visible, #topbar:visible, #footer:visible').count()
            body = page.inner_text('body')
            for leak in ['Скройте название метода', 'Вопросы для учителя', 'Вопрос учителя',
                         'Сравнить с полным решением', 'Полное решение', 'Типичные ловушки', 'Скопировать условия']:
                assert leak not in body, (page.url, leak)

        visit('/pedagogam/#tutor')
        pairs = page.locator('.hub-pair').evaluate_all('(cards)=>cards.map(c=>[...c.querySelectorAll("a")].map(a=>a.getAttribute("href")))')
        assert len(pairs) == 9
        assert {parse_qs(urlsplit(t).query)['task'][0] for _, t in pairs} == {'oge25','base21', *map(str,range(13,20))}
        for issued, teacher in pairs:
            assert issued == teacher + '&mode=class'
            first = None
            for suffix in ('','&later=1'):
                route = teacher + suffix
                visit(route)
                page.locator('#proof p').first.wait_for()
                statement = page.inner_text('#statement')
                assert statement != first
                first = statement
                question, answer = page.inner_text('#question'), page.inner_text('#answer')
                assert '?' in question and page.inner_text('#trap') and answer
                assert page.get_attribute('#student','href') == origin + route + '&mode=class'
                assert page.get_attribute('#project','href') == origin + route + '&mode=projector'
                other = teacher + ('' if suffix else '&later=1')
                assert page.get_attribute('#companion','href') == origin + other
                assert page.get_attribute('#follow','href') == origin + other + '&mode=class'
                with fitz.open(stream=page.pdf(prefer_css_page_size=True), filetype='pdf') as pdf:
                    assert len(pdf) == 1, route
                    assert 594 < pdf[0].rect.width < 596 and 841 < pdf[0].rect.height < 843
                    assert 'Полное решение' in pdf[0].get_text()
                    assert any(link.get('uri') == origin + other + '&mode=class' for link in pdf[0].get_links())

                visit(route + '&mode=class')
                pupil()
                assert '/exam-lab/first-step/guide.js' not in requests
                assert statement == page.inner_text('#statement')
                assert not page.locator('#proof,#answer,#question,#follow').count()
                page.fill('#draft','   ')
                assert page.is_disabled('#save')
                page.fill('#draft','Начну с чертежа')
                page.click('#save')
                assert not page.is_editable('#draft')
                page.click('#mx-reset')
                assert page.is_editable('#draft') and not page.input_value('#draft')

                visit(route + '&mode=projector')
                page.wait_for_function('() => !!window.MathExamProjection')
                pupil()
                assert not page.is_visible('#draft') and not page.is_visible('#mx-stage')
                for key, target in [('question',question), ('answer',answer)]:
                    page.click('[data-mx='+key+']')
                    assert page.inner_text('#mx-stage') == target
                page.click('[data-mx=qr]')
                page.locator('dialog .mx-code svg').wait_for()
                url = page.get_attribute('dialog .mx-code','data-link')
                assert urlsplit(url).path == urlsplit(route).path
                assert parse_qs(urlsplit(url).query) == parse_qs(urlsplit(route + '&mode=class').query)

        for alias in ['class','clean','embed','student','wl']:
            visit('/exam-lab/first-step/?task=14&' + alias + '=1')
            pupil()
            assert '/exam-lab/first-step/guide.js' not in requests

        for address in ['/exam-lab/tutor.html?mode=class',
                        '/exam-lab/tutor.html?mode=class#v=1&route=trig%2Cspace%2Cfinance',
                        '/exam-lab/first-move.html?mode=class&hints=0',
                        '/ege-profil/masterskaya/?mode=class#repeat/52',
                        '/ege-profil/masterskaya/?mode=class#lesson/14/solve',
                        '/ege-profil/masterskaya/?mode=class#lesson/14/pair-a']:
            visit(address)
            pupil()
            if '#v=1' in address:
                links = page.locator('#path a:visible').evaluate_all('(as)=>as.map(a=>a.href)')
                assert len(links) >= 9 and all('mode=class' in link for link in links), links
                assert any('profile16-repayment-plans' in link for link in links)
            if '#repeat' in address:
                assert page.locator('.work textarea').first.is_visible()
                assert not page.is_visible('.work .help')
            if 'first-move' in address:
                assert not page.is_visible('#try-move')
        visit('/exam-lab/profile14.html?mode=projector')
        page.click('[data-mx=answer]')
        assert '9/12 = 3/4' in page.inner_text('#mx-stage')

        # A classroom QR must reconstruct the changed problem, without carrying
        # the teacher's revealed answer or the contents of a student's notebook.
        for n in [14, 17, 19]:
            visit('/ege-profil/masterskaya/?mode=projector#lab/' + str(n))
            page.wait_for_function('() => !!window.MathExamProjection')
            if n == 19:
                page.select_option('[data-nx=n]', '12')
                page.select_option('[data-nx=d]', '3')
                selector = 'select[data-nx]'
            else:
                page.click('[data-gx-mode="1"]')
                page.locator('[data-gx-slider=b]').press('ArrowRight')
                selector = '[data-gx-slider]'
            fields = page.locator(selector)
            expected = fields.evaluate_all('(inputs)=>inputs.map(el=>el.value)')
            page.click('[data-mx=answer]')
            assert page.inner_text('#mx-stage')
            page.click('[data-mx=qr]')
            page.locator('dialog .mx-code svg').wait_for()
            link = page.get_attribute('dialog .mx-code','data-link')
            assert link.startswith(origin + '/ege-profil/masterskaya/?mode=class&variant=')
            assert link.endswith('#lab/' + str(n))
            visit(link.removeprefix(origin))
            pupil()
            page.wait_for_function('([selector,values]) => Array.from(document.querySelectorAll(selector),el=>el.value).join() === values.join()', arg=[selector,expected])
            if n != 19:
                assert page.get_attribute('[data-gx-mode="1"]','aria-pressed') == 'true'
            assert not page.locator('.mx-projection').count()
        assert not errors, errors
        print('PASS 9 linked lesson pairs, 18 teacher A4 sheets, 18 clean attempts, 18 projector QR links, aliases and tutor/Studio views')
        browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[3])
    parser.add_argument('--chromium', default=os.environ.get('CHROMIUM_BIN') or which('chromium') or which('google-chrome'))
    options = parser.parse_args()
    run(options.root.resolve(), options.chromium)
