"""Regression for the optional number-line repair in the profile #18 lab."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from math import isclose, sqrt
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


FOLDER = Path(__file__).parent
COUNTS = ["0", "2", "4", "3", "4", "3", "2"]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def prove_fixtures():
    for center, k, hole, level in [(0, 9, 2, 5), (2, 16, -1, 7)]:
        roots = sorted(center + sign * sqrt(k + branch * level)
                       for sign in [-1, 1] for branch in [-1, 1])
        assert len(set(roots)) == 4 and hole in roots
        assert all(isclose(abs((x - center) ** 2 - k), level) for x in roots)
        assert 2 * center - hole in roots and 2 * center - hole != hole
        assert len([x for x in roots if x != hole]) == 3


def visit(browser, url, width):
    page = browser.new_page(viewport={"width": width, "height": 900})
    assert page.goto(url).ok
    assert page.locator("#rootOffer").is_hidden()
    page.get_by_role("button", name="Задача 2").click()
    page.locator("#levels").fill("0;5;9")
    page.locator("#checkLevels").click()
    assert page.locator("#rootOffer").is_hidden()
    for i, value in enumerate(COUNTS):
        page.locator(f"#r{i}").fill(value)
    return page


def exercise(browser, url, width):
    page = visit(browser, url, width)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    # Both subtracting zero and subtracting two are possible mistakes.
    wrong = "2" if width < 600 else "4"
    page.locator("#r3").fill(wrong)
    page.locator("#checkCounts").click()
    assert page.locator("#rootOffer").is_visible()
    assert page.locator("#rootRepair").is_hidden()
    page.locator("#rootOffer").click()
    assert page.locator("#rootRepair").is_visible()
    assert page.locator("#rootTransfer").is_hidden()
    page.locator('#rootChoices [data-point="mirror"]').click()
    assert "Сверь" in page.locator("#rootMessage").inner_text()
    assert page.locator("#rootTransfer").is_hidden()
    page.locator('#rootChoices [data-point="hole"]').click()
    assert page.locator("#forbiddenPoint").get_attribute("fill") == "white"
    assert page.locator("#rootTransfer").is_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    # Navigating away and back must not discard a repair or restart its counter.
    page.locator("#transferLevel").fill("7")
    page.get_by_role("button", name="Задача 3").click()
    assert page.locator("#rootRepair").is_hidden()
    page.get_by_role("button", name="Задача 2").click()
    assert page.locator("#transferLevel").input_value() == "7"
    assert page.locator("#r3").input_value() == wrong
    page.locator("#transferMirror").fill("5x")
    page.locator("#checkTransfer").click()
    assert "целому" in page.locator("#transferMessage").inner_text()
    if width < 600:
        page.locator("#transferLevel").fill("9")
        page.locator("#transferMirror").fill("−5")
        page.locator("#checkTransfer").click()
        assert "подставь" in page.locator("#transferMessage").inner_text()
        page.locator("#transferLevel").fill("7")
        page.locator("#checkTransfer").click()
        assert "расстояние" in page.locator("#transferMessage").inner_text()
    page.locator("#transferMirror").fill("5")
    page.locator("#checkTransfer").click()
    expected = "после исправления" if width < 600 else "с первой попытки"
    assert expected in page.locator("#transferMessage").inner_text()
    assert page.locator("#checkTransfer").is_disabled()
    page.locator("#r3").fill("3")
    page.locator("#checkCounts").click()
    assert "2: Числа и уровни: решено с помощью" in page.locator("#progress").inner_text()
    assert not errors, errors
    page.close()
    # Independent success stays independent if the pupil explores afterward.
    page = visit(browser, url, width)
    page.locator("#checkCounts").click()
    page.locator("#rootOffer").click()
    assert "2: Числа и уровни: верно с первой содержательной попытки" in page.locator("#progress").inner_text()
    page.close()


if __name__ == "__main__":
    prove_fixtures()
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=FOLDER))
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/profile18-critical-levels.html"
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get("CHROME_BIN"))
            for width in (320, 390, 768, 1280):
                exercise(browser, url, width)
                print(f"{width} px · guided retry and independent control OK")
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
