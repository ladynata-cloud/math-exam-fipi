'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {JSDOM}=require('jsdom');
global.VPR_DATA=require('./data.js');
global.VPRCore=require('./core.js');
global.VPRPracticeData=require('./practice-data.js');
require('./practice.js');
require('./learning-progress.js');
const Q=global.VPRPractice,P=global.VPRLearningProgress;

test('Every short retry in grades 7, 8 and 10 keeps the attempted method separate from independent work',()=>{
 const dom=new JSDOM();
 const counts={g7:0,g8:0,g10:0};
 try{
  for(const t of global.VPR_DATA.lessons.flatMap(l=>l.tasks)){
   const id=t.id,grade=id.match(/^g(7|8|10)/)?.[0];
   if(!grade)continue;
   const row=Q.group(id);
   if(!row.prompt)continue;
   counts[grade]++;
   const {good,bad,step,wrong,why}=row.method;
   assert.notEqual(good,bad,id);
   assert(step.length>=35&&why.length>=12,id);
   assert.deepEqual(Q.judge(row.answer,wrong),{valid:true,correct:false},id);
   const answer=[].concat(row.answer).join(';');
   function mount(saved){
    const host=dom.window.document.createElement('section'),progress=P.empty();
    if(saved)progress.practice[id]=Q.sanitize(id,JSON.parse(JSON.stringify(saved)));
    Q.attach(host,{id,progress,save(){},format:String,previous:t.steps.at(-1).answer});
    const get=s=>host.querySelector(s);
    const type=value=>{get('input').value=value;get('input').oninput();};
    const send=value=>{type(value);get('form').onsubmit({preventDefault(){}});};
    return {get,type,send,progress,state:()=>progress.practice[id]};
   }
   const a=mount();
   assert(a.get('[data-methods]').hidden,id);
   a.send('1/0');
   assert(a.get('[data-methods]').hidden,id);
   a.send(wrong);
   assert.equal(a.state().errors,1,id);
   const msg=a.get('#retry-message').textContent;
   if(/^g8-percent-/.test(id)){
    const match=t.retryMistakes.find(m=>Q.judge(m.value,wrong).correct);
    assert.equal(msg,match.message,id);
   }else assert.equal(msg,why+' '+step,id);
   assert.equal(mount(a.state()).get('#retry-message').textContent,msg,id);
   assert(a.get('[data-reveal]').hidden,id);
   a.get('[data-method-toggle]').click();
   a.get('[data-strategy=bad]').click();
   assert(a.get('[data-reason]').textContent.includes(step),id);
   a.type('2/');
   const b=mount(a.state());
   assert.equal(b.get('input').value,'2/',id);
   assert.equal(b.get('[aria-pressed=true]').textContent,bad,id);
   b.get('[data-strategy=good]').click();
   assert.equal(b.state().errors,1,id);
   b.send(answer);
   assert.match(b.get('.retry-result').textContent,/с выбором способа/i,id);
   assert.deepEqual(b.progress.verified,{});
   assert(!mount(b.state()).get('input'),id);
   const c=mount(a.state());
   c.send(wrong);
   c.get('[data-reveal]').click();
   assert.equal(mount(c.state()).get('h3').textContent,'Разбор открыт',id);
   assert(!c.state().correct,id);
   const d=mount();
   d.send(answer);
   assert.equal(d.get('h3').textContent,'Верно с первой попытки',id);
   assert(!d.state().strategy,id);
  }
  assert.deepEqual(counts,{g7:20,g8:42,g10:40});
 }finally{dom.window.close();}
});
