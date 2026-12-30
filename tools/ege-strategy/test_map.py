"""Run against a locally served checkout (BASE_URL) with Python Playwright."""
import os
import re
import subprocess
from urllib.parse import urlparse, parse_qs

from playwright.sync_api import sync_playwright

BASE = os.getenv("BASE_URL", "http://127.0.0.1:8765").rstrip("/")
PROFILE = BASE + "/ege-profil/"


def check_print(page, expected, excluded):
    pdf = page.pdf(prefer_css_page_size=True)
    assert len(re.findall(rb"/Type\s*/Page\b", pdf)) == 1
    text = subprocess.check_output(["pdftotext", "-", "-"], input=pdf).decode()
    assert all(fragment in text for fragment in expected), text
    assert not any(fragment in text for fragment in excluded), text


def test_map():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"))
        page = browser.new_page(viewport={"width": 390, "height": 700})
        page.set_default_timeout(7000)
        js_errors = []
        page.on("pageerror", lambda error: js_errors.append(str(error)))
        el = page.locator
        page.goto(PROFILE)
        assert el("[data-exam-number]:visible").count() == 19
        assert el(".study-stage").count() == 14
        assert el("[data-bridges] section").count() == 7
        assert el(".exam-copy .exam-actions").bounding_box()["y"] < 600
        assert page.evaluate("localStorage.getItem('ege_prof_map_v1')") is None
        for value, nums in enumerate([[1,2,3],[4,5],[6,7],[8,11,12],[9,10]]):
            el("#study-area").select_option(str(value))
            assert el("[data-area]:visible a[data-exam-number]").evaluate_all(
                "els => els.map(el=>Number(el.dataset.examNumber))") == nums
        el('[data-stage="17-2"]').check()
        check_print(page, ["1. Планиметрия", "19. Числа"], ["интенсивы", "4 400"])
        page.reload()
        assert el('[data-stage="17-2"]').is_checked()
        assert el("#stage-progress").inner_text().startswith("Мои отметки · 1 ")
        assert el('[data-area]:visible').count() == 12
        el("#study-teacher").click()
        assert el("#teacher-kit").is_visible() and not el("#jan-ege-2027").is_visible()
        assert "clean=1" in el(".exam-actions a").first.get_attribute("href")
        page.context.grant_permissions(["clipboard-read", "clipboard-write"])
        for kind, suffix in [("diary","part2-recon.html?clean=1"), ("link","/ege-profil/?clean=1")]:
            el(f'[data-copy="{kind}"]').click()
            page.wait_for_function("async suffix => (await navigator.clipboard.readText()).endsWith(suffix)", arg=suffix)
        el("#study-self").click()
        assert "clean=1" not in el(".exam-actions a").first.get_attribute("href")
        page.goto(PROFILE + "?c=section-11")
        assert not el("#jan-ege-2027").is_visible()
        assert el(".study-cell a").evaluate_all(
            "els=>els.every(a=>new URL(a.href).searchParams.get('clean')==='1' && !a.href.includes('section-11'))")
        el(".study-topics summary").click()
        el('.study-topics [aria-label="База №5"]').click()
        el(".study-link").click()
        assert "coffee-prob" in page.url and "track=baza" in page.url and "clean=1" in page.url
        page.goto(BASE + "/ege-baza/?clean=1")
        assert el("[data-exam-jump]").count() == 21
        el('[data-exam-jump="13"]').click()
        assert "cone-scale" in el(".study-link").get_attribute("href")
        el('a.back').first.click()
        el(".study-topics summary").click()
        assert el(".study-topics section:visible").count() == 7

        page.goto(PROFILE + "part-two/index.html#fipi/2027/14")
        el('#stereo-route-map a[href*="geometry-bridges"]').click()
        assert "task=14" in page.url and "clean=1" in page.url
        assert "С1" in el("#heading").inner_text()

        page.goto(PROFILE + "trainers/parameters-visual-start.html?c=section-11")
        el(".study-nav button").first.click()
        assert el(".study-qr svg").count() == 1
        for i, (samples, mistakes, key) in enumerate([
            ({"-1":0,"0":2,"0.9":4,"1":3,"1.1":2}, ["0","−1","3"],"1"),
            ({"3.9":0,"4":1,"4.1":2}, ["16","5"],"4"),
            ({"0.4":0,"0.5":1,"2":1,"2.1":0}, ["6","0,5"],"2")
        ]):
            el("#choices button").nth(i).click()
            url = el(".study-qr a").get_attribute("href")
            assert parse_qs(urlparse(url).query) == {"clean":["1"], "scene":[str(i+1)]}, url
            assert "section-11" not in el(".study-nav a").last.get_attribute("href")
            for a, count in samples.items():
                el("#slider").fill(a)
                assert el("#plot circle[cy]").count() == count
                assert el("#count").inner_text().endswith(str(count))
            for mistake in mistakes:
                el("#answer").fill(mistake)
                el("form button.primary").click()
                assert el("#result.error").is_visible() and not el("#proof").is_visible()
            el("#answer").fill("")
            el(".study-keys").get_by_text(key, exact=True).click()
            el("form button.primary").click()
            assert el("#proof li:visible").count() == 3
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        check_print(page, ["Параметры", "единственное", "наибольшее"], ["Верно", "В чистовик"])
        for width in [320, 1280]:
            page.set_viewport_size({"width": width, "height": 740})
            for path in ["ege-profil/", "ege-baza/"] + [
                "ege-profil/trainers/" + slug + ".html" for slug in
                ["parameters-visual-start", "geometry-bridges", "part2-recon", "expert-eye", "contrast-pairs"]
            ]:
                page.goto(BASE + "/" + path + "?clean=1")
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), (path, width)
        assert not js_errors, js_errors
        browser.close()


if __name__ == "__main__":
    test_map()
    print("Course links, print, filters, teacher mode, progress and parameters OK")
