'use strict';
// The public worksheet, local model and linked lesson are served from the checkout.
// No production analytics, accounts or network access are needed.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { lessons } = require('../stereo-course/sections/data/course.json');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const entry = '/topics/sechenie-kuba/';
const lesson = lessons.find(item => item.id === 'auth-metric-04');

async function check(browser, width, javaScriptEnabled) {
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 700 : 880 },
    reducedMotion: 'reduce', javaScriptEnabled, serviceWorkers: 'block'
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'mc.yandex.ru') return route.fulfill({ contentType: 'text/javascript', body: '' });
    if (url.origin !== origin) return route.abort();
    return route.fulfill({ path: path.join(root, url.pathname, url.pathname.endsWith('/') ? 'index.html' : '') });
  });

  const visible = async (selector, expected = true) => {
    assert.equal(await page.locator(selector).isVisible(), expected, selector);
  };
  const fit = async () => {
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  };
  const choose = async (id, pattern, drawing) => {
    await page.locator('label[for="' + id + '"]').click();
    assert(await page.isChecked('#' + id));
    const feedback = '#' + id + ' + label + p';
    await visible(feedback);
    assert.match(await page.innerText(feedback), pattern, id);
    if (drawing) await visible(drawing);
    await fit();
  };
  const cue = async (step, pattern, drawing) => {
    const summary = page.locator(step + ' .cue summary');
    const before = await page.locator('input:checked').evaluateAll(nodes => nodes.map(n => n.id));
    await summary.click();
    assert.match(await page.innerText(step + ' .cue p'), pattern);
    if (drawing) await visible(drawing);
    await fit();
    await summary.click();
    assert.deepEqual(await page.locator('input:checked').evaluateAll(nodes => nodes.map(n => n.id)), before);
  };

  try {
    await page.goto(origin + entry);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), origin + entry);
    await visible('form svg');
    await visible('#cube-face', false);
    await visible('.show-result', false);
    await visible('.cube-invite', false);
    for (const file of ['worksheet.pdf', 'teacher.pdf', 'card.png']) await visible('a[href="' + file + '"]');
    await visible('a[href="/stereo-course/sections/"]');
    await visible('a[href="/trainers/discovery-workshop.html?topic=section"]');
    await cue('#cube-first-step', /A₁B₁/, '.show-p-edge');
    await choose('pair-pn', /DD₁.*N/, '.show-pn');
    await choose('pair-mn', /центре куба/, '.show-mn');
    await cue('#cube-first-step', /M или N/, '.show-p-edge');
    await visible('.cube-invite');
    await visible('#cube-face', false);
    await choose('pair-pm', /пунктиром/, '.show-pm');
    await choose('face-top', /M ниже B₁/, '.show-top');
    await choose('face-right', /B₁C₁/, '.show-right');
    await cue('#cube-face', /оба конца/, '.show-p-edge');
    await choose('face-common', /ABB₁A₁/, '.show-common');
    await visible('.show-diagonal', false);
    await cue('#cube-parallel', /MN ∥ B₁D₁/, '.show-diagonal');
    await choose('edge-bc', /диагонали B₁D₁/, '.show-bc');
    await choose('edge-cd', /треугольнике B₁C₁D₁/, '.show-cd');
    await cue('#cube-parallel', /A₁B₁D₁/, '.show-diagonal');
    await choose('edge-ad', /середина A₁D₁/, '.show-q');
    await visible('.show-diagonal', false);
    await choose('count-3', /центр/, '.show-q');
    await choose('count-4', /через центр/);
    await choose('count-5', /нижнюю грань/);
    await cue('#cube-count', /BCC₁B₁/, '.show-next');
    await visible('.show-result', false);
    await choose('count-6', /P–M–S–R–N–Q–P/, '.show-result');
    await choose('pair-pn', /внутри куба/, '.show-pn');
    await visible('.show-result', false);
    await choose('pair-pm', /скрытой грани/, '.show-result');
    await page.locator('.cube-answer summary').click();
    await visible('.cube-answer svg');
    await fit();
    await page.locator('.cube-answer summary').click();
    await page.locator('.reset').click();
    assert.equal(await page.locator('form input:checked').count(), 0);
    await visible('.show-pm', false);
    await visible('#cube-face', false);
    await choose('new-mn', /нижней грани/, '.transfer-mn');
    await choose('new-np', /CDD₁C₁/, '.transfer-np');
    await cue('.transfer', /рёбра с точками/);
    await visible('.explanation', false);
    await choose('new-mp', /MN и NP/, '.transfer-mp');
    await visible('.transfer-mn');
    await visible('.transfer-np');
    await page.locator('.explanation summary').click();
    assert.match(await page.innerText('.explanation p'), /BB₁ и DD₁.*ABCD.*CDD₁C₁/);
    await fit();
    if (javaScriptEnabled) {
      const attempts = await page.evaluate(() => window.ym.a.filter(call => call[2] === 'cube_first_step'));
      assert.equal(attempts.length, 1);
      assert(!JSON.stringify(attempts).includes('pair-'));
      await page.locator('a[href="/stereo-course/sections/#' + lesson.id + '"]').click();
      assert.equal(await page.innerText('#lesson-title'), lesson.title);
      assert.equal(await page.evaluate(() => window.SECTIONS_APP.getState().current), lesson.id);
    }
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
  try {
    for (const width of [320, 1280]) {
      await check(browser, width, true);
      await check(browser, width, false);
    }
    console.log('Cube section: construction, hints, correction, transfer, no-JS and linked course at 320 and 1280 px.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
