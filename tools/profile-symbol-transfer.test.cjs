'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../ege-profil/rehearsal/symbol-transfer.js');
const lessons = require('../ege-profil/start/equations-data.js');
const {matches} = require('../ege-profil/rehearsal/practice.js');

const byKind = {
  'linear-equation': 'syLinear', 'rational-equation': 'syDenominator',
  'power-expression': 'syPowers', 'fraction-expression': 'syCancel'
};
function sourceSkill(meta) {
  if (meta.kind === 'root-equation') return meta.rhs === 0 ? 'syZeroRoot' : 'syRoot';
  if (meta.kind === 'quadratic-equation') return meta.which === 'larger' ? 'syLarger' : 'sySmaller';
  if (meta.kind === 'log-expression') return {sum: 'syLogSum', difference: 'syLogDiff', quotient: 'syLogRatio'}[meta.operation];
  return byKind[meta.kind];
}

test('№6–7 · семь уроков по выражениям и уравнениям с учётом выбора корня и действия', () => {
  const sources = lessons.filter(l => l.id !== 'expr-roots');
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
        assert(!matches(String(q.mistake[0]), q.answer), key);
        assert.equal(q.methods.length, 3);
        assert.equal(new Set(q.methods.map(([label]) => label)).size, 3);
        assert.equal(q.steps.at(-1)[2], q.answer);
        assert(!q.steps.slice(0, -1).some(step => step[2] === q.answer));
        assert.doesNotMatch(JSON.stringify(q), /undefined|NaN|Infinity|<[^>]*>/);
      }
    }
  }
  assert.equal(sources.length, 7);
  assert.deepEqual(used, new Set(Object.keys(bank)));
});

const signed = text => Number(text.replaceAll(' ', '').replace('−', '-'));
const stepAnswers = q => q.steps.map(step => step[2]);
const number = '(−?\\d+)';
const constant = '([+−] \\d+)';
const linear = number + 'x ' + constant;
function parse(q, expression) {
  const result = q.prompt.match(expression);
  assert(result, q.prompt);
  return result.slice(1).map(signed);
}

test('№6 · равенство с x по обе стороны и проверка знака переноса', () => {
  for (const i of [0, 1, 2]) {
    const q = bank.syLinear(i);
    const [a, b, c, d] = parse(q, new RegExp(linear + ' = ' + linear));
    assert.deepEqual(stepAnswers(q), [a - c, d - b, (d - b) / (a - c)]);
    assert.equal(a * q.answer + b, c * q.answer + d);
    assert.equal((a - c) * q.mistake[0], d + b);
  }
});

test('№6 · запрещённое значение, делитель и проверка в исходной дроби', () => {
  for (const i of [0, 1, 2]) {
    const q = bank.syDenominator(i);
    const [n, a, b, rhs] = parse(q, new RegExp(number + '/\\(' + linear + '\\) = ' + number));
    assert.equal(a * q.mistake[0] + b, 0);
    assert.deepEqual(stepAnswers(q), [-b / a, n / rhs, q.answer]);
    assert.equal(n / (a * q.answer + b), rhs);
    assert.match(q.solution, /≠/);
  }
});

test('№6 · оба корня действительно подходят, нужный выбран в верном порядке', () => {
  for (const key of ['syLarger', 'sySmaller']) for (const i of [0, 1, 2]) {
    const q = bank[key](i);
    const [b, c] = parse(q, new RegExp('x² ' + constant + 'x ' + constant + ' = 0'));
    const other = q.mistake[0];
    assert.equal(q.answer * other, c);
    assert.equal(q.answer + other, -b);
    assert.equal(q.answer > other, key === 'syLarger');
    assert.match(q.prompt, key === 'syLarger' ? /больший/ : /меньший/);
    const distance = Math.abs(q.answer - other);
    assert.deepEqual(stepAnswers(q), [distance ** 2, distance, q.answer]);
  }
});

