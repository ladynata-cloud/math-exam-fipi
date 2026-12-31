'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const D=require('./data.js'),E=require('./engine.js');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const storage='mathExam.collegeFunctions.v1';
function open(saved){
 const dom=new JSDOM(read('index.html'),{url:'https://mathexam.space/trainers/college-functions/',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,get=s=>w.document.querySelector(s);
 if(saved)w.localStorage.setItem(storage,JSON.stringify(saved));
 for(const name of ['data','engine','plot','app'])w.eval(read(name+'.js'));
 function submit(value){
  const field=get('#answer-domain');
  field.value=value;
  field.dispatchEvent(new w.Event('input',{bubbles:true}));
  get('#check-step').click();
 }
 return {get,submit,state:()=>JSON.parse(w.localStorage.getItem(storage)),close:()=>w.close()};
}
test('Distinct domain endpoints and directions for the 16 roots and logarithms',()=>{
 const list=D.tasks.filter(t=>['sqrt','log'].includes(t.family));
 assert.equal(list.length,16);
 for(const t of list){
  const {b,c}=t.model.params,edge=-c/b,root=t.family==='sqrt';
  const right=b>0,lo=root?'[':'(',hi=root?']':')';
  const expected=right?lo+edge+'; +∞)':'(-∞; '+edge+hi;
  const reversed=right?'(-∞; '+edge+hi:lo+edge+'; +∞)';
  assert(E.sameSet(expected,t.domain),t.id);
  const ui=open({last:{mode:'learn',id:t.id},seen:{},attempts:{}});
  try{
   ui.submit(reversed);
   assert.match(ui.get('#feedback').textContent,/сторону от границы/,t.id);
   ui.submit('R');
   const message=ui.get('#feedback').textContent;
   assert.match(message,root?/подкоренное выражение/:/аргумент логарифма/,t.id);
   assert(!message.includes(E.formatSet(t.domain)),t.id);
   assert.equal(ui.get('#domain-practice details').open,false,t.id);
   ui.get('[data-domain-choice=inside]').click();
   let a=ui.state().attempts['learn:'+t.id];
   assert.equal(a.errors,2,t.id);
   assert.equal(a.helpUsed,true,t.id);
   ui.submit(expected);
   a=ui.state().attempts['learn:'+t.id];
   assert.equal(a.stage,1,t.id);
   assert(!a.domainChecked&&!a.domainChoice&&a.helpUsed,t.id);
   assert.deepEqual(ui.state().results,{});
  }finally{ui.close();}
 }
});
test('Never offer a known task, an identical domain or an existing draft as new',()=>{
 const seen=Object.fromEntries(D.tasks.filter(t=>t.family==='sqrt'&&t.id!=='B4'&&t.id!=='B6').map(t=>[t.id,true]));
 const saved={last:{mode:'learn',id:'B3'},seen,attempts:{'test:B6':{stage:0,drafts:{domain:'(3;'},accepted:[],marked:[]}}};
 const ui=open(saved);
 try{
  ui.submit('R');
  assert(!ui.get('#domain-other'));
  assert.match(ui.get('#domain-practice').textContent,/не осталось/);
  assert.deepEqual(ui.state().attempts['test:B6'],saved.attempts['test:B6']);
 }finally{ui.close();}
});
test('A check without hints never exposes the method choice',()=>{
 const ui=open();
 try{
  ui.get('#test-mode').click();
  ui.submit('R');
  assert(!ui.get('#domain-practice'));
  assert(!ui.get('#toggle-help'));
  assert.equal(ui.state().last.mode,'test');
 }finally{ui.close();}
});
