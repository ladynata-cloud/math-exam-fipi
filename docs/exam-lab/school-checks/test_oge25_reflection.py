"""Mathematical certificates and offline Chromium exercise of the reflection laboratory."""
import argparse
from fractions import Fraction
from math import hypot, isclose
from pathlib import Path
import os
import shutil
from playwright.sync_api import sync_playwright

CASES = [
    ('lesson',6,9,20,0,20,8,25),
    ('transfer',6,8,14,8,12,8,20),
    ('later',3,9,16,3,9,4,20),
    ('week',12,5,21,4,9,9,28),
]

def math_checks():
    n=0
    for a in range(1,11):
        for b in range(1,11):
            for L in range(3,21):
                U=Fraction(a*L,a+b)
                assert U*(a+b)==a*L;n+=1
                # Squared slopes certify the sign of the change in broken length
                # without roundoff, including endpoints and exact minimizers.
                for m in range(L+1):
                    sign_expression=m*m*(b*b+(L-m)**2)-(L-m)**2*(a*a+m*m)
                    assert (sign_expression>0)-(sign_expression<0)==(m>U)-(m<U);n+=1
                assert isclose(hypot(a,U)+hypot(b,L-U),hypot(L,a+b));n+=1
    for case,a,b,L,lo,hi,x,length in CASES:
        assert max(lo,min(hi,Fraction(a*L,a+b)))==x;n+=1
        assert hypot(a,x)+hypot(b,L-x)==length;n+=1
        for quarter in range(4*lo,4*hi+1):
            at=quarter/4
            assert hypot(a,at)+hypot(b,L-at)>=length;n+=1
    # The second A/B form is an isometry, not a harder task.
    for quarter in range(49):
        p=quarter/4
        assert isclose(hypot(3,p)+hypot(6,12-p),hypot(6,12-p)+hypot(3,p));n+=1
        assert (7<=p<=12)==(0<=12-p<=5);n+=1
    for a,b,free,edge in [(3,6,4,7),(6,3,8,5)]:
        assert Fraction(12*a,a+b)==free and hypot(a,free)+hypot(b,12-free)==15;n+=1
        assert isclose(hypot(a,edge)+hypot(b,12-edge),58**.5+61**.5);n+=1
    return n

def ui_checks(page,url):
    n=0; errors=[]
    page.on('pageerror',lambda err: errors.append(str(err)))
    for width in [320,390,768,1280]:
        page.set_viewport_size({'width':width,'height':820})
        for case,a,b,L,lo,hi,x,f in CASES:
            page.goto(url+'#'+case)
            assert page.locator('#hint').is_disabled();n+=1
            assert page.locator('#mathBox').is_hidden();n+=1
            assert page.locator('#stage .aux').count()==0;n+=1
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');n+=1
    for i,(case,a,b,L,lo,hi,x,f) in enumerate(CASES):
        page.goto(url+'#'+case)
        # On alternating cases, create the mirror of A or B through the actual inputs.
        a_mirror=(i%2==0)
        page.locator('#px').fill(str(0 if a_mirror else L))
        page.locator('#py').fill(str(-a if a_mirror else -b))
        page.locator('#place').click()
        assert 'точка P' in page.locator('#record').inner_text();n+=1
        page.locator('[data-to="'+('B' if a_mirror else 'A')+'"]').click()
        assert page.locator('#stage text').filter(has_text='U').count()==1;n+=1
        assert 'пересёк' in page.locator('#moveMsg').inner_text();n+=1
        page.locator('#xAns').fill(str(x));page.locator('#sumAns').fill(str(f))
        page.locator('#check').click();assert 'обоснование' in page.locator('#fb').inner_text();n+=1
        page.locator('#oral').check()
        if i==1:
            page.locator('#xAns').fill('6');page.locator('#check').click()
            assert 'пределами' in page.locator('#fb').inner_text();n+=1
            page.locator('#hint').click();assert 'заменить' in page.locator('#hintText').inner_text();n+=1
            page.locator('#xAns').fill(str(x))
        page.locator('#check').click();assert 'Обе длины верны' in page.locator('#fb').inner_text();n+=1
        assert ('с помощью' if i==1 else 'без подсказок') in page.locator('#record').inner_text();n+=1
        page.reload();assert page.locator('#sumAns').input_value()==str(f);n+=1
        page.locator('#teacher > summary').click();page.locator('#keyBtn').click()
        assert ('луч PE' in page.locator('#key').inner_text())==(case in ['transfer','week']);n+=1
        page.locator('#grade').select_option('2');assert '2 из 2' in page.locator('#record').inner_text();n+=1
        page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
        page.emulate_media(media='print')
        assert page.locator('#printCard').is_visible() and page.locator('#key').is_hidden();n+=1
        assert 'Отразим' not in page.locator('#printCard').inner_text();n+=1
        page.emulate_media(media='screen')
    page.locator('#retry').click();assert page.locator('#hint').is_disabled();n+=1
    page.locator('#px').fill('not-a-number');page.locator('#place').click()
    assert 'две координаты' in page.locator('#moveMsg').inner_text();n+=1
    page.get_by_text('Записать свой первый ход',exact=True).click()
    page.locator('#idea').fill('Сравню длины геометрически.');page.locator('#saveIdea').click()
    assert 'собственная запись' in page.locator('#record').inner_text();n+=1
    # Both routes get both forms. Only the order of measurements and construction changes.
    page.locator('#teacher > summary').first.click();page.locator('#trial > summary').click()
    for form,free,edge in [('one',4,'7 ≤ p ≤ 12'),('two',8,'0 ≤ p ≤ 5')]:
        page.locator('#trialForm').select_option(form)
        for route in ['experiment','construction']:
            page.locator('#trialRoute').select_option(route)
            page.locator('#trialReset').click()
            assert page.locator('#trialMeasure').is_visible()==(route=='experiment');n+=1
            assert page.locator('#trialHoldout').is_hidden();n+=1
            if route=='construction':page.locator('#trialNext').click()
            page.locator('#trialSlider').fill(str(free))
            assert '≈ 15.' in page.locator('#trialReading').inner_text();n+=1
            if route=='experiment':
                page.locator('#trialNext').click();assert page.locator('#trialMeasure').is_hidden();n+=1
            page.locator('#trialTransfer').click()
            assert edge in page.locator('#trialHoldout').inner_text();n+=1
            assert page.locator('#trialMeasure').is_hidden() and page.locator('#trialNext').is_hidden();n+=1
    assert not errors, errors;n+=1
    return n

