'use strict';
// node tools/home-first-lesson.browser.cjs. Optional CHROMIUM_PATH and ARTIFACT_DIR.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const origin = 'https://mathexam.space';
const out = process.env.ARTIFACT_DIR;
if (out) fs.mkdirSync(out,{recursive:true});

async function check(browser,width,height) {
  const touch = width <= 360;
  const page = await browser.newPage({viewport:{width,height},hasTouch:touch,
    reducedMotion:'reduce',serviceWorkers:'block'});
  const errors = [];
  page.setDefaultTimeout(7500);
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
    const url = new URL(route.request().url());
    if (url.origin!==origin) return route.abort();
    const file = path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if (route.request().method()!=='GET' || !file.startsWith(root+path.sep) ||
        !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
      errors.push(route.request().method()+' '+url.pathname);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  const panel = page.locator('#atlas-part-5-6');
  const lesson = panel.locator('article');
  const drawing = lesson.locator('.at-drawing'), toggle = lesson.locator('.at-toggle');
  const answer = lesson.locator('input'), note = lesson.locator('.at-note');
  const transfer = lesson.locator('.at-next .at-transfer');
  const activate = el=>touch ? el.tap() : el.press('Enter');
  const capture = async label=>{
    if (out) await (label==='start'?page:lesson).screenshot({
      path:path.join(out,'lesson-'+width+'-'+label+'.png'),animations:'disabled'});
  };
  const first = /(?:^|\D)7\s*[/⁄]\s*12(?!\d)|семь двенадцатых/i;
  const second = /(?:^|\D)5\s*[/⁄]\s*12(?!\d)|пять двенадцатых/i;
  async function unsolved(result) {
    assert(!await transfer.isVisible());
    assert.doesNotMatch(await lesson.innerText()+'\n'+await lesson.ariaSnapshot(),result);
  }
  async function stage(name,count) {
    assert.equal(await drawing.getAttribute('data-ribbon-stage'),name);
    assert.equal(await drawing.locator('svg rect').count(),count);
    assert(await drawing.getByRole('img',{name:/\S/}).isVisible());
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    return drawing.ariaSnapshot();
  }
  async function submit(value) {
    await answer.fill(value);
    assert.equal((await note.textContent()).trim(),'');
    assert(!await transfer.isVisible());
    if (touch) await lesson.locator('.at-main').tap();
    else await answer.press('Enter');
    const feedback = (await note.innerText()).trim();
    assert(feedback && await note.isVisible(),'No feedback for '+value);
    return feedback;
  }
  async function wrong(value,result,reason) {
    const message = await submit(value);
    assert.doesNotMatch(message,/Верно/);
    if (reason) assert.match(message,reason);
    await unsolved(result);
    return message;
  }
  async function next(result,count) {
    await stage('cut',24);
    await activate(transfer);
    assert.equal(await answer.inputValue(),'');
    assert.equal((await note.textContent()).trim(),'');
    assert(await lesson.evaluate(el=>el.contains(document.activeElement)),'Focus lost after changing task');
    await stage('whole',count);
    await unsolved(result);
  }
  try {
    await page.goto(origin+'/#5-6');
    await panel.waitFor();
    assert.equal(await panel.locator('input').count(),1);
    assert(await lesson.getByRole('textbox',{name:/\S/}).isVisible());
    assert.equal(await note.getAttribute('role'),'status');
    assert.equal(await answer.inputValue(),'');
    const whole = await stage('whole',10);
    await unsolved(first);
    await capture('start');
    await activate(toggle);
    const split = await stage('split',24);
    assert.notEqual(split,whole);
    await unsolved(first);
    await capture('split');
    if (!touch) {
      await page.keyboard.press('Tab');
      assert(await answer.evaluate(el=>el===document.activeElement),'Tab from ribbon to answer');
    }
    const hint = await wrong('11/12',first,/сумму/);
    await capture('mistake');
    const why=lesson.locator('.at-why summary');
    await activate(why);
    assert.match(await lesson.locator('.at-why p').innerText(),/4, 8, 12.*6, 12/);
    await unsolved(first);
    await activate(why);
    const terraceLink=async()=>{
      await activate(page.locator('#home-title'));
      const openTerrace=page.locator('#laboratoriya a[href="#7-9"]');
      await openTerrace.waitFor();
      await activate(openTerrace);
      await page.locator('#atlas-part-7-9 article').waitFor();
    };
    await terraceLink();
    assert(!await panel.isVisible());
    await activate(page.locator('#atlas-tab-5-6'));
    assert.equal(await answer.inputValue(),'11/12');
    assert.equal((await note.innerText()).trim(),hint);
    assert.equal(await stage('split',24),split);
    await activate(toggle);
    assert.notEqual(await stage('cut',24),split);
    await unsolved(first);
    await capture('cut');
    const cutAligned=async(kept,cut)=>{
      assert.equal(await drawing.locator('.at-tape').count(),kept);
      assert.equal(await drawing.locator('.at-gap').count(),cut);
      assert.equal(await drawing.locator('.at-offcut').count(),cut);
      const coords=selector=>drawing.locator(selector).evaluateAll(rects=>rects.map(r=>r.getAttribute('x')));
      assert.deepEqual(await coords('.at-offcut'),await coords('.at-gap'));
    };
    await cutAligned(7,2);
    await wrong('8/12',first,/сколько ты снял/i);
    await activate(toggle);
    assert.equal(await stage('whole',10),whole);
    await wrong('1/0',first,/н[оу]л|знаменател/i);
    const before = await wrong('3/4',first);
    assert.notEqual(await wrong('8/12',first),before);
    assert.match(await submit('14/24'),/Верно/);
    await capture('correct');
    await next(second,7);
    await capture('transfer');
    await wrong('7/12',second);
    await activate(toggle);
    await activate(why);
    assert.match(await lesson.locator('.at-why p').innerText(),/3, 6, 9, 12/);
    await activate(toggle);
    await cutAligned(5,3);
    await unsolved(second);
    await capture('second-cut');
    assert.match(await submit('10/24'),/Верно/);
    await next(first,10);
    assert.match(await submit('7/12'),/Верно/);
    await terraceLink();
    const terrace=page.locator('#atlas-part-7-9 article');
    const plan=terrace.locator('.at-plan');
    const dimensions=terrace.locator('.at-toggle');
    const again=terrace.locator('.at-transfer');
    const square=async(value,hint,right=false)=>{
      const field=terrace.locator('input');
      await field.fill(value);
      await activate(terrace.locator('.at-main'));
      assert.match(await terrace.locator('.at-note').innerText(),hint);
      assert.equal(await again.isVisible(),right);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    };
    await square('4',/одной клетки/);
    await square('36',/периметр/);
    await activate(dimensions);
    assert.match(await plan.getAttribute('aria-label'),/12 м на 6 м/);
    assert.doesNotMatch(await terrace.innerText(),/72/);
    await square('18',/18 клеток/);
    await square('71.999999999999999',/дробн/);
    await square('72 м²',/Верно/,true);
    await activate(again);
    assert.equal(await terrace.locator('input').inputValue(),'');
    assert.match(await plan.getAttribute('aria-label'),/5 на 4.*3 м/);
    await square('54',/края/);
    await square('60',/одну сторону/);
    await activate(dimensions);
    assert.match(await plan.getAttribute('aria-label'),/15 м на 12 м/);
    assert.doesNotMatch(await terrace.innerText(),/180/);
    await square('180,0',/Верно/,true);
    await activate(again);
    assert.match(await plan.getAttribute('aria-label'),/6 на 3.*2 м/);
    await square('72',/Верно/,true);
    if (width===320) {
      await page.setViewportSize({width,height:256});
      for (const [id,text] of [['5-6','7/12'],['7-9','72']]) {
        if(id==='7-9')await terraceLink();else await activate(page.locator('#atlas-tab-'+id));
        const current=page.locator('#atlas-part-'+id);
        const field=current.locator('input');
        await field.fill(text);
        await field.press('Enter');
        await page.waitForFunction(id=>['input','.at-note'].every(sel=>{
          const rect=document.querySelector('#atlas-part-'+id+' '+sel).getBoundingClientRect();
          return rect.top>=0 && rect.bottom<=innerHeight+1;
        }),id);
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS first lesson',width,touch?'touch':'keyboard');
  } finally { await page.close(); }
}

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const size of [[320,640],[360,640],[768,850],[1280,850]]) await check(browser,...size);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
