"""Exercise published paths with local bytes and isolated, disposable browser contexts."""
from pathlib import Path
from urllib.parse import urlsplit, unquote
import os, re
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
origin = "https://mathexam.space"
errors, missing = [], set()

def serve(route):
    url = urlsplit(route.request.url)
    if url.hostname != "mathexam.space":
        return route.abort()
    path = (root / unquote(url.path).lstrip("/")).resolve()
    if path.is_dir():
        path = path / "index.html"
    if path.is_relative_to(root) and path.is_file():
        return route.fulfill(path=path)
    missing.add(url.path)
    route.fulfill(status=404, body="Missing")

def page(width):
    p = browser.new_page(viewport={"width":width,"height":850}, reduced_motion="reduce")
    p.set_default_timeout(8000)
    p.route("**/*", serve)
    p.on("pageerror",lambda e: errors.append((p.url,e.stack or str(e))))
    return p

def visit(p, path):
    res = p.goto(origin+path)
    assert not res or res.ok, path

def fits(p):
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), p.url

def check_direct():
    p=page(360)
    for engine,n in [('start' if n<=12 else 'part-two',n) for n in range(1,20)]+[('start',16)]:
        target='/ege-profil/'+engine+'/index.html#fipi/2027/'+str(n)
        visit(p,target)
        p.locator('main h1').first.wait_for()
        initial=p.locator('main h1').first.inner_text()
        assert re.search(r'№\s*'+str(n)+r'(?!\d)',p.locator('main').first.inner_text()[:250])
        p.reload()
        assert p.locator('main h1').first.inner_text()==initial
        assert p.url==origin+target
        fits(p)
    p.close()
    print('20 direct entries including both finance routes and reloads')

def check_starters():
    p = page(320)
    visit(p, "/zadaniya/")
    links = p.locator(".mx-numbers a").evaluate_all("aa=>aa.map(a=>a.pathname)")
    assert len(set(links)) == len(links) == 65
    for path in links:
        visit(p, path)
        notes = p.locator(".mx-draft")
        assert notes.count() == (3 if path.startswith("/ege-profil/") else 2),path
        first, second = notes.nth(0),notes.nth(1)
        first.locator("button").press("Enter")
        first.locator("textarea").fill("Моя запись "+path)
        p.locator(".mx-pair").first.locator("summary").first.click()
        p.wait_for_function("document.querySelector('#mx-note-1 button').textContent.includes('открыт')")
        assert "открыт" not in second.inner_text()
        assert not second.locator("textarea").is_visible()
        fits(p)
        if path.startswith('/ege-profil/'):
            visit(p,"/ege-profil/")
            p.locator(".guide-journeys a").first.click()
        else:
            visit(p,"/zadaniya/")
            p.locator(".mx-recent").click()
        # The return link navigates to a fragment in another document. Wait
        # for the destination and validate restoration before testing F5.
        p.wait_for_url(lambda url: urlsplit(url).path == path, wait_until="load")
        first.locator("textarea").wait_for(state="visible")
        assert first.locator("textarea").input_value()=="Моя запись "+path, path
        assert "открыт" in first.inner_text(), path
        p.reload()
        assert first.locator("textarea").is_visible() and first.locator("textarea").input_value()=="Моя запись "+path
        assert "открыт" in first.inner_text() and second.locator("textarea").input_value()==""
        assert not p.locator(".mx-pair details[open]").count()
        fits(p)
    visit(p, links[-1]+"?board=1")
    assert not p.locator(".mx-draft").count()
    p.close()
    p=page(360)
    p.add_init_script("Object.defineProperty(window,'sessionStorage',{get(){throw Error('blocked')}})")
    visit(p,links[-1])
    p.locator("#mx-note-1 button").click()
    p.locator("#mx-note-1 textarea").fill("Тест")
    assert "недоступно" in p.locator("#mx-note-1").inner_text()
    p.close()
    print("65/65 drafts, returns and reloads, help isolation, board and blocked storage")

