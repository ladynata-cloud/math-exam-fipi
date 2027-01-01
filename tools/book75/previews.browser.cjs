'use strict';
// Browser checks for the detached files produced by preview.cjs.
// The source tree, book archive, public trainers and integrity fixtures are read only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright-core');

const preview = fs.realpathSync(process.argv[2]);
const expected = [
  'percent-change.html',
  'percent-choose-question.html',
  'percent-final-checkpoint.html',
  'percent-meaning.html',
  'percent-of-number-and-whole.html',
  'proportion.html',
  'rounding-stepwise.html'
];
assert.deepEqual(fs.readdirSync(preview).sort(), expected);
const site = 'https://mathexam.invalid/';

function body(name) {
  const file = fs.realpathSync(path.join(preview, name));
  assert(file.startsWith(preview + path.sep), name);
  return fs.readFileSync(file);
}

async function pageFor(browser, width, name, suffix = '') {
  const context = await browser.newContext({
    viewport: {width, height: 760},
    locale: 'ru-RU',
    serviceWorkers: 'block'
  });
  // Keep generation reproducible. Constant randomness also exercises the
  // bounded fallback when a percentage problem cannot be made different.
  await context.addInitScript(() => { Math.random = () => 0; });
  const requests = [], errors = [];
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === new URL(site).origin && url.pathname === '/' + name) {
      return route.fulfill({contentType: 'text/html; charset=utf-8', body: body(name)});
    }
    requests.push(url.pathname);
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.name + ': ' + error.message));
  await page.goto(site + name + suffix);
  return {context, page, requests, errors};
}

async function noOverflow(page, label) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    label + ' horizontal overflow');
}

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME75
  });
  let percentages = 0, rounding = 0, restored = 0;
  try {
    for (const width of [320, 390]) {
      for (const name of expected.filter(file => file.startsWith('percent-') || file === 'proportion.html')) {
        const {context, page, errors} = await pageFor(browser, width, name);
        await noOverflow(page, width + ' ' + name);
        await page.locator('[data-go="practice"]').click();
        const prompt = await page.locator('#p-q .prompt').innerText();
        const skill = await page.locator('#p-badge').innerText();
        await page.locator('#p-sol').click();
        assert.equal(await page.locator('#s-ind').innerText(), '0');
        assert.equal(await page.locator('#s-sup').innerText(), '0');
        assert.equal(await page.locator('#s-rev').innerText(), '1');
        await page.locator('#p-next').click();
        assert.equal(await page.locator('#p-badge').innerText(), skill, name + ' changed skill');
        assert.equal(await page.locator('#p-q .prompt').innerText(), prompt, name + ' unexpected seed');
        assert.match(await page.locator('#p-fb').innerText(), /Это повтор/);
        assert(await page.locator('#p-next').isEnabled());
        await page.reload();
        await page.locator('[data-go="practice"]').click();
        assert.equal(await page.locator('#s-rev').innerText(), '1', name + ' lost progress');
        assert.deepEqual(errors, []);
        percentages++;
        await context.close();
      }

      const {context, page, errors} =
        await pageFor(browser, width, 'rounding-stepwise.html', '?place=1');
      const clickPlace = async name => page.getByRole('button', {name: new RegExp(', ' + name + '$')}).click();
      const finishSteps = async () => {
        await clickPlace('десятки');
        await clickPlace('единицы');
        await page.locator('#keep').click();
      };
      await noOverflow(page, width + ' rounding');
      assert.match(await page.locator('#prompt').innerText(), /Округли число 10 до десятков/);
      await page.locator('#hint').click();
      await finishSteps();
      await page.locator('#ans').fill('10');
      await page.locator('#check').click();
      assert.equal(await page.locator('#total').innerText(), '1');
      assert.equal(await page.locator('#right').innerText(), '0');
      assert.match(await page.locator('#fb').innerText(), /с подсказкой/);

      await page.locator('#next').click();
      assert.match(await page.locator('#prompt').innerText(), /Округли число 11 до десятков/);
      await finishSteps();
      await page.locator('#ans').fill('10.00000000000000000001');
      await page.locator('#check').click();
      assert.equal(await page.locator('#total').innerText(), '1');
      assert.match(await page.locator('#fb').innerText(), /Пока не получилось/);
      await page.locator('#ans').fill('0010,000');
      await page.locator('#check').click();
      assert.equal(await page.locator('#total').innerText(), '2');
      assert.equal(await page.locator('#right').innerText(), '1');
      await page.reload();
      assert.equal(await page.locator('#total').innerText(), '2');
      assert.equal(await page.locator('#right').innerText(), '1');
      assert.equal(await page.locator('#history .hist').count(), 2);
      assert.deepEqual(errors, []);
      rounding++;
      restored++;
      await context.close();
    }
    console.log(JSON.stringify({
      pid: process.pid,
      chromium: browser.version(),
      percentages,
      rounding,
      restored
    }));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
