// node tools/home-speed.browser.cjs [project root]. All requests terminate in this test.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const origin = 'https://mathexam.space';
const tag = 'https://mc.yandex.ru/metrika/tag.js';
// SLOW_SCHOOL_UI=1 holds the menu/search script instead of the catalogue until FCP.
const delayed = '/assets/assistant/' + (process.env.SLOW_SCHOOL_UI === '1' ? 'school-discovery.js' : 'navigator-data.js');
const topics = ['drobi', 'schet', 'uravneniya', 'procenty', 'geometriya', 'ekzameny'];

async function run(browser, width, mode) {
  const full = mode === 'full';
  const context = await browser.newContext({
    viewport: {width, height: 840}, reducedMotion: 'reduce', serviceWorkers: 'block',
    // Test narrow viewports without a mobile viewport resize, which can suppress early CLS.
    javaScriptEnabled: mode !== 'no-js', hasTouch: width <= 760
  });
  const errors = [], external = [], missing = [];
  let release, books = 0;
  const gate = new Promise(resolve => { release = resolve; });
  try {
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) {
        external.push(url.origin + url.pathname);
        if (url.origin + url.pathname !== tag) return route.abort();
        return route.fulfill({contentType: 'application/javascript', body: '/* offline counter */'});
      }
      const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
      if (!file.startsWith(root + path.sep) || !fs.statSync(file, {throwIfNoEntry:false})?.isFile()) {
        missing.push(url.pathname);
        return route.abort();
      }
      if (url.pathname === '/assets/assistant/book-index.json') books++;
      if (mode === 'failed' && url.pathname.startsWith('/assets/assistant/')) return route.abort();
      if (full && url.pathname === delayed) await gate;
      return route.fulfill({path:file});
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    page.on('pageerror', err => errors.push(err.message));
    const fits = async () => assert(await page.evaluate(() =>
      document.documentElement.scrollWidth <= innerWidth + 1), 'horizontal overflow at ' + page.url());
    if (full) await page.addInitScript(() => {
      let start = 0, last = 0, sum = 0;
      window.homeCLS = 0;
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) {
          if (e.hadRecentInput) continue;
          if (!sum || e.startTime - last >= 1000 || e.startTime - start >= 5000) {
            start = e.startTime;
            sum = 0;
          }
          last = e.startTime;
          sum += e.value;
          window.homeCLS = Math.max(window.homeCLS, sum);
        }
      }).observe({type:'layout-shift', buffered:true});
    });
    const requested = full && page.waitForRequest(r => new URL(r.url()).pathname === delayed);
    await Promise.all([page.goto(origin + '/', {waitUntil:'commit'}), requested]);
    await page.locator('h1').waitFor();
    const doors = page.locator('#vybor .mx-doors > a:visible');
    await doors.nth(2).waitFor();
    await page.locator('#vybor a[href="#drobi"]').waitFor({state:'attached'});
    assert.deepEqual(await doors.evaluateAll(links=>links.map(a=>a.getAttribute('href'))),
      ['/catalog/?view=school','/catalog/?view=exam','/pedagogam/']);
    if (full) {
      await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length);
      await fits();
      release();
    }
    await page.waitForLoadState('load');
    await fits();
    if (full) {
      const field = page.locator('#mx-school-query');
      await field.waitFor();
      await page.waitForFunction(prefix => performance.getEntriesByType('resource')
        .some(entry => entry.name.startsWith(prefix)), tag);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const timing = await page.evaluate(prefix => ({
        fcp: performance.getEntriesByName('first-contentful-paint')[0].startTime,
        load: performance.getEntriesByType('navigation')[0].loadEventStart,
        counter: performance.getEntriesByType('resource').find(entry => entry.name.startsWith(prefix)).startTime,
        cls: +window.homeCLS.toFixed(4)
      }), tag);
      assert(timing.counter >= timing.load && timing.load > 0, 'counter started before load');
      assert(timing.cls <= 0.1, 'startup CLS above 0.1 at width ' + width + ': ' + timing.cls);
      assert.equal(await page.locator('#balObjects > *').count(), 0, 'hidden gallery built at startup');
      console.log('STARTUP', width, path.basename(delayed), JSON.stringify(timing));
      assert.equal(books, 0, 'textbook index downloaded before a query');
      if (width <= 760) {
        const button = page.getByRole('button', {name:'Разделы', exact:true});
        await button.press('Enter');
        assert.equal(await button.getAttribute('aria-expanded'), 'true');
        await fits();
        const section = page.locator('header [aria-controls="atlas-section-0"]');
        if (await section.count()) await section.press('Enter');
        const booksLink = page.locator('header nav a[href="/courses/"]');
        await booksLink.waitFor();
        await booksLink.press('Escape');
        if (await section.count()) {
          assert.equal(await section.getAttribute('aria-expanded'), 'false');
          await section.press('Escape');
        }
        assert.equal(await button.getAttribute('aria-expanded'), 'false');
        assert(await button.evaluate(el => el === document.activeElement));
      }
      for (const [q, href] of [
        ['ОГЭ 6 дроби', '/trainers/oge-task6-fractions.html'],
        ['Мерзляк 8, 2022, § 20, с. 164', '/school/merzlyak/#g8/p20'],
        ['Виленкин 6 ч. 1 п. 22 с. 142', '/school/index.html?course=vilenkin6#v6-unit/22'],
        ['Петерсон 7', '/school/index.html#book/source-101'],
        ['Макарычев 9 №79а', '/school/m9-exercises/index.html#79/0']
      ]) {
        await field.fill(q);
        await field.press('Enter');
        const result = page.locator('#mx-school-answer a[href="' + href + '"]');
        await result.waitFor();
        await fits();
        await result.press('Escape');
        assert(await field.evaluate(el => el === document.activeElement));
      }
      assert.equal(books, 1, 'textbook index must be reused');
    } else {
      const courses = page.locator('header nav a[href="/courses/"]');
      const toggle = page.locator('header .mx-menu-toggle');
      if (!(await courses.isVisible()) && await toggle.isVisible()) await toggle.press('Enter');
      if (!(await courses.isVisible())) await page.locator('header [aria-controls="atlas-section-0"]').press('Enter');
      await courses.waitFor();
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), origin + '/');
      const lessons = page.locator('[data-home-view], .picker-lesson, .mx-practice');
      assert.equal(await lessons.nth(20).getAttribute('href'), '/trainers/oge-task6-fractions.html', 'saved #otkryt-21');
    }
    const lab = page.locator('#home-title[href="#laboratoriya"]');
    for (const id of topics) {
      await lab.click();
      await page.locator('#laboratoriya').waitFor();
      await page.locator('#vybor a[href="#' + id + '"]').click();
      await page.locator('#' + id + ':target a[href^="/trainers/"]:visible').first().waitFor();
      await fits();
      await page.locator('#' + id + ' a[href="#vybor"]').click();
    }
    await page.locator('#vybor:target h1').waitFor();
    if (full) {
      await lab.click();
      await page.locator('.examples-link').click();
      await page.locator('#balObjects > *').first().waitFor({state:'attached'});
      const blocks = await page.locator('#balObjects > *').count();
      await page.locator('#balNext').click();
      const equation = await page.locator('#balEq').textContent();
      await page.locator('.gallery-back').click();
      await lab.click();
      await page.locator('.examples-link').click();
      assert.equal(await page.locator('#balObjects > *').count(), blocks);
      assert.equal(await page.locator('#balEq').textContent(), equation);
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(missing, []);
    assert.deepEqual(external, mode === 'no-js' ? [] : [tag]);
    if (full && width === 390) {
      for (const hash of ['#school-discovery','#%73chool-discovery','#mx-discover']) {
        await page.goto(origin + '/' + hash);
        await page.reload();
        await page.locator('#balObjects > *').first().waitFor({state:'attached'});
        assert.equal(await page.locator('#mx-discover .scene').count(), 10);
      }
      for (const param of ['embed','board','learning']) {
        await page.goto(origin + '/?' + param + '=1');
        assert.equal(await page.locator('[data-mx-school],#mx-school-query,#mx-school-style,#mx-school-script').count(), 0);
      }
      assert.deepEqual(errors, []);
    }
    console.log('PASS', width, mode);
  } finally {
    release();
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--host-resolver-rules=MAP * ~NOTFOUND']
  });
  try {
    for (const width of [320,390,760,768,1280]) {
      for (const mode of ['full','failed','no-js']) {
        try { await run(browser, width, mode); }
        catch (err) { console.error('FAIL', width, mode, err); process.exitCode = 1; }
      }
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
