"""Exercise the two-way route with synthetic work in isolated Chromium contexts."""

import argparse
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


def state(page):
    return page.evaluate("window.RootsPythagorasBoard.getState()")


def check_route(browser, base, width):
    trainer = base + "/trainers/grade8-roots-pythagoras.html"
    lab = base + "/trainers/pythagoras-lab.html"
    phone = width <= 390
    page = browser.new_page(viewport={"width": width, "height": 800},
                            has_touch=phone, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(8000)
    topic = page.locator("#topic")
    entry = page.locator("#entry")
    link = page.locator('.lab-link[href="./pythagoras-lab.html"]')

    def follow(anchor):
        expect(anchor).to_be_visible()
        anchor.scroll_into_view_if_needed()
        if phone:
            anchor.tap()
        else:
            anchor.focus()
            page.keyboard.press("Enter")

    page.goto(trainer)
    expect(topic).to_have_value("6")
    expect(link).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    # Leave a choice, a previous draft, a completed square and an unfinished correction.
    topic.select_option("9")
    page.locator('[data-choice="0"]').click()
    page.locator("#task").select_option("1")
    page.locator('[data-choice="1"]').click()
    topic.select_option("0")
    entry.fill("9")
    page.locator("#check").click()
    page.locator("#next").click()
    entry.fill("10")
    page.locator("#check").click()
    page.locator("#hintBtn").click()
    entry.fill("25")
    before = state(page)
    assert before["positions"][0]["results"] == [True]
    assert before["positions"][0]["help"] and before["drafts"]["9-0"]["choice"] == 0
    follow(link)
    page.wait_for_url(lab)
    follow(page.locator('a[href="./grade8-roots-pythagoras.html"]').first)
    page.wait_for_url(trainer)
    expect(entry).to_have_value("25")
    assert state(page) == before

    follow(link)
    page.wait_for_url(lab)
    follow(page.locator('a[href="./grade8-roots-pythagoras.html?practice=pythagoras"]').first)
    expect(topic).to_have_value("9")
    expect(page.locator("#task")).to_have_value("1")
    expect(page.locator('[data-choice="1"]')).to_have_attribute("aria-pressed", "true")
    assert state(page)["positions"] == before["positions"]
    assert state(page)["drafts"] == before["drafts"]
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    page.goto(trainer + "?seed=example&practice=pythagoras#return")
    expect(topic).to_have_value("9")
    assert urlsplit(page.url).query == "seed=example" and urlsplit(page.url).fragment == "return"
    topic.select_option("0")
    page.reload()
    expect(topic).to_have_value("0")
    expect(entry).to_have_value("25")
    assert state(page) == before

    page.goto(trainer + "?practice=pythagoras&hw=1")
    expect(topic).to_have_value("11")
    expect(link).to_have_count(0)
    page.evaluate("""src => {
        const frame = document.createElement('iframe');
        frame.id = 'routeCheck';
        frame.src = src;
        document.body.append(frame);
    }""", trainer + "?practice=pythagoras")
    room = page.frame_locator("#routeCheck")
    expect(room.locator("#topic")).to_have_value("6")
    expect(room.locator(".lab-link")).to_have_count(0)

    # With storage unavailable, a direct visit must still allow solving and changing topics.
    page.add_init_script("""Object.defineProperty(window, 'localStorage', {
        get() { throw new DOMException('Storage unavailable', 'SecurityError'); }
    })""")
    page.goto(trainer + "?practice=pythagoras")
    expect(topic).to_have_value("9")
    expect(link).to_be_visible()
    page.locator('[data-choice="2"]').click()
    page.locator("#check").click()
    expect(page.locator("#next")).to_be_visible()
    topic.select_option("6")
    expect(entry).to_be_editable()
    entry.fill("1234")
    saved_in_tab = state(page)
    expect(link).to_have_attribute("target", "_blank")
    with page.context.expect_page() as popup:
        follow(link)
    popup.value.wait_for_url(lab)
    popup.value.close()
    assert state(page) == saved_in_tab
    assert not errors, errors
    page.close()
    print(f"PASS {width}px, drafts, practice, homework, embedded, storage denied")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="http://127.0.0.1:8000")
    args = parser.parse_args()
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"))
        for size in (320, 360, 390, 768, 1280):
            check_route(chromium, args.base.rstrip("/"), size)
        chromium.close()
    print("PYTHAGORAS_ROUTE_PASS")
