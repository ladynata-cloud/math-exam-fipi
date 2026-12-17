'use strict';
// Test the actual printed fallback, both editions and the path back to the index.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const index = '/books/oge-links.html';
const practice = '/books/oge-practice/';

async function check(browser, width, js = true) {
  const page = await browser.newPage({
    viewport: {width, height: 740}, hasTouch: true, locale: 'ru-RU',
    javaScriptEnabled: js, reducedMotion: 'reduce', serviceWorkers: 'block'
  });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin !== origin) return route.abort();
    const file = path.resolve(root, '.' + u.pathname, u.pathname.endsWith('/') ? 'index.html' : '');
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) {
      if (['document','script','stylesheet'].includes(route.request().resourceType())) errors.push(u.pathname);
      return route.fulfill({status: 404});
    }
    return route.fulfill({path: file});
  });

  const form = page.getByRole('form', {name:'Найти упражнение по странице книги'});
  const book = form.getByRole('combobox', {name:'Издание книги'});
  const field = form.getByRole('textbox', {name:'Страница'});
  const button = form.getByRole('button', {name:'Открыть'});
  const link = form.getByRole('link', {name:'Указатель книги'});
  const start = edition => page.goto(origin + '/oge/?room=ignore&token=ignore' + (edition ? '&edition=' + edition : ''));
  const valid = () => field.evaluate(e => e.validity.valid);
  const arrive = async (url, expected) => {
    await page.waitForURL(u => u.pathname === url);
    assert.deepEqual(Object.fromEntries(new URL(page.url()).searchParams), expected);
  };
  await start();
  assert.equal(await book.inputValue(), '75');
  for (const target of [link, book, field, button]) {
    const box = await target.boundingBox();
    assert(box && box.height >= 44 && box.x >= 0 && box.x + box.width <= width + 1 && box.y + box.height <= 740, JSON.stringify(box));
  }
  assert(await form.evaluate(f => f.scrollWidth <= f.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1));
  if (!js) {
    await book.selectOption('79');
    await field.fill('79');
    await button.click();
    await arrive(index, {edition:'79', open:'1', p:'79'});
    assert(await page.locator('#book-edition-key summary').isVisible());
    assert.equal(await page.locator('article[data-lesson="52"] a.go').getAttribute('href'), '/trainers/oge-course/');
  } else {
    for (const value of ['', '05', '5e0', '1.5', '5,0', '-1', '0', '76', '79']) {
      await field.fill(value);
      assert.equal(await valid(), false, value);
    }
    await field.press('Enter');
    assert.equal(new URL(page.url()).pathname, '/oge/');
    assert.match(await field.evaluate(e => e.validationMessage), /PDF/);
    await book.press('ArrowDown');
    await book.press('Tab');
    assert(await field.evaluate(e => document.activeElement === e));
    assert(await valid());
    assert.equal(await link.getAttribute('href'), index + '?edition=79');
    await field.fill('80');
    assert.equal(await valid(), false);
    await field.fill('79');
    await button.tap();
    await arrive(practice, {edition:'79', t:'52', p:'79'});
    await page.goBack();
    await form.waitFor();
    assert.equal(await book.inputValue(), '79');
    assert.equal(await field.getAttribute('placeholder'), '1–79');
    await link.click();
    await arrive(index, {edition:'79'});
    assert.equal(await page.evaluate(() => document.referrer), '');
    assert.equal(await page.locator('#book-edition').inputValue(), '79');

    for (const [edition,p,t] of [['79','64','d03'], ['79','66','d01'], ['75','63','d03'], ['75','65','d01'], ['75','75','52'], ['79','31','40']]) {
      await start(edition);
      assert.equal(await book.inputValue(), edition);
      await field.fill(p);
      await field.press('Enter');
      await arrive(practice, {edition,t,p});
      assert(await page.locator('#answer').isVisible());
      if (p === '31') assert.match(await page.locator('#problem').innerText(), /√56/);
      await page.locator('#back').click();
      await arrive(index, {edition,p});
      assert.equal(await page.locator('#book-edition').inputValue(), edition);
      assert.equal(await page.locator('#book-query').inputValue(), p);
      assert.equal(await page.locator('article:visible').getAttribute('data-lesson'), t);
    }
    await start('79');
    await field.fill('11');
    await button.tap();
    await page.locator('#book-query').waitFor();
    await arrive(index, {edition:'79', p:'11'});
    assert(await page.locator('article:visible').count() > 1);
    await page.goBack();
    await book.selectOption('75');
    await field.fill('79');
    assert.equal(await valid(), false);
    assert.equal(await field.getAttribute('placeholder'), '1–75');
    assert.equal(await link.getAttribute('href'), index);
    await start('invalid');
    assert.equal(await book.inputValue(), '75');
    await field.fill('6');
    await field.press('Enter');
    await page.locator('#book-query').waitFor();
    await arrive(index, {edition:'75', p:'6'});
    assert(await page.locator('article:visible a[href^="https://fipi.ru/"]').isVisible());
  }
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || process.env.CHROME75});
  try {
    for (const width of [320,390,1280]) await check(browser, width);
    await check(browser, 320, false);
    console.log('OGE_BOOK_FALLBACK_OK');
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
