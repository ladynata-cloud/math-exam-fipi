'use strict';
// Serves the working tree by default. PROFILE_MAP_ART_LIVE=1 checks the public
// page. Both modes allow same-origin GET requests only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const live = process.env.PROFILE_MAP_ART_LIVE === '1';
const mime = {'.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.svg':'image/svg+xml', '.webp':'image/webp'};

function webpSize(file) {
  const raw = fs.readFileSync(file);
  assert.equal(raw.subarray(0,4).toString(), 'RIFF');
  assert.equal(raw.subarray(8,12).toString(), 'WEBP');
  assert.equal(raw.subarray(12,16).toString(), 'VP8 ');
  assert.equal(raw.subarray(23,26).toString('hex'), '9d012a');
  return [raw.readUInt16LE(26) & 0x3fff, raw.readUInt16LE(28) & 0x3fff];
}

async function route(request) {
  const url = new URL(request.request().url());
  if (url.origin !== origin || request.request().method() !== 'GET') return request.abort();
  if (live) return request.continue();
  const file = path.resolve(root, '.' + decodeURIComponent(url.pathname),
    url.pathname.endsWith('/') ? 'index.html' : '');
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return request.fulfill({status:404});
  return request.fulfill({body:fs.readFileSync(file),
    contentType:mime[path.extname(file)] || 'application/octet-stream'});
}

const settle = page => page.evaluate(() => new Promise(done =>
  requestAnimationFrame(() => requestAnimationFrame(done))));

async function artwork(page, requests) {
  const caseElement = page.locator('.profile-clock-case');
  await caseElement.waitFor();
  await settle(page);
  const url = origin + '/ege-profil/clockwork-grotto.webp';
  assert(await caseElement.evaluate((element, expected) =>
    getComputedStyle(element).backgroundImage.includes('url("' + expected + '")'), url));
  assert(requests.has(url), 'clockwork background was not requested');
  const decoded = await caseElement.evaluate(async (_element, expected) => {
    const image = new Image();
    image.src = expected;
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  }, url);
  assert.deepEqual(decoded, [1254,1254]);
  if (!live) assert.deepEqual(webpSize(path.join(root, 'ege-profil/clockwork-grotto.webp')), [1254,1254]);
}

async function symbols(page, requests) {
  const links = page.locator('.first-three-link[data-exam-number]');
  await links.first().waitFor();
  const url = origin + '/ege-profil/topic-art.svg';
  const cells = await links.evaluateAll((nodes, expected) => nodes.map(node => {
    const image = getComputedStyle(node, '::before');
    if (!image.backgroundImage.includes(expected) || parseFloat(image.width) < 36 ||
      parseFloat(image.height) < 36 || node.scrollWidth > node.clientWidth + 1) return null;
    return image.backgroundPosition;
  }), url);
  assert(requests.has(url), 'topic sprite was not requested');
  assert.equal(cells.length, 19);
  assert(!cells.includes(null), 'missing or overflowing topic symbol');
  assert.equal(new Set(cells).size, 19, 'topic symbols must be distinct');
}

async function playback(page, touch) {
  const map = page.locator('.profile-clock');
  const toggle = map.locator('.profile-clock-toggle');
  const canvas = map.locator('canvas');
  await toggle.waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert(await toggle.evaluate(element => {
    const box = element.getBoundingClientRect();
    return box.left >= 0 && box.right <= innerWidth && box.width >= 44 && box.height >= 44 &&
      element.scrollWidth <= element.clientWidth + 1 && element.textContent.trim().length > 0;
  }), 'clock toggle must fit and be readable');
  const label = () => toggle.evaluate(element =>
    element.getAttribute('aria-label') || element.textContent.trim());
  const stoppedLabel = await label();
  assert.match(stoppedLabel, /Включить|Запустить|Вращать|Движение/);
  await canvas.scrollIntoViewIfNeeded();
  await settle(page);
  assert(await canvas.evaluate(element => {
    const context = element.getContext('2d');
    if (!context) return false;
    const clear = context.clearRect;
    element.paints = 0;
    context.clearRect = function(...args) {
      element.paints++;
      return clear.apply(this, args);
    };
    const box = element.getBoundingClientRect();
    return box.left >= 0 && box.right <= innerWidth && box.width > 0 && box.height > 0 &&
      element.width >= box.width * devicePixelRatio - 2 &&
      element.height >= box.height * devicePixelRatio - 2;
  }), 'clock canvas resolution or bounds');
  async function still(reason) {
    await settle(page);
    const before = await canvas.evaluate(element => element.paints);
    await page.waitForTimeout(250);
    assert.equal(await canvas.evaluate(element => element.paints), before, 'clock kept drawing ' + reason);
    assert(await map.evaluate(element => !element.getAnimations({subtree:true}).some(animation =>
      animation.playState === 'running' && animation.effect.getTiming().iterations === Infinity)),
    'clock CSS animation kept running ' + reason);
  }
  await still('under reduced motion');
  if (touch) await toggle.tap();
  else await toggle.press('Enter');
  assert.match(await label(), /Пауза|Остановить/);
  const first = await canvas.screenshot({scale:'css'});
  const before = await canvas.evaluate(element => element.paints);
  await page.waitForFunction(value => document.querySelector('.profile-clock canvas').paints >= value + 3, before);
  assert(!first.equals(await canvas.screenshot({scale:'css'})), 'clock pixels did not change');
  await map.evaluate(element => window.scrollBy({top:element.getBoundingClientRect().bottom + 80, behavior:'instant'}));
  assert(await map.evaluate(element => element.getBoundingClientRect().bottom < 0));
  await still('offscreen');
  await canvas.scrollIntoViewIfNeeded();
  const resumed = await canvas.evaluate(element => element.paints);
  await page.waitForFunction(value => document.querySelector('.profile-clock canvas').paints >= value + 3, resumed);
  await toggle.press('Enter');
  assert.equal(await label(), stoppedLabel);
  await still('after manual pause');
}

async function fallback(page) {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.reload();
  await page.locator('.first-three-link[data-exam-number]').first().waitFor();
  assert.equal(await page.locator('.first-three-link[data-exam-number][href]:visible').count(), 19);
  assert.equal(await page.locator('.profile-clock-toggle:visible').count(), 0);
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    for (const width of [320,390,1280]) {
      const touch = width < 500;
      const page = await browser.newPage({viewport:{width,height:820}, reducedMotion:'reduce',
        serviceWorkers:'block', isMobile:touch, hasTouch:touch, deviceScaleFactor:touch ? 2 : 1});
      const requests = new Set(), errors = [];
      await page.route('**/*', route);
      page.on('request', request => requests.add(request.url()));
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => {
        if (response.url().startsWith(origin + '/') && response.status() >= 400) errors.push(response.url());
      });
      await page.goto(origin + '/ege-profil/');
      const saved = () => page.evaluate(() => Object.entries(localStorage));
      const before = await saved();
      await artwork(page, requests);
      await symbols(page, requests);
      await playback(page, touch);
      const task = page.locator('.profile-clock-number').nth(12);
      await task.focus();
      assert.match(await page.locator('.profile-clock-topic').innerText(), /№13/);
      assert.equal(await task.getAttribute('href'),
        await page.locator('.first-three-link[data-exam-number="13"]').getAttribute('href'));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        'horizontal overflow at ' + width);
      assert.deepEqual(await saved(), before, 'viewing the map changed saved work');
      if (width === 320) {
        await fallback(page);
        assert.deepEqual(await saved(), before, 'fallback changed saved work');
      }
      assert.deepEqual(errors, []);
      await page.close();
      console.log('PASS profile map', width);
    }
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
