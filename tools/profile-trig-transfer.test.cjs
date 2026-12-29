'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../ege-profil/rehearsal/trig-transfer.js');
const lessons = require('../ege-profil/start/algebra-data.js');
const {matches} = require('../ege-profil/rehearsal/practice.js');

const signed = text => Number(text.replace('−', '-'));
const stepAnswers = q => q.steps.map(step => step[2]);
const near = (a, b) => assert(Math.abs(a - b) < 1e-10, a + ' ≠ ' + b);
const radians = degrees => degrees * Math.PI / 180;
const quarter = (x, y) => 1 + Math.floor(((Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 2));

function sourceSkill(meta) {
  switch (meta.kind) {
    case 'angle': return 'trAngle';
    case 'coordinates': return meta.fn === 'sin' ? 'trSin' : 'trCos';
    case 'special': return meta.fn === 'sin' ? 'trSinTable' : 'trCosTable';
    case 'tangent': return 'trTangent';
    case 'recover-cosine': return 'trCosSign';
    case 'double-angle': return 'trDouble';
    default: throw Error('Unexpected skill ' + meta.kind);
  }
}

test('№7 · шесть уроков тригонометрии, новые ответы и выбор функции', () => {
  const sources = lessons.filter(l => l.group === 'trigonometry' || ['algebra-cosine', 'algebra-double-angle'].includes(l.id));
  const used = new Set();
  for (const lesson of sources) {
    const keys = new Set(lesson.tasks.map(t => sourceSkill(t.meta)));
    const answers = new Set(lesson.tasks.map(t => t.answer));
    for (const key of keys) {
      used.add(key);
      for (const i of [0, 1, 2]) {
        const q = bank[key](i);
        assert(!answers.has(q.answer), key + ': answer given in this lesson');
        answers.add(q.answer);
        assert.notEqual(q.mistake[0], q.answer);
        assert.equal(q.methods.length, 3);
        assert.equal(new Set(q.methods.map(([label]) => label)).size, 3);
        assert.equal(q.steps.at(-1)[2], q.answer);
        assert(!q.steps.slice(0, -1).some(step => step[2] === q.answer));
        assert.doesNotMatch(JSON.stringify(q), /undefined|NaN|Infinity/);
      }
    }
  }
  assert.equal(sources.length, 6);
  assert.deepEqual(used, new Set(Object.keys(bank)));
});

test('№7 · градусная мера со знаком, четверти оборота и сокращение дроби', () => {
  for (const i of [0, 1, 2]) {
    const q = bank.trAngle(i), degrees = signed(q.prompt.match(/(−?\d+)°/u)[1]);
    assert.deepEqual(stepAnswers(q), [degrees / 90, degrees / 180]);
    assert.equal(q.mistake[0], degrees / 360);
    assert(matches(q.solution.match(/k = (−?\d+\/\d+)/u)[1], q.answer));
  }
});

test('№7 · координаты и тангенс согласуются с точкой на окружности и проекциями', () => {
  for (const key of ['trSin', 'trCos', 'trTangent']) for (const i of [0, 1, 2]) {
    const q = bank[key](i);
    const point = q.prompt.match(/P\((−?\d+)\/(\d+); (−?\d+)\/(\d+)\)/u);
    const [a, d, b, e] = point.slice(1).map(signed);
    assert.equal(d, e);
    assert.equal(a * a + b * b, d * d);
    const x = a / d, y = b / e;
    const fn = {trSin: 'sin', trCos: 'cos', trTangent: 'tg'}[key];
    assert(q.prompt.includes(fn + ' α'));
    if (fn === 'tg') {
      assert.notEqual(x, 0);
      assert.deepEqual(stepAnswers(q), [quarter(x, y), x, b / a]);
      near(q.answer, Math.tan(Math.atan2(y, x)));
      assert.equal(q.mistake[0], a / b);
    } else {
      assert.deepEqual(stepAnswers(q), [quarter(x, y), fn === 'sin' ? y : x]);
      assert.equal(q.mistake[0], fn === 'sin' ? x : y);
    }
    const svg = q.figure;
    assert(svg.includes('aria-label=') && svg.includes(point[0]));
    const [[, ox, oy, radius], [, px, py]] = [...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)];
    assert(Math.abs(Number(ox) + radius * x - px) <= 0.006);
    assert(Math.abs(Number(oy) - radius * y - py) <= 0.006);
    assert(svg.includes('M' + px + ' ' + oy + 'V' + py + 'H' + ox));
    const square = svg.match(/M([\d.]+) ([\d.]+)m(-?\d+) 0v(-?\d+)h(-?\d+)/);
    const [footX, footY, horizontal, vertical, back] = square.slice(1).map(Number);
    assert.deepEqual([footX, footY], [Number(px), Number(oy)]);
    assert.equal(horizontal, -back);
    assert.equal(Math.abs(horizontal), Math.abs(vertical));
    assert(horizontal * x < 0 && vertical * y < 0);
    assert(Math.abs(horizontal) < Math.abs(px - ox) && Math.abs(vertical) < Math.abs(py - oy));
  }
});

