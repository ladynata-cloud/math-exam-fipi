'use strict';
// Exercise the same planner and generators as the site, with a reproducible draw.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({Math:Object.create(Math)});
context.window=context;
const load=file=>vm.runInContext(fs.readFileSync(__dirname+'/'+file,'utf8'),context,{filename:file});
for (const file of ['data.js','math.js','series/core.js']) load(file);
for (const file of ['search.js','proof.js','logic.js','divisibility.js','fractions.js','decimal.js',
  ...fs.readdirSync(__dirname+'/series').filter(name=>/^solo-.*\.js$/.test(name)), 'plan.js']) load('series/'+file);
const L=context.P5Lab;
const random=L.rng(20261217);
context.Math.random=()=>random(0,2147483646)/2147483647;
const clone=x=>JSON.parse(JSON.stringify(x));
const today=L.day(), item=(level,seed,solo=false)=>({id:'p10',level,seed,solo});
const solution=s=>s.kind==='set'?s.answer.join(' '):s.answer;
const fill=x=>{x.answers=L.task(x).steps.map(solution);x.submittedDay=today;};

{
  const stats={};
  L.struggle(stats,item(2),99);
  L.struggle(stats,item(2),99);
  assert.equal(stats.p10.total,0,'requesting help does not invent a finished task');
  assert.equal(L.progress(clone(stats),100).p10.due,100);
  L.record(stats,item(2),true,100);
  assert.equal(stats.p10.total,1);
  for (const [current,next] of [[100,101],[101,103],[103,107],[107,114],[114,0]]) {
    L.record(stats,item(2),true,current);
    assert.equal(stats.p10.due,next);
  }
  assert.equal(stats.p10.round,4);
  assert(!L.mastered(stats.p10),'three successes only on consolidation are insufficient');
  L.record(stats,item(4),true,115);
  assert(L.mastered(stats.p10));
  assert.equal(stats.p10.due,116,'higher difficulty deserves new follow-up');
  L.struggle(stats,item(4),115);
  assert(!L.mastered(stats.p10),'a struggle before completion breaks the streak');
  assert.equal(stats.p10.round,0);
  L.record(stats,item(4),false,115);
  assert.equal(stats.p10.due,116);
}
{
  const stats={};
  for (const [current,next] of [[100,101],[120,122],[122,126],[126,133],[140,0]]) {
    L.record(stats,item(3),true,current);
    assert.equal(stats.p10.due,next,'late reviews still leave a full interval');
  }
  const other={};
  for (const level of [3,1,2,1,2]) L.record(other,item(level),true,100);
  assert(!L.mastered(other.p10),'base items cannot bridge a streak');
  const repeated={};
  for(let n=0;n<3;n++) L.record(repeated,item(3,100),true,100);
  assert(!L.mastered(repeated.p10),'a single task repeated three times cannot establish mastery');
  const invalid=L.progress({p10:{total:3,independent:3,applied:'false',streak:3,round:4}});
  assert(!L.mastered(invalid.p10));
  assert.equal(invalid.p10.round,0);
}
{
  const stats={};
  L.struggle(stats,item(3,2,true),today-1);
  const queued=L.plan('review',L.progress(clone(stats)));
  assert(queued.items[0].solo);
  assert.equal(queued.items[0].id,'p10');
  L.record(stats,queued.items[0],true,today);
  assert.equal(stats.p10.solo.total,1);
  assert.equal(stats.p10.solo.independent,1);
  assert(stats.p10.solo.lastOK);
  assert.equal(stats.p10.solo.due,today+1);
  assert.deepEqual(clone(L.progress(clone(stats))),clone(stats));
  L.record(stats,item(3),true,today+1);
  assert.equal(stats.p10.solo.due,today+1,'guided steps cannot close a solo review');
  L.record(stats,item(3,2,true),false,today+1);
  assert(!stats.p10.solo.lastOK);
  assert.equal(stats.p10.solo.total,2);
  assert.equal(stats.p10.solo.independent,1);
  assert.equal(stats.p10.solo.due,today+2);
}
{
  const stats={};
  for (const id of L.ids.slice(0,8)) L.record(stats,{id,level:3},true,today-1);
  const review=L.plan('review',stats,[],'p08');
  assert.equal(review.items.length,6);
  assert.equal(review.items[0].id,'p08','a topic-level invitation starts with that topic');
  assert.equal(new Set(review.items.map(x=>x.id)).size,6);
  assert(L.restore(clone(review)));
  const mix=L.plan('mix',stats);
  assert.equal(new Set(mix.items.map(x=>L.topics.find(t=>t.id===x.id).chapter)).size,4);
  assert(L.restore(clone(mix)));
  const plus=L.plan('plus',stats);
  assert(L.restore(clone(plus)));
  plus.items[1].level=1;
  assert(!L.restore(clone(plus)));
  for (const path of ['solo/p44','p99/4','p01/0','chapter/5','mix/3','plus/1','solo/p06/1']) {
    assert.equal(L.plan(path,stats),null,path);
  }
}
{
  const run=L.plan('p10/4',{});
  Object.assign(run,{started:Date.now()-50,updated:Date.now()-20});
  const x=run.items[0];
  x.seed=1;
  x.draft='8';x.lastError='8';x.wrong=['8'];x.scaffolded=true;x.scratch='2100';
  x.note='Сначала снять фишку.';x.hintSteps=[0];x.revealSteps=[0];
  const loaded=L.restore(clone(run));
  assert(loaded);
  assert.equal(loaded.updated,run.updated);
  assert.equal(loaded.started,run.started);
  assert.equal(loaded.items[0].scratch,x.scratch);
  assert.equal(loaded.items[0].lastError,'8');
  assert.equal(loaded.items[0].note,x.note);
  assert(loaded.items[0].help && loaded.items[0].scaffolded);
  assert.deepEqual(clone(loaded.items[0].hintSteps),[0]);
  assert.deepEqual(clone(loaded.items[0].revealSteps),[0]);
  x.scratch='210a';
  assert.equal(L.restore(clone(run)).items[0].scratch,undefined);
  x.scratch='2'.repeat(81);
  assert.equal(L.restore(clone(run)).items[0].scratch,undefined);
  const first=L.task(x).steps;
  const index=first.findIndex(s=>s.kind==='order');
  assert(index>=0);
  x.answers=first.slice(0,index).map(solution);
  x.draft=first[index].answer.slice().reverse();
  x.lastError=x.wrong[index]=x.draft;
  const y=L.restore(run).items[0];
  y.draft.reverse();
  assert.notDeepEqual(clone(y.draft),clone(y.wrong[index]),'first error is a snapshot');
  fill(x);
  assert(!L.correct(L.restore(run).items[0]));
}
{
  for(const id of L.ids) {
    const route='solo/'+id;
    const one=L.plan(route,{});
    assert.equal(one.items.length,1);
    const x=one.items[0];
    assert(x.solo && x.id===id && x.level===3);
    assert.equal(L.task(x).steps.length,1);
    fill(x);
    const restored=L.restore(clone(one));
    assert(restored && L.correct(restored.items[0]),id);
    assert.equal(restored.items[0].submittedDay,today);
    assert.notEqual(L.signature(x),L.signature(L.plan(route,{},[x]).items[0]),route+' next task');
  }
  for(let n=1;n<=4;n++) {
    const exam=L.plan('chapter/'+n,{});
    assert(exam.items.every(x=>x.solo && x.level===3));
    assert.equal(exam.items.length,L.topics.filter(t=>t.chapter===L.chapters[n-1]).length);
    assert(L.restore(clone(exam)));
    for(const bad of [{hintSteps:[0]},{scaffolded:true},{reveal:true},{level:1},{solo:false}]){
      const forged=clone(exam);
      Object.assign(forged.items[0],bad);
      assert(!L.restore(forged),'chapter mode requires a whole unaided task');
    }
    const legacy=clone(exam);
    legacy.items.forEach((x,i)=>{delete x.solo;x.level=i%2+2;});
    fill(legacy.items[0]);
    assert(L.restore(legacy),'keep partially answered older guided tests');
    legacy.items[0].level=1;
    assert(!L.restore(legacy));
    exam.items.forEach(fill);
    assert(L.restore(clone(exam)).items.every(L.correct));
  }
}
console.log('PETERSON5_PLAN_OK');
