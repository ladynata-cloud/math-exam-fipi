'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const source = fs.readFileSync(path.resolve(__dirname, '../ege-baza/diagnostic.js'), 'utf8');
const basic = ['7', '41,8', '31', '7', '0,72', '1980', '0,5', '6', '6', '11'];
const advanced = ['9', '12', '30', '5', '2', '75165', '78', '19'];

function page(mode, query = '', before = () => {}) {
  const {window} = new JSDOM('<div id="host"></div>', {
    url: 'https://mathexam.space/ege-baza/?diagnostic=' + mode + query, runScripts:'outside-only'
  });
  before(window);
  window.eval(source);
  const host = window.document.querySelector('#host');
  const events = [];
  window.addEventListener('base-practice', e => events.push(e.detail));
  const mount = () => window.BaseDiagnostic.mount(host,mode);
  mount();
  const find = s => host.querySelector(s);
  const click = s => find('[data-bd-action="' + s + '"]').click();
  const key = key => find('[data-bd-value]').dispatchEvent(new window.KeyboardEvent('keydown', {key, bubbles:true}));
  function type(value) { for (const c of value) key(c); }
  function fill(values) {
    for (const value of values) {
      if (value) type(value);
      click(value ? 'next' : 'skip');
    }
  }
  return {window, host, find, click, key, type, mount, events, fill};
}

for (const [mode,answers] of [['basic',basic], ['advanced',advanced]]) {
  test(mode + ' accepts the full answer key, finalizes once, and reopens the report', () => {
    const p = page(mode);
    assert.equal(p.find('input'), null);
    p.window.BaseDiagnostic.markSheet();
    p.fill(answers);
    assert.equal(p.events.length, 0);
    assert.equal(p.find('.bd-report'), null);
    p.click('finish');
    assert.equal(p.events.length, answers.length);
    assert.ok(p.events.every(e => e.correct && !e.assisted && e.source === 'diagnostic'));
    assert.ok(p.events[0].usedRefSheet);
    assert.ok(!p.events[1].usedRefSheet);
    assert.equal(new Set(p.events.map(e => e.skill)).size, answers.length);
    p.mount();
    assert.ok(p.find('.bd-report'));
    p.click('retry-0');
    p.type(answers[0]);
    p.click('check');
    assert.match(p.find('[data-bd-note]').textContent, /верно/);
    p.click('done');
    assert.equal(p.events.length, answers.length);
    p.window.close();
  });
}

test('edits, drafts, unfinished numbers, skipped items, arithmetic bridges and isolated retries', () => {
  const p = page('basic', '&resume=1&focus=diag_b04_neg');
  p.find('[data-bd-key="6"]').click();
  p.click('next');
  p.type('41.');
  p.click('next');
  assert.match(p.find('[data-bd-note]').textContent, /Допишите/);
  p.mount();
  assert.equal(p.find('[data-bd-value]').textContent, '41,');
  p.key('Delete');
  p.type('5,8');
  p.click('next');
  p.type('-');
  p.click('next');
  assert.match(p.find('[data-bd-note]').textContent, /Допишите/);
  p.type('1');
  p.click('next');
  p.fill(Array(7).fill(''));
  p.click('go-0');
  p.key('Backspace');
  p.type('7');
  p.click('go-9');
  p.click('skip');
  p.click('finish');
  assert.equal(p.events.filter(e => typeof e.correct === 'boolean').length, 3);
  assert.equal(p.events[0].correct, true);
  assert.equal(p.events[1].detectedTrapId, 'decimals');
  assert.equal(p.events[2].detectedTrapId, 'square');
  assert.ok(p.find('.bd-xray').href.includes('/likbez/rentgen-scheta.html?'));
  const link = new URL(p.find('[data-bd-id="diag_b04_neg"] a').href);
  assert.equal(link.searchParams.get('from'), '/ege-baza/?diagnostic=basic&resume=1&focus=diag_b04_neg');
  assert.equal(link.searchParams.get('trap'), 'powers');
  p.mount();
  assert.equal(p.window.document.activeElement.dataset.bdId, 'diag_b04_neg');
  p.window.close();
});

test('№19 accepts every five-digit multiple of 15 formed by deleting three digits in order', () => {
  const p = page('advanced');
  p.fill(Array(8).fill(''));
  p.click('finish');
  p.click('retry-5');
  const valid = new Set();
  const raw = '74513625';
  for (let bits = 0; bits < 256; bits++) {
    const digits = [...raw].filter((_,i) => bits & (1<<i)).join('');
    if (digits.length === 5 && Number(digits) % 15 === 0) valid.add(digits);
  }
  assert.ok(valid.size > 1);
  for (const digits of [...valid, '12345', '7451', '745', '74513', '75165,0']) {
    p.key('Delete');
    p.type(digits);
    p.click('check');
    assert.equal(p.find('[data-bd-note]').textContent === 'Теперь верно!', valid.has(digits), digits);
  }
  p.window.close();
});

test('class and challenge modes never inspect private storage or dispatch attempts', () => {
  for (const query of ['&mode=class', '&challenge=1', '&clean=1']) {
    let reads = 0;
    const p = page('advanced', query, w => Object.defineProperty(w, 'localStorage', {
      get() { reads++; throw Error('blocked'); }
    }));
    p.fill(advanced);
    p.click('finish');
    assert.equal(reads, 0);
    assert.equal(p.events.length, 0);
    assert.ok(p.find('.bd-report'));
    p.window.close();
  }
});

test('storage restrictions do not interrupt the diagnostic', () => {
  const p = page('basic', '', w => Object.defineProperty(w, 'localStorage', {
    get() { throw Error('blocked'); }
  }));
  p.fill(basic);
  p.click('finish');
  assert.ok(p.find('.bd-report'));
  assert.match(p.host.textContent, /Браузер не сохраняет/);
  p.window.close();
});
