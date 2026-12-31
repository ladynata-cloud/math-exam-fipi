"""Chapter VII acceptance. Serve the checkout at --base, and also run atanasyan-area.browser.py for § 2."""
import argparse
import json
import re
import shutil
from datetime import datetime, timedelta, timezone
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


UNITS = ("area-basics", "area-parallelogram", "area-triangle", "area-trapezoid", "pythagoras", "heron")
# Independent calculations for the initial guided, solo, and transfer problems.
CASES = {
    "area-basics": (["18", "10000", "180000"], "160000", [("60", "54"), ("0", "16")]),
    "pythagoras": (["25", "5"], "нет", [("65", "60"), ("54", "7,2")]),
    "heron": (["8", "144", "12"], "нет", [("54", "126"), ("3", "4,8")])
}
NOTE = "Проверяю условие существования и единицы измерения."


def check(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), page.url


def stage(page, n):
    page.locator(f"[data-stage='{n}']").click()
    expect(page.locator("#lesson")).to_have_attribute("data-lesson-stage", str(n))
    check(page)


def saved(page, unit):
    return page.evaluate("id => JSON.parse(localStorage['mathExamGeometry.v1']).units[id]", unit)


def lesson(page, base, unit, phone):
    guided, solo, transfers = CASES[unit]
    page.goto(base + unit + ".html")
    expect(page.locator(".research-figure svg").first).to_be_visible()
    select = page.locator(".research-predict select")
    submit = page.locator(".research-predict button")
    submit.click()
    expect(page.locator(".research-controls")).to_be_hidden()
    select.select_option("unsure")
    if phone:
        submit.tap()
    else:
        submit.press("Enter")
    control = page.locator(".research-controls [data-value]").first
    before = control.input_value()
    control.press("End" if before != control.get_attribute("max") else "Home")
    assert control.input_value() != before
    page.locator("#observation").fill(NOTE)
    page.reload()
    expect(page.locator("#observation")).to_have_value(NOTE)
    assert saved(page, unit)["research"]["changed"]
    stage(page, 0)
    expect(page.locator(".av-lesson-idea")).to_be_visible()
    stage(page, 2)
    page.locator("[data-action=proof-trap]").click()
    expect(page.locator("#proof-feedback")).not_to_be_empty()
    for step in page.evaluate("(COURSE_CONFIG.topicProof||COURSE_CONFIG.proof).steps.map(s=>s.id)"):
        page.locator(f"[data-proof={step}]").click()
        page.locator("#reason-choice").select_option("yes")
        page.locator("[data-action=reason-check]").click()
    stage(page, 3)
    answer = page.locator("#answer")
    for value in guided:
        answer.fill(value)
        answer.press("Enter")
    page.locator("[data-action=independent-start]").click()
    if solo == "нет":
        assert answer.get_attribute("inputmode") != "decimal"
    answer.fill(solo)
    answer.press("Enter")
    expect(page.locator("#answer-feedback")).to_have_class(re.compile("good"))
    page.reload()
    expect(answer).to_have_value(solo)
    page.locator(".av-home").click()
    expect(page.locator(".av-resume summary")).to_contain_text("в 1 из 6")
    page.locator(".av-resume summary").click()
    entry = page.locator(f'.av-resume a[href="{unit}.html"]')
    expect(entry).to_contain_text("решено самостоятельно")
    entry.click()
    expect(page.locator("#lesson")).to_have_attribute("data-lesson-stage","4")
    expect(answer).to_have_value(solo)
    origin = saved(page, unit)
    assert origin["independent"] == 1 and origin["proof"] and origin["guided"]
    field, feedback = page.locator(".atx-input"), page.locator(".atx-feedback")
    for j, (mistake, correct) in enumerate(transfers):
        page.locator(f"[data-atx-task='{j}']").click()
        if phone:
            field.fill(mistake)
            field.press("Enter")
            expect(feedback).to_have_attribute("data-atx-status", "retry")
            page.locator(".atx-hint").tap()
            expect(page.locator(".atx-help")).not_to_be_empty()
            page.locator(".atx-hint").tap()
        field.fill(correct)
        field.press("Enter")
        expect(feedback).to_have_attribute("data-atx-status", "right")
        expect(feedback).to_contain_text("С подсказкой" if phone else "С первой попытки")
        check(page)
    assert saved(page, unit) == origin
    expect(feedback).to_contain_text("Досрочная")
    page.clock.set_fixed_time(datetime.now(timezone.utc) + timedelta(days=3))
    page.locator("[data-atx-task='1']").click()
    expect(field).to_have_value("")
    field.fill(transfers[1][1])
    field.press("Enter")
    expect(feedback).to_contain_text("Повтор")
    stage(page, 5)
    page.locator("#written").fill(NOTE)
    page.locator("[data-action=finish]").click()
    expect(page.locator(".fin #success")).to_be_visible()
    assert saved(page, unit)["complete"]
    page.locator(".fin .as-next").click()
    if unit == "heron":
        expect(page.locator(".av-final")).to_be_visible()
        expect(page.locator(".fin")).to_have_count(0)
    else:
        expect(page).to_have_url(base + UNITS[UNITS.index(unit)+1] + ".html")
    print("LESSON", unit, page.viewport_size["width"])


