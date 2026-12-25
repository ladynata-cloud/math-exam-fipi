'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../ege-profil/rehearsal/algebra-transfer.js');
const lessons = require('../ege-profil/start/algebra-data.js');
const {matches} = require('../ege-profil/rehearsal/practice.js');

const variants = key => [0,1,2].map(i=>bank[key](i));
const plain = s => s.normalize('NFKC').replaceAll('−','-');
const values = q => q.steps.map(s=>s[2]);
// Test substitution independently on the eighths used by these problems.
const samples = Array.from({length:321},(_,i)=>(i-160)/8);
const near = (a,b) => Math.abs(a-b)<1e-12;

for (const [key,id] of Object.entries({lPower:'algebra-exponential',lLog:'algebra-logarithmic'})) {
  test(key+' has new roots and exact numeric steps with methods, feedback and checks',()=>{
    const source = lessons.find(l=>l.id===id).tasks;
    assert.equal(source.length,6);
    const tasks = variants(key);
    assert.equal(new Set(tasks.map(q=>q.answer)).size,3);
    assert.equal(new Set(tasks.map(q=>q.prompt)).size,3);
    for (const q of tasks) {
      assert.equal(q.unit,'');
      assert.ok(source.every(t=>t.answer!==q.answer));
      assert.equal(q.methods.length,3);
      assert.equal(new Set(q.methods.map(m=>m[0])).size,3);
      assert.ok(q.methods.every(([method,feedback])=>method && feedback));
      assert.ok(q.mistake[1] && !matches(String(q.mistake[0]),q.answer));
      assert.equal(values(q).at(-1),q.answer);
      assert.ok(!values(q).slice(0,-1).includes(q.answer));
      for (const [prompt,hint,n,feedback] of q.steps) {
        assert.ok(prompt && hint && feedback && Number.isFinite(n));
        assert.ok(matches((n*8)+'/8',n));
        assert.ok(matches(String(n).replace('.',',').replace('-','−'),n));
        assert.ok(!matches(String(n+0.000001),n));
      }
      const displayed = [q.prompt,q.solution,q.mistake[1],...q.methods.flat(),...q.steps.flat().filter(s=>typeof s==='string')];
      for (const text of displayed) assert.doesNotMatch(text,/undefined|NaN|Infinity|\d[.,]\d|\^|<\/?(?:sub|sup)>/);
      const root = q.solution.match(/(?:и x = |Значит, x = [^=.]+ = )(−?\d+(?:\/\d+)?)\./)[1];
      assert.ok(matches(root,q.answer),q.solution);
    }
  });
}

test('lPower reads the printed exponent, verifies the reciprocal, each step and the opposite-sign error',()=>{
  const signs = new Set();
  for (const q of variants('lPower')) {
    assert.match(q.prompt,/\d⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+ˣ[⁺⁻][⁰¹²³⁴⁵⁶⁷⁸⁹]+ = 1\/\d+\./);
    const [,base,a,b,den] = plain(q.prompt).match(/(\d)(-?\d+)x([+-]\d+) = 1\/(\d+)\./).map(Number);
    assert.ok(base>1 && den>1 && a!==0);
    signs.add(Math.sign(a));
    const exponent = x=>a*x+b;
    const roots = samples.filter(x=>near(base**exponent(x),1/den));
    assert.deepEqual(roots,[q.answer]);
    const power = exponent(q.answer);
    assert.ok(Number.isInteger(power) && power<0);
    assert.equal(base**(-power),den);
    assert.deepEqual(values(q),[power,a*q.answer,q.answer]);
    assert.equal(base**exponent(q.mistake[0]),den);
    assert.ok(q.mistake[1].includes('1/'+den));
    assert.ok(plain(q.solution).includes('1/'+den+' = '+base+power));
  }
  assert.equal(signs.size,2);
});

test('lLog uses the full argument for the strict domain and checks both legal and illegal wrong roots',()=>{
  const signs = new Set(), wrongAdmissible = new Set();
  for (const q of variants('lLog')) {
    assert.match(q.prompt,/log[₂₃₄]\(/);
    const [,base,a,b,p] = plain(q.prompt).replace(/\s/g,'').match(/log(\d+)\((-?\d+)x([+-]\d+)\)=(-?\d+)\./).map(Number);
    assert.ok(base>1 && a!==0);
    signs.add(Math.sign(a));
    const arg = x=>a*x+b;
    const roots = samples.filter(x=>arg(x)>0 && near(Math.log(arg(x))/Math.log(base),p));
    assert.deepEqual(roots,[q.answer]);
    const [bound,choice,value] = values(q);
    assert.equal(arg(bound),0);
    // A positive solution alone cannot disprove the proposed domain x > 0.
    assert.match(q.methods[1][0], /ОДЗ.*x > 0/u);
    assert.match(q.methods[1][1], /x = −1/u);
    assert.ok(arg(-1)>0 && q.answer!==-1 && !values(q).includes(-1));
    const options = plain(q.steps[1][0]).match(/-?\d+/g).map(Number);
    assert.equal(options.length,2);
    assert.deepEqual(options.filter(x=>arg(x)>0),[choice]);
    const domain = 'x '+(a>0?'>':'<')+' '+bound;
    assert.ok(plain(q.steps[1][3]).includes(domain));
    assert.ok(plain(q.solution).includes(domain));
    assert.deepEqual(values(q),[bound,choice,base**p,q.answer]);
    assert.equal(arg(q.answer),value);
    assert.equal(q.mistake[0],-q.answer);
    const bad = arg(q.mistake[0]);
    wrongAdmissible.add(bad>0);
    const wrongText = q.mistake[1].match(/аргумент равен (−?\d+(?:\/\d+)?)\./)[1];
    assert.ok(matches(wrongText,bad));
    assert.equal(q.mistake[1].includes('не определён'),bad<=0);
  }
  assert.equal(signs.size,2);
  assert.equal(wrongAdmissible.size,2);
});
