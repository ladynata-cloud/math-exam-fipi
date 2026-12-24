'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const bank = require('../ege-profil/rehearsal/parameters.js');

const checks = {
  rationalParam([k,b,excluded,zero], answer, wrong) {
    assert.equal(zero,0);
    assert.ok(k>0);
    // The unique candidate is admissible on either side of the forbidden
    // parameter. At the forbidden parameter it makes the denominator zero.
    for (const a of [answer-1,answer,answer+1,wrong]) {
      const x = (a-b)/k;
      assert.equal(x===excluded,a===answer);
      if (x!==excluded) assert.ok(Math.abs((k*x+b-a)/(x-excluded))<1e-10);
    }
    assert.equal(wrong,excluded);
    return [excluded,answer];
  },
  radicalParam([shift,offset,bound], answer, wrong) {
    // Check in the original equation. At the boundary the nonnegative
    // right-hand side is necessary and sufficient by strict monotonicity.
    assert.ok(bound>shift);
    const side=answer-offset;
    assert.ok(side>0);
    assert.equal(side**2+shift,bound);
    assert.equal(Math.sqrt(bound-shift),side);
    assert.equal(wrong-offset,-side);
    assert.ok((wrong-offset)**2+shift===bound && wrong-offset<0);
    return [side**2,side,answer];
  },
  graphParam([b,a], answer, wrong) {
    // All nonnegative candidate squares in these examples are perfect
    // squares. Thus scanning integral x within this bound is exhaustive.
    assert.ok(a>0 && b>0);
    for (const z of [a+b,b-a]) assert.ok(z<0 || Number.isInteger(Math.sqrt(z)));
    const roots=[];
    for (let x=-(a+b);x<=a+b;x++) if (Math.abs(x*x-b)===a) roots.push(x);
    assert.equal(roots.length,answer);
    assert.equal(roots.includes(0),a===b);
    assert.equal(wrong,roots.length===4?2:4);
    return [a+b,b-a,roots.length];
  }
};

for (const [id,check] of Object.entries(checks)) {
  test(`Параметры, ${id} — все три условия, границы и типичные ошибки`, ()=>{
    const variants=[0,1,2].map(i=>bank[id](i));
    assert.equal(new Set(variants.map(t=>t.prompt)).size,3);
    assert.equal(new Set(variants.map(t=>t.answer)).size,3);
    for (const t of variants) {
      const data=t.prompt.match(/\d+/g).map(Number);
      const expected=check(data,t.answer,t.mistake[0]);
      assert.ok(Number.isFinite(t.answer));
      assert.notEqual(t.answer,t.mistake[0]);
      assert.equal(t.unit,'');
      assert.equal(t.methods.length,3);
      assert.equal(t.steps.at(-1)[2],t.answer);
      assert.deepEqual(t.steps.map(s=>s[2]),expected);
      for (const method of t.methods) assert.equal(method.length,2);
      for (const s of t.steps) assert.equal(s.length,4);
      for (const text of [t.title,t.prompt,t.solution,t.mistake[1],
        ...t.methods.flat(),...t.steps.flatMap(([q,h,,why])=>[q,h,why])]) {
        assert.ok(text.trim());
        assert.doesNotMatch(text,/undefined|NaN|Infinity/);
      }
    }
  });
}
