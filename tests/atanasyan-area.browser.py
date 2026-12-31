"""Chapter VII § 2. Run python tests/atanasyan-area.browser.py against the local site."""

import argparse
import re
import shutil
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


UNITS = ("area-parallelogram", "area-triangle", "area-trapezoid")
EXERCISES = (range(555, 564), range(564, 578), range(578, 581))
PARTS = {555: 4, 560: 3, 564: 4, 567: 2, 569: 3, 574: 2, 577: 2, 578: 3}
QUESTIONS = ((5,), (6, 7), (8,))
# Fixed fresh-course variants, then an independent check of the new problems.
GUIDED = (("6", "36"), ("36", "18"), ("9", "36"))
SOLO = ("32", "16", "24")
TRANSFER = (("10", "7"), ("36", "6"), ("13", "6"))
MISTAKES = (("8", "0,7"), ("72", "4"), ("10,5", "3"))
NOTE = "Высота перпендикулярна прямой, содержащей основание."
WRITTEN = "Сравню площади частей фигуры и обосную каждый переход."


def fits(page):
    size = page.evaluate("[document.documentElement.scrollWidth, innerWidth]")
    assert size[0] <= size[1], (page.url, size)


def stage(page, number):
    expect(page.locator("#lesson")).to_have_attribute("data-lesson-stage", str(number))
    expect(page.locator(f'[data-stage="{number}"]')).to_have_attribute("aria-current", "step")
    fits(page)


def jump(page, number):
    page.locator(f'[data-stage="{number}"]').click()
    stage(page, number)


def advance(page, number):
    page.locator('.stage-footer [data-action="next"]').click()
    stage(page, number)


def progress(page, unit):
    return page.evaluate("id => JSON.parse(localStorage['mathExamGeometry.v1']).units[id]", unit)


def book_links(page, i, base, open_cards):
    # Reuse the textbook's own hash navigation after one real popup per unit.
    book = page.locator(".as-book")
    if book.get_attribute("open") is None:
        book.locator("summary").click()
    expected = {f"main-{n}-part-{k}" for n in EXERCISES[i]
                for k in range(1, PARTS.get(n, 1) + 1)}
    expected.add(f"theory-{57+i}-part-1")
    expected.update(f"selfcheck-chapter-7-{q}-part-1" for q in QUESTIONS[i])
    prefix = base + "/geometry-course/textbook/#atanasyan-7-9-"
    links = book.locator("a")
    urls = links.evaluate_all("links => links.map(a => a.href)")
    assert sorted(urls) == sorted(prefix + key for key in expected), urls
    assert links.evaluate_all("links => links.every(a => a.target === '_blank' && a.relList.contains('noopener'))")
    fits(page)
    if open_cards:
        with page.expect_popup() as popup:
            links.first.click()
        reader = popup.value
        for n, url in enumerate(urls):
            if n:
                reader.goto(url)
            expect(reader.locator(".lesson-permalink")).to_have_attribute(
                "href", "#" + urlsplit(url).fragment, timeout=15000)
            expect(reader.locator(".textbook-condition")).to_have_text(re.compile(r"\S"))
        reader.close()
        print(f"PASS {UNITS[i]} · {len(urls)} textbook cards")
    book.locator("summary").click()


