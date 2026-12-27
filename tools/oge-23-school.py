"""Exercise the actual OGE 23 page without external web requests or saved user data."""
import os
import math
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
URL = "https://mathexam.test/trainers/oge-task23-geometry-calculations.html"


def local(route):
    url = urlparse(route.request.url)
    path = (ROOT / url.path.lstrip("/")).resolve()
    if url.netloc == "mathexam.test" and path.is_relative_to(ROOT) and path.is_file():
        route.fulfill(path=path)
    else:
        route.fulfill(status=404, body="")


def start(p, mode="solo", topic="rhombAng"):
    p.evaluate("""([mode,topic])=>{
      trainMode=mode; curFilter=topic; setTab('train');
    }""", [mode, topic])
    assert p.locator(".train-host .card .q-text").is_visible()


def score(p):
    return p.evaluate("""()=>{
      const all=CP.readAll(), rec=all[TID]||{};
      return [rec.solvedByType?.rhombAng||0, rec.mastery?.rhombAng||0,
              all.mistakes?.[TID+'|rhombAng']?.r||0];
    }""")


def enter(p, val, step=False):
    target = p.locator(".train-host .step:not(.done) .ans-inp" if step else ".train-host .ans-inp")
    target.fill(str(val))
    target.press("Enter")


def check_rhomb(p):
    start(p)
    assert "острый угол" in p.locator(".train-host .q-text").inner_text()
    assert p.locator(".train-host .fig-wrap svg text", has_text="?").count() == 1
    assert p.locator(".train-host .fig-wrap svg path[stroke='#dc2626']").count() == 2
    assert score(p) == [0, 0, 0]
    enter(p, 120)
    assert "тупой" in p.locator(".train-host .fb.warn").inner_text()
    enter(p, 60)
    assert "исправлена" in p.locator(".train-host .fb.good").inner_text()
    assert score(p) == [0, 0, 0]
    start(p)
    enter(p, 30)
    feedback = p.locator(".train-host .fb.warn").inner_text()
    assert "OAH" in feedback and "60°" not in feedback
    enter(p, 120)
    assert p.locator(".train-host .sol-ans").inner_text().strip() == "Ответ: 60°"
    for action in ("hint", "solution-step"):
        start(p)
        p.locator("#courseHintToggle").click()
        p.locator(".minimal-help-actions summary").first.click()
        p.locator(f"[data-board-action='{action}']").click()
        enter(p, 60)
        assert "с помощью" in p.locator(".train-host .fb.good").inner_text()
        assert score(p) == [0, 0, 0]
    start(p)
    p.locator(".ocp-references summary").first.click()
    p.wait_for_function("()=>document.querySelector('.ocp-references details[open]')")
    enter(p, 60)
    assert score(p) == [0, 0, 0]
    start(p)
    enter(p, 60)
    assert score(p) == [1, 0, 1]
    for wrong in (True, False):
        start(p, "guided")
        half = p.evaluate("()=>Number(document.querySelector('.train-host .q-text b:nth-of-type(2)').textContent)/2")
        enter(p, int(half), True)
        enter(p, 30, True)
        if wrong:
            enter(p, 120, True)
            assert p.locator(".train-host .step:not(.done)").count() == 1
        enter(p, 60, True)
        text = p.locator(".train-host .gd-h").inner_text()
        if wrong:
            assert "исправлена" in text and score(p) == [1, 0, 0], (text, score(p))
        else:
            assert "без подсказок" in text and score(p) == [2, 1, 1], (text, score(p))
    assert p.evaluate("()=>SUBS.secKP1.refWhy.includes('AK / AC = KP / CB') && SUBS.secKP2.refWhy.includes('AP / AB = KP / BC')")


