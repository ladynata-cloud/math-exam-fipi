'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const route = '/trainers/oge-basics/percentages/percent-of-number-and-whole.html';

async function verifyFont(browser, family) {
  const page = await browser.newPage({viewport: {width: 320, height: 640}});
  try {
    await page.route('**/*', async request => {
      const url = new URL(request.request().url());
      if (url.origin !== origin) return request.abort();
      const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
      if (!file.startsWith(root + path.sep)) return request.abort();
      await request.fulfill({path: file});
    });
    await page.goto(origin + route + '?start=part');
    await page.locator('body[data-basics-standalone="percent"] .part-intro-strip').waitFor();
    await page.evaluate(async family => {
      // Verify that this family is installed. A fallback would conceal the layout regression.
      await new FontFace('InstalledFontProbe', 'local("' + family + '")').load();
    }, family);
    await page.addStyleTag({content: 'body.percent-font-test,body.percent-font-test *{font-family:"' + family + '",sans-serif!important}'});
    await page.evaluate(() => document.body.classList.add('percent-font-test'));
    const input = page.locator('#practice-in');
    for (const control of [input, page.locator('#p-check')]) {
      const box = await control.boundingBox();
      assert(box && box.x >= 0 && box.x + box.width <= 321 && box.y >= 0 && box.y + box.height <= 640,
        family + ' first action outside 320 × 640: ' + JSON.stringify(box));
    }
    const nav = page.locator('nav.oge-wayfinding');
    assert(await nav.evaluate(el => Boolean(document.querySelector('#view-practice').compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)),
      'keyboard order follows the exercise before course return links');
    assert.deepEqual(await nav.locator('a').evaluateAll(anchors => anchors.map(a => a.getAttribute('href'))), ['/trainers/oge-course/', '/']);
    await input.fill('20');
    await input.press('Enter');
    assert.match(await page.locator('#p-fb').innerText(), /с поддержкой/);
    await page.goto(origin + route);
    await page.locator('body[data-basics-standalone="percent"]').waitFor();
    assert.equal(await page.locator('body > nav.oge-wayfinding').count(), 1, 'ordinary entrance keeps its original navigation');
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? {executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE} : {})});
  try {
    for (const font of ['Liberation Sans', 'DejaVu Sans']) await verifyFont(browser, font);
    console.log('PERCENT_FIRST_SCREEN_OK: field and check visible at 320 × 640 with two installed fonts; ordinary and keyboard routes preserved.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
