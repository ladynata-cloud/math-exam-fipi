'use strict';
// node --test tools/discovery-six-transfer.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../trainers/discovery-workshop-transfer.js');
const { config, parse, matchesExact, quantity } = require('../trainers/discovery-workshop.js');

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
      errors: [(20 - 14) / 4, (32 - 14) / 4, (32 - 20) / (7 - 4), 7 + (7 - 4)] },
    { unit: '', solve: ([x1, y1, x2, y2, x]) => ((x2 - x) * y1 + (x - x1) * y2) / (x2 - x1),
      errors: [(8 - 4) / 2, (-4 - 8) / 8, 8 + 3 * 12 / 8, 8 - 3 * 12] }
  ],
  probability: [
    { unit: '', solve: ([r, b, w]) => (r + b) / (r + b + w),
      errors: [11 / 20, 4 / 20, 5 / 20, 9, 45] },
    { unit: 'шт.', solve: ([green, n, d]) => green * (d - n) / n,
      errors: [9 * 8 / 3, 8 - 3, 9 / 3, 8] },
    { unit: '', solve: ([yellow, blue]) => yellow / (yellow + blue),
      errors: [7 / 40, 18 / 40, (40 - 18) / 40, 13 / 20, 1 / 2] }
  ],
  derivative: [
    { unit: '', solve: ([a, b]) => (b ** 2 - a ** 2) / (b - a),
      errors: [2 * 3, 2 * 2.5, -5.5, 2.5 ** 2 - 3 ** 2] },
    { unit: '', solve: ([slope]) => slope / 2,
      errors: [-5, 2.5, 4, 2.5 ** 2] },
    { unit: '', solve: ([m, a]) => {
        // For a quadratic the symmetric secant gives the exact tangent slope.
        const f = x => x ** 2 + m * x;
        const h = 0.25;
        return (f(a + h) - f(a - h)) / (2 * h);
      }, errors: [2 * 2, 2 ** 2 + 2.5 * 2, 2.5, (3 ** 2 + 2.5 * 3) - (2 ** 2 + 2.5 * 2)] }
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
      }, errors: [0.6, 1, 1.6, -0.4] },
    { unit: '', solve: ([low, high, t]) => {
        // Fix two coordinates and vary the third along each of the three axes.
        // A shared endpoint still disqualifies the whole edge.
        let length = 0, touched = 0;
        for (let axis = 0; axis < 3; axis++) {
          for (const u of [low, high]) for (const v of [low, high]) {
            if (t < u + v + low || t > u + v + high) length += high - low;
            else touched++;
          }
        }
        assert.equal(touched, 9);
        return length;
      }, errors: [12 - 9, 9 * 2.5, 12 * 2.5, 6 * 2.5] }
  ]
};

