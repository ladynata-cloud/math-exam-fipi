'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const bank = require('../ege-profil/rehearsal/equations.js');

// Evaluate the visible equation, including fractions and superscripts. On
// these examples all admissible roots are integers or half-integers.
const samples = Array.from({length:161},(_,i)=>(i-80)/2);
const numbers = s => s.match(/\d+/g).map(Number);
function exponent(s) {
  return Number(s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(d)));
}
const checks = {
  linear({prompt,answer,mistake}) {
    const [a,b,c,d] = numbers(prompt);
    const diff = x=>a*(x-b)-(c*x-d);
    assert.notEqual(a,c);
    assert.deepEqual(samples.filter(x=>diff(x)===0),[answer]);
    assert.equal(mistake[0],-diff(0));
    return [diff(1)-diff(0),-diff(0),answer];
  },
  quadratic({prompt,answer,mistake}) {
    const [b,c] = numbers(prompt);
    const roots = samples.filter(x=>x*x-b*x-c===0);
    assert.deepEqual(roots,[mistake[0],answer]);
    const distance = roots[1]-roots[0];
    return [distance**2,distance,answer];
  },
  radical({prompt,answer,mistake}) {
    const [c,b] = numbers(prompt);
    const candidates = samples.filter(x=>x+c===(x-b)**2);
    assert.deepEqual(candidates,[mistake[0],answer]);
    assert.deepEqual(candidates.filter(x=>Math.sqrt(x+c)===x-b),[answer]);
    assert.ok(mistake[0]-b<0);
    return [b,candidates[0],answer];
  },
  exponential({prompt,answer,mistake}) {
    const [base,num,den=1] = numbers(prompt);
    assert.ok(prompt.includes('ˣ⁻'));
    const [k,b] = prompt.match(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g).map(exponent);
    assert.ok(base>1 && k>0);
    const roots=samples.filter(x=>Math.abs(base**(k*x-b)-num/den)<1e-10);
    assert.deepEqual(roots,[answer]);
    const power=k*answer-b;
    assert.equal(mistake[0],power);
    return [power,answer];
  },
  powers({prompt,answer,mistake}) {
    const [a,b,c]=numbers(prompt);
    assert.equal(a,b);
    assert.equal(a,c);
    const [p,q,r,s]=prompt.match(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g).map(exponent);
    const bracket=(a**p)**q;
    const quotient=bracket*(b**r)/(c**s);
    assert.equal(quotient,answer);
    assert.equal(a**mistake[0],answer);
    return [Math.round(Math.log(bracket)/Math.log(a)),mistake[0],quotient];
  },
  rational({prompt,answer,mistake}) {
    const [square,b,rhs] = numbers(prompt);
    assert.equal(b*b,square);
    const candidates = samples.filter(x=>x*x-square===rhs*(x-b));
    assert.equal(candidates.length,2);
    assert.ok(candidates.includes(mistake[0]));
    assert.equal(mistake[0],b);
    assert.deepEqual(candidates.filter(x=>x!==b && (x*x-square)/(x-b)===rhs),[answer]);
    return [b,answer];
  }
};

test('Шесть самостоятельных тем для уравнений и степеней',()=>{
  assert.deepEqual(Object.keys(bank).sort(),Object.keys(checks).sort());
});
for (const [id,check] of Object.entries(checks)) {
  test(`Уравнения и степени, ${id} — проверка трёх вариантов по исходному условию`,()=>{
    const variants=[0,1,2].map(i=>bank[id](i));
    assert.equal(new Set(variants.map(t=>t.prompt)).size,3);
    assert.equal(new Set(variants.map(t=>t.answer)).size,3);
    for (const t of variants) {
      const expected=check(t);
      assert.deepEqual(t.steps.map(step=>step[2]),expected);
      assert.equal(t.steps.at(-1)[2],t.answer);
      assert.ok(t.steps.slice(0,-1).every(step=>step[2]!==t.answer));
      assert.notEqual(t.answer,t.mistake[0]);
      assert.ok([t.answer,t.mistake[0],...expected].every(Number.isFinite));
      assert.equal(t.methods.length,3);
      assert.equal(t.unit,'');
      for (const method of t.methods) assert.equal(method.length,2);
      for (const step of t.steps) assert.equal(step.length,4);
      for (const s of [t.title,t.prompt,t.solution,t.mistake[1],
        ...t.methods.flat(),...t.steps.flatMap(([q,h,,why])=>[q,h,why])]) {
        assert.ok(s.trim());
        assert.doesNotMatch(s,/NaN|undefined|Infinity/);
      }
    }
  });
}
