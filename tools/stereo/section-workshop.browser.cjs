'use strict';
// Run from the repository root after tools/stereo/build_site.py.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');
const root = path.join(__dirname, '../..');
const html = fs.readFileSync(path.join(root, 'stereo-course/index.html'), 'utf8');
const url = 'http://workshop.test/stereo-course/';

async function lesson(browser, width) {
  const mobile = width === 320;
  const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: mobile });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => route.request().url().split('#')[0] === url
    ? route.fulfill({ contentType: 'text/html; charset=utf-8', body: html })
    : route.abort());
  page.setDefaultTimeout(6000);
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('mathExamStereo.v1')).units.sections);
  const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const key = i => page.locator('.sketch-points [data-vertex="X' + i + '"]');
  async function tap(i) {
    const r = await page.locator('.sketch-marks [data-vertex="X' + i + '"]').boundingBox();
    const center = [r.x + r.width / 2, r.y + r.height / 2];
    if (mobile) await page.touchscreen.tap(...center);
    else await page.mouse.click(...center);
  }
  try {
    await page.goto(url);
    assert.equal(await page.locator('.section-course-link').getAttribute('href'), '/stereo-course/sections/');
    await page.locator('.stereo-hero [data-unit="sections"]').click();
    await fits();
    assert.equal(await page.locator('[data-investigation-observed]').count(), 0);
    assert.doesNotMatch(await page.locator('.topic-investigation h2').innerText(), /шестиугольник/);
    const paths = await page.locator('.section-examples a').evaluateAll(links => links.map(a => a.getAttribute('href')));
    assert.deepEqual(paths, ['/stereo-course/sections/', '/topics/sechenie-kuba/', '/stereo-course/sections/#ii-example-2']);
    for (const link of paths) assert(fs.existsSync(path.join(root, link.split('#')[0], 'index.html')));
    assert(require('../../stereo-course/sections/data/course.json').lessons.some(lesson => lesson.id === 'ii-example-2'));
    await page.selectOption('[data-investigation-prediction]', '0');
    await page.click('[data-investigation-action=explore]');
    const shift = page.locator('[data-investigation-control=t]');
    assert(await shift.evaluate(input => document.activeElement === input));
    for (let step = 0; step < 10; step++) await shift.press('ArrowRight');
    assert.equal(await shift.inputValue(), '1.5');
    assert.match(await page.locator('[data-investigation-observed]').innerText(), /6 вершин/);

    const rule = /Каждая сторона (соединяет|лежит)/;
    assert.doesNotMatch(await page.locator('.topic-investigation').innerText(), rule);
    const note = 'Насчитал шесть вершин.';
    await page.fill('[data-investigation-observation]', note);
    await page.selectOption('[data-investigation-answer]', '0');
    await page.click('[data-investigation-check] [type=submit]');
    assert.match(await page.locator('[data-investigation-feedback]').innerText(), /Проследи одну сторону/);
    assert.doesNotMatch(await page.locator('.topic-investigation').innerText(), rule);
    await page.selectOption('[data-investigation-answer]', '1');
    await page.click('[data-investigation-check] [type=submit]');
    assert.match(await page.locator('[data-investigation-feedback]').innerText(), rule);
    await page.reload();
    assert.equal(await page.inputValue('[data-investigation-observation]'), note);
    assert.match(await page.locator('[data-investigation-feedback]').innerText(), rule);
    assert.equal((await stored()).investigation.attempts, 2);
    assert.equal((await stored()).independent, 0);
    await page.click('[data-action=trace-section]');
    await fits();
    await tap(1);
    await tap(3);
    assert.match(await page.locator('.sketch-status').innerText(), /диагональ/);
    assert.equal(await key(1).getAttribute('aria-pressed'), 'true');
    await tap(2);
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('mathExamStereo.v1')).units.sections.model?.lines.length === 1);
    assert.deepEqual((await stored()).model.lines, [{ a: 'X1', b: 'X2' }]);
    await page.click('[data-sketch-undo]');
    await page.click('[data-sketch-check]');
    assert.match(await page.locator('.sketch-status').innerText(), /не замкнут/);
    for (const i of [1, 4, 3, 2, 1]) await key(i).press('Enter');
    await page.click('[data-sketch-check]');
    assert.match(await page.locator('.sketch-status').innerText(), /Контур верен/);
    await page.reload();
    assert.equal((await stored()).model.lines.length, 4);
    assert.equal((await stored()).independent, 0, 'lab work is distinct from the numeric exercise');
    await page.click('[data-sketch-check]');
    assert.match(await page.locator('.sketch-status').innerText(), /Контур верен/);
    await page.click('[data-stage="6"]');
    assert.equal(await shift.inputValue(), '1.5');
    assert.equal((await stored()).investigation.firstPrediction, 0);
    await fits();
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.STEREO_CHROMIUM || process.env.CHROMIUM_EXECUTABLE_PATH });
  try {
    for (const width of [320, 1280]) await lesson(browser, width);
    console.log('Section workshop passed for touch, mouse, keyboard, persistence and course links at 320 and 1280 px.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
