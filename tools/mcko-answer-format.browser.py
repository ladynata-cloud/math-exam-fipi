"""Check actual pupil controls in both published and downloadable trainers."""
import os
from pathlib import Path
from zipfile import ZipFile

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "trainers/trenazher-mcko-linejka-progress.html"
DOWNLOAD = ROOT / "downloads/trainers/mcko-linejka"
OFFLINE = DOWNLOAD / "mcko-linejka.html"


def pupil_journey(page):
    page.locator("button.card").filter(has=page.get_by_role("heading", name="Дроби", exact=True)).click()
    page.get_by_role("button", name="Сразу", exact=True).click()
    check = page.get_by_role("button", name="Проверить", exact=True)
    numerator = page.locator("#pinpN")
    denominator = page.locator("#pinpD")
    n, d = page.evaluate("[S.cur.answer.n, S.cur.answer.d]")
    numerator.fill(str(n))
    denominator.fill("0")
    check.click()
    assert "нуля" in page.locator("#pfb").inner_text()
    assert numerator.input_value() == str(n) and denominator.input_value() == "0"
    numerator.fill(str(2*n))
    denominator.fill(str(2*d))
    check.click()
    assert page.locator("#pfb.ok").count() == 1

    page.get_by_role("button", name="Десятичные", exact=True).click()
    value = page.evaluate("S.cur.answer.v")
    answer = page.locator("#pinp")
    decimal = str(value).replace(".", ",")
    for invalid in [decimal+"abc", decimal+" 0", decimal+"e0", "1..5", "Infinity"]:
        answer.fill(invalid)
        check.click()
        assert "без пояснений" in page.locator("#pfb").inner_text()
        assert answer.input_value() == invalid and page.evaluate("S.done") is False
    answer.fill(str(value + 0.002))
    check.click()
    assert page.evaluate("S.attempts") == 1 and page.evaluate("S.done") is False
    answer.fill(str(value + 0.001).replace(".", ","))
    check.click()
    assert page.evaluate("S.done") is True

    checks = page.evaluate("""() => {
      const box = document.createElement('div');
      box.innerHTML = '<input id="sample"><input id="sampleN"><input id="sampleD">';
      document.body.append(box);
      const int = {t:'int',v:-12}, num = {t:'num',v:-2.5}, f = {t:'frac',n:-1,d:2};
      const cases = [
        [int,'−12', '',true], [int,' -12 ', '',true], [int,'−1 2','',false],
        [num,' −2,50 ', '',true], [num,'-2.5','',true], [num,'-2.5%','',false],
        [num,'-2.499','',true], [num,'-2.498','',false], [num,'-2.5.0','',false],
        [f,'2','−4',true], [f,'−2','4',true], [f,'-1','2x',false],
        [f,'−1','2 0',false], [f,'−1','0',false],
        [{...f,strict:true},'-2','4',false], [{...f,strict:true},'1','-2',true],
        [{t:'frac',n:2,d:1},'2','',true],
        [{t:'frac',n:1,d:1},'9007199254740993','9007199254740992',false]
      ];
      return cases.map(([spec,a,b,expect]) => {
        el('sample').value=a; el('sampleN').value=a; el('sampleD').value=b;
        return (readAns(spec,'sample').ok === true) === expect;
      });
    }""")
    assert all(checks), checks


with ZipFile(DOWNLOAD / "mcko-linejka-package.zip") as package:
    assert package.testzip() is None
    for member in package.namelist():
        assert package.read(member) == (DOWNLOAD / member).read_bytes()

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE_PATH"))
    for source, width in ((WEB, 360), (OFFLINE, 1280)):
        page = browser.new_page(viewport={"width": width, "height": 850})
        page.route("https://test.invalid/**", lambda route: route.fulfill(
            status=200 if route.request.resource_type == "document" else 204,
            content_type="text/html", body=source.read_bytes() if route.request.resource_type == "document" else b""))
        page.goto("https://test.invalid/trainer")
        pupil_journey(page)
        page.close()
    browser.close()
print("MCKO pupil journeys, numeric formats, tolerances and offline ZIP passed")
