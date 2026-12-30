"""Public practice, managed replay and EGE return using only the local checkout."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://mathexam.space"
TRAINER = ORIGIN + "/trainers/oge-basics/percentages/percent-change.html"
EXAM = ORIGIN + "/ege-baza/path/index.html#lesson=practice-percent-reverse"
PARENT = "http://localhost:3001"


def local(route):
    url = urlsplit(route.request.url)
    if route.request.url == PARENT + "/":
        route.fulfill(content_type="text/html", body='<!doctype html><body style="margin:0"></body>')
        return
    path = ROOT / url.path.lstrip("/")
    if url.hostname == "mathexam.space" and path.is_file() and ROOT in path.resolve().parents:
        route.fulfill(path=path)
    else:
        route.abort()


def public(page):
    page.goto(TRAINER + "#two-changes")
    page.wait_for_selector("#percent-series")
    page.wait_for_selector(".bh-toggle")
    assert page.text_content("#p-badge") == "Два изменения подряд", page.text_content("#p-badge")
    assert page.locator("#chips .chip.active").text_content().endswith("Два изменения подряд")
    for href, label in [("/topics/procenty/#change", "К разбору скидок"),
                        ("/school-discovery/percent-check.html", "Проверить себя")]:
        link = page.locator(f'#view-practice a[href="{href}"]')
        assert link.inner_text() == label and link.get_attribute("target") == "_blank"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")

    # Fix only the native generator's next five draws. No checker is stubbed.
    page.click(".bs-practice-options summary")
    for draws, draft, actual, part, op in [
        ([.16, .8, .8, .9, .9], "400", 200, 50, "вычесть из"),
        ([.01, .3, .1, .9, .1], "400", 440, 10, "прибавить к"),
        ([.30, .3, .6, .1, .8], "1 200", 900, 25, "вычесть из"),
    ]:
        page.evaluate("""values => {
            const random = Math.random;
            Math.random = () => values.length ? values.shift() : random();
        }""", draws)
        page.locator("#chips button").filter(has_text="Два изменения подряд").click()
        page.fill("#practice-in", draft)
        first = int(draft.replace(" ", ""))
        if " " in draft:
            page.click(".bh-toggle")
            assert "25% от 1200" in page.inner_text(".bs-hint-output")
            page.click(".bh-toggle")
        for _ in range(2):
            page.press("#practice-in", "Enter")
            feedback = page.inner_text("#p-fb")
            assert f"{first} — верный результат первого изменения" in feedback, feedback
            assert f"{part}% от {first}" in feedback and op in feedback and str(actual) not in feedback
        page.click(".bh-toggle")
        assert op in page.inner_text(".bs-hint-output")
        if " " in draft:
            page.click("#p-sol")
            assert "Разбор." in page.inner_text(".bs-hint-output")
            assert str(actual) in page.inner_text(".bs-hint-output")
            assert page.is_disabled("#p-check")
        else:
            page.click(".bh-toggle")
            page.fill("#practice-in", str(actual))
            page.click("#p-check")
            assert "с поддержкой" in page.inner_text("#p-fb")

    page.click("#p-next")
    prompt = page.inner_text("#p-q .prompt")
    page.fill("#practice-in", "27")
    page.click(".bs-navigation summary")
    page.click("[data-nav=learn]")
    assert "После верного ответа" in page.inner_text("#view-learn")
    for i, answer in enumerate(["500", "0,7", "25", "25", "1980"]):
        steps = page.locator("#l-rail button")
        assert steps.nth(i).is_enabled()
        if i < 4:
            assert steps.nth(i + 1).is_disabled()
        if i == 1:
            page.locator("#l-q label").nth(1).click()
        else:
            page.fill("#lesson-in", answer)
        page.click("#l-check")
        assert "Верно" in page.inner_text("#l-fb")
        page.click("#l-next")
    assert page.inner_text("#p-q .prompt") == prompt and page.input_value("#practice-in") == "27"


def managed(page):
    # Hydrate the real learning bridge from a local parent, then replay an error.
    page.goto(PARENT)
    page.evaluate("""src => {
        const iframe = document.createElement('iframe');
        iframe.style = 'width:100%;height:800px;border:0';
        iframe.src = src;
        window.events = [];
        window.addEventListener('message', e => {
            if (e.source !== iframe.contentWindow || e.data.protocol !== 'mathexam-learning') return;
            events.push(e.data);
            if (e.data.type === 'ready') window.sendState = payload =>
                iframe.contentWindow.postMessage({...e.data, type:'hydrate', payload}, e.origin);
        });
        document.body.append(iframe);
    }""", TRAINER + "?learning=1&channel=percenttestchannel&parentOrigin=" + PARENT + "#two-changes")
    page.wait_for_function("() => !!window.sendState")
    frame = page.frames[1]
    task = frame.evaluate("""() => {
        const saved = MathExamRemediation.create('percentages/percent-change',1411);
        saved.taskSpec.trainerId = 'oge-basics';
        saved.taskSpec.id = saved.taskSpec.contentId;
        return {...saved, readOnly:false};
    }""")
    page.evaluate("saved => sendState(saved)", task)
    frame.wait_for_selector("#lm-answer:enabled")
    assert frame.locator("#percent-series").count() == 0
    assert "800" in frame.inner_text(".lm-prompt")
    frame.fill("#lm-answer", "400")
    for _ in range(2):
        frame.click("#lm-check")
        msg = frame.inner_text(".lm-feedback.incorrect")
        assert "50% от 400" in msg and "вычесть из 400" in msg and "200" not in msg, msg
    page.wait_for_function("() => events.filter(e=>e.payload.kind==='check').length===2")
    task["state"] = page.evaluate("events.findLast(e=>e.payload.kind==='check').payload.state")
    page.evaluate("saved => sendState(saved)", task)
    page.wait_for_function("() => events.filter(e=>e.type==='applied'&&!e.payload.error).length===2")
    assert frame.input_value("#lm-answer") == "400"
    assert "50% от 400" in frame.inner_text(".lm-feedback.incorrect")
    frame.click(".bh-toggle")
    assert "50% от 400" in frame.inner_text(".lm-current-help")
    frame.click(".bh-toggle")
    frame.fill("#lm-answer", "200")
    frame.click("#lm-check")
    frame.wait_for_selector("#lm-new")
    page.wait_for_function("() => events.some(e=>e.payload.kind==='check'&&e.payload.state.completed)")


def exam(page):
    page.goto(EXAM)
    page.wait_for_selector("#answer")
    assert "960" in page.inner_text(".task-first-problem")
    assert "960 : 0,6" not in page.inner_text("#feedback")
    page.fill("#answer", "1344")
    page.press("#answer", "Enter")
    assert "960 : 0,6" not in page.inner_text("#feedback")
    link = page.locator('#ege-remediation a[href*="percent-change.html"]')
    target = link.evaluate("a=>a.href")
    assert "returnTo=" in target
    page.goto(target)
    page.wait_for_selector("#percent-series")
    assert page.locator('#view-practice a[href="/topics/procenty/#change"]').count() == 0
    page.click("#ege-return a")
    page.wait_for_selector("#answer")
    assert page.url == EXAM and page.input_value("#answer") == "1344"
    page.fill("#answer", "1600")
    page.press("#answer", "Enter")
    for _ in range(2):
        message = page.inner_text("#feedback")
        assert "100% − 40% = 60%" in message and "960 : 60 · 100 = 960 : 0,6 = 1600" in message, message
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        page.reload()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH"))
        for width in (320, 390, 1280):
            page = browser.new_page(viewport={"width": width, "height": 800}, is_mobile=width < 500)
            page.route("**/*", local)
            page.set_default_timeout(25000)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            for case in (public, managed, exam):
                case(page)
                assert not errors, errors
                print(width, case.__name__, "OK")
            page.context.close()
        browser.close()
