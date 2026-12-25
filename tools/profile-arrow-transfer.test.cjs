'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../ege-profil/rehearsal/arrow-transfer.js');
const lessons = require('../ege-profil/start/vector-basics-data.js');
const {matches} = require('../ege-profil/rehearsal/practice.js');
const examples = key => [0, 1, 2].map(i => bank[key](i));
const signed = value => Number(value.replace('−', '-'));
const numbers = q => q.steps.map(step => step[2]);
const options = q => [...q.prompt.matchAll(/(\d)\) ([^.]+)\./gu)].map(m => m[2]);
const selected = q => options(q)[q.answer - 1] ?? q.answer;
const subtract = (a, b) => [a[0] - b[0], a[1] - b[1]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const abs = a => Math.sqrt(dot(a, a));
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

const sourceTypes = [
  [/^read-/, 'arName'], [/^zero-/, 'arZero'], [/^equal-|^parallel-unequal/, 'arCompare'],
  [/^copy-/, 'arCopy'], [/^parallel-opposite|^not-parallel/, 'arParallel'],
  [/^triangle-transfer/, 'arMove'], [/^triangle-return/, 'arReturn'], [/^triangle-/, 'arWalk'],
  [/^parallelogram-/, 'arDiagonal'], [/^opposite-/, 'arOpposite'], [/^difference-/, 'arDifference'],
  [/^scale-minus/, 'arReverse'], [/^scale-zero/, 'arCollapse'], [/^scale-/, 'arStretch'],
  [/^coordinates-(right|left)/, 'arGridX'], [/^coordinates-down/, 'arGridY'],
  [/^coordinates-negative/, 'arPointX'], [/^coordinates-/, 'arPointY'],
  [/^length-(horizontal|vertical|down$)/, 'arStraight'], [/^length-/, 'arLength'],
  [/^dot-right-angle/, 'arRight'], [/^dot-/, 'arDot']
];

test('№2 · девять вводных уроков и 54 исходных условия', () => {
  const keys = new Set();
  assert.equal(lessons.length, 9);
  for (const lesson of lessons) {
    assert.equal(lesson.tasks.length, 6);
    const personal = globalThis.ProfileVectorPractice[lesson.id] || [];
    for (const t of [...lesson.tasks, ...personal]) {
      const [, key] = sourceTypes.find(([pattern]) => pattern.test(t.id.replace(/^vec-basics-/, '')));
      keys.add(key);
      const tasks = examples(key);
      assert.equal(new Set(tasks.map(q => q.answer)).size, 3, key);
      assert.equal(new Set(tasks.map(q => q.prompt)).size, 3, key);
      assert.equal(new Set(tasks.map(selected)).size, 3, key + ' · смысл ответа');
      for (const q of tasks) {
        assert.notEqual(q.answer, t.answer, t.id);
        assert.notEqual(selected(q), t.answer, t.id);
        assert.equal(q.methods.length, 3);
        assert.equal(new Set(q.methods.map(([label]) => label)).size, 3);
        assert(!matches(String(q.mistake[0]), q.answer), q.prompt);
        assert.equal(numbers(q).at(-1), q.answer);
        assert(q.steps.length >= 2 && !numbers(q).slice(0, -1).includes(q.answer), key);
        assert.doesNotMatch(JSON.stringify(q), /undefined|NaN|Infinity|<script/i);
      }
    }
  }
  assert.deepEqual(keys, new Set(Object.keys(bank)));
});

// Read the accessible coordinates and the actual SVG primitives independently.
// Use the first rendered arrow to recover the scale, then check every point.
function diagram(q) {
  const svg = q.figure;
  const points = Object.fromEntries([...svg.matchAll(/([A-Z])\((−?\d+); (−?\d+)\)/gu)]
    .map(([, key, x, y]) => [key, [signed(x), signed(y)]]));
  const names = [...svg.matchAll(/([A-Z])→([A-Z])/gu)].map(([, a, b]) => a + b);
  const vector = name => subtract(points[name[1]], points[name[0]]);
  const arrows = names.map(vector);
  const lines = [...svg.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/g)]
    .map(m => m.slice(1).map(Number));
  const heads = [...svg.matchAll(/translate\(([\d.]+) ([\d.]+)\) rotate\(([-\d.]+)\)/g)]
    .map(m => m.slice(1).map(Number));
  assert.equal(lines.length, arrows.length);
  assert.equal(heads.length, arrows.length);
  const [x0, y0, x1, y1] = lines[0];
  const unit = Math.hypot(x1 - x0, y1 - y0) / abs(arrows[0]);
  assert(unit >= 10);
  const first = points[names[0][0]];
  const project = name => [x0 + (points[name][0] - first[0]) * unit, y0 - (points[name][1] - first[1]) * unit];
  const near = (a, b) => assert(Math.abs(a - b) < 1e-6, q.prompt + ' ' + a + ' ≠ ' + b);
  names.forEach(([a, b], i) => {
    const expected = [...project(a), ...project(b)];
    lines[i].forEach((value, j) => near(value, expected[j]));
    near(heads[i][0], expected[2]);
    near(heads[i][1], expected[3]);
    near(heads[i][2], Math.atan2(-arrows[i][1] || 0, arrows[i][0]) * 180 / Math.PI);
  });
  const labels = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>([A-Z])<\/text>/g)];
  assert.equal(labels.length, Object.keys(points).length);
  assert.equal(new Set(labels.map(m => m[3])).size, labels.length);
  assert.equal(new Set(Object.values(points).map(String)).size, labels.length);
  for (const [, x, y, name] of labels) {
    const [u, v] = project(name);
    near(Number(x), u);
    assert([23, -12].some(offset => Math.abs(Number(y) - v - offset) < 1e-6));
  }
  return {points, names, arrows, vector};
}

