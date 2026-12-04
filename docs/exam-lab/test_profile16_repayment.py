"""Run with Python, Playwright and Chromium installed."""
from fractions import Fraction
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from os import environ
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]


def payments(outstanding, rates):
    return [start * (1 + Fraction(rate, 100)) - end
            for start, end, rate in zip(outstanding, outstanding[1:], rates)]


def mathematics():
    a, b = (1000, 600, 300, 0), (1000, 700, 200, 0)
    assert payments(a, (10, 12, 15)) == [500, 372, 345]
    assert payments(b, (10, 12, 15)) == [400, 584, 230]
    for half_rate in range(101):
        rate = Fraction(half_rate, 2)
        assert sum(payments(a, (10, 12, rate))) - sum(payments(b, (10, 12, rate))) == rate - 12
    assert payments((800, 400, 300, 0), (8, 20, 10)) == [464, 180, 330]
    assert sum(payments((800, 400, 300, 0), (8, 20, 10))) == 974
    assert payments((800, 500, 100, 0), (8, 20, 10)) == [364, 500, 110]
    assert sum(payments((800, 500, 100, 0), (8, 20, 10))) == 974
    for rate in (5, Fraction(15, 2), 10):
        diff = sum(payments((600, 400, 150, 0), (10, 15, rate))) - sum(payments((600, 350, 250, 0), (10, 15, rate)))
        assert diff == Fraction(15, 2) - rate
    assert payments((900, 500, 200, 0), (10, 20, 5)) == [490, 400, 210]
    for first in range(200, 401):
        for second in range(200, 401):
            last = 900 - first - second
            if 200 <= last <= 400:
                cost = sum(payments((900, 900 - first, last, 0), (10, 20, 5)))
                assert cost >= 1100
                assert (cost == 1100) == (first == 400 and second == 300)


class QuietFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def browser_checks(base):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=environ.get('CHROMIUM_PATH') or which('chromium'))
        for width in (320, 390, 768, 1280):
            page = browser.new_page(viewport={'width': width, 'height': 840})
            errors = []
            response = page.goto(base + '/docs/exam-lab/profile16-repayment-plans.html')
            assert response.ok
            back_link = page.get_by_role('link', name='К финансовым задачам')
            assert back_link.get_attribute('href') == '../../ege-profil/trainers/finance.html'
            page.on('pageerror', lambda exc: errors.append(str(exc)))
            el = page.locator
            assert not el('#help').is_enabled() and not el('#solved').is_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

            def answer(value):
                el('#value').fill(value)
                el('#value').press('Enter')

            for invalid in ('3 руб.', '3 0', '3/0', '1e2'):
                answer(invalid)
                assert 'одно число' in el('#feedback').inner_text()
                assert not el('#help').is_enabled()

            answer('-3')
            assert 'порядок' in el('#feedback').inner_text()
            el('#help').click()
            page.reload()
            assert 'погашение' in el('#guidance').inner_text()
            answer('6/2')
            assert el('#solved').is_visible()
            assert not el('#derivation').is_visible()
            el('#reason').fill('Сравниваю суммы процентов.')
            el('#worked summary').click()
            page.reload()
            assert el('#reason').input_value() == 'Сравниваю суммы процентов.'
            assert el('#derivation').is_visible()
            el('#next').click()

            el('#relation').select_option('gt')
            answer('12')
            assert 'Граница найдена' in el('#feedback').inner_text()
            for _ in range(3):
                el('#help').click()
            assert not el('#help').is_enabled() and el('#sketch').is_visible()
            el('#sketch').focus()
            el('#sketch').press('Home')
            assert '1172' in el('#costs').inner_text()
            el('#sketch').press('End')
            assert '1262' in el('#costs').inner_text()
            el('#relation').select_option('lt')
            answer('12,00')
            el('#next').click()
            assert 'восстановите' not in el('#intro').inner_text().lower()
            answer('0')
            assert not el('#solved').is_visible() and not el('#help').is_enabled()
            assert 'оба платежа' in el('#feedback').inner_text()
            el('#paymentV').fill('360/2')
            el('#paymentG').fill('500,00')
            answer('−0')
            el('#next').click()
            assert len(el('#results li').all()) == 3
            assert 'самостоятельно' in el('#results li').last.inner_text()
            assert 'повторной' in el('#results li').first.inner_text()
            page.emulate_media(media='print')
            assert el('#homework').is_visible()
            assert not el('#results').is_visible() and not el('aside details').is_visible()
            page.emulate_media(media='screen')
            el('#restart').click()
            el('aside details summary').click()
            el('aside details summary').click()
            answer('3')
            el('#next').click()
            el('#relation').select_option('lt')
            answer('12.0000000000000000000001')
            assert not el('#solved').is_visible()
            answer('12')
            el('#next').click()
            el('#paymentV').fill('180')
            el('#paymentG').fill('500')
            answer('0')
            el('#next').click()
            assert 'повторной' in el('#results li').first.inner_text()
            # Open a teacher's direct transfer assignment in a fresh session.
            address=base + '/docs/exam-lab/profile16-repayment-plans.html'
            page.evaluate('sessionStorage.clear()');page.reload();page.goto(address+'#transfer')
            expect(el('#heading')).to_have_text('Самостоятельный перенос')
            assert 'уменьшение основного долга' in el('#caption').inner_text().lower()
            el('#paymentV').fill('100');el('#paymentG').fill('400')
            answer('0')
            assert not el('#solved').is_visible() and 'получит банк' in el('#feedback').inner_text()
            el('#help').click()
            page.goto(address+'#lesson');expect(el('#heading')).to_have_text('Сравните два плана')
            page.goto(address+'#transfer');expect(el('#guidance')).to_contain_text('остаток')
            el('#paymentV').fill('180');el('#paymentG').fill('500.000000000000001')
            answer('0');assert not el('#solved').is_visible()
            el('#paymentG').fill('500')
            answer('1');assert 'за все три года' in el('#feedback').inner_text()
            answer('0')
            first=page.evaluate("JSON.parse(sessionStorage.getItem('mathexam.profile16.repayment.v1')).records[2].firstTransfer")
            assert first=={'paymentV':'100','paymentG':'400','difference':'0'}
            el('#next').click();page.reload()
            assert 'после повторной' in el('#results li').nth(2).inner_text()
            assert 'не проверена' in el('#results li').nth(0).inner_text()
            for anchor,amount in [('later','600'),('week','900')]:
                page.goto(address+'#'+anchor)
                assert amount in el('#'+anchor).inner_text()
                expect(el('#teacher-panel')).to_be_hidden();expect(el('main')).to_be_hidden()
                assert el('#homework section:visible').count()==1
                page.emulate_media(media='print')
                assert el('#homework section:visible').count()==1 and not el('#back-to-lesson').is_visible()
                page.emulate_media(media='screen')
            el('#back-to-lesson').click();expect(el('#heading')).to_have_text('Сравните два плана')
            answer('3');el('#next').click();page.reload()
            assert 'Найдите границу' in el('#heading').inner_text() and '#boundary' in page.url
            assert el('#homework section:visible').count()==2
            raw=page.evaluate("JSON.parse(sessionStorage.getItem('mathexam.profile16.repayment.v1'))")
            old=raw['records'][2]
            for field in ('paymentV','paymentG','firstTransfer'):old.pop(field,None)
            page.evaluate("(state)=>sessionStorage.setItem('mathexam.profile16.repayment.v1',JSON.stringify(state))",raw)
            page.reload();page.goto(address+'#transfer')
            expect(el('#feedback')).to_contain_text('Ранее')
            assert el('#yearPayments').is_hidden() and 'Ранее' in el('#feedback').inner_text()
            el('#next').click()
            assert 'только итоговая разность' in el('#results li').nth(2).inner_text()
            assert not errors, errors
            page.close()
        browser.close()


if __name__ == '__main__':
    mathematics()
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietFiles, directory=ROOT)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser_checks(f'http://127.0.0.1:{server.server_port}')
        finally:
            server.shutdown()
    print('PASS: ledger identities, optimality, homework and Chromium at four widths')
