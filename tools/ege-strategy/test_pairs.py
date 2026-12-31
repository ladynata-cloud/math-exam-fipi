"""Serve the checkout at BASE_URL, then run python tools/ege-strategy/test_pairs.py."""
import os
import re
import subprocess

from playwright.sync_api import sync_playwright


URL = os.getenv("BASE_URL", "http://127.0.0.1:8765").rstrip("/") + "/ege-profil/trainers/contrast-pairs.html"
PAIRS = [
    ("cone-scale", "21", "30", "210"),
    ("coffee-prob", "0.49", "0,49", "0,52"),
    ("func-vs-deriv", "7", "4", "2"),
    ("extremum-x-vs-y", "3", "3", "7"),
    ("temp-axes-baza", "6", "6", " −8 "),
    ("rounding-and-threshold", "8", "8", "7"),
]
SINGLES = {"pyramid": ("42", "126"), "pies": ("0.36", "0,35"), "slope": ("1", "2"), "quadratic": ("3", "5")}


def test_pairs():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"))
        page = browser.new_page(viewport={"width": 390, "height": 700})
        page.set_default_timeout(3500)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        find = page.locator

        def mobile():
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

        def answer(value, message="Верно!", stop=False):
            before = find("#count").inner_text()
            field = find("#answer")
            field.fill(value)
            find("#check button.primary").click()
            feedback = find("#prompt").inner_text()
            assert message in feedback, (value, feedback)
            if stop:
                assert "Стоп-прикидка" in feedback and before == find("#count").inner_text()
            if message != "Верно!":
                assert feedback
                assert field.is_visible() and not find("#explanation").is_visible()
            mobile()

        def check_sheet():
            page.emulate_media(media="print")
            assert not find("main").is_visible()
            pdf = page.pdf(prefer_css_page_size=True)
            assert len(re.findall(rb"/Type\s*/Page\b", pdf)) == 1
            text = subprocess.check_output(["pdftotext", "-", "-"], input=pdf).decode()
            assert "MathExam" in text
            for leak in ("Верно!", "Автопилот", "0,52", "Паспорт попытки", "0,35"):
                assert leak not in text
            page.emulate_media(media="screen")

        for track, count in [("baza", 4), ("profil", 5), ("mixed", 6)]:
            page.goto(URL + "?track=" + track + "&clean=1")
            assert find("html.clean-course").count() == 1
            assert find("#dots button").count() == count
            assert find("#dots [data-id=temp-axes-baza]").count() == int(track != "profil")
            assert find("#dots [data-id=func-vs-deriv]").count() == int(track != "baza")
            assert find("#dots [data-id=extremum-x-vs-y]").count() == int(track != "baza")
            assert find("[data-promo]:visible").count() == 0
            mobile()

        page.get_by_role("button", name="На доску", exact=True).click()
        assert find(".study-qr a svg").count() == 2
        page.get_by_role("button", name="Закрыть доску").click()
        find("#answer").click()
        field = find("#answer").bounding_box()
        keyboard = find(".study-keys").bounding_box()
        assert keyboard["y"] >= field["y"] + field["height"]
        find(".study-keys").get_by_role("button", name="4", exact=True).click()
        assert find("#answer").input_value() == "4"
        answer("84", "полосы", stop=True)
        answer("42", "высота")
        assert find("#aim[data-review]").count() == 1
        find("#hint").click()
        find("#hint").click()
        page.reload()
        assert find("#answer").input_value() == "42"
        assert "квадрат" in find("#help").inner_text()

        for slug, first, auto, second in PAIRS:
            assert find("#dots [aria-current]").get_attribute("data-id") == slug
            if slug == "coffee-prob":
                assert "независимы" in find("#question").inner_text()
                find("#chips button").first.click()
                assert "ни в одном" in find("#aimFeedback").inner_text()
                answer("0,09", "оба пусты")
                find("#chips button").last.click()
                assert "в одном автомате" in find("#aimFeedback").inner_text()
            if slug == "extremum-x-vs-y":
                for name, value in [("a", "3"), ("b", "−6"), ("c", "9")]:
                    find(f"#derive [name={name}]").fill(value)
                find("#deriveButton").click()
                assert "−6x²" in find("#deriveNote").inner_text()
                assert not find("#roots").is_visible()
                find("#derive [name=b]").fill("−12")
                find("#deriveButton").click()
                assert "3x² − 12x + 9 = 0" in find("#roots").inner_text()
                find("[name=root1]").fill("3")
                find("[name=root2]").fill("3")
                find("#rootsButton").click()
                assert "сумме 4" in find("#rootsNote").inner_text()
                page.reload()
                assert find("[name=root1]").input_value() == "3"
                find("[name=root2]").fill("1")
                find("#rootsButton").click()
                assert "минус сменяется плюсом" in find("#rootsNote").inner_text()
                answer("1", "производная меняет плюс на минус")
            if slug == "temp-axes-baza":
                answer("−8", "день", stop=True)
            if slug == "rounding-and-threshold":
                answer("7", "168", stop=True)
            answer(first)
            figure = find("#drawing").inner_html()
            find("#next").click()
            assert find("#question .flip-word").count()
            assert find("#drawing").inner_html() == figure
            if slug == "coffee-prob":
                find("#chips button").first.click()
                assert "0,12" in find("#aimFeedback").inner_text()
                answer("52", "дробь", stop=True)
            if slug == "extremum-x-vs-y":
                answer("11", "y(2)", stop=True)
            answer(auto, "Пойман автопилот", stop=(slug == "cone-scale"))
            answer(second)
            assert find("#explanation p").count() == 2
            if slug == "rounding-and-threshold":
                find("#bonus").click()
                answer("10", "корень", stop=True)
                answer("4")
            find("#next").click()

        assert "Исправлено 6" in find("#summary").inner_text()
        assert page.evaluate("Math.abs(JSON.parse(localStorage.ege_contrast_pairs_v1).nextCheckDueAt-Date.now()-5*86400000)<60000")
        check_sheet()
        find("#switchMode").click()
        assert "week-check" in page.url
        order = find("#dots button").all_text_contents()
        assert len(order) == 4
        seen = set()
        for _ in order:
            slug = find("#dots [aria-current]").get_attribute("data-id")
            seen.add(slug)
            assert not find("#aim").is_visible()
            wrong, right = SINGLES[slug]
            answer(wrong, "")
            page.reload()
            assert find("#dots [aria-current]").get_attribute("data-id") == slug
            assert find("#answer").input_value() == wrong
            answer(right)
            find("#next").click()
        assert seen == set(SINGLES)
        assert "4 из 4" in find("#summary").inner_text()
        check_sheet()
        page.goto(URL + "?track=baza&pair=temp-axes-baza&c=class")
        assert find("#dots [aria-current]").get_attribute("data-id") == "temp-axes-baza"
        assert "clean=1" in find("#switchMode").get_attribute("href")
        find("#switchMode").click()
        find("#dots [data-id=slope]").click()
        assert "температуры" in find("#question").inner_text()
        answer("1", "ниже оси")
        answer("2")
        check_sheet()
        assert not errors, errors
        browser.close()


if __name__ == "__main__":
    test_pairs()
    print("Contrast pairs and weekly check passed.")
