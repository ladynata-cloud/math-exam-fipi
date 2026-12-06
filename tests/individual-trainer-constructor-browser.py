"""Run the teacher-to-pupil flow over HTTP with two independent browser contexts."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from tempfile import TemporaryDirectory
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
        form.goto(url)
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
        for i, (_, steps) in enumerate(CASES):
            for j, values in enumerate(steps):
                fields = page.locator("#card input")
                if i == 0 and j == 1:
                    fields.first.fill("72")
                    fields.first.press("Enter")
                    assert "не наименьшее" in page.locator("#feedback").inner_text()
                if i == 1 and j == 0:
                    page.locator("#hint-button").click()
                    assert page.locator("#hint").is_visible()
                if values == ("=",):
                    page.locator('[data-sign="="]').click()
                else:
                    assert fields.count() == len(values)
                    for f, value in zip(fields.all(), values):
                        f.fill(value)
                    fields.last.press("Enter")
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.locator("#next").click()
        assert "Решено: 7 из 7" in page.locator("#card").inner_text()
        assert "без ошибок и подсказок: 5 из 7" in page.locator("#card").inner_text()
        page.locator("#homework summary").click()
        assert page.locator("#hw-list li").count() == 2
        with TemporaryDirectory() as temp:
            pdf = Path(temp) / "homework.pdf"
            page.pdf(path=pdf,format="A4")
            text = subprocess.check_output(["pdftotext",str(pdf),"-"],text=True)
            assert "Домашняя работа" in text and "НОК(8; 12)" in text and "Мастерская индивидуальных" not in text
        page.locator("#restart").click()
        assert "Задание 1 из 7" in page.locator("#card").inner_text()
        page.goto(url + "#v1.%")
        page.locator("#invalid").wait_for(state="visible")
        assert page.locator("#student").is_hidden()
        assert not errors, errors
        print(f"{width}px: seven exercise types, both copy paths, printed homework, restart and invalid link passed")
    finally:
        pupil.close()
        teacher.close()


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1",0),partial(QuietHandler,directory=str(ROOT))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser=playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE_PATH"))
                try:
                    for width in (320,390,1280):
                        run(browser,f"http://127.0.0.1:{server.server_port}",width)
                finally:
                    browser.close()
        finally:
            server.shutdown()
