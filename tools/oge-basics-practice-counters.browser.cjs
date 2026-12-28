'use strict';
// Run with Playwright available. Serve only checkout files, including on reload.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const topics = [
  'order-of-operations', 'decimal-add-subtract', 'negative-add-subtract', 'negative-number-line',
  'units-area', 'units-length-time', 'rounding', 'fraction-meaning', 'multiplication-division',
  ...['multiplication-meaning', 'multiplication-ladder', 'multiplication-pythagoras-table',
    'multiplication-mixed', 'multiplication-tricks', 'column-multiplication-one-digit',
    'column-multiplication-two-digit', 'tabular-division', 'division-with-remainder']
    .map(name => 'multiplication-division/' + name)
];

async function totals(page, reviewed, independent, supported) {
  const snapshot = await page.evaluate(() => {
    const api = window.__trainerDebug;
    const saved = JSON.parse(localStorage.getItem(api.SPEC.storageKey));
    const keys = ['reviewed', 'independent', 'supported'];
    return {
      shown: keys.map(key => document.getElementById(key + 'Count').textContent),
      live: keys.map(key => api.state()[key]),
      saved: keys.map(key => saved[key]),
      target: document.getElementById('practiceTarget').textContent
    };
  });
  const values = [reviewed, independent, supported];
  assert.deepEqual(snapshot, {
    shown: values.map(String), live: values, saved: values,
    target: Math.min(3, independent) + ' / 3'
  }, page.url());
}

async function answer(page, checkpoint = false) {
  const task = await page.evaluate(checkpoint => {
    const api = window.__trainerDebug, state = api.state();
    const task = checkpoint ? state.check.tasks[state.check.i] : state.current;
    return task.kind === 'choice' ? {choice:task.answer} : {text:api.fmtAnswer(task.answer)};
  }, checkpoint);
  const box = page.locator(checkpoint ? '#checkAnswer' : '#practiceAnswer');
  if ('choice' in task) await box.locator('[data-id="' + task.choice + '"]').click();
  else await box.locator('input').first().fill(String(task.text));
  await page.locator(checkpoint ? '#checkNext' : '#checkTask').click();
}

async function resumeLegacyAreaCheck(page) {
  // Old history records contain the actual hints, independently of the bank.
  const tasks = [
    {kind:'input', skill:'area', label:'Площадь с переводом',
      prompt:'Стороны прямоугольника: <strong>1 м</strong> и <strong>250 см</strong>. Найдите площадь в м².',
      answer:2.5, unit:'м²', hint1:'Сначала переведите 250 см в метры.', hint2:'250 см = 2,5 м.',
      solution:'1 · 2,5 = <strong>2,5 м²</strong>.'},
    {kind:'input', skill:'m2cm2', label:'м² в см²', prompt:'Переведите <strong>1 м²</strong> в см².',
      answer:10000, unit:'см²', hint1:'1 м² = 10 000 см².', hint2:'Умножьте на 10 000.',
      solution:'Получаем <strong>10000 см²</strong>.'}
  ];
  const box = page.locator('.bs-follow .bs-work');
  const note = box.getByRole('status');
  for (const task of tasks) {
    const result = task.skill === 'area' ? /\b2[,.]5\b/ : /\b10\s*000\b/;
    await page.evaluate(task => history.replaceState({...history.state, mxBasicsCheck:{
      id:'units-area', version:1, task, draft:'123', assisted:false, corrected:true, status:'wrong'
    }}, ''), task);
    for (const resumeMethod of [false, true]) {
      await page.reload();
      await page.getByRole('button', {name:'Продолжить прошлую самопроверку'}).click();
      assert.equal(await box.locator('input').inputValue(), '123');
      assert.doesNotMatch(await note.innerText(), result);
      if (!resumeMethod) await box.getByRole('button', {name:'Как действовать без ответа'}).click();
      assert.match(await note.innerText(), /Способ\. .+100/);
      assert.doesNotMatch(await note.innerText(), result);
      assert.deepEqual(await page.evaluate(() => history.state.mxBasicsCheck.task), task);
    }
    await box.getByRole('button', {name:'Показать разбор'}).click();
    assert.match(await note.innerText(), result);
    await totals(page, 1, 1, 1);
  }
}

async function verify(browser, topic, width) {
  const page = await browser.newPage({viewport:{width, height:820}, serviceWorkers:'block', reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    let seed = 826313;
    Math.random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  });
  await page.route('**/*', route => {
    const url = new URL(route.request().url()), file = path.resolve(root, '.' + url.pathname);
    if (url.origin !== origin || !file.startsWith(root + path.sep) || route.request().method() !== 'GET') return route.abort();
    return route.fulfill({path:file});
  });
  try {
    await page.goto(origin + '/trainers/oge-basics/' + topic + '.html');
    await page.locator('.bs-practice-options > summary').click();
    await totals(page, 0, 0, 0);
    await page.locator('.bh-toggle').click();
    await page.locator('#solutionBtn').click();
    await totals(page, 1, 0, 0);
    assert(await page.locator('#reviewedCount').isVisible());
    assert(await page.locator('#solutionBtn').isDisabled());
    await page.locator('#nextTask').click();
    await totals(page, 1, 0, 0);
    await answer(page);
    await totals(page, 1, 1, 0);
    await page.locator('#nextTask').click();
    await page.locator('.bh-toggle').click();
    await page.locator('#hint1').click();
    await totals(page, 1, 1, 0);
    await answer(page);
    await totals(page, 1, 1, 1);

    if (topic === 'units-area') await resumeLegacyAreaCheck(page);
    if (topic === 'order-of-operations') {
      await page.locator('.bs-navigation > summary').click();
      await page.locator('.bs-navigation [data-route="check"]').click();
      for (let i = 0; i < 5; i++) await answer(page, true);
      assert.equal(await page.locator('#resultScore').textContent(), '5/5');
      await page.locator('#checkResult [data-route="practice"]').click();
      await totals(page, 1, 1, 1);
      await page.reload();
      await page.locator('.bs-practice-options > summary').click();
      await totals(page, 1, 1, 1);
      assert.equal(await page.evaluate(() => window.__trainerDebug.state().best), 5);
      await page.locator('.bh-toggle').click();
      await page.locator('#solutionBtn').click();
      await totals(page, 2, 1, 1);
      for (let n = 2; n <= 4; n++) {
        await page.locator('#nextTask').click();
        await answer(page);
        await totals(page, 2, n, 1);
      }
      assert.equal(await page.locator('#practiceBar').evaluate(bar => bar.style.width), '100%');
    }
    assert.deepEqual(errors, [], topic);
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (let i = 0; i < topics.length; i += 3) {
      await Promise.all(topics.slice(i, i + 3).map((topic, j) => verify(browser, topic, (i + j) % 2 ? 1280 : 360)));
    }
    console.log('Practice counters passed for ' + topics.length + ' trainers, including checkpoint and reload.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