def experiment(page, i):
    stage(page, 1)
    select = page.locator(".research-predict select")
    submit = page.locator(".research-predict button")
    play = page.locator(".as-play")
    film = page.locator(".as-film input")
    submit.click()
    expect(play).to_be_hidden()
    expect(select).to_be_focused()
    select.select_option("b")
    submit.click()
    expect(play).to_be_visible()
    controls = page.locator(".as-sliders input")

    def values():
        return controls.evaluate_all("els => els.map(el => Number(el.value))")

    assert values() == ([4, 4], [-2], [6, 3, 4])[i], (UNITS[i], values())
    expect(page.locator(".research-figure [data-right-angle]").first).to_be_visible()
    play.click()
    expect(film).to_have_value("100")
    expect(page.locator(".research-readout")).to_contain_text(("24 см²", "12 см²", "18 см²")[i])
    expect(page.locator(".research-feedback")).not_to_contain_text("подтвердился")
    page.locator(".as-rewind").click()
    expect(film).to_have_value("0")
    film.press("ArrowRight")
    expect(film).to_have_value("1")
    film.press("End")
    expect(film).to_have_value("100")
    before = values()
    page.locator(".as-example").click()
    assert values() != before
    for slider in controls.all():
        previous = slider.input_value()
        slider.press("ArrowRight" if float(previous) < float(slider.get_attribute("max")) else "ArrowLeft")
        assert slider.input_value() != previous
    saved = values()
    page.locator("#observation").fill(NOTE)
    fits(page)
    page.reload()
    stage(page, 1)
    expect(page.locator("#observation")).to_have_value(NOTE)
    expect(film).to_have_value("100")
    assert values() == saved
    page.locator(".as-lab .as-retry").click()
    expect(select).to_have_value("")
    select.select_option("a")
    submit.click()
    play.click()
    expect(page.locator(".research-feedback")).to_contain_text("подтвердился")
    expect(page.locator("#observation")).to_have_value(NOTE)


def triangle_relations(page):
    tabs = page.locator(".atr-root [role=tab]")
    expect(tabs).to_have_count(4)
    for index, tab in enumerate(tabs.all()):
        tab.click()
        expect(tab).to_have_attribute("aria-selected", "true")
        expect(page.locator(".atr-image svg")).to_be_visible()
        options = page.locator(".atr-options button")
        expect(options).to_have_count(3)
        for option in options.all():
            option.click()
            expect(option).to_have_attribute("aria-pressed", "true")
            expect(page.locator(".atr-feedback").first).not_to_be_empty()
        if index == 2:
            page.locator(".atr-answers").get_by_role("button", name="2", exact=True).click()
            expect(page.locator(".atr-check .atr-feedback")).to_contain_text("Верно")
        fits(page)


def solve_course(page, i):
    advance(page, 0)
    expect(page.locator("#lesson .as-idea svg")).to_be_visible()
    if i == 1:
        triangle_relations(page)
    advance(page, 2)
    page.locator('[data-action="proof-trap"]').click()
    expect(page.locator("#proof-feedback")).not_to_be_empty()
    steps = page.evaluate("(COURSE_CONFIG.topicProof || COURSE_CONFIG.proof).steps.map(s => s.id)")
    assert steps
    for step in steps:
        page.locator(f'[data-proof="{step}"]').click()
        page.locator("#reason-choice").select_option("yes")
        page.locator('[data-action="reason-check"]').click()
    expect(page.locator('[data-action="proof-reset"]')).to_be_visible()
    advance(page, 3)
    for answer in GUIDED[i]:
        page.locator("#answer").fill(answer)
        page.locator("#answer").press("Enter")
    page.locator('[data-action="independent-start"]').click()
    stage(page, 4)
    page.locator("#answer").fill(SOLO[i])
    page.locator("#answer").press("Enter")
    expect(page.locator("#answer-feedback")).to_have_class(re.compile("good"))
    state = progress(page, UNITS[i])
    assert state["proof"] and state["guided"] and state["independent"] == 1
    # Flush the main form's deferred autosave before recording an exact snapshot.
    page.reload()
    stage(page, 4)
    expect(page.locator("#answer")).to_have_value(SOLO[i])


