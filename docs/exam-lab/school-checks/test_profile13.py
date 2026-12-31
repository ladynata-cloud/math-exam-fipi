"""Independent trigonometric and offline UI checks. Run next to profile13.html."""
import itertools
import math
import os
import sys
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright

html = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().with_name("profile13.html")
# m,n, subdivisions per pi, endpoints, exact families extracted by the reviewer.
cases = {
    "lesson": (3, 1, 8, 0, 10, [(1, 4), (2, 8)], [1, 2, 5, 9, 10]),
    "transfer": (2, 4, 12, -6, 6, [(1, 4), (-3, 12)], [-3, 1, 5]),
    "later": (5, 3, 16, -4, 4, [(1, 4), (4, 16)], [-3, 1, 4]),
    "week": (4, 2, 12, 6, 18, [(1, 4), (3, 12)], [9, 13, 15, 17]),
}
math_count = browser_count = 0
for a, b, d, lo, hi, families, expected in cases.values():
    results = []
    for k in range(-12 * d, 12 * d + 1):
        x = math.pi * k / (3 * d)
        by_eval = math.isclose(math.sin(a*x), math.cos(b*x), abs_tol=1e-10)
        by_families = any((k - 3*shift) % (3*period) == 0 for shift,period in families)
        assert by_eval == by_families, (a,b,k)
        if by_eval and 3*lo <= k <= 3*hi:
            results.append(k//3)
        math_count += 1
    assert results == expected
    math_count += 1

def check(b):
    global browser_count
    assert b
    browser_count += 1

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN") or which("chromium") or which("google-chrome"), args=["--no-sandbox"])
    for width, (key, case) in itertools.product((320, 390, 1280), cases.items()):
        a,b,d,lo,hi,families,expected = case
        page = browser.new_page(viewport={"width":width,"height":880})
        errors = []
        requests = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: requests.append(r.url))
        page.goto(html.as_uri()+"#"+key)
        check(page.locator("#mode").input_value()==key)
        check(not page.locator("#work").is_visible())
        if width == 390:
            page.locator("#idea").fill("Использую симметрию окружности")
        page.locator("#start").click()
        check(page.locator("#work").is_visible())
        if width == 390:
            check(page.locator("#idea").evaluate("el => el.readOnly"))
        else:
            check(page.locator("#idea").input_value() == "")
        check(page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        check(page.evaluate("all(t)") == expected)
        check(page.evaluate("Number.isNaN(readAngle('1*0pi/8', 8)) && Number.isNaN(readAngle('1 0pi/8',8)) && readAngle(' 2 * pi / 8 ',8)===2"))
        page.locator("#proof").fill("Запишу совпадение и отражение углов с точностью до полного оборота.")
        # Equivalent unsimplified pi fractions and arbitrary order.
        roots = "; ".join(f"{k}pi/{d}" for k in reversed(expected))
        if width == 390:
            for raw, msg in ((f"π/{0}", "точные"), (f"{hi+1}π/{d}", "пределами"),
                             (f"{expected[0]}π/{d}", "неполон"), (roots+"; "+roots.split(";")[0],"несколько раз")):
                page.locator("#angles").fill(raw)
                page.locator("#check").click()
                check(msg in page.locator("#feedback").inner_text())
            for i in range(3):
                page.locator("#hint").click()
                check(page.locator("#clues").is_visible())
            check(page.locator("#hint").is_disabled())
            page.locator("#model summary").click()
            page.locator("#probe").fill(str(expected[0]))
            check("Совпали" in page.locator("#heights").inner_text())
            check(page.locator("#circle").is_visible())
            page.locator("#add").click()
            check(page.locator("#angles").input_value()!=roots)
        page.locator("#angles").fill(roots)
        page.locator("#angles").press("Enter")
        check("Все корни" in page.locator("#feedback").inner_text())
        check(("с первой попытки" in page.locator("#record").inner_text()) == (width!=390))
        page.reload()
        expect(page.locator("#angles")).to_have_value(roots)
        check(page.locator("#angles").input_value()==roots)
        check("Все корни" in page.locator("#feedback").inner_text())
        page.locator("summary").filter(has_text="Репетитору").click()
        page.locator("#showKey").click()
        check(page.locator("#key").is_visible())
        check("ключ открыт" in page.locator("#record").inner_text())
        page.emulate_media(media="print")
        check(page.locator("#paperTask").is_visible())
        check(not page.locator("#key").is_visible())
        check(not errors)
        check(all(x.startswith("file:") for x in requests))
        page.close()
    browser.close()
print(f"Profile 13: {math_count} independent mathematical and {browser_count} Chromium checks passed.")
