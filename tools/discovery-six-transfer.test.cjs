'use strict';
// node --test tools/discovery-six-transfer.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../trainers/discovery-workshop-transfer.js');
const { config, parse, matchesExact } = require('../trainers/discovery-workshop.js');

// Keep the arithmetic independent of the production answer keys. Read the
// givens from each prompt so a changed exercise cannot keep a stale key.
function givens(prompt) {
  const text = prompt.replace(/−/g, '-').replace(/(\d)[ \u00a0\u202f](?=\d{3}\b)/g, '$1');
  return text.match(/-?\d+(?:,\d+)?/g).map(s => Number(s.replace(',', '.')));
}

const examples = {
  percent: [
    { unit: '₽', solve: ([discount, paid]) => 100 * paid / (100 - discount),
      errors: [816 * 115 / 100, 816 * 85 / 100, 816 / 85, 816 * 100 / 15] },
    { unit: '₽', solve: ([price, d, coupon]) => price - price * (100 - d) * (100 - coupon) / 10000,
      errors: [1500 * 30 / 100, 1200 * 9 / 10, 1500 / 5, 1200 / 10] },
    { unit: '₽', solve: ([discount, paid]) => paid * 100 / (100 - discount) - paid,
      errors: [434 * 100 / 35, 434 * 65 / 100, 434 / 35, 434] }
  ],
  pythagoras: [
    { unit: 'м', solve: ([rope, base]) => Math.sqrt((rope - base) * (rope + base)),
      errors: [29 - 20, 29 ** 2 - 20 ** 2, 29 ** 2 + 20 ** 2, -21] },
    { unit: 'м', solve: ([a, b]) => a + b - Math.sqrt(a * a + b * b),
      errors: [51, 24 + 45, 24 ** 2 + 45 ** 2, 45 - 24] },
    { unit: 'м', solve: ([a, b, gap]) => Math.sqrt(a ** 2 + b ** 2) - gap,
      errors: [29, 20 ** 2 + 21 ** 2, 20 + 21 - 22, 20 + 21] }
  ],
  graph: [
    { unit: '', solve: ([x1, y1, x2, y2, x]) => y1 + (x - x1) * (y2 - y1) / (x2 - x1),
      errors: [-2, -6, 7, -1] },
    { unit: 'мин', solve: ([t1, v1, t2, v2, v]) => t1 + (v1 - v) * (t2 - t1) / (v1 - v2),
      errors: [3, 6, 4, 12] }
  ],
  probability: [
    { unit: '', solve: ([r, b, w]) => (r + b) / (r + b + w),
      errors: [11 / 20, 4 / 20, 5 / 20, 9, 45] },
    { unit: 'шт.', solve: ([green, n, d]) => green * (d - n) / n,
      errors: [6 * 8 / 3, 8 - 3, 6 / 3, 8] }
  ],
  derivative: [
    { unit: '', solve: ([a, b]) => (b ** 2 - a ** 2) / (b - a),
      errors: [2 * 3, 2 * 2.5, -5.5, 2.5 ** 2 - 3 ** 2] },
    { unit: '', solve: ([slope]) => slope / 2,
      errors: [-5, 2.5, 4, 2.5 ** 2] }
  ],
  section: [
    { unit: '', solve: ([, , x1, y1, z1, x2, y2, z2]) =>
        (x1 + x2) / 2 + (y1 + y2) / 2 + (z1 + z2) / 2,
      errors: [4, 6, 1, 3] },
    { unit: '', solve: ([, , t, x, z, vx, vy, vz]) => {
        // Work in tenths so the expected distance is exactly 4/10.
        const y10 = t * 10 - x * 10 - z * 10;
        assert.ok(y10 >= 0 && y10 <= 10);
        return Math.hypot(10 * (vx - x), vy * 10 - y10, 10 * (vz - z)) / 10;
      }, errors: [0.6, 1, 1.6, -0.4] }
  ]
};

test('six topics, fourteen different prompts and 57 targeted incorrect answers', () => {
  assert.deepEqual(Object.keys(bank).sort(), Object.keys(examples).sort());
  const tasks = Object.values(bank).flat();
  assert.equal(tasks.length, 14);
  assert.equal(new Set(tasks.map(t => t.prompt)).size, 14);
  assert.equal(tasks.reduce((n, t) => n + Object.keys(t.errors).length, 0), 57);
});

