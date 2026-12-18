'use strict';
// The live editor and a restored JSON file represent default values differently.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const storage=new Map(), warning={hidden:true};
const context=vm.createContext({
  document:{getElementById:()=>warning},
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
  Math:Object.create(Math)
});
context.window=context;
const load=file=>vm.runInContext(fs.readFileSync(__dirname+'/'+file,'utf8'),context,{filename:file});
for (const file of ['data.js','math.js','series/core.js']) load(file);
for (const file of ['search.js','proof.js','logic.js','divisibility.js','fractions.js','decimal.js',
  ...fs.readdirSync(__dirname+'/series').filter(f=>/^solo-.*\.js$/.test(f)), 'plan.js', 'records.js']) load('series/'+file);
const L=context.P5Lab, key=L.storageKey;
const rng=L.rng(20261217);
context.Math.random=()=>rng(0,2147483646)/2147483647;
const clone=v=>JSON.parse(JSON.stringify(v));
const read=()=>clone(L.exportState());
function reset(raw={}) {
  storage.set(key,JSON.stringify(raw));
  L.records.fresh();
  return L.records.current();
}
function add(data,route) {
  return data.runs[route]=L.plan(route,data.stats,L.records.past());
}
const answer=s=>s.kind==='set'?s.answer.join(' '):s.answer;
function solve(data,run) {
  for (const item of run.items) {
    item.answers=L.task(item).steps.map(answer);
    delete item.draft;
    item.submittedDay=L.day();
    L.record(data.stats,item,L.correct(item));
  }
}
const route='solo/p06';
{
  const src=reset(), r=add(src,route), x=r.items[0];
  x.note='Первая идея';x.draft=answer(L.task(x).steps[0]);
  const earlier=clone(src);
  L.records.save();
  assert.equal(L.importState(earlier).conflicts,0);
  assert.equal(read().history.length,0,'reimporting a live draft must not create history');
  const full=clone(earlier);
  solve(full,full.runs[route]);
  assert.equal(L.importState(full).conflicts,0);
  assert(L.records.finished(read().runs[route]));
  assert.equal(read().runs[route].items[0].note,x.note);
  L.importState(earlier);
  L.importState(full);
  assert.equal(read().history.length,0,'an older draft must not reappear');
  assert.equal(read().stats.p06.total,1);
  const assisted=clone(full), y=assisted.runs[route].items[0];
  y.help=true;y.hintSteps=[0];assisted.stats={};
  L.record(assisted.stats,y,false);
  assert(L.importState(assisted).conflicts>0);
  assert.equal(read().stats.p06.independent,1);
  assert(L.correct(read().runs[route].items[0]));
  assert(!L.correct(read().history[0].items[0]));
  reset(assisted);
  assert(L.importState(full).conflicts>0);
  assert(!L.correct(read().runs[route].items[0]),'keep assistance when importing the same solved variant');
  assert.equal(read().stats.p06.independent,0);
  assert(L.correct(read().history[0].items[0]));
}
{
  const src=reset(), r=add(src,route), x=r.items[0];
  x.note='Моя заметка';
  const incoming=clone(src);
  incoming.runs[route].items[0].note='Другая идея';
  solve(incoming,incoming.runs[route]);
  for (let i=0;i<3;i++) {
    assert(L.importState(incoming).conflicts>0);
    const state=read();
    assert.equal(state.runs[route].items[0].note,x.note);
    assert.equal(state.history.length,1);
    assert.equal(state.history[0].items[0].note,'Другая идея');
    assert.equal(state.stats.p06,undefined,'the live draft can still be solved once');
  }
  solve(L.records.current(),L.records.current().runs[route]);
  L.importState(incoming);
  assert.equal(read().stats.p06.total,1);
}
{
  const source=reset(), r=add(source,route), x=r.items[0];
  x.help=true;x.hintSteps=[0];
  L.struggle(source.stats,x);
  const first=clone(source);
  solve(source,r);
  source.history.push(r);
  const again=add(source,route), between=clone(source);
  solve(source,again);
  const latest=clone(source);
  for (const viaHistory of [false,true]) {
    reset(first);
    if (viaHistory) assert.equal(L.importState(between).conflicts,0);
    assert.equal(L.importState(latest).conflicts,0);
    assert.equal(read().stats.p06.total,2);
    assert.equal(read().stats.p06.solo.independent,1);
    assert(read().stats.p06.solo.lastOK);
    assert.equal(read().history.length,1);
    assert.deepEqual(read().history[0].items[0].hintSteps,[0]);
    L.importState(latest);
    assert.equal(read().history.length,1);
  }
}
{
  const source=reset(), r=add(source,'p10/4');
  r.items[0].help=true;
  r.items[0].wrong=['8'];
  solve(source,r);
  const saved=clone(source);
  assert.equal(L.importState(saved).conflicts,0);
  assert.equal(read().history.length,0,'an identical live solution is already in the journal');
  const optional=clone(source), opt=optional.runs['p10/4'];
  opt.extra=true;
  opt.items.push(...L.plan('p10/4',{},opt.items).items);
  L.importState(optional);
  assert.equal(read().runs['p10/4'].items.length,3,'do not reopen declined additional tasks');
  const legacy={runs:{'p10/4':{route:r.route,items:r.items}},stats:source.stats};
  reset();
  L.importState(legacy);
  assert.equal(read().recovery.length,0);
  assert.equal(read().runs['p10/4'].items.length,3);
  assert.equal(read().runs['p10/4'].items[0].help,true);
}
{
  const src=reset(), run=add(src,'chapter/1');
  const first=clone(src);
  solve(src,run);
  src.scores[1]={score:run.items.length,total:run.items.length};
  const fully=clone(src);
  reset(first);
  const staleScore=clone(fully);
  staleScore.scores[1].score=0;
  L.importState(staleScore);
  assert.deepEqual(read().scores,fully.scores);
  const invalid=clone(fully);
  const broken=invalid.runs['chapter/1'];
  broken.items[0].seed=-1;
  broken.items[0].note='Черновик из повреждённого файла';
  invalid.recovery=[broken,broken];
  L.importState(invalid);
  L.importState(invalid);
  assert.equal(read().recovery.length,1);
  assert.equal(read().recovery[0].items[0].note,broken.items[0].note);
  assert.equal(warning.hidden,false);
  reset();
  L.importState(invalid);
  assert.equal(read().scores[1],undefined,'a damaged attempt must not award a grade');
  first.runs[run.route].items[0].note='Мой вариант ответа';
  reset(first);
  assert(L.importState(fully).conflicts>0);
  assert(L.importState(fully).conflicts>0);
  assert.equal(read().history.length,1);
  assert.deepEqual(read().scores,{});
  assert.deepEqual(read().stats,{},'the unfinished chapter must not double-count later questions');
  solve(L.records.current(),L.records.current().runs[run.route]);
  assert(Object.values(read().stats).every(s=>s.total===1));
}
{
  const src=reset(), r=add(src,route);
  r.items[0].note='Черновик с другого устройства';
  const incoming=clone(src), changed=clone(src);
  changed.runs[route].items[0].note='Обновление в другой вкладке';
  storage.set(key,JSON.stringify(changed));
  assert(L.importState(incoming).conflicts>0);
  assert.equal(read().runs[route].items[0].note,changed.runs[route].items[0].note);
  assert.equal(read().history[0].items[0].note,r.items[0].note);
}
console.log('PETERSON5_RECORDS_OK');
