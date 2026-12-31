import assert from 'node:assert/strict';
import test from 'node:test';
import {drills} from '../likbez/oge-drills.js';
import {criteria, tasks, clusters} from '../likbez/oge-content.js';

// Independent answer key. For a choice verify the mathematical statement,
// not the position of its button.
const key = {
  'round-meaning': '7 6 6 5 7 6',
  'area-scale': '24 45 175 128 4 27',
  'decimal-shift': '139,75 30 0,128 1,2 0,02 30',
  'zero-mid': '403 2,04 302 3,06 1007 4,03',
  'percent-multiplier': '0,85 510 1,2 288 0,92 1380',
  'time-units': '84 45 135 63 36 168',
  'compound-frac': '8 6 18 6 8 10',
  'frac-common-den': '5/12 17/24 17/36 9/20 5/18 11/18',
  'frac-cancel-mul': '2/9 2/3 3/4 2/15 2/15 3/5',
  'frac-three-floor': '15/8 3/2 5/6 6/7 7/2 2/3',
  'pow10-shift': '270 0,027 0,00048 480 320 3,2',
  'neg-add-sub': '-13 -3 -4 14 -1,5 -4,9',
  'neg-order': '-3,1 -1,6 -0,09 -4,25 -1,08 -7,4',
  'decimal-tail': '2,43 1,13 3,44 1,83 0,58 2,38',
  'sqrt-bounds': '7 6 9 11 6 5',
  'pow-rules': '7 3 -1 9 -3 6',
  'sign-even-pow': '16 -16 36 -36 81 -81',
  'sqrt-product': '6 2,5 20 3 21 6',
  'fsu-square': '39 -21 0 32 7 91',
  'sign-flip-bracket': '-2 3 -5 2 -7 -3',
  'linear-transfer': '4 -3 5 -2 -4 7',
  'minus-before-frac': '5 -1 4 -3 8 -6',
  'discriminant-signs': '81 25 25 49 64 36',
  'quad-roots-2a': '7/2 -1 1/2 -1/3 3/2 -1',
  'one-minus-dec': '0,96 0,8 0,925 0,05 0,988 0,64',
  'frac-to-dec-blank': '0,12 0,35 0,625 0,18 0,75 0,425',
  'coord-xy-sign': '11 10 -1 13 -6 -14',
  'vertex-minus-b': '-3 3 1,5 -1,5 -0,5 -0,5',
  'formula-isolate': '6 5 8 7 4 3',
  'sci-notation': '9 -2 -5 -2 5 10',
  'ineq-div-neg': ['x ≥ −4','x ≤ −4','x > 3','x ≥ −2','x > 5','x > 5'],
  'interval-dots': ['[−3; +∞)','[−2; +∞)','(−∞; −1)','(−∞; 0]','(1; +∞)','(−∞; 2)'],
  'fencepost-steps': '20 45 29 78 68 45',
  'neg-step-seq': '9 1 -9 -21 -35 -51',
  'time-to-hours-frac': '0,25 1/3 0,6 3/4 0,7 5/6',
  'rational-eq-lcd': ['1','32v/(v² − 4)','2','60v/(v² − 4)','9','96v/(v² − 4)'],
  'percent-mixture': '1,8 0,9 2 0,96 1,8 2,1',
  'sub-180-90': '116 26 143 53 122 32',
  'proportion-cross': '9 6 15 4 21 15',
  'squares-table': '3 13 8 25 9 37',
  'half-odd-dec': '37,5 45,5 26,5 63,5 72,5 55,5',
  'half-product-cancel': '15 72 35 132 63 208',
  'order-ops-trap': '24 21 50 38 126 84',
  'grid-segments': '4 13 15 25 40 37',
  'logic-quantifiers': ['Иногда, но не всегда','Всегда','Никогда','Иногда, но не всегда','Всегда','Иногда, но не всегда'],
  'factor-no-divide': ['0 и 6','2 и 7','−3 и 0','−2 и 5','0 и 9','4 и 8'],
  'odz-denom': '3 -2 4 -5 2 -3',
  'abs-piecewise': ['3 − x','x − 3','4 − x','x − 4','7 − x','x − 7'],
  'hole-domain': '2 5 -3 2 4 -3',
  'proportion-linear-x': '4 6 4 6 21 20',
  'radicals-arith': '18 3 140 5 252 7',
  'proof-chain': ['2 → 3 → 1','3 → 1 → 2','1 → 3 → 2','2 → 1 → 3','3 → 2 → 1','1 → 2 → 3'],
  'obtuse-trig-sign': '49 76 109 148 193 244',
  'system-substitution': '2 3 4 5 6 7'
};

test('Every mapped exam skill and gate has a drill', () => {
  assert.equal(Object.keys(drills).length, 54);
  assert.deepEqual(Object.keys(drills).sort(), Object.keys(criteria).sort());
  assert.deepEqual(Object.keys(drills).sort(), Object.keys(key).sort());
  for (const t of Object.values(tasks)) {
    for (const id of t.traps) assert(Object.hasOwn(drills, id), id);
  }
  for (const group of Object.values(clusters)) {
    for (const q of group.gate) {
      for (const id of [q.trap,...(q.relatedTraps || [])]) assert(Object.hasOwn(drills, id), id);
    }
  }
});

test('All 324 questions have distinct prompts per skill, actionable hints and checked answers', () => {
  for (const [id, drill] of Object.entries(drills)) {
    const answers = Array.isArray(key[id]) ? key[id] : key[id].split(' ');
    const prompts = new Set();
    assert(drill.title.length > 4, id);
    for (let i = 0; i < 6; i++) {
      const q = drill.make(i);
      const label = id + ' ' + i + ' ' + q.prompt;
      assert.deepEqual(drill.make(i+6), q, label);
      assert.doesNotMatch(JSON.stringify(q), /undefined|NaN|Infinity|\[object Object\]/, label);
      assert(q.hint.length >= 24, label);
      assert.match(q.answer, /^-?\d+(?:,\d+|\/[1-9]\d*)?$/, label);
      if (q.choices) {
        assert.equal(new Set(q.choices).size, 3, label);
        assert.equal(q.choices.length, 3, label);
        assert.equal(q.choices[Number(q.answer)-1], answers[i], label);
      } else {
        assert.equal(q.answer, answers[i], label);
      }
      prompts.add(q.prompt);
    }
    assert.equal(prompts.size, 6, id);
  }
});

test('Contrast examples preserve and reverse inequality signs correctly', () => {
  const accepts = (x, s, y) => ({'≥':x>=y, '≤':x<=y, '<':x<y, '>':x>y})[s];
  for (let i = 0; i < 6; i++) {
    const q = drills['ineq-div-neg'].make(i);
    const [,a,sign,b] = q.prompt.replaceAll('−','-').match(/(-?\d+)x (.) (-?\d+)/);
    for (const [j,choice] of q.choices.entries()) {
      const [,direction,bound] = choice.replaceAll('−','-').match(/x (.) (-?\d+)/);
      const same = Array.from({length:41}, (_,k) => (k-20)/2)
        .every(x => accepts(a*x,sign,+b) === accepts(x,direction,+bound));
      assert.equal(same, +q.answer === j+1, q.prompt + ' ' + choice);
    }
  }
});
