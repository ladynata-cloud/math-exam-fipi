'use strict';
// Each isolated controller runs the actual public practice code, with a shared
// origin store. The adapter boundary is synthetic, all task data is real.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const dir = '../trainers/oge-basics/multiplication-division/';
const script = new vm.Script(fs.readFileSync(require.resolve(dir+'division-course-practice.js'),'utf8'));
const contracts = require('../trainers/oge-basics/learning-contracts.js');
const record = id => 'mathExamBasics.divisionCourse.v1.'+id;
const history = id => 'mathExamBasics.divisionCourse.history.v1.'+id;
const routes=['course-column-zeros','course-mixed-guided'].map(n=>'multiplication-division/'+n);
function openTab(data, id, mode={}) {
  const writes=[], inputs={}, listeners={};
  const storage={
    getItem(k){if(mode.denyRead)throw Error('unavailable'); return data.get(k)??null;},
    setItem(k,v){if(mode.denyWrite)throw Error('quota'); data.set(k,v);writes.push(k);}
  };
  const notice={setAttribute(){}};
  const document={body:{dataset:{courseId:id}},createElement:()=>notice,
    getElementById:k=>inputs[k]??={before(){},closest(){return null;}},
    addEventListener(k,f){listeners[k]=f;}};
  const window={localStorage:storage,MathExamRemediation:contracts,
    DivisionCourse:require(dir+'division-course-core.js'),MultiplicationColumn:require(dir+'multiplication-column-core.js')};
  script.runInNewContext({window,document,queueMicrotask});
  let shown,send;
  window.MathExamLearning.register({subscribe(f){send=f;},applyState(p){shown=structuredClone(p);}});
  const input=value=>{shown.state.answer=value;send({kind:'input',state:shown.state});};
  const help=()=>{let cancelled=false;listeners['mathexam:skill-support']({preventDefault(){cancelled=true;}});return cancelled;};
  return {writes,notice,input,help,show:()=>shown,next:()=>send({kind:'new-task'}),
    hint:()=>{shown.state.hint=1;send({kind:'hint',state:shown.state});}};
}
for(const id of routes){
  test(id+': old input cannot silently clear a draft or the fact that help was used',()=>{
    const data=new Map(), a=openTab(data,id), b=openTab(data,id);
    a.input('17'); assert.equal(a.help(),false);
    const exact=data.get(record(id));assert.equal(JSON.parse(exact).assisted,true);
    b.input('45');assert.equal(data.get(record(id)),exact);assert.deepEqual(b.writes,[]);
    assert.equal(b.show().state.answer,'17');assert.match(b.notice.textContent,/вкладк/);
    b.input('29');assert.equal(JSON.parse(data.get(record(id))).state.answer,'29');
    assert.equal(JSON.parse(data.get(record(id))).assisted,true);
    a.hint();assert.equal(a.show().state.answer,'29');
    const c=openTab(data,id);assert.equal(c.show().state.answer,'29');
  });
  test(id+': stale help and a queued replacement preserve the latest example',async()=>{
    const data=new Map(), key=record(id), a=openTab(data,id), b=openTab(data,id);
    a.input('17');const exact=data.get(key);
    assert.equal(b.help(),true);assert.equal(data.get(key),exact);
    const x=contracts.create(id,3);x.state.answer='48';
    const newer=JSON.stringify({version:1,seed:3,state:x.state,assisted:true,errors:1,generatorVersion:x.taskSpec.generatorVersion});
    a.next();data.set(key,newer);await new Promise(r=>setImmediate(r));
    assert.equal(a.show().taskSpec.seed,3);assert.equal(data.get(key),newer);
    assert.equal(a.show().state.answer,'48');assert.equal(data.has(history(id)),false);
  });
}
test('another lesson remains independent, missing and damaged records are not recreated',()=>{
  const data=new Map(), a=openTab(data,routes[0]), b=openTab(data,routes[1]);
  a.input('7');b.input('8');assert.equal(b.writes.length,1);
  data.delete(record(routes[0]));a.input('12');assert.equal(data.has(record(routes[0])),false);
  data.set(record(routes[1]),'{');b.input('14');assert.equal(data.get(record(routes[1])),'{');
  assert.equal(b.help(),true);
});
test('read and write failure after opening a task cannot replace saved work',()=>{
  for(const failure of ['denyRead','denyWrite']){
    const data=new Map(),mode={},id=routes[1],a=openTab(data,id,mode);
    a.input('5');const saved=data.get(record(id));mode[failure]=true;a.input('6');
    assert.equal(a.help(),true);assert.equal(data.get(record(id)),saved);
    assert.ok(a.notice.textContent);assert.equal(a.show().state.answer,'6');
  }
});
test('quota failure followed by another writer preserves both copies',()=>{
  const data=new Map(),mode={},id=routes[0],a=openTab(data,id,mode);
  a.input('1');mode.denyWrite=true;a.input('12');
  const b=openTab(data,id);b.input('7');mode.denyWrite=false;
  const exact=data.get(record(id));a.input('123');
  assert.equal(data.get(record(id)),exact);
  assert.equal(a.show().state.answer,'123');
  assert.equal(a.help(),true);assert.match(a.notice.textContent,/не сохран/);
});
