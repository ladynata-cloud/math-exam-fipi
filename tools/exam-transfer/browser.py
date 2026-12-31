"""Black-box checks of the teacher and pupil routes in Chromium.

Serve the repository root on localhost; see README.md. No exam is submitted.
"""

import argparse
import re
import shutil
from urllib.parse import parse_qs, urlsplit

import fitz
from bookmap import pages
from common import COURSES, PUBLIC, board_link, row_id
from ink import display, spans
from playwright.sync_api import sync_playwright

from topics import ROUTES

DATA = {c.key: c.data() for c in COURSES}
ROWS = {row_id(c, d): (c, d) for c in COURSES for d in DATA[c.key]}
SAMPLE = "oge-1,base-14,profile-15"
WIDTHS = (
    (320, 568),
    (390, 844),
    (768, 1024),
    (800, 600),
    (1024, 600),
    (1024, 768),
    (1280, 720),
    (1366, 768),
    (1440, 900),
    (1536, 864),
    (1920, 1080),
)


def visible_ids(p):
    return p.locator("[data-key]:visible").evaluate_all(
        "nodes=>nodes.map(n=>n.dataset.key)"
    )


def query_checks(p, url):
    p.goto(url)
    for level in COURSES:
        index = pages(level)
        p.locator(f'[data-level="{level.key}"]').click()
        actual = p.evaluate(
            """n=>{
          const search=document.getElementById('query'),out=[];
          for(let i=1;i<=n;i++) {
            search.value='с. '+i;
            search.dispatchEvent(new Event('input'));
            const keys=Array.from(document.querySelectorAll('[data-key]:not([hidden])'), x=>x.dataset.key);
            out.push([keys,document.querySelector('#source-page a').getAttribute('href')]);
          }
          return out;
        }""",
            level.length,
        )
        for page, (keys, book) in enumerate(actual, 1):
            expected = [level.key + "-" + str(n) for n in index if page in index[n]]
            assert keys == expected and book == level.pdf + "#page=" + str(page), (
                level.key,
                page,
                keys,
                book,
            )
    p.locator("#reset").click()
    for i in range(1, 26):
        p.fill("#query", "№ " + str(i))
        assert visible_ids(p) == [c.key + "-" + str(i) for c in COURSES if i <= c.count]
    for query, result in [
        ("профиль 1", ["profile-1"]),
        ("база 5", ["base-5"]),
        ("ОГЭ №2", ["oge-2"]),
        ("ЕГЭ профиль №1", ["profile-1"]),
        ("ЕГЭ № 13", ["base-13", "profile-13"]),
        ("профиль № 10", ["profile-10"]),
        ("НОК", ["oge-6"]),
        ("№ 26", []),
    ]:
        p.fill("#query", query)
        assert visible_ids(p) == result, (query, visible_ids(p))
    for query, need in [
        ("проценты", ["base-15", "profile-10", "profile-16"]),
        ("Пифагора", ["oge-3", "base-10"]),
        ("параметр", ["profile-18"]),
        ("логарифмы", ["profile-6", "profile-15"]),
        ("ОДЗ", ["profile-6", "base-17"]),
    ]:
        p.fill("#query", query)
        assert set(need) <= set(visible_ids(p)), (query, visible_ids(p))
    p.locator("#reset").click()
    assert len(visible_ids(p)) == 65
    p.locator("#routes summary").click()
    routes = p.locator('#routes article a[href^="?pick="]')
    assert routes.count() == len(ROUTES)
    for i, (title, keys, aim, ask) in enumerate(ROUTES):
        assert routes.nth(i).get_attribute("href") == "?pick=" + keys + "#sheet"
        with p.expect_popup() as popup:
            routes.nth(i).click()
        sheet = popup.value
        sheet.wait_for_load_state()
        assert sheet.locator("#selected li").count() == 3
        assert sheet.locator("[data-sequence]:visible h3").inner_text() == title
        assert sheet.locator("#my-keys").get_attribute("href") == "keys.html#" + keys
        sheet.locator("button[data-action=remove]").first.click()
        assert sheet.locator("[data-sequence]:visible").count() == 0
        sheet.close()
    print("SEARCH: 630 pages, 25 numbers, mixed search, all presets")


