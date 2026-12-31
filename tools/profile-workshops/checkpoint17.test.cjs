'use strict';
// Recompute each intermediate value from the givens, without using the final solution or SVG.
const assert = require('node:assert/strict');
const test = require('node:test');
const {checkAnswer} = require('../../assets/profile-workshops/workshop.js');

function exercise(method) {
  const {independent} = require('../../assets/profile-workshops/17'+method+'.js').lesson;
  const question = independent.problem.join(' ');
  const given = name => {
    const match = question.match(new RegExp(name+' (?:=|равна|на) (\\d+)'));
    assert.ok(match,'Missing given: '+name);
    return Number(match[1]);
  };
  const step = independent.calculation;
  function verify(value, errors) {
    assert.ok(Number.isFinite(value) && value > 0);
    const input = String(value).replace('.',',');
    assert.ok(checkAnswer(step,input)[0]);
    assert.equal(checkAnswer(independent,input)[0],false);
    for (const wrong of errors) {
      const feedback = step.mistakes[wrong];
      assert.ok(typeof feedback === 'string' && feedback.trim());
      assert.deepEqual(checkAnswer(step,String(wrong)),[false,feedback]);
    }
  }
  return {given,verify};
}

test('№17 — trapezoid: coefficient of the area of one lateral triangle', () => {
  const {given,verify} = exercise('');
  const total = given('Площадь трапеции'), upper = given('площадь треугольника MNO');
  // Take height 2, B=(0,0), C=(b,0), M=(0,2), N=(m,2). Then m+b=total.
  const m = Math.sqrt(total*upper), b = total-m;
  const x = m*b/(m+b), y = 2*b/(m+b); // intersection of MC and BN
  assert.equal(m*(2-y)/2,upper);
  const side = x, lower = b*y/2; // MB=2, horizontal distance from O to MB is x
  assert.equal(upper+2*side+lower,total);
  const k = side/Math.sqrt(lower);
  verify(k,[upper,-k,2*k]);
});

test('№17 — heights: compute BE from the area of BHC with two bases', () => {
  const {given,verify} = exercise('-circle');
  const bh = given('BH'), hd = given('HD'), ch = given('CH');
  const cd = Math.sqrt(ch**2-hd**2); // CD perpendicular to BH
  const be = bh*cd/ch; // BE perpendicular to CH
  const he = Math.sqrt(bh**2-be**2);
  verify(be,[he,be**2,ch+he]);
});

test('№17 — secants: compare distances to the far and near ends on different rays', () => {
  const {given,verify} = exercise('-secant');
  const ab = given('AB'), cd = given('CD'), gap = given('PC');
  // Solve PA(PA+AB)=(PA+gap)(PA+gap+CD) and reconstruct PD by the power of P.
  const pa = gap*(gap+cd)/(ab-2*gap-cd), pc = pa+gap;
  assert.ok(pa>0);
  const pd = pa*(pa+ab)/pc;
  assert.equal(pd-pc,cd);
  verify(pd-pa,[gap,cd,ab]);
});

test('№17 — median: add the cosine laws for the supplementary angles at M', () => {
  const {given,verify} = exercise('-median');
  const am = given('AM'), ab = given('AB'), ac = given('AC');
  const bm = Math.sqrt((ab**2+ac**2)/2-am**2);
  verify(2*bm,[2*am,bm,(2*bm)**2]);
});

test('№17 — internal tangent: intersect the line of centres with the tangent axis', () => {
  const {given,verify} = exercise('-tangents');
  const oa = given('OA'), pb = given('PB'), op = given('OP');
  // O=(0,OA), P=(AB,-PB), X=(x,0).
  const ab = Math.sqrt(op**2-(oa+pb)**2);
  const x = ab*oa/(oa+pb);
  const ox = Math.sqrt(x**2+oa**2);
  assert.equal(ox+Math.sqrt((ab-x)**2+pb**2),op);
  verify(ox,[oa+'/'+pb,op+'/'+(oa+pb),(op*pb)+'/'+(oa+pb)]);
});
