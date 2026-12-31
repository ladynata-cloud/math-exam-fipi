'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const arrows = require('../ege-profil/rehearsal/arrow-transfer.js');
const vectors = require('../ege-profil/rehearsal/vector-transfer.js');
const { matches } = require('../ege-profil/rehearsal/practice.js');

const numbers = (text) =>
  Array.from(text.replaceAll('−', '-').matchAll(/-?\d+(?:,\d+)?/g), (m) => Number(m[0].replace(',', '.')));
const pairs = (text) => Array.from(text.matchAll(/\(−?\d+; −?\d+\)/gu), (m) => numbers(m[0]));
const options = (q) =>
  Array.from((q.prompt.split('Введи номер варианта. ')[1] || '').matchAll(/\d\) ([^.]+)/gu), (m) => m[1]);
const crossSum = ([x, y], [u, v]) => x * v + y * u;
const dot = ([x, y], [u, v]) => x * u + y * v;

function* tasks(bank) {
  for (const [key, build] of Object.entries(bank)) {
    for (let i = 0; i < 3; i++) yield [key, build(i), key + '/' + i];
  }
}

test('№2: the second error is accepted by the parser, distinct from all steps and never gives the answer', () => {
  let total = 0,
    resumes = 0;
  const overlaps = [];
  for (const [, q, id] of tasks({ ...arrows, ...vectors })) {
    const { trap, resume } = q.recovery;
    const overlap = q.mistake[1].includes('и сдвиг AB по горизонтали, и номер') && q.mistake[1];
    assert.equal(trap.length, 2, id);
    const [n, clue] = trap,
      input = String(n).replace('.', ',');
    assert.ok(Number.isFinite(n) && matches(input, n), id);
    for (const value of [q.answer, q.mistake[0], ...q.steps.map((step) => step[2])]) {
      assert.ok(!matches(input, value), id);
    }
    assert.equal(resume.length, q.steps.length - 1, id);
    if (overlap) {
      overlaps.push(id);
      assert.equal(q.mistake[0], q.steps[0][2], id);
      assert.match(overlap, /сдвиг AB по горизонтали, и номер/u);
      assert.ok(
        overlap.includes(id === 'arCompare/0' ? 'разными длинами' : options(q)[q.mistake[0] - 1]),
        id,
      );
    }
    const right = options(q)[q.answer - 1];
    const clues = [clue, ...resume, ...(overlap ? [overlap] : [])];
    assert.equal(new Set([clue, ...resume, q.mistake[1]]).size, resume.length + 2, id);
    for (const text of clues) {
      assert.ok(typeof text === 'string' && text.length > 25, id);
      assert.doesNotMatch(text, /undefined|NaN|null/);
      assert.ok(!numbers(text).includes(q.answer), id);
      if (right) assert.ok(!text.includes(right), id);
    }
    total++;
    resumes += resume.length;
  }
  assert.deepEqual(overlaps.sort(), ['arCompare/0', 'arReverse/0']);
  assert.deepEqual([total, resumes], [123, 162]);
});

test('№2: recover the selected distractor from rotated choices and the grid read by a screen reader', () => {
  for (const [key, q, id] of tasks(arrows)) {
    const [n, clue] = q.recovery.trap;
    if (key === 'arDot') {
      assert.equal(n, crossSum(...pairs(q.prompt)), id);
      continue;
    }
    const label = q.figure.match(/aria-label="([^"]+)"/u)[1];
    const points = Object.fromEntries(
      Array.from(label.matchAll(/([A-Z])\(−?\d+; −?\d+\)/gu), (m) => [m[1], numbers(m[0])]),
    );
    const names = Array.from(label.matchAll(/([A-Z])→([A-Z])/gu), (m) => m[1] + m[2]);
    const delta = ([a, b]) => points[b].map((x, i) => x - points[a][i]);
    const [v, w] = names.map(delta),
      wrong = options(q)[n - 1];
    const axis = key.endsWith('X') ? 0 : 1;
    switch (key) {
      case 'arName':
        assert.equal(wrong[0], names[0][0], id);
        assert.deepEqual(delta(wrong), [v[0], -v[1]], id);
        assert.ok(clue.includes(wrong), id);
        break;
      case 'arZero':
        assert.equal(wrong, names[0], id);
        assert.ok(Math.hypot(...v) > 0 && v.includes(0), id);
        break;
      case 'arCompare':
      case 'arParallel':
        assert.equal(
          wrong,
          v[0] * w[1] === v[1] * w[0] && dot(v, w) > 0 ? 'направлены противоположно' : 'равны',
          id,
        );
        break;
      case 'arCopy':
      case 'arOpposite':
      case 'arStretch':
      case 'arReverse':
      case 'arCollapse': {
        const base = q.prompt.match(/Отложи от ([A-Z]) вектор/u)[1];
        const k = key === 'arCopy' ? 1 : key === 'arOpposite' ? -1 : numbers(q.prompt)[0];
        let endpoint = wrong;
        if (id === 'arStretch/0') {
          // The reflected endpoint's number is also the first step. The extra trap is the scaled x shift.
          assert.equal(n, k * v[0], id);
          assert.match(clue, /удвоенной/u);
          endpoint = options(q)[v[0] - 1];
          assert.ok(q.recovery.resume[0].includes('номер точки ' + endpoint), id);
        } else assert.ok(clue.includes(endpoint), id);
        assert.deepEqual(delta(base + endpoint), k ? [k * v[0], -k * v[1]] : v.map((x) => -x), id);
        break;
      }
      case 'arWalk':
      case 'arMove':
      case 'arReturn':
        assert.deepEqual(delta(wrong), w, id);
        break;
      case 'arDiagonal':
        assert.deepEqual(
          delta(wrong),
          w.map((x, i) => x - v[i]),
          id,
        );
        break;
      case 'arDifference':
        assert.equal(wrong, names[1], id);
        break;
      case 'arRight': {
        assert.ok(dot(...wrong.split(' и ').map(delta)) > 0, id);
        assert.match(clue, /горизонтальную и вертикальную/u);
        const [first, second] = options(q)[q.answer - 1].split(' и ').map(delta);
        assert.ok((first[1] === 0 && second[0] === 0) || (first[0] === 0 && second[1] === 0), id);
        break;
      }
      case 'arGridX':
      case 'arGridY':
        assert.equal(n, v[axis] + Math.sign(v[axis]), id);
        break;
      case 'arPointX':
      case 'arPointY':
        assert.deepEqual(options(q), [], id);
        assert.deepEqual(points.B, pairs(q.prompt)[1], id);
        assert.equal(n, points.B[axis], id);
        break;
      case 'arStraight':
        assert.equal(n, Math.hypot(...v) + 1, id);
        break;
      case 'arLength':
        assert.equal(n, dot(v, v), id);
        assert.match(q.recovery.resume[0], /модуль разности ординат/u);
        assert.equal(q.steps[1][2], Math.abs(v[1]), id);
        break;
      default:
        assert.fail(id);
    }
  }
});

