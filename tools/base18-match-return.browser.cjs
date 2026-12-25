'use strict';
// Run from the repository root with Playwright available on NODE_PATH.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { createSet, intervalText, followUp, explainRow } = require(
  path.resolve('ege-baza/inequality-match/lesson.js')
);
const origin = 'https://mathexam.space';
const handle = r => {
  const url = new URL(r.request().url());
  if (url.origin !== origin || r.request().method() !== 'GET') return r.abort();
  return r.fulfill({ path: path.resolve('.' + url.pathname) });
};

// Interpret the printed linear factors, bases and arguments without consulting the key.
function value(text) {
  const [a, b = 1] = text.replace('−', '-').split('/').map(Number);
  return a / b;
}
function linear(label, x) {
  const text = label.replaceAll('−', '-').replaceAll(' ', '');
  if (!text.includes('x')) return value(text);
  const [a, b] = text.split('x');
  return (a === '-' ? -1 : a === '' ? 1 : Number(a)) * x + Number(b);
}
function satisfies(row, x) {
  let left;
  if (row.kind === 'rational') {
    const denominator = linear(row.denominatorLabel, x);
    if (!denominator) return false;
    left = linear(row.numeratorLabel, x) / denominator;
  } else if (row.kind === 'linear') left = linear(row.leftLabel, x);
  else {
    const base = value(row.baseLabel), argument = linear(row.argument, x);
    if (row.kind === 'log' && argument <= 0) return false;
    left = row.kind === 'log' ? Math.log(argument) / Math.log(base) : base ** argument;
  }
  const right = value(row.rightLabel);
  assert(Number.isFinite(left) && Number.isFinite(right));
  if (Math.abs(left - right) < 1e-10) return ['≥', '≤'].includes(row.relation);
  return (left < right) === ['<', '≤'].includes(row.relation);
}
function inside(s, x) {
  return (s.lower === null || x > s.lower || (x === s.lower && s.includeLower)) &&
    (s.upper === null || x < s.upper || (x === s.upper && s.includeUpper));
}
function verify() {
  let count = 0;
  const seen = new Set();
  for (const mode of ['practice', 'check']) for (let v = 0; v < 24; v++) {
    for (const row of createSet(mode, v).rows) seen.add(row.expression);
  }
  for (let v = 0; v < 24; v++) for (let i = 0; i < 4; i++) {
    const base = createSet('practice', v), a = base.rows[i], trial = followUp(v, i);
    const { row } = trial;
    assert.equal(a.kind, row.kind);
    assert.equal(a.relation, row.relation);
    assert.equal(a.base, row.base);
    assert(!seen.has(row.expression), row.expression);
    seen.add(row.expression);
    assert.notEqual(intervalText(a.solution), intervalText(row.solution));
    for (const [r, choices, key] of [[a, base.choices, Number(base.answer[i]) - 1], [row, trial.choices, trial.key]]) {
      const match = [true, true, true, true];
      assert.equal(new Set(choices.map(intervalText)).size, 4);
      for (const s of choices) {
        if (s.lower === null) assert(!s.includeLower);
        if (s.upper === null) assert(!s.includeUpper);
        if (s.lower !== null && s.upper !== null) assert(s.lower < s.upper);
      }
      // Every endpoint is integral. Probe endpoints, both neighbours and outer rays.
      for (let j = -80; j <= 80; j++) {
        const x = j / 2, actual = satisfies(r, x);
        assert.equal(inside(r.solution, x), actual, r.expression + ' at ' + x);
        choices.forEach((s, k) => { if (inside(s, x) !== actual) match[k] = false; });
        count++;
      }
      assert.deepEqual(match, choices.map((_, k) => k === key));
      const explanation = explainRow(r);
      assert(explanation.endsWith(intervalText(r.solution) + '.'));
      assert(!/NaN|undefined/.test(explanation));
      if (r.kind === 'log') assert.match(explanation, /ОДЗ/);
      if (r.kind === 'rational') assert.match(explanation, /знаменатель равен нулю/);
    }
  }
  console.log('BASE18_ROWS_OK', count, 'substitutions');
}

