'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const http = require('node:http');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');

// Recalculate the fixtures from the assignment, independent of DOM keys.
const answers = [
  [36, '13/36', '19/30'], [8 ** 2, Math.round(Math.sqrt(70)), Math.round(Math.sqrt(105))],
  [-2 + 5, -2 - 5, 6 * 2], [2 * 5 + 1, 2, 15 * 16 / 2], [2, (5 - 2) ** 2 + 1, -4],
  [5, (5 + 4) / 3, (-7 - 5) / -2], [Math.floor(4.5 / 2), 1, -1],
  ['4/5', '-4/3', '-5/12'], ['1/2', '1/2', '-1/2'], [3, 2 / 2, 2 / 4],
  [5, 7 - 5, (19 - 3) / 2], [3, 2, 3], ['-1/6', '2/3', '1/6'],
  [2, '1/3', 3], [2, 2 + 2, 2], ['56/65', '16/63', '1/3'],
];
function dataLessons(folder, globalName) {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, folder, 'data.js'), 'utf8'), context);
  return context.window[globalName].lessons;
}
const byPath = {
  '/school/alimov10-11/': dataLessons('school/alimov10-11', 'AlimovCourse'),
  '/school/nikolsky10/': dataLessons('school/nikolsky10', 'NikolskyCourse'),
  '/ege-profil/circle/': ['preparation', 'chapter4', 'chapter5', 'chapter6a', 'chapter6b']
    .flatMap(file => require('../ege-profil/circle/' + file)),
};

async function main() {
  const server = http.createServer((req, res) => {
    let file = path.resolve(root, '.' + new URL(req.url, 'http://local').pathname);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' };
    res.setHeader('Content-Type', (types[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8');
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox'] });
    const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    const entry = '/courses/mordkovich-10/';
    await page.goto(origin + '/courses/');
    await page.locator('article h2 a[href="' + entry + '"]').click();
    assert.equal(await page.locator('.week').count(), answers.length);
    const resources = new Set(await page.locator('.lesson ul a').evaluateAll(links => links.map(link => link.href)));
    let solved = 0;
    for (const [i, row] of answers.entries()) {
      const week = page.locator('#week-' + (i + 1));
      if (!await week.evaluate(e => e.open)) await week.locator('> summary').click();
      for (const [j, answer] of row.entries()) {
        const question = week.locator('.question').nth(j);
        const input = question.locator('input');
        await input.fill('0/0');
        await input.press('Enter');
        assert.match(await question.locator('.feedback').innerText(), /Введи число/);
        await input.fill('98765');
        await input.press('Enter');
        assert.match(await question.locator('.feedback').innerText(), /Пока не сходится/);
        await question.locator('.hint summary').click();
        assert(await question.locator('.hint p').isVisible());
        await input.fill(String(answer));
        await input.press('Enter');
        assert.equal(await question.locator('.feedback').innerText(), 'Верно.', 'week ' + (i + 1) + ', step ' + (j + 1));
        assert(await question.locator('.solution').isVisible());
        solved++;
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await page.reload();
    assert(await page.locator('#week-16').evaluate(e => e.open));
    assert.equal(await page.locator('.solution:not([hidden])').count(), solved);
    await page.goto(origin + entry + '#week-4');
    const activity = page.locator('#induction-practice');
    await activity.locator('> summary').click();
    assert.equal(await page.locator('#w4-3-input').inputValue(), '120');
    for (const k of [1, 3, 8]) {
      await page.locator('#ind-k').fill(String(k));
      assert.equal(await activity.locator('rect').count(), k * (k + 1));
      await page.locator('#ind-next').click();
      assert.equal(await activity.locator('rect').count(), (k + 1) ** 2);
      assert.equal(await activity.locator('svg path').count(), k + 1);
      await page.locator('#ind-next').click();
      assert.equal(await activity.locator('rect').count(), (k + 1) * (k + 2));
      assert.equal(await activity.locator('circle').count(), k + 1);
      await page.locator('#ind-next').click();
    }
    await activity.locator('.ind-transfer summary').click();
    for (const [part, answers] of Object.entries({
      base: [2, 1 * (1 + 1)], step: [2, 2], trap: [2, 1 * (1 + 1) + 1],
      transfer: [1, 1 ** 2 + 4, 2, 1]
    })) {
      const form = activity.locator('form[data-part="' + part + '"]');
      const fields = form.locator('input');
      await form.locator('button').click();
      assert.match(await form.getByRole('status').innerText(), /Заполни поле/);
      await fields.first().fill('120');
      await form.locator('button').click();
      assert.doesNotMatch(await form.getByRole('status').innerText(), /верны|доказано/i);
      for (const [index,answer] of answers.entries()) await fields.nth(index).fill(String(answer));
      await form.locator('button').click();
      assert.equal(await form.getByRole('status').innerText(), 'Вычисления верны.');
    }
    assert.equal(await page.locator('#ind-reason').inputValue(), '');
    await page.locator('#ind-reason').fill('Аргумент для проверки учителем');
    await page.reload();
    await activity.locator('> summary').click();
    assert.equal(await page.locator('#ind-reason').inputValue(), 'Аргумент для проверки учителем');
    assert.equal(await page.locator('#ind-square').inputValue(), '5');
    assert.equal(await page.locator('.solution:not([hidden])').count(), solved);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal((await page.request.get(await activity.locator('a').getAttribute('href')
      .then(pathname => origin + pathname))).status(), 200);
    const wide = await browser.newPage({ viewport: { width: 1280, height: 850 } });
    wide.on('pageerror', err => errors.push(err.message));
    for (const href of resources) {
      const url = new URL(href);
      const expected = byPath[url.pathname]?.find(lesson => lesson.id === url.hash.slice('#lesson/'.length));
      assert(expected && expected.tasks.length > 0, href);
      await wide.goto(href);
      await wide.waitForFunction(title => document.querySelector('main h1')?.textContent === title, expected.title);
    }
    for (const id of ['source-24','source-25']) {
      await wide.goto(origin + '/school/index.html#book/' + id);
      const button = wide.locator('#main a[href="' + entry + '"]');
      assert(await button.isVisible(), id);
    }
    assert.deepEqual(errors, []);
    console.log('MORDKOVICH10_SEMESTER_OK', { weeks: answers.length, checks: solved, practiceLessons: resources.size });
  } finally {
    if (browser) await browser.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
