'use strict';
// node tools/oge-map-art.browser.cjs serves the working tree. OGE_MAP_ART_LIVE=1
// checks public pages instead. Both modes only allow same-origin GET requests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const live = process.env.OGE_MAP_ART_LIVE === '1';

async function route(r) {
  const url = new URL(r.request().url());
  if (url.origin !== origin || r.request().method() !== 'GET') return r.abort();
  if (live) return r.continue();
  const file = path.resolve(root, '.' + decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return r.fulfill({status:404});
  return r.fulfill({path:file});
}

// Verify the browser picked this resource before decoding it independently.
async function artwork(element, requests, src, size) {
  await element.waitFor();
  await settle(element.page());
  const url = origin + src;
  const displayed = await element.evaluate((el, url) => el.currentSrc === url ||
    getComputedStyle(el).backgroundImage.includes('url("' + url + '")'), url);
  assert(displayed && requests.has(url), 'missing artwork ' + src);
  assert.deepEqual(await element.evaluate(async (el, url) => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  }, url), size, src);
}

async function settle(page) {
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
}

async function animated(canvas) {
  const el = await canvas.elementHandle(), before = await el.evaluate(node => node.paints);
  await canvas.page().waitForFunction(({el, before}) => el.paints >= before + 3, {el, before}, {timeout:5000});
  await el.dispose();
}

async function playback(page, selector, button) {
  const map = page.locator(selector), toggle = map.locator(button), canvases = map.locator('canvas');
  await toggle.waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert(await toggle.evaluate(el => {
    const b = el.getBoundingClientRect();
    return b.left >= 0 && b.right <= innerWidth && b.width >= 44 && b.height >= 44 &&
      el.scrollWidth <= el.clientWidth + 1 && el.textContent.trim().length > 0;
  }), button + ' must fit and be readable');
  const enter = el => el.scrollIntoView({block:'center', behavior:'instant'});
  const name = () => toggle.evaluate(el => el.getAttribute('aria-label') || el.textContent.trim());
  const playName = await name();
  assert.match(playName, /Включить|Запустить|Вращать|Движение/, button);
  await canvases.first().evaluate(enter);
  await settle(page);
  // Observe clears on the real surfaces, including WebGL where readback after
  // presentation may be empty. Check visible changes separately with screenshots.
  const sizes = await canvases.evaluateAll(list => list.map(el => {
    const ctx = el.getContext('2d') || el.getContext('webgl2') || el.getContext('webgl');
    const method = ctx.clearRect ? 'clearRect' : 'clear', clear = ctx[method];
    el.paints = 0;
    ctx[method] = function(...args) { el.paints++; return clear.apply(this, args); };
    const box = el.getBoundingClientRect();
    return box.left >= 0 && box.right <= innerWidth && box.width > 0 && box.height > 0 &&
      el.width >= box.width * devicePixelRatio - 2 && el.height >= box.height * devicePixelRatio - 2;
  }));
  assert.equal(sizes.length, selector === '.ocean-expedition' ? 2 : 1);
  assert(sizes.every(Boolean), selector + ' drawing resolution or bounds');
  const frames = () => canvases.evaluateAll(list => list.map(el => el.paints));
  async function still(reason) {
    await settle(page);
    const before = await frames();
    await page.waitForTimeout(250);
    assert.deepEqual(await frames(), before, selector + ' kept drawing ' + reason);
    assert(await map.evaluate(el => !el.getAnimations({subtree:true}).some(animation =>
      animation.playState === 'running' && animation.effect.getTiming().iterations === Infinity)),
      selector + ' CSS animation kept running ' + reason);
  }
  await still('under reduced motion');
  await toggle.press('Enter');
  assert.match(await name(), /Пауза|Остановить/, button);
  for (const canvas of await canvases.all()) {
    await canvas.evaluate(enter);
    await settle(page);
    const first = await canvas.screenshot({scale:'css'});
    await animated(canvas);
    assert(!first.equals(await canvas.screenshot({scale:'css'})), selector + ' pixels did not change');
  }
  await map.evaluate(el => window.scrollBy({top:el.getBoundingClientRect().bottom + 80, behavior:'instant'}));
  assert(await map.evaluate(el => el.getBoundingClientRect().bottom < 0));
  await still('offscreen');
  await canvases.first().evaluate(enter);
  await animated(canvases.first());
  await toggle.press('Enter');
  assert.equal(await name(), playName);
  await canvases.first().evaluate(enter);
  await still('after pause');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), selector + ' overflow');
}