function unique(q, predicate) {
  const choices = options(q);
  assert.equal(new Set(choices).size, choices.length);
  assert(choices.length >= 3);
  assert.deepEqual(choices.filter(predicate), [choices[q.answer - 1]], q.prompt);
  assert(choices[q.mistake[0] - 1]);
}

test('№2 · названия, нулевой вектор, равенство и коллинеарность', () => {
  for (const key of ['arName', 'arZero', 'arCompare', 'arParallel']) {
    for (const q of examples(key)) {
      const {names, arrows: [a, b], vector} = diagram(q);
      if (key === 'arName') {
        unique(q, value => value === names[0]);
        assert.equal(numbers(q)[0], a[0]);
      } else if (key === 'arZero') {
        unique(q, value => abs(vector(value)) === 0);
        assert.equal(numbers(q)[0], abs(a));
      } else {
        const description = a[0] * b[1] !== b[0] * a[1] ? 'не коллинеарны' :
          dot(a, b) < 0 ? 'направлены противоположно' : abs(a) === abs(b) ? 'равны' : 'сонаправлены, длины разные';
        unique(q, value => value === description);
        assert.equal(numbers(q)[0], a[0]);
      }
    }
  }
});

test('№2 · перенос и умножение на число, включая смену направления и нулевой множитель', () => {
  for (const key of ['arCopy', 'arOpposite', 'arStretch', 'arReverse', 'arCollapse']) {
    for (const q of examples(key)) {
      const {names, arrows: [a], vector} = diagram(q);
      assert(q.prompt.includes(names[0]));
      const base = q.prompt.match(/Отложи от ([A-Z]) вектор/u)[1];
      const k = key === 'arCopy' ? 1 : key === 'arOpposite' ? -1 : signed(q.prompt.match(/(−?\d+) · [A-Z]{2}/u)[1]);
      unique(q, name => same(vector(base + name), a.map(x => x * k)));
      assert.equal(numbers(q)[0], a[0]);
    }
  }
});

test('№2 · треугольник, замкнутый путь, параллелограмм и разность', () => {
  for (const key of ['arWalk', 'arMove', 'arReturn', 'arDiagonal', 'arDifference']) {
    for (const q of examples(key)) {
      const {names, arrows: [a, b], vector} = diagram(q);
      for (const name of names) assert(q.prompt.includes(name));
      const target = key === 'arDifference' ? subtract(a, b) : [a[0] + b[0], a[1] + b[1]];
      assert.equal(abs(target) === 0, key === 'arReturn');
      unique(q, name => same(vector(name), target));
      assert.equal(numbers(q)[0], a[0]);
    }
  }
});

const pairs = q => [...q.prompt.matchAll(/\((−?\d+); (−?\d+)\)/gu)].map(m => m.slice(1).map(signed));
const square = /m-?[\d.]+ 0v-?[\d.]+h-?[\d.]+/;
test('№2 · координаты по рисунку и точкам, длины и катеты', () => {
  for (const key of ['arGridX', 'arGridY', 'arPointX', 'arPointY', 'arStraight', 'arLength']) {
    for (const q of examples(key)) {
      const {names, arrows: [v]} = diagram(q);
      assert(q.prompt.includes(names[0]));
      if (key === 'arLength') {
        assert.match(q.figure, square);
        assert.deepEqual(numbers(q), [...v.map(Math.abs), abs(v)]);
      } else if (key === 'arStraight') {
        assert.deepEqual(numbers(q), [v[0] + v[1], abs(v)]);
      } else {
        if (key.startsWith('arPoint')) {
          const [a, b] = pairs(q);
          assert.deepEqual(v, subtract(b, a));
        }
        assert.deepEqual(numbers(q), q.prompt.includes('первая') ? [v[1], v[0]] : v);
      }
    }
  }
});

test('№2 · прямой угол и вычисление скалярного произведения по координатам', () => {
  for (const q of examples('arRight')) {
    const {names, vector} = diagram(q);
    assert.deepEqual(names, ['OA', 'OB', 'OC']);
    assert.equal(numbers(q)[0], 90);
    const products = value => dot(...value.split(' и ').map(vector));
    unique(q, value => products(value) === 0);
    assert(products(options(q)[q.mistake[0] - 1]) < 0);
    const [a, b] = selected(q).split(' и ').map(vector);
    const [, dx, dy] = q.figure.match(/m(-?[\d.]+) 0v(-?[\d.]+)h-?[\d.]+/);
    assert.equal(Math.sign(Number(dx)), Math.sign(a[0] + b[0]));
    assert.equal(Math.sign(Number(dy)), -Math.sign(a[1] + b[1]));
  }
  for (const q of examples('arDot')) {
    const [a, b] = pairs(q);
    assert.deepEqual(numbers(q), [a[0] * b[0], a[1] * b[1], dot(a, b)]);
    assert.notEqual(q.answer, dot(a, b.slice().reverse()));
  }
});
