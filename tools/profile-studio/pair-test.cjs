'use strict';
// Local studio only, with generated drafts in an isolated Chromium context.
const assert=require('node:assert/strict');
const http=require('node:http');
const {chromium}=require('playwright');
const {tasks}=require('../../assets/profile-workshops/pair/content.js');
const {pairPrompts}=require('../../ege-profil/masterskaya/pairs.js');
const server=http.createServer(require('./preview.cjs').handler);
const answers={
 14:[['20','3/5'],['15','8']],
 17:[['125','320'],['77','324']],
 18:[['2','(3;7]'],['2','[6;11]']],
 19:[['7','32'],['6','16']]
};
const stage=i=>i?'pair-b':'pair-a';
const hash=(n,i)=>'#lesson/'+n+'/'+stage(i);
const draft=(n,i)=>'Проба <b>'+n+'-'+'АБ'[i]+'</b>\nПроверю оба значения & обоснование.';

async function run(browser,width){
 const origin='http://127.0.0.1:'+server.address().port;
 const base=origin+'/ege-profil/masterskaya/';
 const page=await browser.newPage({viewport:{width,height:840},hasTouch:width<760,reducedMotion:'reduce',serviceWorkers:'block'});
 page.setDefaultTimeout(8000);
 await page.clock.install();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
 await page.route('**/*',route=>{
   const r=route.request();
   if(new URL(r.url()).origin===origin&&r.method()==='GET')return route.continue();
   errors.push(r.method()+' '+r.url());
   return route.abort();
 });
 const root=page.locator('main .ab-root');
 const fields=['step','result'].map(name=>root.locator('.ab-form input[name='+name+']'));
 const note=root.locator('.ab-form textarea');
 const feedback=root.locator('.ab-feedback[role=status]');
 const hint=root.locator('button.ab-hint');
 const more=root.locator('.ab-hints p');
 const read=()=>Promise.all([...fields,note].map(el=>el.inputValue()));
 let mistakes=0,hints=0;

 async function ready(n,i){
   await page.locator('.ab-root[data-stage="'+stage(i)+'"]').waitFor();
   assert.equal(page.url(),base+hash(n,i));
   assert.equal(await root.locator('.ab-stem').innerText(),tasks[n][i].problem);
   assert.equal(await root.locator('.ab-switch [aria-current=page]').getAttribute('href'),hash(n,i));
   assert.equal(await page.locator('main h1').count(),1);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),hash(n,i)+' overflow at '+width);
 }

 async function exercise(n,i){
   const {task,question}=pairPrompts(n,i),key=hash(n,i),values=answers[n][i];
   await ready(n,i);
  await page.locator('.draft-consent input').check();
   assert.deepEqual(await read(),['','',''],key);
   assert.equal(await more.count(),0);
   assert.equal(await root.locator('.ab-proof[open]').count(),0);
   await note.fill(draft(n,i));
   await root.locator('.ab-check').click();
   assert.equal(await root.locator('.ab-history').textContent(),'');
   assert.equal(await fields[0].getAttribute('aria-invalid'),'true');
   await fields[1].fill(values[1]);
   for(const [j,f] of task.fields.entries()){
     const list=j?task.followHints:task.hints;
     for(const [wrong,message] of [[f.wrong,f.feedback],...Object.entries(f.extras)]){
       await fields[j].fill(wrong);
       await fields[j].press('Enter');
       assert.equal(await root.locator('.ab-match').count(),0);
       assert.equal(await fields[j].getAttribute('aria-invalid'),'true',key+' '+wrong);
       assert((await feedback.innerText()).endsWith(message),key+' '+wrong);
       assert.equal(await fields[j].evaluate(el=>el===document.activeElement),true,key+' focus '+wrong);
       if(await root.locator('.ab-check').isDisabled()){
         assert.match(await root.locator('.boundary-pause').innerText(),/граничное значение/);
         await page.clock.fastForward(12500);
       }
       mistakes++;
     }
     assert.equal(await more.count(),0,key+' stale hints');
     for(const count of [1,2]){
       await hint.click();
       assert.deepEqual(await more.allInnerTexts(),list.slice(0,count),key);
       hints++;
     }
     assert.equal(await hint.getAttribute('aria-disabled'),'true');
     await fields[j].fill(values[j]);
     assert.equal(await feedback.textContent(),'');
   }
   if(n===18){
     await fields[1].fill('a = '+values[1]);
     await fields[1].press('Enter');
     assert.match(await feedback.innerText(),/принадлежит/);
     await fields[1].fill(values[1]);
   }
   await root.locator('.ab-check').click();
   assert.equal(await root.locator('.ab-match').count(),1,key);
   assert((await feedback.innerText()).includes(question??task.teacher));
   assert.equal(await root.locator('.ab-proof[open]').count(),0);
   await root.locator('.ab-proof > summary').click();
   assert.deepEqual(await root.locator('.ab-proof > div > p').allInnerTexts(),[...task.proof,task.teacher]);
   await page.locator('.save-panel button').click();
   await page.locator('.save-panel [role=status] a[href="#book"]').click();
   const link=page.locator('.entry a[href="'+key+'"]');
   await link.click();
   await ready(n,i);
   assert.deepEqual(await read(),[...values,draft(n,i)],key+' on return');
 }

 try{
   for(const n of [14,17,18,19]){
     await page.goto(base+'#lesson/'+n+'/solve');
     const regular=page.locator('.pw-action form textarea');
     await regular.fill('Обычное занятие '+n);
     await page.locator('.ab-entry a[href="'+hash(n,0)+'"]').click();
     await exercise(n,0);
     await root.locator('.ab-next').click();
     await exercise(n,1);
     await root.locator('.ab-switch a[href="'+hash(n,0)+'"]').click();
     await ready(n,0);
     assert.deepEqual(await read(),[...answers[n][0],draft(n,0)]);
     await root.locator('.ab-back').click();
     assert.equal(await regular.inputValue(),'Обычное занятие '+n);
     assert.equal(page.url(),base+'#lesson/'+n+'/solve');
   }
   await page.locator('.notebook').click();
   await page.locator('.entries').waitFor();
   await page.reload();
   await page.locator('.entries').waitFor();
   assert.equal(await page.locator('.entry').count(),8);
   for(const n of [14,17,18,19])for(const i of [0,1]){
     const key=hash(n,i);
     const entry=page.locator('.entry').filter({has:page.locator('a[href="'+key+'"]')});
     assert.equal(await entry.count(),1,key);
     assert((await entry.innerText()).includes(tasks[n][i].problem),key);
     const saved=entry.locator('.versions section').last();
     const labels=tasks[n][i].fields.map((f,j)=>f.label+' — '+answers[n][i][j]);
     assert.equal(await saved.locator('div').first().textContent(),[draft(n,i),...labels].join('\n'),key);
     assert.equal(await saved.locator('b').count(),0);
     assert.match(await saved.locator('small').textContent(),/подсказка.*доказательство/);
   }
   // Autosave is separate from the notebook and from the isolated tab copies.
   assert.deepEqual(await page.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith('mathexam:proof:'))),[]);
   const copies=()=>page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('mathExam.studio.1.draft.18:pair-')).sort());
   const remove=async()=>{
     page.once('dialog',d=>d.accept());
     await root.locator('.draft-state button').click();
   };
   for(const i of [0,1]){
     await page.goto(base+hash(18,i));
     await ready(18,i);
     assert.equal(await root.locator('.ab-back').getAttribute('href'),'#lesson/18/try');
     assert.deepEqual(await read(),[...answers[18][i],draft(18,i)]);
     await note.fill(draft(18,i)+' · дополнение');
   }
   assert.deepEqual(await copies(),['mathExam.studio.1.draft.18:pair-a','mathExam.studio.1.draft.18:pair-b']);
   await page.reload();
   for(const i of [1,0]){
     if(!i)await root.locator('.ab-next').click();
     await ready(18,i);
     assert.deepEqual(await read(),[...answers[18][i],draft(18,i)+' · дополнение']);
     await remove();
   }
   assert.deepEqual(await copies(),[]);
   await page.reload();
   await ready(18,0);
   assert.deepEqual(await read(),['','','']);
   const save=page.locator('.save-panel button');
   const receipt=page.locator('.save-panel [role=status] a');
   const version=page.locator('.entry').first().locator('.versions section');
   // An experiment and an empty field prompt are not feedback.
   await fields[0].fill('2');
   await root.locator('[data-delta="0.5"]').click();
   await root.locator('.ab-check').click();
   await fields[1].fill('(3;7]');
   await note.fill('У левого конца нет точки.');
   await root.locator('.ab-check').click();
   await save.click(); await receipt.click();
   assert.match(await version.first().innerText(),/У левого конца нет точки/);
   assert.match(await version.first().innerText(),/\(3;7\]/);

   await page.goto(base+hash(19,0));
   await remove();await page.reload();await ready(19,0);
   await fields[0].fill('6');await fields[1].fill('25');
   await note.fill('Разобью на пары.');
   await root.locator('.ab-check').click();
   await root.locator('.ab-proof > summary').click();
   await fields[0].fill('7');await fields[1].fill('32');
   await note.fill('Две карточки остались вне пар.');
   await root.locator('.ab-check').click();
   await page.reload();await ready(19,0);
   await save.click();await receipt.waitFor();
   await root.locator('.deck button').first().click();
   await receipt.click();
   assert.match(await version.first().innerText(),/Разобью на пары\.[\s\S]*— 6[\s\S]*— 25/);
   assert.match(await version.last().innerText(),/вне пар\.[\s\S]*— 7[\s\S]*— 32/);
   assert.match(await version.last().innerText(),/доказательство/);
   // A legacy session knows whether a check occurred but has no initial writing.
   await page.evaluate(()=>{
     const k='mathexam:proof:v1:studio:19:pair-a',record=JSON.parse(localStorage.getItem('mathExam.studio.1.draft.19:pair-a'));
     delete record.initial;sessionStorage.setItem(k,JSON.stringify(record));
   });
   await page.reload();
   await page.goto(base+hash(19,0));
   await save.click();await receipt.click();
   assert.match(await version.first().innerText(),/нет первой записи/);
   assert.match(await version.last().innerText(),/вне пар/);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'px, 8 tasks,',mistakes,'diagnoses,',hints,'hints, proofs, return routes, 8 notebook copies and automatic drafts and legacy tab copies');
 }finally{await page.close();}
}

(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
   browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
   for(const width of [1280,390])await run(browser,width);
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