def check_guide():
    for width in (320,360,390,1280):
        p = page(width)
        visit(p, "/ege-profil/")
        assert p.locator(".profile-numbers a").count()==19
        p.locator('[data-guide="help"]').click()
        items = p.locator("#guide-help > details")
        assert items.count()==7
        for i,ok in enumerate((0,2,1,1,0,2,1)):
            item=items.nth(i)
            item.locator("summary").first.click()
            buttons=item.locator(".guide-probe button")
            buttons.nth(int(not ok)).click()
            if i==2:
                item.locator(".guide-probe summary").click()
            buttons.nth(ok).click()
            assert ("после разбора" if i==2 else "исправил") in item.inner_text(),item.inner_text()
            fits(p)
            path=item.locator(".guide-probe a").first.evaluate("a=>a.pathname")
            assert (root/path[1:]).exists(), path
        p.locator('[data-guide="solve"]').click()
        assert p.locator(".profile-numbers").is_visible()
        fits(p)
        p.close()
    print('7 probes x 4 widths, error, self-correction and guided retry')

def check_lesson():
    p=page(360)
    visit(p,"/ege-profil/")
    p.locator('.guide-journeys a[href$="angle-to-proof.html"]').click()
    p.locator("#small").click()
    assert "52°" not in p.locator("#exercise").inner_text()
    p.locator("#a").fill("52")
    p.locator("#b").fill("52")
    p.locator("#verify").click()
    assert 'вторую' in p.locator('#reply').inner_text()
    p.reload()
    assert p.locator('#a').input_value()=='52'
    p.locator("#b").fill("128°")
    p.locator("#verify").click()
    assert 'Самоисправление' in p.locator('#status').inner_text()
    p.locator('#steps a').nth(1).click()
    p.locator('#draft').fill('Две дуги вместе составляют окружность')
    p.locator('#navMap').click()
    p.locator('.guide-journeys a').first.click()
    assert p.locator('#draft').input_value().startswith('Две')
    p.locator('#tip').click()
    p.keyboard.press('Escape')
    p.locator('#a').fill('180')
    p.locator('#verify').click()
    assert 'С подсказкой' in p.locator('#status').inner_text()
    p.locator('#steps a').nth(2).click()
    def check_trapezoid():
        p.locator('#shift').wait_for()
        # Only the closed outline, without chevrons on the parallel bases.
        assert p.locator('#graph svg polyline').count()==1
        assert not p.locator('#graph svg [marker-end],#graph svg [marker-start]').count()
        assert 'AB ∥ CD' in p.inner_text('#exercise')
    check_trapezoid()
    p.locator('#shift').click()
    check_trapezoid()
    p.locator('#draft').fill("Названы соседние углы, нужны противоположные.")
    p.locator('#verify').click()
    assert "записан" in p.locator('#reply').inner_text()
    p.locator('#steps a').nth(3).click()
    p.get_by_role("heading",name="Найди угол и докажи").wait_for()
    assert 'окружност' not in p.locator('#exercise').inner_text()
    p.locator('#paper').check()
    p.locator('#a').fill('61.0000000000001')
    p.locator('#verify').click()
    assert 'совпало' in p.locator('#reply').inner_text()
    p.locator('#a').fill('61,00')
    p.locator('#verify').click()
    assert 'Обоснование для сверки' in p.locator('#status').inner_text()
    p.locator('#model').click()
    p.emulate_media(media='print')
    p.pdf(prefer_css_page_size=True)
    assert p.locator('#printable .piece').count()==4 and not p.locator('#exercise').is_visible()
    p.emulate_media(media='screen')
    p.locator('#another').click()
    assert not p.locator('#draft').input_value() and not p.locator('.sol').count()
    for w in (320,360,390,768,1280):
        p.set_viewport_size({'width':w,'height':862})
        for i in range(4):
            p.locator('#steps a').nth(i).click()
            p.locator('#steps a[aria-current="step"][href="#step'+str(i+1)+'"]').wait_for()
            fits(p)
    p.close()
    print('geometry 4 steps, exact angles, print, new problem and resume')

