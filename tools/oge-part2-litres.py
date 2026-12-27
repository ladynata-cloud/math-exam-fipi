#!/usr/bin/env python3
"""Offline Chromium regression checks for the full trainers on book pages 57–62.

Run python -m pip install playwright && python -m playwright install chromium
then python tools/oge-part2-litres.py. CHROMIUM_PATH selects a local browser.
Each trainer runs in a fresh context. Nothing is written to the project.
"""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
INIT = """
window.seeded = seed => () => (seed=(1664525*seed+1013904223)>>>0)/4294967296;
Math.random=seeded(75310);
window.verify = (ok,desc)=>{ if(!ok)throw new Error(desc); };
window.byText = (root,text)=>[...root.querySelectorAll('button')].find(b=>b.textContent.trim()===text);
window.noOverflow = ()=>verify(document.documentElement.scrollWidth<=innerWidth+1,'page scrolls horizontally');
"""

TEST20 = """
()=>{
  const api=__T20;
  verify(api.ORDER.length===13,'modules');
  for(const key of api.ORDER){
    api.STATE.module=key; api.STATE.mode='drill'; api.render();
    const q=document.querySelector('#body .qbox'),content=q.querySelector('.prompt').innerHTML;
    const hint=q.querySelector('.minimal-hint > button');
    hint.click();
    const step=q.querySelector('#task20Help .sstep');
    hint.click();hint.click();
    verify(step&&step===q.querySelector('#task20Help .sstep')&&content===q.querySelector('.prompt').innerHTML,key+' same problem');
    if(key==='B1'){
      const field=q.querySelector(':scope > div:not(.minimal-hint) .field');
      field.querySelector('.fftoggle').click();
      field.querySelector('.fnumIn').value='1';
      for(const denom of ['','−00','+0']){
        field.querySelector('.fdenIn').value=denom;
        q.querySelector(':scope > .btns button').click();
        verify(q.querySelector(':scope > .fb').textContent.includes('знаменатель'),'bad denominator: '+denom);
      }
    }
  }
  const host=document.createElement('div'),w=api._test.fracField(host);
  for(const [v,result] of [['−2 1/3','-7/3'],['1 1/2','3/2'],['1 2','?'],['2 6/0','?']]){
    host.querySelector('.numin').value=v;verify(w.read()===result,'mixed number '+v);
  }
  Math.random=seeded(44);
  const p=api.MODULES.A.engine().gen(),linear=p.r*(1-p.k);
  Math.random=seeded(44);api.STATE.module='A';api.render();
  const q=document.querySelector('#body .qbox'),check=q.querySelector(':scope > .btns button');
  const value=q.querySelector(':scope > div:not(.minimal-hint) .numin'),fb=q.querySelector(':scope > .fb');
  check.click();verify(fb.innerText.includes('Введи число'),'empty');
  value.value=linear;check.click(); const retry=fb.innerText;
  verify(retry.includes('прибавить'),'constant dropped');
  value.value=linear+p.C;check.click();check.click();
  verify(fb.innerText.includes('исправления')&&document.querySelector('.stat.solved b').textContent==='1','credit '+fb.innerText+' score '+document.querySelector('.stat.solved b').textContent);
  noOverflow();return [q.querySelector('.prompt').innerText,linear,retry,linear+p.C,fb.innerText];
}
"""

