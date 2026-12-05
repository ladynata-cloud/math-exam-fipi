'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const test = require('node:test');
const {pathToFileURL} = require('node:url');

const root = process.env.MATHEXAM_TEST_ROOT || path.resolve(__dirname, '..');
const url = 'http://localhost/ege-profil/part-two/';
const prefix = 'mathExam.profile.partTwo.v1.';
const day = 24 * 60 * 60 * 1000;
const primaryLessons = new Map([
  [13, 'p14-trig-factors'], [14, 'p2-15-line-plane'], [15, 'p16-variable-base'],
  [16, 'h12-two-stage-balance'], [17, 'p2-18-tangents'], [18, 'param-hole'], [19, 'numbers-extremum']
]);
const mime = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json'};

const targetedRepairs = {
  14: '#lesson/p2-15-projection',
  17: '/ege-profil/part-two/planimetry-school.html?route=tangents',
  18: '/ege-profil/trainers/parameters-18/index.html#route-fractional',
  19: '/ege-profil/trainers/numbers-t19.html#route/extremum'
};

// Supply the actual checked-out course and its scripts to Chromium. Each test
// context has independent storage; no published site or GitHub service is used.
async function serveFile(route) {
  const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
  const filename = path.resolve(root, '.' + pathname, pathname.endsWith('/') ? 'index.html' : '');
  if (!filename.startsWith(root + path.sep)) return route.abort();
  try {
    const body = await fs.readFile(filename);
    await route.fulfill({body, contentType: mime[path.extname(filename)] || 'application/octet-stream'});
  } catch { await route.fulfill({status: 404, body: 'missing fixture'}); }
}

async function saveRecord(page, id, change) {
  await page.evaluate(({id, change, prefix}) => {
    const record = window.ProfilePartTwoApp.store.read(id);
    Object.assign(record, change);
    localStorage.setItem(prefix + id, JSON.stringify(record));
  }, {id, change, prefix});
}

async function finalAttempt(page, id, correct, at) {
  await saveRecord(page, id, {
    completed: correct, independent: correct, attemptCount: 1, wrong: correct ? 0 : 1, updatedAt: Date.now(),
    attempts: [{id: 'synthetic', kind: 'final', answers: ['1'], correct, helped: false, at}]
  });
}

test('school entrance recommends the selected skill and a genuinely fresh delayed task', {
  timeout: 90000
}, async t => {
  const {chromium} = require('playwright');
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox']});
  t.after(() => browser.close());
  const context = await browser.newContext({viewport: {width: 320, height: 850}});
  await context.route('http://localhost/**', serveFile);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  const number = page.locator('#start-number');
  const skill = page.locator('#start-skill');
  const result = page.locator('#start-result');
  const route = result.locator('a.button');
  const review = page.locator('[aria-labelledby="return-practice"]');
  await number.waitFor();
  assert.equal(await review.count(), 0, 'no synthetic progress for a new pupil');
  assert.deepEqual(await number.locator('option').evaluateAll(options => options.map(o => Number(o.value))), [...primaryLessons.keys()]);

  for (const [official, lesson] of primaryLessons) {
    await number.selectOption(String(official));
    await skill.selectOption(lesson);
    assert(await result.isHidden(), 'old recommendation disappears on changing skill');
    await page.locator('[data-start="repair"]').click();
    const prerequisite = await route.getAttribute('href');
    assert(prerequisite && prerequisite !== '#map' && prerequisite !== '#lesson/'+lesson, 'repair points to a prerequisite');
    if (targetedRepairs[official]) assert.equal(prerequisite, targetedRepairs[official]);
    assert.equal(await result.locator('a').last().getAttribute('href'), '#lesson/'+lesson);
    await page.locator('[data-start="guided"]').click();
    assert.equal(await route.getAttribute('href'), '#task/'+lesson+'-1/guided');
    await page.locator('[data-start="independent"]').click();
    assert.equal(await route.getAttribute('href'), '#task/'+lesson+'-4/independent');
  }

  const lesson = 'numbers-extremum';
  await route.click();
  await page.locator('#proof-draft').fill('Начну с оценки минимальной суммы.');
  await page.locator('a[href="#map"]').first().click();
  await number.waitFor();
  await number.selectOption('19'); await skill.selectOption(lesson);
  await page.locator('[data-start="independent"]').click();
  assert.equal(await route.getAttribute('href'), '#task/'+lesson+'-5/independent', 'an existing draft is excluded');

  const now = Date.now();
  await finalAttempt(page, lesson+'-1', true, now - 4*day);
  await finalAttempt(page, lesson+'-2', false, now - day);
  await finalAttempt(page, 'param-hole-1', true, now - 2*day);
  await page.reload();
  await review.waitFor();
  assert.equal(await review.locator('li').count(), 1, 'recent success and recent failure have distinct meanings');
  assert.equal(await review.locator('a[data-delayed-task]').getAttribute('href'), '#task/'+lesson+'-5/independent');
  assert.match(await review.innerText(), /4 дн/);
  await review.locator('a[data-delayed-task]').click();
  await page.locator('#proof-draft').waitFor();
  await page.locator('a[href="#map"]').first().click();
  await review.waitFor();
  assert.equal(await review.locator('a[data-delayed-task]').getAttribute('href'), '#task/'+lesson+'-6/independent', 'a statement the pupil has already read cannot serve as unseen transfer');

  await saveRecord(page, lesson+'-6', {helped: true, updatedAt: now, hints: [0]});
  await page.reload();
  assert.equal(await review.locator('a[data-delayed-task]').getAttribute('href'), '#lesson/'+lesson);
  assert.match(await review.innerText(), /повтор/i, 'exhausted bank offers a labelled repeat');
  const overflow = await page.evaluate(() => [...document.querySelectorAll('main *')].filter(el => el.getBoundingClientRect().right > window.innerWidth + 1).map(el => el.tagName + '#' + el.id + '.' + el.className + ':' + Math.ceil(el.getBoundingClientRect().right)).slice(0, 12));
  assert.deepEqual(overflow, [], 'no horizontal overflow at 320px');
  await number.selectOption('19'); await skill.selectOption(lesson);
  await page.locator('[data-start="independent"]').click();
  assert.equal(await route.getAttribute('href'), '#lesson/'+lesson);
  await finalAttempt(page, lesson+'-3', true, now);
  await page.reload();
  await number.waitFor();
  assert.equal(await review.count(), 0, 'a more recent successful solution restarts the delay');
  const oldDraft = await page.evaluate(({key}) => JSON.parse(localStorage.getItem(key)).drafts.proof, {key:prefix+lesson+'-4'});
  assert.equal(oldDraft, 'Начну с оценки минимальной суммы.');
  assert.deepEqual(errors, []);

  // Exercise the real standalone distribution with the network disabled.
  const offline = await browser.newContext({offline: true, viewport: {width: 390, height: 844}});
  const standalone = await offline.newPage();
  const offlineFile = path.join(root, 'downloads/trainers/ege-profil-part-two/ege-profil-part-two.html');
  const offlineURL = pathToFileURL(offlineFile).href;
  await standalone.goto(offlineURL);
  await standalone.locator('#start-number').selectOption('14', {timeout: 8000});
  await standalone.locator('#start-skill').selectOption('p2-15-line-plane');
  await standalone.locator('[data-start="repair"]').click();
  const internal = standalone.locator('#start-result a.button');
  assert.equal(await internal.getAttribute('href'), '#lesson/p2-15-projection');
  await internal.click();
  await standalone.locator('main h1').filter({hasText: /проекц/i}).waitFor();
  assert.equal(standalone.url(), offlineURL + '#lesson/p2-15-projection');
  await offline.close();
});

