'use strict';
// Run with node --test tools/textbook-catalog-recovery.browser.cjs and Playwright.
// All requests, including intentional failures, stay inside the local fixture.
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.test';
const book = '/school/peterson6/textbook/';
const geometry = '/geometry-course/textbook/';
const index = book + 'source-index.json';
const [first, middle, last] = ['001-175', '176-339', '340-497'].map(name => book + 'content/' + name + '.json');
const key = 'mathexam.peterson6.textbook.v1';
const source = require('../school/peterson6/textbook/source-index.json').source.sha256;
const evidence = process.env.TEXTBOOK_SCREENSHOTS;

let browser;
before(async () => {
  browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
});
after(async () => browser?.close());

async function open(t, width, rules = {}, javaScriptEnabled = true) {
  const page = await browser.newPage({viewport:{width, height:800}, javaScriptEnabled});
  const errors = [];
  const requests = {};
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const name = url.pathname;
    const file = path.resolve(root, '.' + name + (name.endsWith('/') ? 'index.html' : ''));
    assert(file.startsWith(root + path.sep));
    requests[name] = (requests[name] || 0) + 1;
    if (rules[name]) return rules[name](route, file);
    return fs.existsSync(file) && fs.statSync(file).isFile()
      ? route.fulfill({path:file}) : route.fulfill({status:404});
  });
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  return {page, requests, read:() => page.evaluate(k => localStorage.getItem(k), key)};
}

async function checkView(page, name) {
  const width = page.viewportSize().width;
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' overflow at ' + width);
  if (evidence) await page.screenshot({path:path.join(evidence, name + '-' + width + '.png'), fullPage:true});
}

async function checkTrainingLinks(page, partial) {
  const links = page.locator('a[href^="/trainers/peterson6-workshop/"]');
  assert(await links.count() >= 2, 'header and current view');
  assert(await links.evaluateAll((links, partial) => links.every(a => partial
    ? a.target === '_blank' && a.relList.contains('noopener')
    : !a.target), partial));
}

const offline = route => route.abort('failed');
const badJSON = route => route.fulfill({contentType:'application/json', body:'{"schema":'});
const empty = route => route.fulfill({status:503, body:'Server internals'});
const retry = name => '[data-retry="' + name.slice(book.length) + '"]';

test('both examples and the numbered contents work without JavaScript', async t => {
  const {page} = await open(t, 320, {}, false);
  await page.goto(origin + book);
  assert.equal(await page.locator('.book-topics li').count(), 3);
  assert.equal(await page.locator('.book-strip i').count(), 4);
  assert(!await page.locator('#book-example details p').first().isVisible());
  await page.click('#book-example summary');
  assert.match(await page.innerText('#book-example'), /25 % · 3 = 75 %/);
  await checkView(page, 'peterson-static');
  await page.goto(origin + geometry);
  await page.click('#angle-entry summary');
  assert.match(await page.innerText('#angle-solution'), /180° − 115° = 65°/);
  await checkView(page, 'geometry-static');
});

