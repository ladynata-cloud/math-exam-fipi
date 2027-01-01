'use strict';
// Run with node tools/profile-studio/beyond-test.cjs against the local preview.
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http');
const {chromium}=require('playwright');
const {handler}=require('./preview.cjs');
const {beyond}=require('../../ege-profil/masterskaya/beyond.js');
const server=http.createServer(handler),errors=[];
const numbers=[14,17,18,19];
const link=n=>'a[href="#beyond/'+n+'"]';
const text=s=>s.replace(/\s+/g,' ').trim();
function includesAll(actual,...expected){
 for(const part of expected)assert(part&&text(actual).includes(text(part)),'Missing '+part);
}
function hidden(actual,...answers){
 for(const part of answers)assert(!text(actual).includes(text(part)),'Revealed too soon: '+part);
}
async function fits(p){
 const [page,width]=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
 assert(page<=width+1,p.url()+' is '+page+'px at '+width+'px');
}
async function reader(browser,base,width){
 const p=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce',hasTouch:width<600});
 p.setDefaultTimeout(7000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
 await p.route('**/*',route=>{
   if(route.request().url().startsWith(new URL(base).origin+'/'))return route.continue();
   errors.push('External request '+route.request().url());return route.abort();
 });
 return p;
}
async function fresh(p,n){
 const t=beyond[n];
 await p.locator('.work textarea').waitFor();
 assert.equal(new URL(p.url()).hash,'#beyond/'+n);
 includesAll(await p.locator('.source').innerText(),t.question);
 assert.equal(await p.locator('.work textarea').inputValue(),'');
 assert.equal(await p.locator('.work details[open],details.transfer[open]').count(),0);
 const visible=await p.locator('#main').innerText();
 hidden(visible,t.key,...t.solution,t.ask,t.why);
 // A printed exam number is visible. Keep the method hidden.
 assert(visible.includes('№'+n));
 assert.doesNotMatch(visible,/подоби[еяю]|перпендикуляр|по остаткам|цепочк|выдели[^ ]* (полный )?квадрат/i);
 await fits(p);
}
const notes=(p,n)=>p.evaluate(n=>Object.keys(localStorage)
 .filter(k=>k.startsWith('mathExam.studio.1.note.'))
 .map(k=>JSON.parse(localStorage.getItem(k))).filter(note=>note.id==='beyond/'+n),n);
async function save(p,n){
 assert.deepEqual(await notes(p,n),[],'Only an explicit Save can add a note');
 await p.locator('.deposit .save-panel button').click();
 await p.locator('.save-panel a[href="#book"]').waitFor();
 const rows=await notes(p,n);
 assert.equal(rows.length,1,n);
 assert(rows[0].problem.includes(beyond[n].question));
 return rows[0];
}
async function versions(browser,base){
 const p=await reader(browser,base,320);
 try{
   for(const n of numbers){
     const t=beyond[n];
     await p.goto(base+'#lab');
     await p.locator('.beyond-hub').waitFor();
     const hub=p.locator('.beyond-hub');
     assert.deepEqual(await hub.locator('.numbered-tasks > div > a:first-child').evaluateAll(links=>links.map(a=>a.hash)),
       [13,14,15,16,17,18,19].map(i=>'#beyond/'+i));
     assert.equal(await hub.locator('.story').count(),8);
     hidden(await hub.innerText(),t.key,t.ask,t.why);
     await fits(p);
     await hub.locator(link(n)).click();
     await fresh(p,n);
     const main=p.locator('.work textarea'),follow=p.locator('.transfer textarea');
     const a='Мой первый шаг '+t.code,b='Моя поправка '+t.code;
     const x='Мой довод '+t.code,y='Мой новый довод '+t.code;
     await main.fill(a);
     await p.locator('.work details.model > summary').click();
     assert(await p.locator('.model .solution-fig svg').isVisible());
     includesAll(await p.locator('.work .model').innerText(),t.key,...t.solution);
     hidden(await p.locator('#main').innerText(),t.ask,t.why);
     await main.fill(b);
     await p.locator('details.transfer > summary').click();
     const question=await p.locator('.transfer').innerText();
     includesAll(question,t.ask);hidden(question,t.why);
     await follow.fill(x);
     await p.locator('details.transfer-answer > summary').click();
     includesAll(await p.locator('.transfer-answer').innerText(),t.why);
     await follow.fill(y);
     await fits(p);
     // Printing the condition must hide open solutions and the pupil's own work.
     await p.emulateMedia({media:'print'});
     const sheet=await p.locator('#main').innerText();
     includesAll(sheet,t.question);
     hidden(sheet,t.key,...t.solution,t.ask,t.why,b,y);
     assert.equal(await p.locator('.work:visible,.transfer:visible,.save-panel:visible').count(),0);
     await p.emulateMedia({media:'screen'});
     const row=await save(p,n);
     assert.deepEqual([row.first,row.draft,row.atOpening.blank],[a,b,false]);
     const f=row.follow;
     assert.deepEqual([f.question,f.first,f.draft,f.atOpening.blank,f.revealed],[t.ask,x,y,false,true]);
     assert.match(f.before,/решение задачи/);
     assert.doesNotMatch(f.before,/дополнительный вопрос/);
     const unsaved='Незанесённая правка '+t.code;
     await follow.fill(unsaved);
     assert.equal(await p.locator('.save-panel a').count(),0);
     assert.deepEqual(await notes(p,n),[row]);
     await p.locator('a.notebook').click();
     await p.locator('.entry '+link(n)).waitFor();
     // A route change and a reload keep the live draft separate from the saved copy.
     await p.locator('.entry '+link(n)).click();
     assert.equal(await follow.inputValue(),unsaved);
     await p.locator('a.notebook').click();
     await p.locator('.entry '+link(n)).waitFor();
     await p.reload();
     const entry=p.locator('.entry').filter({has:p.locator(link(n))});
     includesAll(await entry.locator('.versions').first().innerText(),a,b,row.help);
     includesAll(await entry.locator('.follow-note').innerText(),t.ask,x,y,f.help);
     await fits(p);
     const pending=p.waitForEvent('download');
     await p.locator('#download').click();
     const txt=fs.readFileSync(await (await pending).path(),'utf8');
     includesAll(txt,t.question,a,b,row.help,t.ask,x,y,f.help);
     hidden(txt,unsaved,t.key,t.why);
     await entry.locator(link(n)).click();
     assert.equal(await main.inputValue(),b);
     assert.equal(await follow.inputValue(),unsaved);
     assert.deepEqual(await notes(p,n),[row]);
     assert.equal(await p.locator('.model[open]').count(),0);
   }
   console.log('PASS 4 tasks at 320px, disclosures, two drafts per question, notebook, TXT and return.');
 }finally{await p.close();}
}
async function chronology(browser,base){
 const p=await reader(browser,base,1280);
 try{
   for(const n of numbers){
     await p.goto(base+'#lab/'+n);
     await p.locator('#main '+link(n)).click();
     await fresh(p,n);
     if(n===17)await p.locator('.work .on-paper').check();
     if(n!==14)await p.locator('details.transfer > summary').click();
     if(n===17||n===19){
       if(n===19)await p.locator('.transfer .on-paper').check();
       const row=await save(p,n);
       assert.deepEqual([row.oral,row.follow.oral],[n===17,n===19]);
       // Reading the extra question can give the first problem away.
       // It is not an answer to the extra question itself.
       assert.equal(row.atOpening.oral,n===17);
       assert.equal(row.follow.atOpening,null);
       assert.equal(row.follow.revealed,false);
       assert.match(row.help,/дополнительный вопрос/);
       assert.doesNotMatch(row.help,/решение задачи|ответ на дополнительный вопрос/);
       assert.doesNotMatch(row.follow.before,/дополнительный вопрос/);
       continue;
     }
     // A rapid open/close can coalesce into one "toggle" event. It still counts.
     const summary=n===14?'.work .model':'.transfer-answer';
     await p.locator(summary+' > summary').evaluate(s=>{s.click();s.click();});
     assert.equal(await p.locator(summary+'[open]').count(),0);
     await p.locator((n===14?'.work':'.transfer')+' textarea').fill('Запись после сверки');
     const row=await save(p,n);
     const seen=n===14?row:row.follow;
     assert.equal(seen.atOpening.blank,true);
     assert.equal(seen.first,'Запись после сверки');
     assert.match(seen.before,/поле было пустым/);
     if(n===14){
       assert.match(row.help,/решение задачи/);
       assert.equal(row.follow,null);
     }else{
       assert.match(row.help,/ответ на дополнительный вопрос/);
       assert.equal(row.follow.revealed,true);
     }
   }
   console.log('PASS 4 lab links, independent oral marks, question vs solution and rapid answer disclosures.');
 }finally{await p.close();}
}
async function solo(browser,base){
 const p=await reader(browser,base,320);
 try{
   await p.goto(base+'#beyond/17');
   const cycle=[17,18,19,13,14,15,16];
   for(const [index,n] of cycle.entries()){
     if(!beyond[n]){
        await p.locator('.work textarea').fill('Моя новая задача '+n);
        await p.locator('.next '+link(cycle[(index+1)%cycle.length])).click();
        continue;
     }
     await fresh(p,n);
     const idea='Моё решение '+beyond[n].code;
     await p.locator('.work textarea').fill(idea);
     const row=await save(p,n);
     assert.deepEqual([row.first,row.draft,row.atOpening,row.follow],[idea,idea,null,null]);
     assert.match(row.help,/не открывались/);
     await p.locator('.next '+link(cycle[(index+1)%cycle.length])).click();
   }
   assert.equal(await p.locator('.work textarea').inputValue(),'Моё решение '+beyond[17].code);
   console.log('PASS complete unaided cycle with a separate draft and record for each task.');
 }finally{await p.close();}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/ege-profil/masterskaya/';
 let browser;
 try{
   browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
   await versions(browser,base);
   await chronology(browser,base);
   await solo(browser,base);
   assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
