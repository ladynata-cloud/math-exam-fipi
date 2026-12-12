'use strict';
// Run on a trusted checkout of #1027. Exercise the original calculations and
// scoring with deterministic inputs, without browser layout or external scripts.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const trainers = path.resolve(process.argv[2], 'trainers');
const preview = process.argv[3];
const subject = (base, file) => path.join(preview || base, file);
const basics = path.join(trainers, 'oge-basics');
const percent = path.join(basics, 'percentages');
const division = require(path.join(basics, 'multiplication-division/division-guided-core.js'));
const stats = {
  pid: process.pid, preview: !!preview, mixDrift: 0, repeatsCredited: 0, division: 0, steps: 0, explicitZero: 0, transfer: 0,
  skills: 0, percents: 0, repeatedPrompts: {}, rounding: 0,
  hintsCountedAsFirst: 0, extraDecimalsAccepted: 0
};
const number = text => Number(String(text).replace(',', '.'));
for (const {id} of division.topics) {
  const record = (i, props = {}) => ({task: division.makeProgressive(id, i, 0), topic: id, ...props});
  const history = [
    record(0, {errors: 1}), record(0), record(1),
    record(2, {hints: 1}), record(3, {reveals: 1})
  ];
  const progress = division.progress(history, id);
  assert.equal(progress.independent, 1, id);
  assert.equal(progress.supported, 4, id);
  stats.transfer++;
  for (let tier = 0; tier < 3; tier++) for (let i = 0; i < 100; i++) {
    const task = division.makeProgressive(id, i, tier);
    const plan = division.plan(task);
    const product = number(task.divisor) * number(plan.quotient);
    assert(Math.abs(number(task.dividend) - product - number(plan.remainder)) < 1e-7, id);
    assert(number(plan.remainder) >= 0 && number(plan.remainder) < number(task.divisor));
    for (const action of plan.actions) {
      assert(division.check(action.answer, action), id + ' ' + action.kind);
      assert(!division.check(' ', action) && !division.check('', action), id);
      if (String(action.answer) === '0') stats.explicitZero++;
      stats.steps++;
    }
    stats.division++;
  }
}

