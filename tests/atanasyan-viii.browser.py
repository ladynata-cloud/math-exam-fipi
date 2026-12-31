"""Chapter VIII. Run with Python Playwright + Chromium. Serves this checkout unless --base is given."""
import argparse
import json
import os
import re
import shutil
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

REPO = Path(__file__).resolve().parents[1]
UNITS = (
    ("similarity", 63, "16", "48", "36"),
    ("similarity-signs", 66, "45", "да", "да"),
    ("midline", 69, "2", "3", "4"),
    ("centers", 70, "3", "6", "8"),
    ("projections", 71, "324", "18", "16"),
    ("similarity-measure", 73, "4", "12", "12"),
    ("trig-right", 74, "СА", "0,8", "3/4"),
)
LESSON = dict(zip(range(63, 76), [UNITS[i][0] for i in (0, 0, 0, 1, 1, 1, 2, 3, 4, 5, 5, 6, 6)]))
# A choice is numbered from 0 in HTML. These values are independent of the page under test.
KEYS = dict(enumerate([
    (15,7,35), (12,15,56), (15,4,36), (12,20,21), (6,2,54), (1,45,4), (5,14,28),
    (6,25,84), (9,15,"12,8"), (14,0,"22,5"), (6,16,"1,8"), (9,"3/4",50), (30,6,9)
], 63))
START = datetime(2026, 10, 29, 17, 30, tzinfo=timezone.utc)
NOTE = "Проверяю, каким сторонам соответствуют углы на рисунке."


@contextmanager
def serve(base):
    if base:
        yield base.rstrip("/") + "/"
        return

    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(REPO))) as http:
        thread = Thread(target=http.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{http.server_port}/"
        finally:
            http.shutdown()
            thread.join()


@contextmanager
def opened(browser, base, width=390, reduce=True):
    errors = []
    context = browser.new_context(viewport={"width":width, "height":830}, has_touch=True,
                                  reduced_motion="reduce" if reduce else "no-preference")
    context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    context.on("weberror", lambda e: errors.append(str(e.error)))
    context.set_default_timeout(6000)
    try:
        yield context.new_page()
        assert not errors, errors
    finally:
        context.close()


def layout(page):
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), page.url


def stored(page, key):
    return page.evaluate("k=>JSON.parse(localStorage.getItem(k))", key)


def state(page):
    return stored(page,"mathExamGeometry.v1")["units"][page.evaluate("COURSE_CONFIG.unit.id")]


def stage(page, n):
    page.locator(f'[data-stage="{n}"]').press("Enter")
    expect(page.locator("#lesson")).to_have_attribute("data-lesson-stage", str(n))
    layout(page)


def exercise(page, n, touch):
    loc = page.locator
    select = loc(".research-predict select")
    expect(loc("[data-experience]")).to_have_attribute("data-experience", str(n))
    expect(loc(".research-controls")).to_be_hidden()
    expect(loc(".sm-points [aria-current]")).to_have_attribute("data-sm-point", str(n))
    select.select_option("unsure")
    button = loc(".research-predict button")
    button.tap() if touch else button.press("Enter")
    expect(loc(".research-controls")).to_be_visible()
    image = loc(".research-figure")
    first = image.inner_html()
    loc("[data-compare]").press("Enter")
    assert image.inner_html() != first, n
    loc("[data-after]").press("Enter")
    expect(loc("[data-after]")).to_have_attribute("aria-pressed", "true")
    if page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches"):
        assert image.evaluate("e=>e.getAnimations({subtree:true}).length") == 0
    if n in (69,71,72,73,74):
        drag(page, n)
    loc("[data-restart]").press("Enter")
    expect(select).to_have_value("")
    select.select_option("0")
    button.press("Enter")
    loc("#observation").fill(NOTE + str(n))
    loc(".research-conclusion summary").press("Enter")
    expect(loc(".research-conclusion p")).not_to_be_empty()
    layout(page)


def drag(page, n):
    # Derive the screen target from the alternate position of the *same* point.
    key = {69:"M",71:"H",72:"D",73:"C",74:"C"}[n]
    dot = page.locator(f'[data-drag="{key}"]')
    control = page.locator(".research-controls [data-value]").first
    start = control.input_value()
    option = "0" if start != "0" else "1"
    def set_option(value):
        if control.evaluate("e=>e.tagName") == "SELECT":
            control.select_option(value)
        else:
            control.press("Home")
            if value == "1":
                control.press("ArrowRight")
            elif value != "0":
                for _ in range(int(value)):
                    control.press("ArrowRight")
    def center():
        return dot.evaluate("e=>{let r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}")
    page.locator(".research-figure").evaluate("e=>e.scrollIntoView({block:'center'})")
    set_option(option)
    target = center()
    set_option(start)
    origin = center()
    assert origin != target, (n, start, option)
    page.mouse.move(*origin)
    page.mouse.down()
    page.mouse.move(*target,steps=5)
    page.mouse.up()
    expect(control).to_have_value(option)


