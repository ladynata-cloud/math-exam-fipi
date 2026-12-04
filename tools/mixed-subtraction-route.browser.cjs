'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const M = require('../school/math.js');
require('../school/vilenkin6-math.js').install(M);

const root = path.resolve(__dirname, '..');
const stateKey = 'mathexam.workshop.v1';

async function startServer() {
  const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml' };
  const server = http.createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      let file = path.resolve(root, '.' + pathname);
      if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
      if ((await fs.stat(file)).isDirectory()) file = path.join(file, 'index.html');
      const bytes = await fs.readFile(file);
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' }).end(bytes);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return server;
}

async function state(page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key)), stateKey);
}

async function current(page) {
  const progress = await state(page);
  const skill = progress.last.skill;
  const draft = progress.vilenkinDrafts[skill];
  assert.ok(draft, 'current Vilenkin draft is stored');
  const task = M.generate(skill, draft.seed);
  const target = draft.mode === 'learn' && draft.step < task.steps.length ? task.steps[draft.step] : task;
  return { progress, draft, task, target, skill };
}

function answerText(target) {
  return Array.isArray(target.answer) ? target.answer.join(';') : typeof target.answer === 'object' ? M.fmt(target.answer) : String(target.answer);
}

async function noOverflow(page, label) {
  const sizes = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
  assert.ok(sizes.scroll <= sizes.width + 1, label + ': horizontal overflow ' + sizes.scroll + ' > ' + sizes.width);
}

async function solveGuided(page, expectedSkill, expectedSeed, stage, reloadAtStep) {
  let observedFactor = false;
  let observedMixed = false;
  let observedBorrow = false;
  for (;;) {
    const now = await current(page);
    assert.equal(now.skill, expectedSkill, stage + ' skill');
    assert.equal(now.draft.seed, expectedSeed, stage + ' seed');
    assert.equal(now.draft.mode, 'learn', stage + ' mode');
    assert.equal(now.draft.mixedRoute, stage, stage + ' route marker');
    await page.locator('#task-panel h2', { hasText: 'Шаг ' + (now.draft.step + 1) + ' из ' }).waitFor();
    assert.equal(await page.locator('.v6-stacked-fraction').count() > 0, true, stage + ' uses stacked fractions');
    if (now.target.factorWork) {
      assert.equal(await page.locator('.v6-factor-work').count(), 1, stage + ' shows factor work');
      observedFactor = true;
    }
    if (now.target.mixedWork) {
      assert.equal(await page.locator('.v6-mixed-work').count(), 1, stage + ' shows mixed-number work');
      observedMixed = true;
    }
    if (now.target.mixedWork?.phase === 'borrow-unit') {
      assert.ok(await page.locator('.v6-mixed-strip .borrowed').count() > 0, 'borrowed whole is visible');
      observedBorrow = true;
    }
    await noOverflow(page, stage + ' step ' + now.draft.step);
    await page.locator('#answer').fill(answerText(now.target));
    await page.locator('#answer').press('Enter');
    await page.locator('.feedback:not(.error)').waitFor();
    if (reloadAtStep === now.draft.step) {
      const prompt = await page.locator('.question').innerText();
      await page.reload();
      await page.locator('#answer').waitFor();
      assert.equal(await page.locator('.question').innerText(), prompt, 'reload preserves the same task');
      const restored = await current(page);
      assert.equal(restored.draft.mixedRoute, stage, 'reload preserves route stage');
    }
    const final = now.draft.step === now.task.steps.length;
    const label = await page.locator('[data-cmd="next"]').innerText();
    if (final) {
      if (stage < 2) assert.equal(label, 'Следующий случай');
      else assert.equal(label, 'Новые числа без подсказки');
      await page.locator('[data-cmd="next"]').click();
      break;
    }
    await page.locator('[data-cmd="next"]').click();
  }
  return { observedFactor, observedMixed, observedBorrow };
}

async function solveCheck(page, withHint) {
  const before = await current(page);
  assert.equal(before.skill, 'v6f-mixed-borrow');
  assert.equal(before.draft.mode, 'check');
  assert.equal(before.draft.mixedRoute, 3);
  assert.ok(before.draft.seed >= 1001, 'independent task uses a new seed');
  assert.equal(await page.locator('.eyebrow').filter({ hasText: 'Самостоятельная проверка' }).count() > 0, true);
  if (withHint) {
    await page.locator('[data-cmd="hint"]').click();
    await page.locator('.helper').waitFor();
    assert.match(await page.locator('.helper').innerText(), /Использование помощи отмечено/);
  }
  await page.locator('#answer').fill(answerText(before.task));
  await page.locator('#answer').press('Enter');
  await page.locator('.feedback:not(.error)').waitFor();
  assert.match(await page.locator('.feedback').innerText(), withHint ? /Использована помощь/ : /первой попытки без помощи/);
  await page.locator('[data-cmd="next"]').click();
  return before;
}

