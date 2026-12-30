'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const ratios = '/learning/grade6-ratios-proportions.html';
const words = '/trainers/percent-proportion-word-problems-6.html';
const support = '/trainers/proportions-percent-route-6.html';
const ege = '/ege-baza/path/index.html#lesson=practice-percent-reverse';

async function wordsRoute(page, fromOge) {
  if (fromOge) {
    await page.goto(origin + '/trainers/oge-course/');
    await page.locator('[data-oge-foundation=percent] a[href="' + words + '"]').click();
  } else {
    await page.goto(origin + words);
  }
  await page.locator('#value').fill('240');
  await page.locator('#form button[type=submit]').click();
  const step = await page.locator('.steplabel').innerText();
  assert.match(step, /Шаг 2/);
  const condition = await page.locator('.problem').innerText();
  assert.equal(await page.locator('#value').inputValue(), '');
  await page.locator('#value').fill('35');
  await page.locator('#repeat-basics').click();
  await page.waitForURL(origin + support + '?from=word-problems' + (fromOge ? '-oge' : ''));
  await page.locator('#next').click();
  assert.match(await page.locator('#app h1').innerText(), /часть|целое/i);
  await page.getByRole('link', {name:'К своей задаче на проценты'}).click();
  assert.equal(await page.locator('#value').inputValue(), '35');
  assert.equal(await page.locator('.steplabel').innerText(), step);
  assert.equal(await page.locator('.problem').innerText(), condition);
  assert.equal(await page.locator('#return-to-oge').isVisible(), fromOge);
  await page.locator('#value').fill('25');
  await page.locator('#form button[type=submit]').click();
  assert.match(await page.locator('.steplabel').innerText(), /Шаг 3/);
  if (fromOge) {
    await page.locator('#return-to-oge').click();
    assert.equal(new URL(page.url()).pathname, '/trainers/oge-course/');
    assert.equal(await page.locator('#math-literacy-title').isVisible(), true);
  }
}

async function ratioRoute(page) {
  await page.goto(origin + ratios);
  await page.locator('a[href="grade6-percent-proportions/"]').click();
  const label = page.locator('#returnToTopic');
  assert.equal(await label.getAttribute('href'), ratios);
  await page.getByRole('link', {name:'Самостоятельно', exact:true}).click();
  assert.equal(new URL(page.url()).search, '?from=ratios');
  await page.getByRole('link', {name:'По шагам', exact:true}).click();
  assert.equal(new URL(page.url()).search, '?from=ratios');
  assert.equal(await label.getAttribute('href'), ratios);
  await label.click();
  assert.equal(page.url(), origin + ratios);
}

async function planRoute(page) {
  const plan = origin + '/#learning-journey';
  await page.goto(plan);
  await page.selectOption('#sj-goal','foundations');
  await page.selectOption('#sj-topic','percent');
  const probe = page.locator('#sj-probe');
  const details = probe.locator('xpath=ancestor::details[1]');
  if (await details.count() && !(await details.evaluate(node => node.open))) {
    await details.locator('summary').click();
  }
  await probe.locator('input[name=sj-q0][value="1"]').check();
  await probe.locator('input[name=sj-q1][value="0"]').check();
  await probe.locator('button[type=submit]').click();
  const suggestion = page.locator('#sj-result a');
  assert.equal(await suggestion.count(), 1);
  assert.equal(await suggestion.getAttribute('href'), ege);
  await suggestion.click();
  assert.equal(page.url(), origin + ege);
  const back = page.locator('#mx-school-return a[href="/#learning-journey"]');
  await back.click();
  assert.equal(page.url(), plan);
  // The static select is empty until the deferred planner builds its options.
  await page.locator('#sj-topic option[value="percent"]').waitFor({state:'attached'});
  assert.equal(await page.locator('#sj-goal').inputValue(), 'foundations');
  assert.equal(await page.locator('#sj-topic').inputValue(), 'percent');
}

async function main() {
  const browser = await chromium.launch();
  try {
    for (const width of [360, 1280]) {
      for (const check of [p => wordsRoute(p,true), p => wordsRoute(p,false), ratioRoute, planRoute]) {
        const context = await browser.newContext({ viewport:{width,height:900}, serviceWorkers:'block' });
        await context.route('**/*', route => {
          const url = new URL(route.request().url());
          const pathname = decodeURIComponent(url.pathname);
          const file = path.resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
          if (url.origin !== origin || !file.startsWith(root + path.sep) ||
              !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.abort();
          return route.fulfill({path:file});
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        try {
          await check(page);
          assert.deepEqual(errors, []);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
          console.log('PASS', width, page.url());
        } finally { await context.close(); }
      }
    }
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
