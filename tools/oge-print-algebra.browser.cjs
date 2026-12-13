'use strict';
// Public book links, the native exercise and the practice page all run locally.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const cases = [
  ['oge-task9-equations.html', 'd07', [34], '.task-card:visible input.ans', /Уравнения/],
  ['oge-task11-graphs-trainer.html', 'd06', [38], '#m4-graphs .gitem', /графики функций/],
  ['rounding-stepwise.html', 'd08', [13], '#digits button', /десятков и сотен/],
  ['rounding-stepwise.html?place=1', 'd09', [11], '#digits button', /до десятков/],
  ['rounding-stepwise.html?place=2', 'd10', [11], '#digits button', /до сотен/],
  ['oge-basics/multiplication-division/quotient-estimate.html', 'd05', [11, 13], '#estimate-answer', /цифры частного/]
];

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || process.env.CHROME75});
  try {
    for (const width of [320, 390, 1280]) {
      const page = await browser.newPage({viewport:{width, height:715}, serviceWorkers:'block'});
      page.setDefaultTimeout(4500);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        return route.fulfill({path:path.join(root, url.pathname, url.pathname.endsWith('/') ? 'index.html' : '')});
      });
      const entry = page.locator('[data-oge-book-entry]');
      const extra = page.locator('[data-oge-book-extras]');
      for (const [file, id, pages, control, topic] of cases) {
        const url = origin + '/trainers/' + file;
        for (const p of pages) {
          await page.goto(url);
          const box = await page.locator(control).first().boundingBox();
          assert(box && box.y >= 0 && box.y + box.height <= 715, file + ' first action in view at ' + width);
          assert((await extra.boundingBox()).y > box.y + box.height, 'Supplementary examples follow the task');
          assert.equal(await extra.locator('details').count(), 2);
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
          const link = entry.locator('a[href="/books/oge-practice/?edition=75&t=' + id + '&p=' + p + '"]');
          assert((await link.boundingBox()).height >= 44);
          await page.locator('nav.oge-wayfinding a').last().focus();
          await page.keyboard.press('Tab');
          assert(await entry.locator('a').first().evaluate(a => a.getRootNode().activeElement === a));
          await link.press('Enter');
          await page.locator('#task').waitFor();
          assert.match(await page.locator('#title').innerText(), topic);
          assert.equal(new URL(page.url()).searchParams.get('p'), String(p));
          await page.locator('#back').click();
          await page.waitForURL(u => u.pathname === '/books/oge-links.html');
          assert.equal(await page.locator('#book-query').inputValue(), String(p));
          assert(await page.locator('article[data-lesson="' + id + '"]').isVisible());
        }
        if (id === 'd08') {
          await page.goto(url);
          await page.locator('#rounding-options summary').click();
          await page.locator('#place').selectOption('3');
          assert.equal(await entry.isVisible(), false);
          await page.locator('#place').selectOption('2');
          assert(await entry.locator('a[href*="t=d10&p=11"]').isVisible());
        }
        for (const mode of ['board=1', 'embed=1']) {
          await page.goto(url + (url.includes('?') ? '&' : '?') + mode);
          assert.equal(await entry.count(), 0);
        }
      }
      assert.deepEqual(errors, []);
      await page.close();
      console.log('OGE_PRINTED_ALGEBRA_OK', width, '6 direct URLs, 7 returns');
    }
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
