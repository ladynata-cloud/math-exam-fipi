'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const D = require('../ege-baza/path/data.js');
require('../ege-baza/path/practice.js');
const hints = require('../ege-baza/path/task-hints.js');
const pool = require('../ege-baza/path/exam-pool.js');
const journey = require('../ege-baza/course-journey.js');

// Run the actual "Начать" and "Завершить" handlers. Sampling each factory in
// isolation misses the interaction between subtype selection and parameters.
function open(hash, raw = null) {
  const nodes = {};
  const document = {
    querySelector(sel) {
      return nodes[sel] ??= { innerHTML: '', classList: { remove() {} }, focus() {} };
    }
  };
  const localStorage = {
    getItem(key) { return key === journey.keys.path ? raw : null; },
    setItem(key, value) { assert.equal(key, journey.keys.path); raw = value; }
  };
  const ctx = vm.createContext({ document, location: { hash, search: '' }, localStorage, URLSearchParams,
    PathData: D, PathExamPool: pool, PathTaskHints: hints, addEventListener() {} });
  ctx.window = ctx;
  for (const file of ['practice-view.js', 'app.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../ege-baza/path', file), 'utf8'), ctx, { filename: file });
  }
  return { nodes, state: ctx.PathCourse.state(), localStorage, read: () => raw };
}

test('1,000 consecutive local checks cover 71 subtypes with varying answers and 192 different graph profiles', () => {
  const keys = new Map(), shapes = new Set();
  let equal = 0;
  for (const hash of ['#diagnostic', '#exam']) {
    const { nodes, state } = open(hash);
    // Contiguous disjoint ranges prevent a parity bias between the two modes.
    for (let n = 0; n < 500; n++) {
      state.serial = (hash === '#diagnostic' ? 11 : 511) + n;
      nodes['#start'].onclick();
      const r = state.active;
      assert.equal(r.bankVersion, 3);
      assert.equal(r.ids.length, 21);
      let key2;
      for (const [i, id] of r.ids.entries()) {
        const t = D.replayTask(id, r.seed + i, r.bankVersion), p = t.params;
        assert.equal(t.seed, r.seed + i);
        assert.equal(t.pos, i + 1);
        assert.ok(D.correct(t, t.solutions?.[0] ?? D.answerText(t)), id);
        if (!keys.has(id)) keys.set(id, new Set());
        keys.get(id).add(t.answer);
        if (t.pos === 2) key2 = t.answer;
        if (t.pos === 18 && t.answer === key2) equal++;
        if (t.pos === 7) {
          const { values, labels } = t.display;
          const rates = values.slice(1).map((v,j) => (v - values[j]) / (labels[j+1] - labels[j]));
          shapes.add(rates.join(',') + '/' + labels[1]);
          assert.equal(t.answer, t.steps.map(s => s.a).join(''));
          assert.equal([...t.answer].sort().join(''), '1234');
        }
        if (t.pos === 8) {
          assert.equal(t.answer, p.order.flatMap((v,j) => p.truth[v] ? [j+1] : []).join(''));
          if (id === 'practice-logic-all') {
            const contradiction = p.order.indexOf(3), converse = p.order.indexOf(1);
            assert.match(t.steps[contradiction].why, /противоречит условию/);
            assert.match(t.steps[converse].why, /Маша/);
            assert.match(hints.hint(t, contradiction), /никто/);
            assert.match(hints.hint(t, converse), /вне кружка/);
          }
        }
        if (id === 'practice-meeting') assert.equal(t.answer * (p.a + p.b), p.dist);
        if (id === 'practice-average-speed') assert.equal(t.answer * (p.d / p.slow + p.d / p.fast), 2 * p.d);
        if (id === 'practice-exponential-equation') assert.equal(p.a ** (t.answer + p.b), p.a ** p.p);
        if (id === 'practice-right-ratio') assert.equal(t.answer, (t.q.includes('sin') ? p.b : p.a) / p.c);
        if (id === 'practice-faces') assert.equal(t.answer, t.q.includes('параллелепипеда') ? 9 : 7);
      }
      state.active = null;
    }
  }
  assert.equal(keys.size, 71);
  for (const [id, answers] of keys) assert.ok(answers.size > 1, id);
  for (const [name, count] of Object.entries({
    'units-match': 24, 'graph-match': 24, 'number-match': 24, 'inequality-match': 24,
    'logic-all': 6, 'logic-order': 6, faces: 2, 'right-ratio': 2,
    'exponential-equation': 5, meeting: 4, 'average-speed': 4
  })) assert.equal(keys.get('practice-' + name).size, count, name);
  assert.ok(equal > 0 && equal < 100);
  assert.equal(shapes.size, 192);
});

test('historical graphs and answer keys survive version 3, including unversioned checks', () => {
  for (const version of [undefined, 1, 2]) {
    const get = (id, seed) => D.replayTask('practice-' + id, seed, version);
    assert.equal(get('units-match', 13).answer, version === 2 ? '2431' : '4123');
    assert.equal(get('inequality-match', 29).answer, version === 2 ? '2134' : '4123');
    const graph = get('graph-match', 18);
    assert.equal(graph.answer, '3412');
    assert.deepEqual(graph.display.values, [10, 12, 8, 8, 14]);
    const logic = get('logic-all', 19);
    assert.equal(logic.answer, '24');
    assert.match(logic.steps[0].why, /противоречит условию/);
    assert.match(logic.steps[2].why, /обратное утверждение/);
  }
});

test('early completion preserves a typed answer, including a saved draft in the other route', () => {
  for (const route of ['#diagnostic', '#exam']) {
    const start = open('#diagnostic');
    start.nodes['#start'].onclick();
    const { ids, seed, bankVersion } = start.state.active;
    const value = D.answerText(D.replayTask(ids[0], seed, bankVersion));
    start.nodes['#answer'].value = value;
    start.nodes['#answer'].oninput();
    const resumed = open(route, start.read());
    resumed.nodes['#finish'].onclick();
    const run = JSON.parse(resumed.read()).runs[0];
    assert.equal(run.i, 1);
    assert.equal(run.interrupted, true);
    assert.equal(run.answers[0].value, value);
    assert.equal(run.answers[0].correct, true);
    assert.equal(run.answers.filter(a => a.skipped).length, 20);
    assert.equal(journey.snapshot(resumed.localStorage).checks.latest.correct, 1);
    assert.match(open('#report', resumed.read()).nodes['#main'].innerHTML, /Верно 1 из 1 проверенных/);
  }
});
