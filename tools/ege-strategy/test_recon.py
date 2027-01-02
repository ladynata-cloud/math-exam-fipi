"""Serve repository at BASE_URL, then run python tools/ege-strategy/test_recon.py."""
import os
import re
import subprocess
from playwright.sync_api import sync_playwright

URL = os.environ.get('BASE_URL', 'http://127.0.0.1:8765').rstrip('/') + '/ege-profil/trainers/part2-recon.html'


def test_recon():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'))
        page = browser.new_page(viewport={'width':390, 'height':700})
        page.set_default_timeout(3000)
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.goto(URL+'?clean=1')
        click = page.locator
        def tap(selector):
            click(selector).click()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        def task(n):
            tap(f'[data-task="{n}"]')
        def action(name):
            tap(f'[data-action="{name}"]')
        def option(n, message=None):
            tap(f'[data-option="{n}"]')
            if message:
                assert message in click('#recon [role=status]').inner_text()
        def answer(n, value, message=None):
            area = click(f'[data-card="{n}"]')
            area.locator('input').fill(value)
            area.locator('form > button.primary').click()
            if message:
                assert message in area.locator('[role=status]').inner_text()
            else:
                assert area.locator('.success').first.is_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        def print_check():
            page.emulate_media(media='print')
            assert not click('main').is_visible()
            data = page.pdf(prefer_css_page_size=True)
            assert len(re.findall(rb'/Type\s*/Page\b',data))==1
            text = subprocess.check_output(['pdftotext','-','-'], input=data).decode()
            assert '№19а' in text and '21,5' not in text and 'В чистовик' not in text
            page.emulate_media(media='screen')

        assert click('html.clean-course').count()==1
        assert click('[data-bet]').count()==5
        assert click('[data-action=begin]').is_disabled()
        for n in (14,19,17,15):
            tap(f'[data-bet="{n}"]')
        assert click('[data-bet][aria-pressed=true]').count()==3
        page.reload()
        action('begin')
        option(0,'направления')
        option(1,'параллельны')
        option(3,'длины')
        tap('[data-help] summary')
        page.reload()
        assert click('[data-help] p').is_visible()
        option(2)
        tap('[data-more] summary')
        answer(14,'3','перпендикуляр')
        answer(14,'2,4')
        assert click('[data-more] .success').is_visible()
        task(17)
        option(0,'соседние')
        option(1,'разносторонний')
        assert click('article circle').count()==0
        option(2)
        assert click('article circle').count()==1
        option(1,'лучи')
        option(2,'вершина')
        option(0)
        tap('[data-more] summary')
        answer(17,'8','ABA₁')
        answer(17,'6')
        assert click('[data-more] .success').is_visible()
        task(19)
        action('no')
        for value,phrase in [('2 0 4 5 29','ноль'),('1 2 4','ровно'),('1 2 3 x 4','целые'),
                             ('1 2 2 4 5','2 повторяется'),('3 6 9 12 15','кратны'),
                             ('1 2 4 5 7','равна 19'),('2 4 5 7 8','другого остатка'),
                             ('1 2 3 4 30','2 + 3 = 5'),('1 2 4 5 77','больше 40')]:
            answer(19,value,phrase)
        page.reload()
        assert click('#recon input').input_value()=='1 2 4 5 77'
        answer(19,'13, 7 11,5,4')
        assert '4 + 5 + 7 + 11 + 13' in click('.success').inner_text()
        page.reload()
        assert 'Обоснование требует сверки' in click('[data-card="19"] [data-proof="proof_pending"]').inner_text()
        task(15)
        option(0,'−2')
        option(1,'нуля')
        option(2)
        option(0,'+6')
        option(2,'сумму')
        option(1)
        for n in [2,5,6,7,8,9,12]:
            tap(f'[data-axis="{n}"]')
        action('checkAxis')
        assert 'точке 2' in click('#recon [role=status]').inner_text()
        page.reload()
        tap('[data-axis="7"]')
        action('checkAxis')
        assert '(2; 5]' in click('.success').inner_text()
        task(16)
        for value, phrase in [('17,2','Шаги'),('17','Шаги'),('53,2','800'),('344','переплата'),('12','сумму')]:
            answer(16,value,phrase)
        answer(16,'16')
        print_check()
        action('mirror')
        answer('p1','45','высоту')
        answer('p1','90')
        answer('p2','2 2 2 34','повторяется')
        answer('p2','2 6 12 20','делится на 4')
        answer('p2','3 6 14 17','Произведение')
        answer('p2','2 10 14 6','наибольшее')
        answer('p2','2 6 14 18')
        action('passport')
        result=click('#recon').inner_text()
        assert 'Принято ответов — 7 из 7' in result and 'Решено' not in result
        assert result.count('обоснование требует сверки') == 7
        click('#recon a').click()
        page.wait_for_url('**/*week-check*', wait_until='load')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert 'clean=1' in page.url and 'week-check' in page.url
        answer('w1','4','отрицательные')
        answer('w1','5')
        answer('w2','25','окружность')
        answer('w2','65')
        assert '2 из 2' in click('#recon').inner_text()
        for n in (14,15,16,17,19):
            page.goto(URL+f'?task={n}')
            assert click(f'[data-card="{n}"]').is_visible()
        assert not errors, errors
        browser.close()
        print('part2-recon OK')


if __name__ == '__main__':
    test_recon()