def check_schools():
    p=page(360)
    visit(p,'/ege-profil/')
    p.locator('.guide-journeys a').last.click()
    links=p.locator('#schools a').evaluate_all('aa=>aa.map(a=>a.href)')
    assert len(links)==6
    p.locator('#schools a').first.click()
    for route, search in enumerate(['Мой первый балл','Задача 51','Один участник сменил школу','Укажи исходные размеры','Один участник сменил школу']):
        p.wait_for_url(links[route])
        p.locator('main').first.get_by_text(search,exact=False).first.wait_for()
        fits(p)
        if route==2:
            p.locator('#x-slide-0').fill('8')
            p.locator('#x-answer').fill('70')
            p.locator('.x-hyp').get_by_role('button',name='Проверить',exact=True).click()
            assert 'возможен' in p.locator('.x-hyp [data-verdict]').inner_text()
            p.locator('#x-answer').fill('74')
            p.locator('.x-hyp').get_by_role('button',name='Проверить',exact=True).click()
            assert p.evaluate("MathExamBridge.read('work19:H1:model')?.status")=='proof_pending'
        if route==3:
            p.fill('#bd-answer','74')
            p.press('#bd-answer','Enter')
            p.fill('[data-vector]','12 10 74')
            p.press('[data-vector]','Enter')
            assert 'Осталось обосновать' in p.locator('[data-result]').first.inner_text()
            assert p.evaluate("MathExamBridge.read('work19:more/H12')?.status")=='proof_pending'
        p.locator('.school-steps a').last.click()
    p.wait_for_url(links[5])
    assert not p.locator('.school-steps').count()
    p.fill('dialog #result','20')
    p.press('dialog #result','Enter')
    assert 'письменное обоснование' in p.locator('dialog #confirmed').inner_text()
    assert not p.locator('dialog #teacher').is_checked()
    assert p.evaluate("MathExamBridge.read('profile:practice:N26')?.status")=='proof_pending'
    visit(p,'/ege-profil/part-two/index.html#work19/more/H1')
    assert 'Пять вагонов' in p.locator('main').first.inner_text()
    assert not p.locator('.school-steps').count()
    visit(p,'/ege-profil/part-two/index.html#work19')
    field=p.locator('main input[type=search]')
    for query in ('оба средних выросли','№ 051','обе средние выросли'):
        field.fill(query)
        assert '1 из 114 ' in p.locator('main [data-count]').first.inner_text()
        assert p.locator('main a[href*="/H1/learn/"]').count()>=1
    field.fill('85')
    assert p.locator('main a[href*="more/H1"]').count() and not p.locator('main a[href*="/H1/learn/"]').count()
    fits(p)
    p.close()
    print('Six connected steps, model, example, proof, numeric-only check and second H1')

def check_neutral_retry():
    base='/trainers/oge-task6-fractions.html'
    practice=origin+'/trainers/drobi-oge-trainer.html#practice='
    expected=[practice+'fraction-mixed',practice+'decimal-mixed']
    for offline in [False, True]:
        p=page(360)
        requested=[]
        p.on('request',lambda r: requested.append(r.url))
        if offline:
            p.unroute('**/*')
            p.context.set_offline(True)
            p.goto((root/'downloads/trainers/oge-task6-fractions/oge-task6-fractions.html').as_uri())
        else:
            visit(p,base)
        p.wait_for_function("window.MathExamBridge && document.querySelector('#task6-credit')")
        def answer(s):
            p.fill('#ans',s)
            p.press('#ans','Enter')
        def state():
            return p.evaluate("""()=>[currentRecord().status,streak,
              MathExamBridge.read('oge6:'+order[pos])?.status,guidedTasks.has(order[pos])]""")
        def expect(status,count,method,guided):
            assert state()==[status,count,method,guided],state()
            if offline:
                assert p.evaluate("MathExamBridge.enabled() && !localStorage.getItem('mathexam.ledger.v1')")
        answer('-0,62')
        expect('solved-first',1,'clean',False)
        p.click('#check')
        for value in ['-1,8','999']:
            answer(value)
            assert p.inner_text('#mark')=='Пока неверно. Попробуй ещё раз.'
            assert not p.locator('#task6-advice').count()
            expect(None,1,'in_progress',False)
        p.reload()
        p.wait_for_function("window.MathExamBridge && document.querySelector('#task6-credit')")
        expect(None,1,'in_progress',False)
        answer('1,8')
        expect('solved-retry',2,'self_fixed',False)
        p.click('#check')
        answer('-14,3')
        assert not p.locator('#task6-advice').count()
        assert p.inner_text('#task6-ask')=='Наводящий вопрос по моему ответу'
        p.click('#task6-ask')
        assert p.locator('#hintPanel').is_hidden()
        assert 'знак' in p.inner_text('#task6-advice').lower()
        expect(None,0,'assisted',True)
        if not offline:
            assert p.evaluate("['hint','explanation'].every(action=>MathExamBridge.read('oge6:'+order[pos]).help.includes(action))")
        answer('-14,3')
        assert 'знак' in p.inner_text('#mark')
        p.click('#hintToggle')
        p.click('#hintToggle')
        assert not p.locator('#task6-advice').count()
        p.reload()
        p.wait_for_function("window.MathExamBridge && document.querySelector('#task6-credit')")
        answer('14,3')
        expect('supported',0,'assisted',True)
        assert not any('/likbez/course-links.js' in url for url in requested)
        fits(p)
        p.evaluate('renderSummary()')
        links=p.locator('a[href*="drobi-oge-trainer.html#practice="]').evaluate_all('a=>a.map(x=>x.href)')
        assert sorted(links)==sorted(expected),links
        practice_links=p.locator('aside[aria-label="Новые примеры с дробями"] a, .summary a').evaluate_all('a=>a.map(x=>x.href)')
        assert sorted(practice_links)==sorted([origin+'/trainers/oge-basics/'+name+'.html' for name in ('fraction-common-denominator','decimal-add-subtract')]*2),practice_links
        p.close()
    p=page(360)
    for url,mod in zip(expected,['frac','dec']):
        visit(p,url[len(origin):])
        p.wait_for_function("mod=>R.view==='module' && R.mod===mod && R.tab==='guided' && G.type==='all'",arg=mod)
        assert p.url==url
    for topic,n in [('basic',4),('compound',5)]:
        visit(p,'/ege-profil/trainers/probability-t45.html?topic='+topic)
        assert p.inner_text('#modeChips [aria-pressed=true]')=='задание '+str(n)
    p.close()
    print('OGE 6 independent streak, sign, explicit help and reload on web/file, four practice links and topic selectors')

