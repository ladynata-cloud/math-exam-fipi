'use strict';
// Exercise the course previews on an isolated local copy, or on the public read-only site.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const origin = 'https://mathexam.space';
const live = process.env.EXAM_ENTRANCES_LIVE === '1';
const pages = [
  ['oge', 'gate', 'oge25.html?view=lesson', '#moveM'],
  ['ege-baza', 'digits', 'base21.html', '#pageTitle'],
  ['ege-profil', 'sine', 'profile13.html', '#idea']
];

async function route(request) {
  const url = new URL(request.request().url());
  if (url.origin !== origin || request.request().method() !== 'GET') return request.abort();
  if (live) return request.continue();
  const file = path.resolve(root, '.' + decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return request.fulfill({status:404});
  return request.fulfill({path:file});
}

async function math(scene, model) {
  const values = await scene.evaluate(el => {
    const input = el.querySelector('input'), states = [];
    for (let n = 0; n <= Number(input.max); n += Number(input.step || 1)) {
      input.value = n;
      input.dispatchEvent(new Event('input'));
      const read = selector => el.querySelector(selector)?.textContent;
      states.push({
        n, result: read('.sample-reading'), offset: read('[data-distance]'),
        point: el.querySelector('[data-point]')?.getAttribute('cx'),
        route: el.querySelector('[data-route]')?.getTotalLength(),
        tens: Array.from(el.querySelectorAll('[data-middle]'), digit => digit.textContent),
        chordY: el.querySelector('[data-height]')?.getBBox().y,
        triangle: el.querySelector('[data-projection]')?.getBBox().height,
        hands: Array.from(el.querySelectorAll('[data-hand]'), arrow => arrow.getAttribute('transform'))
      });
    }
    return states;
  });
  assert.equal(values.length, {gate:41, digits:10, sine:91}[model]);
  for (const {n, result, offset, point, route, tens, hands, chordY, triangle} of values) {
    if (model === 'gate') {
      assert.equal(Number(point), 100 + 16 * n);
      assert.equal(offset, 'HM = ' + String(n).replace('.', ','));
      const length = Math.sqrt(36 + n*n) + Math.sqrt(81 + (20-n)**2);
      assert.ok(Math.abs(route / 16 - length) < .001, 'drawn path at HM = ' + n);
      assert.ok(Math.abs(Number(result.split(' ').pop().replace(',', '.')) - length) <= .005);
      if (n === 8) assert.equal(result, 'AM + MB = 25');
    } else if (model === 'digits') {
      assert.deepEqual(tens, [String(n), String(n)]);
      assert.equal(result, '4' + n + '1 − 1' + n + '4 = 297');
    } else {
      const height = 89 * Math.sin(n * Math.PI / 180);
      assert.ok(Math.abs(chordY + height) < .01 && Math.abs(triangle - height) < .01, 'projection at ' + n + '°');
      assert.deepEqual(hands, [-n, n-180].map(a => 'rotate(' + a + ')'));
      assert.equal(result, 'sin ' + n + '° = sin ' + (180-n) + '°');
    }
  }
}

// Allow intersection and media-query change events to reach the component
// before a subsequent scroll or key press.
async function afterPaint(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function playback(page, scene, url) {
  // At this height a phone starts above the demonstration. Use actual viewport
  // changes so the browser delivers both entry and exit notifications.
  await page.setViewportSize({width:390, height:650});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(url);
  const button = scene.locator('button');
  await button.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await afterPaint(page);
  const state = () => scene.evaluate(el => ({
    value:el.querySelector('input').value,
    reading:el.querySelector('.sample-reading').textContent,
    playing:!!el.querySelector('button[data-playing]')
  }));
  const enter = () => scene.evaluate(el => el.scrollIntoView({block:'center', behavior:'instant'}));
  const leave = () => scene.evaluate(el => window.scrollBy({
    top:el.getBoundingClientRect().bottom + 60, behavior:'instant'
  }));
  const initial = await state();
  assert.equal(initial.playing, false, url + ' started before the preview was in view');
  await enter();
  await page.waitForFunction(start => {
    const el = document.querySelector('exam-experiment');
    return el.querySelector('button[data-playing]') && el.querySelector('input').value !== start.value &&
      el.querySelector('.sample-reading').textContent !== start.reading;
  }, initial, {timeout:8000});
  await scene.locator('button:not([data-playing])').waitFor({timeout:10000});
  assert.deepEqual(await state(), initial, url + ' did not restore the initial example');

  await leave();
  await afterPaint(page);
  assert(await scene.evaluate(el => el.getBoundingClientRect().bottom < 0));
  await enter();
  await page.waitForTimeout(300);
  assert.deepEqual(await state(), initial, url + ' repeated on re-entry');
  await button.press('Enter');
  await scene.locator('button[data-playing]').waitFor({timeout:2000});
  await leave();
  await scene.locator('button:not([data-playing])').waitFor({timeout:1500});
  const stopped = await state();
  await page.waitForTimeout(300);
  assert.deepEqual(await state(), stopped, url + ' kept moving offscreen');
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    for (const [slug, model, lesson, selector] of pages) {
      const page = await browser.newPage({reducedMotion:'reduce', viewport:{width:390,height:844}});
      await page.route('**/*', route);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => { if (r.url().includes('/assets/exam-') && !r.ok()) errors.push(r.url()); });
      const url = origin + '/' + slug + '/';
      await page.goto(url);
      const scene = page.locator('exam-experiment[data-model="' + model + '"]');
      const range = scene.getByRole('slider'), button = scene.getByRole('button', {name:/Показать|Стоп/});
      await range.waitFor();
      for (const [width,height] of [[320,740],[390,844],[768,980],[1024,768],[1280,680],[1440,960]]) {
        await page.setViewportSize({width,height});
        assert.equal(await page.locator('h1').count(),1);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), slug + ' overflows ' + width);
        assert(await scene.evaluate(el => el.scrollWidth <= el.clientWidth+1));
        assert(await button.evaluate(el => {
          const b = el.getBoundingClientRect(), x=b.x+b.width/2, y=b.y+b.height/2;
          return b.height >= 44 && (y >= innerHeight || y < 0 || el.contains(document.elementFromPoint(x,y)));
        }), 'accessible play button on ' + slug + ' ' + width);
      }
      await scene.scrollIntoViewIfNeeded();
      assert.equal(await button.getAttribute('data-playing'), null);
      const imageWidth = await scene.locator('svg[role="img"]').evaluate(async svg => {
        const background = getComputedStyle(svg).backgroundImage;
        const url = background.match(/url\("([^"]+)"\)/)?.[1];
        if (!url) return 0;
        const image = new Image();
        image.src = url;
        await image.decode();
        return image.naturalWidth;
      });
      assert(imageWidth >= 1000, slug + ' missing high-resolution illustration');
      await math(scene, model);
      assert.equal(await scene.evaluate(el => el.getAnimations({subtree:true}).filter(a => a.playState === 'running').length),
        0, slug + ' animated while reduced motion was enabled');
      await range.press('Home');
      await range.press('ArrowRight');
      assert.equal(Number(await range.inputValue()), model === 'gate' ? .5 : 1);
      await scene.locator('summary').press('Enter');
      assert(await scene.locator('.sample-tip p').isVisible());
      await scene.locator('summary').press('Enter');
      await page.emulateMedia({reducedMotion:'no-preference'});
      await afterPaint(page);
      const initial = await range.inputValue();
      await button.press('Enter');
      await page.waitForFunction(value => document.querySelector('exam-experiment input').value !== value, initial);
      await button.press('Enter');
      const frozen = await range.inputValue();
      await page.waitForTimeout(300);
      assert.equal(await range.inputValue(), frozen);
      await button.press('Enter');
      await page.emulateMedia({reducedMotion:'reduce'});
      await scene.locator('button:not([data-playing])').waitFor();
      assert.equal(await page.evaluate(() => localStorage.length), 0);
      if (model === 'digits') {
        await page.locator('[data-nav="today"]').click();
        await scene.waitFor({state:'detached'});
        await page.locator('[data-nav="map"]').click();
        await range.waitFor();
        assert.equal(await range.inputValue(), '2');
        assert.equal(await page.locator('[data-exam-jump]').count(), 21);
      }
      await scene.locator('.sample-open').click();
      await page.waitForURL(origin + '/exam-lab/' + lesson);
      await page.locator(selector).waitFor();
      await playback(page, scene, url);
      assert.deepEqual(errors, []);
      await page.close();

      const fallback = await browser.newPage({javaScriptEnabled:false, viewport:{width:320,height:740}});
      await fallback.route('**/*', route);
      await fallback.goto(url);
      assert(await fallback.locator('a[href="/exam-lab/' + lesson + '"]').first().isVisible());
      assert.equal(await fallback.locator('exam-experiment input:visible').count(), 0);
      await fallback.close();
      console.log(slug, 'OK');
    }
  } finally { await browser.close(); }
  console.log('EXAM_ENTRANCES_OK', live ? 'live' : 'local');
}

run().catch(e => { console.error(e); process.exitCode = 1; });
