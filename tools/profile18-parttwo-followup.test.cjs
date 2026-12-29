'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const dir=path.resolve(__dirname,'../ege-profil');
const read=file=>fs.readFileSync(path.resolve(dir,file),'utf8');
const models=require('../ege-profil/part-two/content-models.js').filter(l=>l.exam===19);
const bank=require('../ege-profil/rehearsal/deep.js');
const {feedback}=require('../ege-profil/rehearsal/practice.js');

test('All 36 parameter exercises have a second cue. Verify the four-point examples independently',()=>{
 assert.equal(models.length,6);
 for(const lesson of models)for(const task of lesson.tasks){
  for(const s of task.steps){
   assert.ok(s.revisit && !s.revisit.includes('undefined'),task.id);
   assert.notEqual(s.revisit,s.hint,task.id);
  }
  if(task.meta.family!=='system') continue;
  const {R}=task.meta;
  const [aForThree,max]=task.final.map(f=>f.answers[0]);
  assert.deepEqual(task.steps.map(s=>s.answers[0]),[2,-R,R,2*R*R,0,R*R,-R-1]);
  function points(a){
   const disc=2*R*R-a*a;
   if(disc<0)return 0;
   const roots=new Set([(-a+Math.sqrt(disc))/2,(-a-Math.sqrt(disc))/2]);
   return [...roots].reduce((n,t)=>n+(t===0?1:t>0?2:0),0);
  }
  assert.equal(points(aForThree),3);
  assert.equal(points(R),1);
  assert.equal(points(task.steps.at(-1).answers[0]),max);
  assert.equal(max,4);
  const proof=task.solution.join(' ');
  assert.match(proof,/D\/4/);
  assert.match(proof,/Виета/);
  assert.ok(proof.includes(`−${R}√2 < a < −${R}`));
  assert.ok(proof.includes(`${R*R} < ${(R+1)**2} < ${2*R*R}`));
 }
});