def sheet_checks(p, url):
    p.goto(url + "#numbers")
    for key in SAMPLE.split(","):
        checkbox = p.locator(f'[data-key="{key}"] input')
        checkbox.focus()
        p.keyboard.press("Space")
        assert checkbox.is_checked()
    assert p.locator("#quantity").inner_text() == "3"
    p.locator(".to-sheet").click()
    p.locator('button[data-action=up][data-index="2"]').click()
    mixed = "oge-1,profile-15,base-14"
    for key, page in [
        ("show-now", "class"),
        ("show-later", "repeat"),
        ("my-keys", "keys"),
    ]:
        assert p.locator("#" + key).get_attribute("href") == page + ".html#" + mixed
    p.reload()
    assert p.locator("#quantity").inner_text() == "3"
    p.locator('#sheet a[href="#numbers"]').click()
    p.locator('[data-key="profile-15"] a').click()
    p.wait_for_url("**/profile.html*#n15")
    assert p.locator(".chapter:visible").get_attribute("id") == "n15"
    p.locator(".skip").focus()
    p.keyboard.press("Enter")
    assert urlsplit(p.url).fragment == "n15"
    p.locator('.chapter:visible a[href="#contents"]').click()
    assert urlsplit(p.url).fragment == "n15"
    p.locator('.numbers a[href="#n13"]').click()
    p.locator(".chapter:visible .add-topic").click()
    p.wait_for_url("**/index.html*#sheet")
    expected = mixed + ",profile-13"
    assert parse_qs(urlsplit(p.url).query)["pick"] == [expected]
    assert p.locator("#selected li").count() == 4
    p.locator("button[data-action=remove]").first.click()
    assert p.locator("#selected li").count() == 3
    p.locator("#clear").click()
    assert p.locator("#empty").is_visible()
    p.goto(url + "?pick=oge-1,oge-2#sheet")
    assert p.locator("#map-note").is_visible()
    p.locator("[data-action=remove]").first.click()
    assert not p.locator("#map-note").is_visible()
    p.goto(url + "?pick=profile-7#numbers")
    p.locator(".to-sheet").click()
    p.locator("#clear").click()
    p.go_back()
    assert (
        p.locator("#quantity").inner_text() == "1"
        and p.locator('[value="profile-7"]').is_checked()
    )
    p.go_forward()
    assert p.locator("#quantity").inner_text() == "0"
    p.goto(url + "?pick=profile-999,base-1,base-1#sheet")
    assert p.locator("#quantity").inner_text() == "1"
    p.evaluate(
        "Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined})"
    )
    p.locator('[data-copy="show-later"]').click()
    assert p.input_value("#manual") == PUBLIC + "repeat.html#base-1"
    print("SHEET: keyboard, reorder, edit via reader, history, fallback copy")