function context(search = '') {
  // Same sequence in every file so that immediate repeats are reproducible.
  let seed = 53222;
  const math = Object.create(Math);
  math.random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const storage = new Map(), nodes = new Map();
  function node() {
    return {
      dataset: {}, value: '', style: {}, textContent: '',
      setAttribute() {}, addEventListener() {}, appendChild() {}, focus() {},
      classList: {add() {}, remove() {}, toggle() {}},
      querySelector() { return input; }, querySelectorAll() { return []; }
    };
  }
  const input = node();
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, node());
    return nodes.get(id);
  }
  const document = {
    getElementById: get, querySelectorAll() { return []; }, querySelector() { return null; },
    createElement: node, createTextNode: String, addEventListener() {}
  };
  const localStorage = {
    getItem(key) { return storage.get(key) ?? null; },
    setItem(key, value) { storage.set(key, value); }
  };
  return {document, window: {}, URLSearchParams, location: {search}, Math: math, localStorage, get, input};
}
function inline(html) {
  const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g));
  assert.equal(scripts.length, 1);
  return scripts[0][1];
}
const map = fs.readFileSync(path.join(percent, 'index.html'), 'utf8');
const routes = {
  43: 'percent-change', 44: 'percent-choose-question', 45: 'percent-final-checkpoint',
  46: 'percent-meaning', 47: 'percent-of-number-and-whole', 48: 'proportion'
};
for (const [id, slug] of Object.entries(routes)) {
  assert(map.includes('href="' + slug + '.html"'), '42 → ' + id);
  const page = context();
  const source = inline(fs.readFileSync(subject(percent, slug + '.html'), 'utf8'));
  const onLoad = "document.addEventListener('DOMContentLoaded',boot);";
  assert(source.includes(onLoad));
  // Expose closure functions instead of booting the home page. No function bodies are replaced.
  const expose = 'window.exercise={SKILLS,set(k){mode=k;newTask()},task:()=>task,state:()=>state,' +
    'practiceCheck,showHint,showSolution,newTask,load};';
  vm.runInNewContext(source.replace(onLoad, expose), page);
  const api = page.window.exercise;
  function answer(value = api.task().answer) {
    page.input.value = String(value);
    api.practiceCheck();
  }
  for (const key of Object.keys(api.SKILLS)) {
    stats.skills++;
    for (let i = 0; i < 20; i++) {
      api.set(key);
      const old = api.task(), solo = api.state().independent[key], helped = api.state().supported[key];
      answer(old.type === 'choice' ? (old.answer + 1) % old.options.length : old.answer + 1);
      assert.equal(page.get('p-next').disabled, true, key);
      answer();
      assert.equal(api.state().supported[key], helped + 1);
      assert.equal(api.state().independent[key], solo);
      api.newTask(true);
      assert.equal(api.task().skill, key);
      if (api.task().prompt === old.prompt) {
        const label = id + '/' + key;
        stats.repeatedPrompts[label] = (stats.repeatedPrompts[label] || 0) + 1;
      }
      answer();
      api.load();
      assert.equal(api.state().independent[key], solo + 1);
      api.newTask();
      api.showHint(1);
      answer();
      assert.equal(api.state().supported[key], helped + 2);
      api.newTask();
      api.showSolution();
      answer();
      assert.equal(api.state().independent[key], solo + 1);
      stats.percents++;
    }
  }
  for (let i = 0; i < 20; i++) {
    api.set('mix');
    const original = api.task();
    answer(original.type === 'choice' ? (original.answer + 1) % original.options.length : original.answer + 1);
    answer();
    api.newTask(true);
    if (api.task().skill !== original.skill) stats.mixDrift++;
  }
  if (id === '46') {
    // Force the 1% generator to offer only one possible problem.
    page.Math.random = () => 0;
    api.set('one');
    answer(-100);
    answer();
    const previous = api.task().prompt;
    const before = api.state().independent.one;
    api.newTask(true);
    assert.equal(api.task().prompt, previous);
    answer();
    if (api.state().independent.one !== before) stats.repeatsCredited++;
  }
}
const html = fs.readFileSync(subject(trainers, 'rounding-stepwise.html'), 'utf8');
const select = html.match(/<select id="place">(.*?)<\/select>/)[1];
assert(!select.includes('selected'));
for (const [search, place] of [['', 1], ['?place=1', 1], ['?place=2', 2]]) {
  const page = context(search);
  page.get('place').value = select.match(/<option value="([^"]+)"/)[1];
  vm.runInNewContext(inline(html), page);
  function advance() {
    page.clickDigit(page.task.ti);
    page.clickDigit(page.task.li);
    page.decide(page.task.decision);
  }
  function answer(value) {
    page.get('ans').value = value;
    page.check();
  }
  for (let i = 0; i < 100; i++) {
    assert.equal(page.task.p, place);
    const previous = page.task.display, scale = 10 ** place;
    assert.equal(page.task.ans, Math.floor((Number(previous) + scale / 2) / scale) * scale);
    const before = page.stats.right;
    advance();
    answer(String(page.task.ans + scale));
    answer(page.task.ansText);
    assert.equal(page.stats.right, before);
    page.next();
    assert.notEqual(previous, page.task.display);
    assert.equal(page.task.p, place);
    advance();
    answer(page.task.ansText);
    assert.equal(page.stats.right, before + 1);
    page.next();
    page.hint();
    advance();
    answer(page.task.ansText);
    if (page.stats.right === before + 2) stats.hintsCountedAsFirst++;
    page.next();
    advance();
    answer(page.task.ansText + '.00000000000000000001');
    if (page.solved) stats.extraDecimalsAccepted++;
    if (!page.solved) {
      answer('00' + page.task.ansText + ',00');
      assert(page.solved, 'equivalent decimal rejected');
    }
    page.next();
    stats.rounding++;
  }
}
console.log(JSON.stringify(stats));
// An observation of the current trainers is not a release approval.
if (Object.keys(stats.repeatedPrompts).length || stats.hintsCountedAsFirst ||
    stats.extraDecimalsAccepted || stats.mixDrift || stats.repeatsCredited) process.exitCode = 1;