TEST21 = """
()=>{
  const api=__T,fields=()=>[...document.querySelectorAll('#content .card > div:not(.minimal-hint) .af')];
  function load(i,p){
    const m=api.MODULES[i],gen=m.gen;m.gen=()=>p;
    document.querySelector('.chip[data-idx="'+i+'"]').click();m.gen=gen;
  }
  verify(api.MODULES.length===11,'modules');
  api.MODULES.forEach((m,i)=>{
    const p=m.gen(),parts=m.finalParts(p);
    load(i,p);
    fields().forEach((f,j)=>{
      const input=f.querySelector('input'),check=f.querySelector('button.primary');
      input.value=-777;check.click();
      const text=f.querySelector('.fbk').textContent;
      verify(text.length>24&&!/NaN|undefined/.test(text),m.key+' retry '+text);
      input.value=api.Rn.from(parts[j].ans).toNumber();check.click();
      verify(f.classList.contains('ok'),m.key+' correction');
    });
    verify(api.PROG[m.key]===1,m.key+' progress');
    byText(document,'Другая задача →').click();
    const stmt=document.querySelector('#content .problem'),before=stmt.innerText;
    document.querySelector('#content .minimal-hint button').click();
    verify(before===stmt.innerText&&document.querySelector('#task21Help svg')&&document.querySelector('#task21Help .stepcard'),m.key+' help');
    noOverflow();
  });
  const module=api.MODULES[7];
  let p;
  for(let i=0;i<4000;i++){p=module.gen();if(p.half&&p.v1===40&&p.v2===60)break;}
  verify(p.v1===40&&p.v2===60,'40/60 generated');
  load(7,p);
  const field=fields()[0],check=field.querySelector('button.primary'),fb=field.querySelector('.fbk');
  field.querySelector('input').value=50;check.click();
  const retry=fb.innerText;
  verify(retry.includes('120 км'),'mean of speeds');noOverflow();
  field.querySelector('button.fx').click();
  const [n,d]=field.querySelectorAll('.fracin input');
  n.value=48;d.value='00';check.click();
  verify(fb.innerText.includes('На ноль')&&!check.disabled,'48/00 rejected');
  document.querySelector('#content .minimal-hint button').click();
  const model=document.querySelector('#task21Help .vizcard');
  model.querySelector('button').click();
  verify(['120 км','40 км/ч','60 км/ч','3 ч','2 ч'].every(s=>model.innerText.includes(s))&&!model.innerText.includes('48 км/ч'),'model');
  return [document.querySelector('#content .problem').innerText,retry,fb.innerText];
}
"""

TEST22 = """
()=>{
  const select=key=>{
    document.querySelector('.mod-btn[data-mod="'+key+'"]').click();
    return document.querySelector('.panel[data-mod="'+key+'"]');
  };
  const panel=select('m3');
  panel.querySelector('.mode-btn[data-mode=learn]').click();
  const demo=panel.querySelector('.explorer-slot'),slider=demo.querySelector('.mslider');
  const demoCounts=[.35,.36,.37].map(x=>{
    slider.value=x; slider.dispatchEvent(new Event('input'));
    verify(+slider.value===x,'unreachable k='+x);
    return +demo.querySelector('.badge-t2').textContent;
  });
  verify(demoCounts.join()==='2,1,2','demo counts');noOverflow();
  panel.querySelector('.mode-btn[data-mode=marathon]').click();
  const host=panel.querySelector('.mode-host[data-mode=marathon]');
  let runs=0,nonTerminating=0;
  for(const [i,sub] of ['inv_kx','shift_m','parab_kx'].entries()){
    for(let j=0;j<8;j++){
      host.querySelectorAll('.chip')[i+1].click();
      const p=host.__problem;
      verify(p.sub===sub,'subtype '+sub);
      const x=p.xh.toNum(),expected=i===0?1/(x*x):i===1?p.C-1/x:-(x*x+p.p.toNum())/x;
      const input=host.querySelector('.ans-host .v-dec'),check=host.querySelector(':scope > .btn-row > .btn-check');
      const fb=host.querySelector(':scope > .fb');
      input.value=p.vals[0].toString()+'/0/1';check.click();
      verify(fb.innerText.includes('знаменатель')&&!check.disabled,'malformed answer rejected');
      input.value=555;check.click();
      verify(fb.innerText.includes(p.xh.toString()),'right hole in feedback');
      host.querySelector('.minimal-hint > button').click();
      host.querySelector('.through-hole').click();
      const count=Number(host.querySelector('.badge-t2').textContent);
      verify(count===(i===1?0:1),'intersection count '+sub);
      verify(Math.abs(Number(host.querySelector('.mslider').value)-expected)<1e-9,'exact k or m');
      if(Math.abs(expected*100-Math.round(expected*100))>.00001){
        nonTerminating++;
        verify(host.querySelector('.slider-lab').textContent.includes('/'),'exact label');
      }
      p.vals.forEach((v,k)=>{
        if(k)byText(host.querySelector('.ans-host'),'+ значение').click();
        host.querySelectorAll('.ans-host .v-dec')[k].value=v.toString();
      });
      check.click();
      verify(fb.innerText.includes('с помощью графика')&&host.querySelector('.score b').textContent==='0','credit after help');
      noOverflow();runs++;
    }
  }
  verify(nonTerminating>0,'exact fractions exercised');
  let tall=0,betweenTicks=0;
  for(const key of ['m1','m2']){
    const host=select(key).querySelector('.mode-host[data-mode=marathon]');
    for(let j=0;j<16;j++){
      byText(host,'Другая задача →').click();
      const p=host.__problem;
      host.querySelector('.minimal-hint > button').click();
      const slider=host.querySelector('.mslider');
      const [down,up]=host.querySelectorAll('.levels button');
      verify(!host.querySelector('.through-hole').getClientRects().length,'no hole button for pieces');
      slider.value=slider.min;slider.dispatchEvent(new Event('input'));
      const reached=[];
      for(let k=0;!up.disabled&&k<30;k++){up.click();reached.push(Number(slider.value));}
      verify(up.disabled&&!down.disabled,'level controls');
      for(const a of p.atoms){
        for(const v of a.type==='point'?[a.v]:[a.lo,a.hi]){
          const y=v.toNum();
          if(Math.abs(y)>11)tall++;
          if(y*4!==Math.round(y*4))betweenTicks++;
          verify(reached.some(r=>Math.abs(y-r)<1e-9),'missing graph level '+v);
        }
      }
      down.click();noOverflow();
    }
  }
  verify(tall>0&&betweenTicks>0,'non-trivial graph cases');
  return {demoCounts,runs,nonTerminating,tall,betweenTicks};
}
"""

