"""Independent mathematical references and browser checks for the two proof lessons."""
import argparse
from fractions import Fraction
from math import cos, dist, isclose, radians, sin
from pathlib import Path
import os
from playwright.sync_api import expect, sync_playwright

FILES = Path(__file__).resolve().parent
ROOT = FILES.parents[2]


def check_math():
    counts = {}
    for n in range(1, 201):
        by_squares = {(x, y) for x in range(2, (n + 1) // 2 + 1)
                      for y in range(1, x) if x*x-y*y == n}
        by_factors = {((u+n//u)//2, (n//u-u)//2) for u in range(1, n+1)
                      if u*u < n and n % u == 0 and (u+n//u) % 2 == 0}
        assert by_squares == by_factors, n
        counts[n] = len(by_squares)
    assert [n for n in range(30, 37) if not counts[n]] == [30, 34]
    assert [i for i in range(11, 32, 2) if counts[i] == 1] == [11,13,17,19,23,25,29,31]
    assert (counts[45], counts[48], counts[36], counts[60]) == (3, 3, 1, 2)
    examined = 0
    for b in range(6, 19):
        for c in range(6, 19):
            for angle in range(26, 155, 3):
                co, si = cos(radians(angle)), sin(radians(angle))
                a, bpoint, cpoint = (0,0), (b,0), (c*co,c*si)
                e, f = (b*co**2,b*co*si), (c*co,0)
                center = ((b+cpoint[0])/2,cpoint[1]/2)
                side = dist(bpoint,cpoint)
                assert isclose(dist(center,e), side/2, rel_tol=1e-9)
                assert isclose(dist(center,f), side/2, rel_tol=1e-9)
                assert isclose(dist(e,f), side*abs(co), rel_tol=1e-9, abs_tol=1e-9)
                assert isclose(dist(a,e), b*abs(co), rel_tol=1e-9)
                examined += 1
    assert (Fraction(9,15)*13, Fraction(12*5,3), 169*Fraction(5,13)**2) == (Fraction(39,5),20,25)
    # Reconstruct the different diameter in the delayed probe using coordinates.
    co, si = cos(radians(70)), sin(radians(70))
    b, c = 5, 6
    e, f = (b*co**2,b*co*si), (c*co,0)
    h = (f[0], (b-f[0])*co/si)
    mid = (h[0]/2,h[1]/2)
    assert isclose(dist(mid,e),dist(mid,f), rel_tol=1e-9)
    ue, uf = (e[0]-mid[0], e[1]-mid[1]), (f[0]-mid[0],f[1]-mid[1])
    assert isclose((ue[0]*uf[0]+ue[1]*uf[1])/dist(mid,e)**2,cos(radians(140)),rel_tol=1e-9)
    print(f'Math: {examined} projected configurations, 200 complete integer enumerations, 8 task references.')


def check_browser(chrome):
    # Serve the actual checkout with no external dependencies, using Playwright routing.
    case_answers = {'geometry':['39/5','20','25','140'],
                    'number':['(23,22); (7,2); (9,6)', '34, 30', '(10;8)', '8']}
    stages = ['lesson','transfer','home','week']
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome,args=['--no-sandbox'])
        for width in (320, 390, 1280):
            context = browser.new_context(viewport={'width':width, 'height':850})
            def serve(route):
                from urllib.parse import urlparse
                url = urlparse(route.request.url)
                if url.netloc != 'lesson.local':
                    route.abort()
                    return
                target = ROOT / url.path.lstrip('/')
                if url.path.endswith('/'):
                    target /= 'index.html'
                if target.is_file() and target.resolve().is_relative_to(ROOT):
                    route.fulfill(path=str(target))
                else:
                    route.fulfill(status=404, body='Unavailable')
            context.route('**/*',serve)
            page = context.new_page()
            page.on('pageerror',lambda error:errors.append(str(error)))
            for family, answers in case_answers.items():
                page.goto('https://lesson.local/exam-lab/methods/index.html')
                page.locator('a[href*="paired-proofs/index.html?family='+family+'"]').click()
                for stage, correct in zip(stages, answers):
                    page.locator('#stageLinks a[href$="stage='+stage+'"]').click()
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    expect(page.locator('#work')).to_be_hidden()
                    expect(page.locator('a[href*="teacher.html"]')).to_have_count(0)
                    if stage=='lesson':
                        page.locator('#idea').fill('Проверю ограничение в условии')
                        page.locator('#ideaForm [type=submit]').click()
                        page.locator('#modelButton').click()
                        slider = page.locator('#model input[type=range]')
                        slider.focus()
                        previous = page.locator('#measure').inner_text()
                        slider.press('ArrowRight')
                        assert previous != page.locator('#measure').inner_text()
                        if family=='geometry':
                            page.locator('#circle').check()
                            expect(page.locator('#model svg circle')).to_have_count(1)
                        page.locator('#modelButton').click()
                        expect(page.locator('#model')).to_be_hidden()
                        for n in (1,2,3):
                            page.locator('#hint').click()
                            expect(page.locator('#hints li')).to_have_count(n)
                        expect(page.locator('#hint')).to_be_disabled()
                        page.reload()
                        expect(page.locator('#first')).to_contain_text('Проверю ограничение')
                        expect(page.locator('#hints li')).to_have_count(3)
                        expect(page.locator('#aid')).to_contain_text('модель открыта')
                    else:
                        page.locator('#stuck').click()
                        expect(page.locator('#first')).to_contain_text('Пока не вижу')
                        expect(page.locator('#support')).to_be_hidden()
                    page.locator('#proof').fill('Доказательство на проверку преподавателю')
                    wrongs = ['13abc', '13/0', '13'] if family=='geometry' else ['x', '(4,0)', '(3,2)']
                    for tries, wrong in enumerate(wrongs,1):
                        page.locator('#answer').fill(wrong)
                        page.locator('#answerForm button').click()
                        expect(page.locator('#aid')).to_contain_text('Попыток ответа: '+str(tries)+'.')
                        assert 'Ответ совпал' not in page.locator('#feedback').inner_text()
                        assert page.locator('#feedback').inner_text()
                    if family=='number' and stage=='lesson':
                        for wrong, expected in [('(7,2)', 'Продолжи поиск'),('(7,2);(7,2)', 'повторяется')]:
                            page.locator('#answer').fill(wrong)
                            page.locator('#answerForm button').click()
                            expect(page.locator('#feedback')).to_contain_text(expected)
                    page.locator('#answer').fill(correct)
                    page.locator('#answerForm button').click()
                    expect(page.locator('#feedback')).to_contain_text('для проверки преподавателем')
                    expect(page.locator('#next')).to_be_visible() if stage!='week' else expect(page.locator('#next')).to_be_hidden()
                    page.reload()
                    expect(page.locator('#feedback')).to_contain_text('Ответ совпал')
                    page.locator('#history summary').click()
                    expect(page.locator('#firstAnswer')).to_contain_text(wrongs[0])
                    expect(page.locator('#firstProof')).to_contain_text('Доказательство на проверку преподавателю')
                    expect(page.locator('#firstHelp')).to_contain_text('подсказок — 3' if stage=='lesson' else 'без модели, подсказок — 0')
                    raw = page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))','mx.paired-proofs.v1.'+family+'.'+stage)
                    assert raw['firstAnswer']==wrongs[0] and raw['attempts']>=4 and raw['submittedProof']
                    page.locator('#proof').fill('Исправленная версия')
                    expect(page.locator('#feedback')).to_contain_text('Черновик изменён')
                    expect(page.locator('#next')).to_be_hidden()
                    if family=='geometry' and stage=='lesson':
                        for alternate in ['7,8','7.80','78/10','+39/5']:
                            page.locator('#answer').fill(alternate)
                            page.locator('#answerForm button').click()
                            expect(page.locator('#feedback')).to_contain_text('Ответ совпал')
                page.goto('https://lesson.local/docs/exam-lab/paired-proofs/teacher.html#'+family)
                expect(page.locator('#'+family+' tbody tr')).to_have_count(6)
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            context.close()
        without_locks = "Object.defineProperty(navigator,'locks',{value:undefined})"
        for database_only in (False, True):
            context = browser.new_context()
            context.route('**/*', serve)
            if database_only:
                context.add_init_script(without_locks)
            first_tab, second_tab = context.new_page(), context.new_page()
            url = 'https://lesson.local/docs/exam-lab/paired-proofs/index.html?family=geometry'
            for tab in (first_tab, second_tab):
                tab.goto(url)
            first_tab.locator('#idea').fill('Первый ход A')
            first_tab.locator('#ideaForm [type=submit]').click()
            expect(second_tab.locator('#first')).to_contain_text('Первый ход A')
            first_tab.locator('#hint').click()
            expect(second_tab.locator('#hints li')).to_have_count(1)
            for tab, answer, proof in ((second_tab, '13', 'Первая запись B'), (first_tab, '7,8', 'Исправление A')):
                tab.locator('#answer').fill(answer)
                tab.locator('#proof').fill(proof)
                tab.locator('#answerForm button').click()
                expect(tab.locator('#feedback')).not_to_be_empty()
            expect(second_tab.locator('#aid')).to_contain_text('Попыток ответа: 2')
            # Both forms submit at the same wall-clock time, before receiving the peer's update.
            for expected in (4,6,8,10):
                start = first_tab.evaluate('Date.now() + 180')
                for tab in (first_tab, second_tab):
                    tab.evaluate('(time)=>setTimeout(()=>document.querySelector("#answerForm").requestSubmit(),time-Date.now())', start)
                for tab in (first_tab, second_tab):
                    expect(tab.locator('#aid')).to_contain_text(f'Попыток ответа: {expected}.')
            first_tab.reload()
            record = first_tab.evaluate('JSON.parse(localStorage.getItem("mx.paired-proofs.v1.geometry.lesson"))')
            assert (record['first'],record['firstAnswer'],record['firstProof'],record['hints'],record['attempts']) == (
                'Первый ход A','13','Первая запись B',1,10)
            assert 'подсказок — 1' in record['firstSupport']
            # Close the submitting tab while another client owns the persistent write turn.
            if database_only:
                first_tab.evaluate("""async()=>{
                  const database = await openWriterDatabase();
                  let hold = true;
                  window.releaseLesson = ()=>{ hold = false; };
                  const queue = database.transaction('turns','readwrite').objectStore('turns');
                  await new Promise(ready=>{
                    function wait() {
                      const request = queue.get('hold');
                      request.onsuccess = ()=>{ready(); if (hold) wait();};
                    }
                    wait();
                  });
                }""")
            else:
                first_tab.evaluate("""()=>new Promise(ready=>navigator.locks.request(
                  'mx.paired-proofs.v1.geometry.lesson',()=>new Promise(release=>{
                    window.releaseLesson = release; ready();
                  })
                ))""")
            second_tab.locator('#answer').fill('39/5')
            second_tab.locator('#proof').fill('Последнее обоснование перед закрытием вкладки')
            second_tab.evaluate("document.querySelector('#answerForm').requestSubmit()")
            second_tab.close()
            first_tab.evaluate("window.releaseLesson()")
            first_tab.reload()
            expect(first_tab.locator('#aid')).to_contain_text('Попыток ответа: 11.')
            expect(first_tab.locator('#feedback')).to_contain_text('Ответ совпал')
            # Re-reading the same receipt is idempotent; intermediate proofs have been compacted.
            first_tab.evaluate("""()=>{ const root='mx.paired-proofs.v1.geometry.lesson';
              const saved=JSON.parse(localStorage.getItem(root));
              if (saved.submittedProof!=='Последнее обоснование перед закрытием вкладки') throw Error('proof lost');
              const events=Object.entries(localStorage).filter(([k])=>k.startsWith(root+'.event.'));
              if (events.filter(([k,v])=>JSON.parse(v).kind==='submit').length!==2) throw Error('unbounded proof history');
              if (events.filter(([k,v])=>JSON.parse(v).kind==='count').length!==9) throw Error('attempt count lost');
              const [key,value]=events.at(-1); localStorage.setItem(key,value);
            }""")
            first_tab.reload()
            expect(first_tab.locator('#aid')).to_contain_text('Попыток ответа: 11.')
            context.close()
        # When neither coordinator works, each tab keeps its own record and explicitly says so.
        context = browser.new_context()
        context.route('**/*',serve)
        context.add_init_script(without_locks+";Object.defineProperty(window,'indexedDB',{value:undefined})")
        page = context.new_page()
        url = 'https://lesson.local/docs/exam-lab/paired-proofs/index.html?family=geometry'
        page.goto(url)
        key = 'mx.paired-proofs.v1.geometry.lesson'
        page.evaluate("""key=>{
          sessionStorage.clear();
          localStorage.setItem(key,JSON.stringify({first:'Старая запись',attempts:1,firstAnswer:'13',firstProof:'Первое обоснование',result:'проверь'}));
        }""",key)
        page.reload()
        other = context.new_page()
        other.goto(url)
        for tab,answer in ((page,'39/5'),(other,'13')):
            expect(tab.locator('#storage')).to_contain_text('только в этой вкладке')
            expect(tab.locator('#first')).to_contain_text('Старая запись')
            tab.locator('#answer').fill(answer)
            tab.locator('#proof').fill('Моя собственная проверка '+answer)
            tab.locator('#answerForm button').click()
            expect(tab.locator('#aid')).to_contain_text('Попыток ответа: 2.')
        for tab,answer in ((page,'39/5'),(other,'13')):
            tab.reload()
            expect(tab.locator('#answer')).to_have_value(answer)
            expect(tab.locator('#proof')).to_have_value('Моя собственная проверка '+answer)
            assert tab.evaluate('(k)=>JSON.parse(localStorage.getItem(k)).attempts',key)==1
        with other.expect_popup() as opened:
            other.evaluate("window.open(location.href,'_blank')")
        pupil = opened.value
        expect(pupil.locator('#storage')).to_contain_text('только в этой вкладке')
        expect(pupil.locator('#first')).to_contain_text('Старая запись')
        expect(pupil.locator('#proof')).not_to_have_value('Моя собственная проверка 13')
        assert not pupil.evaluate("Object.values(sessionStorage).some(v=>v.includes('Моя собственная проверка 13'))")
        pupil.close()
        expect(other.locator('#proof')).to_have_value('Моя собственная проверка 13')
        page.once('dialog',lambda dialog:dialog.accept())
        page.locator('#restart').click()
        expect(page.locator('#idea')).to_be_visible()
        other.reload()
        expect(other.locator('#aid')).to_contain_text('Попыток ответа: 2.')
        context.close()
        # Some browsers expose the APIs but refuse to open or write the database.
        for denial in (
            "Object.defineProperty(window,'indexedDB',{value:{open(){throw Error('denied')}}})",
            "IDBDatabase.prototype.transaction=function(){throw Error('read-only database')}"
        ):
            context=browser.new_context()
            context.route('**/*',serve)
            context.add_init_script("Object.defineProperty(navigator,'locks',{value:{request(){return Promise.reject(Error('denied'))}}});"+denial)
            tab=context.new_page();tab.goto(url)
            expect(tab.locator('#storage')).to_contain_text('только в этой вкладке')
            tab.locator('#idea').fill('Личная идея при запрете системных операций')
            tab.locator('#ideaForm [type=submit]').click()
            expect(tab.locator('#first')).to_contain_text('Личная идея')
            assert not tab.evaluate("Object.values(localStorage).some(v=>v.includes('Личная идея'))")
            context.close()
        # Blocked browser storage must still permit work for the current lesson.
        context = browser.new_context()
        context.route('**/*',serve)
        context.add_init_script('Object.defineProperty(window,"localStorage",{get(){throw Error("unavailable")}})')
        page=context.new_page()
        page.goto('https://lesson.local/docs/exam-lab/paired-proofs/index.html?family=geometry')
        page.locator('#stuck').click()
        expect(page.locator('#storage')).to_contain_text('недоступно')
        expect(page.locator('#answer')).to_be_visible()
        context.close()
        context = browser.new_context()
        context.route('**/*',serve)
        context.add_init_script("for (const k of ['localStorage','sessionStorage']) Object.defineProperty(window,k,{get(){throw Error('blocked')}})")
        page=context.new_page()
        page.goto(url)
        expect(page.locator('#storage')).to_contain_text('Перед закрытием или обновлением страницы')
        page.locator('#stuck').click()
        page.locator('#answer').fill('39/5')
        page.locator('#proof').fill('Проверка в памяти открытой страницы')
        page.locator('#answerForm button').click()
        expect(page.locator('#feedback')).to_contain_text('Ответ совпал')
        browser.close()
    assert not errors, errors
    print('Browser: two map entrances, eight independent tasks × three screen widths, three-level help, two models, persistence, guarded keys, two simultaneous tabs with both writing mechanisms, close before commit, independent tab fallback and memory-only mode.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chromium', default=os.getenv('CHROMIUM_BIN'))
    parser.add_argument('--math-only', action='store_true')
    args = parser.parse_args()
    check_math()
    if not args.math_only:
        check_browser(args.chromium)
