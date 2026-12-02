'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '../..');
async function serve() {
  const server = http.createServer(async (req, res) => {
    try {
      let file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
      assert(file.startsWith(root + path.sep));
      if ((await fs.stat(file)).isDirectory()) file = path.join(file, 'index.html');
      const mime = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json'};
      const data = await fs.readFile(file);
      res.writeHead(200, {'Content-Type': (mime[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8'}).end(data);
    } catch {res.writeHead(404).end();}
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return server;
}

async function exercise(browser, base, width) {
  const page = await browser.newPage({viewport: {width, height: 850}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(base + '/topics/lineynye-uravneniya/');
    await page.locator('a[href="/equations/linear-pilot/"]').first().click();
    await page.locator('#group-balance summary').click();
    const card = page.locator('#group-balance-app');
    const choose = s => card.locator('[data-gb-choice="' + s + '"]');
    const action = s => card.locator('[data-gb-action="' + s + '"]');
    const value = card.locator('[name=value]');
    const expression = card.locator('[name=expression]');
    const status = card.locator('[data-gb-status]');
    const submit = async (field, text) => {await field.fill(text); await field.press('Enter');};
    assert.equal(await choose('10−x').isVisible(), false);
    assert.equal(await card.locator('.gb-unit').count(), 0);
    await action('open-group').nth(1).press('Enter');
    assert.equal(await card.locator('.gb-unit').count(), 5);
    assert.equal(await card.locator('.gb-minus').count(), 1);
    assert.equal(await choose('10−x').isVisible(), false);
    await action('open-group').first().press('Enter');
    assert.equal(await card.locator('.gb-unit').count(), 10);
    assert.equal(await card.locator('.gb-minus').count(), 2);
    for (const [wrong, message] of [['10−x', /один раз/], ['10+2x', /знак/]]) {
      await choose(wrong).click(); assert.match(await status.innerText(), message);
    }
    await choose('10−2x').click(); await action('next').click();
    await submit(value, '3'); assert.match(await status.innerText(), /Сначала вычти/);
    await submit(value, '6'); assert.match(await status.innerText(), /10−x даёт 8/);
    await action('next').click();
    await submit(value, '2.9'); assert.match(await status.innerText(), /целым числом/);
    await submit(value, '3'); assert.match(await status.innerText(), /3 \+ 1 = 4/);
    await action('next').click();
    for (const [i, [eq, expansion, answer]] of [
      ['3(4−x) = x + 4', '12-3x', '2'], ['2(7−x) = x + 2', '-2х+14', '4']
    ].entries()) {
      assert((await card.locator('h3').innerText()).includes(eq));
      assert.equal(await expression.inputValue(), '');
      assert.equal(await value.inputValue(), '');
      assert.equal(await card.getByText('x = ' + answer, {exact: true}).count(), 0);
      if (i === 0 && width === 320) {
        await expression.fill('12−x'); await submit(value, answer);
        assert.match(await status.innerText(), /один раз/);
      }
      if (i === 1 && width === 1280) {
        await expression.fill('-2х+1 4'); await submit(value, answer);
        assert.match(await status.innerText(), /цифры слитно/);
      }
      if (width === 320) {
        await action('hint').click();
        assert.match(await status.innerText(), /Сколько раз/);
        assert.doesNotMatch(await status.innerText(), /12|14|[23]\s*[xх]/i);
        assert.equal(await value.inputValue(), i === 0 ? answer : '');
      }
      await expression.fill(expansion); await submit(value, answer);
      assert.match(await status.innerText(), / = 6 и .* = 6/);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await action('next').click();
    }
    const results = await card.locator('[data-gb-summary] li').allTextContents();
    assert.equal(results.length, 3); assert.match(results[0], /с разбором/);
    assert.match(results[1], width === 320 ? /с подсказкой/ : /с первой попытки без подсказки/);
    assert.match(results[2], width === 320 ? /с подсказкой/ : /после исправления/);
    assert.deepEqual(errors, []);
  } finally {await page.close();}
}
(async () => {
  const server = process.env.PILOT_BASE_URL ? null : await serve();
  const base = process.env.PILOT_BASE_URL || 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
    for (const width of [320, 1280]) await exercise(browser, base, width);
    console.log('Group balance: real topic entrance, both groups, feedback, substitution and two fresh equations at 320/1280.');
  } finally {
    if (browser) await browser.close();
    if (server) server.close();
  }
})().catch(error => {console.error(error); process.exitCode = 1;});