def check_fractions():
    p=page(360)
    for i in range(2):
        visit(p,"/trainers/oge-task6-fractions.html")
        p.locator('#ans').fill("5/1")
        if not p.locator("#stepAnswer").is_visible():
            p.locator('#hintToggle').click()
        p.locator("#stepAnswer").fill("7")
        problem = p.locator('#taskHeading').inner_text()
        p.locator('#settings summary').first.click()
        p.locator('#settings aside[aria-label="Повторить дроби"] a').nth(i).click()
        p.locator('[data-oge6-return]').click()
        assert p.locator('#taskHeading').inner_text()==problem
        assert p.locator('#ans').input_value()=="5/1" and p.locator('#stepAnswer').input_value()=="7"
        assert p.locator('#stepAnswer').is_visible()
        p.wait_for_function("window.MathExamBridge?.read('oge6:'+order[pos])?.status==='assisted'")
        fits(p)
    p.reload()
    assert p.locator('#stepAnswer').input_value()=='7'
    assert p.locator('#ans').input_value()=='5/1'
    print('OGE 6 both prerequisite returns, current input and hint field')
    p.close()

def check_bridge():
    p=page(360)
    visit(p,'/books/ege/profile-extra.html?task=1')
    p.wait_for_function("!!window.MathExamBridge")
    p.evaluate("localStorage.setItem('mathexam.original.example', 'preserved')")
    for method in ['self_fixed','assisted']:
        answer=p.evaluate("""ProfileBank.generate(1,document.querySelector('#difficulty').value,
            Number(document.querySelector('#task-text').dataset.seed)).answer""")
        if method=='self_fixed':
            p.fill('#short-answer','999998')
            p.click('#check-short')
            assert p.evaluate("JSON.parse(localStorage.getItem('mathexam.ledger.v1'))[0].error")
        else:
            p.click('#hint')
        p.fill('#short-answer',str(answer))
        p.click('#check-short')
        assert p.evaluate("JSON.parse(localStorage.getItem('mathexam.ledger.v1'))[0].status")==method, p.inner_text('#feedback')
        fits(p)
        p.click('#next')
    visit(p,'/trainers/oge-task15-triangles.html')
    link=p.locator('[data-mx-proof-route]')
    link.wait_for()
    fits(p)
    p.fill('#ans','17')
    condition=p.inner_text('#taskText')
    p.context.route('**/*',serve)
    with p.expect_popup() as popup:
        link.click()
    q=popup.value
    q.on("pageerror",lambda e: errors.append((q.url,str(e))))
    q.wait_for_function("!!window.MathExamBridge")
    assert '№15 остаётся' in q.inner_text('body')
    fits(q)
    q.close()
    assert p.inner_text('#taskText')==condition and p.input_value('#ans')=='17'
    # The triangle trainer ignores accidental clicks in the first 400 ms.
    p.wait_for_timeout(450)
    p.click('#ladBtn')
    p.wait_for_function("JSON.parse(localStorage.getItem('mathexam.ledger.v1'))[0].id.startsWith('oge15:')")
    assert p.evaluate("JSON.parse(localStorage.getItem('mathexam.ledger.v1'))[0].status")== 'assisted'
    visit(p,'/ege-baza/path/index.html#lesson=practice-change')
    p.wait_for_function("!!window.MathExamBridge")
    p.fill('#answer','657')
    p.click('#startSteps')
    assert p.evaluate("JSON.parse(localStorage.getItem('mathexam.ledger.v1'))[0].status")=='assisted'
    assert p.evaluate("JSON.parse(localStorage.getItem('mathexam.ledger.v1'))[0].id.startsWith('base:practice-change:')")
    p.reload()
    assert p.input_value('#answer')=='657'
    fits(p)
    visit(p,'/trainers/trainer-board.html?trainer=oge-task15-triangles.html')
    frame=p.frame(url=origin+'/trainers/oge-task15-triangles.html')
    assert frame and p.locator('canvas').count()
    frame.locator('#taskText').wait_for()
    assert frame.evaluate('!window.MathExamBridge && !document.querySelector("[data-mx-proof-route]")')
    fits(p)
    assert p.evaluate("localStorage.getItem('mathexam.original.example')")=='preserved'
    visit(p,'/trainers/oge-task15-triangles.html?board=1')
    assert p.evaluate('!window.MathExamBridge && !document.querySelector("[data-mx-proof-route]")')
    p.add_init_script('window.MATHEXAM_BRIDGE_OFF=true')
    visit(p,'/trainers/oge-task15-triangles.html')
    assert p.evaluate('!window.MathExamBridge && !document.querySelector("[data-mx-proof-route]")')
    p.close()
    print('Book self-correction vs help, OGE 15 → 24 with the original diagram, base, board and kill switch')

