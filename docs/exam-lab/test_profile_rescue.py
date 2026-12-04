"""Check the source, print each packet and verify isolated PDF contents.

Usage: python docs/exam-lab/test_profile_rescue.py [--write-pdfs]
Needs Playwright, Chromium and PyMuPDF. Set CHROMIUM_PATH when needed.
"""
import argparse
import os
import shutil
from fractions import Fraction as F
from pathlib import Path

import fitz
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
SOURCE = HERE / "profile-rescue-fractions.html"
PDFS = HERE / "fraction-worksheets"
TITLES = {
    "lesson": ["Первая попытка", "Три короткие пробы", "Карточки для доработки", "Два новых уравнения"],
    "home": ["Домашняя работа"],
    "week": ["Недельная проба"],
    "teacher": ["Как провести занятие", "Ответы и промежуточные шаги"],
}
# The visible conditions are checked as well as the independently calculated answers.
EXPECTED = {
    "entry": ("3/4 x − 5/8 = 1/2", (F(1,2) + F(5,8)) / F(3,4)),
    "s0": ("x − 7 = −2", -2 + 7), "s1": ("x − 4 = 3", 3 + 4),
    "s2": ("x + 6 = 2", 2 - 6), "s3": ("x + 3 = −5", -5 - 3),
    "f0": ("1/3 + 1/2", F(1,3) + F(1,2)), "f1": ("1/4 + 1/2", F(1,4) + F(1,2)),
    "f2": ("2/3 − 1/6", F(2,3) - F(1,6)), "f3": ("−1/4 + 1/6", -F(1,4) + F(1,6)),
    "d0": ("2/3 : 4/5", F(2,3) / F(4,5)), "d1": ("3/4 : 1/2", F(3,4) / F(1,2)),
    "d2": ("2/5 : 3/5", F(2,5) / F(3,5)), "d3": ("−3/8 : 3/4", -F(3,8) / F(3,4)),
    "t1": ("5/6 x + 1/4 = −1/6", (-F(1,6) - F(1,4)) / F(5,6)),
    "t2": ("2/5 x + 3/10 = 9/10", (F(9,10) - F(3,10)) / F(2,5)),
    "home": ("7/10 x − 3/5 = 9/20", (F(9,20) + F(3,5)) / F(7,10)),
    "week": ("3/8 x + 5/12 = −1/3", (-F(1,3) - F(5,12)) / F(3,8)),
    "fresh": ("1/6 = 1/2 − 2/3 x", (F(1,2) - F(1,6)) / F(2,3)),
}


def validate_packet(contents, group):
    """Exactly one intended activity per physical page, with intact page margins."""
    with fitz.open(stream=contents, filetype="pdf") as pdf:
        assert len(pdf) == len(TITLES[group]), (group, len(pdf))
        for page, title in zip(pdf, TITLES[group]):
            assert abs(page.rect.width - 595) < 2 and abs(page.rect.height - 842) < 2
            visible = " ".join(page.get_text().split())
            assert title in visible and "Комплект 2" in visible, (group, title, visible)
            for other, titles in TITLES.items():
                if other != group:
                    assert all(t not in visible for t in titles if t not in {"Домашняя работа", "Недельная проба"}), (group, other)
            for x0, y0, x1, y1, *_ in page.get_text("blocks"):
                assert x0 >= 39 and y0 >= 39 and x1 <= 556 and y1 <= 804, (group, title, x0, y0, x1, y1)


def verify(write):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium"), args=["--no-sandbox"])
        page = browser.new_page()
        page.goto(SOURCE.as_uri())
        observed = page.locator("[data-item]").count()
        assert observed == len(EXPECTED) == page.locator("[data-key]").count()
        for key, (question, answer) in EXPECTED.items():
            assert page.locator(f'[data-item="{key}"] math').get_attribute("aria-label") == question
            stated = page.locator(f'[data-key="{key}"] math').get_attribute("aria-label")
            assert F(stated.replace("−", "-")) == answer, key
        for width in (320, 390, 768, 1280):
            page.set_viewport_size({"width": width, "height": 800})
            assert not page.locator("details[open]").count()
            assert page.locator(".pdfs a[download]").count() == 4
            for group in TITLES:
                summary = page.locator(f"#{group} summary")
                summary.focus()
                page.keyboard.press("Enter")
                assert page.locator(f"#{group} .sheet").first.is_visible()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (group,width)
                page.keyboard.press("Enter")
        for group in TITLES:
            packet = page.locator(f"#{group}")
            packet.evaluate("el => { el.open = true; el.classList.add('print-packet'); }")
            pdf = page.pdf(prefer_css_page_size=True, print_background=True)
            validate_packet(pdf, group)
            target = PDFS / (group + ".pdf")
            if write:
                target.write_bytes(pdf)
            validate_packet(target.read_bytes(), group)
            packet.evaluate("el => { el.open = false; el.classList.remove('print-packet'); }")
        browser.close()
    print(f"{len(EXPECTED)} exact conditions and answers; four responsive widths; four separate A4 PDFs, eight pages.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--write-pdfs", action="store_true")
    verify(parser.parse_args().write_pdfs)
