'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createInterface } = require('node:readline');
const path = require('node:path');
const { chromium } = require('playwright');
const { createSet } = require('../ege-baza/inequality-match/lesson.js');

const root = path.resolve(__dirname, '..');
const lessonPath = '/ege-baza/inequality-match/index.html';
const familyPath = '/ege-baza/path/index.html#lesson=practice-inequality-match';

async function startSite(t) {
  const server = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1', '--directory', root],
    { stdio: ['ignore', 'pipe', 'ignore'] });
  t.after(() => server.kill());
  const output = createInterface({ input: server.stdout });
  const [line] = await Promise.race([
    once(output, 'line'),
    once(server, 'exit').then(([code]) => { throw Error('Local preview exited with ' + code); })
  ]);
  return 'http://127.0.0.1:' + line.match(/port (\d+)/)[1];
}

async function assertFits(page, label) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), label);
}

test('№18 — вход из задания, учебная модель, отдельная проверка и возврат к черновику', async t => {
  const site = await startSite(t);
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox']
  });
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const errors = [];
  context.on('page', p => p.on('pageerror', err => errors.push(err.message)));

  const family = await context.newPage();
  await family.goto(site + familyPath);
  await family.locator('#answer').fill('23');
  await family.locator('.ref-help > summary').click();
  const sheet = family.locator('.ref-rule[data-sheet-id="inequality-line"]');
  await sheet.locator('summary').first().click();
  const [lesson] = await Promise.all([
    family.waitForEvent('popup'),
    sheet.locator('a[href*="#sheet=inequality-line"]').click()
  ]);
  const openLesson = lesson.locator('a[href$="inequality-match/index.html"]');
  await openLesson.waitFor();
  await lesson.evaluate(() => localStorage.setItem('untouched-course-fixture', 'старый результат'));
  const before = await lesson.evaluate(() => ({ ...localStorage }));
  await openLesson.click();
  assert.equal(new URL(lesson.url()).pathname, lessonPath);
  const practice = lesson.locator('#practice-panel');
  const check = lesson.locator('#check-panel');
  await practice.locator('input[name=answer]').waitFor();
  for (const width of [320, 390, 1280]) {
    await lesson.setViewportSize({ width, height: 840 });
    await assertFits(lesson, 'lesson overflows at ' + width);
  }
  const readout = lesson.locator('#model-readout');
  const slider = lesson.locator('#test-x');
  const prediction = lesson.locator('#boundary-prediction');
  const boundary = lesson.locator('#boundary-value');
  const interval = lesson.locator('#interval-prediction');
  const predictionFeedback = lesson.locator('#prediction-feedback');
  async function probe(value) {
    await slider.fill(String(value));
    return readout.innerText();
  }
  await lesson.selectOption('#base-select', '2');
  const outside = await probe(1);
  assert.match(outside, /не определён/);
  assert.match(outside, /появится после проверки/);
  assert.equal(await lesson.locator('[data-boundary-point]').count(), 0, 'answer is hidden before prediction');

  await boundary.fill('2');
  await prediction.locator('[name=point-prediction][value=open]').check();
  await interval.selectOption('(1; 3)');
  await boundary.press('Enter');
  const correction = await predictionFeedback.innerText();
  assert.match(correction, /x = 1 \+ a/);
  assert.match(correction, /допускает ли выбранный знак равенство/);
  assert.match(correction, /ОДЗ x > 1/);
  assert.match(await lesson.locator('#compare-closed').innerText(), /Ещё не проверено/);

  async function predict({ base, strict, point, result }) {
    await lesson.selectOption('#base-select', String(base));
    const relation = lesson.locator('[name=model-relation][value=' + (strict ? 'strict' : 'closed') + ']');
    if (strict) {
      await relation.focus();
      await relation.press('Space');
    } else await relation.check();
    await boundary.fill(base === 2 ? '3' : '1,5');
    await prediction.locator('[name=point-prediction][value=' + point + ']').check();
    await interval.selectOption(result);
    await boundary.press('Enter');
    assert.match(await predictionFeedback.innerText(), /Верно/);
    assert.equal(await lesson.locator('[data-boundary-point]').getAttribute('fill'), strict ? 'white' : '#16745b');
    assert((await readout.innerText()).includes(result), 'readout and selected interval agree');
  }

  // Enter submits all four mathematical combinations and populates the comparison cards.
  await predict({ base: 2, strict: false, point: 'closed', result: '(1; 3]' });
  assert.match(await probe(3), /Неравенство выполнено/);
  assert.match(await probe(4), /Неравенство не выполнено/);
  await predict({ base: 2, strict: true, point: 'open', result: '(1; 3)' });
  assert.match(await probe(3), /Неравенство не выполнено/);
  assert.match(await lesson.locator('#compare-closed').innerText(), /\(1; 3\]/);
  assert.match(await lesson.locator('#compare-strict').innerText(), /\(1; 3\)/);
  await predict({ base: 0.5, strict: false, point: 'closed', result: '[1,5; +∞)' });
  assert.match(await probe(1.5), /Неравенство выполнено/);
  assert.match(await probe(1.25), /Неравенство не выполнено/);
  await predict({ base: 0.5, strict: true, point: 'open', result: '(1,5; +∞)' });
  assert.match(await probe(1.5), /Неравенство не выполнено/);
  await lesson.locator('[data-probe=domain]').focus();
  await lesson.locator('[data-probe=domain]').press('Enter');
  assert.match(await readout.innerText(), /не определён/);
  await lesson.locator('[data-probe=inside]').focus();
  await lesson.locator('[data-probe=inside]').press('Enter');
  assert.match(await readout.innerText(), /Неравенство выполнено/);
  assert(await lesson.locator('#model-line circle').count() >= 2);
  for (const width of [320, 390, 1280]) {
    await lesson.setViewportSize({ width, height: 840 });
    await assertFits(lesson, 'completed model overflows at ' + width);
  }

  const hint = practice.locator('[data-hint]');
  await hint.click();
  const answer = practice.locator('input[name=answer]');
  const feedback = practice.locator('[data-feedback]');
  assert.match(await feedback.innerText(), /Строка А/);
  const correct = createSet('practice', 0).answer;
  await answer.fill([...correct].reverse().join(''));
  await practice.locator('button[type=submit]').click();
  const diagnostic = await feedback.innerText();
  assert.match(diagnostic, /Проверь строку А/);
  await answer.fill(correct);
  await practice.locator('button[type=submit]').click();
  assert.match(await feedback.innerText(), /Верно/);
  const practiced = await practice.locator('[data-exercise]').innerText();
  await practice.locator('[data-next]').click();
  assert.notEqual(await practice.locator('[data-exercise]').innerText(), practiced);

  const examAnswer = check.locator('input[name=answer]');
  const examSubmit = check.locator('button[type=submit]');
  assert.equal(await check.locator('[data-hint], details').count(), 0);
  await examAnswer.fill('11');
  await examSubmit.click();
  assert(await examAnswer.isEditable(), 'format correction uses no attempt');
  const key = createSet('check', 0).answer;
  await examAnswer.fill([...key].reverse().join(''));
  await examSubmit.click();
  assert(!(await examAnswer.isEditable()));
  assert.match(await check.locator('[data-feedback]').innerText(), /есть ошибка/);
  assert(!(await check.locator('[data-feedback]').innerText()).includes(key), 'control must not disclose the key');
  await lesson.reload();
  await check.locator('[data-next]').waitFor();
  assert(!(await examAnswer.isEditable()), 'reload cannot retry a submitted control');
  await check.locator('[data-next]').click();
  assert(await examAnswer.isEditable());
  await examAnswer.fill(createSet('check', 1).answer);
  await examSubmit.click();
  assert(!(await examAnswer.isEditable()));
  assert.match(await check.locator('[data-feedback]').innerText(), /Верно/);
  assert.deepEqual(await lesson.evaluate(() => ({ ...localStorage })), before);

  for (let variant = 2; variant < 24; variant++) {
    await check.locator('[data-next]').click();
    await examAnswer.fill(createSet('check', variant).answer);
    await examSubmit.click();
    assert.match(await check.locator('[data-feedback]').innerText(), /Верно/);
  }
  await lesson.reload();
  assert(await check.locator('[data-next]').isDisabled(), 'control stops after the last fresh set');

  const baseLink = lesson.locator('a[href*="/algebra/"][href$="#log"]');
  const [foundation] = await Promise.all([lesson.waitForEvent('popup'), baseLink.click()]);
  await foundation.locator('[data-route=log][aria-current=page]').waitFor();
  await foundation.close();
  assert(!(await examAnswer.isEditable()));
  assert.equal(await lesson.evaluate(() => localStorage.getItem('untouched-course-fixture')), 'старый результат');
  // The algebra section can save its own route when opened. Only the new unit is
  // forbidden to modify older results. Check the original path state explicitly.
  assert.equal(await lesson.evaluate(() => localStorage.getItem('mathexam.ege-baza.path.v1')),
    before['mathexam.ege-baza.path.v1']);
  await family.reload();
  assert.equal(await family.locator('#answer').inputValue(), '23');
  await lesson.locator('footer a[href$="#lesson=practice-inequality-match"]').click();
  await lesson.locator('#answer').waitFor();
  assert.equal(await lesson.locator('#answer').inputValue(), '23');
  assert.deepEqual(errors, []);

  const paper = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 720 } });
  await paper.goto(site + lessonPath);
  assert(await paper.getByRole('heading', { name: /на бумаге/ }).isVisible());
  assert.equal(await paper.locator('input:visible, select:visible').count(), 0);
  await paper.locator('#paper-title').locator('..').locator('summary').click();
  assert(await paper.getByText('3421', { exact: true }).isVisible());
  await assertFits(paper, 'paper lesson overflows at 320');
  console.log('EGE_BASE_18_STRICT_BOUNDARY_MODEL_OK');
});

