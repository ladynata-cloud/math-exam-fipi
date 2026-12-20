'use strict';
// Use a real local HTTP root, or set MATHEXAM_ORIGIN to check the deployed pages.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const origin = new URL(process.env.MATHEXAM_ORIGIN || 'http://127.0.0.1:8175/').origin;
const entry = origin + '/geometry-course/textbook/';
const practice = origin + '/ggb/15/';

async function check(browser, width, javaScriptEnabled) {
  const page = await browser.newPage({
    javaScriptEnabled, viewport: {width, height: width === 320 ? 568 : 844}
  });
  const errors = [];
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', res => {
    if (res.status() >= 400 && new URL(res.url()).origin === origin) errors.push(res.url());
  });
  const loc = selector => page.locator(selector);
  async function fits() {
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
  async function submit(field, answer, expected) {
    const input = loc('#' + field + 'answer');
    await input.fill(answer);
    await input.press('Enter');
    const feedback = loc('#' + field + 'feedback');
    await page.waitForFunction(id => {
      const el = document.getElementById(id);
      return el.innerText && el.getBoundingClientRect().bottom < innerHeight - 50;
    }, field + 'feedback');
    assert.match(await feedback.innerText(), expected);
  }
  try {
    assert.equal((await page.goto(entry)).status(), 200);
    if (javaScriptEnabled) await loc('#catalog-search').waitFor({state: 'attached'});
    const start = loc(javaScriptEnabled ? '#me-atanasyan-entry' : '#angle-entry');
    const topics = start.getByRole('navigation', {name: 'Треугольники по классам'});
    const choices = [
      ['7 класс · п. 19–20', 'triangle-signs', /Признаки равенства/],
      ['8 класс · п. 60–61', 'pythagoras', /Пифагор/],
      ['9 класс · п. 106', 'cosine-rule', /Пифагор с поправкой на угол/]
    ];
    assert.equal(await topics.getByRole('link').count(), choices.length);
    for (const [label, slug] of choices) {
      const link = topics.getByRole('link', {name: label});
      assert(await link.isVisible());
      assert.equal(await link.getAttribute('href'), '../atlas/' + slug + '.html');
    }
    assert.match(await topics.innerText(), /№ 1–461.*№ 462–925/);
    await fits();
    // Check each destination by keyboard, both with and without JavaScript.
    const [grade, slug, heading] = choices[[320, 390, 1280].indexOf(width)];
    await topics.getByRole('link', {name: grade}).press('Enter');
    await page.waitForURL(origin + '/geometry-course/atlas/' + slug + '.html');
    assert.match(await loc('h1').innerText(), heading);
    await page.goBack();
    await page.waitForURL(entry);
    if (javaScriptEnabled) {
      const search = loc('#catalog-search');
      await search.waitFor({state: 'attached'});
      await start.locator('[data-open-book]').press('Enter');
      assert(await search.evaluate(input => input === document.activeElement));
      await search.fill('№842');
      const result = loc('[data-catalog-ready] [data-lesson]');
      assert.equal(await result.count(), 1);
      assert.match(await result.innerText(), /№842/);
      await result.press('Enter');
      await loc('#final-answer').waitFor();
      assert.equal(await topics.isVisible(), false);
      await page.getByRole('button', {name: '← Все материалы курса', exact: true}).press('Enter');
      await start.locator('[data-open-book]').press('Enter');
      assert(await search.evaluate(input => input === document.activeElement));
    }
    assert.match(await start.innerText(), /48°.*67°/);
    assert.equal(await loc('#angle-solution').isVisible(), false);
    await start.locator('summary').press('Enter');
    assert.match(await loc('#angle-solution').innerText(), /180° − 115° = 65°/);
    await fits();
    await loc('#angle-practice').press('Enter');
    await page.waitForURL(practice);
    await fits();
    const proof = loc('a[href$="ch4-p1-t2-proof-angle-sum.html"]');
    assert.equal(await proof.count(), 1);
    if (!javaScriptEnabled) {
      await loc('article summary').press('Enter');
      assert.match(await loc('article details').innerText(), /180° − 142° = 38°/);
    } else {
      await submit('', '19', /пополам/);
      assert.equal(await loc('#transfer').isVisible(), false);
      await submit('', '38°', /Верно/);
      await loc('#side-length').fill('120');
      assert.match(await loc('#angle-readings').innerText(), /19°.*19°/);
      await submit('transfer-', '38', /другой угол/);
      await submit('transfer-', '54', /внутренний угол/);
      await submit('transfer-', '126', /Верно/);
      await fits();
      await loc('.crumbs a[href$="textbook/"]').press('Enter');
      await page.waitForURL(entry);
      await page.goto(entry + '#atanasyan-7-9-main-694-part-1');
      const draft = loc('#final-answer');
      await draft.fill('Проверяю сохранение решения №694.');
      await page.reload();
      assert.equal(await draft.inputValue(), 'Проверяю сохранение решения №694.');
      assert.equal(await loc('#me-atanasyan-entry').isVisible(), false);
    }
    assert.deepEqual(errors, []);
    console.log(width, javaScriptEnabled ? 'interactive' : 'HTML', 'OK');
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
  try {
    for (const width of [320, 390, 1280]) {
      for (const js of [true, false]) await check(browser, width, js);
    }
    console.log('SEARCH_GEOMETRY_1133_OK');
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode = 1;});
