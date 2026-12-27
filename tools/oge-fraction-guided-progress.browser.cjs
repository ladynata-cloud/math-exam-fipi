'use strict';
// Run with node tools/oge-fraction-guided-progress.browser.cjs.
// Exercise only the public twelve-example series. Use a separate page for
// the legacy five-question check and keep its score independent of guidance.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(process.env.OGE_SOURCE_ROOT || path.join(__dirname, '..'));
const origin = 'https://mathexam.space';
const url = origin + '/trainers/oge-basics/fraction-common-denominator.html';
const owner = 'mathExamBasics.fraction-common-denominator.v1';

async function check(browser, width) {
  const context = await browser.newContext({
    viewport:{width, height:800}, isMobile:width < 500, hasTouch:width < 500,
    locale:'ru-RU', serviceWorkers:'block'
  });
  try {
    await context.route('**/*', route => {
      const target = new URL(route.request().url());
      const file = path.resolve(root, '.' + decodeURIComponent(target.pathname));
      if (target.origin !== origin || !file.startsWith(root + path.sep) ||
          !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.abort();
      return route.fulfill({path:file});
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    const ui = selector => page.locator(selector);
    const fg = id => ui('#fg-' + id);
    async function reload() {
      await page.reload();
      await fg('select').waitFor();
    }
    async function status(index, count) {
      const message = await ui('.fg-count').innerText();
      assert.equal(await fg('select').inputValue(), String(index - 1), message);
      assert.match(message, new RegExp('решено ' + count + '$'));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    async function enter(values) {
      for (const [id, n] of Object.entries(values)) await fg(id).fill(String(n));
      await fg('check').click();
    }
    async function first() {
      await fg('short').click();
      await enter({fast:128});
      assert.ok((await fg('feedback').innerText()).length > 0);
      await fg('help').click();
      assert.ok(await fg('hint').isVisible());
      await enter({fast:16});
      await enter({m:1, k:2});
      await enter({u:7, v:6});
      await enter({n:13});
      await status(1, 1);
      assert.match((await ui('.fg-panel').innerText()).replace(/\s+/g, ''), /13\/16/);
    }
    async function assessment() {
      return page.evaluate(key => {
        const record = JSON.parse(localStorage.getItem(key));
        const course = JSON.parse(localStorage.getItem('mathExamCourseProgress.v1')).ogeBasicsFractionCommon;
        return [record.independent, record.best, record.lastCheck, course.solved, course.total];
      }, owner);
    }
    async function reset(yes) {
      const dialog = page.waitForEvent('dialog').then(box => yes ? box.accept() : box.dismiss());
      await Promise.all([dialog, ui('#resetAll').click()]);
      await reload();
    }

    await page.goto(url);
    await fg('select').waitFor();
    const baseline = await assessment();
    await first();
    await fg('check').click();
    await status(2, 1);
    await reload();
    await status(2, 1);

    // Repeating the first guided example never adds a second completion.
    await fg('select').selectOption('0');
    await first();
    await reload();
    await status(1, 1);
    assert.match((await ui('.fg-panel').innerText()).replace(/\s+/g, ''), /13\/16/);

    // Similar examples must not become first tries on reload. 5/16 + 1/8 = 7/16.
    await fg('try').click();
    await enter({top:6, bottom:16});
    await reload();
    await enter({top:7, bottom:16});
    await status(1, 1);
    assert.match(await ui('.fg-mark').innerText(), /исправлен/);
    await reload();
    assert.match(await ui('.fg-mark').innerText(), /исправлен/);

    // Opening a guided repair does not produce independent credit.
    await fg('try').click();
    await fg('repair').click();
    await reload();
    await fg('short').click();
    await enter({fast:16});
    await enter({m:1, k:2});
    await enter({u:3, v:6});
    await enter({n:9});
    await status(1, 1);
    assert.doesNotMatch(await ui('.fg-mark').innerText(), /первой попытки/);
    assert.deepEqual(await assessment(), baseline);
    await reset(false);
    await status(1, 1);
    await reset(true);
    await status(1, 0);
    assert.deepEqual(errors, []);
    console.log('PASS fraction series at ' + width + 'px: resume, retry, guided repair, reset');
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    for (const width of [360,1366]) await check(browser, width);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode=1; });
