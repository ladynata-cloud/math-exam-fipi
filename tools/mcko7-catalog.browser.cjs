'use strict';
// Same static server and browser setup as mcko-practice.browser.cjs.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const origin = process.env.MCKO_ORIGIN || 'http://localhost:8183';

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.route('**/*', route => new URL(route.request().url()).origin === origin
      ? route.continue() : route.abort());
    page.setDefaultTimeout(5000);
    await page.goto(origin + '/mcko/');
    assert.equal(await page.locator('.exam a').first().getAttribute('href'), '/mcko/7-klass-baza-1/');
    assert.equal(await page.locator('.exam a').last().getAttribute('href'), '/mcko/7-klass-baza-1/#teacher');
    assert.equal(await page.locator('.exam').isVisible(), true);
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({width, height: 850});
      await page.click('a[href="#class7"]');
      // The shared masthead retires the old brand. Its fallback stays
      // in the DOM, so require exactly one visible link with a usable target.
      const visibleHome = page.locator('header a[href="/"]:visible');
      assert.equal(await visibleHome.count(), 1);
      const home = await visibleHome.boundingBox();
      const masthead = await page.locator('#mx-shell').boundingBox();
      const next = await page.locator('header a[href="/trainers/#vpr"]').boundingBox();
      const nav = await page.locator('header nav[aria-label="Разделы"]').boundingBox();
      assert.ok(home && home.width >= 70 && home.height >= 44 && home.y + home.height <= next.y,
        'Logo and section links are separate at ' + width);
      assert.ok(home.y >= masthead.y && home.y + home.height <= masthead.y + masthead.height &&
        home.x >= masthead.x && home.x + home.width <= masthead.x + masthead.width,
        'Logo is contained in the header at ' + width);
      assert.ok(next.y >= nav.y && next.y + next.height <= nav.y + nav.height,
        'Section link stays inside the local navigation at ' + width);
      assert.equal(await page.locator('#catalog iframe').count(), 0);
      assert.equal(await page.locator('.exam a:visible').count(), 2);
      if (process.env.MCKO_SHOTS) {
        await page.screenshot({path: process.env.MCKO_SHOTS + '/catalog-' + width + '.png'});
      }
      for (let grade = 4; grade <= 11; grade++) {
        await page.click('a[href="#class' + grade + '"]');
        const active = page.locator('article:visible');
        assert.equal(await active.getAttribute('id'), 'class' + grade);
        assert.ok(await active.locator('.topics a').count() >= 4);
        if ([7,8,10].includes(grade)) {
          await page.click('[data-filter="adv"]');
          assert.equal(await active.locator('.practice .run:visible').count(), 2);
          assert.equal(await page.locator('.exam').isVisible(), false);
          await page.click('[data-filter=""]');
          assert.equal(await active.locator('.practice .run:visible').count(), 4);
        } else {
          assert.equal(await page.locator('#levels').isVisible(), false);
        }
        const summary = active.locator('summary').first();
        await summary.click();
        assert.ok(await active.locator('details .run:visible').count() > 0);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          'Grade ' + grade + ' at ' + width);
        await summary.click();
      }
    }
    await page.goto(origin + '/mcko/#class8-adv');
    await page.reload();
    await page.locator('#class8 [data-filter="adv"][aria-pressed="true"]').waitFor();
    await page.click('[data-filter="base"]');
    assert.equal(page.url(), origin + '/mcko/#class8-base');
    await page.goBack();
    await page.locator('#class8 [data-filter="adv"][aria-pressed="true"]').waitFor();
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {writeText: async url => {window.copiedURL = url}}
      });
    });
    await page.click('#copy-class');
    assert.equal(await page.evaluate(() => window.copiedURL), origin + '/mcko/#class8-adv');
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {value: undefined});
    });
    await page.click('#copy-class');
    assert.equal(await page.inputValue('#copy-fallback'), origin + '/mcko/#class8-adv');
    assert.deepEqual(errors, []);
    const html = await browser.newPage({javaScriptEnabled: false});
    await html.goto(origin + '/mcko/#class4');
    assert.equal(await html.locator('article:visible').count(), 8);
    assert.equal(await html.locator('#controls').isVisible(), false);
    console.log('MCKO catalog OK, 8 grades, 4 widths, level links, history, sharing and static HTML');
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error);process.exitCode=1});