def experiments(page, atlas):
    for n, unit in LESSON.items():
        page.goto(f"{atlas}{unit}.html#p{n}")
        exercise(page,n,n%2)
        page.reload()
        expect(page.locator("#observation")).to_have_value(NOTE+str(n))
        expect(page.locator('[data-stage="1"] span')).to_have_text("✓")
        data = state(page)["research"]["values"]
        assert data["simPoint"] == n and data[f"s{n}predict"] == "0"
        stage(page,2)
        stage(page,1)
        expect(page.locator("[data-experience]")).to_have_attribute("data-experience", str(n))
    print("13 experiences, pointer and keyboard controls, research recovery")


def lessons(page, atlas):
    loc = page.locator
    for unit,n,a,b,solo in UNITS:
        page.goto(f"{atlas}{unit}.html#p{n}")
        loc(".research-predict select").select_option("unsure")
        loc(".research-predict button").press("Enter")
        loc("#observation").fill(NOTE)
        stage(page,0)
        if unit=="midline":
            loc('#lesson>.primary[data-action=prev]').press("Enter")
            expect(loc("[data-experience]")).to_be_visible()
        else:
            loc("#diagnosis").fill(NOTE)
            stage(page,1)
            stage(page,0)
            expect(loc("#diagnosis")).to_have_value(NOTE)
        stage(page,2)
        loc("[data-action=proof-trap]").press("Enter")
        expect(loc("#proof-feedback")).not_to_be_empty()
        steps = page.evaluate("(COURSE_CONFIG.topicProof||COURSE_CONFIG.proof).steps.map(s=>s.id)")
        for rep in range(2):
            for step in steps:
                loc(f"[data-proof={step}]").press("Enter")
                loc("#reason-choice").select_option("yes")
                loc("[data-action=reason-check]").press("Enter")
                assert page.evaluate("document.activeElement!==document.body")
            assert state(page)["proof"]
            if not rep:
                loc("[data-action=proof-reset]").press("Enter")
                assert not state(page)["proof"]
        stage(page,3)
        field = loc("#answer")
        question = loc(".task-question").inner_text()
        if unit=="trig-right":
            assert page.evaluate("""()=>['AC','CA','Ас','са','А C'].every(s=>SimStudy.check(s,'AC').status==='correct') &&
                ['AB','ВС','АС′','СС'].every(s=>SimStudy.check(s,'AC').status!=='correct') &&
                ['BC','CB','ВС','СВ'].every(s=>SimStudy.check(s,'BC').status==='correct')""")
        field.fill(a)
        field.press("Enter")
        expect(field).to_be_focused()
        field.fill(b)
        stage(page,4)
        expect(field).to_have_value("")
        expect(loc("#answer-form + .muted")).not_to_contain_text("3/4")
        field.fill(solo)
        stage(page,3)
        page.reload()
        expect(loc(".task-question")).to_have_text(question)
        expect(field).to_have_value(b)
        field.press("Enter")
        loc("[data-action=independent-start]").press("Enter")
        expect(field).to_have_value(solo)
        field.press("Enter")
        expect(loc("[data-own-count]")).to_contain_text("1")
        expect(loc('#answer-feedback')).to_have_class(re.compile("good"))
        field.press("Enter")
        assert state(page)["independent"]==1
        loc("[data-action=new-task]").press("Enter")
        wrong = "нет" if unit=="similarity-signs" else "999"
        field.fill(wrong)
        field.press("Enter")
        expect(loc("#answer-feedback")).to_have_class(re.compile("error"))
        field.fill("")
        expect(loc("#answer-feedback")).to_be_empty()
        stage(page,5)
        loc("#written").fill(NOTE)
        loc("[data-action=finish]").press("Enter")
        expect(loc(".fin #success")).to_be_visible()
        with page.expect_download() as download:
            loc(".fin [data-export]").click()
        data = json.loads(Path(download.value.path()).read_text())["units"][unit]
        assert data["written"]==NOTE and data["research"]["observation"]==NOTE
        assert data["complete"] and data["proof"] and data["guided"] and data["independent"]==1
        loc(".fin [data-close]").press("Enter")
        page.goto(atlas+"similarity.html#chapter")
        loc(".sm-resume summary").click()
        loc(f'.sm-resume a[href="{unit}.html"]').click()
        expect(loc("#written")).to_have_value(NOTE)
    print("7 full lessons, proof reset, both drafts, score, JSON download and return")


def answer(page, value, correct=True):
    form = page.locator(".sm-response")
    if form.locator("[type=radio]").count():
        form.locator(f'input[value="{value}"]').check()
        form.locator("[type=submit]").tap()
    else:
        form.locator("input").fill(str(value))
        form.locator("input").press("Enter")
    expect(page.locator(".sm-feedback")).to_have_class(re.compile("sm-good" if correct else "sm-error"))
    layout(page)


