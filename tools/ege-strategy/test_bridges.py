"""Run against a static checkout served at BASE_URL. Requires Playwright and Chromium."""

import os
import re

from playwright.sync_api import sync_playwright

BASE = os.getenv("BASE_URL", "http://127.0.0.1:8765").rstrip("/") + "/ege-profil/trainers/"


def print_and_board(page, sheet, excluded):
    page.get_by_text("На доску", exact=True).click()
    assert page.locator(".study-qr svg").is_visible()
    assert "clean=1" in page.locator(".study-qr a").get_attribute("href")
    page.emulate_media(media="print")
    assert not page.locator("main").is_visible()
    assert page.locator(sheet).is_visible()
    assert excluded not in page.locator("body").inner_text()
    assert len(re.findall(rb"/Type\s*/Page\b", page.pdf(prefer_css_page_size=True))) == 1
    page.emulate_media(media="screen")
    page.get_by_text("Закрыть доску", exact=True).click()


def no_scroll(page):
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")


def bridges(page):
    page.goto(BASE + "geometry-bridges.html?task=17&clean=1")
    assert "П1" in page.locator("#heading").inner_text()
    assert page.locator("#tasks svg").count() == 6
    print_and_board(page, "#sheet", "Менелая")
    for card, answers in enumerate(((1, 0, 2), (2, 0), (1, 2, 0), (1, 2), (0, 1), (2, 1))):
        page.locator("#bridges button").nth(card).click()
        no_scroll(page)
        if card == 4:
            assert page.locator("#drawing .found").count() == 0
        for step, correct in enumerate(answers):
            for wrong in set(range(3)) - {correct}:
                page.locator("#choices button").nth(wrong).click()
                reason = page.locator("#reason").inner_text()
                assert "?" in reason and not page.locator("#record").count()
                if (card, step, wrong) == (0, 0, 0):
                    assert "O лежит на AC" in reason
                if (card, step, wrong) == (0, 2, 0):
                    assert "DB" in reason
                if (card, step, wrong) == (5, 0, 0):
                    assert "направления" in reason.lower()
                no_scroll(page)
            page.locator("#choices button").nth(correct).click()
            if not step:
                page.reload()
                assert "Шаг 2" in page.locator("#step").inner_text().title()
                if card == 4:
                    assert page.locator("#drawing .found").count() == 1
        assert page.locator("#record li").count() == 3
        link = page.locator("#step a").get_attribute("href")
        assert "clean=1" in link and link.endswith("/14" if card < 3 else "/17")
        no_scroll(page)
    page.reload()
    assert "6 из 6" in page.locator("#progress").inner_text()
    page.locator("#again").click()
    assert page.locator("#choices button").count() == 3


def expert(page):
    page.goto(BASE + "expert-eye.html?task=13b&c=class")
    assert page.locator("#draft svg").is_visible()
    print_and_board(page, "#reminder", "423")
    for index, (line, score, check) in enumerate([
        (2, 0, "5π/2"), (4, 1, "−5π/4"), (1, 0, "(3, 5]"),
        (3, 0, "1296"), (4, 1, "1296")
    ]):
        if index < 4:
            page.locator("#cases button").nth(index).click()
        else:
            page.locator("#next").click()
            assert "task=16b" in page.url
        page.locator("#score button").nth(2).click()
        page.locator("#draft button").nth(line % 4).click()
        page.locator("#check").click()
        first = page.locator("#hint").inner_text()
        assert "?" in first and not page.locator("#outcome").is_visible()
        page.locator("#draft button").nth(line - 1).click()
        page.locator("#check").click()
        second = page.locator("#hint").inner_text()
        assert "?" in second and second != first
        page.locator("#score button").nth(score).click()
        page.locator("#check").click()
        assert f"оценка {score} из 2" in page.locator("#verdict").inner_text()
        assert check in page.locator("#repair").inner_text()
        link = page.locator("#full").get_attribute("href")
        assert "clean=1" in link and link.endswith(("/13", "/13", "/15", "/16", "/16")[index])
        no_scroll(page)
    page.reload()
    assert "5 из 5" in page.locator("#progress").inner_text()


def test_bridges():
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"))
        page = browser.new_page(viewport={"width": 390, "height": 700})
        errors = []
        page.on("pageerror", lambda err: errors.append(err))
        page.set_default_timeout(4000)
        bridges(page)
        expert(page)
        assert not errors, errors
        browser.close()
    print("Geometry and expert exercises passed on mobile, board and A4.")


if __name__ == "__main__":
    test_bridges()