def transfer(page, i, phone):
    unit = UNITS[i]
    key = "mx-area-transfer-v1-" + unit
    field = page.locator(".atx-input")
    result = page.locator(".atx-feedback")
    original = progress(page, unit)
    for j, answer in enumerate(TRANSFER[i]):
        page.locator(f'[data-atx-task="{j}"]').click()
        expect(field).to_have_value("")
        if phone:
            field.fill(MISTAKES[i][j])
            page.locator(".atx-check").click()
            expect(result).to_have_attribute("data-atx-status", "retry")
            expect(result).not_to_be_empty()
            page.locator(".atx-hint").click()
            expect(page.locator(".atx-help")).to_be_visible()
            page.locator(".atx-hint").click()
            fits(page)
        field.fill(answer + ",0")
        expect(result).to_have_attribute("data-atx-status", "idle")
        field.press("Enter")
        expect(result).to_have_attribute("data-atx-status", "right")
        expect(result).to_contain_text("С подсказкой" if phone else "С первой попытки")
        fits(page)
    rows = page.evaluate("key => JSON.parse(localStorage[key]).tasks", key)
    assert all(r["first"] == ("assisted" if phone else "solo") for r in rows)
    assert progress(page, unit) == original
    expect(page.locator("#answer")).to_have_value(SOLO[i])
    expect(result).to_contain_text("Досрочная")
    # Advance only the application clock. The previous solution must stay hidden.
    page.clock.set_fixed_time(datetime.now(timezone.utc) + timedelta(days=3))
    page.locator('[data-atx-task="0"]').click()
    expect(field).to_have_value(TRANSFER[i][0] + ",0")
    page.locator('[data-atx-task="1"]').click()
    expect(field).to_have_value("")
    field.fill(TRANSFER[i][1])
    field.press("Enter")
    expect(result).to_contain_text("Повтор")
    expect(result).not_to_contain_text("Досрочная")
    field.fill("999")
    expect(result).to_have_attribute("data-atx-status", "idle")


def check_demo(page, url, i):
    # Exercise manual copying without touching the host clipboard.
    page.evaluate("() => { Object.defineProperty(navigator, 'clipboard', {value: undefined}); }")
    page.locator(".as-share").click()
    clean = f"https://mathexam.space/geometry-course/atlas/{UNITS[i]}.html?demo=1"
    expect(page.locator(".as-copy input")).to_have_value(clean)
    page.locator(".as-copy button").click()
    # Detect even a read that leaves no evidence in a before/after comparison.
    page.context.add_init_script("""if (location.search === '?demo=1') {
        window.storageCalls = 0;
        Object.defineProperty(window, 'localStorage', { get() {
            window.storageCalls++;
            throw new DOMException('No storage', 'SecurityError');
        }});
    }""")
    page.goto(url + "?demo=1")
    stage(page, 1)
    expect(page.locator("#export-progress")).to_be_hidden()
    assert page.locator(".as-topics a").evaluate_all(
        "a => a.length === 3 && a.every(el => el.search === '?demo=1')")
    page.locator(".research-predict select").select_option("unsure")
    page.locator(".research-predict button").click()
    expect(page.locator("#observation")).to_have_value("")
    page.locator("#observation").fill("Только для показа")
    jump(page, 4)
    expect(page.locator(".atx-input")).to_have_value("")
    page.locator(".atx-input").fill(TRANSFER[i][0])
    page.locator(".atx-check").click()
    expect(page.locator(".atx-feedback")).to_have_attribute("data-atx-status", "right")
    jump(page, 5)
    expect(page.locator("#written")).to_have_value("")
    page.locator("#written").fill("Не сохранять")
    page.locator('[data-action="finish"]').click()
    expect(page.locator(".fin [data-export]")).to_be_hidden()
    assert page.evaluate("window.storageCalls") == 0
    page.locator(".fin [data-close]").click()
    page.locator("#three summary").click()
    page.locator("#three input").fill("3")
    link = page.locator("#three .as-clean")
    expect(link).to_have_attribute("rel", re.compile(r"\bnoopener\b"))
    with page.expect_popup() as popup:
        link.click()
    display = popup.value
    expect(display).to_have_url(url + "?demo=1#three")
    check_synthesis(display)
    assert display.evaluate("window.storageCalls") == 0
    display.close()
    expect(page.locator("#three input")).to_have_value("3")
    assert page.evaluate("window.storageCalls") == 0
    page.goto(url)
    stage(page, 5)
    expect(page.locator("#written")).to_have_value(WRITTEN)
    jump(page, 4)
    expect(page.locator(".atx-input")).to_have_value("999")
    expect(page.locator("#answer")).to_have_value(SOLO[i])
    jump(page, 1)
    expect(page.locator("#observation")).to_have_value(NOTE)


