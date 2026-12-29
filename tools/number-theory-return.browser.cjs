'use strict';
// Run from repository root with Playwright available on NODE_PATH. No network writes.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { bank } = require(path.resolve('trainers/number-theory/math.js'));
const origin = 'https://mathexam.space';
async function route(r) {
  const u = new URL(r.request().url());
  if (u.origin !== origin || !/^\/(trainers|assets)\//.test(u.pathname)) return r.abort();
  return r.fulfill({ path: path.resolve('.' + u.pathname) });
}

function answer(kind, {a, b}) {
  if (kind === 'nod') {
    for (let n = Math.min(a,b); n > 0; n--) if (!(a % n || b % n)) return n;
  } else {
    for (let n = Math.max(a,b); n <= a*b; n++) if (!(n % a || n % b)) return n;
  }
  assert.fail('No solution');
}
const url = (kind, id) => origin + '/trainers/grade6-' + kind + '.html?task=' + id;
async function test(browser, kind, width) {
  const page = await browser.newPage({ viewport: {width, height: 780} });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/*', route);
  const el = id => page.locator('#' + id);
  const press = id => el(id).press('Enter');
  const get = () => page.evaluate(() => window.NumberTheoryTrainer.getState());
  const check = async n => { await el('answer-input').fill(String(n)); await press('answer-input'); };
  const fits = async () => assert.equal(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth &&
    [...document.querySelectorAll('#trainer button, #trainer input')].every(e =>
      e.getBoundingClientRect().right <= innerWidth + 1)), true, page.url());
  const verdict = () => page.locator('[data-feedback-scope="answer"]').innerText();
  for (const t of bank) {
    await page.goto(url(kind,t.id));
    await press('mode-independent');
    assert.equal((await get()).guidedUsed, false);
    assert.equal(await el('number-method').count(), 0);
    if (t.a === 12 && t.b === 18) assert.doesNotMatch(await page.locator('body').innerText(), /Пример: 12 =/);
    const correct = answer(kind,t);
    const wrong = answer(kind === 'nod' ? 'nok' : 'nod',t);
    await check(wrong === correct ? correct+1 : wrong);
    assert.equal(await el('number-method').count(), 0);
    assert.match(await el('number-action').innerText(), /делени|Раздели|Разложи/);
    assert.equal(await page.locator('.answer-proof').count(), 0);
    await press('method-list');
    const first = await el('number-method').innerText();
    assert.match(first, /Выпиши|Начни/);
    await fits();
    await press('method-factors');
    const worked = await el('number-method').innerText();
    assert.ok(worked.endsWith(' ' + correct + '.'), t.id + ': ' + worked);
    await fits();
    if (t.id.endsWith('-1') || ['nt-1-2','nt-2-7','nt-3-17','nt-3-18'].includes(t.id)) {
      const before = await get();
      await page.reload();
      assert.deepEqual(await get(), before);
      assert.equal(await el('number-method').innerText(), worked);
      assert.ok(await el('number-action').isVisible());
    }
    await check(correct);
    assert.match(await verdict(), /Использован разбор/);
    assert.doesNotMatch(await verdict(), /без подсказок/);
    await press('fresh-independent');
    const state = await get();
    const next = bank.find(q => q.id === state.taskId);
    assert.equal(next.level,t.level);
    assert.notEqual(answer(kind,next),correct);
    assert.equal(state.answer,'');
    assert.equal(state.guidedUsed || state.hintUsed, false);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'answer-input');
    await check(answer(kind,next));
    assert.match(await verdict(), /без подсказок/);
    await press('resume-previous');
    assert.equal((await get()).taskId,t.id);
    assert.equal(await el('number-method').innerText(),worked);
    assert.match(await verdict(), /повтор знакомого/);
    assert.doesNotMatch(await verdict(), /без подсказок/);
  }
  // A correct answer erased before the next task must still count as seen.
  await page.goto(url(kind,kind === 'nod' ? 'nt-1-1' : 'nt-1-2'));
  await press('mode-independent');
  const seen = new Set();
  for (let i=0; i<16; i++) {
    const id = (await get()).taskId;
    const current = bank.find(q => q.id === id);
    const n = answer(kind,current);
    seen.add(current.id);
    await check(n);
    if (!i) await el('answer-input').fill('');
    await press('fresh-independent');
    const next = await get();
    assert.notEqual(answer(kind,bank.find(q => q.id === next.taskId)),n);
    if (seen.has(next.taskId)) {
      assert.match(await el('answer-section').innerText(),/Знакомый пример/);
      break;
    }
  }
  assert.equal(seen.size,16);
  const completed = await get();
  await page.reload();
  assert.deepEqual(await get(),completed);
  // A new history entry, even for the same address, starts a separate exercise.
  await page.goto('about:blank');
  await page.goto(url(kind,'nt-1-1'));
  await el('divisor-a').fill('2');
  await press('divisor-a');
  await el('quotient-a').fill('2');
  await press('quotient-a');
  await press('mode-independent');
  await check(999);
  await press('hint-toggle');
  const before = await get();
  await page.reload();
  assert.deepEqual(await get(),before);
  await el('answer-input').fill('37');
  await page.reload();
  assert.equal((await get()).answer,'37');
  assert.equal((await get()).hintUsed,true);
  assert.equal(await el('number-action').count(),0);
  await press('fresh-independent');
  await press('resume-previous');
  assert.equal((await get()).answer,'37');
  await press('mode-guided');
  assert.deepEqual((await get()).rowsA,[{divisor:2,quotient:2}]);
  await page.evaluate(() => history.replaceState({mxNumberPractice:{kind:'bad'},other:42},''));
  await page.reload();
  await press('mode-independent');
  assert.equal(await page.evaluate(() => history.state.other),42);
  await page.evaluate(() => { history.replaceState = () => { throw Error('unavailable'); }; });
  await check(999);
  await press('fresh-independent');
  assert.notEqual((await get()).taskId,'nt-1-1');
  await page.goto(url(kind,'nt-1-1') + '&board=1');
  await press('mode-independent');
  await check(999);
  assert.equal(await el('number-action').count(),0);
  assert.equal(await page.evaluate(() => history.state?.mxNumberPractice),undefined);
  assert.deepEqual(errors,[]);
  console.log('BANK_OK',kind,width,bank.length);
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [320,1280]) {
      await Promise.all(['nok','nod'].map(kind => test(browser,kind,width)));
    }
    console.log('NUMBER_THEORY_RETURN_OK');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
