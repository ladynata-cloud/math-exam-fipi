'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const folder=path.join(__dirname,'../ege-profil/part-two');
const pause=()=>new Promise(resolve=>setImmediate(resolve));
async function page(t,hash){
 const dom=new JSDOM(fs.readFileSync(path.join(folder,'index.html'),'utf8'),{
  url:'https://mathexam.space/ege-profil/part-two/#'+hash,runScripts:'outside-only',pretendToBeVisual:true
 });
 const w=dom.window,d=w.document;
 t.after(()=>w.close());
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.scrollTo=()=>{};
 for(const s of d.querySelectorAll('script[src]')){
  const src=s.getAttribute('src').split('?')[0];
  if(!src.startsWith('/assets/'))w.eval(fs.readFileSync(path.resolve(folder,src),'utf8'));
 }
 const {store,byTask,render}=w.ProfilePartTwoApp;
 async function settle(){await store.flush();await pause();await store.flush();await pause();}
 const at=selector=>{const el=d.querySelector(selector);assert(el,selector);return el;};
 const enter=(selector,value)=>{
  const el=at(selector);el.value=String(value);el.dispatchEvent(new w.Event('input',{bubbles:true}));
 };
 const click=async selector=>{at(selector).click();await settle();};
 await settle();return {store,d,at,enter,click,byTask,render,settle};
}

test('invalid and incorrect guided input are handled at that step, then focus follows progress',async t=>{
 const id='h12-monthly-balance-5';
 const {store,d,at,enter,click,byTask}=await page(t,'task/'+id+'/guided');
 const task=byTask.get(id).task;
 const submit=()=>click('#step-form button[type=submit]');
 enter('#step-answer','1/0');await submit();
 assert.equal(store.read(id).attemptCount,0);
 assert.match(at('#step-form #feedback').textContent,/формат/);
 enter('#step-answer','10');await submit();
 assert.equal(at('#step-form #feedback').textContent,task.steps[0].hint);
 assert.equal(at('#step-answer').value,'10');assert.equal(store.read(id).wrong,1);
 await click('#step-hint');
 assert.equal(at('#step-answer').value,'10');
 assert.equal(at('#step-advice').textContent,task.steps[0].hint);
 for(const step of task.steps){
  enter('#step-answer',step.answers[0]);await submit();
  assert.equal(d.activeElement.id,d.querySelector('#step-answer')?'step-answer':'final-0');
 }
 assert.equal(store.read(id).solvedSteps.length,task.steps.length);
 await click('#request-help');
 assert(at('#field-help-0').textContent.includes(task.finalHints[0]));
 assert(!store.read(id).completed);
});

test('an incorrect second field targets its own advice, preserving work and independent status',async t=>{
 const id='p2-15-section-volume-4';
 const {store,d,at,enter,click,byTask,render,settle}=await page(t,'task/'+id+'/independent');
 const task=byTask.get(id).task;
 enter('#final-0',task.final[0].answers[0]);enter('#final-1','999');
 await click('#final-form button[type=submit]');
 assert.equal(at('#final-1').getAttribute('aria-invalid'),'true');
 assert(!d.querySelector('#field-help'));assert(!store.read(id).helped);
 await click('#request-help');
 assert(store.read(id).helped);
 assert(at('#field-help-0').hidden);assert(!at('#field-help-1').hidden);
 assert(at('#field-help-1').textContent.includes(task.finalHints[1]));
 assert.equal(at('#final-1').value,'999');
 await click('[data-cue="0"]');await click('#field-back');
 assert.equal(d.activeElement.id,'final-0');
 await render();await settle();
 assert(!at('#field-help-1').hidden);
 enter('#final-1',task.final[1].answers[0]);await click('#final-form button[type=submit]');
 assert(store.read(id).completed);assert(!store.read(id).independent);
});

test('from inequalities through written finance to plane geometry, favour a fresh self-test',async t=>{
 const {store,at,render,settle}=await page(t,'lesson/p16-cancelled-hole');
 assert.equal(at('.next a').hash,'#lesson/h12-monthly-balance');
 const other=await page(t,'lesson/h12-equal-annual-payments');
 assert.equal(other.at('.next a').hash,'#lesson/p2-18-similarity');
 const id='p16-cancelled-hole-';
 assert.equal(at('[data-self-check]').hash,'#task/'+id+'4/independent');
 await store.patch(id+'4',r=>{r.drafts.openFinal='[2;3)';});
 await render();await settle();
 assert.equal(at('[data-self-check]').hash,'#task/'+id+'5/independent');
 await store.patch(id+'5',r=>{r.helped=true;});await store.patch(id+'6',r=>{r.helped=true;});
 await render();await settle();
 assert.equal(at('[data-self-check]').hash,'#task/'+id+'4/independent');
 assert.match(at('[data-self-check]').textContent,/Продолжить/);
});
