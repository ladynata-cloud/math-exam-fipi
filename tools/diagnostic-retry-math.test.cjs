'use strict';
// node --test tools/diagnostic-retry-math.test.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({window: {}});
for (const name of ['foundations.js', 'exams.js', 'middle.js']) {
  const file = path.join(__dirname, '../lessons/diagnostika', name);
  vm.runInContext(fs.readFileSync(file, 'utf8'), context, {filename: name});
}
const middle = context.window.MathExamMiddle;
const bank = {
  ...context.window.MathExamBasicPractice,
  ...context.window.MathExamExamPractice,
  grade7: middle.grade7.map(q => q.practice),
  grade8: middle.grade8.map(q => q.practice)
};

function number(text) {
  assert.equal(typeof text, 'string');
  const value = text.replace('−', '-').replace(',', '.');
  assert.match(value, /^-?\d+(?:\.\d+|\/[1-9]\d*)?$/);
  const [a, b = 1] = value.split('/').map(Number);
  assert.ok(Number.isFinite(a / b));
  return a / b;
}
function close(a, b) { return Math.abs(a - b) < 1e-10; }
function single(candidates, condition) {
  const solutions = candidates.filter(condition);
  assert.equal(solutions.length, 1, 'Expected exactly one admissible choice');
  return solutions[0];
}
const integers = (start, end) => Array.from({length: end - start + 1}, (_, i) => i + start);
const sin = degrees => Math.sin(degrees * Math.PI / 180);
const sameHeight = angle => single(integers(0, 360), x => x !== angle && close(sin(x), sin(angle)));
const count = condition => integers(-10, 10).filter(condition).length;

function row(q, label) {
  const {type, caption, rows} = q.figure;
  assert.equal(type, 'table');
  assert.ok(caption.trim());
  assert.equal(rows.length, 4);
  const values = rows.slice(1);
  assert.equal(new Set(values.map(r => r[0])).size, 3);
  assert.ok(values.every(r => r.length === 2 && Number.isInteger(r[1])));
  return single(values, r => r[0] === label)[1];
}
function angle(q, a, b) {
  assert.deepEqual({...q.figure}, {type: 'angles', a, b});
  assert.ok(a > 0 && b > 0 && a + b < 180);
  return 180 - a - b;
}
function side(q, a, b, c) {
  assert.deepEqual({...q.figure}, {type: 'right', a, b, c});
  assert.equal([a, b, c].filter(n => n === null).length, 1);
  return c === null ? Math.hypot(a, b) : Math.sqrt(c ** 2 - (a ?? b) ** 2);
}