TEST23 = """
()=>{
  const audit=auditArchive();
  verify(audit.n===150&&audit.bad===0,'answer key');
  const bank=ARCHIVE.filter(t=>t.sub==='trapLeg');
  verify(bank.length===10,'trapezoid bank');
  for(const t of bank){
    const fig=SUBS.trapLeg.fig(t.p),[a,b,c,d]=fig.ops[0].P;
    verify(fig.chk.every(check=>check.ok)&&a.x<c.x&&c.x<d.x&&b.x<a.x,'noncrossing '+t.id);
    const model=document.createElement('div'),api=CONSTRUCT.trapLeg(model,t.p,()=>{});
    verify(!model.querySelector('path[opacity="1"]'),'premature right angle '+t.id);
    api.showAnswer();
    verify(model.querySelectorAll('path[opacity="1"]').length===2,'both right angles '+t.id);
    verify(ansEq(parseAns(SUBS.trapLeg.ansStr(t.p)),t.exp),'exact radical '+t.id);
  }
  verify(SUBS.secKP1.refWhy.includes('AK / AC = KP / CB'),'secant AK');
  verify(SUBS.secKP2.refWhy.includes('AP / AB = KP / CB'),'secant AP');
  verify(parseAns('1 1/2')===1.5&&!Number.isFinite(parseAns('6 0')),'mixed number');
  const host=document.querySelector('.train-host');
  const draw=id=>buildTask(host,ARCHIVE.find(t=>t.id===id),'train',()=>{});
  const answer=v=>{
    host.querySelector('.ans-inp').value=v;
    host.querySelector('[data-board-action=answer]').click();
    return host.querySelector('.fb').innerText;
  };
  draw('q032');
  const q=host.querySelector('.q-text').innerText;
  const heights=[answer('12,5√3'),answer('25√3')];
  verify(heights[0].includes('высота')&&heights[1].includes('исправления'),'trapezoid correction '+heights);
  noOverflow();
  draw('q041');
  const angles=[answer(120),answer(60)];
  verify(angles[0].includes('тупой')&&angles[1].includes('исправления'),'acute only');
  draw('q032');
  const before=CP.readAll()[TID].solvedByType.trapLeg;
  host.querySelector('[data-board-action=hint]').click();
  verify(answer('25√3').includes('подсказкой')&&CP.readAll()[TID].solvedByType.trapLeg===before,'assisted credit');
  const st=selftest();
  verify(!st.fail,st.out.join());
  return [audit,q,heights,angles];
}
"""


class QuietHandler(SimpleHTTPRequestHandler):
    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):
            # A reload can cancel an in-flight reference image request.
            pass

    def log_message(self, *_):
        pass


