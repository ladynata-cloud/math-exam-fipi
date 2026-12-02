'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const workshop = require('../trainers/discovery-workshop.js');
const school = require('../school/math.js');
const motion = require('../trainers/motion-grade6/course-core.js');
const probability = require('../trainers/tyurin-statistics/condition-data.js');

// Exact rational expected values let the probability checker use its own representation.
const accepted = [
  ['0', 0, 1], ['1', 1, 1], [' 001 ', 1, 1], ['0,5', 1, 2], ['.5', 1, 2],
  [',50', 1, 2], ['1/2', 1, 2], [' 2 / 4 ', 1, 2], ['03/06', 1, 2],
  ['1 / 3', 1, 3], ['0,125', 1, 8], ['3/10', 3, 10], ['0/15', 0, 1],
];
const malformed = [
  '', ' ', '1 2', '1 2 0', '0, 5', '0 .5', '0. 5', '1/2 0', '1,2,3',
  '1//2', '2/0', '1/2/3', '/4', '2/', 'NaN', 'Infinity', '1e2', '12руб.',
];
const engines = [
  ['Мастерские', workshop.parse],
  ['Движение', motion.numeric],
];

for (const [name, parse] of engines) {
  test(name + ' — общий числовой ввод', () => {
    for (const [raw, n, d] of accepted) assert.equal(parse(raw), n / d, raw);
    for (const raw of malformed) assert.ok(Number.isNaN(parse(raw)), raw);
    for (const raw of ['−1,5', '-3 / 2', '3 / −2']) assert.equal(parse(raw), -1.5, raw);
    for (const separator of [' ', '\u00a0', '\u202f']) {
      assert.equal(parse('12' + separator + '500,5'), 12500.5);
      assert.ok(Number.isNaN(parse('12' + separator + '50')));
    }
  });
}

test('Школьная мастерская — свободный числовой ответ хранит точное значение', () => {
  for (const [raw, n, d] of accepted) {
    assert.deepEqual(school.parse(raw), school.q(n, d), raw);
    assert.equal(school.accepts(raw, {answer: school.q(n, d)}), true, raw);
  }
  for (const raw of ['−,5', '-.50', '-0 1/2']) {
    assert.deepEqual(school.parse(raw), school.q(-1, 2), raw);
  }
  for (const raw of [...malformed, '.', ',', '-.', '+,', '.000000001', ', 5', '-.5e1']) {
    assert.equal(school.parse(raw), null, raw);
  }
  assert.equal(school.accepts(',5', {answer: school.q(1, 4)}), false);
  assert.deepEqual(school.parse('2 1/2'), school.q(5, 2));
  assert.equal(school.accepts('.5', {answer: school.q(1, 2), answerFormat: 'reduced-fraction'}), false);
  assert.equal(school.accepts('1/2', {answer: school.q(1, 2), answerFormat: 'decimal'}), false);
  assert.equal(school.accepts('0,5', {answer: school.q(1, 2), answerFormat: 'decimal'}), true);
});

test('Условная вероятность — те же вводы в проверке ответа ученика', () => {
  for (const [raw, n, d] of accepted) {
    const pA = d === 1 ? String(n) : n + '/' + d;
    assert.equal(probability.checkAnswer(raw, {pA}, 'pA').ok, true, raw);
  }
  for (const raw of malformed) {
    const result = probability.checkAnswer(raw, {pA: '1/2'}, 'pA');
    assert.equal(result.ok, false, raw);
    assert.match(result.message, /Введи/, raw);
  }
});

test('Движение — отношение десятичных величин и границы числового ввода', () => {
  assert.equal(motion.numeric('2,5 / 0,5'), 5);
  assert.equal(motion.numeric('−0,25 / −0,5'), 0.5);
  for (const raw of ['1/−0', '1  200', '- 2', '1\t200', '9'.repeat(400), '1/' + '9'.repeat(400)]) {
    assert.ok(Number.isNaN(motion.numeric(raw)), raw);
  }
});