def cards(page):
    bank = Path(__file__).resolve().parents[1]/"geometry-course/textbook/data/course.json"
    cards = [s for s in json.loads(bank.read_text())["lessons"] if s["source"].get("chapter") == "VII"]
    assert len(cards) == 190
    links = page.locator(".av-book a")
    urls = links.evaluate_all("els=>els.map(a=>a.href)")
    assert sorted(u.split("#")[-1] for u in urls) == sorted(s["id"] for s in cards)
    assert links.evaluate_all("aa=>aa.every(a=>a.target==='_blank' && a.relList.contains('noopener'))")
    page.locator(".av-book summary").first.click()
    with page.expect_popup() as opened:
        links.first.click()
    reader = opened.value
    for i, url in enumerate(urls):
        if i:
            reader.goto(url)
        expect(reader.locator(".lesson-permalink")).to_have_attribute("href", "#"+url.split("#")[-1])
        expect(reader.locator(".textbook-condition")).to_have_text(re.compile(r"\S"))
    reader.close()
    print("CARDS", len(urls))


def walk(page, base, all_cards):
    start = base + "area-basics.html?demo=1#chapter"
    page.goto(start)
    expect(page.locator(".av-point")).to_have_count(9)
    expect(page.locator(".av-resume")).to_have_count(0)
    if all_cards:
        cards(page)
    for i in range(9):
        n = 54+i
        page.locator(".av-point").nth(i).click()
        expect(page).to_have_url(re.compile(r"\?demo=1#p" + str(n) + "$"))
        if n <= 56:
            expect(page.locator(f"[data-af-point='{n}']")).to_have_attribute("aria-pressed", "true")
        elif n == 61:
            target = page.locator("#p61")
            expect(target).to_be_visible()
            expect(target.locator("[data-rod]")).to_have_count(3)
            expect(target.locator(".ap-verdict")).to_be_empty()
            for numbers, kind in [([10,6,8],"right"), ([7,4,3],"none"), ([4,5,6],"other")]:
                for field, x in zip(target.locator("input").all(), numbers, strict=True):
                    field.fill(str(x))
                target.locator(f"[data-ap-answer={kind}]").click()
                expect(target.locator(".ap-verdict")).to_have_attribute("data-state", "right")
                expect(target.locator("[data-right-angle=triple]")).to_have_count(int(kind=="right"))
                target.locator(".ap-assemble").click()
                expect(target.locator("[data-rod]")).to_have_count(3)
        else:
            expect(page.locator(".research-predict select")).to_have_value("")
        check(page)
        page.locator(".av-home").click()
        expect(page.locator(".av-point").first).to_be_visible()
    page.locator(".av-invite").click()
    page.locator("[data-guess=top]").click()
    page.locator(".av-a").fill("44")
    page.locator(".av-hint").click()
    page.evaluate("Object.defineProperty(navigator,'clipboard',{value:undefined})")
    page.locator(".as-share").click()
    expect(page.locator(".as-copy input")).to_have_value(
        "https://mathexam.space/geometry-course/atlas/heron.html?demo=1#final")
    page.reload()
    expect(page.locator("[data-guess=tie]")).to_be_visible()
    assert page.evaluate("window.calls") == 0
    print("POINTS 54–62, clean demo", page.viewport_size["width"])


