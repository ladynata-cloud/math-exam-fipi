'use strict';
// Run with node tools/geometry-lesson-transfer.test.cjs. Includes older offline replays.
const assert=require('node:assert/strict');
const topics={
 merzlyak:{
  7:['cevian-kind',['медиана','высота','биссектриса','медиана']],
  9:['base-angles',[40,46,50,55]],
  10:['opposite-sides',[9,10,11,12]]
 },
 pogorelov:{
  1:['line-axiom',[3,1,'нет',1]],
  23:['iso-base',['AB','C','AB','C']],
  24:['converse-choice',['да','нет','да','нет']],
  25:['cevian-test',[3,2,1,1]]
 }
};
function diagram(t){
 assert.match(t.meta.topicSvg,/^<svg .*role="img".*<\/svg>$/);
 assert.doesNotMatch(t.meta.topicSvg,/undefined|NaN|Infinity/);
}
let checked=0;
for(const [author,cases] of Object.entries(topics)){
 const root='../geometry-'+author;
 global.GeoTasks=require(root+'/assets/tasks.js');
 const T=require(root+'/assets/extra-tasks.js');
 const S=require(root+'/assets/store.js');
 const units=require(root+'/data/course.json').units;
 for(const [suffix,[kind,answers]] of Object.entries(cases)){
  const id=author+'-base-7-'+suffix;
  assert.equal(units.find(u=>u.id===id).calc,kind);
  const old=S.validate({version:1,units:{[id]:{written:'черновик',independent:3}}},[id]).units[id];
  const archive=old.previousContent||old.previousEdition;
  assert.equal(old.independent,0);
  assert.equal(archive.independent,3);
  assert.equal(archive.written,'черновик');
  assert.deepEqual(answers.map((_,n)=>T.task(kind,n).answer),answers);
  for(let n=0;n<144;n++){
   const t=T.task(kind,n);
   diagram(t);
   assert.doesNotMatch(t.question,/периметр/i);
   assert.notEqual(t.question,T.task(kind,n+1).question);
   assert.equal(T.task(kind,n,true).question,t.question);
   assert.notEqual(T.checkTask(t,'8').status,'correct');
   assert.equal(T.checkTask(t,T.format(t.answer)).status,'correct');
   assert.equal(t.steps.at(-1).answer,t.answer);
   t.steps.forEach((s,i)=>{
    assert.equal(T.checkTask(t,T.format(s.answer),i).status,'correct');
    assert.ok(s.reason&&s.hint);
    assert.notEqual(s.hint,s.reason);
    if(i===0){
     const miss=s.answer==='да'?'нет':s.answer==='нет'?'да':'99';
     assert.equal(T.practiceAdvice(kind,t,miss,i)?.message,s.hint);
    }
   });
   const wrong=t.answer==='да'?'нет':t.answer==='нет'?'да':'99';
   assert.equal(T.checkTask(t,wrong).status,'wrong');
   assert.ok(T.practiceAdvice(kind,t,wrong)?.message);
   checked++;
  }
 }
 if(author==='pogorelov'){
  const G=require(root+'/assets/geometry.js');
  const first=units.find(u=>u.id==='pogorelov-base-7-1');
  const board=new G.Board(G.scene(first.figure));
  assert.equal(first.proof,'line-uniqueness');
  assert.deepEqual(board.points.map(p=>p.id),['A','B']);
  assert.equal(board.goal(first.goal).ok,false);
  for(const tool of ['segment','midpoint']){
   board.make(tool,['A','B']);
   assert.equal(board.goal(first.goal).ok,false);
  }
  board.make('line',['B','A']);
  assert.equal(board.goal(first.goal).ok,true);
  board.point('B').x=board.point('A').x;
  board.update();
  assert.equal(board.goal(first.goal).ok,false);
  for(const name of ['BA','АВ','ва'])assert.equal(T.checkTask(T.task('iso-base',2),name).status,'correct');
  continue;
 }
 for(const [kind,mode] of [['similarity-aa',2],['similarity-sas-sss',3]]){
  for(let seed=mode;seed<144;seed+=4){
   const t=T.task(kind,seed);
   diagram(t);
   assert.ok(t.steps.every(step=>step.hint&&step.hint!==step.reason));
   for(const step of [null,2]){
    assert.match((step===null?t:t.steps[step]).question,/точно не подобны.*возможны оба случая/);
    for(const answer of ['недостаточно данных','Данных недостаточно'])assert.equal(T.checkTask(t,answer,step).status,'correct');
    const codes=['нет','да'].map(a=>{
     assert.equal(T.checkTask(t,a,step).status,'wrong');
     return T.practiceAdvice(kind,t,a,step).code;
    });
    assert.notEqual(...codes);
   }
   assert.equal(T.fingerprint(t),T.fingerprint({question:t.meta.oldQuestion,answer:t.answer}));
   checked++;
  }
 }
}
console.log('Geometry topic, drawing, feedback, replay and migration checks passed:',checked);