def screen_checks(p, url):
    for c in COURSES:
        p.goto(url + c.key + ".html#n1")
        for d in DATA[c.key]:
            n = d["n"]
            p.locator(f'.numbers a[href="#n{n}"]').click()
            p.locator(f"#n{n}").wait_for(state="visible")
            active = p.locator(".chapter:visible")
            assert active.count() == 1 and active.get_attribute("id") == "n" + str(n)
            assert (
                active.locator("h2").text_content().replace("\xa0", " ") == d["title"]
            )
            for i, key in enumerate(("start", "change", "later")):
                a = active.locator("a.screen").nth(i)
                assert a.get_attribute("href") == board_link(c, d, key)
                assert a.get_attribute("target") == "_blank"
    for view in ("class", "repeat", "keys"):
        p.goto(url + view + ".html#invalid")
        assert p.locator("#invalid").is_visible()
        assert p.locator(".problem,.notes").count() == 0
        p.goto(url + view + ".html#" + SAMPLE.replace(",", "%2C"))
        assert p.locator(".problem,.notes").evaluate_all(
            "x=>x.map(n=>n.id)"
        ) == SAMPLE.split(",")
        if view == "keys":
            p.locator(".skip").focus()
            p.keyboard.press("Enter")
            assert p.locator(".notes").count() == 3
            for ids in ("base-14", "profile-15,base-14", SAMPLE):
                p.goto(url + "keys.html#" + ids)
                target = "base.html?pick=" + ids + "#n14"
                p.locator(f'#base-14 nav a[href="{target}"]').wait_for(state="visible")
                assert p.locator(".notes").count() == len(ids.split(","))
            continue
        assert p.locator(".problem:visible").get_attribute("id") == "oge-1"
        p.keyboard.press("ArrowRight")
        assert p.locator(".problem:visible").get_attribute("id") == "base-14"
        p.locator("#share").click()
        assert (
            p.locator("#shared-link").input_value() == PUBLIC + view + ".html#" + SAMPLE
        )
        assert p.locator("#code svg").is_visible()
        p.keyboard.press("Escape")
        p.keyboard.press("ArrowLeft")
        assert p.locator("#back").is_disabled()
        p.locator("#forward").click()
        p.locator("#forward").click()
        assert p.locator("#forward").is_disabled()
        for _ in range(4):
            p.locator("[data-size=up]").click()
        assert p.locator("[data-size=up]").is_disabled()
        for _ in range(6):
            p.locator("[data-size=down]").click()
        assert p.locator("[data-size=down]").is_disabled()
    # Test every deep link, including second-condition hashes, via hashchange.
    for view in ("class", "repeat"):
        p.goto(url + view + ".html")
        for key, (c, d) in ROWS.items():
            for step in ("later",) if view == "repeat" else ("start", "change"):
                href = board_link(c, d, step)
                p.goto(url + href)
                p.wait_for_function(
                    """id=>{const visible=document.querySelectorAll('.problem:not([hidden])');
                  const item=visible[0];
                  return visible.length===1 && item.id===id[0] &&
                    Boolean(item.querySelector('details[open]'))===id[1]
                }""",
                    arg=[key, step == "change"],
                )
                assert p.locator(".problem").count() == 1
                assert (
                    p.locator(".problem .question:visible")
                    .last.text_content()
                    .replace("\xa0", " ")
                    == d[step]
                ), href
    print(
        "PRESENTATION: 65 teacher chapters, 195 pupil links, separate keys, QR, zoom, keyboard"
    )


def fit_checks(p, url):
    p.goto(url + "class.html")
    for width, height in WIDTHS:
        p.set_viewport_size({"width": width, "height": height})
        errors = p.evaluate("""async()=>{
          await Promise.all(Array.from(document.images,i=>i.decode()));
          const problems=Array.from(document.querySelectorAll('.problem'));
          for(const el of problems) el.hidden=true;
          const bad=[];
          for(const el of problems) {
            el.hidden=false;
            for(const state of [false,true]) {
              el.querySelector('details').open=state;
              const bottom=el.querySelector(state?'details .question':'summary').getBoundingClientRect().bottom;
              if(document.documentElement.scrollWidth>innerWidth+1 || (innerWidth>=800 && bottom>innerHeight+1))
                bad.push([el.id,state,bottom]);
            }
            el.hidden=true;
          }
          const btn=document.querySelector('#forward').getBoundingClientRect();
          const tools=document.querySelector('.tools').getBoundingClientRect();
          if(btn.right>tools.left && btn.top<tools.bottom && btn.bottom>tools.top) bad.push('overlap');
          return bad
        }""")
        assert not errors, (width, errors[:4])
    for page in (
        "index.html?pick=" + SAMPLE + "#sheet",
        "oge.html",
        "base.html",
        "profile.html",
        "keys.html",
        "repeat.html",
    ):
        p.goto(url + page)
        for width, height in WIDTHS[:3]:
            p.set_viewport_size({"width": width, "height": height})
            extra = p.evaluate("""()=>{
              for(const el of document.querySelectorAll('.chapter,.notes,.problem')) el.hidden=false;
              return document.documentElement.scrollWidth-innerWidth;
            }""")
            assert extra <= 1, (page, width, extra)
    print("LAYOUT: all 65 on 11 widths in both states, six additional mobile views")


