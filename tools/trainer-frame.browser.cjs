'use strict';
// Run against the actual public assets. No external requests, saved profile or private rooms.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const {openLocal} = require('./trainer-quality/screen.cjs');
const root = path.resolve(__dirname, '..');
const trainer = 'trainers/negative-numbers-line.html';

async function series(browser, width) {
  const {page,issues} = await openLocal(browser,root,trainer);
  try {
    page.setDefaultTimeout(5000);
    await page.setViewportSize({width,height:800});
    const nav = page.locator('#mx-shell .mx-crumbs');
    await nav.waitFor({state:'visible'});
    assert.deepEqual(await nav.locator('a').evaluateAll(as=>as.map(a=>a.getAttribute('href'))),['/', '/catalog/?grade=6']);
    assert.equal(await page.locator('nav.oge-wayfinding:visible, main a.back:visible').count(),0);
    assert.equal(await page.locator('main h1').count(),1);
    assert.equal(await page.locator('#svg .pt').count(),21);
    const card = page.locator('.completion-card');
    const support = page.locator('.mx-line-support');
    const point = n => page.locator('#svg .pt').nth(n + 10);
    const answer = page.locator('#ans');
    for (let i=0; i<4; i++) {
      const {task} = await page.evaluate(()=>getBoardTrainerState());
      if (i===3) {
        await page.locator('#sol').click();
        break;
      }
      if (i===1) await page.locator('#hint').click();
      if (i===2) {
        // The existing generator always starts away from zero.
        await point(0).click();
        await point(0).click();
        assert(!await support.isVisible());
      }
      await point(task.a).click();
      await point(task.res).click();
      if (i===2) {
        await answer.press('Enter');
        assert(!await support.isVisible(), 'empty input is not an error');
        await answer.fill('99');
        await answer.press('Enter');
        assert(await support.isVisible(), 'three errors offer help');
        assert(await answer.isEditable());
      }
      await answer.fill(String(task.res));
      if (i===1) await page.locator('#check').click();
      else await answer.press('Enter');
      assert(await page.locator('.line-transfer').isVisible());
      assert(!await card.isVisible());
      await page.locator('#next').click();
    }
    assert(await card.isVisible());
    const last = () => page.evaluate(()=>JSON.parse(localStorage.getItem('mathexam.localProgress.signed.v1')));
    assert.deepEqual(await last(),[1,1,1,1,0,3],'first attempt / corrected / hint / shown / skipped / errors');
    await page.locator('#sol').click();
    assert.deepEqual(await last(),[1,1,1,1,0,3],'reopening does not change the mark');
    await card.locator('button').click();
    assert(!await card.isVisible());
    assert(!await page.locator('#hint').isVisible());
    await page.getByRole('button',{name:'Вернуть подсказки'}).click();
    assert(await page.locator('#hint').isVisible());
    for (let i=0;i<4;i++) await page.locator('#next').click();
    assert.deepEqual(await last(),[0,0,0,0,4,0]);
    assert(!await support.isVisible(),'skips alone are not mistakes');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual([...issues],[]);
  } finally { await page.context().close(); }
}

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  try {
    for (const width of [320,390,1280]) await series(browser,width);
    for (const query of ['wl=1','groupLesson=1','mode=projector','mode=class','board=1']) {
      const {page} = await openLocal(browser,root,trainer+'?'+query);
      await page.waitForLoadState('load');
      assert.equal(await page.locator('#mx-shell,.completion-card').count(),0,query);
      await page.context().close();
    }
    console.log('TRAINER_FRAME_OK 320 390 1280 + 5 classroom modes');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