def practice(page, atlas, preview):
    loc = page.locator
    page.clock.set_fixed_time(START)
    for n,unit in LESSON.items():
        page.goto(f"{atlas}{unit}.html#practice{n}")
        expect(loc(".sm-practice")).to_have_attribute("data-version", "0")
        if preview:
            loc(".sm-response [type=submit]").tap()
            expect(loc(".sm-feedback")).not_to_be_empty()
            answer(page,0 if n==68 else 1010,False)
            loc("[data-hint]").tap()
            loc(".sm-solution summary").tap()
            expect(loc(".sm-solution p")).not_to_be_empty()
            page.reload()
            expect(loc(".sm-hint")).to_be_visible()
            expect(loc(".sm-solution p")).to_be_visible()
        answer(page,KEYS[n][0])
        expect(loc(".sm-feedback")).to_contain_text("после помощи" if preview else "с первой попытки")
        if preview:
            loc(".sm-feedback a").tap()
            expect(loc(".sm-practice")).to_have_attribute("data-version","1")
            answer(page,KEYS[n][1])
            expect(loc(".sm-feedback")).to_contain_text("ранняя проба")
    page.clock.set_fixed_time(START+timedelta(hours=72)-timedelta(milliseconds=1))
    page.goto(atlas+"similarity.html#chapter")
    assert "Пора повторить" not in loc(".sm-grid").inner_text()
    page.clock.set_fixed_time(START+timedelta(hours=72))
    page.reload()
    assert loc(".sm-grid").inner_text().count("Пора повторить")==13
    for n,unit in LESSON.items():
        url=f"{atlas}{unit}.html#repeat{n}"
        page.goto(url)
        v = 2 if preview else 1
        expect(loc(".sm-practice")).to_have_attribute("data-version",str(v))
        if preview:
            loc(".sm-previous summary").tap()
            expect(loc(".sm-previous")).to_contain_text("Твой ввод тогда")
            expect(loc(".sm-response input")).to_have_value("")
        answer(page,KEYS[n][v])
        expect(loc(".sm-feedback")).to_contain_text("через три дня пройдена")
        page.reload()
        expect(loc(".sm-feedback")).to_contain_text("через три дня пройдена")
        assert stored(page,f"MathExam.similarity.v1.p{n}.{v}")["spaced"]
    page.goto(atlas+"similarity.html#chapter")
    assert loc(".sm-grid").inner_text().count("✓")==(13 if preview else 26)
    if preview: assert loc(".sm-grid").inner_text().count("с помощью")==13
    print("13 practice and delayed checks at 72h", "after previews" if preview else "without previews")


def pairs(page, atlas):
    loc = page.locator
    page.goto(atlas+"similarity.html#chapter")
    loc(".sm-pair-link").click()
    for i,correct in enumerate((1,2,0,2,0,1)):
        expect(loc(".sm-test .sm-scale")).to_contain_text(f"Пара {i+1}")
        loc(f"[data-order='{(correct+1)%3}']").tap()
        expect(loc(".sm-feedback.sm-error")).not_to_be_empty()
        loc("[data-nudge]").press("Enter")
        expect(loc(".sm-hint")).to_be_visible()
        loc(f"[data-order='{correct}']").press("Enter")
        expect(loc(".sm-feedback.sm-good")).to_contain_text("Верно")
        expect(loc(".sm-test figure")).to_contain_text("C =")
        layout(page)
        if i<5:
            loc("[data-pair]").tap()
    page.reload()
    expect(loc(".sm-test .sm-fine")).to_contain_text("Верно 6 из 6")
    loc("[data-order='2']").tap()
    expect(loc(".sm-test .sm-fine")).to_contain_text("Верно 5 из 6")
    print("AA including permutations and counterexamples")


def prediction(page, expected_cd):
    loc = page.locator
    expect(loc("input[name=distance]")).to_have_accessible_name(re.compile(r"\bCD\b"))
    expect(loc(".sm-calculation")).to_have_js_property("open", False)
    # At AB = BC = 35 the known AL and the unknown CD both equal 36.
    # At AB = AL = 48 the known BC and the unknown CD both equal 12.
    leak = re.compile(rf"\bCD\s*=\s*{expected_cd}\b")
    chart = loc(".sm-chart svg")
    assert not leak.search(chart.get_attribute("aria-label"))
    for selector in (".sm-givens",".sm-hint",".sm-feedback"):
        expect(loc(selector)).not_to_contain_text(leak)
    visible = chart.locator("text").all_text_contents()
    assert "D" not in visible
    assert visible.count(str(expected_cd)) <= (1 if expected_cd in (12,36) else 0)


def drag_station_left(page):
    page.locator(".sm-chart").evaluate("e=>e.scrollIntoView({block:'center'})")
    x,y = page.locator("[data-station] circle").first.evaluate(
        "e=>{let r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}")
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x-80,y,steps=6)
    page.mouse.up()


