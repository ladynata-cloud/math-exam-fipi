'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const root=path.join(__dirname,'..','ege-profil','visual-steps');
global.lessons={};
global.compareNumberSets=require(path.join(root,'common.js')).compareNumberSets;
global.frac=(a,b)=>a+'/'+b;
global.matchMedia=()=>({matches:false});
const keys={
 13:['1;5;13','-8;-4;4','-5;-1;7','-7;1;5','-10;-2','11;19;23'],
 14:['7/4','7/6','41/28','12/5','120/17','420/29'],
 15:['[-2;1) U [3;+∞)','(-∞;-3) U (-1;4)','(-∞;-3] U [2;4)','[1/4;2) U [4;inf)','(0;1/9) U [1;27]','(0;1/8] U (1/4;2]'],
 16:['750','378','15','363','272','1296'],
 18:['{4}','(1;10)','{2} U (6;+∞)','{4} U (0;3]','(6;10)','(2;10] U {11}'],
 19:['5','7','7','16;3','21;4','17;2']
};
let count=0,states=0;
for(const [number,answers] of Object.entries(keys)){
 require(path.join(root,number+'.js'));
 const tasks=new Set();
 for(const [v,key] of answers.entries()){
  const t=lessons[number](v);
  tasks.add(t.task);
  assert.ok(t.steps.length>=4 && t.title && t.answer);
  const final=t.final;
  assert.ok(!final.choices);
  if(final.check)assert.ok(final.check(key),key);
  else assert.equal(final.a,key);
  for(const step of [...t.steps,final]){
   assert.ok(step.hint&&step.q&&step.why);
   if(step.check){
    assert.ok(step.check([step.a].flat()[0]),step.q);
    for(const bad of ['','?','NaN','123456789'])assert.ok(!step.check(bad),step.q);
   }
   if(step.choices){
    assert.ok(step.choices.includes(step.a));
    assert.equal(new Set(step.choices).size,step.choices.length);
   }
  }
  const c=t.control;
  for(let k=0;k<=t.steps.length;k++){
   const start=typeof c.start==='function'?c.start(k):c.start;
   assert.ok(start>=c.min&&start<=c.max);
   for(let x=c.min;x<=c.max;x+=c.step){
    const fig=t.draw(k,x);
    assert.match(fig,/<svg/);
    assert.doesNotMatch(fig,/NaN|Infinity|undefined|<script/i);
    states++;
   }
  }
  count+=t.steps.length;
 }
 assert.equal(tasks.size,6);
}
for(const [,file] of fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/(?:src|href)="([^"]+\.(?:css|js))"/g)){
 assert.ok(fs.existsSync(path.join(root,file)));
}
console.log('PROFILE_VISUAL_STEPS_OK',count,'steps,',states,'model states');

const check18=lessons[18](3).final.check;
for (const answer of ['(0; 3) ∪ {3} ∪ {4}', '{4;3} U (0;3)', '(0;2] U [2;3] U {4}', 'a ∈ {4} ∪ (0;9/3]', '{4} U (0;3] U {4}']) assert.ok(check18(answer),answer);
for (const answer of ['(0;3) U {4}', '[0;3] U {4}', '(0;3] U [3;4]', '(0;1) U (1;3] U {4}', '(0;3] U {40/0}', '(0;3] U {4.00000000000000001}', '(0;3] U {4 0}', '(0;3] U {4} U', 'x ∈ (0;3] U {4}']) assert.equal(check18(answer),false,answer);
const check15=lessons[15](0).final.check;
assert.ok(check15('x ∈ (3;inf) U {3} U [-4/2;1)'));
assert.ok(!check15('[-2;1] U [3;+∞)'));
assert.ok(!check15('[-2;1) U [3;+∞]'));
assert.ok(!check15('[-2;1) U [3;+∞) U {1}'));
assert.ok(lessons[15](5).final.check('(0;0,125] ∪ (0,25;2]'));
assert.equal(compareNumberSets('(2;+∞) U (-∞;+∞)','(2;+∞)','a'),false);
assert.ok(compareNumberSets('(-∞;1) U [1;∞)','(-∞;∞)','x'));
assert.equal(compareNumberSets('(+∞;-∞)','(-∞;∞)','x'),false);
console.log('EGE_EXACT_UNIONS_OK');

// The method question is outside the old numbered steps and their storage keys.
for (const n of Object.keys(keys)) for (let v=0; v<6; v++) {
 const lesson=lessons[n](v), m=lesson.method;
 assert.ok(m.q && m.hint && m.why && m.a);
 const distractors=Object.keys(m.mistakes);
 assert.equal(new Set([m.a,...distractors]).size,3);
 assert.ok(distractors.every(s=>m.mistakes[s].length>25));
 if (n==='15') {
   const row=lesson.steps.find(s=>s.probe);
   // Each of the four wrong signs selects an interior point of its own interval.
   const bounds=[[-2,1,3],[-3,-1,4],[-3,2,4],[-2,1,2],[-2,0,3],[-1,2,3]][v];
   const edges=[-Infinity,...bounds,Infinity];
   for(let j=0;j<4;j++){
     const answer=[...'-+-+'];answer[j]=answer[j]==='+'?'-':'+';
     const x=row.probe(answer.join(''));
     assert.ok(edges[j]<x && x<edges[j+1]);
     assert.ok(row.diagnose(answer.join('')).includes((j+1)+'-й знак'));
   }
 }
}
assert.match(lessons[15](0).final.diagnose('[-2;1] U [3;inf)'),/знаменатель/);
assert.match(lessons[15](5).final.diagnose('[-1;2) U [3;inf)'),/ответ для t/);
assert.match(lessons[15](5).final.diagnose('[0;1\/8] U (1\/4;2]'),/логарифм нуля/);
assert.match(lessons[15](4).final.diagnose('(0;1\/9) U (1;27]'),/числитель/);
assert.match(lessons[15](1).final.diagnose('(-inf;-3) U [-1;4)'),/числитель/);
assert.ok(lessons[13](0).final.check('13π/6; π/6; 5*pi/6'));
for(const bad of ['1;5;1*3','1;5π/6;13','1;5;13*','1;5;1e1','π/6;5π/6;1300000000000000001π/600000000000000000']){
 assert.ok(!lessons[13](0).final.check(bad),bad);
}
const {equalStepNumbers}=require(path.join(root,'common.js'));
assert.ok(equalStepNumbers('−2 / 4','−0,5'));
for(const bad of ['0,5000000000000000001','0.5 0','0,5/1','5e-1','1/0']){
 assert.ok(!equalStepNumbers(bad,'1/2'),bad);
}
console.log('EGE_METHODS_AND_DIAGNOSTICS_OK 36 methods, 24 sign probes');
assert.ok(!lessons[13](0).final.check('1,5;13'));
assert.ok(!lessons[13](1).final.check('-8;-4,4'));
assert.ok(!lessons[13](3).steps[0].check('-5,2'));
assert.ok(lessons[14](0).final.check('+7/4'));
assert.ok(lessons[14](0).final.check('700000000/400000000'));
assert.ok(!lessons[14](0).final.check('1,7500000000000001'));
