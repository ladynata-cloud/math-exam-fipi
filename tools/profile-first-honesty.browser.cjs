'use strict';
// Run with Playwright installed. Optionally set CHROMIUM_EXECUTABLE_PATH.
// All requests and learner histories stay inside a disposable local context.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const KEY = 'mathexam.profileStart2027.v1';
const CHECK = 'mathexam.profileCheckpoint.v1';
const server = http.createServer((req, res) => {
  try {
    const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let file = path.resolve(ROOT, '.' + name);
    if (!file.startsWith(ROOT + path.sep)) return res.writeHead(403).end();
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml' };
    res.writeHead(200, { 'Content-Type': (types[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8' });
    res.end(fs.readFileSync(file));
  } catch { res.writeHead(404).end(); }
});
async function run(browser, width, scenario) {
  const context = await browser.newContext({ viewport: { width, height: 860 } });
  const origin = 'http://127.0.0.1:' + server.address().port;
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(4500);
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const open = hash => page.goto(origin + '/ege-profil/start/#' + hash);
  const saved = (key = KEY) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const submit = async (input, checkpoint = false) => {
    await page.fill('#answer', input);
    await page.click(checkpoint ? '#checkpoint-submit' : '#submit-answer');
    return page.locator(checkpoint ? '#checkpoint-feedback' : '#feedback').innerText();
  };
  const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'horizontal overflow at ' + width);
  try {
    await scenario({ page, open, saved, submit, fits });
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}
async function practice({ page, open, saved, submit, fits }) {
  const cases = [
    ['expr-roots', [['√12*√27', '18'], ['√175 / √7', '5']]],
    ['expr-powers', [['(4^3*4^2)/4^3', '16'], ['(2^6*2^−2)/2^5', '1/2']]],
    ['applied-formula', [['4200*3*20', '252000'], ['180^2/60', '540']]],
    ['algebra-cosine', [['sqrt(1-(-7/25)^2)', '0,96'], ['-sqrt(1-(20/29)^2)', '−21 / 29']]]
  ];
  for (const [id, pairs] of cases) {
    await open('practice/' + id + '/independent');
    for (const [index, [expression, result]] of pairs.entries()) {
      if (index) await page.click('#another');
      assert.match(await submit(expression), /Попытка не потрачена/);
      assert(await page.locator('#next').isHidden());
      await fits();
      await page.reload();
      assert.equal(await page.inputValue('#answer'), expression);
      const session = (await saved()).sessions[id + ':independent'];
      assert.equal(session.wrong, false);
      assert.equal(session.submissions.steps.length, 0);
      assert.match(await submit(result), /^Верно/);
      await page.click('#next');
      assert.equal((await saved()).records[id].independent.length, index + 1);
    }
  }
  await open('practice/expr-roots/guided');
  assert.match(await submit('18*8'), /^Верно/);
  await open('practice/expr-powers/plan');
  assert.match(await submit('2^(4+3-5)'), /^Верно/);
  await open('practice/expr-fractions/independent');
  assert.match(await submit('5'), /Пока не сходится/);
  assert.match(await submit('4'), /^Верно/);
  await page.click('#next');
  assert.equal((await saved()).records['expr-fractions'].independent.length, 0);
  await open('practice/geo-angles/independent');
  for (const [idx, answer] of ['80', '78', '49', '80'].entries()) {
    if (idx) await page.click('#another');
    if (idx < 2) await page.click('#hint');
    assert.match(await submit(answer), /^Верно/);
    await page.click('#next');
  }
  await open('progress');
  await page.reload();
  const topic = await page.locator('[data-progress-topic="geo-angles"]').textContent();
  assert.match(topic, /С опорой: 2 разных задач/);
  assert.match(topic, /Новые самостоятельно: 1 из 3/);
  assert.match(topic, /Знакомые без ошибок и подсказок: 1/);
  assert.equal((await saved()).records['geo-angles'].guided.length, 0);
}
async function checkpoint({ page, open, saved, submit, fits }) {
  // Authored answers, independent of the runtime answer key.
  const rounds = [
    ['0,4', '2', '15', '-8', '16', '6', '252000', '0,665', '7', '3', '3', '15'],
    ['0,6', '-2', '15', '7', '1/2', '9', '540', '0,95', '1', '-0,5', '15', '6'],
    ['0,25', '1,5', '30', '3', '3', '104', '220', '0,0576', '2', '0', '10', '18'],
    ['0,35', '1', '80', '11', '24/25', '294', '5', '0,3', '9', '-1', '16']
  ];
  await open('checkpoint');
  for (const [round, answers] of rounds.entries()) {
    if (round) await page.click('#checkpoint-again');
    for (const [index, expected] of answers.entries()) {
      if (!round && [4, 6].includes(index)) {
        const draft = index === 4 ? '(4^3*4^2)/4^3' : '4200*3*20';
        assert.match(await submit(draft, true), /Попытка не потрачена/);
        await page.reload();
        assert.equal(await page.inputValue('#answer'), draft);
        assert.equal((await saved(CHECK)).round.items[index].submitted, false);
      }
      assert.match(await submit(expected, true), /Ответ верный/);
      await page.click('#checkpoint-next');
    }
    if (round === 3) {
      assert.match(await page.innerText('main h1'), /Новые условия закончились.*№12/);
      await page.click('#checkpoint-next');
    }
    await page.reload();
    const count = answers.length;
    assert.match(await page.innerText('#checkpoint-score'), new RegExp('^' + count + ' из ' + count));
    assert.match(await page.innerText('#checkpoint-coverage'), new RegExp(count + ' из 12'));
    await fits();
  }
  assert.equal((await saved(CHECK)).history.length, 4);
  assert.equal((await saved()).records['expr-powers'].independent.length, 3);
}
(async () => {
  let browser;
  try {
    await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, headless: true, args: ['--no-sandbox'] });
    for (const width of [390, 1280]) {
      await run(browser, width, practice);
      await run(browser, width, checkpoint);
      console.log('PROFILE_FIRST_HONESTY_OK', width);
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