def fieldwork(page, atlas):
    loc = page.locator
    page.set_viewport_size({"width":360,"height":740})
    station = loc(".sm-station input")
    reply = loc("input[name=distance]")
    for name, mistake, value, start, target, new_ab, lengths in (
        ("final",16,48,2,1,40,(32,24,16,12)), ("bay",36,1260,1,3,56,(36,24,20,9))
    ):
        page.goto(atlas+"similarity.html#"+name)
        expect(loc(".sm-pager [aria-current]")).to_have_attribute("href","#"+name)
        assert page.evaluate("document.activeElement.getBoundingClientRect().bottom<=innerHeight")
        expect(loc(".sm-question h2")).to_be_in_viewport(ratio=1)
        expect(reply).to_be_in_viewport(ratio=1)
        expect(loc(".sm-station")).to_be_hidden()
        expect(loc("[data-move]")).to_be_hidden()
        expect(loc(".sm-calculation")).to_be_hidden()
        drag_station_left(page)
        expect(loc(".sm-givens")).to_contain_text("CD = "+str(lengths[start]))
        answer(page,mistake,False)
        expect(loc(".sm-feedback")).to_be_in_viewport(ratio=0.99)
        mistake_text = loc(".sm-feedback").text_content()
        loc("[data-help]").tap()
        expect(loc(".sm-feedback")).to_be_hidden()
        expect(loc(".sm-feedback")).to_have_text(mistake_text)
        expect(reply).to_have_attribute("aria-invalid","true")
        expect(loc(".sm-calculation summary")).to_be_visible()
        expect(loc(".sm-hint")).to_be_in_viewport(ratio=0.99)
        if name=="bay":
            for term in ("36 м","AC","площадь"):
                expect(loc(".sm-feedback")).to_contain_text(term,ignore_case=True)
            expect(loc("[data-base]").first).to_be_visible()
            reply.fill("1")
            expect(reply).not_to_have_attribute("aria-invalid","true")
            expect(loc("[data-base]").first).to_be_visible()
            expect(loc(".sm-hint")).to_be_visible()
            expect(loc(".sm-hint")).to_contain_text("42")
        loc(".sm-field textarea").fill(NOTE)
        answer(page,value)
        expect(loc(".sm-good")).to_be_visible()
        expect(loc(".sm-good")).to_contain_text("Передвинь")
        expect(loc(".sm-station")).to_be_hidden()
        loc(".sm-calculation summary").press("Enter")
        loc("[data-move]").tap()
        expect(loc(".sm-station")).to_be_hidden()
        drag_station_left(page)
        expect(loc(".sm-givens")).to_contain_text("AB = "+str(new_ab))
        expect(reply).to_have_value("")
        expect(loc(".sm-hint")).to_be_hidden()
        prediction(page,lengths[target])
        loc(".sm-response [type=submit]").tap()
        expect(loc(".sm-error")).not_to_be_empty()
        expect(loc(".sm-calculation")).to_be_hidden()
        answer(page,value,False)
        expect(loc(".sm-calculation summary")).to_be_visible()
        answer(page,lengths[start],False)
        if name=="final":
            expect(loc(".sm-chart [data-ray] text")).to_have_text("32 м")
            miss = loc(".sm-chart [data-ray] text").bounding_box()
            known = loc(".sm-chart text").filter(has_text=re.compile("^48$")).bounding_box()
            assert miss["y"]+miss["height"]+2 <= known["y"], (miss,known)
            impact = loc(".sm-chart [data-ray] circle").bounding_box()
            assert miss["x"]+miss["width"]+2 <= impact["x"], (miss,impact)
        expect(loc(".sm-chart [data-trial]")).to_be_visible()
        expect(loc(".sm-chart [data-ray]")).to_be_visible()
        expect(loc(".sm-station")).to_be_hidden()
        prediction(page,lengths[target])
        loc("[data-help]").tap()
        expect(loc(".sm-hint")).to_be_in_viewport(ratio=0.99)
        expect(loc(".sm-feedback")).to_be_hidden()
        prediction(page,lengths[target])
        loc("[data-return]").press("Enter")
        expect(reply).to_have_value(str(value))
        expect(loc(".sm-hint")).to_be_hidden()
        loc("[data-move]").press("Enter")
        expect(reply).to_have_value(str(lengths[start]))
        page.reload()
        expect(reply).to_have_value(str(lengths[start]))
        expect(loc(".sm-error")).not_to_be_empty()
        expect(loc(".sm-station")).to_be_hidden()
        prediction(page,lengths[target])
        answer(page,lengths[target])
        expect(loc(".sm-good")).to_be_visible()
        expect(station).to_be_visible()
        expect(station).to_have_value(str(target))
        expect(loc(".sm-chart [data-trial]")).to_have_count(0)
        assert "D" in loc(".sm-chart svg text").all_text_contents()
        drag_station_left(page)
        expect(station).to_have_value("0")
        for pos,cd in enumerate(lengths):
            if pos:
                station.press("ArrowRight")
            expect(station).to_have_value(str(pos))
            expect(loc(".sm-calculation div")).to_be_hidden()
            if pos==start:
                expect(reply).to_have_value(str(value))
            elif pos==target:
                expect(reply).to_have_value(str(cd))
            else:
                expect(reply).to_have_value("")
                prediction(page,cd)
                answer(page,cd)
            if pos!=start:
                expect(loc(".sm-chart svg")).to_contain_text(str(cd))
            expect(loc(".sm-good")).to_contain_text("Верно")
            loc(".sm-calculation summary").press("Enter")
            for number in (value,cd):
                expect(loc(".sm-calculation div")).to_contain_text(str(number))
        page.reload()
        expect(loc(".sm-field textarea")).to_have_value(NOTE)
        expect(reply).to_have_value(str(lengths[-1]))
        expect(loc(".sm-good")).to_contain_text("Верно")
        reply.fill("0")
        expect(loc(".sm-feedback")).to_be_empty()
        loc("[data-left]").tap()
        loc("[data-right]").tap()
        expect(reply).to_have_value("0")
        expect(loc(".sm-feedback")).to_be_empty()
        station.press("Home")
        expect(reply).to_have_value(str(lengths[0]))
        expect(loc(".sm-good")).to_contain_text("Верно")
        for _ in range(start):
            station.press("ArrowRight")
        expect(reply).to_have_value(str(value))
        reply.fill("0")
        expect(station).to_be_visible()
        station.press("ArrowLeft")
        expect(station).to_have_value(str(start-1))
        expect(reply).not_to_have_accessible_name(re.compile(r"\bCD\b"))
        expect(loc(".sm-good")).to_have_count(0)
        if name=="bay":
            # At this position 36 can simply be read off CD.
            answer(page,36,False)
            expect(loc(".sm-feedback")).not_to_contain_text("Ты нашёл")
            expect(loc(".sm-feedback")).to_contain_text("AC")
        layout(page)
    loc(".sm-pager a[href='#cape']").tap()
    expect(loc(".sm-pager [aria-current]")).to_have_attribute("href","#cape")
    expect(station).to_be_hidden()
    expect(reply).to_have_value("")
    for length in (24,36,30):
        expect(loc(".sm-chart svg")).to_contain_text(str(length))
    expect(loc(".sm-calculation")).to_be_hidden()
    answer(page,45,False)
    loc("[data-help]").tap()
    expect(reply).to_have_attribute("aria-invalid","true")
    expect(loc(".sm-calculation summary")).to_be_visible()
    expect(loc(".sm-hint")).to_be_in_viewport(ratio=0.99)
    loc(".sm-field textarea").fill(NOTE)
    answer(page,20)
    expect(loc(".sm-good")).to_contain_text("Верно")
    page.reload()
    expect(reply).to_have_value("20")
    expect(loc(".sm-field textarea")).to_have_value(NOTE)
    expect(loc(".sm-good")).to_contain_text("Верно")
    print("Both surveys, separate predictions at all stations, reverse ratio and notes")


