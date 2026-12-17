'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const D = require('../ege-baza/path/data.js');
require('../ege-baza/path/practice.js');
const hints = require('../ege-baza/path/task-hints.js');
const pool = require('../ege-baza/path/exam-pool.js');
const journey = require('../ege-baza/course-journey.js');

function pick(position, seed) {
  const options = pool.select(D.meta, position);
  return options[(seed + 1) % options.length].id;
}
test('independent match permutations at 2 and 18, reproducible historical keys', () => {
  let equal = 0;
  const keys = [new Set(), new Set()];
  for (let seed = 11; seed < 1011; seed++) {
    const pair = [2, 18].map((position, i) => {
      const id = pick(position, seed), n = seed + position - 1, task = D.task(id, n);
      assert.equal(task.answer, task.steps.map(step => step.a).join(''));
      assert.equal(task.answer, D.replayTask(id, n, 2).answer);
      keys[i].add(task.answer);
      return task;
    });
    if (pair[0].answer === pair[1].answer) equal++;
    assert.equal(...pair.map(task => D.replayTask(task.id, task.seed).answer));
  }
  assert.deepEqual(keys.map(set => set.size), [24, 24]);
  assert.ok(equal > 0 && equal < 100, String(equal));
});

test('graded variants change the answer, keep exact arithmetic and support old saves', () => {
  for (const [id, old] of [['probability', .9], ['mixtures', 9], ['motion', 90]]) {
    const answers = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      const t = D.task(id, seed), p = t.params;
      const expected = id === 'motion'
        ? p.dist.reduce((a, b) => a + b) / p.dist.reduce((a, d, i) => a + d / p.speed[i], 0)
        : id === 'mixtures' ? p.mass * p.rate / (p.mass + p.water)
        : p.ratio ? (p.major ? p.ratio : 1) / (1 + p.ratio)
        : (p.fault ? p.bad : p.total - p.bad) / p.total;
      assert.equal(t.answer, expected);
      assert.equal(t.steps.at(-1).a, expected);
      assert.ok(D.correct(t, D.answerText(t)));
      assert.equal(D.replayTask(id, seed).answer, old);
      answers.add(expected);
    }
    assert.ok(answers.size >= 10);
  }
  const example = D.task('probability', 4);
  assert.equal(example.steps[0].a, 5);
  assert.match(hints.hint(example, 0), /одну часть/);
  assert.ok(D.correct(example, '1/5'));
  assert.ok(!D.correct(example, '1/4'));
});

function completed() {
  const seed = 11, ids = Array.from({ length: 21 }, (_, i) => pick(i + 1, seed));
  const answers = ids.map((id, i) => {
    const t = D.task(id, seed + i), value = i === 8 ? '54' : String(t.solutions?.[0] ?? D.answerText(t));
    return { id, seed: seed + i, value, correct: D.correct(t, value) };
  });
  return { version: 1, serial: 12, lessons: {}, seen: {}, active: null, runs: [
    { kind: 'diagnostic', bankVersion: 2, seed, ids, start: 1, finished: 2, i: 21, answers }
  ] };
}

test('the course and report reopen the exact grid and retain the diagnostic score', () => {
  let raw = JSON.stringify(completed());
  const localStorage = {
    getItem(key) { return key === journey.keys.path ? raw : null; },
    setItem(key, value) { assert.equal(key, journey.keys.path); raw = value; }
  };
  const first = journey.snapshot(localStorage);
  assert.equal(first.checks.latest.correct, 20);
  assert.match(first.recommendation.href, /#review=9$/);
  const nodes = {}, document = {
    querySelector(sel) { return nodes[sel] ??= { innerHTML: '', classList: { remove() {} }, focus() {} }; }
  };
  const location = { search: '', hash: '#report' };
  const ctx = vm.createContext({ document, location, localStorage, URLSearchParams,
    PathData: D, PathExamPool: pool, PathTaskHints: hints, addEventListener() {} });
  ctx.window = ctx;
  for (const file of ['practice-view.js', 'app.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../ege-baza/path', file), 'utf8'), ctx, { filename: file });
  }
  const report = nodes['#main'].innerHTML;
  const grid = D.task('practice-grid-cut', 19);
  const markup = ctx.PathPracticeView.markup(grid);
  assert.match(markup, /<svg/);
  assert.ok(report.includes(markup));
  assert.match(report, /match-labels/);
  assert.match(report, /#review=9/);
  location.hash = '#review=9';
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../ege-baza/path/app.js'), 'utf8'), ctx);
  assert.ok(nodes['#main'].innerHTML.includes(markup));
  assert.match(nodes['#main'].innerHTML, /весь прямоугольник/);
  document.querySelector('#answer').value = '48';
  nodes['#answerForm'].onsubmit({ preventDefault() {} });
  const corrected = JSON.parse(raw).runs[0].answers[8];
  assert.equal(corrected.value, '54');
  assert.equal(corrected.corrected, true);
  const after = journey.snapshot(localStorage);
  assert.equal(after.checks.latest.correct, 20);
  assert.doesNotMatch(after.recommendation.href, /#review=9$/);
});

test('page 20 retains an older probability draft and counts the new attempt only once', () => {
  const older = {seed: 0, stage: 3, step: 0, help: false, attempted: false, independent: 2,
    guided: 1, draft: '0,9', note: 'сначала проверить детали', checks: []};
  const initial = completed();
  initial.lessons.probability = older;
  let raw = JSON.stringify(initial);
  const localStorage = {getItem: () => raw, setItem: (key, value) => {assert.equal(key, journey.keys.path); raw = value;}};
  function open(url) {
    let mounted, link;
    const location = new URL(url);
    const history = {replaceState(_state, _title, href) { location.href = href; }};
    const nodes = {};
    const document = {createElement() {return {};}, querySelector(sel) {
      return nodes[sel] ??= {innerHTML:'', classList:{remove() {}}, querySelector() {return null;}, prepend(el) {link = el.href;}};
    }};
    const ctx = vm.createContext({document, location, history, localStorage, URL, URLSearchParams,
      PathData:D, PathPracticeView:{study() {}}, PathTaskFirst:{valid:()=>true, mount(_host, context) {mounted = context;}},
      addEventListener() {}});
    ctx.self = ctx.top = ctx.window = ctx;
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../ege-baza/path/app.js'),'utf8'),ctx);
    return {location, get mounted() {return mounted;}, get link() {return link;}};
  }
  const courseUrl = 'https://mathexam.space/ege-baza/path/index.html#lesson=probability';
  const reader = open(courseUrl.replace('#', '?guide=steps#'));
  assert.equal(reader.mounted.task.params.ratio,4);
  assert.equal(reader.link,courseUrl);
  reader.mounted.lesson.guided++;
  reader.mounted.save();
  reader.location.searchParams.delete('guide');
  reader.mounted.fresh('probability');
  assert.equal(reader.mounted.task.params.ratio,9);
  reader.mounted.lesson.draft='0,1';
  reader.mounted.lesson.independent++;
  reader.mounted.save();
  reader.mounted.save();
  const reloaded = open(reader.location.href);
  assert.equal(reloaded.mounted.task.params.ratio,9);
  assert.equal(reloaded.mounted.lesson.draft,'0,1');
  const back = open(reloaded.link);
  assert.match(back.mounted.task.q,/детал/);
  assert.deepEqual(JSON.parse(JSON.stringify(back.mounted.lesson)),{...older,guided:2,independent:3});
  assert.equal(back.link,undefined);
});
