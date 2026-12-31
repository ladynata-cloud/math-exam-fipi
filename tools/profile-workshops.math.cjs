'use strict';
// Run with Node 24. Check the exported lessons without the DOM or the site's answer checker.
const test = require('node:test');
const assert = require('node:assert/strict');

function keys(n, expected) {
  const lesson = require('../assets/profile-workshops/' + n + '.js').lesson;
  const questions = [lesson.experiment, ...lesson.guided.steps];
  assert.deepEqual(questions.map(q => q.correct), expected);
  for (const q of questions) {
    assert.ok(q.options[q.correct] && q.feedback[q.correct]);
    assert.equal(q.options.length, q.feedback.length);
  }
  return {chosen: questions.map(q => q.options[q.correct]), a: lesson.independent.answer, b: lesson.transfer.answer};
}

test('№14 — projection, sine and inverse problem', () => {
  const {chosen, a, b} = keys(14, [1, 2, 0, 1, 2, 0, 1]);
  const base = Math.hypot(4, 3), diagonal = Math.hypot(base, 12);
  assert.ok(Math.asin(12 / diagonal) > Math.asin(4 / diagonal));
  assert.deepEqual(chosen.slice(4), [String(base), String(diagonal), '12/' + diagonal]);
  assert.equal(a, '3/' + diagonal);
  const height = Number(b);
  assert.ok(height > 0);
  assert.equal(height / Math.hypot(9, 12, height), 4 / 5);
});

test('№17 — four areas and the parallel through the intersection', () => {
  const {chosen, a, b} = keys(17, [1, 2, 0, 1, 2, 0, 1]);
  const side = Math.sqrt(8 * 18);
  assert.equal(chosen[4], '2/3');
  assert.equal(side / 18, 2 / 3);
  assert.equal(8 + 18 + 2 * side, 50);
  assert.equal(a, String((Math.sqrt(64) - Math.sqrt(9)) ** 2));
  // Interpolate the length between bases at the diagonal intersection.
  const lower = Number(b), t = 8 / (8 + lower);
  assert.ok(t > 0 && t < 1);
  assert.equal((1 - t) * 8 + t * lower, 12);
});

// Solve x² + bx + c = y for every requested level, counting a double root once.
function roots(b, c, levels) {
  const xs = new Set();
  for (const y of levels) {
    const d = b * b - 4 * (c - y);
    if (d >= 0) for (const sign of [-1, 1]) xs.add((-b + sign * Math.sqrt(d)) / 2);
  }
  return [...xs].sort((x, y) => x - y);
}

test('№18 — check endpoints, vertex, folds and open right boundary', () => {
  const {chosen, a, b} = keys(18, [1, 2, 0, 1, 2, 0, 1]);
  const count = (c, ...ys) => roots(-4, c, ys).filter(x => x >= 0 && x <= 3).length;
  assert.equal(count(5, 3), 1);
  const heights = c => [0, 2, 3].map(x => x * x - 4 * x + c);
  const [left, vertex, right] = heights(5);
  assert.deepEqual([vertex - 1, vertex, (vertex + right) / 2, right, 3, left, left + 1]
    .map(y => count(5, y)), [0, 1, 2, 2, 1, 1, 0]);
  assert.equal(chosen.at(-1), '{' + vertex + '} ∪ (' + right + '; ' + left + ']');
  const [lo, hi] = [...new Set(heights(2).map(Math.abs))].sort((x, y) => x - y);
  assert.deepEqual([-1, 0, lo / 2, lo, (lo + hi) / 2, hi, hi + 1]
    .map(y => y < 0 ? 0 : count(2, y, -y)), [0, 1, 2, 3, 3, 2, 0]);
  assert.equal(a, '[' + lo + ';' + hi + ')');
  const xs = roots(-8, 11, [-4, 4]);
  assert.deepEqual(xs, [1, 3, 5, 7]);
  assert.deepEqual(xs.flatMap(x => [x, x + .5]).map(t => xs.filter(x => x >= 0 && x < t).length),
    [0, 1, 1, 2, 2, 3, 3, 4]);
  assert.equal(b, '(' + xs[2] + ';' + xs[3] + ']');
});

// Forbidden pairs form disjoint components of at most four cards in these tasks.
// Solve each component separately, then combine independent optima.
function cards(n, conflict, required) {
  const rest = new Set(Array.from({length: n}, (_, i) => i + 1));
  let size = 0, min = 0;
  const forced = [];
  while (rest.size) {
    const group = [rest.values().next().value];
    rest.delete(group[0]);
    for (const x of group) for (const y of rest) {
      if (conflict(x, y)) { group.push(y); rest.delete(y); }
    }
    assert.ok(group.length <= 4);
    const valid = [];
    for (let mask = 0; mask < 2 ** group.length; mask++) {
      const pick = group.filter((x, i) => mask & (1 << i));
      if (group.includes(required) && !pick.includes(required)) continue;
      if (!pick.some((x, i) => pick.slice(i + 1).some(y => conflict(x, y)))) valid.push(pick);
    }
    const best = Math.max(...valid.map(p => p.length));
    const winners = valid.filter(p => p.length === best);
    size += best;
    min += Math.min(...winners.map(p => p.reduce((x, y) => x + y, 0)));
    forced.push(...group.filter(x => winners.every(p => p.includes(x))));
  }
  return {size, min, forced: forced.sort((x, y) => x - y)};
}

test('№19 — maximum, minimum sum with 25, and intersection of all maximum sets', () => {
  const {chosen, a, b} = keys(19, [2, 1, 0, 2, 0, 1]);
  const sum = k => (x, y) => x + y === k;
  assert.deepEqual([11, 12].map(k => cards(10, sum(k)).size), [5, 6]);
  const guided = cards(15, sum(18));
  assert.equal(guided.size, 9);
  assert.deepEqual(chosen[3].match(/\d+/g).map(Number), guided.forced);
  assert.equal(cards(25, sum(28)).size, 14);
  const with25 = cards(25, sum(28), 25);
  assert.equal(with25.size, 14);
  assert.equal(a, String(with25.min));
  const chains = cards(20, (x, y) => Math.abs(x - y) === 6);
  assert.equal(chains.size, 12);
  assert.deepEqual(chains.forced, [3, 4, 5, 6, 15, 16, 17, 18]);
  assert.equal(b, String(chains.forced.length));
});