def legacy_fieldwork(page, atlas):
    url=atlas+"similarity.html"
    page.goto(url+"?demo=1#chapter")
    old={"station":2,"answer":"48","tried":True,"passed":True,"help":False,
         "reason":NOTE,"checkedAt":3,"confirmed":True}
    page.evaluate("d=>localStorage.setItem('MathExam.similarity.v1.coast.0',JSON.stringify(d))", old)
    page.goto(url+"#final")
    loc=page.locator
    expect(loc(".sm-field textarea")).to_have_value(NOTE)
    expect(loc("input[name=distance]")).to_have_value("48")
    expect(loc(".sm-good")).to_contain_text("Передвинь")
    expect(loc(".sm-station")).to_be_hidden()
    loc("[data-move]").tap()
    expect(loc("input[name=distance]")).to_have_value("")
    expect(loc(".sm-good")).to_have_count(0)
    prediction(page,24)
    answer(page,48,False)
    expect(loc(".sm-station")).to_be_hidden()
    answer(page,24)
    loc("[data-left]").press("Enter")
    expect(loc(".sm-station input")).to_be_focused()
    loc(".sm-station input").press("ArrowRight")
    expect(loc(".sm-warning")).to_be_empty()
    assert stored(page,"MathExam.similarity.v1.coast.0")["reason"]==NOTE
    # Correct number but a missing or invalid anchor. Keep the draft and
    # note, without telling the pupil to use an unavailable control.
    page.evaluate("localStorage.removeItem('MathExam.similarity.v1.sighting.0.1')")
    for anchor in (0, 5):
        page.evaluate("d=>localStorage.setItem('MathExam.similarity.v1.coast.0',JSON.stringify(d))",
                      dict(old,checkedAt=anchor))
        page.reload()
        expect(loc("input[name=distance]")).to_have_value("48")
        expect(loc(".sm-field textarea")).to_have_value(NOTE)
        expect(loc(".sm-good")).to_have_count(0)
        expect(loc(".sm-station")).to_be_hidden()
        loc(".sm-response button[type=submit]").tap()
        expect(loc(".sm-good")).to_contain_text("Верно")
        expect(loc("[data-move]")).to_be_visible()
    # For the largest legacy station require a fresh, unequal pair of lengths.
    page.evaluate("d=>localStorage.setItem('MathExam.similarity.v1.coast.1',JSON.stringify(d))",
                  dict(old,station=3,answer="1260",checkedAt=4))
    page.goto(url+"#bay")
    loc("[data-move]").tap()
    expect(loc(".sm-givens")).to_contain_text("AB = 45")
    prediction(page,20)
    answer(page,20)
    print("Legacy confirmation retains the measured distance but cannot pass a new prediction")


