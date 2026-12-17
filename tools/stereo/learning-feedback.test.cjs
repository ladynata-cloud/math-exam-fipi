'use strict';
const assert=require('node:assert/strict');
const course=require('../../stereo-course/data/course.json');
const tasks=require('../../stereo-course/assets/tasks.js');
const answer=require('../../stereo-course/assets/answer.js');
const investigations=require('../../stereo-course/assets/investigations.js');
const early=require('../../stereo-course/textbook/assets/early-practice.js');
const data=require('../../stereo-course/textbook/assets/early-practice-data.js');
const engine=require('../../stereo-course/textbook/assets/engine.js');

for(const [input,expected] of [['3√2',3*Math.sqrt(2)],['4π·3²',36*Math.PI],['1 1/2',1.5],['√(4+5)',3],['2(3+1)',8],['0','ни одной'],['1','одна'],['∅','пустое']])assert.ok(answer.equal(input,expected),input);
for(const text of ['1 2','(1/0)^0','√(-4)^0','0^-1','1/','2√'])assert.equal(answer.inspect(text,12).kind,'invalid',text);

const points=course.units.flatMap(u=>u.points);
assert.deepEqual(points,Array.from({length:99},(_,i)=>i+1));
assert.equal(new Set(Object.values(investigations.experiments)).size,39);
for(const u of course.units){
 assert.ok(investigations.experiments[u.id]?.length>40,u.id);
 for(const version of [1,2])for(let seed=0;seed<24;seed++){
  const t=tasks.make(u.task,seed,version,u.id);
  for(let step=-1;step<t.steps.length;step++){
   const note=tasks.advice(u.task,seed,t,'-999',step);
   assert.ok(note.length>20&&!/undefined|NaN/.test(note),[u.id,step,seed,note]);
  }
 }
}
function diagnosis(kind,seed,input,version=1){
 return tasks.advice(kind,seed,tasks.make(kind,seed,version),input);
}
assert.match(diagnosis('projection',0,'36'),/квадрат/);
assert.match(diagnosis('cavalieri',0,'36'),/боковое ребро/);
assert.match(diagnosis('frustum',2,'27/64',2),/отсечённой/);
assert.match(diagnosis('cylinder-volume',0,'48π'),/диаметр/);
assert.match(diagnosis('dihedral',1,'4/3',2),/котангенс/);

const bank=[...Object.values(data.topics).flatMap(t=>t.tasks),...Object.values(data.supplements)];
const pairs=[];
for(const task of bank){
 for(const [first,vertex,last,after=0] of task.marks||[]){
  const {points}=early.sceneFor(task.scene);
  const ray=name=>points[name].map((x,i)=>x-points[vertex][i]);
  const a=ray(first),b=ray(last);
  assert(Math.hypot(...a)>0&&Math.hypot(...b)>0);
  assert(Math.abs(a.reduce((sum,x,i)=>sum+x*b[i],0))<1e-10,task.title);
  assert(after>=0&&after<=task.steps.length);
 }
 for(const [index,step] of task.steps.entries()){
  for(const [keys,note] of Object.entries(step.mistakes||{}))for(const input of keys.split('|')){
   assert.equal(early.classify(step,input,engine).status,'wrong',task.title+' '+input);
   assert.equal(early.retryAdvice(task,index,input,engine),note,task.title+' '+input);
   pairs.push(input);
  }
 }
}
assert.match(early.retryAdvice(data.topics[14].tasks[2],0,'MQ',engine),/диагональ/);
assert.match(early.retryAdvice(data.topics[22].tasks[0],2,'C₁B',engine),/началом/);
assert.equal(early.classify(data.topics[7].tasks[0].steps[0],'(ВСА)',engine).status,'correct');
assert.equal(early.classify(data.topics[22].tasks[0].steps[2],'C₁B',engine).status,'wrong');
assert.equal(early.classify(data.supplements['ex-main-0172'].steps[0],'12 см',engine).status,'correct');
assert.equal(early.classify(data.supplements['ex-main-0172'].steps[0],'12 м',engine).status,'invalid');
console.log('Atanasyan feedback checks passed:',course.units.length,'workshop topics,',bank.length,'guided exercises,',pairs.length,'specific mistakes');