test('six topics, eighteen different prompts and 74 targeted incorrect answers', () => {
  assert.deepEqual(Object.keys(bank).sort(), Object.keys(examples).sort());
  const tasks = Object.values(bank).flat();
  assert.equal(tasks.length, 18);
  assert.equal(new Set(tasks.map(t => t.prompt)).size, 18);
  assert.equal(tasks.reduce((n, t) => n + Object.keys(t.errors).length, 0), 74);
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

test('six changed conditions distinguish a repeated result from a new calculation', () => {
  const changed = Object.values(bank).map(tasks => tasks[2].change);
  assert.equal(changed.length, 6);
  const prompts = [...Object.values(bank).flat(), ...changed].map(t => t.prompt);
  assert.equal(new Set(prompts).size, 24);
  const checks = {
    percent: { data: [434, 38], solve: ([check, d]) => check * d / (100 - d),
      errors: [806, 434 * 38 / 100, 700, 7] },
    pythagoras: { data: [20, 21, 33], solve: ([a, b, previous]) => {
      assert.ok(Math.abs(a - b) < previous && previous < a + b);
      return Math.hypot(a, b) - previous;
    }, errors: [4, 7, 29, 20 + 21 - 33] },
    graph: { data: [-7, 8, 1, -4, 0], solve: ([x1, y1, x2, y2, x]) =>
      y2 + (x - x2) * (y2 - y1) / (x2 - x1), errors: [3.5, -1.5, -5.5, 2] },
    probability: { data: [7, 13], solve: ([y, b]) => y + '/' + (y + b - 1),
      errors: ['7/20', '6/19', '12/19', '7/12', 0.3684] },
    derivative: { data: [2.5, -1.5], solve: examples.derivative[2].solve,
      errors: [6.5, (-1.5) ** 2 + 2.5, -1.5, -3, 0.5] },
    section: { data: [0, 6, 5], solve: ([min, side, t]) => {
      // Only the three edges adjacent to the origin meet this plane.
      assert.ok(min === 0 && t > 0 && t < side);
      return (12 - 3) * side;
    }, errors: [7.5, 3 * 6, 9, 12 * 6] }
  };
  for (const [topic, { data, solve, errors }] of Object.entries(checks)) {
    const base = bank[topic][2], task = base.change;
    assert.deepEqual(givens(task.prompt), data);
    assert.equal(task.answer, solve(data));
    assert.equal(task.unit, base.unit);
    for (const field of ['start', 'hint', 'why', 'explain']) assert.match(task[field], /\S/);
    assert.match(task.why, /^[^?]+\?$/u);
    const keys = Object.keys(task.errors);
    assert.deepEqual(keys.sort(), errors.map(String).sort());
    assert.ok(keys.some(key => matchesExact(key, base.answer)));
    for (const old of bank[topic]) assert.ok(!matchesExact(String(old.answer), task.answer));
    for (const key of keys) {
      assert.match(task.errors[key], /\S/);
      assert.ok(!matchesExact(key, task.answer));
      assert.deepEqual(keys.filter(other => matchesExact(other, key)), [key]);
    }
  }
  const derivative = bank.derivative[2].change;
  const [a, b] = givens(derivative.why);
  const m = givens(derivative.prompt)[0];
  assert.ok(checks.derivative.solve([m, a]) < 0 && checks.derivative.solve([m, b]) > 0);
  assert.equal(checks.derivative.solve([m, -1.25]), 0);
  const chance = bank.probability[2].change;
  const accepts = raw => matchesExact(quantity(raw, '', true).value, chance.answer);
  assert.match(chance.prompt, /Один синий шар.*точной дробью/);
  for (const raw of ['7/19', '14/38', '700/19 %', '700/19 процентов']) assert.ok(accepts(raw));
  for (const raw of ['7/20', '36,84 %', '0,3684', String(7 / 19)]) assert.ok(!accepts(raw));
});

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
  for (const fresh of [...bank[topic], bank[topic][2].change]) {
    assert.ok(!answers.some(a => matchesExact(String(a), fresh.answer)), label + ' repeats a transfer key: ' + fresh.prompt);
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

test('graph — recover each slope and target from the two printed points', () => {
  const { cases, problem } = config.graph;
  assert.equal(cases.length, 12);
  const runs = new Set(), directions = new Set();
  let fractional = false;
  for (const data of cases) {
    const [k, b, x1, x2] = data;
    const prompt = problem(data);
    const [left, y1, right, y2, target] = givens(prompt);
    assert.deepEqual([left, right, target], [x1, x2, 2], prompt);
    assert.ok(left < right && target !== left && target !== right, prompt);
    const dx = right - left, dy = y2 - y1, slope = dy / dx;
    assert.equal(slope, k, prompt);
    assert.equal(y1 - slope * left, b, prompt);
    checkSteps('graph', data, [dx, dy, slope, y2 + (target - right) * slope]);
    runs.add(dx);
    directions.add(Math.sign(dy));
    if (!Number.isInteger(slope)) fractional = true;
  }
  assert.ok(runs.size > 1, 'the distance between the two given abscissas must vary');
  assert.deepEqual(directions, new Set([-1, 0, 1]));
  assert.ok(fractional, 'include a non-integral slope');
});

test('probability — count outcomes and accept exact fractions, including equal groups', () => {
  const { cases, problem } = config.probability;
  assert.equal(cases.length, 10);
  const balances = new Set();
  for (const data of cases) {
    const [g, o] = givens(problem(data));
    assert.deepEqual([g, o], data);
    const total = g + o;
    const answers = [total, g, g / total, o / total];
    checkSteps('probability', data, answers);
    assert.ok(matchesExact(g + '/' + total, answers[2]));
    assert.ok(matchesExact(o + '/' + total, answers[3]));
    balances.add(Math.sign(g - o));
  }
  assert.deepEqual(balances, new Set([-1, 0, 1]));
});

test('probability — observed frequency differs from the next draw with replacement', () => {
  const task = bank.probability[2];
  const [yellow, blue, draws, hits] = givens(task.prompt);
  assert.deepEqual([yellow, blue, draws, hits], [7, 13, 40, 18]);
  assert.notEqual(yellow + blue, draws);
  assert.ok(task.errors[yellow / draws]);
  assert.ok(!matchesExact(yellow + '/' + draws, task.answer));
  assert.ok(matchesExact(yellow + '/' + (yellow + blue), task.answer));
  assert.equal(matchesExact(hits + '/' + draws, task.answer), false);
  assert.ok(task.errors[hits / draws]);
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

test('Russian words carry the same units and attempt history as abbreviations', () => {
  const {quantity} = require('../trainers/discovery-workshop.js');
  for(const [raw,unit,expected] of [
    ['8,5 минуты','мин',8.5],['10 МИНУТ','мин',10],['60 процентов','%',60],
    ['938,4 рубля','₽',938.4],['960 рублей','₽',960],['21 метр','м',21],
    ['15 шаров','шт.',15],['2 исхода','шт.',2],['10 сантиметров','см',10],
    ['25 кв. см','см²',25],['36 квадратных сантиметров','см²',36]
  ]){
    const {value,unitError}=quantity(raw,unit);
    assert.ok(!unitError&&matchesExact(value,expected),raw);
  }
  for(const [raw,unit] of [['10 литров','мин'],['10 часов','мин'],['10 минут',''],
    ['10 метров','см'],['10 процентов','₽'],['10 %',''],['10 см','см²']]){
    const {value,unitError}=quantity(raw,unit);
    assert.ok(unitError&&matchesExact(value,10),raw);
  }
  assert.ok(matchesExact(quantity('90/2 процентов','',true).value,0.45));
  assert.ok(!matchesExact(quantity('45,0000000000000001 процента','',true).value,0.45));
  for(const raw of ['10 минут %','10 минут назад','1/0 минут','10/ минут','минут','10 неизвестных']){
    assert.ok(!Number.isFinite(parse(quantity(raw,'мин').value)),raw);
  }
});

test('the next triangle requires a different final length in either direction', () => {
  const {cases,steps} = config.pythagoras;
  const answers = cases.map(data => steps(data).at(-1).a);
  assert.equal(new Set(answers).size, answers.length);
});

test('only probabilities accept percent notation as a fraction, with no rounding', () => {
  const {quantity} = require('../trainers/discovery-workshop.js');
  const probability = raw => quantity(raw,'',true).value;
  for (const raw of ['0,45','45 %','45,0%','90/2%','9/20']) {
    assert.ok(matchesExact(probability(raw),0.45),raw);
  }
  for (const raw of ['45','45%%','45 % %','45/0%','44,99999999999999999999%','45,0000000000000000001 %']) {
    assert.ok(!matchesExact(probability(raw),0.45),raw);
  }
  assert.ok(!matchesExact(quantity('45%','').value,0.45));
  assert.ok(matchesExact(quantity('45%','%').value,45));
  assert.ok(quantity('45%','шт.').unitError);
  assert.ok(quantity('8,5 шт.','мин').unitError);
  assert.ok(matchesExact(probability('45,'+'0'.repeat(41)+'%'),0.45));
  assert.ok(quantity('45,'+'0'.repeat(42)+'%','',true).formatError);
});

test('secant slopes use a signed nonzero run, final slope uses the limit', () => {
  const cases=config.derivative.cases;
  const answers=new Set();
  for (const [a,h] of cases){
    assert.notEqual(h,0);
    const f=x=>x*x;
    const derivative=(f(a+0.25)-f(a-0.25))/0.5;
    const row=[f(a),f(a+h),(f(a+h)-f(a))/h,derivative];
    checkSteps('derivative',[a,h],row);
    assert.notEqual(row[2],row[3]);
    answers.add(row.join('/'));
  }
  assert.equal(answers.size,cases.length);
  assert.ok(cases.some(([,h])=>h<0&&h>-1)&&cases.some(([,h])=>h>1));
  const [a,h]=cases[1];
  assert.ok(h!==1&&a*a!==2*a&&h!==-2*a,'first direct problem must distinguish height, rise and slope');
});

test('plane through three cube corners touches nine edges, never count a shared endpoint twice', () => {
  const corners=Array.from({length:8},(_,i)=>[i&1,(i>>1)&1,(i>>2)&1]);
  const sum=p=>p[0]+p[1]+p[2];
  const signatures=new Set();
  for(const [t] of config.section.cases){
    let untouched=0;
    const points=new Set();
    for(const a of corners)for(const b of corners){
      const delta=b.map((value,i)=>value-a[i]);
      if(sum(delta)!==1||delta.some(v=>v<0))continue;
      const run=t-sum(a);
      if(run<0||run>1){untouched++;continue}
      points.add(a.map((value,i)=>value+delta[i]*run).join(','));
    }
    const edgePoint=[...points].map(row=>row.split(',').map(Number)).find(
      ([x,y,z])=>t<=1?y===0&&z===0:x===1&&y===(t>2?1:0));
    const row=[points.size,edgePoint[t<=1?0:2],corners.filter(p=>sum(p)<t).length,untouched];
    checkSteps('section',[t],row);
    signatures.add(row.join('/'));
    if(t===1||t===2)assert.deepEqual([points.size,12-untouched],[3,9]);
  }
  assert.equal(signatures.size,config.section.cases.length);
});
