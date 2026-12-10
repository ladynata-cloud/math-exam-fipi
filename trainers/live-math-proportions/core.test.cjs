'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('./core.js');
const {loadTrainerRegistry}=require('../../board-server/trainer-registry.js');
const picker=require('../board-picker-data.json');
test('registered structured board mirror, picker and unchanged 15 answers',()=>{
 const e=loadTrainerRegistry({env:{}}).getById('live-math-proportions');
 assert.deepEqual(e,{trainerId:'live-math-proportions',file:'trainers/live-math-proportions/index.html',version:'1.0.0',stateSchemaVersion:1,bridgeProtocolVersion:1,allowLegacyHtml:false});
 assert.ok(picker.entries.some(row=>row.href==='/trainers/live-math-proportions/index.html'));
 assert.deepEqual(C.tasks.map(q=>q.answer),[8,4.5,2.5,3,8,2,35,27,20,20,60,80,45,60,80]);
});
test('all stages, wrong and empty answer, hints, decimal comma, monotonic progression and JSON restore',()=>{
 let s=C.initial();
 for(const q of C.tasks){
  assert.deepEqual(C.change(s,'next'),s);
  s=C.change(s,'check');assert.equal(s.phase,'format');
  s=C.change(s,'input','9999');s=C.change(s,'check');assert.equal(s.phase,'wrong');
  s=C.change(s,'hint');assert.equal(s.hintOpen,true);
  s=C.change(s,'input',String(q.answer).replace('.',','));s=C.change(s,'check');
  assert.equal(s.phase,'correct');assert.equal(C.completed(s),s.index+1);
  assert.deepEqual(C.normalize(JSON.parse(JSON.stringify(s))),s);
  assert.deepEqual(C.change(s,'input','9999'),s);
  s=C.change(s,'next');
 }
 assert.equal(s.index,15);assert.equal(C.completed(s),15);
 assert.deepEqual(C.change(s,'reset'),C.initial());
});
test('malformed, HTML-bearing and contradictory shared states fail closed',()=>{
 for(const bad of [{...C.initial(),index:16},{...C.initial(),index:-1},{...C.initial(),answer:'<img>'},{...C.initial(),phase:'correct',answer:'0'},{...C.initial(),phase:'wrong',answer:'8'},{...C.initial(),index:15,answer:'1'},{...C.initial(),extra:true}])assert.throws(()=>C.normalize(bad));
 assert.ok(Buffer.byteLength(JSON.stringify(C.initial()))<65536);
});
