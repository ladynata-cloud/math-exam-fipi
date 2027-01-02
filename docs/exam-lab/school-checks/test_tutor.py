"""Run python test_tutor.py [path/to/tutor.html] [--integrated] with Chromium and playwright."""
import os
import shutil
from html.parser import HTMLParser
import sys
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright

positional = [arg for arg in sys.argv[1:] if arg != '--integrated']
PAGE = Path(positional[0]) if positional else Path(__file__).with_name("tutor.html")
HTML = PAGE.read_text(encoding="utf-8")
ORIGIN = "https://mathexam.space"
URL = ORIGIN + "/exam-lab/tutor.html"
KEY = "mathexam.exam-lab.tutor.v1"
verified = 0
STAGES = ("lesson","transfer","later","week")
FIRST_MOVE_TITLES = ("Две части одного уравнения", "Граница решения", "Новый оборот", "Последняя проверка")
ROUTE_IDS = ("trig","space","plane","vector","gate","digits","reverse","mod","firstmove","inequality","parameter","number","finance","gap")

def check(ok, message):
    global verified
    assert ok, message
    verified += 1

def value(page, key, v):
    page.locator("#value-" + key).select_option(v)

def tuples(page):
    return [dict(row) for row in page.evaluate("""() => Array.from(document.querySelectorAll('#path li')).map(li => ({title: li.querySelector('h3').textContent, links:[...li.querySelectorAll('a')].map(a=>a.getAttribute('href'))}))""")]

def set_route(page):
    for entry in ROUTE_IDS:
        page.select_option("#gap",entry)
        page.click("#add")