async function symbols(page, requests, selector, pseudo, path, count) {
  const links = page.locator(selector);
  await links.first().waitFor();
  const url = origin + path;
  const cells = await links.evaluateAll((nodes, {pseudo, url}) => nodes.map(node => {
    const image = getComputedStyle(node, pseudo);
    if (!image.backgroundImage.includes(url) || parseFloat(image.width) < 36 ||
      parseFloat(image.height) < 36 || node.scrollWidth > node.clientWidth + 1) return null;
    return image.backgroundPosition;
  }), {pseudo, url});
  assert(requests.has(url) && !cells.includes(null) && cells.length === count && new Set(cells).size === count,
    'missing, overflowing or repeated symbols in ' + selector);
}

async function oge(page, requests) {
  await page.locator('#oge-model-canvas').waitFor();
  await artwork(page.locator('.model-stage'), requests, '/assets/oge-orbit-sky.webp', [1536,1024]);
  await symbols(page, requests, 'a[data-oge-topic]', '::after', '/assets/oge-topic-art.svg', 25);
  await playback(page, '.model-exhibit', '#model-pause');
  const exhibit = page.locator('.model-exhibit'), canvas = page.locator('#oge-model-canvas');
  await canvas.evaluate(el => el.dispatchEvent(new Event('webglcontextlost', {cancelable:true})));
  assert.equal(await exhibit.getAttribute('data-renderer'), 'fallback');
  assert(await page.locator('.model-fallback').isVisible());
  await canvas.evaluate(el => el.dispatchEvent(new Event('webglcontextrestored')));
  await page.waitForFunction(() => ['webgl', 'canvas'].includes(document.querySelector('.model-exhibit')?.dataset.renderer));
  assert(await canvas.isVisible(), 'canvas did not return after context restoration');
  await page.locator('[data-orbit="all"]').press('Enter');
  await page.locator('[data-orbit="11"]').press('Enter');
  await page.locator('[data-type="1"]').press('Enter');
  assert.equal(await page.locator('#model-link').getAttribute('href'), await page.evaluate(() => OGE_HOME_TOPICS[10].types[1].href));
}

async function withoutCanvas(page) {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.reload();
  assert.equal(await page.locator('a[data-oge-topic][href]:visible').count(), 25, 'OGE without Canvas');
  assert(await page.locator('.model-fallback').isVisible());
  assert.equal(await page.locator('#model-pause:visible').count(), 0);
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    for (const width of [320,1280]) {
      const page = await browser.newPage({viewport:{width,height:800}, reducedMotion:'reduce', serviceWorkers:'block',
        isMobile:width === 320, hasTouch:width === 320, deviceScaleFactor:width === 320 ? 2 : 1});
      const requests = new Set(), errors = [];
      await page.route('**/*', route);
      page.on('request', r => requests.add(r.url()));
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => { if (r.url().startsWith(origin + '/') && r.status() >= 400) errors.push(r.url()); });
      await page.goto(origin + '/oge/');
      assert.deepEqual(errors, []);
      const saves = () => page.evaluate(() => Object.entries(localStorage));
      const before = await saves();
      await oge(page, requests);
      assert.deepEqual(await saves(), before, 'viewing the map changed saved work');
      if (width === 320) {
        await withoutCanvas(page);
        assert.deepEqual(await saves(), before, 'fallback navigation changed saved work');
      }
      assert.deepEqual(errors, []);
      await page.close();
      console.log('PASS oge', width);
    }
  } finally { await browser.close(); }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
