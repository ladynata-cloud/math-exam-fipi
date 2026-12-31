'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {JSDOM}=require('jsdom');
global.VPR_DATA=require('./data.js');
global.VPRCore=require('./core.js');
global.VPRPracticeData=require('./practice-data.js');
require('./practice.js');
require('./learning-progress.js');
const P=global.VPRLearningProgress,Q=global.VPRPractice;
const tasks=global.VPR_DATA.lessons.flatMap(l=>l.tasks).filter(t=>Q.group(t.id).prompt);
const action={
 'g5-fractions-2':/одиннадцатых/, 'g5-fractions-3':/знаменатель 15/,
 'g5-fractions-4':/две трети в шестых/, 'g5-fractions-6':/семь седьмых/,
 'g6-fractions-1':/кратное 10 и 6/, 'g6-fractions-2':/7 с 14 и 9 с 12/,
 'g6-fractions-3':/обратную 10\/21/, 'g6-fractions-4':/двенадцать двенадцатых/,
 'g6-fractions-5':/в двадцать четвёртых/, 'g6-fractions-6':/обе доли взяты от 90/i
};
function page(t,doc,progress=P.empty(),save=()=>{}){
 const host=doc.createElement('section'),id=t.id;
 Q.attach(host,{id,progress,save,format:String,previous:t.steps.at(-1).answer});
 const get=sel=>host.querySelector(sel);
 function input(v){get('input').value=v;get('input').oninput();}
 function submit(v){input(v);get('form').onsubmit({preventDefault(){}});}
 return {get,progress,input,submit,message:()=>get('#retry-message').textContent};
}
test('Every short task restores the submitted correction, never a hint for an unsubmitted edit',()=>{
 const dom=new JSDOM();
 try{
  assert.equal(tasks.length,223);
  let cues=0;
  for(const t of tasks){
   const id=t.id,doc=dom.window.document;
   const values=[].concat(Q.group(id).answer);
   const wrong=values.map(()=>'987654321').join(';');
   const a=page(t,doc);
   a.submit(wrong);
   const before=a.message();
   assert(before.length>15,id);
   if(action[id]){assert.match(before,action[id],id);cues++;}
   const recover=ui=>{
    const clean=P.empty();
    clean.practice[id]=Q.sanitize(id,JSON.parse(JSON.stringify(ui.progress.practice[id])));
    return page(t,doc,clean);
   };
   const b=recover(a);
   assert.equal(b.message(),before,id);
   assert.equal(b.get('input').value,wrong);
   assert(b.get('[data-reveal]').hidden);
   b.input(values.join(';'));
   const c=recover(b);
   assert.equal(c.message(),'',id);
   assert.equal(c.progress.practice[id].errors,1);
   c.submit(values.join(';'));
   assert.equal(c.get('h3').textContent,'Ошибка исправлена',id);
   assert.deepEqual(c.progress.verified,{});
   assert(!recover(c).get('input'));
  }
  assert.equal(cues,10);
 }finally{dom.window.close();}
});
test('Terminal checks survive late keystrokes, in either tab, including the archived revision',()=>{
 const id='g5-parts-5',draft={value:'30',revision:2,at:9,correct:false,errors:1,shown:false};
 for(const shown of [false,true])for(const old of [true,false]){
  const final={value:shown?'18':'36',at:4,errors:shown?2:0,correct:!shown,shown,...(old?{}:{revision:2})};
  for(const pair of [[draft,final],[final,draft]]){
   const [a,b]=pair.map(x=>({ ...P.empty(),practice:{[id]:Q.sanitize(id,x)} }));
   P.merge(a,b);
   assert.deepEqual(a.practice[id],final);
   assert.deepEqual(a.verified,{});
  }
 }
});
test('The stale form is replaced immediately on save after a solution was opened elsewhere',()=>{
 const dom=new JSDOM();
 try{
  const id='g6-fractions-1',t=tasks.find(t=>t.id===id);
  const a=page(t,dom.window.document);
  a.submit('19/12');
  assert.match(a.message(),/разобранной задаче.*кратное 10 и 6/);
  a.submit('2/3');
  a.get('[data-reveal]').click();
  assert.equal(a.get('h3').textContent,'Разбор открыт');
  const other=P.empty();
  const b=page(t,dom.window.document,other,()=>P.merge(other,a.progress));
  b.input('23/15');
  assert(!b.get('input'));
  assert.equal(b.get('h3').textContent,'Разбор открыт');
  assert(!other.practice[id].correct);
  assert.deepEqual(other.verified,{});
 }finally{dom.window.close();}
});