test('№6 · уравнение с корнем, включая нулевую правую часть и обе стороны границы ОДЗ', () => {
  for (const key of ['syRoot', 'syZeroRoot']) for (const i of [0, 1, 2]) {
    const q = bank[key](i);
    const [a, b, rhs] = parse(q, new RegExp('√\\(' + linear + '\\) = ' + number));
    assert.equal(Math.sqrt(a * q.answer + b), rhs);
    if (key === 'syRoot') {
      assert(rhs > 0);
      assert.equal(a * q.mistake[0] + b, rhs);
      assert.deepEqual(stepAnswers(q), [-b / a, rhs ** 2, q.answer]);
      assert(q.solution.includes(a > 0 ? 'x ≥' : 'x ≤'));
    } else {
      assert.equal(rhs, 0);
      assert.deepEqual(stepAnswers(q), [-b, q.answer]);
      assert(a * q.mistake[0] + b < 0);
    }
  }
});

test('№7 · степени сверяются по записи показателей, включая отрицательные', () => {
  for (const i of [0, 1, 2]) {
    const q = bank.syPowers(i);
    const powers = [...q.prompt.matchAll(/(\d+)(⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/gu)];
    assert.equal(powers.length, 3);
    const exponents = powers.map(([, base, exponent]) => {
      assert.equal(base, powers[0][1]);
      return Number(exponent.replace('⁻', '-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/gu, digit => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(digit)));
    });
    const [p, r, s] = exponents, base = Number(powers[0][1]);
    assert.deepEqual(stepAnswers(q), [p + r, p + r - s, q.answer]);
    assert.equal(q.mistake[0], p + r - s);
    assert.equal(q.answer, (base ** p * base ** r) / base ** s);
  }
});

test('№7 · разность квадратов сверяется до сокращения, с проверкой допустимости', () => {
  for (const i of [0, 1, 2]) {
    const q = bank.syCancel(i);
    const [square, b, x] = parse(q, /\(x² − (\d+)\)\/\(x ([+−] \d+)\) при x = (−?\d+)/u);
    assert.equal(b * b, square);
    assert.notEqual(x + b, 0);
    assert.deepEqual(stepAnswers(q), [-b, x + b, (x * x - square) / (x + b)]);
    assert.equal(q.mistake[0], x + b);
    assert.match(q.solution, /≠/);
  }
});

test('№7 · ответ на второй шаг совпадает с разностью логарифмов', () => {
  const q = bank.syLogSum(1);
  const [p, r] = stepAnswers(q);
  assert.equal(q.mistake[0], p - r);
  assert.equal(q.mistake[0], r);
  assert.match(q.mistake[1], /второго логарифма.*log₃ 81.*Сложи/);
  assert.doesNotMatch(q.mistake[1], /Получилась разность/);
  assert(!q.mistake[1].includes(String(q.answer)));
});

test('№7 · сумма, разность и частное логарифмов проверяются по напечатанным аргументам', () => {
  for (const key of ['syLogSum', 'syLogDiff', 'syLogRatio']) for (const i of [0, 1, 2]) {
    const q = bank[key](i);
    const logs = [...q.prompt.matchAll(/log([₂₃]) (\d+)/gu)];
    assert.equal(logs.length, 2);
    const [p, r] = stepAnswers(q);
    for (const [j, [, base, argument]] of logs.entries()) {
      assert.equal((base === '₂' ? 2 : 3) ** q.steps[j][2], Number(argument));
    }
    const [symbol, result, mistake] = {
      syLogSum: ['+', p + r, p - r], syLogDiff: ['−', p - r, p + r], syLogRatio: ['/', p / r, p - r]
    }[key];
    assert(q.prompt.includes(' ' + symbol + ' '));
    assert.equal(q.answer, result);
    assert.equal(q.mistake[0], mistake);
    if (key === 'syLogRatio') assert(matches(p + '/' + r, q.answer));
  }
});