test('№2: derive all 57 coordinate traps from the mathematical data in the prompt', () => {
  for (const [key, q, id] of tasks(vectors)) {
    const [a, b] = pairs(q.prompt),
      nums = numbers(q.prompt);
    const k = /первую|абсциссу/u.test(q.prompt) ? 0 : 1;
    const [n] = q.recovery.trap;
    switch (key) {
      case 'vShift':
      case 'vEquation':
        assert.equal(n, a[k] + b[k], id);
        break;
      case 'vEnd':
      case 'vStart':
        assert.equal(n, a[k], id);
        break;
      case 'vMove':
        assert.equal(n, b[k], id);
        break;
      case 'vLength':
        assert.equal(n, a[0] + a[1], id);
        break;
      case 'vDistance':
      case 'vNormDiff':
        assert.equal(n, Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]), id);
        break;
      case 'vMissing':
        assert.equal(n, nums[1] - Math.abs(nums[0]), id);
        break;
      case 'vStretch':
        assert.equal(n, nums[0] + Math.abs(nums[1]), id);
        assert.ok(q.recovery.trap[1].includes(q.prompt.match(/−\d+a/u)[0]), id);
        assert.match(q.recovery.trap[1], /модуль коэффициента/u);
        break;
      case 'vSum':
        assert.equal(n, a[1 - k] + b[1 - k], id);
        break;
      case 'vDiff':
        assert.equal(n, b[k] - a[k], id);
        break;
      case 'vScale':
        assert.equal(n, a[k] + nums[2], id);
        break;
      case 'vLinear':
        assert.equal(n, nums[4] * (a[k] - b[k]), id);
        break;
      case 'vPerp':
        assert.equal(n, 0, id);
        break;
      case 'vDot':
        assert.equal(n, crossSum(a, b), id);
        break;
      case 'vSelf':
        assert.equal(n, a[0] * a[1], id);
        break;
      case 'vAngle':
        assert.ok(Math.abs(n - nums[0] * Math.cos((nums[2] * Math.PI) / 180)) < 1e-10, id);
        break;
      case 'vCos':
        assert.equal(n, nums[2] / nums[0], id);
        assert.ok(Math.abs(n) > 1, id);
        break;
      default:
        assert.fail(id);
    }
  }
});

test('№2 · все 141 позиции в меню, включая последнюю неверную гипотезу', () => {
  const { feedback } = require('../ege-profil/rehearsal/practice.js');
  let total = 0,
    wrong = 0,
    last = 0;
  for (const [, q, id] of tasks(arrows)) {
    if (!q.choiceCount) continue;
    const listed = options(q);
    assert.equal(listed.length, q.choiceCount, id);
    for (let n = 1; n <= listed.length; n++) {
      total++;
      const raw = 3 * n + '/3';
      if (n === q.answer) {
        assert.equal(feedback(q, raw), null, id);
        continue;
      }
      wrong++;
      const result = feedback(q, raw);
      const guided = feedback(q, raw, q.steps.length - 1, true);
      assert(result.help && !result.part && !result.first, id);
      assert.equal(guided.message, result.message, id);
      assert.notEqual(result.message, q.steps[0][1], id);
      assert(!result.message.includes(listed[q.answer - 1]), id);
      if (q.recovery.other && n === q.recovery.other[0]) {
        last++;
        assert.equal(result.message, q.recovery.other[1], id);
        assert.match(result.message, listed[n - 1] === 'не коллинеарны' ? /множитель/ : /знак/, id);
      }
    }
  }
  assert.deepEqual([total, wrong, last], [141, 96, 6]);
});
