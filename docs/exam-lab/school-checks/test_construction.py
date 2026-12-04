"""Offline flow and independent synthetic geometry checks for the construction course."""
import math
import os
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright, expect

default_path = Path(__file__).resolve().parents[3] / "exam-lab/methods/construction.html"
html = Path(sys.argv[1] if len(sys.argv) > 1 else default_path).resolve()

# The two triangles in the area problem share base/doubled-altitude relations.
a, b, m = 13, 15, 7
semi = (a + b + 2 * m) / 2
area = math.sqrt(semi * (semi - a) * (semi - b) * (semi - 2 * m))
assert area == 84
# For independently chosen positions of the perpendicular diagonal intersection,
# check both permissible auxiliary midpoints. Arithmetic uses exact doubled vectors.
for ac_cut in range(1, 18):
    for bd_cut in range(1, 24):
        A, B, C, D = complex(-ac_cut, 0), complex(0, bd_cut), complex(18-ac_cut, 0), complex(0, bd_cut-24)
        E, F = (A+B)/2, (C+D)/2
        for G in ((A+D)/2, (B+C)/2):
            assert {(abs(E-G)), abs(F-G)} == {9, 12}
            assert ((E-G) * (F-G).conjugate()).real == 0
            assert abs(E-F) == 15
assert math.sqrt(13**2-5**2) == 12
assert math.hypot(2*4,6) == 10
for angle in (1, 10, 35, 75, 120, 160, 179):
    median = math.sqrt(9**2 + 5**2 + 2*9*5*math.cos(math.radians(angle)))/2
    assert 2 < median < 7

course = [
    ("point", "place",6), ("turn","double",7), ("bound","double",7),
    ("rectangle","double",10), ("height","alt",12), ("perpendicular","double",10),
    ("midpoints","middle",7), ("bisector","feet",4), ("exam","double",84),
    ("transfer","middle",15)
]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or shutil.which("chromium"), args=["--no-sandbox"])
    for width in (320,390,1280):
        ctx = browser.new_context(viewport={"width":width,"height":820}, offline=True)
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(html.as_uri())
        for i,(ident,move,value) in enumerate(course):
            page.wait_for_function("document.querySelector('#stage').value === "+repr(ident))
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if i==0:
                page.locator("#slider").focus()
                for _ in range(4):
                    page.keyboard.press("ArrowRight")
                expect(page.locator("#measure")).to_contain_text("MP = 3")
            if i==1:
                page.locator("#hint").click()
            page.locator("#tool").select_option(move)
            if move=="middle":
                page.locator("#side").select_option("AD" if ident=="transfer" else "BC")
            page.locator("#draw").click()
            if i==1:
                expect(page.locator("#record")).to_contain_text("после помощи")
            if ident=="exam":
                page.locator("#second").click()
                expect(page.locator("#figure text").filter(has_text="H")).to_have_count(1)
            if ident=="transfer":
                assert page.locator("#figure polyline").count()==2
            page.locator("#reason").fill("Проверю равенства, следующие из построения.")
            page.locator("#answer").fill("84oops")
            page.locator("#answer").press("Enter")
            expect(page.locator("#feedback")).to_contain_text("Введите одно число")
            if ident=="exam":
                page.locator("#answer").fill("42")
                page.locator("#answer").press("Enter")
                expect(page.locator("#feedback")).to_contain_text("половины")
                page.locator("#repairBtn").click()
                page.locator("#mini").fill("3")
                page.locator("#miniCheck").click()
                expect(page.locator("#miniReply")).to_contain_text("основания")
                page.locator("#mini").fill("2")
                page.locator("#miniCheck").click()
                expect(page.locator("#repair")).to_be_hidden()
            page.locator("#answer").fill(f"{value * 2}/2")
            page.locator("#answer").press("Enter")
            expect(page.locator("#feedback")).to_contain_text("Число верно")
            page.locator("#teacher > summary").click()
            page.locator("#key").click()
            expect(page.locator("#solution")).not_to_be_empty()
            page.locator("#rating").select_option(label="Остался пробел")
            if i < len(course)-1:
                page.locator("#next").click()
        expect(page.locator("#record")).to_contain_text("10 из 10")
        page.reload()
        expect(page.locator("#record")).to_contain_text("Остался пробел")
        page.goto(html.as_uri()+"#exam")
        expect(page.locator("#reason")).to_have_value("Проверю равенства, следующие из построения.")
        page.goto(html.as_uri()+"#transfer")
        page.locator("#side").select_option("BC")
        page.locator("#draw").click()
        assert page.locator("#figure polyline").count()==2
        assert not errors, errors
        ctx.close()
    # Other valid independent methods are never auto-graded as written proofs.
    page=browser.new_page()
    page.goto(html.as_uri()+"#exam")
    page.locator("#tool").select_option("own")
    page.locator("#draw").click()
    expect(page.locator("#reason")).to_be_focused()
    page.locator("#reason").fill("Применю теорему Аполлония и формулу Герона.")
    page.locator("#draw").click()
    expect(page.locator("#record")).to_contain_text("оценивает преподаватель")
    page.locator("#answer").fill("84")
    page.locator("#answer").press("Enter")
    expect(page.locator("#record")).to_contain_text("Обоснование: ожидает проверки")
    browser.close()
print("10 complete tasks with remediation, two valid transfer constructions, state recovery and narrow-screen layout passed at 320, 390 and 1280 px.")