for (const [topic, tasks] of Object.entries(examples)) {
  test(topic + ' — transfer answers, exact input and error feedback', () => {
    assert.equal(bank[topic].length, tasks.length);
    for (const [i, { solve, unit, errors }] of tasks.entries()) {
      const task = bank[topic][i];
      const expected = solve(givens(task.prompt));
      assert.equal(task.answer, expected, task.prompt);
      assert.equal(task.unit, unit);
      for (const field of ['hint', 'why', 'explain']) assert.match(task[field], /\S/);
      assert.match(task.why, /^[^?]+\?$/u);

      const decimal = String(expected);
      const hundredths = expected * 100;
      assert.ok(Number.isSafeInteger(hundredths));
      for (const raw of [decimal, decimal.replace('.', ',').replace('-', '−'),
        hundredths + '/100', -hundredths + ' / -100']) {
        assert.ok(Number.isFinite(parse(raw)) && matchesExact(raw, task.answer), raw);
      }
      // A different decimal can collapse onto the right Number in JavaScript.
      const near = decimal + (decimal.includes('.') ? '' : '.') + '0'.repeat(20) + '1';
      assert.equal(Number(near), expected);
      for (const raw of [near, '', '1/0', '1/2/3', 'NaN', '1e2']) {
        assert.equal(matchesExact(raw, task.answer), false, raw);
      }

      const keys = Object.keys(task.errors);
      assert.deepEqual(keys.sort(), errors.map(String).sort());
      for (const key of keys) {
        assert.match(task.errors[key], /\S/);
        const raw = key.replace('.', ',').replace('-', '−');
        assert.equal(parse(raw), Number(key));
        assert.equal(matchesExact(raw, task.answer), false, raw);
        assert.deepEqual(keys.filter(k => matchesExact(raw, k)), [key]);
      }
    }
  });
}

function checkSteps(topic, data, answers) {
  const steps = config[topic].steps(data);
  const label = topic + ' ' + data.join(', ');
  assert.deepEqual(steps.map(step => step.a), answers, label);
  for (const [i, step] of steps.entries()) {
    for (const key of Object.keys(step.wrong)) {
      assert.equal(matchesExact(key, step.a), false,
        label + ' step ' + (i + 1) + ' treats its own answer as an error: ' + key);
    }
  }
  for (const fresh of bank[topic]) {
    assert.notEqual(fresh.answer, answers.at(-1), 'Repeated final answer: ' + fresh.prompt);
  }
}

test('percent — independent step totals below, at and above half price', () => {
  const cases = config.percent.cases;
  assert.ok(cases.length >= 12);
  const comparisons = new Set();
  for (const [price, discount] of cases) {
    const saved = price * discount / 100;
    const paid = price - saved;
    comparisons.add(Math.sign(saved - paid));
    assert.equal(Math.sign(saved - paid), Math.sign(discount - 50));
    checkSteps('percent', [price, discount], [price / 100, saved, 100 - discount, paid]);
  }
  assert.deepEqual(comparisons, new Set([-1, 0, 1]));
});

test('pythagoras — derive the missing side from the two given sides in every case', () => {
  const cases = config.pythagoras.cases;
  assert.ok(cases.length >= 8);
  const branches = new Set();
  for (const data of cases) {
    const [a, b, c, missingLeg] = data;
    branches.add(Boolean(missingLeg));
    const first = a ** 2;
    const second = (missingLeg ? c : b) ** 2;
    const area = missingLeg ? second - first : first + second;
    assert.ok(area > 0);
    const length = Math.sqrt(area);
    assert.equal(length, missingLeg ? b : c);
    checkSteps('pythagoras', data, [first, second, area, length]);
  }
  assert.deepEqual(branches, new Set([true, false]));
});

test('two favourable outcomes out of eight remain two even when 2/8 reduces to 1/4', () => {
  const { cases, steps } = config.probability;
  const balls = cases.find(([green, orange]) => green === 2 && orange === 6);
  assert.ok(balls);
  const [total, count, chance, complement] = steps(balls);
  assert.deepEqual([total.a, count.a, chance.a, complement.a], [8, 2, 1 / 4, 3 / 4]);
  assert.match(count.why, /2 из 8/);
  assert.doesNotMatch(count.why, /Числитель вероятности/i);
  assert.match(chance.why, /2\/8\s*=\s*1\/4\s*=\s*0,25/);
  assert.equal(matchesExact('1', count.a), false);
  for (const raw of ['2/8', '1/4', '0,25', '0.25']) assert.ok(matchesExact(raw, chance.a));
  for (const raw of ['1/8', '2/4', '6/8', '0,25000000000000000001']) {
    assert.equal(matchesExact(raw, chance.a), false, raw);
  }
});

test('quantity suffixes never silently change a length to an area or rubles to a percentage', () => {
  const {quantity} = require('../trainers/discovery-workshop.js');
  for (const [unit, correct, wrong] of [
    ['см', ['см', 'СМ'], ['м', 'см2', 'см²', 'см^2']],
    ['см²', ['см2', 'см²', 'см^2'], ['см', 'м²', 'м']],
    ['м', ['м'], ['см', 'м²']],
    ['₽', ['₽', 'руб', 'руб.'], ['%', 'м']],
    ['%', ['%'], ['руб.', '₽']]
  ]) {
    for (const input of ['36', '36,00', '72 / 2']) {
      for (const suffix of ['', ...correct, ...wrong]) {
        const {value,unitError} = quantity(input+suffix, unit);
        assert.ok(matchesExact(value, 36));
        assert.equal(Boolean(unitError), wrong.includes(suffix), unit+' vs '+input+suffix);
      }
    }
    for (const raw of ['36,000000000000001', '36 '+unit+' '+unit, '1/0', '3 6', '']) {
      assert.ok(!matchesExact(quantity(raw,unit).value,36),raw);
    }
  }
});

test('the next triangle requires a different final length in either direction', () => {
  const {cases,steps} = config.pythagoras;
  const answers = cases.map(data => steps(data).at(-1).a);
  assert.equal(new Set(answers).size, answers.length);
});
