"""Regression checks for the MathExam first-move workshop. Requires Python Playwright."""
import argparse
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


DEFAULT_PAGE = Path(__file__).resolve().parents[1] / "pedagogam/materialy/pervyi-hod-i-dokazatelstvo/index.html"


def page_url(value):
    if urlsplit(value).scheme in {"http", "https", "file"}:
        return value
    return Path(value).resolve(strict=True).as_uri()


def check_print(page, task_titles):
    page.evaluate("window.print = () => window.dispatchEvent(new Event('beforeprint'))")
    for button, expected_titles in [("#print", task_titles[:-1]), ("#printLater", task_titles[-1:])]:
        page.locator(button).click()
        page.emulate_media(media="print")
        area = page.locator("#printArea")
        expect(area).to_be_visible()
        expect(page.locator("#teacherContent")).to_be_hidden()
        actual_titles = [s.split(". ", 1)[-1] for s in area.locator("h2").all_text_contents()]
        assert actual_titles == expected_titles, (actual_titles, expected_titles)
        assert not area.locator("textarea, .hintlist, .saved, #teacherContent").count()
        assert "На что обратить внимание" not in area.inner_text()
        page.evaluate("window.dispatchEvent(new Event('afterprint'))")
        page.emulate_media(media="screen")


def check_layout(page):
    for lane, count in [("diagnosis", 3), ("proof", 4)]:
        page.locator("#link-" + lane).click()
        options = page.locator("#picker option")
        expect(options).to_have_count(count)
        titles = [s.split(". ", 1)[-1] for s in options.all_text_contents()]
        for width in (320, 390, 1280):
            page.set_viewport_size({"width": width, "height": 800})
            home = page.locator("[data-mathexam-home-link]")
            home.scroll_into_view_if_needed()
            box = home.bounding_box()
            assert box and box["height"] >= 44 and box["x"] >= 0 and box["x"] + box["width"] <= width + 1
            expect(home).to_have_attribute("target", "_self")

            for index in range(count):
                page.locator("#picker").select_option(str(index))
                expect(page.locator("#taskTitle")).to_have_text(titles[index])
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (lane, index, width)
                if lane == "proof":
                    svg = page.locator("#task svg[role=img]")
                    expect(svg).to_be_visible()
                    assert svg.get_attribute("aria-label")
                    assert not svg.locator("text").evaluate_all("""labels => labels.some(label => {
                        const b = label.getBBox(), v = label.ownerSVGElement.viewBox.baseVal;
                        return b.x < v.x || b.y < v.y || b.x + b.width > v.x + v.width
                            || b.y + b.height > v.y + v.height;
                    })"""), ("cropped diagram label", index)
        page.locator("#keys summary").click()
        expect(page.locator("#teacherContent")).to_be_visible()
        check_print(page, titles)


def check_first_move(page):
    first = "Вероятность первого красного равна половине."
    solution = "После красного остался один красный среди трёх."
    page.locator("#firstNote").fill(first)
    page.locator("#hint").click()
    expect(page.locator("#task .saved")).to_contain_text(first)
    page.locator("#note").fill(solution)
    page.locator("#choices").click()
    page.locator("[data-choice]").first.click()
    page.locator("#repairNote").fill("Осталось три шара.")
    page.locator("#showRepair").click()
    page.locator("#backTask").click()
    page.reload()
    expect(page.locator("#task .saved")).to_contain_text(first)
    expect(page.locator(".hintlist li")).to_have_count(1)
    expect(page.locator("#note")).to_have_value(solution)
    expect(page.locator("#firstNote")).to_have_count(0)


def check_key_and_tabs(page, context):
    page.locator("#link-proof").click()
    page.locator("#picker").select_option("0")
    page.locator("#keys summary").click()
    expect(page.locator("#task .saved")).to_contain_text("до первой записи")
    expect(page.locator("#firstNote")).to_have_count(0)
    page.reload()
    expect(page.locator("#task .saved")).to_contain_text("до первой записи")
    page.locator("#picker").select_option("1")
    other = context.new_page()
    # Model a background tab that has not received cross-tab storage events yet.
    other.add_init_script("window.addEventListener('storage', e => e.stopImmediatePropagation(), true)")
    other.goto(page.url)
    expect(other.locator("#firstNote")).to_be_visible()
    first = "Сначала проверю определение медианы."
    page.locator("#firstNote").fill(first)
    page.locator("#fix").click()
    other.locator("#firstNote").fill("Более поздняя запись из второй вкладки.")
    other.locator("#fix").click()
    for tab in (other, page):
        tab.reload()
        expect(tab.locator("#task .saved")).to_contain_text(first)
        expect(tab.locator("#firstNote")).to_have_count(0)
    other.close()


def run(args):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium or None)
        with browser.new_context() as context:
            errors = []
            context.on("page", lambda tab: tab.on("pageerror", lambda error: errors.append(str(error))))
            page = context.new_page()
            page.goto(page_url(args.page))
            page.locator("#link-diagnosis").click()
            check_first_move(page)
            check_key_and_tabs(page, context)
            check_layout(page)
            assert not errors, errors
        browser.close()
    print("PASS: 7 tasks, 3 widths, diagrams, first move, hints, keys, two tabs and student print.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--page", default=str(DEFAULT_PAGE), help="Path or URL of the workshop")
    parser.add_argument("--chromium", default=os.environ.get("CHROMIUM_BIN"), help="Optional Chromium executable")
    run(parser.parse_args())
