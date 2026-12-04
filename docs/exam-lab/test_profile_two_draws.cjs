'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const file = process.argv[2] || path.join(__dirname, 'profile-two-draws.html');
const url = pathToFileURL(file).href;
const html = fs.readFileSync(file, 'utf8');
const cases = JSON.parse(html.match(/<script type="application\/json" id="cases">([\s\S]*?)<\/script>/)[1]);
const keys = {
  bag: [9,10,1,4], replace:[21,25,2,5], parts:[7,10,2,4],
  tickets:[2,5,3,4], 'tickets-back':[9,25,4,5]
};

function verifyMath(c) {
  // Enumerate ordered selections of individual labelled objects, allowing repeats only on return.
  let total = 0, hits = 0, afterFirstBad = 0, bothBad = 0;
  for (let first = 0; first < c.n; first++) {
    for (let second = 0; second < c.n; second++) {
      if (!c.back && first === second) continue;
      total++;
      if (first < c.g || second < c.g) hits++;
      if (first === c.g) {
        afterFirstBad++;
        if (second >= c.g) bothBad++;
      }
    }
  }
  const [n,d,bad,left] = keys[c.id];
  assert.equal(hits * d,total * n);
  assert.equal(bothBad,bad);
  assert.equal(afterFirstBad,left);
}
async function answer(page, value) {
  await page.locator('#idea').fill('Я рассматриваю несовместимые исходы.');
  await page.locator('#num').fill(String(value[0]));
  await page.locator('#den').fill(String(value[1]));
  await page.locator('#den').press('Enter');
}
async function reason(page, a, b) {
  await page.locator('#next').fill(String(a));
  await page.locator('#total').fill(String(b));
  await page.locator('#total').press('Enter');
}

(async()=>{
  cases.forEach(verifyMath);
  const browser = await chromium.launch({headless:true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath:process.env.CHROMIUM_EXECUTABLE_PATH} : {})});
  try {
    for (const width of [320, 390, 1280]) {
      const ctx = await browser.newContext({viewport:{width,height:840},offline:true});
      const page = await ctx.newPage();
      const errors = [],requests = [];
      page.on('pageerror', e=>errors.push(e.message));
      page.on('request', r=>{if (!r.isNavigationRequest()) requests.push(r.url())});
      for (const c of cases) {
        await page.goto(url+'#'+c.id);
        assert.equal(await page.locator('h1').innerText(),c.title);
        assert.equal(await page.locator('.math').count(),0);
        const [n,d,a,b] = keys[c.id];
        await answer(page,[n,0]);
        assert.match(await page.locator('#feedback').innerText(),/Знаменатель/);
        await answer(page,[2*n,2*d]);
        await reason(page,a,b);
        assert.match(await page.locator('#result').innerText(),/с первой попытки без подсказки/);
        assert.equal(await page.locator('.math .frac').count(),3);
        await page.locator('#continue').click();
        assert.equal(await page.locator('#rows section').count(),1,'deep links open one isolated task');
        assert.equal(await page.locator('#rows .frac').count(),1);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      }
      if(cases.some(c=>c.id==='bag')){
        await page.goto(url);
        await page.locator('#idea').fill('Считаю пары.');
        await page.locator('#notation').click();
        for(const [input,msg] of [['0,84','с первым предметом'],['0,1','Какое событие'],['0,6','оба жетона красные'],['1,2','между нулём'],['0,9xx','например']]){
          await page.locator('#dec').fill(input);await page.locator('#dec').press('Enter');
          assert.ok((await page.locator('#feedback').innerText()).includes(msg),input);
        }
        await page.locator('#model').click();
        await page.locator('.draw').first().click();
        assert.equal(await page.locator('.rack .empty').count(),1);
        assert.equal(await page.locator('#putBack').count(),0);
        await page.locator('#dec').fill(',90');await page.locator('#dec').press('Enter');
        await reason(page,2,5);await reason(page,1,4);
        assert.match(await page.locator('#result').innerText(),/после исправления/);
        await page.locator('#continue').click();
        if(cases.some(c=>c.id==='replace')){
          await answer(page,[9,10]);await page.locator('#model').click();await page.locator('.draw').first().click();
          await page.locator('#putBack').click();assert.equal(await page.locator('#modelArea .empty').count(),0);
          await answer(page,[21,25]);await reason(page,2,5);await page.locator('#continue').click();
          await page.locator('#idea').fill('Пока не знаю');await page.locator('#stuck').click();
          await answer(page,[7,10]);await reason(page,2,4);await page.locator('#continue').click();
          assert.equal(await page.locator('#rows section').count(),3);
          assert.match(await page.locator('#rows section').last().innerText(),/Пока не знаю/);
        }
      }
      assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
      console.log('PASS',width,cases.length,'direct routes, layout and offline controls');
      await ctx.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
