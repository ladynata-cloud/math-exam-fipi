'use strict';
const test = require('node:test');
// Data read independently from the public exercise statements, in their original order.
// Recompute the right answer and the second misconception without solution fields.
// dSlope, dInterval and dLocal use the actual SVG, not the bank's root list.
const path = require('node:path');
const repo = path.resolve(__dirname, '..');
const course = (fileName) => require(path.join(repo, 'ege-profil/rehearsal', fileName));
const assert = require('node:assert/strict');
const inspect = {
  lPower: [
    [-2, 5, -3],
    [4, 4, -2],
    [-2, -8, -1],
  ],
  lLog: [
    [-2, 2, 2, 3],
    [3, 15, 3, 2],
    [-2, 4, 4, -1],
  ],
  aHeat: [
    [750, 18, 38, 4200],
    [500, 20, 80, 900],
    [1250, 15, 95, 400],
  ],
  aPower: [
    [12, 6],
    [36, 18],
    [48, 16],
  ],
  aPressure: [
    [4.5, 98000, 1000],
    [3, 102000, 800],
    [6, 99000, 1050],
  ],
  aBrake: [
    [16, 2, 39],
    [20, 2, 84],
    [36, 4, 154],
  ],
  aDecay: [
    [3, 224, 14],
    [7, 640, 80],
    [4, 160, 5],
  ],
  aVoltage: [
    [144, 9],
    [400, 16],
    [100, 25],
  ],
  aMotion: [
    [240, 20, 1, 1],
    [12, 2, 1, 0],
    [60, 10, 0.5, 1],
  ],
  aJoint: [
    [12, 6],
    [20, 30],
    [8, 24],
  ],
  aProduction: [
    [240, 3, 4],
    [360, 12, 1],
    [320, 8, 2],
  ],
  aMissing: [
    [3, 9],
    [6, 14],
    [8, 12],
  ],
  aMix: [
    [12, 32, 40, 20],
    [10, 40, 60, 23],
    [5, 25, 80, 18],
  ],
  aDilute: [
    [20, 30, 12],
    [150, 12, 8],
    [12, 15, 10],
  ],
  aCompare: [
    [10, 40, 6, 21, 50, 31],
    [5, 25, 20, 10, 30, 16],
    [5, 35, 8, 19, 50, 29],
  ],
  syLinear: [
    [8, -10, 3, 25],
    [3, 10, 7, 30],
    [9, -7, 5, 3],
  ],
  syDenominator: [
    [32, 2, -6, 4],
    [36, -3, 9, 3],
    [50, 4, 8, 5],
  ],
  syLarger: [
    [-3, -40],
    [13, 36],
    [-13, 22],
  ],
  sySmaller: [
    [6, -16],
    [10, 24],
    [-13, 36],
  ],
  syRoot: [
    [3, -12, 6],
    [-4, 12, 4],
    [2, 4, 3],
  ],
  syZeroRoot: [
    [4, -28],
    [-3, -6],
    [2, -3],
  ],
  syPowers: [
    [2, 5, 2, 4],
    [3, -3, 5, 4],
    [5, 6, -1, 3],
  ],
  syCancel: [
    [25, -5, 8],
    [9, 3, -7],
    [49, 7, 5],
  ],
  syLogSum: [
    [2, 8, 16],
    [3, 81, 9],
    [2, 32, 16],
  ],
  syLogDiff: [
    [2, 16, 8],
    [3, 9, 27],
    [2, 32, 4],
  ],
  syLogRatio: [
    [2, 16, 8],
    [3, 9, 27],
    [2, 32, 8],
  ],
  trAngle: [[135], [-225], [510]],
  trSin: [
    [-4, 3, 5],
    [5, -12, 13],
    [-15, -8, 17],
  ],
  trCos: [
    [-3, -4, 5],
    [12, 5, 13],
    [-21, -20, 29],
  ],
  trSinTable: [
    [4, 1, -30],
    [3, 2, 135],
    [4, 3, 420],
  ],
  trCosTable: [
    [8, 1, 120],
    [2, 2, 315],
    [3, 3, 210],
  ],
  trTangent: [
    [-12, 5, 13],
    [15, 8, 17],
    [-24, -7, 25],
  ],
  trCosSign: [
    [12, 13, 2],
    [-15, 17, 4],
    [-40, 41, 3],
  ],
  trDouble: [
    [2, 74, 37, 53],
    [8, 136, 68, 22],
    [11, 62, 31, 59],
  ],
  anSlope: [
    [-1, -1.5, 1, 1.5],
    [-1, 3, 1, -1],
    [-1, -3.5, 1, 1.5],
  ],
  anLine: [
    [-1, -4, 2, 2, 3],
    [-1, 3, 1, -1, 3],
    [-1, -2.5, 1, 0.5, 3],
  ],
  anQuadratic: [
    [3, -2, 7, 3],
    [-2, 5, 7, -2],
    [4, 1, 7, -1],
  ],
  anCubic: [
    [2, -1, 7, -2],
    [3, 2, 7, 2],
    [-2, 4, 7, 1],
  ],
  anReciprocal: [
    [20, -2],
    [-36, 3],
    [18, 3],
  ],
  anLog: [
    [18, 3],
    [12, 4],
    [21, 6],
  ],
  anRoot: [
    [12, 4],
    [24, 9],
    [40, 16],
  ],
  anExp: [
    [6, 0],
    [-5, 0],
    [9, 0],
  ],
  anArea: [
    [2, 0, 2],
    [3, 0, 1],
    [2, 0, 3],
  ],
  anSplit: [
    [0, -2, 3],
    [1, -3, 3],
    [-1, -2, 4],
  ],
  anPrimitive: [
    [2, 2, 1, 4, 3],
    [2, -1, 0, 8, 2],
    [2, 3, -1, 2, 2],
  ],
  anParabola: [
    [-1, -2, -0.5, 2.5, -1],
    [1, 3, 0.5, -1.5, -3],
    [-2, 1, 3.5, 3.25, 0],
  ],
  anBaseExp: [
    [2, 4, 3],
    [-1, 2, 2],
    [1, 1.5, -2],
  ],
  anBaseLog: [
    [1, 0.5, 0, 8],
    [-3, 2.25, -1, 3.375],
    [-2, 4, 0, 0.5],
  ],
  eVertex: [
    [2, -12, 10, 1, 6],
    [-2, -8, 3, -4, 1],
    [1, -8, 9, 0, 7],
  ],
  eEnds: [
    [-2, 8, -1, -2, 5],
    [2, 12, 13, -5, 1],
    [-1, -2, 7, -3, 4],
  ],
  eOutside: [
    [1, -10, 43, 0, 3],
    [-2, -16, -29, -2, 1],
    [2, -12, 11, -4, -1],
  ],
  eCubic: [
    [-12, 7, 1, 5, Math.min],
    [-27, 5, 1, 7, Math.max],
    [-48, 9, 1, 6, Math.min],
  ],
  eLog: [
    [8, 3, -2],
    [-15, 4, 3],
    [10, 6, -5],
  ],
  eExp: [
    [22, -2],
    [-39, 3],
    [60, -4],
  ],
  eTrig: [
    [12, 5, 1 / 6, 1, Math.max],
    [14, 4, 1, 11 / 6, Math.min],
    [-16, 2, 0, 1 / 6, Math.min],
  ],
  fShift: [
    [1, -1, -5, 3, 1],
    [-1, 2, 4, -2, -1],
    [2, 3, 4, 5, 1],
  ],
};

