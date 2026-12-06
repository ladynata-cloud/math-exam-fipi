"""Exercise the actual public diagnostic UI while diverting telemetry locally."""
import json
import os
import shutil
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(os.environ.get("MATHEXAM_ROOT", Path(__file__).resolve().parents[1]))
BASE = "https://mathexam.space/lessons/diagnostika/"
CORRECT = {"school": (1, 2, 2, 1), "oge": (1, 0, 2, 0),
           "base": (1, 2, 1, 2), "profile": (1, 0, 2, 1)}
GOALS = ("diagnostic_start", "diagnostic_complete", "diagnostic_practice_open")


def local_response(route):
    url = urlparse(route.request.url)
    if url.hostname == "mc.yandex.ru" and url.path == "/metrika/tag.js":
        route.fulfill(status=200, content_type="application/javascript", body="/* Test delivery only */")
        return
    if url.hostname != "mathexam.space":
        route.abort()
        return
    if url.path == "/lessons/":
        route.fulfill(status=200, content_type="text/html", body='<main id="contact">Связь</main><script defer src="/assets/lesson-funnel.js"></script>')
        return
    rel = url.path.strip("/")
    path = ROOT / rel
    if path.is_dir():
        path = path / "index.html"
    if path.is_file():
        route.fulfill(path=path)
    else:
        route.fulfill(status=404, body="")


def goals(page):
    return [call[2] for call in page.evaluate("window.metricCalls") if call[1] == "reachGoal"]


def pending(page):
    return [entry[0] for entry in page.evaluate("JSON.parse(sessionStorage.getItem('mathexam.study-events.v1')) || []")]


def submit(page, choice):
    page.locator("#answers input").nth(choice).check()
    page.locator("#submit").click()


