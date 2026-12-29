'use strict';
const assert=require("node:assert/strict"), fs=require('node:fs'), vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const rel='trainers/oge-basics/percentages/percent-of-number-and-whole.html';
const file=path.join(root,rel);
const html=fs.readFileSync(file,'utf-8'), code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const driver=code.replace("document.addEventListener('DOMContentLoaded',boot);","Object.assign(window,{buildCheck,makeTask,taskWhole,priceBeforeRise,LESSONS,diagnose,norm,parseNum,right})");
let seed=1129;
const env={window:{},Math:Object.assign(Object.create(Math),{random:()=>((seed=(1664525*seed+1013904223)>>>0)/2**32)})};
vm.runInNewContext(driver,env);
const {buildCheck,makeTask,taskWhole,priceBeforeRise,LESSONS,diagnose,norm,parseNum,right}=env.window;
const logs={},rise=new Set(),same=new Set();
function validate(t,skill){
 const prompt=t.prompt.replace(/<[^>]*>/g,''),digits=prompt.match(/\d+/g).map(Number);
 const [x,y]=digits;
 let answer;
 if(skill==='part'){
   if(prompt.startsWith('Найдите'))answer=x*y/100;
   else if(prompt.startsWith('Товар')||prompt.startsWith('В городе'))answer=x*y/100;
   else throw new Error(prompt);
 }else if(skill==='whole'){
   if(prompt.startsWith('После повышения')){answer=100*y/(100+x);rise.add(prompt)}
   else if(prompt.startsWith('Сегодня книга')){answer=x; same.add(prompt)}
   else if(prompt.startsWith('Известно'))answer=100*x/y;
   else if(prompt.startsWith('Скидка')||prompt.match(/^\d+%/))answer=100*y/x;
   else throw new Error(prompt)
 }else if(skill==='percent'){
   if(prompt.startsWith('В зале'))answer=100*y/x;
   else if(prompt.startsWith('Сколько')||prompt.startsWith('Число'))answer=100*x/y;
   else throw new Error(prompt);
 }else throw new Error(skill);
 assert.ok(Number.isFinite(t.answer)&&Math.abs(answer-t.answer)<1e-8,JSON.stringify(t));
 const formatted=String(t.answer).replace('.',',');
 assert.ok(t.solution.includes('<b>'+formatted),t.solution);
 assert.ok(right(t,parseNum(formatted+(t.unit||''))));
 assert.equal(diagnose(t,answer),null);
 assert.ok(t.hint1&&t.hint2&&t.hint1!==t.hint2);
 assert.ok(!/(undefined|NaN|Infinity|null|всегда больше)/i.test(JSON.stringify(t)));
 const seen=new Set();
 t.traps.forEach(z=>{assert.ok(Number.isFinite(z.v)&&z.v!==t.answer&&!seen.has(z.v));seen.add(z.v);assert.equal(diagnose(t,z.v),z.msg)});
 logs[skill]=(logs[skill]||0)+1;
}
assert.deepEqual(Array.from(LESSONS,l=>l.question().answer),[1,700,45,400,30]);
for(const [i,l] of LESSONS.entries()){
 const t=norm(l.question());
 if(i>=2)assert.ok(!l.html.includes('<b>'+t.answer+'</b>'));
 for(const z of t.traps||[]){assert.ok(z.v!==t.answer&&z.msg===diagnose(t,z.v));}
}
for(const skill of ['whole','part','percent'])for(let i=0;i<12000;i++)validate(norm(makeTask(skill)),skill);
assert.equal(rise.size,70);assert.equal(same.size,7);
for(let i=0;i<5000;i++){
 const check=buildCheck();assert.equal(check.length,6);
 assert.equal(check.filter(t=>t.skill==='whole'&&t.prompt.startsWith('После повышения')).length,1);
 assert.equal(check.filter(t=>t.skill==='whole'&&!t.prompt.startsWith('После повышения')&&!t.prompt.startsWith('Сегодня книга')).length,1);
 assert.equal(new Set(check.map(t=>t.prompt)).size,check.length);
 for(const t of check) validate(t,t.skill);
}
const e=norm(priceBeforeRise(100,10));
assert.equal(e.answer,100);assert.ok(diagnose(e,99).includes('снизить новую цену на 10%'));
assert.ok(e.solution.includes('100% + 10% = 110%'));
console.log('PASS',logs,'70 price-rise forms and 7 same-price forms, 5 lesson items, 5000 varied six-question exams');
const {restorePercentPartScript,restoreHistoricalBytes}=require('./oge-book-corrections.cjs');
const old=restorePercentPartScript(code);
assert.ok(old.includes('Целое всегда больше'));
for(const [before,after] of [['answer:45','answer:90'],['20%','50%'],['priceBeforeRise','unexpectedEdit']]){
  assert.ok(code.includes(before));
  assert.throws(()=>restorePercentPartScript(code.replace(before,after)),assert.AssertionError);
}
assert.throws(()=>restoreHistoricalBytes(rel,html.replace('short-bar','changed-bar')),assert.AssertionError);
