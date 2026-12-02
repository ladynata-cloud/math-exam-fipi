'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const target = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const fileMode = fs.statSync(target).isFile();
const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH || undefined;
const clean = text => text.replace(/\u00a0/g, ' ').replace(/\s*\/\s*/g, '/').replace(/\s*=\s*/g, '=').replace(/\s+/g, ' ').trim();
const cases = [[0, 'zero'], [10, 'upper'], [16, 'lower'], [11, 'neither'], [80, 'later']];
const desired = new Set([0, 1, 2]);
const share = (text, a, b) => assert.match(clean(text), new RegExp('1/'+a+'='+b+'/40'), 'The earned explanation should connect unit fractions with common parts');

function startServer() {
  const server = http.createServer((req, res) => {
    const name = decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1);
    const filename = path.resolve(target, name);
    if (!filename.startsWith(target+path.sep) || !fs.existsSync(filename) || !fs.statSync(filename).isFile()) return res.writeHead(404).end();
    const type = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'}[path.extname(filename)] || 'application/octet-stream';
    res.writeHead(200, {'Content-Type':type+'; charset=utf-8'}); fs.createReadStream(filename).pipe(res);
  });
  return new Promise(resolve => server.listen(0,'127.0.0.1', () => resolve({server, url:'http://127.0.0.1:'+server.address().port+'/trainers/grade6-nok.html?task=nt-1-5'})));
}

function resultCounts(text) {
  const one = label => {
    const match = text.match(new RegExp(label+'\\s*[:—–-]?\\s*(\\d+)', 'iu'));
    assert(match, 'Missing labelled count in '+text);
    const n = Number(match[1]); assert(desired.has(n)); return n;
  };
  return [one('Самостоятельно'), one('С помощью')];
}

