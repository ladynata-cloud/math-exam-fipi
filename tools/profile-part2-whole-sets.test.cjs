'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../ege-profil/part-two/state.js');
const lessons=['algebra','models'].flatMap(n=>require('../ege-profil/part-two/content-'+n+'.js'));
const lesson=id=>lessons.find(l=>l.id===id);
const field=(id,index=3)=>api.independentSet(lesson(id).tasks[index])[0];

// Independent answers in different notation from the generated keys.
const expected={
 'p16-repeated-root':['(-∞;-4] U {-1} U (1;∞)','x > 7 или x ≤ 2 или x = 4','(6;+inf) ∪ {2} ∪ (-inf;-3]'],
 'p16-exponential-interval':['-1≤x≤2','1 >= x >= -2','[-1;0) ∪ [0;1]'],
 'p16-fixed-log':['x<-1','7<x','x<-4'],
 'p16-variable-base':['x>3','x>0','нет решений'],
 'p16-radical-inequality':['x>5','x>=4','x>8'],
 'p16-cancelled-hole':['x ≤ 3 и x ≠ 0','x<-2','x<=1'],
 'param-linear':['a>-5 и a≠5','(-6;∞) ∖ {6}','-7<a<7 или a>7'],
 'param-hole':['a>5, a!=10','(12;∞) U (6;12)','а ∈ (7;14) ∪ (14;∞)'],
 'param-tangent':['±10','a=12 или a=-12','{14;−14}'],
 'param-system':['-6','a = -7','{-8}'],
 'param-positive-roots':['a>5','6<а','а > 7'],
 'param-modules':['a>10','a>12','a>14']
};
test('all 36 independent tasks check full sets, with neutral prompts and unchanged lesson data',()=>{
 const original=JSON.stringify(lessons);
 assert.equal(Object.keys(expected).length,12);
 for(const [id,answers] of Object.entries(expected)){
  const tasks=lesson(id).tasks.slice(3);
  assert.equal(tasks.length,answers.length);
  tasks.forEach((task,i)=>{
   const fields=api.independentSet(task),current=fields[0];
   assert.equal(current.answerFormat,'complete-set');
   assert.equal(fields.length,['param-system','param-modules'].includes(id)?2:1);
   if(fields.length===2)assert.deepEqual(fields[1],task.final[1]);
   assert.doesNotMatch(current.prompt,/ответ|введите|запишите|промежут|исключите|луч|отрезок/i);
   assert(api.recognize(current,answers[i]).recognized,task.id+' '+answers[i]);
   assert(api.openAnswer(current,answers[i]).correct,task.id+' '+answers[i]);
   assert(api.openAnswer(current,current.answers[0]).correct,task.id);
   assert(!api.openAnswer(current,'99999').correct);
  });
 }
 assert.equal(JSON.stringify(lessons),original);
});
test('endpoint inclusions, isolated points, strict holes and rational precision affect correctness',()=>{
 for(const [id,answers] of Object.entries({
  'param-linear':['-5;5','a>-5','a>=-5 и a!=5','(-5;5] ∪ (5;∞)','(-5;5) ∪ [5;∞)','a > -5 и a ≠ 5,00000000000000001'],
  'p16-repeated-root':['(-∞;-4] ∪ (1;+∞)','(-∞;-4] ∪ {-1} ∪ [1;+∞)'],
  'p16-exponential-interval':['-1;2','-1<x≤2','-1≤x<2','[-1;2,000000000000001]'],
  'param-tangent':['10','-10','[-10;10]','{-10;0;10}'],
  'param-hole':['(5;10)','a>5','[5;10) ∪ (10;∞)']
 }))for(const input of answers){
  const result=api.openAnswer(field(id),input);
  assert(result.recognized&&!result.correct,id+' '+input);
 }
 assert(api.openAnswer(field('param-linear'),'a > -10/2 и a != 15/3').correct);
 assert(api.openAnswer(field('p16-repeated-root'),'(-∞;-4) ∪ {-4;-1} ∪ (1;∞)').correct);
});
test('unreadable strings stay outside grading, meaningful wrong answers count',()=>{
 const f=field('param-linear');
 for(const input of ['','a>','(5;∞]','a>1/0','a>-5 и a≠','ноль','a>0 ∪','1 5','(4;2)','[1;2','x>3','-'.repeat(700)]){
  assert(!api.recognize(f,input).recognized,input);
  assert(!api.openAnswer(f,input).recognized,input);
 }
 for(const input of ['∅','ℝ','-1','a<2'])assert(api.recognize(f,input).recognized,input);
});
test('graph help isolates the boundary or the excluded parameter in a whole answer',()=>{
 const task=lesson('param-hole').tasks[3];
 for(const [input,errors] of [['a>4, a!=9',[1,2]],['a > 5, a != 9',[2]],['(4;10) ∪ (10;∞)',[1]],['a > 5 и a ≠ 10',[]]])
  assert.deepEqual(api.holeMistakes(task,input),errors,input);
});
test('old guided answers and credits survive, and an extra question is stored and checked separately',async()=>{
 const db=new Map(),storage={getItem:key=>db.get(key),setItem:(key,value)=>db.set(key,value)};
 const store=api.create(storage);
 const options={kind:'final',mode:'independent',independentEligible:true,saveFinalDraft:true};
 const legacy=lesson('param-linear').tasks[3].id;
 await store.attempt(legacy,{...options,answers:['-5','5'],correct:true});
 await store.attempt(legacy,{...options,openFinal:true,answers:['a>-5'],correct:false});
 const saved=api.create(storage).read(legacy);
 assert.deepEqual(saved.drafts.final,['-5','5']);
 assert.equal(saved.drafts.openFinal,'a>-5');
 assert(saved.independent&&saved.completed);
 const id=lesson('param-modules').tasks[3].id;
 await store.attempt(id,{...options,openFinal:true,answers:['a>10','2'],correct:false});
 for(let i=0;i<2;i++)await store.attempt(id,{...options,openFinal:true,answers:['a>10','∞'],correct:true});
 const restored=api.create(storage).read(id);
 assert.deepEqual(restored.drafts.final,['','∞']);
 assert.equal(restored.drafts.openFinal,'a>10');
 assert.equal(restored.attemptCount,2);
 assert.equal(restored.wrong,1);
 assert(restored.independent);
});