(async () => {
  const server = await startServer();
  const origin = 'http://127.0.0.1:' + server.address().port;
  const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 320, height: 740 } });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });

    await page.goto(origin + '/school/index.html?course=vilenkin6#mixed-subtraction');
    await page.locator('h1', { hasText: 'Три случая — одно решение' }).waitFor();
    assert.equal(await page.locator('.mixed-route-list > li').count(), 4);
    assert.deepEqual(await page.locator('.mixed-route-list h2').allInnerTexts(), [
      'Одинаковые дробные части',
      'Дробной части хватает',
      'Нужно разменять одну целую',
      'Новые числа без подсказки'
    ]);
    assert.equal(await page.locator('a[href="#v6-unit/11"]').count(), 2);
    await noOverflow(page, 'mobile route entry');

    await page.locator('[data-cmd="mixed-route"]').focus();
    await page.keyboard.press('Enter');
    await page.locator('#answer').waitFor();

    const equal = M.generate('v6f-mixed-subtract', 0);
    const equalWork = equal.steps.find(step => step.mixedWork).mixedWork;
    assert.equal(equalWork.un, equalWork.wn);
    assert.equal(equal.answer.d, 1);
    const first = await solveGuided(page, 'v6f-mixed-subtract', 0, 0, 1);
    assert.ok(first.observedMixed, 'equal-parts case shows the model');

    const enough = M.generate('v6f-mixed-subtract', 1);
    const enoughWork = enough.steps.find(step => step.mixedWork).mixedWork;
    assert.equal(enoughWork.borrow, false);
    assert.ok(enoughWork.un > enoughWork.wn);
    const second = await solveGuided(page, 'v6f-mixed-subtract', 1, 1);
    assert.ok(second.observedFactor && second.observedMixed, 'enough-fraction case starts with LCM and shows the model');

    const borrow = M.generate('v6f-mixed-borrow', 1);
    const borrowWork = borrow.steps.find(step => step.mixedWork).mixedWork;
    assert.equal(borrowWork.borrow, true);
    const third = await solveGuided(page, 'v6f-mixed-borrow', 1, 2);
    assert.ok(third.observedFactor && third.observedMixed && third.observedBorrow, 'borrow case shows LCM and regrouping');

    const checks = [];
    checks.push(await solveCheck(page, true));
    checks.push(await solveCheck(page, false));
    checks.push(await solveCheck(page, false));
    await page.locator('h1', { hasText: 'Три случая — одно решение' }).waitFor();
    assert.match(await page.locator('.feedback').innerText(), /Проверка завершена/);
    assert.equal(new Set(checks.map(item => item.task.prompt)).size, 3, 'independent check has three new prompts');
    assert.ok(checks.every(item => item.draft.seed !== 1), 'check does not repeat the guided example');

    const finished = await state(page);
    const events = finished.events.filter(event => event.skill === 'v6f-mixed-borrow' && event.mode === 'check').slice(-3);
    assert.equal(events.length, 3);
    assert.deepEqual(events.map(event => event.assisted), [true, false, false]);
    assert.deepEqual(events.map(event => event.independent), [false, true, true]);
    assert.equal(new Set(events.map(event => event.fingerprint)).size, 3);

    await page.locator('a[href="#v6-unit/11"]').first().click();
    await page.locator('h2', { hasText: 'Вычитание смешанных чисел: три случая' }).waitFor();
    assert.equal(await page.locator('a[href="#mixed-subtraction"]').count(), 1, 'working Vilenkin 6 entry returns');
    await noOverflow(page, 'mobile Vilenkin entry');

    const desktop = await context.newPage();
    desktop.on('pageerror', error => errors.push(error.message));
    await desktop.setViewportSize({ width: 1280, height: 800 });
    await desktop.goto(origin + '/school/index.html?course=vilenkin6#mixed-subtraction');
    await desktop.locator('h1', { hasText: 'Три случая — одно решение' }).waitFor();
    await noOverflow(desktop, 'desktop route entry');
    await desktop.close();
    await context.close();

    assert.deepEqual(errors, []);
    console.log('MIXED_SUBTRACTION_ROUTE_OK mobile=320 keyboard=enter cases=3 fresh_checks=3 return=v6-unit-11');
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