test('method comparison checks both openings by keyboard and preserves independent work', {timeout: 90000}, async t => {
  const {chromium} = require('playwright');
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox']});
  t.after(() => browser.close());
  const context = await browser.newContext({viewport: {width: 320, height: 850}});
  await context.route('http://localhost/**', serveFile);
  const page = await context.newPage();
  await page.goto(url);
  const pairs = [
    [13, ['p14-trig-factors-1','p14-trig-factors-3'], 0, [/1 или −1/, /3π\/2/]],
    [14, ['p2-15-line-plane-1','p2-15-dihedral-1'], 1, [/проецируется в C/, /SM ⟂ AB/]],
    [15, ['p16-cancelled-hole-3','p16-cancelled-hole-1'], 0, [/не содержит −1/, /4; \+∞/]],
    [16, ['h12-equal-annual-payments-1','h12-monthly-balance-1'], 1, [/700/, /220/]],
    [17, ['p2-18-similarity-1','p2-18-cevians-3'], 0, [/9\/64/, /1\/5/]],
    [18, ['param-linear-2','param-hole-2'], 1, [/0 · x = 0/, /a = 6/]],
    [19, ['numbers-extremum-1','numbers-extremum-2'], 1, [/56/, /81/]]
  ];
  const number = page.locator('#start-number');
  const host = page.locator('#method-comparison');
  for (const [official, ids, first, feedback] of pairs) {
    await number.selectOption(String(official));
    assert(await host.isHidden());
    const guided = page.getByRole('button', {name:'Не вижу первого хода'});
    await guided.focus();
    await page.keyboard.press('Enter');
    assert(await host.isVisible());
    assert.equal(await host.locator('h3').innerText(), 'Сравнить два условия · №'+official);
    for (const [index, id] of ids.entries()) {
      const card = host.locator('section').nth(index);
      const choices = card.getByRole('button');
      const correctIndex = index ? 1-first : first;
      const note = card.getByRole('status');
      assert.equal(await note.innerText(), '');
      const wrong = choices.nth(1-correctIndex);
      await wrong.focus();
      await page.keyboard.press('Space');
      assert.match(await note.innerText(), /^Проверьте выбор\./);
      assert.equal(await wrong.getAttribute('aria-pressed'),'true');
      const correct = choices.nth(correctIndex);
      await correct.focus();
      await page.keyboard.press('Enter');
      assert.match(await note.innerText(), /^Верно\./);
      assert.match(await note.innerText(), feedback[index]);
      assert.equal(await wrong.getAttribute('aria-pressed'),'false');
      assert.deepEqual(await card.getByRole('link').getAttribute('href'), '#task/'+id+'/guided');
    }
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1));
    await page.locator('[data-start="independent"]').click();
    assert(await host.isHidden());
  }
  assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('mathExam.profile.partTwo.v1.')||key.startsWith('mathexam.part2.opened.v1.'))),[]);
  await page.locator('[data-start="guided"]').click();
  await host.getByRole('link').last().click();
  await page.locator('#proof-draft').waitFor();
  assert.match(page.url(), /#task\/numbers-extremum-2\/guided$/);
});
