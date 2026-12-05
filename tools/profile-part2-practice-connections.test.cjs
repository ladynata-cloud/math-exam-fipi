'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const root = process.env.MATHEXAM_TEST_ROOT || path.resolve(__dirname, '..');
const dir = path.join(root, 'ege-profil/part-two');
const lessons = ['algebra', 'geometry', 'models', 'finance'].flatMap(name => require(path.join(dir, 'content-' + name)));
const optimal = require(path.join(dir, 'optimal-choice'));
const stored = new Map();
const scope = {window: {localStorage: {getItem: key => stored.get(key)}}};
for (const name of ['transfer-practice-data.js', 'transfer-practice.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(dir, name), 'utf8'), scope);
}
const transfer = scope.window.ProfilePartTwoTransfer;
const withoutCards = transfer.createConnections(lessons, optimal, null);
const course = transfer.createConnections(lessons, optimal);
const representativeCases = [
  ['p14-circle-selection-4', 'independent'], ['p2-15-section-volume-1', 'guided'],
  ['p16-variable-base-1', 'guided'], ['h12-monthly-balance-1', 'guided'],
  ['p2-18-altitude-1', 'guided'], ['param-modules-1', 'guided'],
  ['numbers-extremum-1', 'guided'], ['optimal-choice/integer/2', 'optimal']
];
const fullBank = process.env.SCHOOL_ALL_CONNECTIONS === '1';
const cases = fullBank ? [
  ...lessons.flatMap(lesson => lesson.tasks.map((task, index) => [task.id, index < 3 ? 'guided' : 'independent'])),
  ...optimal.stations.flatMap(station => station.tasks.map((_, index) => ['optimal-choice/' + station.id + '/' + (index + 1), 'optimal']))
] : representativeCases;
const pairs = new Set(['p14-trig-factors', 'p2-15-section-volume', 'p16-cancelled-hole', 'oc/integer',
  'p2-18-altitude', 'param-modules', 'numbers-extremum']);

test('all 282 bank and 48 optimal conditions have two distinct, correctly routed activities', () => {
  const ids = [...course.tasks.keys()].sort();
  assert.equal(ids.length, 330);
  assert.equal(ids.filter(id => id.startsWith('optimal-choice/')).length, 48);
  assert.equal(new Set([...course.tasks.values()].map(row => row.family)).size, 54);
  const snapshot = [];
  const matrix = process.env.MATHEXAM_TRANSFER_MATRIX ? JSON.parse(fs.readFileSync(process.env.MATHEXAM_TRANSFER_MATRIX, 'utf8')) : null;
  const underlying = {contrast:0,far:0};
  const pairIds = new Set();
  for (const id of ids) {
    const source = course.tasks.get(id);
    const research = withoutCards.choices(id);
    assert(research, id);
    snapshot.push([id, research.near.id, research.changed.id].join('\t'));
    if (matrix) {
      const [near, contrast, far] = matrix[id].partners;
      assert.equal(research.near.id, near);
      assert([contrast,far].includes(research.changed.id), id);
      underlying[research.changed.id === contrast ? 'contrast' : 'far']++;
    }
    const selected = course.choices(id);
    assert.notEqual(selected.near.id, id);
    assert.equal(selected.near.family, source.family);
    assert.notEqual(selected.changed.id, id);
    assert.notEqual(selected.changed.id, selected.near.id);
    assert.notEqual(research.changed.family, source.family);
    assert(selected.skill.length > 15 && selected.change.length > 34, id);
    assert(!/ответ\s*[:=]|[=⇒]|\bundefined\b/i.test(selected.skill + selected.change), id);
    assert.equal(Boolean(selected.changed.paired), pairs.has(source.family), id);
    if (selected.changed.paired) {
      const card = transfer.byId.get(selected.changed.id);
      assert.equal(course.tasks.get(card.anchor).family, source.family);
      if (transfer.cards.some(item => item.anchor === id)) assert.equal(card.anchor, id);
      pairIds.add(card.id);
    }
    for (const target of [selected.near, selected.changed]) {
      if (target.paired) assert.equal(target.href, '#transfer-check/' + target.id);
      else if (target.station) {
        assert.equal(target.href, '#topic/' + target.id);
        assert.equal(target.guided, target.index === 0 && target.station !== 'mixed');
      } else {
        assert.equal(target.href, '#task/' + target.id + (target.index < 3 ? '/guided' : '/independent'));
        assert.equal(target.guided, target.index < 3);
      }
    }
    const seen = course.choices(id, [selected.near.id], () => true);
    assert(seen && seen.near.id !== selected.near.id && seen.near.id !== id, id);
    assert.equal(seen.nearSeen, true);
  }
  assert.equal(pairIds.size, 28);
  if (matrix) assert.deepEqual(underlying,{contrast:206,far:124});
  // Computed from matrix.json by taking the exact B and the selected C/D for each sorted source ID.
  assert.equal(crypto.createHash('sha256').update(snapshot.join('\n')).digest('hex'),
    'fcf19f54e9a8d306715362e1fc0ec42d7c762ef1f3134268b3a6cabac10f6505');
});

test('the closest card avoids the primary route even in the small mixed-station families; prior attempts remain intact', () => {
  for (const source of course.tasks.values()) {
    if (!source.station) continue;
    const station = optimal.stations.find(row => row.id === source.station);
    const next = 'optimal-choice/' + source.station + '/' + (source.index + 2);
    for (let i = 0; i < station.tasks.length; i++) {
      const primary = 'optimal-choice/' + source.station + '/' + (i + 1);
      const selected = course.choices(source.id, [primary, next]);
      assert(selected && selected.near.id !== primary && selected.near.id !== source.id, source.id);
    }
  }
  const sameAnswerPairs = scope.window.ProfilePracticeConnectionData.equalAnswers;
  assert.equal(sameAnswerPairs.length,8);
  for (const pair of sameAnswerPairs) for (const id of pair) {
    const primary = withoutCards.choices(id).near.id;
    assert(!pair.includes(withoutCards.choices(id,[primary]).near.id),id);
  }
  assert.equal(withoutCards.choices('p16-exponential-interval-1',['p16-exponential-interval-4']).near.id,'p16-exponential-interval-3');
  const anchor = 'optimal-choice/integer/2';
  assert.equal(course.choices(anchor).changed.id, 'new-transfer-16-2');
  stored.set('mathexam.part2.transfer.v1.new-transfer-16-2', JSON.stringify({baseDraft:'мой черновик'}));
  assert.notEqual(course.choices(anchor).changed.id, 'new-transfer-16-2');
  for (let i = 1; i <= 4; i++) stored.set('mathexam.part2.transfer.v1.new-transfer-16-' + i, JSON.stringify({submitted:'моя попытка'}));
  assert.equal(course.choices(anchor).changed.id, 'new-transfer-16-2');
  assert.equal(course.choices(anchor).changedSeen, true);
  assert.equal(JSON.parse(stored.get('mathexam.part2.transfer.v1.new-transfer-16-2')).submitted, 'моя попытка');
  stored.clear();
});

async function mounted(page, address) {
  if (address.startsWith('#task/')) {
    await page.locator('.modes [aria-current="page"][href="' + address + '"]').waitFor();
  } else if (address.startsWith('#topic/')) {
    const parts = address.split('/');
    await page.locator('main > a.back[href="' + parts.slice(0,-1).join('/') + '"]').waitFor();
    await page.locator('main > .eyebrow').filter({hasText:parts.at(-1) + ' из '}).waitFor();
    await page.locator('#oc-form').waitFor();
  } else {
    const card = transfer.byId.get(address.split('/')[1]);
    await page.getByRole('heading',{name:card.title,exact:true}).waitFor();
    await page.locator('#transfer-base').waitFor();
  }
}

async function exercise(page, base, id, mode) {
  const special = mode === 'optimal';
  const address = special ? '#topic/' + id : '#task/' + id + '/' + mode;
  await page.goto(base + address);
  await mounted(page, address);
  const panel = page.locator('.practice-connections');
  const form = page.locator(special ? '#oc-form' : '#final-form');
  await form.waitFor();
  assert.equal(await panel.count(), 0, id + ' before the result');
  const proof = page.locator(special ? '#oc-proof' : '#proof-draft');
  const note = 'Моя исходная запись ' + id;
  await proof.fill(note);
  const answers = await page.evaluate(({id, special, mode}) => {
    if (special) {
      const [,station,number] = id.split('/');
      return ProfileOptimalChoice.stations.find(s => s.id === station).tasks[Number(number)-1].fields.map(f => String(f.answer));
    }
    if (id === 'p14-circle-selection-4') return ['x=2pi/3+2pi*k; x=4pi/3+2pi*k', '4pi/3; 2pi/3'];
    const {lesson, task, index} = ProfilePartTwoApp.byTask.get(id);
    const equation = ProfileEquationFields.forTask(lesson, task, mode, index >= 3);
    if (equation) {
      const model = equation.answer;
      if (model.type === 'finite-rational') return [model.finite.join('; ') || '∅'];
      const radians = coefficient => {
        const [n, d] = String(coefficient).split('/');
        if (n === '0') return '0';
        const prefix = n === '1' ? '' : n === '-1' ? '-' : n;
        return prefix + 'pi' + (d ? '/' + d : '');
      };
      const families = model.general.map(([origin, period]) => 'x=' + radians(origin) + '+' + radians(period) + '*k');
      return [families.join('; '), model.finite.map(radians).join('; ') || '∅'];
    }
    if (mode === 'independent' && index >= 3 && task.independentFinal) return [String(task.independentFinal.answers[0])];
    return task.final.map(field => String(field.answers[0]));
  }, {id, special, mode});
  if (special || id === 'p14-circle-selection-4' || id === 'h12-monthly-balance-1') {
    const wrong = id === 'p14-circle-selection-4' ? ['x=pi*k','0'] : answers.map(() => '99999');
    for (let i = 0; i < wrong.length; i++) await page.locator((special ? '#oc-' : '#final-') + i).fill(wrong[i]);
    await form.locator('[type=submit]').press('Enter');
    await panel.waitFor();
    assert.equal(await page.locator('#completion, #oc-feedback .complete').count(), 0, 'a suggested activity is not a correct answer');
    await page.reload();
    await mounted(page, address);
    await panel.waitFor();
    assert.equal(await proof.inputValue(), note);
  }
  for (let i = 0; i < answers.length; i++) await page.locator((special ? '#oc-' : '#final-') + i).fill(answers[i]);
  await form.locator('[type=submit]').press('Enter');
  await page.locator(special ? '#oc-feedback .complete' : '#completion').waitFor();
  await panel.waitFor();
  const summary = panel.locator('summary');
  await summary.press('Enter');
  assert(await panel.evaluate(el => el.open), id);
  const near = panel.locator('[data-practice-link=near]');
  const changed = panel.locator('[data-practice-link=changed]');
  await page.keyboard.press('Tab');
  assert(await near.evaluate(el => document.activeElement === el), 'first link follows the summary');
  await page.keyboard.press('Tab');
  assert(await changed.evaluate(el => document.activeElement === el), 'both links can receive native focus');
  await page.keyboard.press('Shift+Tab');
  assert(await near.evaluate(el => document.activeElement === el));
  const nearHash = await near.getAttribute('href');
  const changedHash = await changed.getAttribute('href');
  assert.notEqual(nearHash, changedHash);
  const primary = special ? '#oc-feedback a' : '#completion > .actions a';
  assert(!(await page.locator(primary).evaluateAll(links => links.map(link => link.getAttribute('href')))).includes(nearHash), id);
  const modes = await panel.locator('li small').allTextContents();
  assert.equal(modes.length, 2, id);
  for (const label of modes) {
    assert.match(label, /^(Самостоятельный режим|С опорой|Проба с изменением|Без пошагового разбора)( · уже открывалось)?$/, id);
  }
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await near.press('Enter');
  await page.waitForURL(base + nearHash);
  await mounted(page, nearHash);
  await page.goBack();
  await mounted(page, address);
  await panel.waitFor();
  assert.equal(await proof.inputValue(), note);
  await summary.press('Enter');
  if (await near.getAttribute('href') === nearHash) {
    const caption = await near.locator('..').innerText();
    assert.match(caption,/уже открывалось/);
    assert.doesNotMatch(caption,/Самостоятельный режим/);
  }
  await changed.press('Enter');
  await page.waitForURL(base + changedHash);
  await mounted(page, changedHash);
  await page.goBack();
  await mounted(page, address);
  await panel.waitFor();
  assert.equal(await proof.inputValue(), note, 'originating work survives both choices');
}

test('seven numbered directions and the dedicated optimal-choice school after a real submitted answer', {
  skip: !(process.env.CI || process.env.SCHOOL_ROUTE_BROWSER === '1') && 'set SCHOOL_ROUTE_BROWSER=1 for Chromium',
  timeout: fullBank ? 2400000 : 240000
}, async t => {
  const {chromium} = require('playwright');
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args:['--no-sandbox']});
  t.after(() => browser.close());
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'practice-connections-'));
  t.after(() => fs.rmSync(temp,{recursive:true,force:true}));
  const slug = 'ege-profil-part-two';
  const folder = path.join(root, 'downloads/trainers', slug);
  execFileSync('python3',['-m','zipfile','-e',path.join(folder,slug+'-package.zip'),temp]);
  const web = 'http://localhost/ege-profil/part-two/';
  const formats = [['web',web,320], ['web',web,1280], ['html',pathToFileURL(path.join(folder,slug+'.html')).href,320],
    ['zip',pathToFileURL(path.join(temp,slug+'.html')).href,320]];
  for (const [format, base, width] of formats) await t.test(format + ' at ' + width + 'px with keyboard', async () => {
    const context = await browser.newContext({viewport:{width,height:850},offline:format !== 'web'});
    try {
      if (format === 'web') await context.route('http://localhost/**', async route => {
        const name = new URL(route.request().url()).pathname;
        const local = path.resolve(root, '.' + name, name.endsWith('/') ? 'index.html' : '');
        if (!local.startsWith(root + path.sep) || !fs.existsSync(local)) return route.fulfill({status:404,body:'missing fixture'});
        return route.fulfill({path:local});
      });
      const page = await context.newPage();
      page.setDefaultTimeout(6000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      for (const [id, mode] of cases) {
        if (fullBank) {
          // A new learner for each route, including page-local view history.
          await page.goto(base);
          await page.evaluate(() => localStorage.clear());
          await page.reload();
        }
        await exercise(page, base, id, mode);
      }
      if (fullBank) t.diagnostic(cases.length + ' learner routes validated for ' + format + ' at ' + width + 'px');
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  });
});