async function run(browser, url, width, mode, attempt, answer) {
  const context = await browser.newContext({viewport:{width,height:800},hasTouch:mode==='touch',reducedMotion:'reduce',serviceWorkers:'block',offline:fileMode});
  try {
    const page = await context.newPage(); page.setDefaultTimeout(4000);
    const external = [], errors = [];
    context.on('request', r => { const u=r.url(); if (/^https?:/.test(u) && (fileMode || new URL(u).origin!==new URL(url).origin)) external.push(u); });
    page.on('pageerror', e=>errors.push(e.message));
    const model = page.locator('#lcm-jumps');
    const form = model.locator('[data-transfer-form]'), input = form.locator('input');
    const feedback = model.locator('[data-transfer-feedback]'), tally = model.locator('[data-tally]');
    const firstRail = model.locator('[data-jump="0"]'), secondRail = model.locator('[data-jump="1"]');
    const meet = model.locator('[data-meet]'), start = model.locator('[data-transfer-start]');
    const say = async locator => clean(await locator.innerText());
    const tap = async locator => {
      assert.equal(await locator.isVisible(), true);
      if (mode==='touch') await locator.tap();
      else if (mode==='mouse') await locator.click();
      else {
        for(let n=0;n<100 && !await locator.evaluate(el=>el===document.activeElement);n++) await page.keyboard.press('Tab');
        assert(await locator.evaluate(el=>el===document.activeElement),'Control unreachable in ordinary Tab order');
        await page.keyboard.press('Enter');
      }
    };
    const submit = async value => {
      await input.fill(String(value));
      if (mode==='keyboard') await input.press('Enter');
      else {const btn=form.locator('button[type=submit], input[type=submit], button:not([type])').filter({visible:true}); assert.equal(await btn.count(),1); await tap(btn);}
    };
    const small = async () => assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1), 'Content overflows at '+width);
    const open = async () => {if (!(await model.isVisible())) await tap(page.locator('#jump-launch'));};
    const assertTally = async (a,b) => assert.deepEqual(resultCounts(await say(tally)),[a,b]);
    const visibleTransfer = async () => {
      assert(await form.isVisible(),'Free input missing on transfer');
      assert(!await firstRail.isVisible()&&!await secondRail.isVisible(),'Jump marks disclose the transfer');
      const text=await say(form);
      assert(!/(^|[^\d])40(?=[^\d]|$)/u.test(text), 'Transfer form displays the correct denominator before a try');
      assert(!/[=]\s*\d+\s*\/\s*40/.test(await say(model)), 'Visible transfer reveals the renamed fractions');
      assert(!/(^|[^\d])40(?=[^\d]|$)/u.test(await input.getAttribute('placeholder')||''));
    };
    await page.goto(url); await page.locator('#jump-launch').waitFor();
    const before = await page.evaluate(()=>window.NumberTheoryTrainer.getState());
    assert.equal(before.taskId,'nt-1-5'); assert.equal(before.answer,'');
    await open(); await small();
    assert.equal(await firstRail.isVisible(),true); assert.equal(await secondRail.isVisible(),true);
    assert.equal(await start.isVisible(),false);
    const orig = await say(model); assert.doesNotMatch(orig,/1\/12=3\/36|1\/18=2\/36/);
    for(let n=0;n<3;n++)await tap(firstRail);
    for(let n=0;n<2;n++)await tap(secondRail);
    assert.deepEqual(await model.locator('[data-jump] output').allTextContents(),['36','36']);
    await tap(meet); assert(await start.isVisible());
    const earned=await say(model); assert.match(earned,/1\/12=3\/36/); assert.match(earned,/1\/18=2\/36/);
    await assertTally(0,1);
    await tap(start); await visibleTransfer(); assert.equal(await input.inputValue(),'');
    await small();
    if (attempt==='wrong') {
      const checked=new Map();
      for(const [value,kind] of cases) {
        await submit(value); const text=await say(feedback); assert(text,'Missing feedback for '+value);
        assert.doesNotMatch(text,/(^|[^\d])40(?=[^\d]|$)/u,'Correction leaks result for '+value);
        assert(![...checked.values()].includes(text),'Identical feedback for '+kind);
        checked.set(kind,text);
        if(kind==='zero')assert.match(text,/нул|старт|начал|положительн/i);
        if(kind==='upper')assert.match(text,/8|втор|нижн/i);
        if(kind==='lower')assert.match(text,/5|перв|верхн/i);
        if(kind==='neither')assert.match(text,/обе|обо|двух|ни |5.*8|8.*5/i);
        if(kind==='later')assert.match(text,/меньш|рань|первы|первое|ближ|пропуст/i);
        await assertTally(0,1); assert(await input.isEnabled());
      }
      for(const value of ['40abc','1/0','39,9999']) {await submit(value); assert(await say(feedback)); assert(await input.isEnabled()); await assertTally(0,1);}
      await input.fill('37');
      await page.reload(); await open(); await visibleTransfer();
      assert.equal(await input.inputValue(),'37','Draft lost on reload');
    } else if(attempt==='hint') {
      await tap(model.locator('[data-transfer-hint]'));
      const text=await say(model); assert.doesNotMatch(text,/1\/5=8\/40|1\/8=5\/40/);
      await assertTally(0,1);
      await page.reload(); await open(); await visibleTransfer();
    } else {
      await page.reload(); await open(); await visibleTransfer(); await assertTally(0,1);
    }
    await submit(answer);
    const numbers=attempt==='clean'?[1,1]:[0,2];
    await assertTally(...numbers);
    const completed=await say(model);share(completed,5,8);share(completed,8,5);
    await form.dispatchEvent('submit'); await assertTally(...numbers);
    await page.reload(); await open(); await assertTally(...numbers); await small();
    const native=await page.evaluate(()=>window.NumberTheoryTrainer.getState());
    assert.deepEqual(native,before,'The supplemental exploration changed native or board state');
    assert.deepEqual(errors,[]); assert.deepEqual(external,[]);
    console.log(JSON.stringify({width,mode,attempt,answer,tally:numbers,model:[36,36],transfer:[5,8,40],reload:true,canonical_snapshot_unchanged:true}));
  } finally {await context.close();}
}

(async()=>{
  const host=fileMode?{url:pathToFileURL(target).href+'?task=nt-1-5'}:await startServer();
  const browser=await chromium.launch({executablePath});
  try {for (const row of [[320,'keyboard','clean','80/2'],[320,'keyboard','wrong','40'],[390,'touch','hint','40,00'],[1280,'mouse','clean','40']]) await run(browser,host.url,...row);}
  finally {await browser.close(); if(host.server) await new Promise(resolve=>host.server.close(resolve));}
})().catch(error=>{console.error(error.stack||error);process.exitCode=1;});
