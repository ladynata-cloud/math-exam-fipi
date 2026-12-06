"""Regression for printing the direct-link homework from the browser menu."""
import os
from pathlib import Path

import fitz
from playwright.sync_api import sync_playwright


def main():
    root = Path(__file__).resolve().parents[1]
    source = root / "trainers" / "lesson-practice" / "fraction-lcm-01.html"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN"))
        for width in (320, 390, 1280):
            page = browser.new_page(viewport={"width": width, "height": 844})
            page.goto(source.as_uri())
            page.locator("#v0").fill("48")
            page.locator("#check").click()
            page.locator("#v0").fill("3")
            homework = page.locator("#homework")
            last_text = None
            for opened in (False, True, False):
                if homework.evaluate("el => el.open") != opened:
                    homework.locator("summary").click()
                with fitz.open(stream=page.pdf(format="A4"), filetype="pdf") as document:
                    assert len(document) == 1
                    text = " ".join(document[0].get_text().split())
                assert "НОК и обыкновенные дроби" in text
                assert "НОК(12; 18)" in text
                for number in range(1, 13):
                    assert f"{number}." in text.split()
                assert "13 150 − 7 250" in text
                assert "Проверить шаг" not in text
                if last_text is not None:
                    assert text == last_text
                last_text = text
                assert homework.evaluate("el => el.open") == opened
                assert page.locator("#v0").input_value() == "3"
                assert page.locator("#step-title").inner_text() == "Найди дополнительные множители"
            page.close()
        browser.close()
    print("Printed all 12 homework tasks on one A4 page in 9 browser exports; exercise restored.")


if __name__ == "__main__":
    main()