def demo(page,atlas):
    loc = page.locator
    page.add_init_script("""window.journal=[];
      for(const method of ['getItem','setItem','removeItem']){
        const fn=Storage.prototype[method];
        Storage.prototype[method]=function(k,...rest){
          if(/^(mathExamGeometry|mathExamCourseProgress|MathExam[.]similarity)/.test(k))journal.push([method,k]);
          return fn.call(this,k,...rest)
        }
      }""")
    for n,unit in LESSON.items():
        page.goto(f"{atlas}{unit}.html?demo=1&board=1#p{n}")
        loc("[data-code]").tap()
        link=loc(".sm-sharing input")
        assert link.input_value().endswith(f"/{unit}.html?demo=1#p{n}")
        loc("[data-personal]").press("Enter")
        assert link.input_value().endswith(f"/{unit}.html#practice{n}")
        page.keyboard.press("Escape")
        expect(loc("[data-code]")).to_be_focused()
        loc(".research-predict button").tap()
        loc("#observation").fill(NOTE)
        assert page.evaluate("journal")==[]
        layout(page)
    for name in ("chapter","pairs","practice63","repeat63","reserve63","final","bay","cape"):
        page.goto(atlas+"similarity.html?demo=1#"+name)
        if name=="pairs":
            loc("[data-order='1']").tap()
        elif name!="chapter":
            answer(page,999,False)
        if name in ("final","bay","cape"):
            loc(".sm-share").tap()
            assert loc(".sm-sharing input").input_value().endswith("/similarity.html?demo=1#"+name)
            page.keyboard.press("Escape")
            answer(page,{"final":48,"bay":1260,"cape":20}[name])
            if name!="cape":
                expect(loc(".sm-station")).to_be_hidden()
                loc("[data-move]").tap()
                answer(page,24 if name=="final" else 9)
                expect(loc(".sm-station input")).to_be_visible()
            loc(".sm-field textarea").fill(NOTE)
        assert page.evaluate("journal")==[]
    page.goto(atlas+"similarity.html?demo=1&board=1#chapter")
    loc(".sm-invite").tap()
    for name in ("final","bay","cape"):
        expect(loc(".sm-pager [aria-current]")).to_have_attribute("href","#"+name)
        expect(loc("input[name=distance]")).to_have_value("")
        loc(".sm-deck [aria-label='Дальше']").press("Enter")
    expect(loc(".sm-invite")).to_be_visible()
    loc(".sm-deck [aria-label='Назад']").press("Enter")
    expect(loc(".sm-pager [aria-current]")).to_have_attribute("href","#cape")
    assert page.evaluate("journal")==[]
    page.goto(atlas+"similarity.html?demo=1#p63")
    stage(page,5)
    loc("#written").fill(NOTE)
    loc("[data-action=finish]").tap()
    expect(loc(".fin")).not_to_contain_text("Сохранено")
    expect(loc(".fin [data-export]")).to_be_hidden()
    assert page.evaluate("journal")==[]
    print("Projection and public QR addresses, no student journal access in demo")


def conflict(page, atlas):
    url=atlas+"similarity.html#practice63"
    page.goto(url)
    other=page.context.new_page()
    other.goto(url)
    page.locator(".sm-response input").fill("21")
    answer(other,15)
    expect(other.locator(".sm-warning")).to_contain_text("другой вкладке")
    other.goto(atlas+"similarity.html#repeat63")
    other.goto(url)
    expect(other.locator(".sm-response input")).to_have_value("15")
    expect(other.locator(".sm-feedback")).to_contain_text("в этой вкладке")
    page.reload()
    expect(page.locator(".sm-response input")).to_have_value("21")
    other.close()
    page.add_init_script("Storage.prototype.setItem=()=>{throw new Error('quota')}")
    page.goto(atlas+"similarity.html#practice64")
    page.reload()
    answer(page,12)
    expect(page.locator(".sm-warning")).not_to_be_empty()
    expect(page.locator(".sm-feedback")).not_to_contain_text("первой попытки")
    assert stored(page,"MathExam.similarity.v1.p64.0") is None
    print("Two-tab warning and storage rejection")


def cards(page, atlas):
    page.goto(atlas+"similarity.html?demo=1#chapter")
    data = json.loads((REPO/"geometry-course/textbook/data/course.json").read_text())
    keys=[r["id"] for r in data["lessons"] if r["source"].get("chapter")=="VIII"]
    links=page.locator(".sm-numbers a")
    urls=links.evaluate_all("links=>links.map(a=>a.href)")
    assert len(keys)==164 and sorted(k.split("#")[-1] for k in urls)==sorted(keys)
    assert links.evaluate_all("links=>links.every(a=>a.target==='_blank'&&a.relList.contains('noopener'))")
    page.locator(".sm-library summary").first.press("Enter")
    with page.expect_popup() as opened_book:
        links.first.click()
    reader = opened_book.value
    for i,url in enumerate(urls):
        if i:
            reader.goto(url)
        expect(reader.locator(".lesson-permalink")).to_have_attribute("href","#"+url.split("#")[-1])
        expect(reader.locator(".textbook-condition")).to_have_text(re.compile(r"\S"))
    reader.close()
    print("164 textbook destinations and nonempty conditions")


