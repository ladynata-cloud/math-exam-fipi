'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const pageUrl = origin + '/trainers/oge-basics/fraction-common-denominator.html';
const mime = {'.js':'text/javascript', '.css':'text/css', '.html':'text/html'};

async function exercise(browser, width) {
  const page = await browser.newPage({viewport:{width, height:640}});
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = path.resolve(root, '.' + url.pathname);
    if (!file.startsWith(root + path.sep)) return route.abort();
    try {
      await route.fulfill({body:await fs.readFile(file), contentType:mime[path.extname(file)] || 'application/octet-stream'});
    } catch { await route.fulfill({status:404, body:''}); }
  });
  const lesson = page.locator('#fs-entry');
  const field = name => lesson.locator('#fs-' + name);
  const fill = (name, value) => field(name).fill(String(value));
  const check = () => lesson.locator('form button').click();
  const notice = () => lesson.locator('[role=status]').innerText();
  try {
    await page.goto(pageUrl + '?start=strips');
    await field('parts').waitFor();
    assert(await page.locator('#view-home').isHidden());
    assert(await lesson.locator('form button').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
    for (const [grid, feedback, lines] of [[10,'внутри',18],[24,'Подходит!',46],[4,'нижней',6]]) {
      await fill('parts', grid);
      await check();
      assert((await notice()).includes(feedback));
      assert.equal(await lesson.locator('.fs-seam').count(), lines);
    }
    await fill('parts', 12);
    await field('parts').press('Enter');
    await fill('left', 3);
    await fill('right', 1);
    await check();
    assert((await notice()).includes('нижнюю'));
    await page.reload();
    assert.equal(await field('left').inputValue(), '3');
    assert.equal(await field('right').inputValue(), '1');
    assert((await notice()).includes('нижнюю'));
    await fill('right', 2);
    await check();
    assert(await lesson.locator('.fs-combined').isVisible());
    await fill('top', 10);
    await fill('bottom', 24);
    await check();
    assert.equal(await lesson.locator('.fs-bars').count(), 0);
    if (width === 320) {
      await fill('top', 2);
      await fill('bottom', 15);
      await check();
      assert((await notice()).includes('Сложены знаменатели'));
      await lesson.getByRole('button', {name:'Показать полоски'}).click();
      await fill('parts', 36);
      await check();
      assert((await notice()).includes('Подходит!'));
      await fill('parts', 18);
      await check();
      await fill('left', 3);
      await fill('right', 2);
      await check();
    }
    await fill('top', 5);
    await fill('bottom', 18);
    await check();
    await page.reload();
    await lesson.getByText('Оба примера решены').waitFor();
    assert((await lesson.innerText()).includes(width === 320 ? 'с полосками' : 'с первой попытки'));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await lesson.locator('.fs-footer a').click();
    await page.locator('#fg-select').waitFor();
    assert.equal(await lesson.count(), 0);
    await page.getByText('Начать с двух дробных полосок').click();
    await lesson.getByText('Оба примера решены').waitFor();
    await page.goto(pageUrl + '?start=strips&board=1');
    assert.equal(await lesson.count(), 0);
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    for (const width of [320, 390, 1280]) await exercise(browser, width);
    console.log('FRACTION_STRIPS_OK (320, 390, 1280)');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
