'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const M=require('../school/math.js');
require('../school/vilenkin6-math.js').install(M);
const keys=['mixed-convert','mixed-add','mixed-subtract','mixed-borrow','whole-minus-fraction','fraction-lcd','fraction-compare','fraction-add','fraction-subtract','fraction-decimal','fraction-brackets','fraction-times-int','fraction-multiply','fraction-cancel','mixed-multiply','fraction-area','fraction-divide-int','fraction-divide','mixed-divide','fraction-unit-rate','fraction-bar','fraction-order','negative-fractions','negative-fraction-add','mixed-sign-fractions','subtract-fractions','multiply-fractions','divide-fractions','review-fractions'];
const gcd=(x,y)=>y?gcd(y,x%y):Math.abs(x);
test('Vilenkin 6: exact arithmetic, regrouping phases and draft size',()=>{
 let borrowed=0,carried=0,small=0;
 for(const key of keys)for(let seed=0;seed<100;seed++){
  const t=M.generate('v6f-'+key,seed);
  const fields=p=>[p.prompt,p.answer,p.answerFormat||'',p.alternatives||[],p.unit||''];
  assert.ok(JSON.stringify([fields(t),t.steps.map(fields),t.model||null]).length<=4096,key+' draft signature');
  assert.ok(t.steps.length<=50,key+' draft steps');
  for(const s of t.steps){
   const f=s.factorWork;
   if(f?.phase==='build')assert.equal(s.answer,f.x*f.y/gcd(f.x,f.y),key+' LCM');
   if(f?.phase==='match')assert.equal(s.answer,gcd(f.x,f.y),key+' GCD');
   const a=Array.isArray(s.answer)?s.answer.join(s.answerFormat==='prime-factors'?'·':';'):typeof s.answer==='object'?M.fmt(s.answer):String(s.answer);
   assert.ok(M.accepts(a,s),key+' '+s.prompt);
  }
  const w=t.steps.find(s=>s.mixedWork)?.mixedWork;
  if(!w)continue;
  const {whole,other,den,un,wn,minus}=w;
  const exact=M.q((whole+(minus?-other:other))*den+un+(minus?-wn:wn),den);
  assert.deepEqual(t.answer,exact,key+' exact answer');
  if(key==='mixed-borrow')assert.ok(w.borrow);
  if(key==='mixed-subtract')assert.ok(!w.borrow);
  const phase=(name,expected)=>assert.equal(t.steps.find(s=>s.mixedWork?.phase===name)?.answer,expected,key+' '+name);
  if(w.borrow){borrowed++;phase('borrow-whole',whole-1);phase('borrow-unit',den);phase('borrow-fraction',un+den);}
  if(w.carry){carried++;phase('carry-unit',1);phase('carry-whole',whole+other+1);phase('carry-fraction',un+wn-den);}
  if(exact.n<exact.d)small++;
 }
 assert.ok(borrowed>0&&carried>0&&small>0);
});

test('equal fractional parts leave an integer, both before and after finding the LCM', () => {
 const cases = [M.generate('v6f-mixed-subtract', 0), M.generate('v6f-mixed-subtract', 5)];
 for (const [i, task] of cases.entries()) {
  const work = task.steps.find(step => step.mixedWork).mixedWork;
  assert.equal(work.un, work.wn);
  assert.equal(work.borrow, false);
  assert.equal(task.answer.d, 1);
  assert.equal(task.answer.n, work.whole - work.other);
  assert.equal(task.steps.find(step => step.mixedWork?.phase === 'fraction-result').answer, 0);
  assert.ok(!task.steps.some(step => step.mixedWork?.phase.startsWith('borrow-')));
  assert.equal(task.steps.some(step => step.factorWork?.phase === 'build'), i === 1);
 }
});
