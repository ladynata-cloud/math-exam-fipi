'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');

function course(t,grade,workshop=false){
 const base=path.join(__dirname,'..','school','peterson'+grade);
 const read=file=>fs.readFileSync(path.join(base,file),'utf8');
 const w=new JSDOM(read('index.html'),{
  runScripts:'outside-only',pretendToBeVisual:true,
  url:'https://mathexam.test/school/peterson'+grade+'/#home'
 }).window;
 const d=w.document;
 w.scrollTo=()=>{};
 const files=['math.js','models.js','data.js'];
 if(workshop)files.push('workshop-data.js','workshop.js');
 for(const file of [...files,'app.js'])w.eval(read(file));
 const q=(selector,root=d)=>{const node=root.querySelector(selector);assert(node,selector);return node;};
 const submit=node=>node.dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true}));
 const input=(field,value)=>{field.value=value;field.dispatchEvent(new w.Event('input',{bubbles:true}));};
 const go=hash=>{w.history.replaceState(null,'',hash);w.PetersonApp.route();};
 const settle=async()=>{await w.PetersonWorkshop?.whenIdle();await new Promise(resolve=>w.requestAnimationFrame(resolve));};
 const follow=async el=>{
  const navigation=new Promise(resolve=>w.addEventListener('hashchange',resolve,{once:true}));
  el.click();await navigation;await settle();
 };
 t.after(async()=>{await w.PetersonWorkshop?.whenIdle();w.close();});
 return {w,d,q,go,submit,input,settle,follow,state:()=>w.PetersonApp.getState()};
}

for(const grade of [5,6]){
 test('Peterson '+grade+' reopens the selected seed, draft, first error and notes after a new example',async t=>{
  const {q,go,submit,input,state,follow}=course(t,grade);
  const id='practice:percent-whole:1:1';
  go('#practice/percent-whole/1');
  input(q('#notebook'),'Сначала определяю целое');
  input(q('#final-answer'),'2/5');
  submit(q('#answer-form'));
  assert.match(q('.feedback').textContent,/целое/);
  input(q('#final-answer'),'1,');
  assert.equal(q('.feedback').textContent,'');
  q('[data-action="new"]').click();
  assert.notEqual(state().practice['percent-whole:1'].seed,1);
  go('#progress');
  await follow(q('.saved-exercises a[data-task="'+id+'"]'));
  assert.equal(q('#final-answer').value,'1,');
  assert.equal(q('#notebook').value,'Сначала определяю целое');
  assert.equal(state().tasks[id].firstErrors.final.value,'2/5');
  input(q('#final-answer'),'160');
  submit(q('#answer-form'));
  assert.match(q('.task-heading').textContent,/Исправлено без подсказки/);
  assert.equal(state().tasks[id].independent,false);
  if(grade===6){
   await follow(q('[data-action="start-check"]'));
   assert.equal(q('.navigation a[data-action="saved-practice"]').dataset.task,id);
  }
 });

 test('Peterson '+grade+' editing a manual response withdraws the old review without deleting work',async t=>{
  const {w,q,go,input,state,follow}=course(t,grade);
  const lesson=w.PetersonCourse.lessons.find(l=>l.tasks.some(task=>task.kind==='manual'));
  const index=lesson.tasks.findIndex(task=>task.kind==='manual'),id=lesson.tasks[index].id;
  const reviewed=()=>grade===5?state().tasks[id].reviewed:state().tasks[id].value==='recorded';
  go('#lesson/'+lesson.id+'/'+index);
  input(q('#notebook'),'Первое решение');
  q(grade===5?'[data-action="reviewed"]':'[data-action="record-manual"]').click();
  assert(reviewed());
  go('#progress');
  assert.match(q('.written-work').textContent,grade===5?/Самопроверка отмечена/:/Записано для проверки/);
  const link=q('.written-work a');
  assert.equal(link.hash,'#lesson/'+lesson.id+'/'+index);
  await follow(link);
  assert.equal(q('#notebook').value,'Первое решение');
  if(grade===6){
   q('[data-action="guided"]').click();
   q('[data-action="instruction"]').click();
   assert(q('#step-feedback-1'));
  }
  input(q('#notebook'),'Другое решение');
  assert.equal(q('.problem > .feedback[role="status"]').textContent,'');
  assert(!reviewed());
  assert.equal(state().tasks[id].note,'Другое решение');
  assert.equal(state().tasks[id].correct,false);
  assert.equal(q('.side-list .current .status').textContent,'');
  go('#progress');
  assert.match(q('.written-work').textContent,/Черновик/);
 });

 test('Peterson '+grade+' topic search returns to the right filtered card',async t=>{
  const {q,go,input,settle,follow,d}=course(t,grade,grade===5);
  const selector=grade===5?'#workshop-filter':'#topic-filter';
  const term=grade===5?'дроби':'проценты';
  const card=grade===5?'[data-w-topic="p28"]':'[data-topic="p12"]';
  if(grade===5)q('[data-w-filter="2"]').click();
  input(q(selector),term);
  assert.equal(q(card).hidden,false);
  if(grade===6)assert.equal(d.querySelectorAll('.lesson-card:not([hidden])').length,4);
  await follow(q(card));
  go('#home');await settle();
  assert.equal(q(selector).value,term);
  assert.equal(d.activeElement,q(card));
  if(grade===5)assert.equal(q('[data-w-filter="2"]').getAttribute('aria-pressed'),'true');
 });
}