test('№7 · приведённый угол и знак табличного значения проверяются через функции Math', () => {
  for (const key of ['trSinTable', 'trCosTable']) for (const i of [0, 1, 2]) {
    const q = bank[key](i);
    const [, coefficient, radical, fn, degrees] = q.prompt.match(/(\d+)(?:√(\d+))? · (sin|cos)\((−?\d+)°\)/u);
    assert.equal(fn, key === 'trSinTable' ? 'sin' : 'cos');
    const angle = radians(signed(degrees));
    assert.equal(q.steps[0][2], quarter(Math.cos(angle), Math.sin(angle)));
    near(radians(q.steps[1][2]), Math.acos(Math.abs(Math.cos(angle))));
    near(q.answer, coefficient * Math.sqrt(radical || 1) * Math[fn](angle));
    assert.equal(q.mistake[0], -q.answer);
  }
});

test('№7 · восстановленный косинус задаёт нужную четверть и единичный радиус', () => {
  for (const i of [0, 1, 2]) {
    const q = bank.trCosSign(i);
    const [n, d, quadrant] = q.prompt.match(/sin α = (−?\d+)\/(\d+), а угол α лежит в (\d+)-й/u).slice(1).map(signed);
    const [square, sign, x] = stepAnswers(q), y = n / d;
    near(square + y * y, 1);
    near(x * x, square);
    assert(matches((d * d - n * n) + '/' + d * d, square));
    assert.equal(Math.sign(x), sign);
    assert.equal(quarter(x, y), quadrant);
    assert.equal(q.mistake[0], -x);
    assert.notEqual(quarter(q.mistake[0], y), quadrant);
  }
});

test('№7 · формула двойного угла и допустимость сокращения проверены по исходной дроби', () => {
  for (const i of [0, 1, 2]) {
    const q = bank.trDouble(i);
    const [coefficient, twice, first, second] = q.prompt.match(/\d+/g).map(Number);
    assert.equal(twice, 2 * first);
    assert.equal(first + second, 90);
    const product = Math.sin(radians(first)) * Math.sin(radians(second));
    assert(product > 0);
    const ratio = Math.sin(radians(twice)) / product;
    assert.equal(q.steps[0][2], first);
    near(q.steps[1][2], ratio);
    near(q.answer, coefficient * ratio);
    assert.equal(q.mistake[0], coefficient);
    // In the first variant the entered value is also the correct step 2.
    if (i === 0) assert.equal(q.mistake[0], q.steps[1][2]);
    assert(q.mistake[1].includes('множитель ' + coefficient + ' перед синусом'));
    assert.match(q.mistake[1], /коэффициент из формулы двойного угла.*умножить/);
    assert.doesNotMatch(q.mistake[1], /только множитель/);
    assert(!q.mistake[1].includes(String(q.answer)));
  }
});