function sin(t) {
  return Math.sin((t * Math.PI) / 180);
}
const fun = (v, x) => v[0] * x * x + v[1] * x + v[2];
const keys = ['algebra', 'applied', 'symbol', 'trig', 'analysis', 'extrema', 'graph'];
const { matches } = course('practice.js');
const banks = Object.fromEntries(keys.map((k) => [k, course(k + '-transfer.js')]));
for (const bank of Object.values(banks))
  for (const [k, f] of Object.entries(bank)) {
    test('Сверка ответа и дополнительной ошибки по условию — ' + k, () => {
      for (let i = 0; i < 3; i++) {
        const q = f(i),
          r = q.recovery,
          t = r?.trap;
        assert(r && t && r.resume.length === q.steps.length - 1, k + i);
        const v = inspect[k]?.[i] || [];
        const [a, b, c, d, e, g] = v;
        let ans, trap, n;
        switch (k) {
          case 'lPower':
            ans = (c - b) / a;
            trap = (b - c) / a;
            break;
          case 'lLog':
            ans = (c ** d - b) / a;
            trap = c ** d - b;
            break;
          case 'aHeat':
            ans = (a * (c - b) * d) / 1e6;
            trap = (a * c * d) / 1e6;
            break;
          case 'aPower':
            ans = (a * a) / b;
            trap = (a / b) ** 2;
            break;
          case 'aPressure':
            ans = (b + a * c * 10) / 1000;
            trap = b / 1000;
            break;
          case 'aBrake':
            ans = (a - Math.sqrt(a * a - 2 * b * c)) / b;
            trap = c / a;
            break;
          case 'aDecay':
            ans = a * Math.log2(b / c);
            trap = a * Math.log2(c / b);
            break;
          case 'aVoltage':
            ans = Math.sqrt(a * b);
            trap = -Math.sqrt(a * b);
            break;
          case 'aMotion':
          case 'aProduction':
            ans =
              Array.from({ length: 100 }, (_, j) => j + 1).find((x) => a * b === x * (x + b) * c) +
              (d ? b : 0);
            trap = b;
            break;
          case 'aJoint':
            ans = 1 / (1 / a + 1 / b);
            trap = (a + b) / 2;
            break;
          case 'aMissing':
            ans = 1 / (1 / a - 1 / b);
            trap = a + b;
            break;
          case 'aMix':
            ans = Array.from({ length: c + 1 }, (_, x) => x).find((x) => a * x + b * (c - x) === c * d);
            trap = (c * d) / 100;
            break;
          case 'aDilute':
            ans = (a * b) / c - a;
            trap = (a * (100 - b)) / 100;
            break;
          case 'aCompare':
            for (let x = 0; x < 100; x++)
              for (let y = 0; y < 100; y++) {
                if (a * x + b * y === d * (x + y + c) && a * x + b * y + c * e === g * (x + y + c)) {
                  ans = x;
                  trap = y;
                }
              }
            break;
          case 'syLinear':
            ans = (d - b) / (a - c);
            trap = (b - d) / (a - c);
            break;
          case 'syDenominator':
            ans = (a / d - c) / b;
            trap = i === 1 ? (a / d + c) / b : a / d - c;
            break;
          case 'syLarger':
          case 'sySmaller':
            trap = -a + (k === 'syLarger' ? 1 : -1) * Math.sqrt(a * a - 4 * b);
            ans = trap / 2;
            break;
          case 'syRoot':
            ans = (c * c - b) / a;
            trap = (c * c + b) / a;
            break;
          case 'syZeroRoot':
            ans = -b / a;
            trap = b / a;
            break;
          case 'syPowers':
            trap = a ** b * a ** c;
            ans = trap / a ** d;
            break;
          case 'syCancel':
            trap = c * c - a;
            ans = trap / (c + b);
            break;
          case 'syLogSum':
          case 'syLogDiff':
          case 'syLogRatio':
            {
              const x = Math.log(b) / Math.log(a),
                y = Math.log(c) / Math.log(a);
              ans = k === 'syLogSum' ? x + y : k === 'syLogDiff' ? x - y : x / y;
              trap = k === 'syLogRatio' ? y / x : x * y;
            }
            break;
          case 'trAngle':
            ans = a / 180;
            trap = i === 0 ? (180 - a) / 180 : (((a % 360) + 360) % 360) / 180;
            break;
          case 'trSin':
            ans = b / c;
            trap = -b / c;
            break;
          case 'trCos':
            ans = a / c;
            trap = -a / c;
            break;
          case 'trSinTable':
          case 'trCosTable':
            ans = a * Math.sqrt(b) * sin(k === 'trSinTable' ? c : 90 - c);
            trap = ans / 2;
            break;
          case 'trTangent':
            ans = b / a;
            trap = b / c;
            break;
          case 'trCosSign':
            ans = (([2, 3].includes(c) ? -1 : 1) * Math.sqrt(b * b - a * a)) / b;
            trap = a / b;
            break;
          case 'trDouble':
            ans = (a * sin(b)) / (sin(c) * sin(d));
            trap = a / 2;
            break;
          case 'anSlope':
            ans = (d - b) / (c - a);
            trap = (c - a) / (d - b);
            break;
          case 'anLine':
            n = (d - b) / (c - a);
            ans = b + (e - a) * n;
            trap = i === 0 ? n * e - (d - c * n) : n * e;
            break;
          case 'anQuadratic':
            ans = 2 * a * d + b;
            trap = a * d * d + b * d + c;
            break;
          case 'anCubic':
            ans = 3 * a * d * d + b;
            trap = a * d ** 3 + b * d + c;
            break;
          case 'anReciprocal':
            ans = -a / (b * b);
            trap = a / b;
            break;
          case 'anLog':
            ans = a / b;
            trap = a;
            break;
          case 'anRoot':
            ans = a / (2 * Math.sqrt(b));
            trap = a * Math.sqrt(b);
            break;
          case 'anExp':
            ans = a * Math.exp(b);
            trap = -a * Math.exp(b);
            break;
          case 'anArea':
            ans = (c - b) * (a + (c + b) / 2);
            trap = (c - b) * (a + b);
            break;
          case 'anSplit':
            trap = (a + c) ** 2 + (a + b) ** 2;
            ans = trap / 2;
            break;
          case 'anPrimitive':
            ans = d + ((a * (e + c)) / 2 + b) * (e - c);
            trap = a * e + b;
            break;
          case 'anParabola':
            trap = ((d - b) / (c + a) ** 2) * (e + a) ** 2;
            ans = trap + b;
            break;
          case 'anBaseExp':
            ans = (b - a) ** c + a;
            trap = (b - a) ** c - a;
            break;
          case 'anBaseLog':
            n = (Math.log(d) / Math.log(b)) * (c - a);
            ans = n + a;
            trap = n + 2 * a;
            break;
          case 'eVertex':
          case 'eEnds':
          case 'eOutside':
            {
              const vertex = -b / (2 * a);
              const values = Array.from({ length: e - d + 1 }, (_, j) => fun(v, d + j));
              ans = (a > 0 === (k !== 'eEnds') ? Math.min : Math.max)(...values);
              trap = fun(
                v,
                k === 'eVertex' ? d : k === 'eEnds' ? 0 : Math.abs(d - vertex) > Math.abs(e - vertex) ? d : e,
              );
            }
            break;
          case 'eCubic':
            ans = e(...Array.from({ length: d - c + 1 }, (_, j) => (c + j) ** 3 + (c + j) * a + b));
            trap = -Math.sqrt(-a / 3);
            break;
          case 'eLog':
            ans = b - a / c;
            trap = -a / c - b;
            break;
          case 'eExp':
            ans = -a / b - 1;
            trap = a / b + 1;
            break;
          case 'eTrig':
            ans = e(
              ...Array.from({ length: Math.round((d - c) * 6) + 1 }, (_, j) => sin(180 * c + 30 * j) * a + b),
            );
            trap = b;
            break;
          case 'fShift':
            ans = ((d - b) * (c + a)) / (e + a) + b;
            trap = (d * (c + a)) / (e + a) + b;
            break;
          case 'dSlope':
            {
              const lines = [
                ...q.figure.matchAll(
                  /<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" stroke="#ab4013" stroke-width="2.4"/g,
                ),
              ];
              assert.equal(lines.length, q.prompt.split('Короткие')[0].match(/\d+/g).length);
              ans = lines.filter((m) => +m[4] > +m[2]).length;
              trap = lines.filter((m) => +m[4] !== +m[2]).length;
            }
            break;
          case 'dInterval':
          case 'dLocal':
            {
              const pts = q.figure
                .match(/polyline points="([^"]+)"/)[1]
                .split(' ')
                .map((str) => str.split(',').map(Number));
              const changes = pts.filter(
                ([x, y], j) => y === 130 && (pts[j - 1][1] - 130) * (pts[j + 1][1] - 130) < 0,
              );
              if (k === 'dInterval') {
                ans = changes.length;
                trap = ans + 2;
              } else {
                const min = q.prompt.includes('минимума');
                const [{ 0: x }] = changes.filter((p) => pts[pts.indexOf(p) - 1][1] > 130 === min);
                ans = (x - 166) / 27;
                trap = 0;
              }
            }
            break;
          default:
            throw Error(k);
        }
        if (Math.abs(ans - q.answer) > 1e-10 || Math.abs(trap - t[0]) > 1e-10 || !isFinite(ans + trap))
          assert.fail(`MISMATCH ${k}[${i}] expected ${ans},${trap} got ${q.answer},${t[0]}`);
        for (const expected of [q.answer, t[0], ...q.steps.map((s) => s[2]), q.mistake[0]]) {
          let b = 1;
          while (b <= 10000 && Math.round(expected * b) / b !== expected) b++;
          assert(b <= 10000, k + i + ' ' + expected);
          const form = String(-Math.round(expected * b) * 13) + '/' + -13 * b;
          assert(matches(form, expected), k + i + ' ' + form);
          assert(!matches(form + '1', expected) || expected === 0, k + i);
          if (expected === t[0])
            assert(
              [q.answer, ...q.steps.map((s) => s[2]), q.mistake[0]].every((y) => !matches(form, y)),
              k + i + ' overlap',
            );
        }
        const texts = [
          t[1],
          ...r.resume,
          ...(q.steps.slice(0, -1).some((s) => s[2] === q.mistake[0]) ? [q.mistake[1]] : []),
        ];
        for (const text of texts) {
          if (/undefined|null|Infinity|NaN|\[object/.test(text))
            assert.fail(`Invalid feedback ${k}[${i}] ${text}`);
          const nums = [...text.matchAll(/[−-]?\d+(?:[.,]\d+)?(?:\/\d+)?/g)].map((m) => m[0]);
          if (nums.some((n) => matches(n, q.answer)))
            assert.fail(`Possible answer leak ${k}[${i}] ${q.answer} in ${text}`);
        }
      }
    });
  }