def check_offline():
    import json, zipfile
    groups=json.loads((root/'scripts/bridge-registry.json').read_text())['offline']
    for group in groups:
        path=root/'downloads/trainers'/group/(group+'.html')
        with zipfile.ZipFile(path.parent/(group+'-package.zip')) as archive:
            assert archive.testzip() is None and archive.read(path.name)==path.read_bytes()
        p=browser.new_page(offline=True,viewport={'width':360,'height':850})
        p.on('pageerror',lambda e: errors.append((p.url,str(e))))
        p.on('request',lambda r: errors.append((group,r.url)) if r.url.startswith(('http:','https:')) else None)
        p.on('console',lambda m: errors.append((group,m.text)) if m.type in ('error','warning') else None)
        p.goto(path.as_uri())
        p.wait_for_timeout(350)
        assert p.evaluate('!!window.MathExamBridge && MathExamBridge.enabled()'),group
        engine=p.locator('[data-mathexam-bridge]').get_attribute('data-engine')
        assert engine and (root/engine[1:]).exists(),(group,engine)
        if group=='oge-task6-fractions':
            for source in ['oge-fractions-return.js','oge-task6-support.js']:
                embedded=(root/'assets'/source).read_text().strip()
                if source=='oge-fractions-return.js':
                    embedded=embedded.replace('a[href="/trainers/oge-basics/fraction-common-denominator.html','a[href="https://mathexam.space/trainers/oge-basics/fraction-common-denominator.html')
                assert embedded in path.read_text(),source
        assert p.locator('[data-mathexam-bridge="v1"]').count()==1
        fits(p)
        p.close()
    print(len(groups),'HTML and ZIP packages offline, 360px')

