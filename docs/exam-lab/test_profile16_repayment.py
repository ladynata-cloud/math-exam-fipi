"""Run with Python, Playwright and Chromium installed."""
from fractions import Fraction
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from os import environ
from shutil import which
from threading import Thread
from zipfile import ZipFile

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


def packaged_copies():
    html = 'docs/exam-lab/profile16-repayment-plans.html'
    pack = 'docs/exam-lab/downloads/profile16-repayment-plans.zip'
    source = (ROOT / html).read_bytes()
    with ZipFile(ROOT / pack) as single:
        assert single.testzip() is None
        assert single.read('Тренажёр.html') == source.replace(
            b'../../ege-profil/trainers/finance.html', b'https://mathexam.space/ege-profil/trainers/finance.html')
        for name in ('01_Ученик.pdf', '02_Учителю.pdf'):
            assert single.read(name).startswith(b'%PDF-')
    with ZipFile(ROOT / 'downloads/exam-lab/MathExam_School_Labs.zip') as school:
        assert school.testzip() is None
        assert school.read(pack) == (ROOT / pack).read_bytes()
        # The school builder changes only the navigation above the exercise.
        assert school.read(html).split(b'<script>', 1)[1] == source.split(b'<script>', 1)[1]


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
            assert 'общие выплаты за три года' in el('#feedback').inner_text()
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
            page.reload()
            assert el('#paymentV').input_value() == '360/2' and not el('#paymentG').input_value()
            answer('0')
            assert not el('#help').is_enabled() and not el('#solved').is_visible()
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
            el('#paymentV').fill('180');el('#paymentG').fill('400')
            answer('0')
            expect(el('#feedback')).to_contain_text('плану Г')
            expect(el('#guidance')).to_contain_text('плану Г')
            page.reload()
            expect(el('#feedback')).to_contain_text('плану Г')
            el('#paymentG').fill('100')
            assert not el('#feedback').inner_text()
            answer('0')
            expect(el('#feedback')).to_contain_text('только проценты')
            el('#help').click()
            expect(el('#guidance')).to_contain_text('20%')
            el('#paymentV').fill('500');el('#paymentG').fill('180')
            answer('0')
            expect(el('#feedback')).to_contain_text('местами')
            el('#paymentV').fill('180');el('#paymentG').fill('500.000000000000001')
            answer('0');assert not el('#solved').is_visible()
            el('#paymentG').fill('500')
            answer('1');assert 'за все три года' in el('#feedback').inner_text()
            el('#help').click()
            assert 'за все три года' in el('#guidance').inner_text()
            assert '974' not in el('#guidance').inner_text()
            answer('0')
            assert not el('#guidance').inner_text()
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
            for field in ('paymentV','paymentG','firstTransfer','checkedTransfer','focus'):old.pop(field,None)
            page.evaluate("(state)=>sessionStorage.setItem('mathexam.profile16.repayment.v1',JSON.stringify(state))",raw)
            page.reload();page.goto(address+'#transfer')
            expect(el('#feedback')).to_contain_text('Ранее')
            assert el('#yearPayments').is_hidden() and 'Ранее' in el('#feedback').inner_text()
            el('#next').click()
            assert 'только итоговая разность' in el('#results li').nth(2).inner_text()
            # An unfinished attempt from the previous version still needs both payments.
            old.update(done=False, independent=False, attempts=1, hints=0, value='0')
            raw['index']=2
            page.evaluate("(state)=>sessionStorage.setItem('mathexam.profile16.repayment.v1',JSON.stringify(state))",raw)
            page.reload()
            page.goto(address+'#transfer')
            expect(el('#yearPayments')).to_be_visible()
            answer('0')
            assert not el('#solved').is_visible()
            el('#paymentV').fill('180')
            el('#paymentG').fill('500')
            answer('0')
            assert el('#solved').is_visible()
            if width == 390:
                # The older page writes the same record and leaves newer fields untouched.
                def reopen_transfer(**fields):
                    old.update(fields)
                    page.evaluate("(s)=>sessionStorage.setItem('mathexam.profile16.repayment.v1',JSON.stringify(s))", raw)
                    page.reload()
                    expect(el('#heading')).to_have_text('Самостоятельный перенос')

                for v, g, checked in [('100', '400', False), ('100', '400', True),
                                      ('180', '500', False), ('180', '500', 'true'),
                                      ('180', '500.000000000000001', True), (None, '500', True)]:
                    reopen_transfer(done=True, independent=True, attempts=1, value='0',
                                    paymentV=v, paymentG=g, checkedTransfer=checked)
                    assert el('#yearPayments').is_hidden()
                    assert 'Ранее' in el('#feedback').inner_text()
                    el('#next').click()
                    result=el('#results li').nth(2).inner_text()
                    assert 'только итоговая разность' in result and 'самостоятельно' not in result
                    assert not page.evaluate("JSON.parse(sessionStorage.getItem('mathexam.profile16.repayment.v1')).records[2].independent")
                    page.goto(address+'#transfer')

                for invalid in ['1', '0/0', '1e-30', None]:
                    reopen_transfer(done=True, independent=True, value=invalid,
                                    paymentV='180', paymentG='500', checkedTransfer=True)
                    assert el('#yearPayments').is_visible() and not el('#solved').is_visible()
                    assert el('#value').is_enabled()
                # Exact equivalents still count. A rounded decimal never does.
                reopen_transfer(done=True, independent=True, attempts=1, value='−0/7',
                                paymentV='360/2', paymentG='500,0', checkedTransfer=True,
                                firstTransfer={'paymentV':'360/2', 'paymentG':'500,0','difference':'−0/7'})
                assert el('#yearPayments').is_visible() and el('#solved').is_visible()
                expect(el('#feedback')).to_have_text('Верно.')
                el('#next').click()
                assert 'с первой попытки самостоятельно' in el('#results li').nth(2).inner_text()
            assert not errors, errors
            page.close()
        browser.close()


if __name__ == '__main__':
    mathematics()
    packaged_copies()
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietFiles, directory=ROOT)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser_checks(f'http://127.0.0.1:{server.server_port}')
        finally:
            server.shutdown()
    print('PASS: ledger identities, optimality, homework and Chromium at four widths')