test('Peterson 5 resolves percentage searches to skills and the actual book tasks',async t=>{
 const {q,d,input,go,settle,follow}=course(t,5,true);
 for(const query of ['проценты','%']){
  input(q('#workshop-filter'),query);
  const links=[...d.querySelectorAll('[data-w-materials] a')].map(a=>a.hash);
  assert.deepEqual(links,[
   '#practice/percent-part/1','#practice/percent-whole/1','#practice/percent-ratio/1',
   '#lesson/p24/1','#lesson/p33/1','#lesson/p33/2','#lesson/p34/1'
  ]);
 }
 const target='[data-w-materials] a[href="#lesson/p33/2"]';
 await follow(q(target));
 assert.match(q('.prompt').textContent,/6%/);
 go('#home');await settle();
 assert.equal(d.activeElement,q(target));
 q('[data-w-filter="1"]').click();
 assert.deepEqual([...d.querySelectorAll('[data-w-materials] a[href^="#lesson/"]')].map(a=>a.hash),['#lesson/p24/1']);
 input(q('#workshop-filter'),'');
 assert(!d.querySelector('[data-w-materials] a'));
});

test('Peterson 5 offers a local correction on all 129 questions without changing the frozen first check',async t=>{
 const {w,d,q,go,input,submit}=course(t,5,true);
 const workshop=w.PetersonWorkshop;
 const wrong=item=>item.kind==='choice'?item.choices.find(v=>v!==item.answer):'912345';
 const answer=(form,item,value)=>{
  if(item.kind==='choice')form.querySelectorAll('[data-w-value]')[item.choices.indexOf(value)].click();
  else input(q('[data-w-value]',form),value);
  submit(form);
 };
 let count=0;
 for(const topic of w.PetersonWorkshopData.topics){
  go('#topic/'+topic.id+'/check');await workshop.whenIdle();
  for(const item of topic.check){
   assert.equal(d.querySelector('[data-w-retry]'),null);
   answer(q('[data-w-check-form]'),item,wrong(item));
   await workshop.whenIdle();
  }
  const frozen=JSON.stringify(workshop.getState().checks[topic.id]);
  assert.equal(q('.workshop-score strong').textContent,'0');
  const ids=[...d.querySelectorAll('.workshop-check-review [id]')].map(el=>el.id);
  assert.equal(new Set(ids).size,ids.length);
  for(const [i,item] of topic.check.entries()){
   const form=q('[data-w-retry="'+i+'"]');
   const status=q('[data-w-retry-status]',form.parentElement);
   assert(!q('.workshop-rule',form.closest('.workshop-check-review')).open);
   answer(form,item,wrong(item));
   assert(status.textContent&&!status.textContent.includes('Теперь верно'));
   answer(form,item,item.answer);
   assert.match(status.textContent,/Теперь верно/);
   count++;
  }
  await workshop.whenIdle();
  assert.equal(JSON.stringify(workshop.getState().checks[topic.id]),frozen);
  assert.equal(q('.workshop-score strong').textContent,'0');
 }
 assert.equal(count,129);
});

test('Peterson 5 recognizes intermediate values without marking the final answer correct',async t=>{
 const {w,q,go,input,submit}=course(t,5,true);
 const M=w.PetersonMath,workshop=w.PetersonWorkshop;
 let values=0,questions=0,tailored=0;
 for(const topic of w.PetersonWorkshopData.topics){
  for(const [index,item] of [topic.discovery,...topic.practice].entries()){
   if(item.kind!=='number')continue;
   const numeric=item.steps.filter(step=>step.kind==='number');
   const intermediate=numeric.filter(step=>
    !M.equal(step.answer,item.answer)&&
    numeric.filter(other=>M.equal(other.answer,step.answer)).length===1
   );
   if(!intermediate.length)continue;
   questions++;
   go('#topic/'+topic.id+(index?'/practice/'+(index-1):'/discover'));await workshop.whenIdle();
   for(const step of intermediate){
    input(q('#workshop-answer'),step.answer);submit(q('[data-w-form]'));await workshop.whenIdle();
    // Specific feedback takes precedence when an intermediate value is also a known mistake.
    const feedback=q('[data-w-status]').textContent;
    const match=Object.entries(item.errors||{}).filter(([answer])=>M.equal(answer,step.answer));
    if(match.length===1){
     assert.equal(feedback,match[0][1],step.id);
     tailored++;
    }else assert(feedback.includes(step.prompt),step.id);
    assert(!workshop.getState().entries[item.id].accepted,item.id);
    values++;
   }
  }
 }
 assert.equal(questions,56);
 assert.equal(values,97);
 assert.equal(tailored,12);
 assert.equal(values-tailored,85);
});