def print_checks(p, url):
    def printed():
        pdf = p.pdf(format="A4", prefer_css_page_size=True, print_background=True)
        return fitz.open(stream=pdf, filetype="pdf")

    pattern = re.compile(
        "(?:ОГЭ|ЕГЭ · (?:база|профиль))\\s*·\\s*№\\s*(\\d+)", re.IGNORECASE
    )
    p.set_viewport_size({"width": 1366, "height": 768})
    for view in ("class", "repeat", "keys"):
        p.goto(url + view + ".html")
        with printed() as doc:
            titles = []
            for page in doc:
                seen = pattern.findall(page.get_text())
                assert 1 <= len(seen) <= 5, (view, page.number, seen)
                titles.extend(int(n) for n in seen)
                if view == "class":
                    assert page.get_text().count("Второе условие") == len(seen)
            assert titles == [row["n"] for c, row in ROWS.values()], (view, titles)
            if view == "keys":
                assert len(doc) == 65
        if view != "keys":
            assert not p.locator("details[open]").count()
            p.locator("#print").click()
            p.locator("#space").check()
            if view == "class":
                p.locator("#changed").uncheck()
            p.keyboard.press("Escape")
            with printed() as doc:
                assert len(doc) == 65
                assert all("Второе условие" not in page.get_text() for page in doc)
        else:
            for title, keys, aim, question in ROUTES:
                p.goto(url + "keys.html#" + keys)
                with printed() as doc:
                    assert len(doc) == 3, (title, len(doc))
                    assert "".join(question.split()) in "".join(
                        doc[0].get_text().split()
                    )
    print("PRINT: every sheet, both print modes, six teacher sequences")


def fallback_checks(p, url):
    # Direct links and the entire bank are still readable without script.
    for page, anchor in (
        ("repeat", "profile-13"),
        ("keys", "base-18"),
        ("class", "profile-13-b"),
    ):
        p.goto(url + page + ".html#" + anchor)
        target = p.locator("#" + anchor)
        target.wait_for(state="visible")
        rect = target.bounding_box()
        assert 0 <= rect["y"] < 110 and rect["height"] > 0, (page, rect)
    assert p.locator(".problem").count() == 65
    assert p.locator("#profile-13 details[open]").count() == 1
    assert not p.locator(".js:visible").count()
    pdf = p.pdf(format="A4", prefer_css_page_size=True, print_background=True)
    with fitz.open(stream=pdf, filetype="pdf") as doc:
        full = "".join("".join(page.get_text().split()) for page in doc)
        assert full.count("Второеусловие") == 65
        for key, (_, row) in ROWS.items():
            for field in ("start", "change"):
                # Chromium paints the fraction bar as a border, not a slash.
                printed = "".join(
                    s if isinstance(s, str) else display(s.top) + display(s.bottom)
                    for s in spans(row[field])
                )
                assert "".join(printed.split()) in full, (key, field)
    print(
        "FALLBACK: native deep links to questions, keys and second condition, 65 printed pairs"
    )


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--url", default="http://127.0.0.1:8877/books/ponimanie/exam/")
    ap.add_argument(
        "--only", choices=("query", "sheet", "screen", "fit", "print", "fallback")
    )
    opt = ap.parse_args()
    url = opt.url.rstrip("/") + "/"
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=shutil.which("chromium"))
        for task in (
            query_checks,
            sheet_checks,
            screen_checks,
            fit_checks,
            print_checks,
            fallback_checks,
        ):
            if opt.only and task.__name__ != opt.only + "_checks":
                continue
            p = b.new_page(
                viewport={"width": 1366, "height": 768},
                java_script_enabled=task is not fallback_checks,
            )
            p.set_default_timeout(6000)
            errors = []
            p.on("pageerror", lambda e, errors=errors: errors.append(str(e)))
            task(p, url)
            assert not errors, errors
            p.close()
        b.close()


if __name__ == "__main__":
    main()