// Recompute from the givens, independently of the answer keys and worked examples.
const rows = bank.base[2], differences = bank.base[3];
const visitors = ['Пт', 'Сб', 'Вс'].map(day => row(differences[2], day));
const expected = {
  school: [
    [20 * 3 / 5, 28 - 28 * 2 / 7, 48 * 5 / 8],
    [5 / 8, 3 / 5, 7 / 10],
    [Math.max(0.58, 0.6), Math.min(12.4, 12.37), Math.max(0.905, 0.95, 0.9)],
    [7.2 / 0.9, 2.4 / 0.15, 0.84 / 0.7]
  ],
  oge: [
    [3 / 8 + 1 / 4, 1 / 6 + 1 / 4, 1 / 3 + 5 / 12],
    [2 / 5 * 5 / 6, 4 / 5 * 3 / 4, 7 / 9 * 3 / 14],
    [(8 - 3) * 4, (3 + 4) * 6, (-4 + 7) * 5],
    [(-14 - 6) / -4, (20 - 11) / -3, (-38 + 8) / -5]
  ],
  grade7: [
    [(20 + 4) / (7 - 3), (30 - 12) / (5 - 3), (25 + 10) / (8 - 3)],
    [-(6 ** 2), (-3) ** 2, -(5 ** 2) + (-2) ** 2],
    [-3 * -5 + 2, 1.8 * -5 + 32, 5 * -2 - 6],
    [angle(bank.grade7[3][0], 38, 67), angle(bank.grade7[3][1], 40, 40), angle(bank.grade7[3][2], 58, 74)]
  ],
  grade8: [
    [Math.abs(-7), Math.abs(2 - 8), Math.abs(-4) + Math.sqrt(36)],
    [single(integers(-6, 6), x => x - 2 === 0), single(integers(-4, 4), x => x - 4 === 0), -12 / 3],
    [-Math.sqrt(108 / 3), Math.sqrt(81) - (-Math.sqrt(81)), Math.sqrt(80 / 5)],
    [side(bank.grade8[3][0], 5, 12, null), side(bank.grade8[3][1], 9, null, 15), side(bank.grade8[3][2], null, 8, 17)]
  ],
  base: [
    [240 * 0.15, 8000 * 0.12, 48 / 4],
    [360 / 1.20, 690 / 1.15, 45 / 1.25],
    [row(rows[0], 'Чт'), row(rows[1], 'Север'), row(rows[2], 'Март')],
    [row(differences[0], 'Пт') - row(differences[0], 'Ср'),
      row(differences[1], 'Автобус') - row(differences[1], 'Метро'),
      Math.max(...visitors) - Math.min(...visitors)]
  ],
  profile: [
    [sameHeight(45), single(integers(0, 6), k => k !== 1 && close(sin(60 * k), Math.sqrt(3) / 2)), sameHeight(225)],
    // Divide the endpoints and roots by π. The third interval is open on the left.
    [count(k => -2 <= k && k <= 2), count(k => -0.5 <= 0.5 + k && 0.5 + k <= 2.5), count(k => -2 < 2 * k && 2 * k <= 4)],
    [single(integers(-5, 5), x => x + 4 === 0), single([3, 4], x => 2 * x - 8 === 0), single(integers(-5, 5), x => x + 5 === 0)],
    [single([-5, 0, 4], x => (x + 3) * (x - 2) < 0), count(x => (x - 2) * (x - 7) < 0), single([-3, 1, 6], x => (4 - x) * (x + 2) > 0)]
  ]
};