test('558 упражнений. Дополнительная ошибка отличима от шагов и вводится эквивалентной дробью', () => {
  const files = require('node:fs')
    .readdirSync(path.join(repo, 'ege-profil/rehearsal'))
    .filter((x) => x.endsWith('-transfer.js'));
  const all = Object.assign({}, ...files.map(course));
  assert.equal(Object.keys(all).length, 186);
  let steps = 0,
    intermediate = 0;
  const same = [];
  for (const [key, make] of Object.entries(all))
    for (let i = 0; i < 3; i++) {
      const q = make(i),
        id = key + '/' + i,
        r = q.recovery;
      const [value, explain] = r.trap;
      assert(Number.isFinite(value), id);
      let d = 1;
      while (d <= 10000 && Math.round(d * value) / d !== value) d++;
      assert(d <= 10000, id);
      const fraction = -17 * Math.round(d * value) + ' / ' + -17 * d;
      assert(matches(fraction, value), id);
      for (const expected of [q.mistake[0], q.answer, ...q.steps.map((s) => s[2])])
        assert(!matches(fraction, expected), id);
      assert.equal(r.resume.length, q.steps.length - 1, id);
      for (const txt of [
        explain,
        ...r.resume,
        ...(q.steps.slice(0, -1).some((s) => s[2] === q.mistake[0]) ? [q.mistake[1]] : []),
      ]) {
        assert.equal(typeof txt, 'string', id);
        assert(txt.trim().length > 20, id);
        assert.doesNotMatch(txt, /undefined|null|Infinity|NaN|\[object|правильный ответ/i, id);
      }
      for (const [, , x] of q.steps.slice(0, -1)) {
        if (x === q.answer) same.push(id);
        else intermediate++;
        steps++;
      }
    }
  assert.equal(steps, 834);
  assert.equal(intermediate, 834);
  assert.deepEqual(same, []);
});
test('Разные способы получить одно число. Подсказка учитывает обе роли', () => {
  const { symbol, graph, analysis, trig } = banks;
  for (const [q, words] of [
    [symbol.syLogSum(1), [/второго логарифма/, /log₃ 81/]],
    [graph.fShift(2, true), [/коэффициент/, /дробь/]],
    [graph.dLocal(1), [/нулей/, /максимум/]],
    [analysis.anLine(0, true), [/приращением/, /наклоном/]],
    [trig.trDouble(0), [/множитель 2/, /коэффициент/]],
  ]) {
    assert(q.steps.slice(0, -1).some((s) => s[2] === q.mistake[0]));
    for (const re of words) assert.match(q.mistake[1], re);
  }
});

// Included in the existing profile-active CI gate.
require('./profile-recovery-shapes.test.cjs');
require('./profile-recovery-solids.test.cjs');
require('./profile-recovery-vectors.test.cjs');

test('Диагностика на всей задаче и на шаге, в том числе в старых черновиках', () => {
  const { feedback } = course('practice.js');
  const files = require('node:fs')
    .readdirSync(path.join(repo, 'ege-profil/rehearsal'))
    .filter((x) => x.endsWith('-transfer.js'));
  const all = Object.assign({}, ...files.map(course));
  const exact = (x) => {
    for (let b = 1; b <= 10000; b++) {
      const a = Math.round(b * x);
      if (a / b === x) return a * 7 + '/' + b * 7;
    }
    assert.fail('Не удалось записать дробью ' + x);
  };
  let traps = 0,
    steps = 0,
    choices = 0;
  for (const [key, make] of Object.entries(all))
    for (let i = 0; i < 3; i++) {
      const q = make(i),
        id = key + '/' + i,
        r = q.recovery,
        raw = exact(r.trap[0]);
      for (const stage of [-1, q.steps.length - 1]) {
        const advice = feedback(q, raw, stage);
        assert.equal(advice.message, r.trap[1], id);
        assert(advice.help && !advice.first && !advice.part, id);
        assert.equal(feedback(q, exact(q.answer), stage), null, id);
      }
      const other = feedback(q, '999999999');
      assert.equal(other.message, 'Проверь первый шаг. ' + q.steps[0][0], id);
      assert(other.help && !other.first && !other.part, id);
      for (const [j, step] of q.steps.slice(0, -1).entries()) {
        const raw = exact(step[2]);
        const choice = q.choiceCount && step[2] >= 1 && step[2] <= q.choiceCount;
        const repeated = feedback(q, raw, j + 1, true);
        assert(
          repeated.message.includes(choice && q.mistake[0] === step[2] ? q.mistake[1] : r.resume[j]),
          id,
        );
        assert.equal(feedback(q, raw, j), null, id);
        const direct = feedback(q, raw);
        assert.equal(!!direct.first, j === 0 && !choice, id);
        if (choice) {
          choices++;
          assert(!direct.part && !direct.first, id);
          assert.equal(direct.message, step[2] === q.mistake[0] ? q.mistake[1] : r.resume[j], id);
        }
        steps++;
      }
      traps++;
    }
  assert.deepEqual([traps, steps, choices], [558, 834, 3]);
  for (const key of ['anLine', 'anArea']) {
    const q = all[key](0, true);
    const v = q.steps[key === 'anLine' ? 1 : 0][2];
    assert.equal(v, q.answer);
    assert.equal(feedback(q, exact(v)), null);
    assert.equal(feedback(q, exact(q.recovery.trap[0])).message, q.recovery.trap[1]);
  }
  assert.match(all.anArea(0, true).recovery.resume[0], /сумма оснований/);
  assert.match(all.anArea(0).recovery.resume[0], /полусумма/);
});