def main():
    executable = os.environ.get("CHROMIUM_BIN") or shutil.which("chromium") or shutil.which("google-chrome")
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=executable,args=['--no-sandbox'])
        ctx=browser.new_context(permissions=["clipboard-read","clipboard-write"])
        ctx.route(URL+"*",lambda r:r.fulfill(body=HTML,content_type="text/html"))
        page=ctx.new_page()
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(URL)
        check(page.locator("#entries").is_hidden(),"empty log")
        check(page.locator("#empty").is_visible(),"empty route")
        page.locator("#lesson-plan summary").click()
        for gap in ROUTE_IDS:
            page.select_option("#gap",gap)
            observed=set()
            for method in ("discovery","reverseTask","error","compare","fade"):
                page.select_option("#plan-method",method)
                steps=page.locator("#timing li")
                check(steps.count()==6 and "50–55" in steps.last.inner_text(),"55-minute plan "+gap)
                observed.add(steps.nth(2).locator("p").inner_text())
            check(len(observed)==5,"five distinct techniques "+gap)
        page.select_option("#gap","trig")
        page.select_option("#plan-method","error")
        page.click("#observe-plan")
        check(page.locator("#value-method").input_value()=="error","plan creates a technique observation")
        value(page,"baseline","no")
        value(page,"hints","0")
        value(page,"proof","part")
        value(page,"first","solo")
        value(page,"solution","hint")
        page.locator("#report summary").click()
        for metric,expected in [("hints","1 из 1"),("proof","0 из 1"),("solution","0 из 1"),("first","1 из 1"),("transfer","Нет проверенных")]:
            page.select_option("#report-measure",metric)
            check(page.locator("#report-body tr").last.locator("td").first.inner_text()==expected,metric)
        page.evaluate("key=>localStorage.removeItem(key)",KEY)
        page.reload()
        set_route(page)
        check(page.locator("#add").is_disabled(),"dedup")
        rows=tuples(page)
        check(len(rows)==14,"fourteen available gaps")
        check(rows[ROUTE_IDS.index("firstmove")]["links"]==["./first-move.html#"+stage for stage in STAGES],"four phases of the mixed route")
        check(rows[1]["links"]==["./profile14.html#"+x for x in STAGES],"stereo deep links")
        for method in ("reverse","mod","gap"):
            check(rows[ROUTE_IDS.index(method)]["links"]==[f"./strategies.html?method={method}&phase={x}" for x in STAGES],method)
        for i,filename in enumerate(("profile13","profile14","profile17","rescue","oge25","base21")):
            suffix = "?view=lesson" if filename == "oge25" else ""
            check(rows[i]["links"]==[f"./{filename}.html{suffix}#{x}" for x in STAGES],filename)
        check(page.locator("math").evaluate("node => node.namespaceURI")=="http://www.w3.org/1998/Math/MathML","horizontal fraction")
        for width in (320,390,768,1280):
            page.set_viewport_size({'width':width,'height':800})
            check(page.evaluate("document.documentElement.scrollWidth<=innerWidth"),f"width {width}")
        item=page.locator("#path li").nth(1)
        item.get_by_text("Выше").click()
        check(tuples(page)[0]["title"].startswith("№14"),"move up")
        page.locator("#path li").first.get_by_text("Ниже").click()
        check(tuples(page)[0]["title"].startswith("№13"),"move down")
        page.locator("#path li").last.get_by_text("Убрать").click()
        check(len(tuples(page))==13,"remove")
        check(page.locator("#add").is_enabled(),"restore after removal")
        page.locator("#report summary").click()
        page.select_option("#observed","trig")
        page.click("#new-log")
        check(page.locator("#value-week").input_value()=="","untested blank")
        page.locator("#lesson-date").fill("2024-02-28")
        page.locator("#lesson-date").dispatch_event("change")
        for label in ("29 февр.","2 мар.","6 мар."):
            check(label.replace(".","") in page.locator("#due").inner_text().replace(".",""),"calendar "+label)
        value(page,"method","lab")
        value(page,"baseline","no")
        value(page,"hints","0")
        value(page,"first","solo")
        value(page,"proof","part")
        value(page,"transfer","hint")
        check(page.locator("#report-body tr").first.locator("td").first.text_content()=="0 из 1","help not counted as independent")
        check(page.locator("#report-body tr").first.locator("td").last.text_content()=="Нет проверенных","unobserved not zero")
        page.click("#new-log")
        value(page,"method","worked")
        value(page,"baseline","no")
        value(page,"transfer","solo")
        value(page,"week","no")
        check(page.locator("#report-body tr").last.locator("td").first.text_content()=="1 из 1","comparison")
        page.select_option("#report-start","solo")
        check(page.locator("#report-body").inner_text().count("Нет проверенных")==4,"baseline filtering")
        page.reload()
        check(page.locator("#value-method").input_value()=="worked","restore active")
        page.select_option("#entry","0")
        check(page.locator("#value-hints").input_value()=="0","recorded zero hints retained")
        check(page.locator("#value-week").input_value()=="","pending still pending")
        page.click("#copy-board")
        board=page.evaluate("navigator.clipboard.readText()")
        check("sin(3x)" in board and "sin(2x) = sin x" in board and "Проба" not in board and "Первый ход" in board,"board without observations")
        with page.expect_download() as saved:
            page.click("#download")
        result=saved.value
        check(result.suggested_filename=="my-mathexam-route.html","offline handout filename")
        handout=result.path().read_text(encoding="utf-8")
        class SheetParser(HTMLParser):
            def __init__(self):
                super().__init__(); self.links=[]; self.controls=[]
            def handle_starttag(self, tag, attrs):
                pairs=dict(attrs)
                if tag=="a": self.links.append(pairs.get("href"))
                if tag in {"select","textarea","input","script","button"}: self.controls.append(tag)
        check('<meta charset="utf-8"' in handout,"downloaded Russian text encoding")
        restored_sheet=SheetParser();restored_sheet.feed(handout)
        expected_links=[href.removeprefix("../") for row in tuples(page) for href in row["links"]]
        check(restored_sheet.links==expected_links and not restored_sheet.controls,"self-contained student route without teacher state")
        page.click("#share")
        address=page.evaluate("navigator.clipboard.readText()")
        route=parse_qs(urlparse(address).fragment)
        check(route=={"v":["1"],"route":[",".join(ROUTE_IDS[:-1])]},"share payload")
        page.emulate_media(media="print")
        check(page.locator("#journal").is_hidden() and page.locator("#builder").is_hidden(),"print suppresses journal")
        check(page.locator("#path li").first.is_visible(),"print includes tasks")
        check(len(page.pdf(format="A4"))>8000,"printable PDF")
        page.emulate_media(media="screen")
        page.goto(address)
        page.wait_for_selector("#journal",state="hidden")
        check(page.locator("h1").text_content()=="Мой маршрут" and len(tuples(page))==13,"same-tab share isolates teacher")
        check(page.locator("#entries").is_hidden() and page.locator("#path button").count()==0,"pupil view read only")
        check(page.locator("#value-week").count()==0,"no journal values rendered")
        check(page.evaluate("(key)=>JSON.parse(localStorage.getItem(key)).observations.length",KEY)==2,"share preserves teacher state")
        page.goto(URL+"#v=1&route=trig%2Cevil")
        page.wait_for_selector("#empty")
        check("повреждена" in page.locator("#empty").inner_text(),"unknown id rejected")
        page.goto(URL)
        page.wait_for_selector("#builder")
        check(len(tuples(page))==13 and page.locator("#entry option").count()==2,"private original restored")
        page.evaluate("(key)=>localStorage.setItem(key,JSON.stringify({version:1,route:['evil','trig','trig'],observations:[{topic:'trig',hints:'99'}],active:9}))",KEY)
        page.reload()
        check(len(tuples(page))==1 and page.locator("#value-hints").input_value()=="","invalid stored data normalized")
        check(not errors,errors)
        offline=browser.new_context(offline=True)
        local=offline.new_page()
        local.goto(PAGE.resolve().as_uri())
        local.click("#add")
        check(local.locator("#share").is_hidden() and local.locator("#download").is_visible(),"offline download replaces live sharing")
        check(len(tuples(local))==1,"works from a file offline")
        local.evaluate("""Object.defineProperty(navigator,'clipboard',{get(){throw Error('blocked')}})""")
        local.click("#copy-board")
        check(local.locator("#copy-text").is_visible() and 'sin(3x)' in local.locator("#copy-text").input_value(),"copy fallback")
        if "--integrated" in sys.argv:
            # Follow links from the actual student handout into the neighbouring local files.
            # Each new condition must change visible content, including when a URL only changes its hash.
            all_ids=",".join(ROUTE_IDS)
            shared=PAGE.resolve().as_uri()+"#v=1&route="+all_ids
            observed_conditions=set()
            mixed_formulas=set()
            for i, route_id in enumerate(ROUTE_IDS):
                for phase, stage in enumerate(STAGES):
                    local.goto(shared)
                    link=local.locator("#path li").nth(i).locator("a").nth(phase)
                    destination=link.get_attribute("href")
                    local_url=link.evaluate("node=>node.href")
                    check((PAGE.parent/urlparse(destination).path).is_file(),"pack contains "+destination)
                    link.click()
                    check(local.url==local_url,"offline route "+destination)
                    active_content="main"
                    if route_id=="finance" and stage in ("later","week"):
                        active_content="#"+stage
                        check(local.locator(active_content).is_visible(),"assigned finance homework")
                        other="week" if stage=="later" else "later"
                        check(local.locator("#"+other).is_hidden(),"only assigned finance task shown")
                    local.wait_for_load_state("load")
                    visible=local.locator(active_content).inner_text()
                    check(visible not in observed_conditions and len(visible)>100,"distinct task "+destination)
                    if route_id == "firstmove":
                        check(urlparse(local.url).fragment==stage,"mixed route phase "+stage)
                        check(local.locator("#task-title").inner_text()==FIRST_MOVE_TITLES[phase],"mixed route task "+stage)
                        formula=local.locator("#formula").inner_text().strip()
                        check(bool(formula) and formula not in mixed_formulas,"distinct mathematical condition "+stage)
                        mixed_formulas.add(formula)
                    observed_conditions.add(visible)
            check(len(observed_conditions)==56,"fifty-six distinct tasks from the student route")
        browser.close()
    print(f"PASS: {verified} checks, 4 viewport widths, offline local file, print PDF")

if __name__=="__main__":
    main()