function text(value, label) {
  assert.ok(typeof value === 'string' && value.trim(), label);
}
function numbers(s) {
  return Array.from(s.matchAll(/[−-]?\d+(?:[.,]\d+|\/[1-9]\d*)?/gu), m => number(m[0]));
}
function checkTask(q, value, label) {
  for (const field of ['prompt', 'hint', 'why']) text(q[field], label + ' ' + field);
  assert.ok(close(number(q.answer), value), label + ' wrong answer');
  const wrong = Object.keys(q.trap).map(number);
  assert.ok(wrong.length >= 2 && new Set(wrong).size === wrong.length, label + ' ambiguous distractors');
  assert.ok(wrong.every(n => !close(n, value)), label + ' correct answer treated as a mistake');
  // Both "x − 2" (operand 2) and "11 − 3x" (coefficient −3) can reappear in feedback.
  const givens = [...numbers(q.prompt), ...numbers(q.prompt.replace(/−\s+/gu, '−'))];
  for (const feedback of [q.hint, ...Object.values(q.trap)]) {
    text(feedback, label);
    assert.notEqual(feedback, q.why, label + ' full solution used as hint');
    assert.doesNotMatch(feedback, /(?:верный ответ|правильный ответ|ответ\s*[:=])/iu, label);
    // A comparison or substitution can legitimately mention an operand equal to the result.
    if (!givens.some(n => close(n, value))) {
      assert.ok(!numbers(feedback).some(n => close(n, value)), label + ' result exposed before solution: ' + feedback);
    }
  }
}
for (const [track, groups] of Object.entries(expected)) {
  test(track + ' — four distinct skills, three independently checked tasks each', () => {
    assert.equal(bank[track].length, 4);
    groups.forEach((answers, i) => {
      const tasks = bank[track][i];
      assert.equal(tasks.length, 3);
      assert.equal(new Set(tasks.map(q => number(q.answer))).size, 3, track + ' repeated key within a skill');
      tasks.forEach((q, j) => checkTask(q, answers[j], track + '/' + i + '/' + j));
    });
  });
}
test('all 72 practice prompts are unique and the strip matches the stated fraction', () => {
  const tasks = Object.values(bank).flat(2);
  assert.equal(tasks.length, 72);
  assert.equal(new Set(tasks.map(q => q.prompt.toLowerCase().replace(/[\s.?!]+/gu, ''))).size, 72);
  assert.deepEqual({...bank.school[0][0].figure}, {type: 'strip', parts: 5, take: 3});
});
test('each skill catches a specific likely mistake in the first task', () => {
  const mistakes = {
    school: [20 / 5, 8 / 5, 0.58, 7.2 / 9],
    oge: [(3 + 1) / (8 + 4), (2 + 5) / (5 + 6), 8 - 3, (-14 - 6) / 4],
    grade7: [20 + 4, (-6) ** 2, -3 * 5 + 2, 38 + 67],
    grade8: [(-7) ** 2, -6, Math.sqrt(108 / 3), 5 ** 2 + 12 ** 2],
    base: [240 * 0.10, 360 * 0.80, row(rows[0], 'Ср'), row(differences[0], 'Пт') - row(differences[0], 'Чт')],
    profile: [180 + 45, count(k => -2 < k && k < 2), 1, -5]
  };
  for (const [track, values] of Object.entries(mistakes)) {
    values.forEach((v, i) => {
      const traps = Object.keys(bank[track][i][0].trap).map(number);
      assert.ok(traps.some(n => close(n, v)), track + '/' + i + ' missing feedback for ' + v);
    });
  }
});
test('percentage-part feedback for 24 names the original total, not the partial result', () => {
  const part = bank.base[0][0];
  assert.equal(240 * 0.10, 24);
  assert.equal(24 + 240 * 0.05, number(part.answer));
  assert.match(part.trap[24], /10% от 240/);
  assert.match(part.trap[24], /5% от всех 240 книг/);
  assert.match(part.trap[24], /прибавьте к 24/);
});

test('original price starts from its percentage, including the reversed-base misconception', () => {
  const price = bank.base[1][0];
  assert.equal(price.figure.type, 'price');
  assert.equal(number(price.lead.answer), 120);
  checkTask(price.lead, 100 + 20, 'base/1/0/lead');
  assert.ok(Object.hasOwn(price.lead.trap, 100 - 20));
  assert.equal(360 / number(price.lead.answer) * 100, number(price.answer));
  for (const [i, wrong] of [360 * 0.80, 690 * 0.85, 45 * 0.75].entries()) {
    assert.ok(Object.keys(bank.base[1][i].trap).map(number).some(n => close(n, wrong)));
  }
});
test('middle-school probes have one correct choice and explain both distractors', () => {
  const correct = {
    grade7: [(8 + 7) / (5 - 2), -(4 ** 2), -2 * -4 + 3, angle(middle.grade7[3], 45, 70)],
    grade8: [Math.abs(-9), single(integers(-5, 5), x => x + 5 === 0), -Math.sqrt(98 / 2), side(middle.grade8[3], 6, 8, null)]
  };
  for (const [grade, answers] of Object.entries(correct)) {
    middle[grade].forEach((q, i) => {
      assert.match(q.answer, /^[012]$/);
      assert.equal(q.choices.length, 3);
      const choices = q.choices.map(s => number(s.replace(/(?:°| см)$/u, '')));
      assert.equal(new Set(choices).size, 3);
      assert.equal(choices[Number(q.answer)], answers[i]);
      assert.equal(q.step.length, 3);
      assert.match(q.step[2], /^\/(?!\/)/);
      for (const value of [q.prompt, q.explain, ...q.step]) text(value, grade);
      assert.ok(q.practice.every(t => t.prompt !== q.prompt));
      for (const key of ['0', '1', '2']) {
        if (key === q.answer) assert.ok(!Object.hasOwn(q.contrasts, key));
        else text(q.contrasts[key], grade + ' wrong-choice feedback');
      }
    });
  }
});