def park(page, base, blocked):
    page.goto(base + "area-basics.html#final")
    expect(page.locator(".av-a")).to_have_count(0)
    page.locator("[data-guess=top]").click()
    a, b = page.locator(".av-a"), page.locator(".av-b")
    b.press("Enter")
    expect(page.locator(".av-mark")).to_contain_text("две площади")
    a.fill("21")
    b.fill("105")
    b.press("Enter")
    expect(page.locator(".av-mark")).to_contain_text("наклонная")
    page.locator(".av-hint").click()
    page.locator(".av-hint").click()
    page.locator(".av-tools [href='#chapter']").first.click()
    page.locator(".av-invite").click()
    if not blocked:
        page.reload()
    expect(a).to_have_value("21")
    expect(page.locator(".av-help")).to_contain_text("полупериметр")
    a.fill("84 м²")
    b.fill("168/2")
    b.press("Enter")
    expect(page.locator(".av-mark")).to_contain_text("С подсказкой")
    expect(page.locator(".av-balance")).to_contain_text("Поровну")
    # A real pen/mouse or finger can move the vertex. Arrow keys give the same result.
    point = page.locator("[data-drag-c]")
    point.scroll_into_view_if_needed()
    bounds = point.bounding_box()
    px, py = bounds["x"]+bounds["width"]/2, bounds["y"]+bounds["height"]/2
    step = 13*bounds["width"]/50
    if page.viewport_size["width"] == 320:
        cdp = page.context.new_cdp_session(page)
        for event, coords in [("touchStart",[{"x":px,"y":py}]),
                              ("touchMove",[{"x":px+step,"y":py-step}]),("touchEnd",[])]:
            cdp.send("Input.dispatchTouchEvent", {"type":event,"touchPoints":coords})
        cdp.detach()
    else:
        page.mouse.move(px,py)
        page.mouse.down()
        page.mouse.move(px+step,py-step,steps=3)
        page.mouse.up()
    expect(page.locator(".av-x")).to_have_value("6")
    expect(page.locator(".av-y")).to_have_value("13")
    page.locator(".av-panel a[href='#chapter']").click()
    page.locator(".av-invite").click()
    expect(page.locator(".av-y")).to_have_value("13")
    page.locator(".av-back").click()
    page.locator(".av-x").press("End")
    expect(page.locator(".av-balance")).to_contain_text("Поровну")
    page.locator(".av-y").press("ArrowLeft")
    expect(page.locator(".av-balance")).to_contain_text("на юге")
    page.locator(".av-back").click()
    expect(page.locator(".av-balance")).to_contain_text("Поровну")
    page.locator(".av-switch").click()
    page.locator("[data-guess=low]").click()
    a.fill("48")
    b.fill("72")
    b.press("Enter")
    expect(page.locator(".av-mark")).to_contain_text("С первой попытки")
    page.locator(".av-y").fill("12")
    expect(page.locator(".av-balance")).to_contain_text("Поровну")
    check(page)
    page.locator(".av-reset").click()
    expect(page.locator(".av-bars")).to_be_hidden()
    if not blocked:
        assert not saved(page,"area-basics")["independent"]
    print("PARK", page.viewport_size["width"], "blocked" if blocked else "stored")


def concurrent(page,base):
    page.goto(base + "heron.html#final")
    page.locator("[data-guess=tie]").click()
    stale = page.context.new_page()
    stale.goto(page.url)
    stale.evaluate("""()=>{window.write=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){
        if(k==='mx-area-park-v1')throw new DOMException('Quota','QuotaExceededError');
        window.write.call(this,k,v)}}""")
    stale.locator(".av-a").fill("42")
    expect(stale.locator(".av-status")).to_contain_text("только на этой странице")
    page.locator(".av-a").fill("84")
    page.locator(".av-b").fill("84")
    page.locator(".av-b").press("Enter")
    expect(page.locator(".av-mark")).to_have_attribute("data-good","true")
    stale.locator(".av-panel [href='#chapter']").click()
    stale.locator(".av-invite").click()
    expect(stale.locator(".av-mark")).to_have_attribute("data-good","true")
    stale.evaluate("() => {Storage.prototype.setItem=window.write}")
    stale.locator(".av-switch").click()
    answer = page.evaluate("JSON.parse(localStorage['mx-area-park-v1']).pages[0]")
    assert answer["checked"] and answer["a"] == answer["b"] == "84"
    stale.close()
    print("PARK quota, two tabs, recovery")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="http://127.0.0.1:8018")
    parser.add_argument("--skip-book", action="store_true")
    url = parser.parse_args()
    base = url.base.rstrip("/")+"/geometry-course/atlas/"
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        errors = []
        def fresh():
            p = browser.new_page(viewport={"width":width,"height":900}, has_touch=True, reduced_motion="reduce")
            p.set_default_timeout(6500)
            p.context.on("weberror",lambda e:errors.append(str(e.error)))
            return p
        for width in (320,1280,360,768):
            if width in (320,1280):
                for unit in CASES:
                    p = fresh()
                    lesson(p,base,unit,width==320)
                    p.close()
            p = fresh()
            blocked = width == 360
            p.add_init_script("""if(location.search==='?demo=1' || innerWidth===360){
                window.calls=0; Object.defineProperty(window,'localStorage',{get(){
                window.calls++; throw new DOMException('Disabled','SecurityError')}})}""")
            walk(p,base,width==1280 and not url.skip_book)
            park(p,base,blocked)
            p.close()
        context = browser.new_context()
        context.on("weberror", lambda e:errors.append(str(e.error)))
        concurrent(context.new_page(), base)
        context.close()
        assert not errors, errors
        browser.close()
    print("ATANASYAN_AREA_VII_PASS")
