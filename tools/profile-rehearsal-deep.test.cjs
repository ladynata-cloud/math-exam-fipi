'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const bank = require('../ege-profil/rehearsal/deep.js');

const integers = (lo, hi) => Array.from({length: hi - lo + 1}, (_, i) => lo + i);
const near = (x, y) => Math.abs(x - y) < 1e-9;
const log = (b, t) => t > 0 && b > 0 && b !== 1 ? Math.log(t) / Math.log(b) : NaN;
const numbers = s => s.match(/\d+/g).map(Number);
const {PI, sin, cos} = Math;

// Read the actual prompts, evaluate the original equations, and check each
// intermediate answer as well as the final one. Extra integers at each end
// exercise the tails of the rational inequalities and all excluded points.
const checks = {
  '13'(s) {
    const [left,right] = [...s.matchAll(/(-?\d*)π\/6/g)].map(([,t]) => Number(t || 1));
    const roots = integers(left,right).filter(t => near(sin(t*PI/6), 0.5));
    const second = roots.find(t => t > 3 && t < 6);
    const period = integers(1,24).find(t => near(cos(t*PI/6),1));
    assert.deepEqual([roots[0],roots.at(-1)], [left,right]);
    return [second,period,roots.length];
  },
  '15'(s) {
    const [a,b,c] = numbers(s);
    assert.equal(a,c);
    const roots = integers(1,Math.max(a,b,c)+5).filter(x => (x-a)*(x-b)/(x-c) <= 0);
    return [c,Math.max(...roots),roots.length];
  },
  '18'(s) {
    const [b] = numbers(s);
    const polynomial = (x,a) => x*x - b*x + a;
    const cases = integers(-1,b*b);
    // Inspect the minimum and intercept rather than using Vieta's formulas.
    const zeros = cases.find(a => polynomial(0,a) === 0);
    const tangent = cases.find(a => polynomial(b/2,a) === 0);
    const two = cases.filter(a => polynomial(0,a)>0 && polynomial(b/2,a)<0 && polynomial(b,a)>0);
    return [zeros,tangent,Math.max(...two)];
  },
  '19'(s) {
    const [m,b,d] = numbers(s), residues = integers(1,d);
    const x = residues.find(x => (m*x+b)%d === 0);
    return [(m*x)%d, residues.find(t => (m*t)%d === 1),x];
  },
  trig(s) {
    const [,quadrant,p,d,factor] = s.match(/в (II|III|IV) четверти, sin x = (-?\d+)\/(\d+)\. Найди (\d+)/);
    const ref = Math.asin(p/d);
    const x = quadrant === 'IV' ? 2*PI + ref : PI - ref;
    assert.equal(Math.floor(2*x/PI)+1, {II:2, III:3, IV:4}[quadrant]);
    assert.ok(near(sin(x),p/d));
    return [d*cos(x),factor*sin(2*x)];
  },
  sum(s) {
    const [a,b] = [...s.matchAll(/(-?\d+)°/g)].map(m => Number(m[1]));
    return [(a+b)/2,(a-b)/2,(sin(a*PI/180)+sin(b*PI/180))**2];
  },
  rad(s) {
    const [m,b,c] = numbers(s);
    const roots = integers(-5,Math.max(m,c)+5).filter(x => log(x/m,x+b) <= log(x/m,c));
    const equality = roots.find(x => near(log(x/m,x+b),log(x/m,c)));
    return [m,equality,roots.length];
  },
  log(s) {
    const [,a,k] = s.match(/log₍1⁄2₎\(x - (\d+)\) > -(\d+)/).map(Number);
    const candidates = integers(-5,100);
    return [candidates.find(t => near(log(0.5,t),-k)),
      candidates.filter(x => log(0.5,x-a) > -k + 1e-9).length];
  },
  nested(s) {
    const [outer,inner,a,k] = numbers(s);
    const roots = integers(-5,200).filter(x => near(log(outer,log(inner,x-a)),k));
    assert.equal(roots.length,1);
    const [x] = roots;
    return [log(inner,x-a),x-a,x];
  },
  interval(s) {
    const [a,b,c] = numbers(s);
    const sample = integers(-5,Math.max(a,b,c)+5);
    const full = x => (x-a)**2*(x-b)/(x-c);
    const double = sample.find(x => full(x) === 0 && full(x-0.1)*full(x+0.1)>0);
    return [double,sample.filter(x => x !== c && (x-b)/(x-c)<0).length,
      sample.filter(x => x !== c && full(x)<0).length];
  },
  bound(s) {
    const [,n] = numbers(s);
    let largest = 0;
    for (let set=0; set < 2**n; ++set) {
      if (set & (set << 1)) continue;
      let count = 0;
      for (let t=set; t; t>>=1) count += t&1;
      largest = Math.max(largest,count);
    }
    return [integers(1,n).filter(x => x%2===0).length,largest];
  },
  param(s) {
    const [k,p] = numbers(s);
    assert.equal(k*k,p);
    const marked = new Set(integers(-100,100).filter(a => a!==k).map(a => (a*a-p)/(a-k)));
    const missing = integers(-50,50).filter(x => !marked.has(x));
    assert.equal(missing.length,1);
    // At the omitted x, the quadratic in a has a repeated root a=k only.
    const [x] = missing;
    assert.equal(x*x-4*(k*x-p),0);
    assert.equal(x/2,k);
    return [k,x];
  },
  domain(s) {
    const [p,b,a] = numbers(s);
    const sample = integers(-5,p+5);
    const valid = sample.filter(x => Number.isFinite(Math.sqrt(p-x)/log(b,x-a)));
    return [Math.max(...valid),sample.find(x => log(b,x-a)===0),valid.length];
  },
  factor(s) {
    const [two,k,l,m] = numbers(s);
    assert.deepEqual([two,l,m],[2,k,k]);
    // The grid covers every multiple of π/3 in the transformed variable.
    const points = turns => integers(0,12*turns-1).map(j => j*PI/6);
    const equation = t => near(2*sin(t)*cos(t),sin(t));
    return [points(1).filter(t => near(sin(t),0)).length,
      points(1).filter(equation).length,points(k).filter(equation).length];
  }
};

assert.deepEqual(Object.keys(bank).sort(), Object.keys(checks).sort());
for (const [skill,check] of Object.entries(checks)) {
  test('Profile rehearsal ' + skill + ' — all three versions', () => {
    const variants = [0,1,2].map(bank[skill]);
    assert.equal(new Set(variants.map(v => v.prompt)).size,3);
    assert.equal(new Set(variants.map(v => v.answer)).size,3);
    for (const q of variants) {
      assert.equal(q.methods.length,3);
      assert.equal(new Set(q.methods.map(row => row[0])).size,3);
      assert.ok(Number.isFinite(q.mistake[0]) && q.mistake[0] !== q.answer);
      assert.equal(q.steps.at(-1)[2],q.answer);
      const prompt = q.prompt.replaceAll('−','-').replace(/[₀-₉]/g, c => String(c.charCodeAt(0)-0x2080));
      const expected = check(prompt);
      assert.equal(q.steps.length, expected.length);
      for (const [index,value] of expected.entries()) {
        const actual = q.steps[index][2];
        assert.ok(Number.isFinite(actual) && near(actual,value),q.prompt + ' / ' + q.steps[index][0]);
      }
    }
  });
}