test('Peterson 5 distinguishes repeated intermediate values from a known written error',async t=>{
 const {w,q,go,input,submit}=course(t,5,true);
 const workshop=w.PetersonWorkshop;
 const cases=[
  ['p30','practice/0','1/2',/перемножить две половины/],
  ['p30','practice/0','0,5',/перемножить две половины/],
  ['p30','practice/0','12/24',/числители и знаменатели сложены/],
  ['p34','discover','30',/30 книг/],
  ['p34','practice/1','20',/Это число всех девочек/]
 ];
 for(const [id,stage,value,expected] of cases){
  go('#topic/'+id+'/'+stage);await workshop.whenIdle();
  input(q('#workshop-answer'),value);submit(q('[data-w-form]'));await workshop.whenIdle();
  assert.match(q('[data-w-status]').textContent,expected,value);
  const topic=w.PetersonWorkshopData.topics.find(t=>t.id===id);
  const item=stage==='discover'?topic.discovery:topic.practice[Number(stage.split('/')[1])];
  assert(!workshop.getState().entries[item.id].accepted,item.id);
 }
});

test('Peterson 5 handles equivalent decimals and keeps the wrong answer separate from a new draft',async t=>{
 const {w,q,go,input,submit}=course(t,5,true);
 go('#topic/p43/discover');await w.PetersonWorkshop.whenIdle();
 input(q('#workshop-answer'),'0.40');submit(q('[data-w-form]'));await w.PetersonWorkshop.whenIdle();
 assert.match(q('[data-w-status]').textContent,/только в делителе/);
 input(q('#workshop-answer'),'4');assert.equal(q('[data-w-status]').textContent,'');
 submit(q('[data-w-form]'));await w.PetersonWorkshop.whenIdle();
 assert.match(q('.workshop-task-top').textContent,/Исправлено без подсказки/);
 go('#topic/p25/practice/1');await w.PetersonWorkshop.whenIdle();
 input(q('#workshop-answer'),'1 3/');await w.PetersonWorkshop.whenIdle();
 go('#progress');assert(q('a[href="#topic/p25/practice/1"]'));
});

test('Peterson 6 gives specific feedback on 72 intermediate results in four percentage units',t=>{
 const {w,q,go,input,submit,state}=course(t,6);
 const errors=[
  [36,5,150,20,'3/8','0.045','2.4',180,'1/4',28,50,300,'1/2',10,'1/8',15,15,'0.08'],
  ['2.4','1.5','3/5',120,768,90,50,20,10,40,2,22,30,56,8,25,42,280],
  [240,500,240,1440,1092,15,30,16,60,30,54,90,360,25,1308,152,240,80],
  [1200,5600,480,420,1000,270,1200,'21/2',100,40,40,600,1680,40400,70,45,1760,8]
 ];
 for(const [i,row] of errors.entries()){
  const lesson=w.PetersonCourse.lessons.find(l=>l.id==='p'+(11+i));
  assert.equal(lesson.tasks.length,row.length);
  for(const [j,error] of row.entries()){
   go('#lesson/'+lesson.id+'/'+j);
   const task=lesson.tasks[j];
   input(q('#final-answer'),String(error));submit(q('#answer-form'));
   const message=q('.answer-form .feedback').textContent;
   assert(message.length>20&&!/Пока не совпало|не распознана/.test(message),task.id);
   assert.equal(state().tasks[task.id].firstErrors.final.value,String(error));
   input(q('#final-answer'),task.answerFormat==='decimal'?'0,024':task.answer);
   assert.equal(q('.answer-form .feedback').textContent,'');
   submit(q('#answer-form'));assert(state().tasks[task.id].correct,task.id);
   assert(!state().tasks[task.id].independent);
  }
 }
});

test('Peterson 6 returns from an independent check to the practice draft and can reopen the exact check',async t=>{
 const {w,q,go,input,submit,state,follow}=course(t,6);
 go('#practice/percent-ratio/2');
 input(q('#notebook'),'Вычисляю долю');
 await follow(q('[data-action="start-check"]'));
 const id=Object.keys(state().tasks).find(id=>id.startsWith('check:percent-ratio:2:'));
 const task=w.PetersonMath.generate('percent-ratio',Number(id.split(':')[3]),2,2);
 input(q('#final-answer'),task.calculation.left);submit(q('#answer-form'));
 assert.match(q('.answer-form .feedback').textContent,/Пока не совпало/);
 await follow(q('.navigation a[data-action="saved-practice"]'));
 assert.equal(q('#notebook').value,'Вычисляю долю');
 go('#progress');await follow(q('.saved-exercises a[data-task="'+id+'"]'));
 assert.equal(q('#final-answer').value,task.calculation.left);
 assert.equal(Object.keys(state().tasks).filter(id=>id.startsWith('check:')).length,1);
});
