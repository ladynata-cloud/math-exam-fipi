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


def diagnostic_to_practice(page):
    page.reload()
    start = page.get_by_role('button', name='Решить вариант', exact=False)
    start.click()
    for index in range(10):
        assert page.locator('.var-pnum').inner_text() == f'{index+1} / 10'
        if index == 2:
            assert '2.2' in page.locator('.var-tag').inner_text()
            page.locator('#vinp').fill('99999999')
            page.get_by_role('button', name='Ответить и далее').click()
        else:
            page.get_by_role('button', name='Пропустить').click()
    row = page.locator('.vr-row').filter(has_text='Задание 2.2')
    row.get_by_role('button', name='Разбор').click()
    assert row.locator('.vr-sol').is_visible()
    practice = row.get_by_role('button', name='Потренироваться')
    assert practice.count() == 1, 'Из ошибки №2.2 нужен вход в упражнения на десятичные дроби'
    practice.click()
    assert page.evaluate('S.taskId === 2 && S.sub === "dec"')
    page.get_by_role('button', name='Сразу', exact=True).click()
    send = page.get_by_role('button', name='Проверить', exact=True)
    def submit(text):
        page.locator('#pinp').fill(text)
        send.click()
    submit('99999999')
    assert 'Подсказка:' in page.locator('#pfb').inner_text()
    submit(str(page.evaluate('S.cur.answer.v')))
    page.get_by_role('button', name='Следующая задача').click()
    submit(str(page.evaluate('S.cur.answer.v')))
    stats = page.locator('#daily-panel .teacher-stat .v').all_inner_texts()
    history = page.evaluate('Daily.history.slice(0,2).map(x=>x.note)')
    assert history == ['с первого раза', 'после попыток']
    page.reload()
    assert page.locator('#daily-panel .teacher-stat .v').all_inner_texts() == stats
    assert page.evaluate('Daily.variants') == 1
    assert '10 ответов' in start.inner_text()


def accidental_reload(page):
    start = page.get_by_role('button', name='Решить вариант')
    skip = page.get_by_role('button', name='Пропустить', exact=True)
    send = page.get_by_role('button', name='Ответить и далее')
    variants_before = page.evaluate('Daily.variants')
    start.click()
    signature = """S.variant.items.map(({sub,prob:p})=>[sub,p.cap,p.display,p.answer,p.steps,
        typeof p.scene === 'function' ? p.scene(0,false) : null])"""
    original = page.evaluate(signature)
    page.locator('#vinp').fill(str(original[0][3]['v']))
    send.click()
    page.locator('#vinpN').fill('−12')
    page.locator('#vinpD').fill('−')
    page.reload()
    assert page.locator('.var-pnum').count() == 1, 'Обновление потеряло незавершённый вариант'
    assert page.locator('.var-pnum').inner_text() == '2 / 10'
    assert page.evaluate(signature) == original
    assert page.locator('#vinpN').input_value() == '−12'
    assert page.locator('#vinpD').input_value() == '−'
    page.locator('#vinpD').fill('997')
    send.click()
    skip.click()  # №2.2
    assert page.locator('.var-pnum').inner_text() == '4 / 10'
    page.reload()
    assert page.evaluate(signature) == original
    assert page.locator('.var-pnum').inner_text() == '4 / 10'
    assert page.evaluate('Daily.variants') == variants_before
    # A fresh tab has its own attempt, even within the same browser context.
    other = page.context.new_page()
    other.goto(page.url)
    assert other.get_by_role('button', name='Решить вариант').is_visible()
    other.close()
    for _ in range(7):
        skip.click()
    assert page.locator('.vr-big').inner_text() == '1'
    rows = page.locator('.vr-row')
    assert rows.nth(0).locator('.vr-ic').inner_text() == '✓'
    assert rows.nth(1).locator('.vr-ans b').first.inner_text() == '−12/997'
    assert rows.nth(2).locator('.vr-ans b').first.inner_text() == '—'
    assert page.evaluate('Daily.variants') == variants_before + 1
    page.get_by_role('button', name='Пройти заново').click()
    assert page.locator('.var-pnum').inner_text() == '1 / 10'
    assert page.evaluate(signature) != original
    page.get_by_role('button', name='Выйти').click()
    page.reload()
    assert start.is_visible() and page.evaluate('Daily.variants') == variants_before + 1
    start.click()
    for _ in range(10):
        skip.click()
    assert page.locator('.vr-big').inner_text() == '0'
    page.reload()
    assert start.is_visible() and page.evaluate('Daily.variants') == variants_before + 2
    # Corrupt draft and blocked session storage both leave normal entry available.
    page.evaluate("sessionStorage.setItem(VARIANT_SESSION_KEY, '{')")
    page.reload()
    assert start.is_visible() and page.evaluate('Daily.variants') == variants_before + 2
    page.evaluate("Object.defineProperty(window, 'sessionStorage', {get(){throw Error('blocked')}})")
    start.click()
    skip.click()
    assert page.locator('.var-pnum').inner_text() == '2 / 10'
    page.get_by_role('button', name='Выйти').click()


with ZipFile(DOWNLOAD / "mcko-linejka-package.zip") as package:
    assert package.testzip() is None
    for member in package.namelist():
        assert package.read(member) == (DOWNLOAD / member).read_bytes()

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE_PATH"))
    for source, width in ((WEB, 360), (OFFLINE, 1280)):
        context = browser.new_context(viewport={"width": width, "height": 850})
        page = context.new_page()
        context.route("https://test.invalid/**", lambda route: route.fulfill(
            status=200 if route.request.resource_type == "document" else 204,
            content_type="text/html", body=source.read_bytes() if route.request.resource_type == "document" else b""))
        page.goto("https://test.invalid/trainer")
        if source == OFFLINE:
            page.goto(source.as_uri())
        pupil_journey(page)
        diagnostic_to_practice(page)
        accidental_reload(page)
        context.close()
    browser.close()
print("MCKO practice, diagnostic reload, single credit, numeric formats and offline ZIP passed")