def check_crossovers():
    p=page(360)
    p.add_init_script("localStorage.setItem('legacy.keep','old');sessionStorage.setItem('legacy.tab','old')")
    ledger = lambda: p.evaluate("JSON.parse(localStorage.getItem('mathexam.ledger.v1')||'[]')")
    visit(p,'/oge/15-treugolniki/')
    p.locator('a[href$="?route=bisector"]').click()
    p.locator('a[href*="oge-task24-proofs.html?route=bisector"]').wait_for()
    p.locator('#ans').fill("9")
    fits(p)
    p.locator('a[href*="oge-task24-proofs.html?route=bisector"]').click()
    p.locator('section.noprint textarea').fill('Углы равны по определению биссектрисы.')
    assert p.evaluate('curTask().id')=='t3'
    fits(p)
    p.locator('a[href$="bisector-return"]').click()
    p.wait_for_function("document.getElementById('ans')?.value==='9'")
    assert p.evaluate('__oge15.debug().tr.t.k')=='bisIso'
    p.locator('a[href*="oge-task24-proofs.html?route=bisector"]').click()
    assert p.locator('section.noprint textarea').input_value().startswith('Углы равны')
    visit(p,'/ege-baza/path/index.html#lesson=round')
    p.locator('#answer').fill('18')
    p.reload()
    assert p.locator('#answer').input_value()=='18'
    fits(p)
    visit(p,'/ege-baza/')
    p.locator('a[href="path/index.html#lesson=round"]').filter(has_text='Продолжить запись').first.click()
    assert p.locator('#answer').input_value()=='18'
    p.locator('#startSteps').click()
    assert any(x['id'].startswith('base:round:') and x['status']=='assisted' for x in ledger())
    visit(p,'/books/ege/profile-extra.html?task=1')
    q = p.locator('#task-text')
    seed = q.get_attribute('data-seed')
    answer = p.evaluate("s=>ProfileBank.generate(1,'exam',Number(s)).answer",seed)
    p.locator('#short-answer').fill('999999')
    p.locator('#check-short').click()
    p.reload()
    assert q.get_attribute('data-seed')==seed
    assert p.locator('#short-answer').input_value()=='999999'
    p.locator('#short-answer').fill(answer)
    p.locator('#check-short').click()
    assert ledger()[0]['status']=='self_fixed',ledger()[0]
    p.locator('#next').click()
    p.locator('#hint').click()
    assert ledger()[0]['status']=='assisted'
    visit(p,'/books/ege/profile-extra.html?task=8')
    shared=p.inner_html('#task-visual')
    p.click('#hint')
    p.reload()
    assert p.inner_html('#task-visual')!=shared, 'A hint without writing must allow a fresh graph'
    p.fill('#short-answer','33')
    p.fill('#short-answer','')
    assert not p.evaluate("MathExamBridge.peek('book:profile:8:exam',location.pathname)")
    visit(p,'/books/ege/profile-extra.html?task=14')
    p.locator('#written-solution').fill('Плоскость проходит через три точки.')
    p.reload()
    assert p.locator('#written-solution').input_value().startswith('Плоскость')
    task=p.evaluate("ProfileBank.generate(14,'exam',Number(document.getElementById('task-text').dataset.seed))")
    for f in task['fields']:
        field=p.locator('#answer-'+f['id'])
        if f['mode']=='choice':
            field.select_option(f['answer'])
        else:
            field.fill(f['answer'])
    p.locator('#check-written').click()
    assert ledger()[0]['status']=='proof_pending',ledger()[0]
    assert 'требует сверки' in p.locator('#feedback').inner_text()
    fits(p)
    assert p.evaluate("localStorage['legacy.keep']==='old'&&sessionStorage['legacy.tab']==='old'")
    p.close()
    print('OGE 15 → 24 → 15, base draft and assistance, profile book, legacy storage OK')

def check_lookup():
    p=page(360)
    prefix='/ege-profil/part-two/index.html'
    visit(p,prefix+'#work19')
    field=p.locator('.w19 input[type=search]')
    for query in ('оба средних выросли','обе средние выросли','перекладывание','ученик перешёл в другую школу','№ 051','51','85'):
        field.fill(query)
        assert '· 1 из 114' in p.locator('.w19 [data-count]').inner_text(),query
        expected='more/H1' if query=='85' else 'H1/'
        assert p.locator('.w19 a[href*="#work19/'+expected+'"]').count()>0,query
    visit(p,prefix+'#work19/explore/H1')
    p.locator('#x-answer').fill('74')
    p.press('#x-answer','Enter')
    assert p.evaluate("MathExamBridge.read('work19:H1:model')?.status")== 'proof_pending'
    assert p.evaluate("MathExamBridge.read('work19:H1:model')?.method")== 'clean'
    p.close()
    print('№51/85, word forms, independent numerical answer, proof pending OK')

if __name__ == '__main__':
    with sync_playwright() as engine:
        browser = engine.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        check_crossovers()
        check_lookup()
        check_bridge()
        check_offline()
        check_direct()
        check_schools()
        check_guide()
        check_lesson()
        check_neutral_retry()
        check_fractions()
        check_starters()
        browser.close()
    assert not errors, errors[:5]
    assert not missing, sorted(missing)
