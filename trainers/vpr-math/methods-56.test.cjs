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
const tasks=global.VPR_DATA.lessons.filter(l=>/^g[56]-/.test(l.id)).flatMap(l=>l.tasks);
const short=tasks.filter(t=>Q.group(t.id).prompt);
test('The 121 grades 5–6 short questions use their own data and both methods work after the first error',()=>{
 const dom=new JSDOM();
 try{
  assert.equal(short.length,121);
  let left=0,right=0;
  for(const t of short){
   const id=t.id,row=Q.group(id),{good,bad,step,wrong,why}=row.method;
   assert.notEqual(good,bad,id);
   assert(step.length>=35&&why.length>=12,id);
   assert.deepEqual(Q.judge(row.answer,wrong),{valid:true,correct:false},id);
   const answer=[].concat(row.answer).join(';');
   const mount=state=>{
    const host=dom.window.document.createElement('section'),progress=P.empty();
    if(state)progress.practice[id]=Q.sanitize(id,JSON.parse(JSON.stringify(state)));
    Q.attach(host,{id,progress,save(){},format:String,previous:t.steps.at(-1).answer});
    const get=s=>host.querySelector(s);
    const buttons=()=>Array.from(host.querySelectorAll('[data-strategy]'));
    const choose=text=>buttons().find(b=>b.textContent===text).click();
    const type=v=>{get('input').value=v;get('input').oninput();};
    const submit=v=>{type(v);get('form').onsubmit({preventDefault(){}});};
    return {get,buttons,choose,type,submit,progress,state:()=>progress.practice[id]};
   };
   if(id==='g5-word-5'){
    const previous=mount();
    previous.submit('5');
    assert.match(previous.get('#retry-message').textContent,/разобранной задаче.*38/);
   }
   const a=mount();
   assert(!a.get('[data-methods]')||a.get('[data-methods]').hidden,id);
   a.submit('3/0');
   assert(!a.state().errors,id);
   assert(!a.get('[data-methods]')||a.get('[data-methods]').hidden,id);
   a.submit(wrong);
   assert.equal(a.state().errors,1,id);
   const feedback=a.get('#retry-message').textContent;
   assert.doesNotMatch(feedback,/Перечитай вопрос на карточке/,id);
   if(!/^(g5-(parts|data-[12]$)|g6-(ratio|percent|data-1$|coordinates-4$))/.test(id))assert(feedback.includes(why),id+' '+feedback);
   assert(!a.get('[data-methods]').hidden,id);
   assert.equal(a.buttons().length,2,id);
   const toggle=a.get('[data-method-toggle]');
   toggle.click();
   assert.equal(toggle.getAttribute('aria-expanded'),'true',id);
   assert.equal(a.get('#retry-method-list').hidden,false,id);
   if(a.buttons()[0].textContent===good)left++;else right++;
   a.choose(bad);
   assert.match(a.get('[data-reason]').textContent,/^Проверь/,id);
   assert(a.get('[data-reason]').textContent.includes(step),id);
   assert(a.get('[data-reveal]').hidden,id);
   a.type('2/');
   const b=mount(a.state());
   assert.equal(b.get('input').value,'2/',id);
   assert.equal(b.get('#retry-message').textContent,'',id);
   assert.equal(b.get('[aria-pressed=true]').textContent,bad,id);
   b.choose(good);
   assert.match(b.get('[data-reason]').textContent,/^Подходит/,id);
   assert.equal(b.state().errors,1,id);
   b.submit(answer);
   assert.equal(b.get('h3').textContent,'Ошибка исправлена',id);
   assert.match(b.get('.retry-result').textContent,/с выбором способа/i,id);
   assert.deepEqual(b.progress.verified,{});
   assert(!mount(b.state()).get('input'),id);
   const independent=mount();
   independent.submit(answer);
   assert.equal(independent.get('h3').textContent,'Верно с первой попытки',id);
   assert(!independent.state().strategy,id);
   const c=mount(a.state());
   c.submit(wrong);c.get('[data-reveal]').click();
   assert.equal(mount(c.state()).get('h3').textContent,'Разбор открыт',id);
   assert(!c.state().correct,id);
  }
  assert(left>=45&&right>=45);
 }finally{dom.window.close();}
});