async function exercise(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 820 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', handle);
  await page.goto(origin + '/ege-baza/inequality-match/index.html');
  const panel = page.locator('#practice-panel');
  const find = s => panel.locator(s);
  const press = s => find(s).press('Enter');
  const input = find('input[name=answer]');
  const note = find('[data-feedback]');
  const reload = async () => {
    const before = [await input.inputValue(), await panel.innerText()];
    await page.reload();
    assert.deepEqual([await input.inputValue(), await panel.innerText()], before);
  };
  const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const baseline = await page.evaluate(() => JSON.stringify([localStorage, document.querySelector('#check-panel').innerHTML]));
  for (let v = 0; v < 24; v++) {
    const base = createSet('practice', v);
    assert.equal(await input.inputValue(), '');
    assert.equal(await find('[data-explain], [data-trial]').count(), 0);
    if (v === 2) {
      await input.fill('23');
      await press('[data-next]');
      await page.reload();
      await press('[data-previous]');
      assert.equal(await input.inputValue(), '23');
      await reload();
      await input.press('Enter');
      assert.equal(await find('[data-explain]').count(), 0);
      await press('[data-hint]');
      await reload();
    }
    await input.fill([...base.answer].reverse().join(''));
    await input.press('Enter');
    assert.match(await note.innerText(), /Проверь строку А/);
    if (v === 2) await reload();
    for (let i = 0; i < 4; i++) {
      const t = followUp(v, i);
      await find('[data-hint-row]').selectOption(String(i));
      for (const action of ['method', 'probe']) {
        await press('[data-' + action + ']');
        assert(!(await note.innerText()).includes(intervalText(base.rows[i].solution)));
      }
      await press('[data-explain]');
      assert((await note.innerText()).includes(explainRow(base.rows[i])));
      if (v === 2) await reload();
      await press('[data-trial]');
      assert.equal(await find('[data-retry-explain]').count(), 0);
      const choices = find('[data-interval]');
      assert.deepEqual(await choices.allInnerTexts(), t.choices.map(intervalText));
      assert.equal(await find('[data-retry-note]').innerText(), '');
      await choices.nth((t.key + 1) % 4).press('Enter');
      assert(!(await find('[data-retry-note]').innerText()).includes(intervalText(t.row.solution)));
      if (v === 2) await reload();
      if (i !== 0) {
        await press('[data-retry-explain]');
        assert((await find('[data-retry-note]').innerText()).includes(explainRow(t.row)));
        if (v === 2) await reload();
      }
      await fits();
      await choices.nth(t.key).press('Enter');
      assert.match(await find('[data-retry-note]').innerText(), i ? /после разбора/ : /после исправления/);
      assert(await find('[data-back]').evaluate(b => b === document.activeElement));
      if (v === 2) await reload();
      await press('[data-back]');
      assert(await input.evaluate(b => b === document.activeElement));
    }
    await input.fill(base.answer);
    await input.press('Enter');
    assert.match(await note.innerText(), /Верно.*с помощью.*после исправления/);
    if (v === 2) await reload();
    await press('[data-next]');
  }
  await input.fill(createSet('practice', 0).answer);
  await input.press('Enter');
  assert.match(await note.innerText(), /знакомые строки/);
  assert.equal(await page.evaluate(() => JSON.stringify([localStorage, document.querySelector('#check-panel').innerHTML])), baseline);
  assert.equal(await page.evaluate(() => sessionStorage.getItem('mathexam.ege-baza.inequality-match.control.v1')), null);
  await page.evaluate(() => sessionStorage.setItem('mathexam.ege-baza.inequality-match.practice.v1', '{"variant":2,"notice":"result"}'));
  await page.reload();
  assert.equal(await input.inputValue(), '');
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw Error('disabled'); }; });
  await input.fill(createSet('practice', 0).answer);
  await input.press('Enter');
  assert.match(await note.innerText(), /Самостоятельно с первой попытки/);
  assert.deepEqual(errors, []);
  console.log('BASE18_PRACTICE_OK', width, '24 sets, 96 rows and 96 follow-ups');
  await page.close();
}

(async () => {
  verify();
  const browser = await chromium.launch();
  try { await Promise.all([320, 1280].map(width => exercise(browser, width))); }
  finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
