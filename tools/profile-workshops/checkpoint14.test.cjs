'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {checkAnswer} = require('../../assets/profile-workshops/workshop.js');

// Read the lengths in the actual question, independently of the SVG and worked proof.
function given(file) {
  const {lesson:{independent:task}} = require('../../assets/profile-workshops/'+file+'.js');
  const lengths = [...task.problem[0].matchAll(/([A-Z₁]+) = (\d+)/gu)];
  return {
    step:task.calculation,
    ...Object.fromEntries(lengths.map(([,name,n]) => [name,Number(n)]))
  };
}
const det = ([a,b],[c,d]) => a*d-b*c;
const subtract = (a,b) => a.map((x,i) => x-b[i]);

function verify(step, value, errors) {
  assert.ok(checkAnswer(step,String(value))[0],String(value));
  assert.deepEqual(Object.keys(errors).sort(),Object.keys(step.mistakes).sort());
  for (const [key,wrong] of Object.entries(errors)) {
    assert.deepEqual(checkAnswer(step,String(wrong)),[false,step.mistakes[key]]);
  }
}

test('№14 — remove the component normal to the specified face', () => {
  const {step,AB,BC,'CC₁':height} = given('14');
  const diagonal = [AB,BC,height], normal = [0,1,0];
  const projection = subtract(diagonal,normal.map(x => x*BC));
  const squared = v => v.reduce((s,x) => s+x*x,0);
  verify(step,squared(projection),{25:squared([AB,BC]),153:squared([BC,height]),169:squared(diagonal)});
});

test('№14 — signed coordinate of the external foot from the cosine law at B', () => {
  const {step,AB,BC,AC} = given('14-dihedral');
  const x = (AB**2+BC**2-AC**2)/(2*BC);
  assert.ok(x<0 && Math.abs(x)<AB);
  const difference = (BC-x)**2-x**2;
  assert.ok(difference>BC**2);
  verify(step,difference,{49:(AC-AB)**2,121:BC**2,'-231':-difference});
});

test('№14 — area from the determinant of vectors AM and AB₁', () => {
  const {step,AB,'AA₁':height,BM} = given('14-distance');
  const M = [AB,BM], B = [AB,0], top = [AB,height];
  const twice = det(M,top);
  verify(step,twice/2,{15:det(B,M)/2,60:det(B,top)/2,90:twice});
});

test('№14 — intersect BD with the parallel through a trial point at one quarter', () => {
  const {step,AD,BC} = given('14-section');
  assert.match(step.label,/AM \/ AB = 1\/4/);
  // In the plane ABD choose AB as the vertical axis and AD as the horizontal axis.
  // The line BD has equation x / AD + y / AB = 1. The cut fixes y / AB at 1/4.
  const x = AD*(1-1/4);
  verify(step,x,{10:AD,'5/2':AD/4,'15/4':BC/4});
  assert.ok(checkAnswer(step,(3*AD)+'/4')[0]);
});

test('№14 — solve E + t(A − E) = M + s(B − M) for t = PE / AE', () => {
  const {step,AB,AM,CN} = given('14-skew');
  const A = [0,0], B = [AB,0], M = [0,AM], E = [AB,CN];
  const along = subtract(B,M);
  const p = det(subtract(M,E),along), q = det(subtract(A,E),along);
  assert.ok(0<p && p<q);
  verify(step,p+'/'+q,{'5/14':(q-p)+'/'+q,'5/9':(q-p)+'/'+p,'9/5':p+'/'+(q-p)});
});
