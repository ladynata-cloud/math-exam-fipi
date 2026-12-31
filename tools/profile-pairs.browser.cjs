'use strict';
// Node + Playwright. LIVE=1 (or --live) exercises the public site with synthetic drafts.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const {tasks} = require('../assets/profile-workshops/pair/content.js');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const live = process.env.LIVE === '1' || process.argv.includes('--live');
const out = process.env.ARTIFACT_DIR;
const numbers = [19,18,14,17];
const marker = 'PairDraftTest';
const note = (n,i) => '<b>' + marker + '-' + n + '-' + i + '</b>';
const stage = i => i === 0 ? 'pair-a' : 'pair-b';
const url = (n,s) => origin + '/?ege=' + n + '&proof=' + s + '#10-11';
if (out) fs.mkdirSync(out, {recursive:true});

async function run(browser,width,height) {
  const mobile = width < 760;
  const page = await browser.newPage({viewport:{width,height}, isMobile:mobile,
    hasTouch:mobile, serviceWorkers:'block', reducedMotion:'reduce'});
  page.setDefaultTimeout(live ? 30000 : 8000);
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  await page.route('**/*',route => {
    const request = route.request();
    const u = new URL(request.url());
    if (u.href.includes(marker) || request.postData()?.includes(marker)) {
      errors.push('Draft in request');
      return route.abort();
    }
    if (u.origin !== origin) return route.abort();
    if (live) return route.continue();
    const file = path.resolve(root, '.' + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
      errors.push(u.pathname);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  const q = s => page.locator('#atlas-part-10-11 .pw ' + s);
  const step = q('.ab-form input[name=step]');
  const result = q('.ab-form input[name=result]');
  const draft = q('.ab-form textarea');
  const feedback = q('.ab-feedback[role=status]');
  const save = q('.pq-save button');
  const model = q('.ab-model');
  const activate = el => mobile ? el.tap() : el.press('Enter');
  const next = i => q('.ab-switch a[data-practice][href*="proof=' + stage(i) + '"]');
  const stored = () => page.evaluate(() => Object.keys(sessionStorage).filter(k=>k.startsWith('mathexam:proof:')));
  const ready = async (n,s) => {
    await q('[data-stage="' + s + '"]').waitFor();
    const u = new URL(page.url());
    assert.equal(u.hash,'#10-11');
    assert.equal(u.searchParams.get('ege'),String(n));
    assert.equal(u.searchParams.get('proof'),s);
  };
  const direct = async (n,s) => {
    const response = await page.goto(url(n,s),{waitUntil:'domcontentloaded'});
    assert(response.ok(),url(n,s));
    await ready(n,s);
  };
  const capture = async name => {
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      name + ' overflows at ' + width);
    if (out) await page.screenshot({path:path.join(out,name + '-' + width + '.png'),animations:'disabled'});
  };
  const submit = async (first,last) => {
    await step.fill(first);
    await result.fill(last);
    await activate(q('.ab-check'));
  };
  const match = async ok => {
    await feedback.waitFor();
    assert.equal(await q('.ab-feedback.ab-match').count(),Number(ok),await feedback.innerText());
    assert.doesNotMatch(await feedback.innerText(),/задача решена|доказательство верно|зачтено/i);
  };

  // Enter from the lesson, switch in-place, walk both directions in history.
  async function navigate(n,s) {
    await direct(n,s);
    const entry = i => q('.ab-entry a[href*="proof=' + stage(i) + '"]');
    for (const i of [0,1]) assert.equal(await entry(i).evaluate(a=>a.href),url(n,stage(i)));
    if (n===14 && width===1280 && s==='try') {
      await entry(0).focus();
      await page.setViewportSize({width:320,height:568});
      await q('.pw-plan[aria-expanded=true]').waitFor();
      assert(await entry(0).evaluate(a=>a===document.activeElement));
      await q('.pw-plan').press('Enter');
      await q('.pw-plan[aria-expanded=false]').waitFor();
      await page.setViewportSize({width,height});
    }
    if (s === 'solve') await q('textarea').fill(note(n,s));
    await entry(0).press('Enter');
    await ready(n,stage(0));
    assert.equal(await draft.inputValue(),'');
    await step.fill('103');
    await draft.fill(note(n,0));
    await next(1).press('Enter');
    await ready(n,stage(1));
    assert.equal(await step.inputValue(),'');
    assert.equal(await draft.inputValue(),'');
    await draft.fill(note(n,1));
    await page.goBack();
    await ready(n,stage(0));
    assert.equal(await step.inputValue(),'103');
    assert.equal(await draft.inputValue(),note(n,0));
    await page.goForward();
    await ready(n,stage(1));
    assert.equal(await draft.inputValue(),note(n,1));
    await q('.ab-back').press('Enter');
    await ready(n,s);
    if (s === 'solve') assert.equal(await q('textarea').inputValue(),note(n,s));
    assert.deepEqual(await stored(),[]);
  }

  async function interact(n,i) {
    const image = model.locator(n === 19 ? '.deck' : '.drawing');
    const before = await image.innerHTML();
    if (n === 19) {
      const cards = model.locator('.deck button');
      for (const value of i ? [1,3] : [2,12]) await activate(cards.nth(value-1));
      assert.equal(await model.locator('.conflict').count(),2);
    } else if (n === 14) {
      const mark = image.locator(i ? '[data-right="A B1 C1"]' : '[data-right="A D C1"]');
      assert.equal(await mark.count(),0);
      await activate(model.locator('.group button').nth(1));
      assert.equal(await mark.count(),1);
    } else {
      const slider = model.locator('input[type=range]');
      await slider.press('End');
      if (n === 18) {
        // Exactly at the boundary, the right endpoint is included in A and excluded in B.
        const level = i ? 6 : 7;
        await slider.press('Home');
        for (let k=0;k<level*2-1;k++) await slider.press('ArrowRight');
        assert.equal(await image.locator('[data-root]').count(),2);
        await activate(model.locator('[data-delta="0.5"]'));
        assert.equal(await slider.inputValue(),String(level));
        assert.equal(await image.locator('[data-root]').count(),i ? 1 : 2);
        await activate(model.locator('[data-delta="0.5"]'));
        assert.equal(await image.locator('[data-root]').count(),1);
        await activate(model.locator('[data-delta="-0.5"]'));
        assert.equal(await slider.inputValue(),String(level));
      } else {
        assert.notEqual(await image.innerHTML(),before);
        await activate(model.locator('.group button').nth(2));
        assert.equal(await image.locator('polygon').count(),1);
      }
    }
    assert.notEqual(await image.innerHTML(),before);
    assert.equal(await q('.ab-feedback.ab-match').count(),0);
    await model.evaluate(el=>el.scrollIntoView({block:'center'}));
  }

  async function exercise(n,i) {
    const key = n + '-' + stage(i);
    const task = tasks[n][i];
    const [first,last] = task.fields;
    await direct(n,stage(i));
    assert.equal(await q('.ab-root').count(),1);
    assert.equal(await q('.ab-back').evaluate(a=>a.href),url(n,'try'));
    assert.equal((await q('.ab-stem').innerText()).trim(),task.problem);
    assert.equal(await step.inputValue(),'');
    assert.equal(await result.inputValue(),'');
    assert.equal(await draft.inputValue(),'');
    assert.equal(await q('.ab-proof[open]').count(),0);
    const start = await q('.ab-root').innerText();
    for (const hidden of [task.proof[0],task.proof.at(-1),task.hints[0],task.followHints[0]])
      assert(!start.includes(hidden),key + ' premature help');
    await capture(key + '-start');
    await interact(n,i);
    await capture(key + '-model');
    await draft.fill(note(n,i));
    await submit(first.wrong,'');
    await match(false);
    assert((await feedback.innerText()).includes(first.feedback),key+' first value alone');
    assert.equal(await q('.ab-history').textContent(),'');
    for (const j of [0,1]) {
      await submit(j ? first.answer : first.wrong,j ? last.wrong : last.answer);
      await match(false);
      assert((await feedback.innerText()).includes(task.fields[j].feedback),key + ' feedback ' + j);
      await capture(key + '-error-' + j);
      await activate(q('button.ab-hint'));
      const hints = await q('.ab-hints').innerText();
      assert(hints.includes((j ? task.followHints : task.hints)[0]),key + ' hint ' + j);
      if (j) assert(!hints.includes(task.hints[0]),key + ' obsolete hint');
      assert.equal(await q('.ab-proof[open]').count(),0);
      await capture(key + '-hint-' + j);
    }
    if (n === 18) {
      await submit(first.answer,'a='+last.answer);
      await match(false);
      assert.match(await feedback.innerText(),/принадлежит/);
      await submit(first.answer,'a ∈ '+last.answer);
      await match(true);
      await submit(first.answer,i ? '[6;11)' : '(3;7)');
      await match(false);
      await submit(first.answer,i ? '11 >= a >= 6' : '3 < a ≤ 7');
      await match(true);
    }
    if (n === 14 && !i) {
      for (const x of ['0/0','0,60000001']) { await submit(first.answer,x); await match(false); }
      for (const x of ['0,60','6/10']) { await submit(first.answer,x); await match(true); }
    }
    await submit(first.answer,last.answer);
    await match(true);
    assert.equal(await draft.inputValue(),note(n,i));
    assert((await q('.ab-history').textContent()).trim(),key + ' first attempt empty');
    assert.equal(await q('.ab-proof[open]').count(),0);
    await q('.ab-proof > summary').press('Enter');
    await q('.ab-proof[open]').waitFor();
    const proof = await q('.ab-proof').innerText();
    for (const line of task.proof) assert(proof.includes(line),key + ' missing proof');
    assert.equal(await q('.ab-root b').filter({hasText:marker}).count(),0);
    assert.deepEqual(await stored(),[]);
  }

  async function storage() {
    const n = 18;
    await direct(n,stage(0));
    await draft.fill(note(n,0));
    await step.fill('5');
    await save.click();
    assert.equal((await stored()).length,1);
    await activate(next(1));
    await ready(n,stage(1));
    assert.equal(await draft.inputValue(),'');
    await draft.fill(note(n,1));
    await save.click();
    assert.equal((await stored()).length,2);
    await page.reload();
    await ready(n,stage(1));
    assert.equal(await draft.inputValue(),note(n,1));
    assert.equal(await step.inputValue(),'');
    await save.click();
    await activate(next(0));
    await ready(n,stage(0));
    assert.equal(await draft.inputValue(),note(n,0));
    assert.equal(await step.inputValue(),'5');
    await save.click();
    assert.deepEqual(await stored(),[]);
    await page.reload();
    await ready(n,stage(0));
    assert.equal(await draft.inputValue(),'');
    await page.addInitScript(() => Object.defineProperty(window,'sessionStorage',{
      get(){throw new Error('Storage unavailable');}
    }));
    await direct(n,stage(1));
    assert.match(await q('.pq-save small').innerText(),/не разрешает/);
    await submit('2','[6;11]');
    await match(true);
  }

  try {
    for (const n of numbers) {
      await navigate(n,'try');
      for (const i of [0,1]) await exercise(n,i);
    }
    await navigate(19,'solve');
    await storage();
    assert.deepEqual(errors,[]);
    console.log('PASS profile pairs',width,live ? 'live' : 'local');
  } finally {await page.close();}
}

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const [w,h] of [[320,568],[390,844],[1280,820]]) await run(browser,w,h);
  } finally {await browser.close();}
})().catch(error=>{console.error(error); process.exitCode=1;});
