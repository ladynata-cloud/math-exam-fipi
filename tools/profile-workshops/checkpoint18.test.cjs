'use strict';
// Compute each intermediate result from the original equations and the selected case.
const assert = require('node:assert/strict');
const test = require('node:test');

function step(suffix) {
  const {lesson} = require('../../assets/profile-workshops/18'+suffix+'.js');
  return lesson.independent.calculation;
}

function roots(A, B, C) {
  assert.notEqual(A,0);
  const d = B*B - 4*A*C;
  if (d < 0) return [];
  if (d === 0) return [-B/(2*A)];
  return [(-B-Math.sqrt(d))/(2*A), (-B+Math.sqrt(d))/(2*A)];
}

test('№18. Both signs at a = 0.5, checked against the two ends of the right branch', () => {
  // Solve on the whole real axis first, independently of the graph argument.
  const a = 0.5;
  const xs = [a,-a].flatMap(level => roots(1,-4,2-level));
  assert.equal(new Set(xs).size,4);
  for (const x of xs) assert.ok(Math.abs(Math.abs(x*x-4*x+2)-a) < 1e-12);
  assert.equal(xs.filter(x => x >= 0 && x <= 3).length,2);
  const right = xs.filter(x => x >= 2 && x <= 3);
  assert.equal(step('').answer,String(right.length));
  // At a = 1 the negative level reaches the included endpoint.
  assert.deepEqual(roots(1,-4,2+1).filter(x => x >= 2 && x <= 3),[3]);
});

test('№18. The zero of B² − 4AC corresponds to a constant equation', () => {
  const A = a => a*a-1, B = a => 2*(a-1), C = 1;
  const expression = a => B(a)**2 - 4*A(a)*C;
  // The expression has degree at most two. Recover the coefficients from three samples.
  const constant = expression(0);
  const linear = (expression(1) - expression(-1))/2;
  const quadratic = (expression(1) + expression(-1))/2 - constant;
  assert.equal(quadratic,0);
  assert.notEqual(linear,0);
  const a = -constant/linear;
  assert.equal(expression(a),0);
  assert.deepEqual([A(a),B(a),C],[0,0,1]);
  assert.notEqual(expression(-a),0);
  assert.equal(step('-degree').answer,String(a));
});

test('№18. Count different parameters where the denominator rules out a numerator zero', () => {
  // Evaluate the denominator separately at x = a and x = 1.
  const atA = roots(-1,1,0), atOne = roots(-1,0,1);
  const excluded = new Set([...atA,...atOne]);
  assert.deepEqual(atA.filter(a => atOne.includes(a)),[1]);
  for (const a of excluded) {
    const x = a*a;
    assert.ok((x-a)*(x-1) === 0);
    const remaining = [...new Set([a,1])].filter(y => y !== x);
    assert.equal(remaining.length, a === 1 ? 0 : 1);
  }
  assert.equal(step('-domain').answer,String(excluded.size));
});

test('№18. Sum after shifting both roots, including a root exactly on the boundary', () => {
  const checkpoint = step('-roots');
  for (let a = -10; a <= 10; a += 0.25) {
    const xs = roots(1,-6,a);
    if (xs.length < 2) {
      assert.ok(a >= 9);
      continue;
    }
    const [u,v] = xs.map(x => x-1);
    assert.ok(Math.abs(u+v-Number(checkpoint.answer)) < 1e-12);
    assert.equal(u*v >= 0,xs.every(x => x >= 1));
  }
  assert.deepEqual(roots(1,-6,5).map(x => x-1),[0,4]);
});

test('№18. At a = 2 the two sides of the absolute value share one solution', () => {
  // Solve directly in x on each closed half-axis, then count the common endpoint once.
  const a = 2;
  const side = s => roots(1,-2-4*s,3+4*s-a).filter(x => s*(x-1) >= 0);
  const left = side(-1), right = side(1);
  assert.deepEqual(left.filter(x => right.includes(x)),[1]);
  const pairs = [...new Set([...left,...right])].map(x => [x, x*x-2*x+3]);
  for (const [x,y] of pairs) assert.equal(y,4*Math.abs(x-1)+a);
  assert.equal(new Set(pairs.map(([,y]) => y)).size,2);
  assert.equal(step('-symmetry').answer,String(pairs.length));
});
