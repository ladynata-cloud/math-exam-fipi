'use strict';
// Use a real local HTTP root, or set MATHEXAM_ORIGIN to check the deployed pages.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const origin = new URL(process.env.MATHEXAM_ORIGIN || 'http://127.0.0.1:8175/').origin;
const entry = origin + '/geometry-course/textbook/';
const practice = origin + '/ggb/15/';
const ninth = '/school/atanasyan9/';

async function checkNinth(page) {
  const search = page.locator('#catalog-search');
  const result = page.locator('[data-grade9-card]');
  const inventory = page.locator('.book-inventory');
  const last = Number(await page.locator('#grade9-last-number').textContent());
  const lastPoint = Number(await page.locator('#grade9-last-point').textContent());
  assert.equal(last, 1431);
  assert.equal(lastPoint, 137);
  const regions = [
    [10, 926, 997, 84, 92], [11, 998, 1097, 93, 99], [12, 1098, 1166, 100, 112],
    [13, 1167, 1239, 113, 121], [14, 1240, 1295, 122, 129], [15, 1296, 1367, 130, 137],
    [16, 1368, 1431]
  ];
  assert.match(await page.locator('.course-coverage').innerText(), /7–8 классы.*925/);
  for (const [chapter, start, end, from, to] of regions) {
    const link = inventory.locator('a[href="' + ninth + '?chapter=' + chapter + '"]');
    assert.equal(await link.textContent(), 'Открыть № ' + start + '–' + end);
    for (const number of [start, end]) {
      await search.fill('№ ' + number);
      assert.equal(await result.getAttribute('href'), ninth + '?chapter=' + chapter + '#atanasyan-7-9-main-' + number + '-part-1');
      assert.equal(await page.locator('[data-catalog-ready]').count(), 0);
    }
    if (!from) continue;
    for (const point of [from, to]) {
      await search.fill('п. ' + point);
      assert.equal(await result.getAttribute('href'), ninth + '?chapter=' + chapter + '#atanasyan-7-9-theory-' + point + '-part-1');
    }
  }
  for (const text of ['№' + (last + 1), 'п. ' + (lastPoint + 1), '№925', '№106', '№926б', '926.5', '12 926']) {
    await search.fill(text);
    assert.equal(await result.count(), 0, text);
  }
  await search.fill('106');
  assert(await page.locator('[data-catalog-ready] [data-lesson^="atanasyan-7-9-main-106-"]').count() > 0);
  await page.selectOption('#catalog-kind', 'theory');
  assert.equal(await result.getAttribute('href'), ninth + '?chapter=12#atanasyan-7-9-theory-106-part-1');
  await page.selectOption('#catalog-kind', '');
  assert.equal(await result.count(), 0);
  await search.fill('926');
  await page.selectOption('#catalog-chapter', 'I');
  assert.equal(await result.count(), 0);
  await page.selectOption('#catalog-chapter', '');
  assert.equal(await result.count(), 1);
  await page.selectOption('#catalog-collection', 'main');
  assert.equal(await result.count(), 1);
  await page.selectOption('#catalog-collection', 'theory');
  assert.equal(await result.count(), 0);
  await page.selectOption('#catalog-collection', '');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  if (page.viewportSize().width === 390) {
    const total = await search.evaluate((field, {regions, ninth}) => {
      let checked = 0;
      for (const [chapter, first, last, from, to] of regions) {
        for (const [collection, start, end] of [['main', first, last], ['theory', from, to]]) {
          for (let n = start; n <= end; n++) {
            field.value = (collection === 'theory' ? 'п. ' : '№ ') + n;
            field.dispatchEvent(new Event('input', {bubbles:true}));
            const result = document.querySelectorAll('[data-grade9-card]');
            const ref = ninth + '?chapter=' + chapter + '#atanasyan-7-9-' + collection + '-' + n + '-part-1';
            if (result.length !== 1 || result[0].getAttribute('href') !== ref) throw Error('Wrong lesson for ' + field.value);
            checked++;
          }
        }
      }
      return checked;
    }, {regions, ninth});
    assert.equal(total, 506 + 54);
  }
}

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
    assert.match(await topics.innerText(), /№ 926–\d+, п. 84–\d+/);
    const grade9 = start.locator('#grade9-course');
    assert(await grade9.isVisible());
    assert.equal(await grade9.getAttribute('href'), ninth);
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
      await checkNinth(page);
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
      await search.fill('№926');
      assert.equal(await loc('[data-grade9-card]').getAttribute('href'), ninth + '?chapter=10#atanasyan-7-9-main-926-part-1');
      await search.fill('');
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