test('one unavailable range leaves course links, other exercises and drafts intact through retries', async t => {
  const rules = {[last]:offline};
  const {page, requests, read} = await open(t, 360, rules);
  await page.goto(origin + '/school/peterson6/');
  await page.click('a[href="' + book + '#map"]');
  await page.waitForSelector(retry(last));
  await checkTrainingLinks(page, true);
  assert.equal(await page.locator('.numbers a').count(), 339);
  assert.equal(await page.locator('.numbers .unavailable').count(), 158);
  await page.click('.numbers a[href="#n/1"]');
  await page.waitForSelector('#answer');
  assert.match(await page.innerText('main h1'), /№1$/);
  assert(!/Failed to fetch|Server internals/.test(await page.innerText('body')));
  await checkView(page, 'peterson-first');
  await page.fill('#number-input', '497');
  await page.click('#number-form button');
  await page.waitForSelector('.book-missing');
  assert.equal(await page.locator('.book-missing nav a').count(), 3);
  await checkView(page, 'peterson-missing');
  await page.goto(origin + book + '#n/181/181-1');
  await page.waitForSelector('#answer');
  assert.match(decodeURIComponent(await page.getAttribute('#board-link','href')), /peterson6-textbook.html#n\/181\/181-1$/);
  await page.fill('#answer', '7,6');
  await page.click('[data-action="guided"]');
  await page.fill('#step-answer', '2');
  await page.click('#step-form button');
  await page.click('[data-action="step-help"]');
  await page.click('#note-details summary');
  await page.fill('#note', 'Сначала разделю 1,5 на 1/3.');
  await checkTrainingLinks(page, true);
  const feedback = await page.innerText('#feedback');
  assert.equal(await read(), null);
  rules[last] = badJSON;
  await page.click(retry(last));
  await page.waitForSelector(retry(last) + ':enabled');
  assert.equal(await read(), null);
  assert.equal(await page.inputValue('#step-answer'), '2');
  await page.locator(retry(last)).evaluate(button => { button.textContent = '№ 340–497. Загрузить ещё раз все задания этого раздела с разбором по шагам'; });
  await checkView(page, 'peterson-long');
  delete rules[last];
  await page.click(retry(last));
  await page.waitForSelector('#book-status', {state:'hidden'});
  await checkTrainingLinks(page, false);
  const work = JSON.parse(await read()).parts['181-1'];
  assert.equal(work.errors, 1);
  assert.equal(work.firstErrors.steps[0], '2');
  assert.equal(work.assisted, true);
  assert.equal(work.note, 'Сначала разделю 1,5 на 1/3.');
  assert.equal(await page.inputValue('#step-answer'), '2');
  assert.equal(await page.innerText('#feedback'), feedback);
  assert.equal(await page.inputValue('#answer'), '7,6');
  await page.click('#answer-form button');
  const result = JSON.parse(await read()).parts['181-1'];
  assert(result.correct && !result.independent);
  assert.deepEqual([index, first, middle, last].map(name => requests[name]), [1,1,1,3]);
  await checkView(page, 'peterson-restored');
});

test('an unreadable index uses printed page numbers and preserves previously inaccessible work', async t => {
  const rules = {};
  const {page, requests, read} = await open(t, 1280, rules);
  await page.goto(origin + book + '#n/497/497-b');
  await page.fill('#answer', '157464/25');
  await page.click('#answer-form button');
  const original = await read();
  assert(JSON.parse(original).parts['497-b'].correct);
  Object.assign(rules, {[index]:empty, [first]:badJSON, [middle]:offline, [last]:empty});
  await page.reload();
  await page.waitForSelector(retry(index));
  assert.equal(await page.locator('[data-retry]').count(), 4);
  assert(await page.isVisible('#book-entry'));
  await checkView(page, 'peterson-no-data');
  delete rules[middle];
  await page.click(retry(middle));
  await page.waitForSelector('.book-missing');
  await page.fill('#number-input', '181');
  await page.click('#number-form button');
  await page.fill('#answer', '1/2');
  assert.match(await page.innerText('[data-book-reference]'), /с\. 47/);
  await page.click('a[href="#progress"]');
  await page.waitForSelector('[data-action="export"]');
  assert.equal(await page.locator('#import-file,[data-action="report"]').count(), 0);
  delete rules[first];
  await page.click(retry(first));
  await page.waitForSelector(retry(first), {state:'detached'});
  assert.equal(await read(), original);
  delete rules[last];
  await page.click(retry(last));
  await page.waitForSelector(retry(last), {state:'detached'});
  await page.goto(origin + book + '#map');
  await page.waitForSelector('.numbers a');
  assert.equal(await page.locator('.numbers a').count(), 497);
  assert.equal(await read(), original);
  await checkView(page, 'peterson-index');
  delete rules[index];
  await page.click(retry(index));
  await page.waitForSelector('#book-status', {state:'hidden'});
  const saved = JSON.parse(await read());
  assert.equal(saved.parts['181-1'].draft, '1/2');
  assert.deepEqual(saved.parts['497-b'], JSON.parse(original).parts['497-b']);
  assert.deepEqual([index, first, middle, last].map(name => requests[name]), [3,3,3,3]);
});

test('an invalid section and foreign records never overwrite the original', async t => {
  const rules = {};
  const {page, read} = await open(t, 768, rules);
  await page.goto(origin + book + '#map');
  await page.waitForSelector('.numbers a');
  const saved = parts => JSON.stringify({schema:1,source,parts});
  const invalid = ['{', JSON.stringify({schema:1,source:'foreign',parts:{}}),
    saved({'unknown':{}}), saved({'181-1':{draft:'нет подписи'}}),
    saved({'181-1':{signature:'other-edition',draft:'чужая запись'}})];
  for (const [i, original] of invalid.entries()) {
    await page.evaluate(([k,v]) => localStorage.setItem(k,v), [key,original]);
    rules[middle] = (route,file) => {
      const data = JSON.parse(fs.readFileSync(file,'utf8'));
      data.exercises.pop();
      return route.fulfill({json:data});
    };
    await page.goto(origin + book + '?edition=' + i + '#n/181/181-1');
    await page.waitForSelector(retry(middle));
    assert.equal(await read(), original);
    delete rules[middle];
    await page.click(retry(middle));
    await page.fill('#answer', '38/5');
    await page.click('#answer-form button');
    assert(await page.isVisible('#storage-warning'));
    assert.equal(await read(), original);
  }
  const part = require('../school/peterson6/textbook/content/001-175.json').exercises[0].parts[0];
  assert(part.previousSignature);
  const previous = saved({[part.id]:{signature:part.previousSignature,draft:'старое решение'}});
  await page.evaluate(([k,v]) => localStorage.setItem(k,v), [key,previous]);
  rules[first] = offline;
  await page.goto(origin + book + '#n/1/001-1');
  await page.waitForSelector(retry(first));
  assert.equal(await read(), previous);
  delete rules[first];
  await page.click(retry(first));
  await page.waitForSelector('#answer');
  assert.equal(await page.inputValue('#answer'), 'старое решение');
  const migrated = JSON.parse(await read()).parts[part.id];
  assert.notEqual(migrated.signature, part.previousSignature);
  assert.equal(migrated.draft, 'старое решение');
});

test('board waits for the complete bank and never borrows personal work', async t => {
  const rules = {};
  const {page, read} = await open(t, 768, rules);
  await page.goto(origin + book + '#n/181/181-1');
  await page.fill('#answer', 'personal');
  const original = await read();
  rules[index] = offline;
  await page.goto(origin + '/trainers/peterson6-textbook.html#n/181/181-1');
  await page.waitForSelector(retry(index));
  assert(!await page.evaluate(() => !!window.PetersonVolumeRoom));
  assert(!await page.isVisible('#answer'));
  delete rules[index];
  await page.click(retry(index));
  await page.waitForFunction(() => !!window.PetersonVolumeRoom);
  assert.equal(await page.inputValue('#answer'), '');
  await page.fill('#answer', 'shared');
  assert.equal(await read(), original);
  assert.equal(await page.evaluate(() => window.PetersonVolumeRoom.getState().route), '#n/181/181-1');
  await checkView(page, 'peterson-board');
});

test('geometry retains the attempt and feedback while the catalog is unavailable and on retry', async t => {
  const catalog = geometry + 'data/course.json';
  const rules = {[catalog]:empty};
  const {page, requests} = await open(t, 360, rules);
  await page.goto(origin + geometry);
  await page.waitForSelector('#catalog-retry');
  await page.fill('#third-angle-value', '115');
  await page.click('#check-third-angle button');
  const feedback = await page.innerText('#third-angle-feedback');
  assert.match(feedback, /до 180°/);
  assert(!await page.isVisible('#book-number-ranges'));
  assert(!await page.isVisible('[data-open-book]'));
  await checkView(page, 'geometry-attempt');
  rules[catalog] = badJSON;
  await page.click('#catalog-retry button');
  await page.waitForSelector('#catalog-retry button:enabled');
  assert.equal(await page.innerText('#third-angle-feedback'), feedback);
  delete rules[catalog];
  await page.click('#catalog-retry button');
  await page.waitForSelector('#catalog-search');
  assert.equal(requests[catalog], 3);
  assert(await page.isVisible('#book-number-ranges'));
  assert(await page.isVisible('[data-open-book]'));
  assert(!await page.isVisible('#catalog-retry'));
  assert.equal(await page.inputValue('#third-angle-value'), '115');
  assert.equal(await page.innerText('#third-angle-feedback'), feedback);
  await page.fill('#third-angle-value', '65');
  await page.click('#check-third-angle button');
  assert.match(await page.innerText('#third-angle-feedback'), /Верно/);
  assert.doesNotMatch(await page.innerText('body'), /Полный курс не готов|Остальные материалы готовятся/);
  await checkView(page, 'geometry-restored');
});

test('geometry example still works on deep links without the catalog or site navigator', async t => {
  const rules = {[geometry + 'data/course.json']:offline, '/assets/assistant/navigator-widget.js':offline};
  const {page} = await open(t, 320, rules);
  await page.goto(origin + geometry + '#atanasyan-7-9-main-694-part-1');
  await page.waitForSelector('#catalog-retry');
  await page.fill('#third-angle-value', '65');
  await page.click('#check-third-angle button');
  assert.match(await page.innerText('#third-angle-feedback'), /Верно/);
  await checkView(page, 'geometry-simple');
  delete rules['/assets/assistant/navigator-widget.js'];
  await page.setViewportSize({width:1280, height:900});
  await page.reload();
  await page.waitForSelector('#catalog-retry');
  assert(await page.isVisible('#me-atanasyan-entry #check-third-angle'));
  await checkView(page, 'geometry-deep');
  delete rules[geometry + 'data/course.json'];
  await page.click('#catalog-retry button');
  await page.waitForSelector('#final-answer');
  assert(!await page.isVisible('#me-atanasyan-entry'));
  assert(page.url().endsWith('#atanasyan-7-9-main-694-part-1'));
});
