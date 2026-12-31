'use strict';
// Run with node tools/author-site.test.cjs. No server or external requests.
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const JSZip = require('../pedagogam/raboty/vendor/jszip-3.10.1.min.js');

const base = path.resolve(__dirname, '../pedagogam');
const file = (name, html) => ({name, mimeType: 'text/html', buffer: Buffer.from(html)});
const first = {title: 'Урок 1', filename: 'a.html', html: '<p>Дроби</p>'};
const second = {title: 'Урок 2', filename: 'A.html', html: '<p>Десятичные дроби</p>'};

test('Build, download, restore and edit the class site offline', async t => {
  const executablePath = process.env.CHROMIUM_PATH || (fs.existsSync(chromium.executablePath())
    ? undefined : execFileSync('which', ['chromium'], {encoding: 'utf8'}).trim());
  const browser = await chromium.launch({executablePath});
  t.after(() => browser.close());
  const context = await browser.newContext({offline: true, viewport: {width: 320, height: 760}});
  const page = await context.newPage();
  const errors = [];
  context.on('weberror', error => errors.push(error.error().message));
  page.setDefaultTimeout(5000);
  await page.setContent('<section id="site"></section><style>body{font:16px/1.45 system-ui}</style>');
  await page.addStyleTag({path: path.join(base, 'konstruktor/site.css')});
  await page.addScriptTag({path: path.join(base, 'raboty/vendor/jszip-3.10.1.min.js')});
  await page.addScriptTag({path: path.join(base, 'konstruktor/site.js')});
  const init = () => page.evaluate(data => window.MathExamSite.init(document.querySelector('#site'), () => data), first);
  const add = data => page.evaluate(trainer => window.MathExamSite.addTrainer(trainer), data);
  const rows = page.locator('#class-list li');
  const note = page.locator('#class-note');
  const download = async () => {
    const [saved] = await Promise.all([page.waitForEvent('download'), page.click('#class-save')]);
    assert.equal(saved.suggestedFilename(), 'uroki.zip');
    return JSZip.loadAsync(fs.readFileSync(await saved.path()));
  };

  await init();
  assert.ok(await page.isHidden('#class-menu'));
  await page.click('#class-add');
  assert.equal(await add(first), false);
  assert.equal(await add(second), true);
  assert.equal(await rows.count(), 2);

  const markup = '<script>throw Error("must not run on import")</script>';
  await page.setInputFiles('#class-files', [
    file('Занятие 3.html', markup), file('con.html', 'Занятие 4'),
    file('index.html', 'Занятие 5'), file('lesson.js', 'skip'), file('empty.html', '')
  ]);
  await rows.nth(4).waitFor();
  assert.match(await note.textContent(), /пропущены/);
  assert.match(await note.textContent(), /Занятие 3.html → urok.html/);
  await rows.nth(2).locator('.class-remove').click();
  assert.equal(await rows.count(), 4);
  await page.click('#class-undo');
  assert.equal(await rows.count(), 5);

  const title = 'Математика & <img src=x> "А"';
  const label = 'Дроби </a><script>throw Error(1)</script>';
  await page.fill('#class-title', title);
  await rows.first().locator('input').fill('   ');
  await page.click('#class-save');
  assert.match(await note.textContent(), /подпишите/);
  await rows.first().locator('input').fill(label);
  for (const detail of await page.locator('details summary').all()) await detail.click();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  const archive = await download();
  const names = ['index.html', 'a.html', 'a-2.html', 'urok.html', 'urok-2.html', 'urok-3.html'];
  assert.deepEqual(Object.keys(archive.files), names);
  assert.equal(await archive.file('urok.html').async('string'), markup);
  assert.equal(await archive.file('a-2.html').async('string'), second.html);

  const menu = await context.newPage();
  await menu.setContent(await archive.file('index.html').async('string'));
  assert.equal(await menu.title(), title);
  assert.equal(await menu.locator('a').first().textContent(), label);
  assert.equal(await menu.locator('script,img').count(), 0);
  assert.deepEqual(await menu.locator('a').evaluateAll(links => links.map(link => link.getAttribute('href'))), names.slice(1));
  assert.ok(await menu.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  await init();
  const restored = await Promise.all([...names].reverse().map(async name => file(name, await archive.file(name).async('nodebuffer'))));
  await page.setInputFiles('#class-files', restored);
  await rows.nth(4).waitFor();
  assert.equal(await page.inputValue('#class-title'), title);
  assert.equal(await rows.first().locator('input').inputValue(), label);
  assert.equal(await rows.nth(1).locator('input').inputValue(), second.title);
  await rows.nth(1).locator('.class-replace').click();
  const changed = await download();
  assert.deepEqual(Object.keys(changed.files), names);
  assert.equal(await changed.file('a-2.html').async('string'), first.html);
  assert.equal(await changed.file('urok.html').async('string'), markup);

  await init();
  const longStem = 'x'.repeat(64);
  const duplicate = longStem.slice(0, 62) + '-2.html';
  await add({...first, filename: longStem + '.html'});
  await add({...second, filename: longStem + '.html'});
  const longMenu = await download();
  assert.ok(longMenu.file(duplicate));
  await init();
  await page.setInputFiles('#class-files', [
    file('index.html', await longMenu.file('index.html').async('nodebuffer')),
    file(duplicate, second.html)
  ]);
  await rows.first().waitFor();
  assert.match(await note.textContent(), /не все файлы/);
  assert.equal(await rows.first().locator('input').inputValue(), second.title);
  assert.ok((await download()).file(duplicate));
  assert.deepEqual(errors, []);
});