def classroom_checks(page, url):
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    for case, _, _, _, lo, hi, answer, length in CASES:
        page.goto(url + '#' + case)
        page.locator('#lessonTools > summary').click()
        link = page.locator('#lessonLink')
        assert link.get_attribute('href') == '?view=lesson#' + case
        # The input fallback also works from an extracted, offline ZIP.
        page.evaluate("Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})")
        page.locator('#copyLesson').click()
        assert page.locator('#lessonLinkText').input_value() == (
            'https://mathexam.space/exam-lab/oge25.html?view=lesson#' + case)
        link.click()
        assert page.locator('#stage').is_visible() and page.locator('#firstQuestion').is_visible()
        assert page.locator('#buildBox').is_hidden() and page.locator('#mathBox').is_hidden()
        assert page.locator('#teacher, #key, #trial, #lessonTools').count() == 0
        assert page.locator('#tabs').is_hidden()
        page.evaluate('window.scrollTo(0, 0)')
        for control in ['#firstQuestion', '#moveM', '#saveGuess']:
            assert page.locator(control).evaluate(
                'el => el.getBoundingClientRect().top >= 0 && el.getBoundingClientRect().bottom <= innerHeight')
        page.locator('#fullStatement summary').click()
        assert 'AH и BK' in page.locator('#condition').inner_text()
        page.locator('#fullStatement summary').click()
        page.locator('#stage').click()
        assert page.locator('#mathBox').is_hidden()
        guess = lo if lo != answer else hi
        page.locator('#moveM').fill(str(guess))
        assert page.locator('#mathBox').is_hidden()
        page.locator('#saveGuess').click()
        assert page.locator('#buildBox').is_visible() and page.locator('#mathBox').is_visible()
        assert page.locator('#buildHeading').evaluate('el => el === document.activeElement')
        assert str(guess) in page.locator('#savedGuess').inner_text()
        page.locator('#proof').fill('Своё обоснование обсужу с преподавателем.')
        page.locator('#xAns').fill(str(answer))
        page.locator('#sumAns').fill(str(length))
        page.locator('#check').click()
        assert 'Обе длины верны' in page.locator('#fb').inner_text()
        page.reload()
        assert page.locator('#proof').input_value().startswith('Своё')
        assert page.locator('#key').count() == 0 and page.locator('#saveGuess').is_hidden()
        if case == 'lesson':
            page.locator('#afterLesson').click()
            page.wait_for_url('**/*?view=lesson#transfer')
            page.locator('#mathBox').wait_for(state='hidden')
            page.go_back()
            page.locator('#savedGuess').wait_for(state='visible')
        if case == 'week':
            assert page.locator('#afterLesson').is_hidden()
        page.locator('#retry').click()
        assert page.locator('#saveGuess').is_visible() and page.locator('#mathBox').is_hidden()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    return len(CASES)