def construct_height(page):
    # Exercise the visible controls, including the pointer path on the SVG.
    page.evaluate("""()=>{
        const host=document.querySelector('.train-host');
        buildTask(host,ARCHIVE.find(t=>t.id==='q032'),'train',()=>{});
    }""")
    card = page.locator(".train-host")
    if page.viewport_size["width"] <= 360:
        card.get_by_text("Показать целиком", exact=True).first.click()
    figure = card.locator(".fig-wrap svg").first
    figure.wait_for()
    span = card.evaluate("""card=>{
        const top=card.querySelector('.fig-wrap svg').getBoundingClientRect().top;
        return card.querySelector('[data-board-action=answer]').getBoundingClientRect().bottom-top;
    }""")
    assert span <= page.viewport_size["height"], f"figure and check button span {span}px"
    card.locator(".minimal-hint-toggle").first.click()
    card.locator("[data-board-action=guide]").click()
    card.locator(".choice-btn", has_text="Одна высота").click()
    svg = card.locator(".constr-holder svg")
    svg.scroll_into_view_if_needed()
    handle = svg.locator("circle[cursor=grab]").bounding_box()
    x = handle["x"] + handle["width"]/2
    y = handle["y"] + handle["height"]/2
    target = svg.evaluate("svg=>svg.querySelector('line').getBoundingClientRect().y")
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x, target, steps=9)
    page.mouse.up()
    assert svg.locator('path[opacity="1"]').count() == 2
    for answer in ["12,5√3", "25√3"]:
        step = card.locator(".ladder .step:not(.done)").last
        step.locator("input").fill(answer)
        step.locator("button.primary").click()
    assert "25√3" in card.locator(".guide-done").inner_text()
    print(f"q032  figure to button {span:.1f}px, drag CH and both steps OK", flush=True)


def check(page, n, script, origin):
    errors = []
    page.set_default_timeout(5000)
    page.add_init_script(INIT)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin) else r.abort())
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    file, = (ROOT / "trainers").glob(f"oge-task{n}-*.html")
    page.goto(f"{origin}b/oge26-2/{n+41}/")
    assert page.locator("#litres").is_checked()
    assert "edition=75" in page.locator("#brief").get_attribute("href")
    assert page.locator("#practice").get_attribute("href") == "/trainers/" + file.name
    page.locator("#practice").click()
    page.wait_for_url(origin + "trainers/" + file.name)
    page.wait_for_load_state("load")
    page.evaluate("noOverflow()")
    result = page.evaluate(script)
    if n == 20:
        page.reload()
        assert page.locator(".stat.solved b").first.text_content() == "1"
    if n == 21:
        help_box = page.locator("#task21Help")
        help_box.get_by_text("Далее →", exact=True).first.click()
        for value in (3, 2, 48):
            active = help_box.locator(".stepcard.active")
            active.locator("input").first.fill(str(value))
            active.get_by_text("Проверить", exact=True).click()
        help_box.locator(".stepdone-msg").wait_for()
        page.locator("#content .minimal-hint > button").first.click()
        field = page.locator("#content .card > div:not(.minimal-hint) .af")
        for i, value in enumerate(("96", "2")):
            field.locator(".fracin input").nth(i).fill(value)
        field.locator("button.primary").click()
        assert "с помощью" in field.locator(".fbk").inner_text()
        page.reload()
        assert page.evaluate("__T.PROG.t8") == 1, "help counted as independent"
    if n == 22:
        page.reload()
        score = page.evaluate("JSON.parse(localStorage.getItem('mathExam.oge22.practice.v1')).m3")
        assert score == {"solved": 0, "tries": 48}
    if n == 23:
        page.reload()
        assert page.evaluate("CP.readAll()[TID].solvedByType.trapLeg") == 1
        construct_height(page)
    assert not errors, errors
    print(f"#{n}  {page.viewport_size['width']} px  OK  {result}", flush=True)


def main():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=environ.get("CHROMIUM_PATH"))
                for width, height in [(360, 800), (1366, 900)]:
                    for number, test in enumerate((TEST20, TEST21, TEST22, TEST23), 20):
                        page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
                        check(page, number, test, f"http://127.0.0.1:{server.server_port}/")
                        page.context.close()
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