def lower_buttons(page,atlas):
    page.goto(atlas+"similarity.html#p65")
    page.locator(".research-predict button").tap()
    for step in (0,2,3,4,5):
        page.locator(".stage-footer [data-action=next]").press("Enter")
        expect(page.locator("#lesson")).to_have_attribute("data-lesson-stage",str(step))
        assert page.evaluate("""()=>{
          const top=document.querySelector('#lesson h2').getBoundingClientRect().top;
          return top>=0 && top<innerHeight;
        }"""), step
    print("Footer navigation brings the next stage into view")


def cycles(page, atlas):
    # Compare the score to the actual distinct conditions. A tiny bank
    # reveals errors that a single trip through the six stages cannot see.
    for unit,label,limit in (("midline",69,17),("trig-right",74,33)):
        page.goto(f"{atlas}{unit}.html#p{label}")
        stage(page,4)
        results=page.evaluate("""limit=>{
          const q=s=>document.querySelector(s);
          const result=[];
          for(let i=0;i<limit;i++){
            const state=()=>JSON.parse(localStorage.getItem('mathExamGeometry.v1')).units[COURSE_CONFIG.unit.id];
            const before=state(),[question,value]=JSON.parse(before.currentTaskKey);
            q('#answer').value=String(value);
            q('#answer').dispatchEvent(new Event('input',{bubbles:true}));
            q('#answer-form').requestSubmit();
            result.push([question,before.repeatedTask,state().independent]);
            q('[data-action=new-task]').click();
          }
          return result;
        }""",limit)
        seen=set()
        for question,repeated,count in results:
            assert repeated==(question in seen), (unit,question,repeated,len(seen))
            seen.add(question)
            assert count==len(seen), (unit,question,count,len(seen))
        assert 1<len(seen)<limit
    print("Only the first sight of each independent condition can earn credit")


def imported(page, atlas):
    loc=page.locator
    url=atlas+"midline.html"
    page.goto(url+"#p69")
    stage(page,3)
    loc("#answer").fill("2")
    loc("#answer").press("Enter")
    loc("#answer").fill("23/7")
    stage(page,4)
    loc("#answer").fill("8")
    loc("#answer").press("Enter")
    loc("#answer").fill("38/9")
    stage(page,3)
    expect(loc("#answer")).to_have_value("23/7")
    with page.expect_download() as download:
        loc("#export-progress").click()
    data=json.loads(Path(download.value.path()).read_text())
    assert data["units"]["midline"]["draft"]=="38/9"
    base=atlas.split("geometry-course/atlas/")[0]
    with opened(page.context.browser,base) as fresh:
        fresh.goto(atlas+"similarity.html")
        fresh.evaluate("d=>GeoStore.open(COURSE_CONFIG.catalog.map(u=>u.id)).import(d)",data)
        fresh.goto(url)
        expect(fresh.locator("#answer")).to_have_value("")
        stage(fresh,4)
        expect(fresh.locator("#answer")).to_have_value("38/9")
        assert state(fresh)["assisted"]
    print("Portable independent draft stays separate even after a prior error")


def small_phone(page, atlas):
    page.set_viewport_size({"width":320,"height":568})
    for n,unit in LESSON.items():
        for mode in ("?demo=1","?demo=1&board=1"):
            page.goto(f"{atlas}{unit}.html{mode}#p{n}")
            button=page.locator(".research-predict button")
            expect(button).to_be_visible()
            top=page.locator(".sm-board").first.bounding_box()["y"]
            r=button.bounding_box()
            assert top>=-1 and r["height"]>=44 and r["y"]+r["height"]<=569,(n,mode,top,r)
            layout(page)
    page.set_viewport_size({"width":568,"height":320})
    for n,unit in LESSON.items():
        page.goto(f"{atlas}{unit}.html?demo=1#p{n}")
        focus=page.locator(":focus")
        rect=focus.bounding_box()
        assert rect["y"]<320 and rect["y"]+rect["height"]>0,n
        page.keyboard.press("Tab")
        expect(page.locator(".research-predict select")).to_be_focused()
        page.locator(".research-predict button").press("Enter")
        page.locator("[data-restart]").press("Enter")
        rect=focus.bounding_box()
        assert rect["y"]<320 and rect["y"]+rect["height"]>0,n
    print("13 first screens with a complete 320 × 568 prediction button and visible 568 × 320 focus")


