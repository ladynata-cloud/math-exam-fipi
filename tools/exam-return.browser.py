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
    p.set_default_timeout(3500)
    p.route("**/*", serve)
    p.on("pageerror",lambda e: errors.append((p.url,str(e))))
    return p

def visit(p, path):
    res = p.goto(origin+path)
    assert not res or res.ok, path

def fits(p):
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), p.url

def check_direct():
    p=page(390)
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
        p.reload()
        assert first.locator("textarea").is_visible() and first.locator("textarea").input_value()=="Моя запись "+path
        assert "открыт" in first.inner_text() and second.locator("textarea").input_value()==""
        assert not p.locator(".mx-pair details[open]").count()
        fits(p)
    visit(p, links[-1]+"?board=1")
    assert not p.locator(".mx-draft").count()
    p.close()
    p=page(390)
    p.add_init_script("Object.defineProperty(window,'sessionStorage',{get(){throw Error('blocked')}})")
    visit(p,links[-1])
    p.locator("#mx-note-1 button").click()
    p.locator("#mx-note-1 textarea").fill("Тест")
    assert "недоступно" in p.locator("#mx-note-1").inner_text()
    p.close()
    print("65/65 drafts, returns and reloads, help isolation, board and blocked storage")

def check_guide():
    for width in (320,390,1280):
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
    print('7 probes x 3 widths, error, self-correction and guided retry')

def check_lesson():
    p=page(390)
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
    p.locator('#shift').click()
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
    for w in (320,390,768,1280):
        p.set_viewport_size({'width':w,'height':862})
        for i in range(4):
            p.locator('#steps a').nth(i).click()
            p.locator('#steps a[aria-current="step"][href="#step'+str(i+1)+'"]').wait_for()
            fits(p)
    p.close()
    print('geometry 4 steps, exact angles, print, new problem and resume')

def check_schools():
    p=page(390)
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
        if route==3:
            p.fill('#bd-answer','74')
            p.press('#bd-answer','Enter')
            p.fill('[data-vector]','12 10 74')
            p.press('[data-vector]','Enter')
            assert 'Осталось обосновать' in p.locator('[data-result]').first.inner_text()
        p.locator('.school-steps a').last.click()
    p.wait_for_url(links[5])
    assert not p.locator('.school-steps').count()
    p.fill('dialog #result','20')
    p.press('dialog #result','Enter')
    assert 'письменное обоснование' in p.locator('dialog #confirmed').inner_text()
    assert not p.locator('dialog #teacher').is_checked()
    visit(p,'/ege-profil/part-two/index.html#work19/more/H1')
    assert 'Пять вагонов' in p.locator('main').first.inner_text()
    assert not p.locator('.school-steps').count()
    p.close()
    print('Six connected steps, model, example, proof, numeric-only check and second H1')

def check_fractions():
    p=page(390)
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
    print('OGE 6 both prerequisite returns, current input and hint field')
    p.close()

if __name__ == '__main__':
    with sync_playwright() as engine:
        browser = engine.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        check_direct()
        check_schools()
        check_guide()
        check_lesson()
        check_fractions()
        check_starters()
        browser.close()
    assert not errors, errors[:5]
    print('Unserved local assets:',sorted(missing))