async function checkDamagedCardHistory(page) {
  const validRecord = {
    idx: 2, stage: 1, open: [0, 1], regions: [1], accepted: false,
    mistakes: 1, assisted: 1, usedHelp: false, examAnswers: ['', '', '', ''], notice: ''
  };
  // Build sparse arrays inside Chromium. JSON transport would turn their holes into nulls.
  for (const fault of ['count', 'futureAnswers', 'open', 'regions', 'examAnswers', 'examHelp', 'freeHint']) {
    await page.evaluate(({ fault, state }) => {
      if (fault === 'count' || fault === 'examHelp') {
        Object.assign(state, { idx: 13, stage: 0, open: [], regions: [], examAnswers: ['2', '4', '1', '3'] });
        if (fault === 'count') state.assisted = 13;
        else state.usedHelp = true;
      }
      if (fault === 'futureAnswers') state.examAnswers[0] = '2';
      if (fault === 'freeHint') state.notice = 'hint';
      if (['open', 'regions', 'examAnswers'].includes(fault)) delete state[fault][0];
      history.replaceState({ mathExamStrictBoundariesV1: state, other: 'untouched' }, '');
    }, { fault, state: validRecord });
    await page.reload();
    assert.match(await page.locator('#count').innerText(), /Карточка 1 из 12.*1\/2/, fault);
    assert.equal(await page.locator('#controls button').first().getAttribute('aria-pressed'), 'false', fault);
  }
  // An unrelated field on a valid selection must not be saved with the next action.
  await page.evaluate(state => {
    state.open.extra = 'discard';
    state.regions.extra = 'discard';
    state.examAnswers.extra = 'discard';
    state.examAnswers.some = 'discard';
    history.replaceState({ ...history.state, mathExamStrictBoundariesV1: state }, '');
  }, validRecord);
  await page.reload();
  assert.match(await page.locator('#count').innerText(), /Карточка 3 из 12.*2\/2/);
  await page.locator('#hint').click();
  assert.deepEqual(await page.evaluate(() => {
    const state = history.state.mathExamStrictBoundariesV1;
    return [history.state.other, state.usedHelp, ...[state.open, state.regions, state.examAnswers].map(Object.keys)];
  }), ['untouched', true, ['0', '1'], ['0'], ['0', '1', '2', '3']]);
}