async function part(t,hash){
 const dom=new JSDOM(read('part-two/index.html'),{url:'https://mathexam.space/ege-profil/part-two/#'+hash,runScripts:'outside-only'});
 const w=dom.window,d=w.document;
 t.after(()=>w.close());
 w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
 for(const script of d.querySelectorAll('script[src]')){
  const src=script.getAttribute('src').split('?')[0];
  if(!src.startsWith('/assets/'))w.eval(read('part-two/'+src));
 }
 async function go(to){
  w.history.replaceState(null,'','#'+to);
  await w.ProfilePartTwoApp.render();
 }
 await go(hash);
 return {d,w,go};
}
test('Public #18 starts at school, same-page blind control is stable, #19 remains distinct',async t=>{
 const {d,go}=await part(t,'fipi/2027/18');
 assert.match(d.querySelector('#parameter-school').textContent,/с нуля/);
 assert.ok(d.querySelector('#parameter-school a[href$="school.html#proof"]'));
 function control(){
  const h=[...d.querySelectorAll('h2')].find(e=>e.textContent==='Проверка без подсказок');
  return [...h.parentElement.querySelectorAll('a')];
 }
 const links=control();
 assert.equal(links.length,6);
 links.forEach((a,i)=>assert.equal(a.textContent,'Задача '+(i+1)));
 const order=links.map(a=>a.hash);
 assert.equal(new Set(order).size,6);
 for (const hash of order){
  assert.match(hash,/#task\/param-.+-[456]\/independent$/);
  await go(hash.slice(1));
  assert.match(d.querySelector('h1').textContent,/Самостоятельная задача/);
  assert.equal(d.querySelector('a[href$="school.html#system"]'),null);
 }
 await go('fipi/2027/18');
 assert.deepEqual(control().map(a=>a.hash),order);
 await go('task/param-positive-roots-1/guided');
 assert.doesNotMatch(d.querySelector('a[href*="visual-steps/first"]').textContent,/другая задача/);
 await go('lesson/param-system');
 assert.ok(d.querySelector('a[href$="school.html#system"]'));
 await go('fipi/2027/19');
 assert.equal(d.querySelector('#parameter-school'),null);
 assert.match(d.querySelector('h1').textContent,/Числа/);
});
test('Second guided error changes cue. Three saved steps lead to the new part about D',async t=>{
 const id='param-system-1';
 const {w,d,go}=await part(t,'task/'+id+'/guided');
 async function send(){
  d.querySelector('#step-answer').value='99';
  d.querySelector('#step-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
  await new Promise(resolve=>setImmediate(resolve));
  return d.querySelector('#feedback').textContent;
 }
 assert.match(await send(),/оси/);
 assert.match(await send(),/t = 1/);
 const store=w.ProfilePartTwoApp.store;
 await store.patch(id,s=>{s.solvedSteps=[0,1,2];});
 await go('task/'+id+'/guided');
 assert.match(d.querySelector('#step-form').textContent,/D > 0/);
 assert.ok(d.querySelector('a[href$="school.html#system"]'));
});
test('Each live guided step handles a misconception, a requested cue and correction',async t=>{
 const {w,d,go}=await part(t,'fipi/2027/18');
 const wait=()=>new Promise(resolve=>setImmediate(resolve));
 for(const lesson of models)for(const task of lesson.tasks){
  await go('task/'+task.id+'/guided');
  const {h,m,r,R,k,R2}=task.meta;
  const mistakes={
   linear:[-r,r,-r], 'positive-roots':[m,1-m,0], modules:[h,2,1], hole:[0,h,2*h],
   tangent:[k,R2,2*R2], system:[1,R,0,R*R,-R,2*R*R,-R]
  }[task.meta.family];
  const submit=async value=>{
   d.querySelector('#step-answer').value=String(value);
   d.querySelector('#step-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
   await wait();
  };
  for(const [i,step] of task.steps.entries()){
   const key=task.id+' step '+i;
   await submit(mistakes[i]);
   const note=d.querySelector('#feedback').textContent;
   assert.ok(note.endsWith(step.hint),key+' '+note);
   d.querySelector('#step-hint').click();
   await wait();
   assert.equal(d.querySelector('#step-advice').textContent,step.revisit,key);
   await submit(step.answers[0]);
   assert.equal(w.ProfilePartTwoApp.store.read(task.id).solvedSteps.length,i+1,key);
  }
  assert.equal(d.querySelector('#step-form'),null,task.id);
 }
});
test('A correct singleton and incorrect maximum get help on the maximum only',async t=>{
 const {w,d}=await part(t,'task/param-system-4/independent');
 const wait=()=>new Promise(resolve=>setImmediate(resolve));
 d.querySelector('#final-0').value='{-6}';
 d.querySelector('#final-1').value='3';
 for(let i=0;i<2;i++){
  d.querySelector('#final-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
  await wait();
 }
 assert.match(d.querySelector('#feedback').textContent,/Хочу подсказку/);
 assert.equal(d.querySelector('#field-help'),null);
 d.querySelector('#request-help').click();
 await wait();
 assert.equal(d.querySelector('#field-help-0').hidden,true);
 assert.equal(d.querySelector('#field-help-1').hidden,false);
 assert.match(d.querySelector('#field-help-1').textContent,/достижимость/);
 assert.ok(w.ProfilePartTwoApp.store.read('param-system-4').helped);
});
test('A repeated linear mistake prompts the first step without printing the excluded value',()=>{
 for(const t of models.find(l=>l.id==='param-linear').tasks){
  assert.match(t.steps[2].revisit,/первому шагу/);
  assert.ok(!t.steps[2].revisit.includes(String(t.meta.r)));
 }
});
test('A control returns to the same draft. No method is disclosed by wrong answers',async t=>{
 const {w,d,go}=await part(t,'fipi/2027/18');
 const wait=()=>new Promise(resolve=>setImmediate(resolve));
 const control=()=>{
  const h=[...d.querySelectorAll('h2')].find(e=>e.textContent==='Проверка без подсказок');
  return [...h.parentElement.querySelectorAll('a')];
 };
 const original=control().map(a=>a.hash);
 for(const [i,hash] of original.entries()){
  const id=hash.split('/')[1];
  const task=w.ProfilePartTwoApp.byTask.get(id).task;
  const fields=w.ProfilePartTwoState.independentSet(task);
  async function submit(correct){
   fields.forEach((f,j)=>{d.getElementById('final-'+j).value=String(correct?f.answers[0]:999);});
   d.getElementById('final-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
   await wait();
  }
  await go(hash.slice(1));
  await submit(false);
  const note=d.getElementById('feedback').textContent;
  assert.match(note,/Проверьте поле/);
  assert.ok(!note.includes(fields[0].feedback),id);
  assert.equal(d.getElementById('field-help'),null);
  await go('fipi/2027/18');
  assert.equal(control()[i].hash,hash);
  assert.match(control()[i].textContent,/продолжить/);
  await go(hash.slice(1));
  assert.equal(d.getElementById('final-0').value,'999');
  await submit(true);
  assert.ok(w.ProfilePartTwoApp.store.read(id).independent,id);
  await go('fipi/2027/18');
  assert.notEqual(control()[i].hash,hash);
 }
});
test('A modulus equality is graded as a set of parameters, exactly, never as |x| or a negative radius',()=>{
 const api=require('../ege-profil/part-two/state.js');
 for(const task of models.find(l=>l.id==='param-tangent').tasks){
  const field=api.independentSet(task)[0],k=2*task.meta.k;
  for(const sample of [`|a|=${k}`,`| а | = ${k*2}/2`,`${k},00=|a|`,`a=±${k}`,`|a|=−${k}/−1`]){
   assert.ok(api.recognize(field,sample).recognized,sample);
   assert.ok(api.openAnswer(field,sample).correct,sample);
  }
  for(const sample of [`|a|=-${k}`,`|a|=${k}.0000000000000001`,'|a|=0']){
   assert.ok(api.recognize(field,sample).recognized,sample);
   assert.equal(api.openAnswer(field,sample).correct,false,sample);
  }
  for(const sample of [`|x|=${k}`,`|a|=${k}/0`,`|a|=±${k}`,`|a|=${k}=1`])assert.equal(api.recognize(field,sample).recognized,false,sample);
 }
 assert.equal(api.recognize({answerFormat:'complete-set',variable:'x'},'|a|=10').recognized,false);
});
test('Rehearsal distinguishes both ends, weak maximum, noninteger, negative D and negative product',()=>{
 for(let i=0;i<3;i++){
  const q=bank[18](i),{limit}=q.parameterRoots;
  assert.equal(feedback(q,String(limit-1)),null);
  assert.equal(feedback(q,'0').first,true);
  assert.match(feedback(q,'0').context,/нулевой/);
  assert.equal(feedback(q,'0').message,q.steps[1][0]);
  assert.equal(feedback(q,'0',0),null);
  assert.equal(feedback(q,String(limit),1),null);
  assert.match(feedback(q,String(limit)).message,/дискриминант/);
  assert.match(feedback(q,String(limit),-1,false,true).message,/² = 0/);
  assert.match(feedback(q,String(limit-2)).message,/увеличить/);
  assert.match(feedback(q,String(limit+1)).message,/отрицателен/);
  assert.match(feedback(q,'-1/2').message,/произведение/);
  assert.match(feedback(q,'-1/-2').message,/целым/);
  assert.ok(feedback(q,'1/0').format);
  assert.equal(feedback(bank[19](i),String(bank[19](i).answer)),null);
 }
});

async function rehearsal(t,key='18',saved){
 const dom=new JSDOM('<template id="profile-practice-style"><style></style></template><button></button>',{
  url:'https://mathexam.space/ege-profil/',runScripts:'outside-only'});
 const w=dom.window,d=w.document;
 t.after(()=>w.close());
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 w.MathExamTrainerOffline=true;
 for(const file of ['deep.js','practice.js'])w.eval(read('rehearsal/'+file));
 const storage='mathexam.profile.rehearsal.v1.'+key;
 if(saved)w.localStorage.setItem(storage,saved);
 const launch=await w.ProfilePractice.prepare(null,d.querySelector('button'));
 launch({ids:[key],key,fill(){},last:'last',change:async()=>{}});
 const root=d.querySelector('[data-profile-practice]').shadowRoot;
 const find=selector=>root.querySelector(selector);
 const write=(selector,text)=>{
  find(selector).value=text;
  find(selector).dispatchEvent(new w.Event('input'));
 };
 function send(text){
  write('#value',text);
  find('form').dispatchEvent(new w.Event('submit',{cancelable:true}));
  return find('#message')?.textContent;
 }
 return {find,send,write,saved:()=>w.localStorage.getItem(storage)};
}
test('9 → 9 → 0, save and resume, reason as plain text, transfer and next condition',async t=>{
 const f=await rehearsal(t);
 f.write('#reason','<i>проверю границы</i>');
 assert.match(f.send('9'),/дискриминант/);
 assert.match(f.send('9'),/² = 0/);
 const g=await rehearsal(t,'18',f.saved());
 assert.match(g.find('#message').textContent,/² = 0/);
 g.find('#message button').click();
 assert.match(g.find('#message .good').textContent,/одна|только/);
 assert.match(g.send('0'),/нулевой/);
 assert.equal(g.find('form > button').hidden,false);
 g.find('form > button').click();
 assert.match(g.find('#step').textContent,/Шаг 2/);
 g.send('9');
 g.send('8');
 assert.match(g.find('#status').textContent,/с помощью/);
 assert.match(g.find('main').textContent,/<i>проверю границы<\/i>/);
 assert.equal(g.find('i'),null);
 const transfer=(value)=>{
  g.write('#transfer',value);
  g.find('details button').click();
  assert.match(g.find('details .good').textContent,/Верно/);
 };
 transfer('-1');
 g.find('.primary').click();
 assert.equal(g.find('#reason').value,'');
 assert.equal(g.find('#message').textContent,'');
 g.send('15');
 assert.match(g.find('#status').textContent,/первой попытки/);
 transfer('16');
 g.find('.primary').click();
 g.send('24');
 transfer('0');
});
test('Equivalent fractions repeat a boundary error. No #18 controls on #19',async t=>{
 const f=await rehearsal(t);
 f.send('9');
 assert.match(f.send('-18/-2'),/² = 0/);
 const g=await rehearsal(t,'19');
 assert.equal(g.find('#reason'),null);
 g.send(String(bank[19](0).answer));
 assert.equal(g.find('#transfer'),null);
 assert.match(g.find('#status').textContent,/первой попытки/);
});
