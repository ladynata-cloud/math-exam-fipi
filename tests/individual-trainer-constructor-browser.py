"""Run the teacher-to-pupil flow over HTTP with two independent browser contexts."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import argparse
import os
import subprocess

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CASES = [
    ("НОК 12 18", [("2 2 3", "2 3 3"), ("36",)]),
    ("7/24 ~ 5/18", [("72",), ("3", "4"), ("21", "20")]),
    ("1/3 ? 2/6", [("6",), ("2", "1"), ("2", "2"), ("=",)]),
    ("5/12 + 7/18", [("36",), ("3", "2"), ("15", "14"), ("29", "36"), ("29", "36")]),
    ("1/4 - 3/4", [("4",), ("1", "1"), ("1", "3"), ("-2", "4"), ("-1", "2")]),
    ("2,4 * 0,5", [("120",), ("2",), ("1,20",)]),
    ("0,48 : 0,6", [("1",), ("4,8", "6"), ("0,8",)]),
]


# Deliberate mistakes at each of the 25 steps of the seven exercises in CASES.
MISTAKES = [
    [("3 4", "2 3 3"), ("24",)],
    [("144",), ("4", "4"), ("7", "20")],
    [("2",), ("3", "1"), ("2", "4"), ("<",)],
    [("72",), ("3", "3"), ("15", "7"), ("28", "36"), ("58", "72")],
    [("8",), ("2", "1"), ("1", "1"), ("2", "4"), ("-2", "4")],
    [("12",), ("1",), ("12",)],
    [("2",), ("0,48", "6"), ("8",)],
]
EXTREMES = [
    ("999,999 * 999,999", [("999998000001",), ("6",), ("999998,000001",)]),
    ("999/997 + 999/991", [("988027",), ("991", "997"), ("990009", "996003"),
                            ("1986012", "988027"), ("1986012", "988027")]),
    ("НОК 1 1", [("1", "1"), ("1",)]),
    ("3,6 : 0,10", [("2",), ("360", "10"), ("36",)]),
]


def export_pdf(page):
    """Browser print must work even when the learner left homework collapsed."""
    opened = page.locator("#homework").evaluate("e=>e.open")
    state = page.locator("#card").inner_text()
    values = page.locator("#card input").evaluate_all("els=>els.map(e=>e.value)")
    data = page.pdf(format="A4")
    text = subprocess.check_output(["pdftotext", "-layout", "-", "-"], input=data).decode()
    assert text.count("\f") == 1 and "Домашняя работа" in text
    assert "Мастерская индивидуальных" not in text and "Твоя тренировка" not in text
    assert page.locator("#homework").evaluate("e=>e.open") == opened
    assert page.locator("#card").inner_text() == state
    assert page.locator("#card input").evaluate_all("els=>els.map(e=>e.value)") == values
    return text


def answer(page, values):
    if values[0] in ("=", "<", ">"):
        page.locator(f'[data-sign="{values[0]}"]').click()
    else:
        fields = page.locator("#card input")
        assert fields.count() == len(values)
        for field, value in zip(fields.all(), values):
            field.fill(value)
        assert fields.evaluate_all("els=>els.every(e=>e.scrollWidth<=e.clientWidth+1)")
        assert page.locator("#feedback").inner_text() == ""
        fields.last.press("Enter")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def check_hints_and_limits(form, page):
    exercises = CASES + EXTREMES
    form.locator("#tasks").fill("\n".join(name for name, _ in exercises))
    form.locator("#hw").fill("\n".join(f"{n}/998 ~ 999/997" for n in range(1, 25)))
    form.locator("#build").click()
    page.goto(form.locator("#share").input_value())
    page.get_by_text("Задание 1 из 11", exact=True).wait_for()
    page.locator("#card input").first.fill("3 4")
    text = export_pdf(page)
    assert text.count("Приведи к общему знаменателю") == 24
    for i, (_, steps) in enumerate(exercises):
        for j, values in enumerate(steps):
            if i < len(CASES):
                answer(page, MISTAKES[i][j])
                assert page.locator("#feedback.bad").inner_text()
                if values != ("=",):
                    assert page.locator('#card input[aria-invalid="true"]').count() > 0
            hint = page.locator("#hint-button")
            hint.click()
            assert hint.get_attribute("aria-expanded") == "true"
            assert page.locator("#hint").inner_text().strip()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            answer(page, values)
        page.locator("#next").click()
    assert "без ошибок и подсказок: 0 из 11" in page.locator("#card").inner_text()


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run(browser, origin, width):
    url = origin + "/trainers/lesson-practice/constructor.html"
    viewport = {"width": width, "height": 840}
    teacher = browser.new_context(viewport=viewport, permissions=["clipboard-read", "clipboard-write"])
    pupil = browser.new_context(viewport=viewport)
    try:
        form = teacher.new_page()
        response = form.goto(url)
        assert response.status == 200
        assert response.body() == (ROOT / "trainers/lesson-practice/constructor.html").read_bytes()
        assert form.locator("[data-mathexam-home-link]").get_attribute("href") == "/"
        form.evaluate("history.replaceState(null, '', '?probe=teacher-only')")
        form.locator('[data-preset="decimal"]').click()
        assert "3,6 : 0,12" in form.locator("#tasks").input_value()
        form.locator("#tasks").fill("1 : 3")
        form.locator("#build").click()
        assert form.locator("#build-error").is_visible() and form.locator("#output").is_hidden()
        form.locator("#tasks").fill("\n".join(name for name, _ in CASES))
        form.locator("#hw").fill("НОК 8 12\n1/2 - 1/3")
        form.locator("#build").click()
        link = form.locator("#share").input_value()
        assert link.startswith(url + "#v1.") and link == form.locator("#preview").get_attribute("href")
        form.locator("#copy").click()
        assert form.evaluate("navigator.clipboard.readText()") == link
        form.evaluate("Object.defineProperty(navigator.clipboard, 'writeText', {value: async()=>{ throw Error('denied'); }})")
        form.locator("#copy").click()
        assert "выделена" in form.locator("#copy-status").inner_text()
        assert form.locator("#share").evaluate("e=>e.selectionEnd-e.selectionStart") == len(link)
        form.locator("#tasks").fill("НОК 2 4")
        assert form.locator("#output").is_hidden()
        page = pupil.new_page()
        errors = []
        page.on("pageerror",lambda error: errors.append(str(error)))
        page.goto(link)
        assert page.locator("#student").is_visible() and page.locator("#builder").is_hidden()
        page.locator("#card input").first.fill("2 2 3")
        closed_pdf = export_pdf(page)
        assert "НОК(8; 12)" in closed_pdf
        for i, (_, steps) in enumerate(CASES):
            for j, values in enumerate(steps):
                fields = page.locator("#card input")
                if i == 0 and j == 1:
                    fields.first.fill("72")
                    fields.first.press("Enter")
                    assert "не наименьшее" in page.locator("#feedback").inner_text()
                if i == 1 and j == 0:
                    assert page.get_by_role("img", name="Дробь, числитель 7, знаменатель 24", exact=True).count() == 1
                    page.locator("#hint-button").click()
                    assert page.locator("#hint").is_visible()
                if values == ("=",):
                    assert page.get_by_role("button", name="Равно", exact=True).count() == 1
                    page.locator('[data-sign="="]').click()
                else:
                    assert fields.count() == len(values)
                    assert page.get_by_role("textbox").count() == len(values)
                    for f, value in zip(fields.all(), values):
                        f.fill(value)
                    fields.last.press("Enter")
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.locator("#next").click()
        assert "Решено: 7 из 7" in page.locator("#card").inner_text()
        assert "без ошибок и подсказок: 5 из 7" in page.locator("#card").inner_text()
        page.locator("#homework summary").click()
        assert page.locator("#hw-list li").count() == 2
        assert export_pdf(page) == closed_pdf
        page.locator("#homework summary").click()
        assert export_pdf(page) == closed_pdf
        page.locator("#restart").click()
        assert "Задание 1 из 7" in page.locator("#card").inner_text()
        if width == 320:
            check_hints_and_limits(form, page)
        page.goto(url + "#v1.%")
        page.locator("#invalid").wait_for(state="visible")
        assert page.locator("#student").is_hidden()
        assert not errors, errors
        print(f"{width}px: seven exercise types, both copy paths, printed homework, restart and invalid link passed")
    finally:
        pupil.close()
        teacher.close()


def check(origin):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE_PATH"))
        try:
            for width in (320, 390, 1280):
                run(browser, origin, width)
        finally:
            browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--live", action="store_true", help="Verify the published page using synthetic tasks")
    if parser.parse_args().live:
        check("https://mathexam.space")
        raise SystemExit

    with ThreadingHTTPServer(("127.0.0.1",0),partial(QuietHandler,directory=str(ROOT))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            check(f"http://127.0.0.1:{server.server_port}")
        finally:
            server.shutdown()
