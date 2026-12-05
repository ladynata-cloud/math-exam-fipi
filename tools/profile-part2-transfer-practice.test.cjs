'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const os = require('node:os');
const vm = require('node:vm');
const test = require('node:test');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const slug = 'ege-profil-part-two';
const folder = path.join(root, 'downloads/trainers', slug);
const scope = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(root, 'ege-profil/part-two/transfer-practice-data.js'), 'utf8'), scope);
const cards = JSON.parse(JSON.stringify(scope.window.ProfilePartTwoTransferCards));
const legacy = 'mathExam.profile.partTwo.v1.';

test('each reviewed variation has a stable URL, distinct title and two written solutions', () => {
  assert.equal(cards.length, 28);
  assert.equal(new Set(cards.map(card => card.title)).size, 28);
  for (let number = 13; number <= 19; number++) {
    const group = cards.filter(card => card.number === number);
    assert.deepEqual(group.map(card => card.id), [1, 2, 3, 4].map(k => 'new-transfer-' + number + '-' + k));
    for (const card of group) {
      assert(card.anchor && card.question && card.change);
      for (const key of ['baseSolution', 'changedSolution', 'rubric']) assert(card[key].length >= 2);
      assert.doesNotMatch(JSON.stringify(card), /sin\(nx\)|cos\(nx\)|\$\{|\bundefined\b/);
    }
  }
});

async function server(t) {
  const mimes = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json'};
  const app = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const file = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    fs.readFile(file, (error, bytes) => {
      if (error) return res.writeHead(404).end();
      res.writeHead(200, { 'Content-Type': (mimes[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8' }).end(bytes);
    });
  });
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  t.after(async () => { app.closeAllConnections(); await new Promise(resolve => app.close(resolve)); });
  return 'http://127.0.0.1:' + app.address().port + '/ege-profil/part-two/';
}

async function exercise(page, base, card) {
  await page.goto(base + '#transfer-check/' + card.id);
  const action = name => page.locator('[data-transfer-action="' + name + '"]');
  await action('change').click();
  assert(await page.locator('#transfer-base').evaluate(el => el === document.activeElement));
  assert.equal(await action('compare').count(), 0);
  const first = 'Начну с исходного условия. <b>Моя запись</b>';
  await page.locator('#transfer-base').fill(first);
  await page.reload();
  assert.equal(await page.locator('#transfer-base').inputValue(), first);
  await action('change').click();
  await action('submit').click();
  assert.equal(await action('compare').count(), 0);
  await page.locator('#transfer-changed').fill('Проверю новую границу. Пока не знаю, как завершить доказательство.');
  await action('submit').click();
  assert.equal(await page.locator('#transfer-review-title').count(), 0);
  await action('compare').click();
  await page.getByText(card.changedSolution[0], {exact: true}).waitFor();
  await page.locator('[data-criterion="0"]').check();
  await page.locator('#transfer-revision').fill('Теперь вижу, что нужно проверить.');
  await page.reload();
  assert(await page.locator('[data-criterion="0"]').isChecked());
  assert.equal(await page.locator('#transfer-revision').inputValue(), 'Теперь вижу, что нужно проверить.');
  assert.equal(await page.locator('main b', {hasText: 'Моя запись'}).count(), 0);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
  const storage = await page.evaluate(() => Object.keys(localStorage));
  assert(!storage.some(key => key.startsWith(legacy)), 'a draft, a comparison and a self-check must never award course credit');
  const anchor = page.getByRole('link', {name: 'Вернуться к учебной задаче'});
  await anchor.click();
  assert(!await page.getByText('Страница не найдена', {exact: true}).count());
  if (card.number === 16) assert.equal(new URL(page.url()).hash, '#topic/' + card.anchor);
  else await page.locator('#proof-draft').waitFor();
}

test('learner writes before seeing either solution, keeps the frozen attempt and receives a topic-specific delayed variation', {
  skip: !(process.env.CI || process.env.SCHOOL_ROUTE_BROWSER === '1') && 'set SCHOOL_ROUTE_BROWSER=1 for Chromium',
  timeout: 150000
}, async t => {
  const { chromium } = require('playwright');
  const web = await server(t);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'transfer-course-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  execFileSync('python3', ['-m', 'zipfile', '-e', path.join(folder, slug + '-package.zip'), temp]);
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox']});
  t.after(() => browser.close());
  const formats = { web, html: pathToFileURL(path.join(folder, slug + '.html')).href, zip: pathToFileURL(path.join(temp, slug + '.html')).href };
  for (const [format, base] of Object.entries(formats)) await t.test(format + ' 320px', async () => {
    const context = await browser.newContext({ viewport: { width: 320, height: 900 }, offline: format !== 'web' });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(4000);
      const failures = [];
      page.on('pageerror', error => failures.push(error.message));
      page.on('request', request => { if (format !== 'web' && /^https?:/.test(request.url())) failures.push(request.url()); });
      await page.goto(base + '#map');
      await page.locator('a[href="#transfer-check"]').click();
      const links = page.locator('main a[href^="#transfer-check/"]');
      assert.deepEqual(await links.evaluateAll(nodes => nodes.map(node => node.hash.slice('#transfer-check/'.length))), cards.map(card => card.id));
      if (format === 'web') {
        for (const card of cards) {
          await page.goto(base + '#transfer-check/' + card.id);
          await page.getByRole('heading', {name: card.title, exact: true}).waitFor();
          await page.getByText(card.question, {exact: true}).waitFor();
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, card.id);
        }
      }
      await exercise(page, base, cards.find(card => card.number === ({web: 18, html: 16, zip: 13})[format]));
      await page.evaluate(key => {
        const id = 'numbers-extremum-1', record = ProfilePartTwoApp.store.read(id), at = Date.now() - 4 * 86400000;
        Object.assign(record, {completed: true, independent: true, attemptCount: 1, updatedAt: at,
          attempts: [{id: 'earlier', kind: 'final', answers: ['1'], correct: true, helped: false, at}]});
        localStorage.setItem(key + id, JSON.stringify(record));
      }, legacy);
      await page.goto(base + '#map');
      const due = page.locator('[data-delayed-transfer]');
      assert.equal(await due.getAttribute('href'), '#transfer-check/new-transfer-19-1');
      await due.click();
      await page.getByRole('heading', {name: cards.find(card => card.id === 'new-transfer-19-1').title}).waitFor();
      const unrelated = await page.evaluate(() => ProfilePartTwoTransfer.recommend(19, 'numbers-counterexample').sameSkill);
      assert.equal(unrelated, false, 'a different skill from the same exam number gets its own label');
      assert.deepEqual(failures, []);
    } finally { await context.close(); }
  });
});
