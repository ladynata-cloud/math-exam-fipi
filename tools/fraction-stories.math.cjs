'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { ribbons, pairs, solo, assess } = require('../route/fractions/change/stories.js');

// Hand-solved stories: expression, unit, numerator, common denominator,
// numerator for the opposite operation. Never derive expected answers from task().
const second = ['2/3−1/5', 'м', 7, 15, 13];
const third = ['3/8+1/4', 'м', 5, 8, 1];
const expected = [
  [['3/4+1/6', 'м', 11, 12, 7], second, third],
  [['2/3+1/4', 'м', 11, 12, 5], second, third],
  [['3/5+1/4', 'л', 17, 20, 7], ['2/5−1/4', 'л', 3, 20, 13]],
  [['5/6−1/4', 'кг', 7, 12, 13], ['3/5+1/6', 'кг', 23, 30, 13]],
  [['3/4−1/5', 'м', 11, 20, 19], ['1/2+1/7', 'м', 9, 14, 5]],
  [['5/12+1/3', 'л', 9, 12, 1], ['4/5−1/3', 'л', 7, 15, 17]],
  [['5/8+1/6', 'кг', 19, 24, 11], ['7/10−1/4', 'кг', 9, 20, 19]],
  [['7/9−1/3', 'км', 4, 9, 10], ['3/10+1/4', 'км', 11, 20, 1]],
  [['5/6−2/9', 'л', 11, 18, 19], ['1/3+2/7', 'кг', 13, 21, 1],
   ['7/8−1/6', 'м', 17, 24, 25], ['3/4−2/5', 'л', 7, 20, 23],
   ['3/7+1/4', 'кг', 19, 28, 5], ['2/5+1/6', 'км', 17, 30, 7]]
];
const groups = [ribbons(false), ribbons(true), ...pairs, solo];
const kind = (p, sign, x, y) => assess(p, sign, String(x), String(y)).kind;

test('Each story names both given quantities in the correct unit and asks for the intended operation', () => {
  assert.deepEqual(groups.map(g => g.length), expected.map(g => g.length));
  groups.forEach((group, i) => group.forEach((p, j) => {
    const [expr, unit, answer, n] = expected[i][j];
    const {a, b, c, d, sign} = p;
    assert.equal(`${a}/${b}${sign}${c}/${d}`, expr, p.text);
    assert.deepEqual([p.unit, p.answer, p.n], [unit, answer, n], p.text);
    assert.deepEqual([p.left, p.right], [a*n/b, c*n/d], p.text);
    // Normalize single-glyph fractions such as ⅜. Stories may give the quantities in reverse order.
    const quantities = p.text.normalize('NFKC').replaceAll('⁄', '/').match(/\d+\/\d+\s*[а-я]+/gu);
    assert.deepEqual(quantities?.map(s => s.replace(/\s/g, '')).sort(),
      [a+'/'+b+unit, c+'/'+d+unit].sort(), p.text);
    if (i < 2) assert.ok(p.diff > 0 && p.sum <= n, p.text);
  }));
});

test('Equivalent answers pass only with the right sign, opposite arithmetic gets separate feedback', () => {
  groups.forEach((group, i) => group.forEach((p, j) => {
    const [expr, , x, y, opposite] = expected[i][j];
    const sign = expr.includes('+') ? '+' : '−';
    const wrong = sign === '+' ? '−' : '+';
    for (const k of [1, 2, 10000]) {
      assert.equal(kind(p, sign, k*x, k*y), 'ok', expr);
      assert.equal(kind(p, wrong, k*x, k*y), 'operation', expr);
      assert.equal(kind(p, wrong, k*opposite, k*y), 'operation', expr);
      assert.equal(kind(p, sign, k*opposite, k*y), 'reverse', expr);
      assert.notEqual(kind(p, sign, k*x+1, k*y), 'ok', expr);
    }
    assert.notEqual(kind(p, sign, 0, y), 'ok', expr);
  }));
  assert.equal(kind(pairs[3][0], '+', 3, 4), 'ok'); // 9/12 reduced
});

test('Missing signs, invalid fields, zero denominators and common errors stay distinct', () => {
  const [add, sub] = groups[0];
  assert.equal(kind(add, '', 11, 12), 'sign');
  for (const s of ['', '1.0', '-1', '1e1', '1/2', '1000000', '12л']) {
    assert.equal(kind(add, '+', s, 12), 'format');
    assert.equal(kind(add, '+', 11, s), 'format');
  }
  assert.equal(kind(add, '+', 0, 0), 'zero');
  assert.equal(kind(sub, '−', 7, '000'), 'zero');
  assert.equal(kind(add, '+', 4, 10), 'both');
  assert.equal(kind(add, '+', 3, 4), 'bound');
  assert.equal(kind(sub, '−', 2, 3), 'bound');
  assert.equal(kind(add, '+', 4, 5), 'scale');
  assert.equal(kind(sub, '−', 8, 15), 'count');
});
