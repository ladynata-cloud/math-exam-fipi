"""Standalone percentage lessons. Use Python with Playwright and Chromium.

Only the question generators' random draws are fixed. Answers are entered
through real controls. All documents and scripts come from the checkout.
"""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
BASE = "https://mathexam.space/trainers/oge-basics/percentages/"
TOPICS = {
    43: ("percent-change", "PercentChange"),
    44: ("percent-choose-question", "PercentChoose"),
    45: ("percent-final-checkpoint", "PercentFinal"),
    46: ("percent-meaning", "PercentMeaning"),
    47: ("percent-of-number-and-whole", "PercentParts"),
    48: ("proportion", "Proportion"),
}
ONE = "Один процент"
PRICE = "Увеличить или уменьшить"


def local(route):
    u = urlsplit(route.request.url)
    f = ROOT / u.path.lstrip("/")
    if u.hostname == "mathexam.space" and f.is_file() and ROOT in f.resolve().parents:
        route.fulfill(path=f)
    else:
        route.abort()


def record(page, number):
    key = "ogeBasics" + TOPICS[number][1] + ".v2"
    return page.evaluate("k => JSON.parse(localStorage.getItem(k) || '{}')", key)


def load(page, number):
    page.goto(BASE + TOPICS[number][0] + ".html")
    page.wait_for_selector("#percent-series")
    page.wait_for_selector(".bh-toggle")
    page.click(".bs-practice-options summary")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    assert page.is_visible(".bs-practice-options .note")
    if number == 47:
        assert "до повышения" in page.inner_text(".bs-practice-options .note")


def draw(page, values):
    page.evaluate("""values => {
        const orig = Math.random;
        Math.random = () => values.length ? values.shift() : orig();
    }""", values)


def exercise(page, label, draws):
    draw(page, draws)
    chip = page.locator("#chips .chip").filter(has_text=label)
    chip.click()
    return chip


def answer(page, value, enter=False):
    page.fill("#practice-in", str(value))
    if enter:
        page.press("#practice-in", "Enter")
    else:
        page.click("#p-check")
    return page.text_content("#p-fb")


def counts(page, independent, supported=0, reviewed=0):
    actual = [int(page.text_content("#s-" + k)) for k in ("ind", "sup", "rev")]
    assert actual == [independent, supported, reviewed], actual


def series(page):
    load(page, 46)
    chip = exercise(page, ONE, [.22, .4])
    assert "300 тысяч жителей" in page.inner_text("#p-q")
    for bad in ["", "3 кг", "3%", "3₽", "3 0", "3,0,0", "3.00000000001"]:
        assert "Попытка не потрачена" in answer(page, bad, enter=bad != "3 кг")
        counts(page, 0)
        assert page.is_enabled("#p-check") and page.is_disabled("#p-next")
    for i, (values, reply) in enumerate([(None, "3"), ([.01, 0], "1,5"), ([.14, .9], "2.5")]):
        if values:
            draw(page, values)
            page.click("#p-next")
        assert "Самостоятельно" in answer(page, reply, enter=i == 1)
        counts(page, i+1)
        assert ("✓" in chip.inner_text()) == (i == 2)
        assert record(page, 46)["streak"]["one"] == i+1
    assert page.is_disabled("#p-sol") and page.is_disabled("#p-h1")
    assert "Три самостоятельных" in page.inner_text("#percent-series")
    load(page, 46)
    counts(page, 3)
    assert "✓" in chip.inner_text()
    exercise(page, ONE, [.22,.4])
    page.click(".bh-toggle")
    assert "сто равных частей" in page.text_content("#p-fb")
    assert "✓" not in chip.inner_text()
    assert record(page, 46)["streak"]["one"] == 0
    assert page.evaluate("JSON.parse(localStorage['mathExamCourseProgress.v1']).topics.ogeBasicsPercentMeaning.solved") == 0
    # Leave before answering. Help alone must survive a reload.
    load(page, 46)
    counts(page, 3)
    assert "✓" not in chip.inner_text()
    for i in range(3):
        exercise(page, ONE, [.22, .4])
        if i == 2:
            page.click(".bh-toggle")
        assert ("Верно, с поддержкой" if i == 2 else "Самостоятельно") in answer(page, 3)
    counts(page, 5, 1)
    assert "✓" not in chip.inner_text()
    load(page, 46)
    counts(page, 5, 1)
    exercise(page, ONE, [.22,.4])
    assert "Самостоятельно" in answer(page, "3 тыс. жителей")
    exercise(page, ONE, [.22,.4])
    assert "10%" in answer(page, 30)
    assert record(page, 46)["streak"]["one"] == 0
    assert "после исправления" in answer(page, 3)
    counts(page, 6, 2)
    exercise(page, ONE, [.22,.4])
    page.click(".bh-toggle")
    page.click("#p-sol")
    assert page.is_disabled("#practice-in") and page.is_enabled("#p-next")
    counts(page, 6, 2, 1)
    page.click("#p-next")
    assert page.is_enabled("#practice-in") and page.is_enabled("#p-check")
    print("46 · units, first attempts, help, reload, correction and reveal")


