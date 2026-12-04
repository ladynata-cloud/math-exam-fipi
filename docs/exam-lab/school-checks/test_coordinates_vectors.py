"""Independent geometry and offline browser checks for the coordinate methods course."""
import math
from fractions import Fraction
import os
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright, expect

default_path=Path(__file__).resolve().parents[3] / "exam-lab/methods/coordinates-vectors.html"
html=Path(sys.argv[1] if len(sys.argv)>1 else default_path).resolve()
def dot(a,b):
    return sum(x*y for x,y in zip(a,b))
a,b=(4,3,0),(-4,3,12)
assert Fraction(abs(dot(a,b)),math.isqrt(dot(a,a)*dot(b,b))) == Fraction(7,65)
assert [h for h in range(13) if dot((5,7,h),(-5,7,-12))==0]==[2]
assert dot((3,4),(-4,3))==0
for n in range(-10,26):
    t=Fraction(n,10)
    assert (3*t-7)**2+(4*t-1)**2==25+25*(t-1)**2
assert [x for x in range(-20,21) if dot((2,3),(x,-4))==0]==[6]
assert [x for x in range(-10,11) if (x+2)**2+25==(x-4)**2+25]==[1]
assert math.isclose(14*10*math.sin(math.pi/6)/2,35)
steps=[("arrow","5;3"),("origin","5"),("axes","−4;4"),("dot","0"),("perpendicular","6"),
       ("equal","1"),("projection","3;4"),("choice","35"),("space","7/65"),("transfer","2")]

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or shutil.which("chromium"),args=["--no-sandbox"])
    for width in (320,390,1280):
        ctx=browser.new_context(viewport={"width":width,"height":830},offline=True)
        page=ctx.new_page()
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto(html.as_uri())
        for i,(ident,ans) in enumerate(steps):
            page.wait_for_function("document.querySelector('#stage').value === "+repr(ident))
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if ident=="origin":
                page.locator("#hint").click()
                for s in ("A","B"):
                    page.locator("#model").select_option(s)
                expect(page.locator("#figStatus")).to_contain_text("B(0; 0)")
            if ident=="dot":page.locator("#model").select_option("tip")
            if ident=="choice":page.locator("#model").select_option("four")
            if ident=="space":page.locator("#model").select_option("side")
            page.locator("#plan").fill("Выберу систему и проверю координаты точек.")
            page.locator("#save").click()
            if ident=="origin":expect(page.locator("#firstStatus")).to_contain_text("после помощи")
            page.locator("#answer").fill("9wrong")
            page.locator("#answer").press("Enter")
            expect(page.locator("#feedback")).to_contain_text("Введите число")
            if ident in ("arrow","axes"):
                page.locator("#answer").fill(ans)
                page.locator("#answer").press("Enter")
                expect(page.locator("#feedback")).to_contain_text("чертеже" if ident=="axes" else "сетке")
                if ident=="axes":
                    page.locator("#model").select_option("M")
                else:
                    for selector,count in (("#v",4),("#w",2)):
                        page.locator(selector).focus()
                        for _ in range(count):page.keyboard.press("ArrowRight")
            if ident=="space":
                page.locator("#answer").fill("-7/65");page.locator("#answer").press("Enter")
                expect(page.locator("#feedback")).to_contain_text("смежных углов")
                page.locator("#repairBtn").click();page.locator("#mini").fill("-0,6");page.locator("#miniCheck").click()
                expect(page.locator("#miniStatus")).to_contain_text("Меньший угол")
                page.locator("#mini").fill("0,6");page.locator("#miniCheck").click();expect(page.locator("#repair")).to_be_hidden()
            page.locator("#answer").fill(ans)
            page.locator("#answer").press("Enter")
            expect(page.locator("#feedback")).to_contain_text("Ответ проверен")
            expect(page.locator("#record")).to_contain_text("Ещё не проверено")
            page.locator("#proof").fill("Запишу уравнение и геометрическое обоснование.")
            page.locator("#teacher > summary").click();page.locator("#key").click()
            expect(page.locator("#solution")).not_to_be_empty()
            if ident=="space":expect(page.locator("#solution .frac")).to_be_visible()
            page.locator("#grade").select_option(label="Остался пробел")
            if i+1<len(steps):page.locator("#next").click()
        expect(page.locator("#record")).to_contain_text("10 из 10")
        page.reload();expect(page.locator("#record")).to_contain_text("Остался пробел")
        page.goto(html.as_uri()+"#axes");page.locator("#model").select_option("P")
        expect(page.locator("#record")).to_contain_text("9 из 10")
        assert not errors,errors
        ctx.close()
    browser.close()
print("Coordinates and vectors: 10 tasks at 320, 390 and 1280 px offline; wrong inputs, construction gates, sign correction, hints, manual proof rating, recovery and numeric oracles passed.")
