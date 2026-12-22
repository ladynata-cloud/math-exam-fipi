"""Check six assignments and two anonymous teacher observations via the published entry points."""
import os
import shutil
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
STAGES = ("lesson", "later", "week")
ANGULAR_ROOTS = (
    "pi/8;pi/4;5pi/8;9pi/8;5pi/4",
    "-3pi/16;pi/16;pi/4",
    "3pi/4;13pi/12;5pi/4;17pi/12",
)


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def exercise(browser, site, topic, number, voice):
    # Independent pupil and teacher browser storage, with no imported progress code.
    pupil = browser.new_context(viewport={"width": 390, "height": 844})
    teacher = browser.new_context(viewport={"width": 320, "height": 800})
    source = teacher.new_page()
    task = pupil.new_page()
    teacher_url = site + "/ege-profil/teacher.html"
    source.goto(teacher_url)
    source.get_by_role("link", name="Повторные пробы №2 и №13").click()
    links = source.get_by_role("list", name="Задания №" + number).get_by_role("link")
    assert links.count() == 3
    addresses = links.evaluate_all("(items) => items.map(a => a.href)")
    assert all(url.endswith("#" + stage) for stage, url in zip(STAGES, addresses))
    assert source.evaluate("document.documentElement.scrollWidth <= innerWidth")
    source.get_by_role("link", name="Открыть журнал наблюдений").click()
    expect(source.locator("#journal")).to_be_visible()
    source.locator("#observed").select_option(topic)
    source.locator("#new-log").click()
    source.locator("#lesson-date").fill("2026-12-04")
    source.locator("#value-method").select_option("lab")
    source.locator("#value-baseline").select_option("hint")
    conditions = set()
    for i, url in enumerate(addresses):
        task.goto(url)
        conditions.add(task.locator("#condition").inner_text())
        assert task.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert task.locator("#key").is_hidden()
        task.locator("#idea").fill(voice)
        if topic == "vector":
            if i == 0:
                task.locator("#answer").fill("0")
                task.locator("#check").click()
                expect(task.locator("#answer")).to_be_disabled()
            else:
                task.locator("#answer").fill(("7", "10")[i - 1])
                task.locator("#check").click()
                expect(task.locator("#result")).to_contain_text("Верно")
        else:
            task.locator("#start").click()
            assert task.locator("#idea").input_value() == voice
            if i == 0:
                task.locator("#hint").click()
            task.locator("#proof").fill("Сравниваю обе серии и проверяю границы отрезка.")
            task.locator("#angles").fill(ANGULAR_ROOTS[i])
            task.locator("#check").click()
            expect(task.locator("#feedback")).to_contain_text("Все корни на отрезке найдены")
        if i == 0:
            source.locator("#value-first").select_option("solo")
            source.locator("#value-solution").select_option("hint" if topic == "trig" else "no")
        else:
            source.reload()
            expect(source.locator("#entry")).to_have_value("0")
            source.locator("#value-" + STAGES[i]).select_option("solo")
    assert len(conditions) == len(STAGES)
    source.reload()
    assert source.locator("#entry option").count() == 1
    for field, value in {"first": "solo", "solution": "hint" if topic == "trig" else "no",
                         "later": "solo", "week": "solo"}.items():
        expect(source.locator("#value-" + field)).to_have_value(value)
    assert task.evaluate("localStorage.getItem('mathexam.exam-lab.tutor.v1')") is None
    teacher.close()
    pupil.close()


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=ROOT)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN") or shutil.which("chromium"))
            site = f"http://127.0.0.1:{server.server_port}"
            exercise(browser, site, "vector", "2", "Составлю скалярное произведение двух направлений.")
            exercise(browser, site, "trig", "13", "Запишу косинус через синус и рассмотрю оба случая.")
            browser.close()
        server.shutdown()
    print("Six distinct tasks, separate teacher/pupil browsers and anonymous baseline, 48-hour and weekly records passed.")
