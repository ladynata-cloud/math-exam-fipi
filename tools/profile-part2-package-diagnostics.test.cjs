'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { pathToFileURL } = require('node:url');
const slug = 'ege-profil-part-two';
const published = path.resolve(__dirname, '../downloads/trainers', slug);

async function repair(page, base, number, lesson) {
  await page.goto(base + '#map');
  await page.locator('#start-number').selectOption(String(number));
  await page.locator('#start-skill').selectOption(lesson);
  await page.locator('[data-start="repair"]').click();
  const link = page.locator('#start-result .button');
  assert.equal(new URL(await link.evaluate(a => a.href)).protocol, 'file:');
  await link.click();
}

async function planimetry(page, base) {
  await repair(page, base, 17, 'p2-18-similarity');
  await page.waitForURL('**/planimetry-school.html?route=similarity');
  assert.equal(await page.locator('[data-route="similarity"]').getAttribute('aria-pressed'), 'true');
  const question = page.locator('#q-angles-0');
  await question.getByRole('button', { name: '76°' }).click();
  assert.match(await question.locator('.feedback').innerText(), /Пока неверно/);
  await page.locator('#next-link').click();
  assert.equal(new URL(page.url()).hash, '#q-angles-0');
  await question.getByRole('button', { name: '38°' }).click();
  await page.reload();
  assert.match(await question.locator('.feedback').innerText(), /Верно.*не считается первой попыткой/);
  await page.locator('#route-similarity a[href$="/independent"]').click();
  await page.waitForURL(base + '#task/p2-18-similarity-4/independent');
  await page.locator('#proof-draft').fill('Углы при параллельных прямых равны.');
  await page.goto(base + '#fipi/2027/17');
  await page.getByRole('link', { name: /Открыть карту обучения/ }).click();
  assert.match(await question.locator('.feedback').innerText(), /Верно/);
  await page.locator('a[href$="planimetry-proof.html"]').first().click();
  await page.getByRole('link', { name: /Карта обучения и взаимосвязанных/ }).click();
  await page.locator('#route-similarity a[href$="/independent"]').click();
  assert.equal(await page.locator('#proof-draft').inputValue(), 'Углы при параллельных прямых равны.');
}

async function parameters(page, base) {
  await repair(page, base, 18, 'param-linear');
  await page.waitForURL('**/parameters-18.html#route-linear');
  const card = page.locator('#route-linear');
  await card.locator('input[value="0"]').check();
  assert.match(await card.locator('.route-feedback').innerText(), /Пока нет/);
  await card.locator('input[value="2"]').check();
  assert.match(await page.locator('#route-count').innerText(), /Сейчас верно: 1/);
  for (const chapter of ['linear', 'intro', 'quadratic', 'fractional', 'irrational', 'graphic']) {
    const file = 'parameters-' + chapter + '.html';
    await page.locator('a[href$="/' + file + '"]').first().click();
    await page.waitForURL('**/' + file);
    assert(await page.locator('h1').first().isVisible());
    await page.getByRole('link', { name: /Оглавление/ }).click();
    await page.waitForURL('**/parameters-18.html');
  }
  await card.locator('a[href$="#lesson/param-linear"]').click();
  await page.waitForURL(base + '#lesson/param-linear');
  await page.getByRole('link', { name: 'Первое условие по шагам' }).click();
  await page.locator('#proof-draft').waitFor();
}

async function numbers(page, base) {
  await repair(page, base, 19, 'numbers-remainders');
  await page.waitForURL('**/numbers-t19.html#route/remainders');
  const quiz = page.locator('#route-diagnosis .route-question').first();
  await quiz.getByRole('button', { name: '5 + 2k' }).click();
  assert.match(await quiz.locator('.route-result').innerText(), /Разберём/);
  assert(await quiz.getByRole('button', { name: '5k + 2' }).isDisabled());
  await page.reload();
  assert.match(await quiz.locator('.route-result').innerText(), /Разберём/);
  await quiz.locator('a').click();
  await page.locator('#route-remainders a[href$="#lesson/numbers-remainders"]').click();
  await page.waitForURL(base + '#lesson/numbers-remainders');
  await page.getByRole('link', { name: 'Первое условие по шагам' }).click();
  await page.locator('#proof-draft').waitFor();
}

test('ZIP routes from three topic-specific diagnostics back to written work and single HTML offers local guided problems', {
  skip: !(process.env.CI || process.env.SCHOOL_ROUTE_BROWSER === '1') && 'set SCHOOL_ROUTE_BROWSER=1 for Chromium',
  timeout: 120000
}, async t => {
  const { chromium } = require('playwright');
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'school-zip-'));
  t.after(() => fs.rmSync(target, { recursive: true, force: true }));
  execFileSync('python3', ['-m', 'zipfile', '-e', path.join(published, slug + '-package.zip'), target]);
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox'] });
  t.after(() => browser.close());
  for (const width of [320, 1280]) await t.test(width + ' px', async () => {
    const context = await browser.newContext({ viewport: { width, height: 900 }, offline: true });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', event => { if (event.type() === 'error') errors.push(event.text()); });
      page.on('request', request => { if (/^(https?|wss?):/.test(request.url())) errors.push(request.url()); });
      page.on('requestfailed', request => errors.push(request.url()));
      const bundle = pathToFileURL(path.join(target, slug + '.html')).href;
      await planimetry(page, bundle);
      await parameters(page, bundle);
      await numbers(page, bundle);
      const single = pathToFileURL(path.join(published, slug + '.html')).href;
      for (const [number, lesson] of [[17, 'p2-18-similarity'], [18, 'param-linear'], [19, 'numbers-remainders']]) {
        await repair(page, single, number, lesson);
        await page.waitForURL(single + '#task/' + lesson + '-1/guided');
        await page.locator('#proof-draft').waitFor();
      }
      assert.deepEqual(errors, [], 'No attempted network, missing local resource, or application error');
    } finally { await context.close(); }
  });
});