def first_move_history(page, url):
    record = page.locator('#record')
    page.goto(url + '?view=lesson#lesson')
    page.locator('#moveM').fill('10')
    page.locator('#saveGuess').click()
    page.locator('#retry').click()
    page.locator('#moveM').fill('8')
    page.locator('#saveGuess').click()
    page.reload()
    report = record.inner_text()
    assert 'HM = 10' in report and 'HM = 8' in report, report
    assert 'до подсказок' in report and 'до ключа' in report

    page.goto(url + '#lesson')
    page.get_by_text('Записать свой первый ход', exact=True).click()
    original = 'Сравню обе длины с длиной одного отрезка.'
    page.locator('#idea').fill(original)
    page.locator('#saveIdea').click()
    page.locator('#teacher > summary').click()
    page.locator('#keyBtn').click()
    page.locator('#idea').fill('Теперь построю отражение.')
    page.locator('#saveIdea').click()
    page.locator('#retry').click()
    page.reload()
    assert original in record.inner_text()
    assert 'до ключа' in record.inner_text()
    assert 'Ключ открыт' in record.inner_text()
    assert 'HM = 10' not in record.inner_text()

    page.goto(url + '#week')
    page.locator('#teacher > summary').click()
    page.locator('#keyBtn').click()
    page.get_by_text('Записать свой первый ход', exact=True).click()
    page.locator('#idea').fill('После разбора построю точку.')
    page.locator('#saveIdea').click()
    assert 'после открытия ключа' in record.inner_text()

    # A previous release kept editable text and counters. They cannot establish
    # what the initial idea said or whether it preceded opening the answer key.
    page.evaluate("""() => {
      const key = 'mathexam.oge25.reflect.v1';
      const data = JSON.parse(localStorage.getItem(key));
      const previous = {...data.week};
      delete previous.initialMove;
      previous.ideas = 'Старая отредактированная запись';
      data.later = previous;
      localStorage.setItem(key, JSON.stringify(data));
    }""")
    page.goto(url + '#later')
    page.reload()
    assert 'Первоначальный ход не был сохранён' in record.inner_text()
    assert page.locator('#idea').input_value() == 'Старая отредактированная запись'
    page.locator('#retry').click()
    assert 'Первоначальный ход не был сохранён' in record.inner_text()
    page.goto(url + '?view=lesson#lesson')
    assert 'HM = 10' in record.inner_text()


    # Two tabs may both load before any answer has been saved.
    peer = page.context.new_page()
    page.goto(url + '?view=lesson#transfer')
    peer.goto(url + '?view=lesson#transfer')
    page.locator('#moveM').fill('10')
    page.locator('#saveGuess').click()
    peer.locator('#moveM').fill('8')
    peer.locator('#saveGuess').click()
    assert 'HM = 10' in peer.locator('#savedGuess').inner_text()
    page.reload()
    assert 'HM = 10' in record.inner_text() and 'HM = 8' not in record.inner_text()

    # Opening the key in another tab cannot erase answers, or give the first
    # tab credit for solving unaided after that key was shown.
    page.goto(url + '#transfer')
    peer.goto(url + '#transfer')
    page.get_by_text('Записать свой первый ход', exact=True).click()
    page.locator('#idea').fill('Отражу точку и сравню длины.')
    page.locator('#saveIdea').click()
    page.locator('#proof').fill('Кратчайший путь проходит вдоль отрезка.')
    page.locator('#xAns').fill('8')
    page.locator('#sumAns').fill('20')
    peer.locator('#teacher > summary').click()
    peer.locator('#keyBtn').click()
    page.locator('#check').click()
    page.reload()
    assert page.locator('#proof').input_value().startswith('Кратчайший')
    assert page.locator('#xAns').input_value() == '8'
    assert page.locator('#sumAns').input_value() == '20'
    report = record.inner_text()
    assert 'Ключ открыт' in report and 'Длины найдены с помощью' in report, report
    assert 'Длины найдены без подсказок' not in report
    peer.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('file',nargs='?',default=str(Path(__file__).with_name('oge25.html')))
    args=parser.parse_args()
    print('Math:',math_checks())
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
        try:
            url = Path(args.file).resolve().as_uri()
            print('Chromium:', ui_checks(browser.new_page(), url))
            mobile = browser.new_page(viewport={'width':320,'height':640})
            print('Classroom Chromium:', classroom_checks(mobile, url), 'scenarios passed')
            for width in (320, 390, 1280):
                with browser.new_context(viewport={'width': width, 'height': 820}) as context:
                    first_move_history(context.new_page(), url)
            print('First move, retry, key, legacy records: 3 widths passed')
        finally:browser.close()