def no_overflow(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def contact_return(browser):
    context = browser.new_context(viewport={"width":390, "height":844})
    context.route("**/*", local_response)
    context.add_init_script("window.metricCalls=[]; window.ym=(...args)=>window.metricCalls.push(args)")
    # Register locally served placeholders, without contacting either messenger.
    for address in ("https://t.me/ladynata3000", "https://vk.ru/ladynata3000", "https://t.me/unrelated_test_fixture"):
        context.route(address, lambda route: route.fulfill(content_type="text/html", body="Synthetic destination"))
    page = context.new_page()
    page.goto(BASE + "?track=school")
    for answer in CORRECT["school"]:
        submit(page, answer)
    unrelated_link = page.get_by_role("link", name="Написать в Telegram")
    unrelated_link.evaluate("a => a.href='https://t.me/unrelated_test_fixture'")
    with context.expect_page() as target:
        unrelated_link.click()
    target.value.close()
    assert pending(page) == list(GOALS[:2])
    page.locator('#report a[href="https://t.me/unrelated_test_fixture"]').evaluate(
        "a => a.href='https://t.me/ladynata3000'"
    )
    for address, local_name in (("https://t.me/ladynata3000", "diagnostic_contact_telegram"),
                                ("https://vk.ru/ladynata3000", "diagnostic_contact_vk")):
        link = page.locator(f'#report a[href="{address}"]')
        # A synthetic event cannot count as a user action.
        link.evaluate("e=>e.dispatchEvent(new MouseEvent('auxclick', {bubbles:true,button:1}))")
        assert local_name not in pending(page)
        with context.expect_page() as target:
            link.click(button="middle" if local_name.endswith("_vk") else "left")
        target.value.close()
        assert pending(page).count(local_name) == 1
    assert not page.evaluate("window.metricCalls")
    page.goto("https://mathexam.space/lessons/?private=TEST", referer=BASE + "?track=school")
    assert "lesson_contact_click" not in goals(page)
    assert pending(page)[-2:] == ["diagnostic_contact_telegram", "diagnostic_contact_vk"]
    page.goto("https://mathexam.space/lessons/#contact", referer=BASE + "?track=school")
    page.wait_for_function("window.metricCalls.filter(c=>c[2]==='lesson_contact_click').length===2")
    contacts = page.evaluate("window.metricCalls.filter(c=>c[2]==='lesson_contact_click').map(c=>c[3])")
    assert contacts == [{"page":"/lessons/diagnostika/", "placement":"study_return", "destination":service}
                        for service in ("telegram", "vk")]
    assert not pending(page)
    page.reload()
    assert "lesson_contact_click" not in goals(page)
    context.close()


def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or shutil.which("chromium"))
        checks = 0
        for width in (320, 390, 1280):
            context = browser.new_context(viewport={"width": width, "height": 800})
            context.route("**/*", local_response)
            context.add_init_script("window.metricCalls=[]; window.ym=(...args)=>window.metricCalls.push(args);")
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            for track, right in CORRECT.items():
                page.goto(BASE + "?track=" + track)
                no_overflow(page)
                assert not goals(page), "A visit alone must not count as a diagnostic start"
                page.locator("#submit").click()
                assert page.locator("#validation").inner_text()
                for index in right:
                    submit(page, index)
                    no_overflow(page)
                assert page.locator("#review details").count() == 4
                assert "Все четыре ответа верны" in page.locator("#observation").inner_text()
                assert pending(page) == list(GOALS[:2]), pending(page)
                assert not page.evaluate("window.metricCalls"), "An external counter started on the diagnostic"
                assert "SHOULD_NEVER_LEAVE" not in json.dumps(page.evaluate("window.metricCalls"))
                page.locator("#practice").click()
                assert pending(page) == list(GOALS)
                page.goto("https://mathexam.space/lessons/#contact", referer=BASE + "?track=" + track)
                page.wait_for_function("window.metricCalls.some(c=>c[1]==='reachGoal' && c[2]==='diagnostic_practice_open')")
                assert [g for g in goals(page) if g in GOALS] == list(GOALS)
                assert not pending(page)
                page.reload()
                assert not [g for g in goals(page) if g in GOALS]
                page.goto(BASE + "?track=" + track)
                for _ in right:
                    submit(page, 3)
                assert "пропущены" in page.locator("#observation").inner_text()
                assert all("Пропущено" in item for item in page.locator("#review summary").all_inner_texts())
                page.goto("https://mathexam.space/lessons/#contact", referer=BASE + "?track=" + track)
                page.wait_for_function("window.metricCalls.some(c=>c[2]==='diagnostic_complete')")
                page.goto(BASE + "?track=" + track)
                submit(page, (right[0] + 1) % 3)
                page.reload()
                assert "Задача 2" in page.locator("#progress").inner_text(), "lost draft after reload"
                assert page.locator("#resume-note").is_visible()
                page.locator("#back").click()
                assert page.locator("#answers input:checked").input_value() == str((right[0] + 1) % 3)
                page.locator("#submit").click()
                for index in right[1:]:
                    submit(page, index)
                assert pending(page) == list(GOALS[:2]), "Resuming a draft counted as another start"
                assert "Стоит разобрать" in page.locator("#review summary").first.inner_text()
                assert page.locator("#review summary").all_inner_texts()[1].endswith("Верно")
                assert page.locator("#step-why").inner_text().strip()
                assert page.get_by_role("link", name="Написать в Telegram").get_attribute("href") == "https://t.me/ladynata3000"
                assert page.get_by_role("link", name="Написать во ВКонтакте").get_attribute("href") == "https://vk.ru/ladynata3000"
                page.goto("https://mathexam.space/lessons/#contact", referer=BASE + "?track=" + track)
                page.wait_for_function("window.metricCalls.some(c=>c[2]==='diagnostic_complete')")
                checks += 3
            page.goto(BASE + "?track=profile")
            submit(page, 0)
            page.locator("#restart").click()
            assert page.locator("#answers input:checked").count() == 0
            assert "Задача 1" in page.locator("#progress").inner_text()
            page.goto(BASE + "?track=profile")
            submit(page, 0)
            for query, referrer in [
                ("?track=school&private=TEST_VALUE", ""),
                ("?track=school#TEST_VALUE", ""),
                ("?track=school", "https://mathexam.space/lessons/?private=TEST_VALUE"),
                ("?track=school", "https://outside.example/TEST_VALUE"),
            ]:
                page.goto("https://mathexam.space/lessons/" + query, referer=referrer)
                assert not [g for g in goals(page) if g in GOALS], "Unsafe return delivered study actions"
                assert pending(page), "Actions were discarded on an unsafe return"
            page.evaluate("sessionStorage.setItem('mathexam.study-events.v1', JSON.stringify([['diagnostic_start',Date.now()-21*60000],['PRIVATE',Date.now()],['demo_interaction',Date.now()]]))")
            page.goto("https://mathexam.space/lessons/",referer=BASE)
            page.wait_for_function("window.metricCalls.some(c=>c[2]==='demo_interaction')")
            assert "PRIVATE" not in str(page.evaluate("window.metricCalls"))
            assert GOALS[0] not in goals(page)
            assert not pending(page)
            page.goto(BASE + "?track=invalid")
            assert page.locator("#intro").is_visible()
            assert not page.locator("#quiz").is_visible()
            assert not errors, errors
            context.close()
        for scenario in ("storage blocked", "DNT", "GPC"):
            ctx = browser.new_context()
            ctx.route("**/*", local_response)
            init = {
                "storage blocked": "Object.defineProperty(window,'sessionStorage',{get(){throw Error('disabled')}});",
                "DNT": "Object.defineProperty(navigator,'doNotTrack',{get(){return '1'}});",
                "GPC": "Object.defineProperty(navigator,'globalPrivacyControl',{get(){return true}});",
            }[scenario]
            if scenario == "GPC":
                ctx.add_init_script("Object.defineProperty(navigator,'clipboard',{value:undefined});")
            else:
                ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin="https://mathexam.space")
            ctx.add_init_script(init)
            ctx.add_init_script("window.metricCalls=[]; window.ym=(...args)=>window.metricCalls.push(args)")
            ctx.route("https://t.me/ladynata3000", lambda route: route.fulfill(body="Synthetic destination"))
            page = ctx.new_page()
            page.goto(BASE + "?track=oge")
            for _ in range(4):
                submit(page, 3)
            assert page.locator("#report").is_visible()
            page.locator("#copy-message").click()
            expected = "Скопируйте выделенную фразу вручную." if scenario == "GPC" else "Скопировано."
            page.wait_for_function("text => document.querySelector('#copy-status').textContent === text", arg=expected)
            if scenario == "GPC":
                assert page.evaluate("window.getSelection().toString()") == page.locator("#sample").inner_text()
            else:
                assert page.evaluate("navigator.clipboard.readText()") == page.locator("#sample").inner_text().strip("«»")
            with ctx.expect_page() as target:
                page.locator('#report a[href="https://t.me/ladynata3000"]').click()
            target.value.close()
            if scenario != "storage blocked":
                assert not pending(page)
            page.goto("https://mathexam.space/lessons/#contact", referer=BASE + "?track=oge")
            assert "lesson_contact_click" not in goals(page)
            ctx.close()
        contact_return(browser)
        browser.close()
        print(f"{checks} completed journeys on 3 viewports. All four tracks, classification, goals, reset and recovery passed.")


if __name__ == "__main__":
    run()