def prices(page, number):
    load(page, number)
    draws = [.3, .21, .15, .5] if number == 43 else [.24, .24, .1]
    exercise(page, PRICE, draws)
    assert "Цена 400 ₽ выросла на 15%" in page.inner_text("#p-q")
    assert "прибавка" in answer(page, 60)
    assert "как рубли" in answer(page, 415, enter=True)
    assert page.is_visible("#p-fb")
    assert "460" not in page.text_content("#p-fb")
    counts(page, 0)
    assert "Попытка не потрачена" in answer(page, "4 60")
    assert "Попытка не потрачена" in answer(page, "460%")
    assert "после исправления" in answer(page, "460 ₽")
    counts(page, 0, 1)
    exercise(page, PRICE, draws)
    page.click(".bh-toggle")
    assert "1%" in page.inner_text(".bs-hint-output")
    assert "60" not in page.inner_text(".bs-hint-output")
    page.click("#p-h2")
    assert "400 : 100 · 15" in page.inner_text(".bs-hint-output")
    assert "с поддержкой" in answer(page, "460 рублей")
    counts(page, 0, 2)
    load(page, number)
    counts(page, 0, 2)
    if number == 43:
        exercise(page, "Процент изменения", [.3,.21,.8,.1])
        assert "400 до 340" in page.inner_text("#p-q")
        assert "из 100%" in answer(page, "85%")
        assert "после исправления" in answer(page, "15%")
        exercise(page, PRICE, [.3,.75,.8,.5])
        assert "снизилась на 50%" in page.inner_text("#p-q")
        page.click(".bh-toggle")
        assert "200" not in page.inner_text(".bs-hint-output")
        assert "с поддержкой" in answer(page, 200)
        for form in (.01, .8):
            exercise(page, PRICE, [.3,.21,.1,form])
            assert "₽" not in page.inner_text("#p-q")
            assert "долю исходного числа" in answer(page, 415)
            assert "рубл" not in page.text_content("#p-fb")
            assert "изменение" in answer(page, 60)
            assert "после исправления" in answer(page, 460)
        exercise(page, "Два изменения подряд", [.01,.3,.3,.1,.8])
        assert "500" in page.inner_text("#p-q")
        page.click(".bh-toggle")
        text = page.inner_text(".bs-hint-output")
        assert "20% от 500" in text and "600" not in text
        assert "с поддержкой" in answer(page, 480)
    print(number, "· distinct 60/415 feedback, hint levels, units and decrease")


def reverse_price(page):
    load(page, 47)
    exercise(page, "Число по проценту", [.79, .34, .30])
    prompt = page.inner_text("#p-q .prompt")
    assert "15%" in prompt and "460 ₽" in prompt and "до повышения" in prompt
    assert "снизить новую цену на 15%" in answer(page, "391")
    counts(page, 0)
    page.click(".bh-toggle")
    assert "Прежняя цена" in page.text_content("#p-fb")
    page.click("#p-h2")
    assert "115%" in page.text_content("#p-fb")
    assert "с поддержкой" in answer(page, "400 ₽", enter=True)
    load(page, 47)
    counts(page, 0, 1)
    page.click(".bs-navigation summary")
    page.click("[data-nav=learn]")
    page.locator("#l-q .choice").filter(has_text="Целое").click()
    page.click("#l-check")
    page.click("#l-next")
    page.fill("#lesson-in", "7 00")
    page.press("#lesson-in", "Enter")
    assert "Проверьте запись" in page.inner_text("#l-fb")
    assert page.is_disabled("#l-next")
    page.fill("#lesson-in", "700")
    page.press("#lesson-in", "Enter")
    assert "Верно" in page.inner_text("#l-fb")
    assert page.is_enabled("#l-next")
    print("47 · reverse price 460 ₽ at +15%, diagnosis for 391 ₽, solution and F5")


