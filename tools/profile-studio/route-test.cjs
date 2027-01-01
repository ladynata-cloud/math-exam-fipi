'use strict';
// End-to-end checks of the assembled studio. Node 24, Playwright and Chromium.
const {chromium}=require('playwright');
const {handler}=require('./preview.cjs');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {transfer}=require('../../ege-profil/masterskaya/transfer.js');
const {proofs}=require('../../ege-profil/masterskaya/proofs.js');
const nums=[14,17,18,19], cards=Object.values(transfer).flat();
const routes=[...[13,15,16].map(n=>'lab/'+n),
 ...Object.keys(require('../../ege-profil/masterskaya/variations.js').variations).map(key=>'beyond/'+key),'home','lab','review','repeat','book',
 ...nums.flatMap(n=>['try','steps','solve','quick','pair-a','pair-b',...n>=18?['bridge']:[],'again'].map(s=>'lesson/'+n+'/'+s)),
 ...nums.map(n=>'lab/'+n),...nums.map(n=>'beyond/'+n),
 ...nums.flatMap(n=>proofs[n].map((p,i)=>'review/'+n+'/'+(i+1))),
 ...cards.map(c=>'repeat/'+c.code.slice(2))];
const name='mathExam.studio.1.';
const server=http.createServer(handler);
let base;
const errors=[];
async function visit(p,route){
 await p.goto(base+'#'+route);
 await p.waitForFunction(hash=>location.hash==='#'+hash&&document.querySelector('header nav')&&
  document.title===((hash==='home'?'Мастерская решений':document.querySelector('main h1')?.textContent)+' · MathExam'),route);
 // Wait until hashchange has rendered the new main, even if the H1 stayed the same.
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}
function listen(p){
 p.setDefaultTimeout(9500);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status());});
 p.on('request',r=>{if(!r.url().startsWith(base.split('/ege-profil/')[0]+'/')&&!r.url().startsWith('data:'))errors.push('External request '+r.url());});
}
async function layout(browser,width){
 const p=await browser.newPage({viewport:{width,height:920},hasTouch:width<769,reducedMotion:'reduce'});
 listen(p);
 try{
 for(const route of routes){
   await visit(p,route);
   const visible=await p.evaluate(async()=>{
     await document.fonts.ready;
     const b=document.documentElement;
     return [b.scrollWidth<=innerWidth+1,document.querySelectorAll('main h1').length,
       [...document.querySelectorAll('main a[href],main button,main summary')].filter(el=>el.offsetWidth&&el.clientWidth&&el.scrollWidth>el.clientWidth+3).map(x=>x.textContent.slice(0,60))];
   });
   assert.deepEqual(visible,[true,1,[]],route+' '+width+' '+JSON.stringify(visible));
 }
 console.log('PASS',routes.length,'routes',width);
 }finally{await p.close();}
}
async function lessonFlow(p){
 await visit(p,'home');
 for(const i of [0,1,2]){
   await p.locator('.faces button').nth(i).click();
   assert.equal(await p.locator('.projection b').first().textContent(),['AC','AB₁','AD₁'][i]);
 }
 await p.locator('#wonder').press('Enter');
 await p.locator('#answer button').nth(2).press('Enter');
 assert.match(await p.locator('#answer [role=status]').textContent(),/Верно/);
 for(const n of nums){
  const m=require('../../assets/profile-workshops/'+n+'.js');
  for(const [stage,type] of Object.entries({solve:'independent',bridge:'bridge',again:'transfer'})){
   const task=m.lesson[type];
   if(!task)continue;
   await visit(p,'lesson/'+n+'/'+stage);
   const field=p.locator('.pw-action form textarea');
   const input=p.locator('.pw-action form input');
   await field.fill('Первый ход '+n+' '+stage);
   const help=p.locator('.pw-action .pw-prompt');
   await help.evaluate(d=>{d.open=true;d.open=false});
   await field.fill('Второй ход '+n);
   assert.equal(await p.locator('.pw-draft').textContent(),'Первый ход '+n+' '+stage);
   assert.match(await p.locator('.pw-assisted').textContent(),/вопрос/);
   if(n===18){
      await input.fill('а = '+task.answer);await input.press('Enter');
      assert.match(await p.locator('form+.pw-feedback').textContent(),/множество/);
   }
   await input.fill(task.answer);await input.press('Enter');
   assert(await p.locator('form+.pw-right').count());
   await p.locator('.pw-check summary').click();
   await p.locator('.pw-check input').first().check();
   await input.fill('99');
   assert(!await p.locator('.pw-check input').first().isChecked());
   assert.equal(await p.locator('form+.pw-feedback').innerText(),'');
   await p.locator('.pw-stages a').first().click();
   await p.goBack();await input.waitFor();
   assert.equal(await field.inputValue(),'Второй ход '+n);
  }
 }
 console.log('PASS 10 lesson fields, switching, first draft, boundaries, reset');
}
async function reasoning(p){
 let total=0;
 for(const n of nums)for(const [i,t] of proofs[n].entries()){
   await visit(p,'review/'+n+'/'+(i+1));
   assert(!await p.locator('.extra:not(.challenge) h2').isVisible());
   const more=p.locator('.challenge');
   if((n===17&&i===0)||(n===14&&i===1)){
     assert.equal(await more.count(),1);
     assert(!await more.locator('svg').isVisible());
     await more.locator(':scope > summary').click();
     assert(!await more.locator('svg').isVisible());
     await more.locator('details summary').click();
     assert(await more.locator('svg').isVisible());
     assert.equal(await more.locator('.counter-row p').count(),3);
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   }else assert.equal(await more.count(),0);
   await p.locator('.work textarea').fill('Подумай ещё');
   await p.locator('.options summary').click();
   for(const [index,c] of t.choices.entries()){
     await p.locator('.choices button').nth(index).click();
     assert.equal(await p.locator('.response').textContent(),'');
     await p.locator('.verify-opinion').click();
     assert.equal(await p.locator('.response').evaluate(el=>el.classList.contains('success')),c.correct);
     assert((await p.locator('.response').textContent()).endsWith(c.feedback.replace(/^Верно[.] /,'')));
     total++;
   }
   await p.locator('.extra:not(.challenge)>summary').click();
   assert.equal(await p.locator('.extra:not(.challenge) h2').textContent(),t.extension);
   await p.locator('.extra:not(.challenge) details summary').click();
   assert.equal(await p.locator('.extra:not(.challenge) details p').textContent(),t.extensionAnswer);
 }
 console.log('PASS 12 proofs and extensions,',total,'diagnoses');
}
async function repeat(p){
 await p.clock.install();
 let total=0;
 for(const t of cards){
   await visit(p,'repeat/'+t.code.slice(2));
   const draft=p.locator('form textarea'),answer=p.locator('form [name=result]');
   await p.locator('.fix').click();assert(await draft.evaluate(el=>el===document.activeElement));
   await draft.fill('До подсказки');
   await p.locator('.fix').click();
   await draft.fill('Уточнение');
   assert.equal(await p.locator('.first div').innerText(),'До подсказки');
   if(t.count){
     const count=p.locator('form [name=count]');
     await answer.fill(t.answer);
     await answer.press('Enter');
     assert.equal(await p.locator('form .success').count(),0);
     assert.match(await p.locator('form .response').innerText(),/оба поля/);
     assert.equal(await p.locator('.assist').textContent(),'');
     await count.fill(t.code==='К-46'?'13':'10');
     await count.press('Enter');
     assert.equal(await count.getAttribute('aria-invalid'),'true');
     assert.equal(await p.locator('form .success').count(),0);
     if(t.code==='К-46'){
       assert.match(await p.locator('form .response').innerText(),/в этом списке/);
       await answer.fill('142');
       await answer.press('Enter');
       assert.equal(await p.locator('form .response').innerText(),t.count.mistakes['13']);
     }
     await count.fill(t.code==='К-46'?'14':'9');
   }
   for(const [v,msg] of Object.entries(t.mistakes)){
     await answer.fill(v);await answer.press('Enter');
     assert.equal(await p.locator('form .response').textContent(),msg);
     if(await p.locator('form [type=submit]').isDisabled()){
       assert.match(await p.locator('.boundary-pause').innerText(),/граничное значение/);
       await p.clock.fastForward(12500);
     }
     total++;
   }
   if(t.code==='К-71') {
     for(const [response,ok] of [['(4;6,5) ∪ (13/2;8]',0],['(4;6,5] ∪ (13/2;8]',1],['(4;6,5] ∪ [6;8]',1]]) {
       await answer.fill(response);await answer.press('Enter');
       assert.equal(await p.locator('form .success').count(),ok,response);
       if(await p.locator('form [type=submit]').isDisabled())await p.clock.fastForward(12500);
     }
   }
   for(const [i,hint] of t.hints.entries()){
     const item=p.locator('.help>details').nth(i+1);
     await item.locator('summary').click();
     assert.equal(await item.locator('p').innerText(),hint);
   }
   await answer.fill(t.answer);await answer.press('Enter');
   assert.equal(await p.locator('form .success').count(),1);
   if(t.count){
     const count=p.locator('form [name=count]');
     await count.fill('6');
     assert.equal(await p.locator('form .success').count(),0);
     await count.fill(t.count.answer);await count.press('Enter');
     await p.locator('.save-panel button').click();
     await p.locator('.save-panel [role=status] a').waitFor();
     await p.locator('.model>summary').click();
     assert.equal(await p.locator('.save-panel [role=status] a').count(),0);
     await p.locator('.model>summary').click();
     const saved=await p.evaluate(key=>JSON.parse(Object.values(localStorage).find(x=>x.includes('"id":"'+key+'"'))),'repeat/'+t.code.slice(2));
     assert(saved.answer.includes(t.count.label+' — '+t.count.answer));
     assert(saved.answer.includes(t.label+' — '+t.answer));
     assert(saved.status.includes('Оба числа совпали'));
   }
   await p.locator('.rubric summary').click();
   for(const b of await p.locator('.rubric input').all())await b.check();
   assert.match(await p.locator('.rubric [role=status]').innerText(),/все пункты/);
   await draft.fill('Исправление');assert.equal(await p.locator('.rubric input:checked').count(),0);
   await p.locator('.model>summary').click();
   assert.deepEqual(await p.locator('.model p').allTextContents(),t.solution);
   await p.emulateMedia({media:'print'});
   assert(!await p.locator('.model p').first().isVisible());
   assert(await p.locator('.source').isVisible());
   await p.emulateMedia({media:'screen'});
 }
 console.log('PASS 8 card keys,',total,'errors, 16 hints, rubrics and print separation');
}
async function book(browser,blocked=false){
 const c=await browser.newContext({viewport:{width:390,height:820},reducedMotion:'reduce'});
 if(blocked)await c.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('denied');}});});
 const p=await c.newPage();listen(p);
 const shot=async p=>{
   await p.locator('.save-panel button').click();
   await p.locator('.save-panel [role=status] a').waitFor();
 };
 const records=async p=>p.evaluate(prefix=>Object.keys(localStorage)
   .filter(key=>key.startsWith(prefix+'note.'))
   .map(key=>JSON.parse(localStorage.getItem(key))).sort((a,b)=>b.time-a.time),name);
 const fill=async(p,s)=>p.locator('main form textarea').fill(s);
 try{
 await visit(p,'repeat/46');
 await fill(p,'А <i>первая запись</i>');
 await shot(p);
 await fill(p,'Б');
 await p.locator('.help .model>summary').click();
 await shot(p);
 await p.locator('.notebook').click();
 await p.locator('.entry').first().waitFor();
 assert.equal(await p.locator('.entry').count(),2);
 assert.equal(await p.locator('.entry i').count(),0);
 assert.match(await p.locator('.entry').first().innerText(),/первая запись/);
 if(blocked){
   assert.match(await p.locator('.warn').innerText(),/недоступно/);
   await p.reload();await p.locator('.blank').waitFor();
   console.log('PASS denied storage, in-memory copy and warning');return;
 }
 const dl=p.waitForEvent('download');
 await p.locator('#download').click();
 const file=await dl;
 assert.match(fs.readFileSync(await file.path(),'utf8'),/А <i>первая/);
 await p.reload();await p.locator('.entry').first().waitFor();
 await visit(p,'lesson/18/solve');
 await p.locator('.pw-prompt summary').click();
 await fill(p,'Новая запись');await shot(p);
 const second=await c.newPage();listen(second);
 await visit(second,'repeat/39');await fill(second,'Вторая вкладка');await shot(second);
 await fill(p,'Ещё одна');await shot(p);
 const notes=await records(p);
 assert.equal(notes.length,5);assert.equal(notes[0].first,'Новая запись');assert.match(notes[0].before,/помощь/);
 assert.equal(notes[1].draft,'Вторая вкладка');
 await visit(p,'book');await p.locator('.privacy>summary').click();
 await p.locator('#erase').click();await p.locator('[value=erase]').click();
 await p.locator('.blank').waitFor();
 await visit(p,'repeat/46');assert.equal(await p.locator('main form textarea').inputValue(),'');
 await fill(second,'Только эта запись');await shot(second);
 await p.waitForFunction(prefix=>Object.keys(localStorage).filter(k=>k.startsWith(prefix+'note.')).length===1,name);
 assert.equal((await records(p)).length,1);
 console.log('PASS saved versions, reload, literal text, download, two tabs, explicit wipe');
 }finally{await c.close();}
}
async function dates(browser){
 const p=await browser.newPage({timezoneId:'Europe/Moscow'});listen(p);
 await p.clock.setFixedTime(new Date('2026-12-31T20:58:00Z'));
 await visit(p,'repeat');
 await p.locator('.grouping>summary').click();
 await p.locator('[data-plan-section="18"] [data-plan]').click();
 await p.locator('.card-link[href="#repeat/39"]').filter({hasText:'3 января'}).waitFor();
 assert.match(await p.locator('.card-link[href="#repeat/39"]').textContent(),/3 января/);
 await p.evaluate(()=>Math.random=()=>0);
 await p.locator('.random').click();
 await p.locator('.card-page').waitFor();
 assert(!p.url().includes('/39'));
 await visit(p,'book');
 await p.locator('.schedule').waitFor();
 await p.clock.setFixedTime(new Date('2027-01-02T21:01:00Z'));
 await visit(p,'repeat');
 assert.match(await p.locator('.random').innerText(),/на сегодня/);
 await p.locator('.random').click();await p.locator('.card-page').waitFor();
 assert(p.url().endsWith('/39'));
 console.log('PASS year change, card withheld from random, due by local calendar (simulated dates)');
 await p.close();
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 base='http://127.0.0.1:'+server.address().port+'/ege-profil/masterskaya/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 try{
   const p=await browser.newPage({viewport:{width:1280,height:840},reducedMotion:'reduce'});listen(p);
   await lessonFlow(p);
   await reasoning(p);
   await repeat(p);
   await p.close();
   await book(browser);await book(browser,true);
   await dates(browser);
   for(const w of [320,360,390,768,1024,1440])await layout(browser,w);
   assert.deepEqual(errors,[]);
   console.log('PASS no JS or HTTP failures, zero requests to other origins');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
