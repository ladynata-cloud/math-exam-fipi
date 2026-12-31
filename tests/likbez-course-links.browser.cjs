'use strict';
// Run with Playwright. Serve only repository files, including the actual embedded trainers.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';

(async () => {
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:{width:390,height:700}});
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      const file = path.join(root, url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.fulfill({status:404});
      return route.fulfill({path:file});
    });
    const go = async url => { await page.goto(origin+url); };
    const visible = selector => page.locator(selector).first().waitFor({state:'visible'});
    async function open(trap, dest, from) {
      const link = page.locator('[data-arithmetic="'+trap+'"]:visible').first();
      await link.waitFor({state:'visible'});
      const url = new URL(await link.getAttribute('href'));
      assert.equal(url.pathname,'/trainers/'+dest+'-trainer.html');
      assert.equal(url.searchParams.get('from'),from);
      assert.equal(url.searchParams.get('count'),'5');
      assert.equal(url.searchParams.get('trap'),trap);
      await link.click();
      const frame = page.frameLocator('iframe[name="likbez-lesson"]');
      await frame.locator('body').waitFor({state:'visible'});
      await page.waitForFunction(() => document.querySelector('iframe[name="likbez-lesson"]')?.contentWindow.Likbez?.lesson);
      assert.equal(await frame.locator('body').evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), true);
      return frame;
    }
    async function close() {
      await page.frameLocator('iframe[name="likbez-lesson"]').locator('#back').click();
      await page.locator('iframe[name="likbez-lesson"]').waitFor({state:'detached'});
    }
    async function wrong(field, value) {
      await page.fill(field,value);
      await page.press(field,'Enter');
    }
    for (const [url, selector] of [['/#schet','#schet .related-reading'],['/trainers/oge-basics/','.map-hero .lead']]) {
      await go(url);
      await visible(selector+' a[href^="/likbez/?from="]');
    }
    const six = '/trainers/oge-task6-fractions.html';
    await go(six+'?irrelevant=do-not-share');
    await page.locator('#task6-credit').waitFor({state:'attached'});
    await wrong('#ans','');
    assert.equal(await page.locator('[data-arithmetic]').count(),0);
    await wrong('#ans','1/10');
    const frame = await open('lcm-denom','obyknovennye-drobi',six);
    // An untrusted message from the host cannot terminate practice.
    await page.evaluate(() => window.postMessage({type:'mathexam-likbez-return'},location.origin));
    await frame.locator('#back').click();
    await page.locator('iframe[name="likbez-lesson"]').waitFor({state:'detached'});
    assert.equal(await page.inputValue('#ans'),'1/10');
    await wrong('#ans','0,62');
    await visible('#task6-advice [data-arithmetic="minus-minus"]');
    await wrong('#ans','-0,62');
    assert.match(await page.innerText('#mark'),/с помощью/);
    assert.equal(await page.locator('[data-arithmetic]').count(),0);
    await go(six+'?board=1');
    await wrong('#ans','1/10');
    assert.equal(await page.locator('[data-arithmetic]').count(),0);

    const eight = '/trainers/oge-task8-powers-roots.html';
    await go(eight);
    await wrong('#marGrid .mtask:not([hidden]) input.ans','-64');
    await open('powers','otricatelnye-chisla',eight);
    await close();
    const field = '#marGrid .mtask:not([hidden]) input.ans';
    assert.equal(await page.inputValue(field),'-64');
    await wrong(field,'64');
    assert.equal(await page.locator('[data-arithmetic]').count(),0);
    console.log('OK OGE 6/8');
    for (const base of ['/oge/', '/trainers/oge-course/']) {
      await go(base);
      await visible('#math-literacy a[href^="/likbez/"]');
      await visible('#math-literacy a[href="/likbez/oge.html"]');
      await wrong('[data-oge-foundation="division"] .qp-answer','10');
      await open('trial-digit','delenie-ugolkom',base);
      await close();
      assert.equal(await page.inputValue('[data-oge-foundation="division"] .qp-answer'),'10');
    }
    console.log('OK OGE course');
    for (const [id, trap, trainer] of [
      ['v5f-multiply-column','zero-multiplier','umnozhenie-stolbikom'],
      ['v5f-division-column','zero-mid','delenie-ugolkom'],
      ['v5f-natural-multiply','heavy-nodes','tablica-umnozheniya'],
      ['v6f-fraction-add','lcm-denom','obyknovennye-drobi'],
      ['v6f-fraction-cancel','cancel','obyknovennye-drobi'],
      ['v6f-subtract-negative','brackets','otricatelnye-chisla']
    ]) {
      const lesson = '/school/index.html?course=vilenkin'+id[1]+'#lesson/'+id;
      await go(lesson);
      await visible('#answer');
      const question = await page.innerText('#task-panel .question');
      await wrong('#answer','999');
      const drill = await open(trap,trainer,lesson);
      if (trap === 'heavy-nodes') {
        for (let i=0;i<5;i++) {
          const expression = await drill.locator('#arena .formula').innerText();
          const [a,b] = expression.match(/\d+/g).map(Number);
          for (const answer of [a*b,b,a]) {
            for (const key of String(answer)) await drill.locator('[data-key="'+key+'"]').click();
            await drill.locator('[data-key="ok"]').click();
          }
          await drill.locator('#next').click();
        }
        await drill.locator('#return').click();
        await page.locator('iframe[name="likbez-lesson"]').waitFor({state:'detached'});
        const result = await page.evaluate(() => JSON.parse(localStorage.getItem('mathexam_likbez_v1')).skills.mult_table);
        assert.deepEqual([result.correct,result.total,result.status],[5,5,'mastered']);
      } else await close();
      assert.equal(await page.inputValue('#answer'),'999');
      assert.equal(await page.innerText('#task-panel .question'),question);
      assert.equal(page.url(),origin+lesson);
    }
    console.log('OK annual courses');
    const basic = '/ege-baza/path/index.html#lesson=practice-decimal-division';
    await go(basic);
    await wrong('#answer','12345');
    await open('decimal-shift','delenie-ugolkom',basic);
    await close();
    assert.equal(await page.inputValue('#answer'),'12345');

    const profile = '/ege-profil/start/index.html#practice/prob-count/independent';
    await go(profile);
    await wrong('#answer','0,99');
    await open('decimal-tail','delenie-ugolkom',profile);
    await close();
    assert.equal(await page.inputValue('#answer'),'0,99');
    assert.deepEqual(errors,[]);
    for (const base of ['/ege-baza/','/ege-profil/','/courses/','/foundations/']) {
      await go(base);
      await visible('a[href^="/likbez/?from="]');
    }
    assert.deepEqual(errors,[]);
    console.log('OK basic and profile EGE, course links');
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error); process.exitCode=1;});
