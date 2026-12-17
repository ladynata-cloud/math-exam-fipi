'use strict';
// node tools/exam-map-art.browser.cjs serves the working tree. EXAM_MAP_ART_LIVE=1
// checks public pages instead. Both modes only allow same-origin GET requests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const live = process.env.EXAM_MAP_ART_LIVE === '1';
const regions = ['surface', 'reef', 'vortex', 'wreck', 'atlantis', 'cavern', 'trench'];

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
  await page.locator('[data-orbit="all"]').press('Enter');
  await page.locator('[data-orbit="11"]').press('Enter');
  await page.locator('[data-type="1"]').press('Enter');
  assert.equal(await page.locator('#model-link').getAttribute('href'), await page.evaluate(() => OGE_HOME_TOPICS[10].types[1].href));
}

// A different fallback atlas position should not mask a repeated scene.
// Measure only the sheet layer, and verify the visible range falls within
// the intended third even if border rounding costs a pixel at an edge.
async function station(scene, src, row) {
  const [start, end] = await scene.evaluate((el, src) => {
    const css = getComputedStyle(el);
    const images = css.backgroundImage.split(/,\s*(?=(?:url|[a-z-]+-gradient)\()/);
    const layer = images.findIndex(image => image.includes(src));
    if (layer < 0) throw Error('missing sheet ' + src);
    const y = css.backgroundPositionY.split(',')[layer].trim();
    const h = css.backgroundSize.split(',')[layer].trim().split(/\s+/)[1];
    if (!h?.endsWith('%') || !y.endsWith('%')) throw Error('unexpected sheet sizing ' + src);
    const height = parseFloat(h) / 100;
    const top = parseFloat(y) / 100 * (height - 1) / height;
    return [top, top + 1 / height];
  }, src);
  assert(start >= row / 3 - .001 && end <= (row + 1) / 3 + .001 && end - start > .25,
    src + ' row ' + row + ' shows ' + start + '…' + end);
}

async function base(page, requests) {
  await artwork(page.locator('.ocean-expedition-atlas'), requests, '/ege-baza/ocean-atlas.webp?v=20261217-map', [1440,687]);
  await playback(page, '.ocean-expedition', '.ocean-expedition-motion');
  const zoom = page.locator('.ocean-expedition-zoom');
  if (page.viewportSize().width === 320) {
    await zoom.tap();
    assert.equal(await zoom.innerText(), 'Вся карта');
    const chart = page.locator('.ocean-expedition-chart');
    // While paused, each change of station should frame the destination
    // immediately and preserve the artwork's aspect ratio.
    for (const i of [0, 2, 1, 0]) {
      await page.locator('.ocean-expedition select').selectOption(String(i));
      assert(await chart.evaluate(el => {
        const box = el.getBoundingClientRect(), frame = el.querySelector('canvas').getBoundingClientRect();
        const pin = el.querySelector('.ocean-expedition-mobile-pin').getBoundingClientRect();
        return frame.width >= box.width * 1.99 && frame.height >= (box.height - 2) * 1.99 &&
          pin.left >= box.left && pin.right <= box.right && pin.top >= box.top && pin.bottom <= box.bottom;
      }), 'magnified mobile chart lost its pin');
    }
    await zoom.press('Enter');
    assert.equal(await zoom.innerText(), 'Приблизить');
  } else assert(await zoom.isHidden());
  const scene = page.locator('.ocean-expedition-scene'), detail = scene.locator('canvas');
  await page.locator('.ocean-expedition-motion').press('Enter');
  await scene.evaluate(el => el.scrollIntoView({block:'center', behavior:'instant'}));
  for (let i = 0; i < 21; i++) {
    const region = Math.floor(i / 3), src = '/ege-baza/dive/' + regions[region] + '.webp';
    if (i) await page.locator('.ocean-expedition select').selectOption(String(i));
    await settle(page);
    if (i % 3 === 0) await artwork(scene, requests, src, [1024,1536]);
    const sheets = [...requests].filter(url => url.startsWith(origin + '/ege-baza/dive/'));
    assert.deepEqual(sheets, regions.slice(0, region + 1).map(name => origin + '/ege-baza/dive/' + name + '.webp'), 'lazy sheets');
    await station(scene, src, i % 3);
    // Compare pixels on the transparent layer alone. A new still image or
    // the moving vehicle on the main chart cannot satisfy this check.
    await animated(detail);
    await detail.evaluate(el => { el.previousFrame = el.toDataURL(); });
    await animated(detail);
    assert(await detail.evaluate(el => el.previousFrame !== el.toDataURL()), 'static station ' + (i + 1));
    assert.equal(await page.locator('.ocean-expedition-task').getAttribute('href'), '#task?pos=' + (i + 1));
  }
  await page.locator('.ocean-expedition-motion').press('Enter');
  assert(!requests.has(origin + '/ege-baza/constellation-sky.webp'), 'inactive sky loaded early');
  await page.locator('[data-exam-visual="stars"]').press('Enter');
  await artwork(page.locator('.sky-chart'), requests, '/ege-baza/constellation-sky.webp', [1672,941]);
  await playback(page, '.star-sky', '[data-sky-pause]');
  const selected = page.locator('[data-star-position][aria-pressed="true"]');
  await selected.press('Home');
  const icons = new Set();
  for (let pos = 1; pos <= 21; pos++) {
    assert.equal(await selected.getAttribute('data-star-position'), String(pos));
    assert.equal(await page.locator('[data-sky-open]').getAttribute('href'), '#task?pos=' + pos);
    const icon = page.locator('.sky-emblem[aria-hidden="true"]');
    assert(await icon.isVisible() && await icon.evaluate(svg => svg.getBBox().width > 0));
    const catalog = page.locator(`[data-exam-position="${pos}"] .exam-topic-emblem[aria-hidden="true"]`);
    assert(await catalog.isVisible());
    assert.equal(await catalog.innerHTML(), await icon.innerHTML(), 'different signs for star and topic ' + pos);
    icons.add(await icon.innerHTML());
    // The highlighted constellation should pass through the selected star
    // on both the portrait and landscape sky charts.
    assert(await selected.evaluate(el => {
      const b = el.getBoundingClientRect();
      const lines = el.closest('.sky-chart').querySelectorAll('[data-lit="true"] .sky-line');
      return [...lines].some(line => line.getClientRects().length && [...line.points].some(point => {
        const p = point.matrixTransform(line.getScreenCTM());
        return Math.hypot(p.x - b.left - b.width / 2, p.y - b.top - b.height / 2) < 2;
      }));
    }), 'constellation misses star ' + pos);
    if (pos < 21) await selected.press('ArrowRight');
  }
  assert.equal(icons.size, 21, 'each star has its own illustration');
}

async function profile(page, requests) {
  await artwork(page.locator('.profile-clock-case'), requests, '/ege-profil/clockwork-grotto.webp', [1254,1254]);
  await symbols(page, requests, '.first-three-link[data-exam-number]', '::before', '/ege-profil/topic-art.svg', 19);
  await playback(page, '.profile-clock', '.profile-clock-toggle');
  const task = page.locator('.profile-clock-number').nth(12);
  await task.focus();
  assert.match(await page.locator('.profile-clock-topic').innerText(), /№13/);
  assert.equal(await task.getAttribute('href'), await page.locator('.first-three-link[data-exam-number="13"]').getAttribute('href'));
}

async function withoutCanvas(page, course) {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.reload();
  const [routes, count] = {
    oge: ['a[data-oge-topic]', 25],
    'ege-baza': ['[data-exam-position] h2 a', 21],
    'ege-profil': ['.first-three-link[data-exam-number]', 19]
  }[course];
  assert.equal(await page.locator(routes + '[href]:visible').count(), count, course + ' without Canvas');
  if (course === 'oge') assert(await page.locator('.model-fallback').isVisible());
  if (course === 'ege-baza') {
    assert(await page.locator('.ocean-expedition-motion').isHidden());
    await page.locator('.ocean-expedition select').selectOption('15');
    assert.equal(await page.locator('.ocean-expedition-task').getAttribute('href'), '#task?pos=16');
    await page.locator('[data-exam-visual="stars"]').press('Enter');
    await page.locator('[data-star-position="17"]').tap();
    assert.equal(await page.locator('[data-sky-open]').getAttribute('href'), '#task?pos=17');
  }
  assert.equal(await page.locator('#model-pause:visible,[data-sky-pause]:visible,.profile-clock-toggle:visible').count(), 0);
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    for (const width of [320,1280]) {
      for (const [course, check] of [['oge',oge], ['ege-baza',base], ['ege-profil',profile]]) {
        const page = await browser.newPage({viewport:{width,height:800}, reducedMotion:'reduce', serviceWorkers:'block',
          isMobile:width === 320, hasTouch:width === 320, deviceScaleFactor:width === 320 ? 2 : 1});
        const requests = new Set(), errors = [];
        await page.route('**/*', route);
        page.on('request', r => requests.add(r.url()));
        page.on('pageerror', e => errors.push(e.message));
        page.on('response', r => { if (r.url().startsWith(origin + '/') && r.status() >= 400) errors.push(r.url()); });
        await page.goto(origin + '/' + course + '/');
        assert.deepEqual(errors, []);
        const saves = () => page.evaluate(() => Object.entries(localStorage));
        const before = await saves();
        await check(page, requests);
        assert.deepEqual(await saves(), before, 'viewing the map changed saved work');
        if (width === 320) {
          await withoutCanvas(page, course);
          assert.deepEqual(await saves(), before, 'fallback navigation changed saved work');
        }
        assert.deepEqual(errors, []);
        await page.close();
        console.log('PASS', course, width);
      }
    }
  } finally { await browser.close(); }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