# Independent solutions to the six generated checks (seed 2017).
ANSWERS = {
    43: [240, "40%", 125, 810, "250 ₽", 5, 20, "3 600"],
    44: ["Найти процент от числа", "200 ₽ — цена до изменения", "Больше",
         "Узнать, сколько это процентов", "Все 60 — весь класс", "Меньше"],
    45: ["200 ₽ — цена до изменения", 270, 400, "4%", "1 800 ₽", 25, 1620, 150, 40, 400, 40, 120],
    46: ["25 учеников", 15, 20, "120 литров", 25, 2],
    47: [10, 700, "25%", 48, "500 руб.", 5],
    48: [2, "6 : 10 = 300 : x", 300, 77, 1000, "6 : 11 = 300 : x"],
}


def checkpoint(page, number):
    load(page, number)
    if number == 45:
        exercise(page, PRICE, [.24,.24,.1])
        # Enter inside the final check must not verify the hidden practice draft.
        page.fill("#practice-in", "460")
    before = record(page, number)
    page.click(".bs-navigation summary")
    page.click("[data-nav=check]")
    page.evaluate("""() => {
        let seed = 2017;
        Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    }""")
    page.click("#check-start")
    items = page.locator("#check-list .qitem")
    assert items.count() == len(ANSWERS[number])
    if number == 45:
        page.fill("#chk1-in", "270")
        page.press("#chk1-in", "Enter")
        assert page.evaluate("document.activeElement.id") == "chk2-in"
        assert record(page, number) == before
        page.fill("#chk1-in", "2 70")
        page.click("#check-finish")
        assert page.is_visible("#check-run")
        assert "Проверьте запись" in page.inner_text(".percent-entry-error")
        assert record(page, number) == before
    if number == 47:
        assert "до повышения" in page.inner_text("#check-list")
    for i, value in enumerate(ANSWERS[number]):
        item = items.nth(i)
        if item.locator(".choices").count():
            item.get_by_text(value, exact=True).click()
        else:
            item.locator("input").fill(str(value))
    page.click("#check-finish")
    n = len(ANSWERS[number])
    assert page.inner_text("#r-score") == f"{n} / {n}", page.inner_text("#r-list")
    load(page, number)
    after = record(page, number)
    assert after["lastCheck"]["score"] == after["bestCheck"] == n
    assert f"{n} из {n}" in page.inner_text("#percent-last-check")
    if before:
        for key in ("independent", "supported", "reviewed", "streak"):
            assert before[key] == after[key]
    print(number, "· full check", n, "/", n, "stored separately")


def zero_result(page):
    # A submitted zero has a saved date and should be reported explicitly.
    load(page, 44)
    page.click(".bs-navigation summary")
    page.click("[data-nav=check]")
    page.click("#check-start")
    page.click("#check-finish")
    load(page, 44)
    assert "0 из 6" in page.inner_text("#percent-last-check")
    page.click(".bs-navigation summary")
    page.click("[data-nav=home]")
    assert "0 из 6" in page.inner_text("#home-best")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH"))
        for width in (360, 1366):
            print("Width", width)
            page = browser.new_page(viewport={"width": width, "height": 800}, is_mobile=width < 500)
            page.route("**/*", local)
            page.set_default_timeout(4000)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            series(page)
            reverse_price(page)
            prices(page, 43)
            prices(page, 45)
            zero_result(page)
            for k in TOPICS:
                checkpoint(page, k)
            for mode in ("board=1", "mode=exam"):
                page.goto(BASE + "percent-meaning.html?" + mode)
                assert not page.locator("#percent-series").count()
            assert not errors, errors
            page.context.close()
        browser.close()
