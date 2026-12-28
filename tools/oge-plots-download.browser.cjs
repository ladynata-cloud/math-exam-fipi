'use strict';
// Work entirely inside the delivered archive. A root-relative file:// URL
// must not be mistaken for a successful request to the original site.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oge-plots-offline-'));
const zip = path.resolve(__dirname, '../downloads/trainers/oge-1-5-trainers/oge-1-5-trainers-package.zip');
const base = pathToFileURL(dir + path.sep).href;
async function test(browser, width) {
  const ctx = await browser.newContext({viewport:{width,height:800}, isMobile:width<500,
    hasTouch:width<500, locale:'ru-RU', offline:true, serviceWorkers:'block'});
  ctx.setDefaultTimeout(5500);
  try {
    const failures=[];
    ctx.on('request', r=>{if (!r.url().startsWith(base) && !/^(data|blob):/.test(r.url())) failures.push(r.url());});
    ctx.on('requestfailed', r=>failures.push([r.url(),r.failure()?.errorText]));
    ctx.on('page', page=>page.on('pageerror', e=>failures.push(e.message)));
    const page=await ctx.newPage();
    await page.goto(base+'index.html');
    await page.waitForURL(base+'practice-1-5-map.html');
    await page.goto(base+'oge-1-5-trainers.html');
    const cards=await page.locator('a.card').evaluateAll(links=>links.map(a=>a.href));
    assert.equal(new Set(cards).size,12);
    for (const url of cards) {
      assert.ok(url.startsWith(base),url);
      await page.goto(url);
      assert.ok(await page.locator('body').innerText());
      if (/-(apartments|land-plots|paper-sheets|roads-grid|roads-schema|stoves|tariffs)\.html/.test(url))
        await page.waitForFunction(()=>document.querySelectorAll('.pv-task-stream>.pv-question').length===5);
      if (url.endsWith('-tires.html')) await page.waitForSelector('#tvl-task-stream>.step-section');
    }
    await page.goto(base+'practice-1-5-map.html');
    await page.click('[data-diagnostic=true]');
    await page.click('#start-btn');
    const answers=['16','10','123','2','96','6','670','4','2040','600'];
    for (const [i,v] of answers.entries()) {
      assert.equal(await page.innerText('#current-num'),String(i+1));
      if (i===3) await page.selectOption('#answer-control',v);
      else await page.fill('#answer-control',v);
      await page.click(i===9?'#finish-btn':'#next-btn');
    }
    assert.equal(await page.innerText('#score-val'),'9');
    assert.equal(await page.locator('#topic-results h4').first().innerText(),'Квартиры');
    await page.click('#review-btn');
    assert.match(await page.innerText('#correction-hint'),/13,2 м²/);
    const [exercise]=await Promise.all([ctx.waitForEvent('page'),page.click('#review-box a[href*="practice=packages"]')]);
    await exercise.waitForLoadState();
    assert.equal(exercise.url(),base+'oge-basics/rounding.html?practice=packages');
    const question=await exercise.innerText('#practicePrompt');
    const [litres,capacity]=question.match(/\d+/g).map(Number);
    const answer=Math.ceil(litres/capacity);
    for (const attempt of [answer-1,answer]) {
      await exercise.fill('#practiceAnswer input',String(attempt));
      await exercise.click('#checkTask');
      await exercise.waitForSelector(attempt===answer?'#practiceFeedback.good':'#practiceFeedback.bad');
    }
    await exercise.close();
    await page.fill('#correction-answer','7');
    await page.click('#correction-form button');
    assert.match(await page.innerText('#correction-status'),/Исправлено с подсказкой/);
    await page.click('#back-results');
    assert.equal(await page.innerText('#score-val'),'9');
    await page.reload();
    await page.click('#resume-btn');
    assert.equal(await page.innerText('#score-val'),'9');
    assert.deepEqual(failures,[]);
    console.log('OFFLINE_PLOTS_OK',width,'12 lessons, corrected packs, retained 9/10, no missing requests');
  } finally {await ctx.close();}
}
(async()=>{
  execFileSync('unzip',['-q',zip,'-d',dir]);
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try { for(const width of [360,1366]) await test(browser,width); }
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>fs.rmSync(dir,{recursive:true,force:true}));
