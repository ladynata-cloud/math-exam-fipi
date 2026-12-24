'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
global.VPR_DATA=require('./data.js');
global.VPRCore=require('./core.js');
global.VPRPracticeData=require('./practice-data.js');
require('./practice.js');
require('./learning-progress.js');
const P=global.VPRLearningProgress, practice=global.VPRPractice;
const tasks=new Map(global.VPR_DATA.lessons.flatMap(l=>l.tasks.map(t=>[t.id,t])));
function empty(){
 return {attempts:{},achievements:{},errorHistory:{},diagnostics:{},learning:P.empty()};
}
for(const [a,b] of [['g7-percent-3','g7-percent-4'],['g8-percent-5','g8-percent-6']]){
 for(const [first,next] of [[a,b],[b,a]])test('Reusing the assisted final answer via direct link '+first+' → '+next,()=>{
  const store=empty();
  const key=id=>tasks.get(id).steps.at(-1).answer.value;
  assert.equal(key(first),key(next));
  assert.notEqual(practice.group(first).answer,key(first));
  assert.notEqual(practice.group(next).answer,key(next));
  for(const assisted of [true,false]){
   store.achievements['learn:'+first]={assisted,updated:1};
   P.verify(store,next,2);
   assert.deepEqual(store.learning.verified,{});
  }
  const fresh=empty();
  fresh.attempts['learn:'+first]=global.VPRCore.blank(tasks.get(first),'learn');
  fresh.attempts['learn:'+first].hints[0]=true;
  P.verify(fresh,next,3);
  assert.deepEqual(fresh.learning.verified,{[next]:3});
  fresh.achievements['learn:'+first]={assisted:true,updated:4};
  P.verify(fresh,next,5);
  assert.deepEqual(fresh.learning.verified,{[next]:3});
 });
}
test('An identical number on an unrelated skill is not evidence of copying',()=>{
 const store=empty();
 store.achievements['learn:g5-parts-4']={assisted:true,updated:1};
 P.verify(store,'g5-parts-5',2);
 assert.equal(store.learning.verified['g5-parts-5'],2);
});
const id='g5-parts-5';
function open(saved){
 const controls={input:{focus(){},select(){}},form:{},'#retry-message':{},'[data-reveal]':{},h3:{focus(){}}};
 const host={querySelector:key=>controls[key]};
 const progress=P.empty();
 if(saved)progress.practice[id]=practice.sanitize(id,saved);
 practice.attach(host,{id,progress,previous:tasks.get(id).steps.at(-1).answer,format:v=>v,save(){}});
 return {host,progress,controls,submit(value){
  controls.input.value=value;
  controls.input.oninput();
  controls.form.onsubmit({preventDefault(){}});
  return controls['#retry-message'].textContent;
 }};
}
test('Completed and revealed legacy attempts keep their old statement without earning new credit',()=>{
 for(const revealed of [true,false]){
  const old={value:revealed?'18':'36',at:10,errors:revealed?2:0,correct:!revealed,shown:revealed};
  const {host,progress}=open(old);
  assert.match(host.innerHTML,/Из 90 тетрадей/);
  assert.doesNotMatch(host.innerHTML,/Из 75 тетрадей|<input/);
  assert.deepEqual(progress.practice[id],old);
  assert.deepEqual(progress.verified,{});
 }
});
test('Draft and exact fractional input resume on the revised statement',()=>{
 const ui=open({value:'18',at:10,errors:1,correct:false,shown:false});
 assert.match(ui.host.innerHTML,/Из 75 тетрадей/);
 assert.match(ui.host.innerHTML,/черновик/);
 assert.equal(ui.controls.input.value,'18');
 assert.match(ui.submit('40'),/разобранной задаче/);
 const m=tasks.get(id).retryMistakes[0];
 assert.equal(ui.submit((2*m.value)+'/2'),m.message);
 assert.equal(ui.progress.practice[id].correct,false);
 ui.submit('72/2');
 const {host,progress}=open(ui.progress.practice[id]);
 assert.equal(progress.practice[id].correct,true);
 assert.match(host.innerHTML,/Из 75 тетрадей/);
 assert.doesNotMatch(host.innerHTML,/Из 90 тетрадей|черновик/);
 assert.deepEqual(progress.verified,{});
});
