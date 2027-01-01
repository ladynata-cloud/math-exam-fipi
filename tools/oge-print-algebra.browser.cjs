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

async function checkRoundingOnPhone(page) {
  const visible = async selector => {
    const box = await page.locator(selector).boundingBox();
    assert(box && box.y >= -1 && box.y + box.height <= page.viewportSize().height + 1, selector + ' in view');
  };
  const prompt = await page.locator('#prompt').innerText();
  const number = Number(prompt.match(/^Округли число (\d+) до сотен/)[1]);
  const hundreds = page.locator('#digits button').nth(0);
  const tens = page.locator('#digits button').nth(1);
  await tens.tap();
  await visible('#fb.err');
  await page.tap('#hint');
  await visible('#fb.tip');
  assert.equal(await page.inputValue('#ans'), '');
  await hundreds.tap();
  await tens.tap();
  await visible('#decision');
  await page.tap(number % 100 >= 50 ? '#up' : '#keep');
  await page.fill('#ans', '1');
  await page.press('#ans', 'Enter');
  await visible('#fb.err');
  await page.fill('#ans', String(Math.round(number / 100) * 100));
  await page.tap('#check');
  await visible('#fb.ok');
  await page.tap('#next');
  await visible('#prompt');
  await visible('#digits');
  assert.notEqual(await page.locator('#prompt').innerText(), prompt);
  assert(await hundreds.evaluate(button => button === document.activeElement));
}

async function checkLauncher(page, id, width) {
  const host = page.locator('#maxexam-public-assistant');
  const launcher = host.locator('.launcher');
  const compact = width <= 600 && (id === 'd05' || id === 'd07');
  assert.equal(await host.getAttribute('data-oge-inline'), compact ? 'bar' : null);
  assert.equal(await launcher.evaluate(e => getComputedStyle(e).position), compact ? 'absolute' : 'fixed');
  if (!compact) return;
  const row = await page.locator('nav.oge-wayfinding').boundingBox();
  const box = await launcher.boundingBox();
  const home = await page.locator('nav.oge-wayfinding > a[href="/"]').boundingBox();
  const controls = await page.locator('nav.oge-wayfinding').locator('a:visible,button:visible').all();
  assert(row.height <= 58 && box.y >= row.y && box.y + box.height <= row.y + row.height);
  assert(box.width >= 44 && box.height >= 44 && box.x + box.width <= row.x + row.width);
  for (const control of controls) {
    const rect = await control.boundingBox();
    assert(rect.x >= home.x && rect.x + rect.width <= box.x, 'Home stays left and help stays clear of navigation');
  }
  const action = page.locator(id === 'd05' ? '#estimate-check' : '.task-card:visible input.ans').first();
  assert((await action.boundingBox()).y >= box.y + box.height);
  await launcher.tap();
  await host.locator('.panel').waitFor();
  await page.keyboard.press('Escape');
  assert(await host.locator('.panel').isHidden());
  assert(await launcher.evaluate(e => e.getRootNode().activeElement === e));
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || process.env.CHROME75});
  try {
    for (const width of [320, 390, 1280]) {
      const page = await browser.newPage({viewport:{width, height:715}, hasTouch:width <= 390, serviceWorkers:'block'});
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
        for (const edition of ['75', '79']) for (const p of pages) {
          const pdf = edition === '79';
          if (pdf) {
            await page.goto(origin + '/books/oge-links.html?edition=79&p=' + p + '#find-topic');
            const target = new URL(url);
            target.searchParams.set('edition', edition);
            await page.locator('article[data-lesson="' + id + '"] a.go').click();
            await page.waitForURL(target.href);
          } else {
            await page.goto(url);
          }
          const box = await page.locator(control).first().boundingBox();
          assert(box && box.y >= 0 && box.y + box.height <= 715, file + ' first action in view at ' + width);
          assert((await extra.boundingBox()).y > box.y + box.height, 'Supplementary examples follow the task');
          assert.equal(await extra.locator('details').count(), 2);
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
          if (p === pages[0]) await checkLauncher(page, id, width);
          const link = entry.locator('a[href="/books/oge-practice/?edition=' + edition + '&t=' + id + '&p=' + p + '"]');
          assert((await link.boundingBox()).height >= 44);
          await page.locator('nav.oge-wayfinding a').last().focus();
          await page.keyboard.press('Tab');
          // Both books use the same printed rounding URLs. A direct visit also offers ЕГЭ.
          const picker = page.locator('nav.oge-wayfinding button[aria-controls="reader-levels"]');
          if (!pdf && file.startsWith('rounding-stepwise.html')) {
            assert(await picker.evaluate(button => button === document.activeElement));
            await page.keyboard.press('Tab');
          } else {
            assert.equal(await picker.count(), 0);
          }
          const course = entry.locator('a').first();
          assert.equal(await course.getAttribute('href'), pdf ? '/oge/?edition=79#all-topics' : '/oge/#all-topics');
          assert(await course.evaluate(a => a.getRootNode().activeElement === a));
          if (width <= 390 && id === 'd10') await checkRoundingOnPhone(page);
          await link.press('Enter');
          await page.locator('#task').waitFor();
          assert.match(await page.locator('#title').innerText(), topic);
          assert.equal(new URL(page.url()).searchParams.get('edition'), edition);
          assert.equal(new URL(page.url()).searchParams.get('p'), String(p));
          await page.locator('#back').click();
          await page.waitForURL(u => u.pathname === '/books/oge-links.html');
          assert.equal(await page.locator('#book-edition').inputValue(), edition);
          assert.equal(await page.locator('#book-query').inputValue(), String(p));
          assert(await page.locator('article[data-lesson="' + id + '"]').isVisible());
        }
        if (id === 'd06' && width === 320) {
          // The first example has a short instruction. Check a repeated visit
          // with the full quadratic formula and wider Cyrillic glyphs too.
          await page.goto(url);
          await page.addStyleTag({content:'body, header.site h1, #m4-heading, #m4-taskline {font-family:"DejaVu Sans",sans-serif!important}'});
          await entry.locator('nav').evaluate(nav => { nav.style.fontFamily = '"DejaVu Sans",sans-serif'; });
          await page.locator('#task11-settings > summary').tap();
          await page.locator('#m4-chips [data-t="t41"]').tap();
          const checkTopic = async () => {
            assert(await page.locator('#m4-heading').evaluate(h => h === document.activeElement));
            const task = await page.locator('#m4-taskline').boundingBox();
            assert(task && task.y >= 0 && task.y + task.height <= 715, 'New question shown immediately');
          };
          await checkTopic();
          const power = page.locator('#m4-taskline sup');
          assert(await power.isVisible());
          assert.equal(await power.textContent(), '2');
          const graph = await page.locator(control).first().boundingBox();
          assert(graph && graph.y >= 0 && graph.y + graph.height <= 715, 'Full quadratic and graphs fit on a phone');
          // Also check initial layout when the header is in view.
          assert(await page.locator(control).first().evaluate(e => e.getBoundingClientRect().bottom + scrollY <= 715));
          await page.locator('#m4-next').tap();
          await checkTopic();
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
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
          assert.equal(await page.locator('#maxexam-public-assistant[data-oge-inline]').count(), 0);
        }
      }
      assert.deepEqual(errors, []);
      await page.close();
      console.log('OGE_PRINTED_ALGEBRA_OK', width, '6 URLs, 2 editions, 14 returns');
    }
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