def parallel(page, atlas):
    url=atlas+"similarity.html"
    page.goto(url)
    stage(page,3)
    other=page.context.new_page()
    other.goto(url)
    stage(page,4)
    stage(page,3)
    page.locator("#answer").fill("12345")
    stage(other,4)
    assert stored(other,"MathExam.similarity.v1.example.similarity")["draft"]=="12345"
    stage(other,3)
    expect(other.locator("[data-example-warning]")).not_to_be_empty()
    other.close()

    # The first tab has already saved its input but has not submitted yet.
    stage(page,4)
    page.locator("#answer").fill("36")
    page.wait_for_function('''()=>JSON.parse(localStorage.getItem("mathExamGeometry.v1")).units.similarity.draft==="36"''')
    other=page.context.new_page()
    other.goto(url)
    expect(other.locator("#answer")).to_have_value("36")
    other.locator('[data-action="show-solution"]').click()
    other.locator("#answer").press("Enter")
    assert state(other)["independent"]==0 and state(other)["assisted"]
    assert state(other)["attempts"]==1
    page.locator("#answer").press("Enter")
    assert state(page)["independent"]==0
    expect(page.locator("#answer-feedback")).not_to_contain_text("учтён как самостоятельный")
    other.close()
    print("Parallel tabs cannot erase a guided draft or count an assisted answer")


def damaged(page, atlas):
    url=atlas+"similarity.html"
    page.clock.set_fixed_time(START)
    page.goto(url+"?demo=1#p63")
    # Opening a lesson in this chapter must preserve the *entire* unreadable journal.
    legacy={"atlas-similarity":{"runs":3,"best":100,"passed":True}}
    page.evaluate("d=>localStorage.setItem('mathExamCourseProgress.v1',JSON.stringify(d))",legacy)
    broken={"version":1,"units":{"similarity":None,"midline":{"written":NOTE}}}
    page.evaluate("d=>localStorage.setItem('mathExamGeometry.v1',JSON.stringify(d))",broken)
    page.goto(url+"#practice63")
    expect(page.locator("#storage-notice")).to_be_visible()
    answer(page,15)
    page.evaluate("localStorage.setItem('MathExam.similarity.v1.visit.63','broken')")
    page.goto(url+"#repeat63")
    page.clock.set_fixed_time(START+timedelta(hours=72))
    page.reload()
    answer(page,7)
    expect(page.locator(".sm-warning")).not_to_be_empty()
    expect(page.locator(".sm-feedback")).not_to_contain_text("проверка через три дня",ignore_case=True)
    assert not stored(page,"MathExam.similarity.v1.p63.1")["spaced"]
    page.reload()
    assert stored(page,"mathExamGeometry.v1")==broken
    assert stored(page,"mathExamCourseProgress.v1")==legacy
    print("Damaged progress preserved and unreadable exposure history earns no delayed credit")


def practice_history(page, atlas):
    page.clock.set_fixed_time(START)
    url=atlas+"similarity.html"
    page.goto(url+"#practice63")
    answer(page,15)
    first=stored(page,"MathExam.similarity.v1.p63.0")["done"]
    page.clock.set_fixed_time(START+timedelta(hours=72))
    page.goto(url+"#repeat63")
    answer(page,7)
    expect(page.locator(".sm-feedback")).to_contain_text("через три дня пройдена")
    for text in ("15 ", "15,0", "32"):
        page.goto(url+"#practice63")
        page.locator(".sm-response input").fill(text)
        assert stored(page,"MathExam.similarity.v1.p63.0")["done"]==first
        page.goto(url+"#repeat63")
        expect(page.locator(".sm-feedback")).to_contain_text("через три дня пройдена")
    page.goto(url+"#practice64")
    other=page.context.new_page()
    other.goto(url+"#practice64")
    other.locator("[data-hint]").click()
    answer(page,12)
    expect(page.locator(".sm-warning")).not_to_be_empty()
    page.clock.set_fixed_time(START+timedelta(hours=144))
    page.goto(url+"#repeat64")
    answer(page,15)
    assert not stored(page,"MathExam.similarity.v1.p64.1")["spaced"]
    other.close()
    page.goto(url+"#practice65")
    answer(page,15)
    page.goto(url+"#repeat65")
    page.locator(".sm-response input").fill("4")
    page.evaluate("localStorage.removeItem('MathExam.similarity.v1.visit.65')")
    page.clock.set_fixed_time(START+timedelta(hours=216))
    for _ in range(2):
        page.reload()
        expect(page.locator(".sm-practice")).to_have_attribute("data-version","2")
    print("Delayed credit survives later edits and requires a saved first success")


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--base",help="Site root URL including any prefix, without geometry-course/")
    args=parser.parse_args()
    with serve(args.base) as base, sync_playwright() as w:
        atlas=base+"geometry-course/atlas/"
        exe=os.environ.get("CHROMIUM_EXECUTABLE_PATH") or shutil.which("chromium")
        browser=w.chromium.launch(executable_path=exe)
        for fn,width in ((small_phone,320),(parallel,390),(damaged,390),(practice_history,390),
                         (experiments,390),(lessons,1280),(pairs,320),(fieldwork,360),(legacy_fieldwork,320),
                         (demo,768),(conflict,414),(cycles,390),(lower_buttons,320),(imported,1280),(cards,1024)):
            with opened(browser,base,width) as page:
                fn(page,atlas)
        for preview in (False,True):
            with opened(browser,base,320 if preview else 1280) as page:
                practice(page,atlas,preview)
        browser.close()
    print("ATANASYAN_SIMILARITY_VIII_PASS")


if __name__=="__main__":
    main()