def check_trapezoids(p):
    # All ordered angle pairs, every generated multiplier and the archive.
    data = p.evaluate("""()=>{
      const rows=ARCHIVE.filter(q=>q.sub==='trapLeg').map(q=>q.p);
      for (const al of [30,45,60]) for(const be of [120,135,150])
        if(al+be!==180) for(let t=6;t<=17;t++)rows.push({al,be,CD:SUBS.trapLeg.ANG[al]*t});
      return rows.map(q=>{
        const f=SUBS.trapLeg.fig(q), [a,b,c,d]=f.ops.find(op=>op.t==='poly').P;
        const answer=SUBS.trapLeg.ansStr(q);
        return [q,[a,b,c,d],parseAns(answer),f.chk.every(c=>c.ok),GUIDE.trapLeg(q)[1].accept(parseAns(answer))];
      });
    }""")
    assert len(data) == 82
    for q, (a, b, c, d), answer, valid, accepted in data:
        assert valid and accepted
        assert a["y"] == d["y"] < b["y"] == c["y"]
        assert b["x"] < a["x"] < c["x"] < d["x"]
        h = b["y"] - a["y"]
        assert math.isclose(math.degrees(math.atan2(h, a["x"] - b["x"])), q["al"])
        assert math.isclose(math.degrees(math.atan2(h, c["x"] - d["x"])), q["be"])
        assert math.isclose(math.hypot(h, a["x"] - b["x"]), answer)
        assert math.isclose(math.hypot(h, c["x"] - d["x"]), q["CD"])
    for assisted in (True, False):
        start(p, "guided", "trapLeg")
        target = p.locator(".constr-holder svg")
        assert not target.locator("[data-right-angle]").count()
        assert p.evaluate("""()=>{
          const paths=[...document.querySelectorAll('.train-host svg.fig path:first-of-type')];
          return paths.length>=2&&paths[0].getAttribute('d')===paths[1].getAttribute('d');
        }""")
        if assisted:
            p.locator("[data-board-action=construct-show]").click()
        else:
            target.scroll_into_view_if_needed()
            x, y, bottom, zoom = target.evaluate("""svg=>{
              const handle=svg.querySelector('circle'), matrix=svg.getScreenCTM();
              const pt=new DOMPoint(+handle.getAttribute('cx'),+handle.getAttribute('cy')).matrixTransform(matrix);
              const end=new DOMPoint(0,svg.viewBox.baseVal.height-handle.getAttribute('cy')).matrixTransform(matrix);
              return [pt.x,pt.y,end.y,matrix.a];
            }""")
            p.mouse.move(x, y)
            p.mouse.down()
            p.mouse.move(x - 32*zoom, bottom, steps=3)
            p.mouse.up()
            assert p.locator(".constr-holder .fb.warn").count()
            p.mouse.down()
            p.mouse.move(x, bottom, steps=3)
            p.mouse.up()
        assert target.locator("[data-right-angle]").count() == 2
        assert "H" in target.text_content()
        values = p.eval_on_selector(".train-host .q-text", r"""q=>{
          const [cd,al,be]=q.innerText.match(/\d+/g).map(Number);
          return [cd*Math.sin(be*Math.PI/180),SUBS.trapLeg.ansStr({CD:cd,al,be})];
        }""")
        enter(p, round(values[0], 2), True)
        assert p.locator(".train-host .step:not(.done) .ans-inp").get_attribute("inputmode") == "text"
        enter(p, values[1], True)
        assert p.locator(".train-host .gd-h").is_visible()
        assert p.evaluate("()=>CP.readAll()[TID].solvedByType.trapLeg||0") == int(not assisted)


def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        for width in (360, 1280):
            p = b.new_page(viewport={"width": width, "height": 800})
            p.set_default_timeout(3500)
            errors = []
            p.on("pageerror", lambda e: errors.append(str(e)))
            p.route("**/*", local)
            p.goto(URL + "?selftest=1")
            assert p.locator("pre.st-ok").count(), p.locator("pre").first.inner_text()[:500]
            assert p.evaluate("()=>!localStorage.getItem('mathExamCourseProgress.v1')")
            p.goto(URL)
            assert p.evaluate("()=>document.documentElement.dataset.oge23Support==='1'")
            check_rhomb(p)
            check_trapezoids(p)
            if width == 360:
                zoom = p.locator(".train-host .ocp-figure-zoom")
                assert zoom.get_attribute("aria-pressed") == "true"
                zoom.click()
                assert zoom.get_attribute("aria-pressed") == "false"
                assert p.locator(".train-host .ocp-figure-pan").first.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
                zoom.click()
                assert zoom.get_attribute("aria-pressed") == "true"
                assert p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth")
            p.goto(URL + "?board=1")
            assert p.evaluate("()=>!document.documentElement.dataset.oge23Support")
            assert not errors, errors
            p.close()
        b.close()
    print("OK: native 150-item selftest, 82 trapezoids, rhombus, help, correction, two screen sizes, board guard.")


if __name__ == "__main__":
    run()