def check_synthesis(page):
    block = page.locator("#three")
    slider = block.locator("input")
    expect(slider).to_be_visible()
    expect(slider).to_have_value("6")
    for length, name, area in (("6", "Параллелограмм", 24), ("0", "Треугольник", 12), ("3", "Трапеция", 18)):
        slider.fill(length)
        expect(block.locator(".as-caption")).to_contain_text(name)
        expect(block.locator(".as-result")).to_be_empty()
        block.locator(".primary").click()
        expect(block.locator(".as-result")).to_contain_text(f"= {area} см²")
        fits(page)
    block.get_by_role("button", name="Сначала", exact=True).click()
    expect(slider).to_have_value("6")
    expect(block.locator(".as-result")).to_be_empty()


def next_lesson(page, base, i, blocked=False):
    jump(page, 5)
    link = page.locator("#lesson .as-next")
    destination = f"atlas/{UNITS[i+1]}.html" if i < 2 else "atlas/pythagoras.html"
    if blocked:
        expect(link).to_have_attribute("target", "_blank")
        with page.expect_popup() as popup:
            link.click()
        target = popup.value
    else:
        link.click()
        target = page
    expect(target).to_have_url(base + "/geometry-course/" + destination)
    stage(target, 1)
    if i == 2:
        expect(target.locator(".research-predict button")).to_be_visible()
    if blocked:
        target.close()


def run(browser, base, width):
    phone = width == 320
    for i, unit in enumerate(UNITS):
        url = f"{base}/geometry-course/atlas/{unit}.html"
        page = browser.new_page(viewport={"width": width, "height": 780},
                                has_touch=phone, reduced_motion="reduce")
        page.set_default_timeout(8000)
        errors = []
        page.context.on("weberror", lambda error: errors.append(str(error.error)))
        page.goto(url)
        launcher = page.locator(".toplinks #maxexam-public-assistant .launcher")
        expect(launcher).to_be_visible()
        expect(launcher).to_have_css("position", "static")
        expect(launcher.locator("strong")).to_have_text("Навигатор")
        assert launcher.bounding_box()["height"] >= 44
        expect(page.locator('.as-topics [aria-current="page"]')).to_have_attribute("href", unit + ".html")
        book_links(page, i, base, not phone)
        experiment(page, i)
        solve_course(page, i)
        transfer(page, i, phone)
        advance(page, 5)
        page.locator("#written").fill(WRITTEN)
        page.locator('[data-action="finish"]').click()
        expect(page.locator(".fin #success")).to_be_visible()
        page.locator(".fin [data-close]").click()
        page.reload()
        stage(page, 5)
        expect(page.locator("#written")).to_have_value(WRITTEN)
        assert progress(page, unit)["complete"]
        check_demo(page, url, i)
        next_lesson(page, base, i)
        if phone:
            page.add_init_script("""Object.defineProperty(window,'localStorage',{get(){
                throw new DOMException('Storage unavailable','SecurityError');
            }})""")
            page.goto(url)
            expect(page.locator("#storage-notice")).to_be_visible()
            jump(page, 4)
            page.locator(".atx-input").fill("17")
            next_lesson(page, base, i, blocked=True)
            jump(page, 4)
            expect(page.locator(".atx-input")).to_have_value("17")
        assert not errors, errors
        page.close()
        print(f"PASS {unit} · {width}px · lesson, storage, transfer, demo")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="http://127.0.0.1:8018")
    args = parser.parse_args()
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"))
        for size in (1280, 320):
            run(chromium, args.base.rstrip("/"), size)
        chromium.close()
    print("ATANASYAN_AREA_PASS")