test('Строгие границы — подстановка, выбор на оси и перенос в четыре сопоставления', async t => {
  const site = await startSite(t);
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox'] });
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width: 320, height: 760 }, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site + lessonPath);
  await page.locator('a[href$="strict-boundaries.html"]').click();
  const practiceURL = page.url();
  await page.evaluate(() => history.replaceState({...history.state, other: 'unchanged'}, ''));
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 780 });
    await assertFits(page, 'Строгие границы: горизонтальная прокрутка ' + width);
  }
  await page.setViewportSize({ width: 320, height: 760 });
  // Each test point is strictly inside its interval. These predicates are independent of the interface.
  const cases = [
    [[2, 4], x => x < 3], [[-3, 0], x => x > -2],
    [[-5, 0, 2], x => -4 < x && x < 1], [[-4, 0], x => -2*x > 6],
    [[2, 4], x => 2**x < 8], [[1, 3], x => 0.5**x > 0.25],
    [[-2, 1, 7], x => x > -1 && Math.log2(x+1) < 2],
    [[0, 2, 5], x => x > 1 && -Math.log2(x-1) > -1],
    [[-2, 0, 3], x => (x-2)/(x+1) < 0], [[-4, 0, 2], x => (x+3)/(x-1) > 0],
    [[-3, 0, 4], x => (x+2)*(x-3) > 0], [[0, 3, 6], x => (x-1)*(x-5) < 0],
  ];
  const feedback = page.locator('#message');
  const check = page.locator('#check');
  for (const [probes, isSolution] of cases) {
    await check.click();
    assert.match(await feedback.innerText(), /Осталась закрашенная граница/);
    const points = page.locator('#axis [data-point]');
    const count = await points.count();
    assert.equal(count, probes.length - 1);
    await page.locator('#hint').tap();
    const guidance = await feedback.innerText();
    assert.match(guidance, /Подставь x = /);
    await page.reload();
    assert.equal(await feedback.innerText(), guidance);
    for (let i = 0; i < count; i++) {
      await points.nth(i).tap();
      if (i === 0 && count === 2) {
        await page.reload();
        assert.deepEqual(await page.locator('#controls button').evaluateAll(
          buttons => buttons.map(b => b.getAttribute('aria-pressed'))), ['true', 'false']);
        await page.locator('#hint').tap();
        assert.notEqual(await feedback.innerText(), guidance);
      }
    }
    await check.click();
    await page.locator('#hint').tap();
    const firstProbe = 'x = ' + String(probes[0]).replace('-', '−') + '.';
    assert.ok((await feedback.innerText()).includes(firstProbe), 'before checking, guide from the left regardless of the solution');
    const regions = page.locator('#axis [data-region]');
    const buttons = page.locator('#controls button');
    for (let i = 0; i < probes.length; i++) {
      if (isSolution(probes[i])) await regions.nth(i).tap();
      assert.equal(await buttons.nth(i).getAttribute('aria-pressed'), String(isSolution(probes[i])));
    }
    await page.reload();
    assert.match(await page.locator('#count').innerText(), /2\/2/);
    for (let i = 0; i < probes.length; i++) {
      assert.equal(await buttons.nth(i).getAttribute('aria-pressed'), String(isSolution(probes[i])));
    }
    for (let i = 0; i < probes.length; i++) {
      // A single omitted or extra interval must produce a true test value for that interval.
      await regions.nth(i).tap();
      await check.click();
      assert.ok((await feedback.innerText()).includes('x = ' + String(probes[i]).replace('-', '−') + '.'));
      if (i === 0) {
        const correction = await feedback.innerText();
        await page.reload();
        assert.equal(await feedback.innerText(), correction);
        await page.locator('#hint').tap();
        const tip = await feedback.innerText();
        assert.ok(tip.includes('x = ' + String(probes[i]).replace('-', '−') + '.'));
        assert.doesNotMatch(tip, /x [<>]|между корнями|слева от|справа от/);
        await page.reload();
        assert.equal(await feedback.innerText(), tip);
      }
      await buttons.nth(i).focus();
      await page.keyboard.press('Space');
    }
    await check.click();
    assert.match(await feedback.innerText(), /Верно!/);
    await page.locator('a[href="./"]').click();
    await page.goBack();
    assert.equal(await check.innerText(), 'Следующая карточка');
    assert.ok(await buttons.first().isDisabled());
    await check.click();
  }
  const selects = page.locator('.exam-row select');
  await page.locator('#finish').click();
  assert.match(await feedback.innerText(), /Заполни все/);
  await selects.nth(0).selectOption('2');
  await selects.nth(2).selectOption('1');
  await page.reload();
  assert.deepEqual(await selects.evaluateAll(items => items.map(item => item.value)), ['2','','1','']);
  await selects.nth(1).selectOption('4');
  await selects.nth(3).selectOption('2');
  await page.locator('#finish').click();
  assert.match(await feedback.innerText(), /Перепроверь строки Г/);
  await page.reload();
  assert.deepEqual(await selects.evaluateAll(items => items.map(item => item.value)), ['2','4','1','2']);
  assert.match(await feedback.innerText(), /Перепроверь строки Г/);
  await selects.nth(3).selectOption('3');
  await page.locator('#finish').click();
  const result = await page.locator('#card').innerText();
  assert.match(result, /2413/);
  assert.match(result, /Ошибочных проверок: 44\. Карточек с подсказкой: 12\./);
  assert.equal(page.url(), practiceURL);
  assert.equal(await page.evaluate(() => history.state.other), 'unchanged');
  await page.reload();
  assert.equal(await page.locator('#card').innerText(), result);
  const independent = await page.context().newPage();
  await independent.goto(practiceURL);
  assert.match(await independent.locator('#count').innerText(), /Карточка 1 из 12.*1\/2/);
  await checkDamagedCardHistory(independent);
  assert.equal(await page.locator('#card').innerText(), result);
  await independent.addInitScript(() => {
    Object.defineProperty(History.prototype, 'state', { get() { throw Error('restricted'); } });
    History.prototype.replaceState = () => { throw Error('restricted'); };
  });
  await independent.reload();
  await independent.locator('#controls button').first().tap();
  await independent.locator('#check').tap();
  await independent.locator('#controls button').first().tap();
  await independent.locator('#check').tap();
  assert.equal(await independent.locator('#check').innerText(), 'Следующая карточка');
  await independent.close();
  await page.locator('#restart').click();
  await page.reload();
  assert.match(await page.locator('#count').innerText(), /Карточка 1 из 12/);
  assert.deepEqual(errors, []);
  const paper = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 720 } });
  await paper.goto(practiceURL);
  await paper.getByText('Сверить решение', {exact:true}).click();
  assert.match(await paper.locator('details').innerText(), /пустую точку в −3/);
  assert.equal(await paper.locator('[data-mathexam-home-link]').getAttribute('href'), '/');
});
