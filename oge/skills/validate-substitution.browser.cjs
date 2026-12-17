"use strict";
// Run with node oge/skills/validate-substitution.browser.cjs after build.py.
// Intercept all requests so tests use the release HTML and synthetic progress only.
const {chromium} = require("playwright");
const assert = require("node:assert/strict");
const html = require("node:fs").readFileSync(require("node:path").join(__dirname,"index.html"));
const base = "https://mathexam.space/oge/skills/";
const lesson = base + "?topic=n11&route=task:n11-q2";

async function verifyData(page) {
  const counts = await page.evaluate(() => {
    const {series,fmt} = window.OGESkillLab;
    const ids = new Set();
    const expect = (ok, seed) => {if (!ok) throw Error("Check func-substitution seed " + seed);};
    for (let seed=0; seed<series.maxSeeds; seed++) {
      const t = series.task("func-substitution",seed);
      const guide = window.OGE_SUBSTITUTION(t,fmt);
      ids.add(t.id);
      // Independent check using the displayed substitution in the worked solution.
      const parts = t.explanation.replace(/−/g,"-").replace(/,/g,".")
        .match(/: (-?[\d.]+) · \((-?\d+)\) \+ \((-?\d+)\)/);
      const [k,x,b] = parts.slice(1).map(Number);
      expect(guide && k*x+b===t.answer,seed);
      expect(guide.check(fmt(t.answer)).ok && guide.check((2*t.answer)+" / 2").ok,seed);
      expect(!guide.check((t.answer+1e-9).toFixed(9)).ok,seed);
      const s = {};
      guide.begin(s);
      expect(guide.steps(s).includes(fmt(k) + " · " + (x<0?"("+fmt(x)+")":fmt(x))),seed);
      guide.move(s,"insert");
      if (b===0) {
        expect(s.subStep==="finish" && guide.steps(s).includes("Других слагаемых нет"),seed);
      } else {
        expect(guide.steps(s).includes('data-action="sub-multiply">'+fmt(k*x)+"</button>"),seed);
        guide.move(s,"multiply");
        expect(guide.steps(s).includes('data-action="sub-operation">'+(b<0?"−":"+")+"</button>"),seed);
        guide.move(s,"operation");
        for (let i=0;i<Math.abs(b);i++) {
          const view = guide.steps(s);
          expect(!view.includes("Нужная точка найдена") && view.includes("Сейчас "+fmt(k*x+Math.sign(b)*i)+"."),seed);
          guide.move(s,b<0?"left":"right");
        }
        expect(guide.steps(s).includes("Сейчас "+fmt(t.answer)+".") && guide.steps(s).includes("Нужная точка найдена"),seed);
      }
      expect(guide.coordinates(s).includes("("+fmt(x)+"; "+fmt(t.answer)+")"),seed);
    }
    return {seeds:series.maxSeeds,distinct:ids.size};
  });
  assert.equal(counts.seeds,1000);
  console.log("PASS", counts);
}
async function practice(browser,width) {
  const context = await browser.newContext({hasTouch:true,viewport:{width,height:650},colorScheme:width<390?"dark":"light"});
  const p = await context.newPage(), errors=[];
  p.on("pageerror",error=>errors.push(error.message));
  p.setDefaultTimeout(5000);
  await p.route("**/*",r=>r.request().url().startsWith(base) ?
    r.fulfill({body:html,contentType:"text/html; charset=utf-8"}) : r.abort());
  const action = name=>p.locator('.task [data-action="'+name+'"]');
  const tap = name=>action(name).tap();
  const value = text=>p.fill("#skill-answer",text);
  const read = selector=>p.locator(selector).innerText();
  const fit = async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const wrong = async()=>{
    await value("1");await tap("sub-minus");await tap("check");
    assert.match(await read(".sub-steps"),/Какая строка/);
    assert.equal(await action("next").count(),0);
    await fit();
  };
  try {
    await p.goto(lesson);
    if(width===320)await verifyData(p);
    for(const invalid of ["", "-1 0/2", "-5,", "-5/0", "3*(-1)-2"]) {
      await value(invalid);await tap("check");
      assert.equal(await p.locator(".feedback.invalid").count(),1);
    }
    assert.equal(await p.evaluate(()=>!!OGESkillLab.progress["n11-q2"]),false);
    await value("-5,00000000000000000001");await tap("check");
    assert.equal(await p.locator(".feedback.bad").count(),1);
    assert.equal(await action("next").count(),0);
    await wrong();
    await tap("sub-given");
    assert.match(await read(".sub-steps"),/Дано x = −1. Ищем y/);
    await tap("sub-add");assert.match(await read(".sub-steps"),/3 · x/);
    await tap("sub-insert");await tap("sub-wrong-product");
    assert.match(await read(".sub-steps"),/Знаки множителей разные/);
    await tap("sub-multiply");await tap("sub-back");
    assert.match(await read(".sub-steps"),/3 · \(−1\)/);
    await wrong();
    await tap("sub-changed");await tap("sub-wrong-sign");
    assert.match(await read(".sub-steps"),/3x − 2/);
    await tap("sub-operation");assert.match(await read(".sub-steps"),/Старт в точке −3/);
    await wrong();
    await tap("sub-same");await tap("sub-right");
    assert.match(await read(".sub-steps"),/идти влево/);await fit();
    await tap("sub-reset");await tap("sub-left");
    await p.reload();
    assert.match(await p.locator(".sub-steps svg").getAttribute("aria-label"),/Сейчас −4/);
    await tap("sub-left");assert.match(await read(".sub-steps"),/Нужная точка найдена/);
    await value("−5");await p.press("#skill-answer","Enter");
    assert.equal(await p.locator(".sub-steps").count(),0);
    await tap("sub-swap");assert.match(await read(".sub-coordinates"),/Сначала пишем x/);
    await tap("sub-point");assert.match(await read(".sub-coordinates"),/Точка \(−1; −5\)/);
    await fit();
    assert.equal(await p.evaluate(()=>OGESkillLab.progress["n11-q2"].helped),1);
    await tap("sub-independent");
    assert.match(await read(".task-prompt"),/y = 2x − 3/);
    assert.equal(await p.inputValue("#skill-answer"),"");
    await value("2*(-2)-3");await tap("check");assert.equal(await p.locator(".feedback.invalid").count(),1);
    await p.reload();
    assert.equal(await action("hint").count()+await action("solution").count(),0);
    await value("-7");await tap("check");assert.equal(await p.locator(".feedback.good").count(),1);
    assert.equal(await p.evaluate(()=>OGESkillLab.progress[OGESkillLab.task().id].independent),1);
    await tap("sub-independent");
    assert.doesNotMatch(await read(".task-prompt"),/y = 2x − 3\s+Найди y при x = −2/);
    await value("99");await tap("check");assert.equal(await p.locator(".sub-steps").count(),1);
    await p.locator(".return-link").tap();assert.equal(await p.inputValue("#skill-answer"),"−5");
    await fit();

    // A different topic reopens its own targeted question after reload.
    await p.goto(base+"?topic=n10&route=task:n10-q1");
    const row=await p.evaluate(()=>OGE_MISTAKES["n10-q1"][0]);
    await value(String(row.value));await tap("check");
    assert.equal(await read(".feedback.bad"),row.message);
    await p.reload();await tap("hint");
    assert.equal(await read("[data-current-hint]"),row.message);
    await value("0,6");
    assert.notEqual(await read("[data-current-hint]"),row.message);
    await tap("check");assert.equal(await p.locator(".feedback.good").count(),1);
    assert.deepEqual(errors,[]);
    console.log("PASS",width,"px");
  } finally { await context.close(); }
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME75});
  try {for(const width of [320,390,768,1280])await practice(browser,width);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
