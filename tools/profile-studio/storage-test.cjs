'use strict';
// Run with Node 24, Playwright and Chromium. Optional argv[2] is an offline build.
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {handler}=require('./preview.cjs');
const prefix='mathExam.studio.1.';
const server=http.createServer(handler);
const errors=[];
let base;
async function open(c,route='repeat/46',origin=base){
 const p=await c.newPage();
 p.setDefaultTimeout(12000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('dialog',dialog=>dialog.accept());
 await p.goto(origin+'#'+route);
 await p.locator('main h1').waitFor();
 return p;
}
const entries=(p,count)=>p.waitForFunction(n=>document.querySelectorAll('.entry').length===n,count);
const field=p=>p.locator('form textarea');
const status=p=>p.locator('.save-panel [role=status]');
async function save(p,text){
 await field(p).fill(text);
 await p.locator('.save-panel button').click();
 await status(p).locator('a').waitFor();
}
async function download(p){
 const pending=p.waitForEvent('download');
 await p.locator('#download').click();
 return fs.readFileSync(await (await pending).path(),'utf8');
}
async function confirm(p){
 if(!await p.locator('.privacy').evaluate(d=>d.open))await p.locator('.privacy summary').click();
 await p.locator('#erase').click();
 await p.locator('dialog[open]').waitFor();
}
async function wipe(p){
 await confirm(p);
 await p.locator('[value=erase]').click();
 await p.locator('.blank').waitFor();
}
async function paired(c,locks){
 if(!locks)await c.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
 const [a,b]=await Promise.all([open(c),open(c)]);
 assert.equal(await a.evaluate(()=>!!navigator.locks),locks);
 // Both tabs save the same task with exactly the same wall-clock time.
 for(const p of [a,b])await p.clock.setFixedTime(new Date('2026-12-31T12:00:00Z'));
 const expected=[];
 for(let i=0;i<5;i++){
   const rows=['A','B'].map(x=>x+i+' '+'x² = 1\n'.repeat(6));
   expected.push(...rows);
   await Promise.all([save(a,rows[0]),save(b,rows[1])]);
 }
 const book=await open(c,'book');
 await entries(book,10);
 await book.reload();
 await entries(book,10);
 const actual=await book.locator('.versions section:nth-child(2) div:first-of-type').allTextContents();
 assert.deepEqual(actual.sort(),expected.sort());
 await book.locator('.entry').filter({hasText:'A4 '}).locator('button').click();
 await entries(book,9);
 await a.waitForFunction(()=>document.querySelector('.save-panel [role=status]').textContent.includes('больше нет'));
 assert.match(await status(b).innerText(),/Запись сохранена/);
 await Promise.all([save(a,'После удаления'),book.locator('.entry').filter({hasText:'B3 '}).locator('button').click()]);
 await book.locator('.entry').filter({hasText:'После удаления'}).waitFor();
 await entries(book,9);
 const data=await download(book);
 assert(!data.includes('A4 ')&&!data.includes('B3 '));
 assert(data.includes('После удаления'));
 console.log('PASS simultaneous saves, same timestamp, delete, fresh receipts, locks',locks);
}
async function sync(c){
 const a=await open(c);
 const formula='x = 1\n−2 < x < 2\n⇒ x² = 1';
 await a.locator('.reflection').fill(formula);
 await save(a,'Свежая запись');
 await a.locator('.notebook').click();
 await entries(a,1);
 const b=await open(c,'book');
 await entries(b,1);
 await confirm(a);
 // An older tab still writes the original array format.
 await b.evaluate(key=>localStorage.setItem(key,JSON.stringify([1,2].map(time=>({
   id:'repeat/46',title:'К-46',time,problem:['Задача'],draft:'Старая запись '+time
 })))),prefix+'notes');
 await a.locator('dialog[data-stale]').waitFor();
 await a.locator('[value=cancel]').click();
 await entries(a,3);
 assert(await a.locator('#erase').evaluate(button=>button===document.activeElement));
 const text=await download(a);
 assert(text.includes('Старая запись 1')&&text.includes('Старая запись 2')&&text.includes(formula));
 await a.emulateMedia({media:'print'});
 assert((await a.locator('.entry p:has(b)').innerText()).endsWith(formula));
 await a.emulateMedia({media:'screen'});
 await a.locator('.entry').filter({hasText:'Старая запись 2'}).locator('button').click();
 await entries(a,2);
 await a.reload();
 await entries(a,2);
 assert(!(await download(a)).includes('Старая запись 2'));
 await confirm(a);
 await wipe(b);
 await a.locator('dialog[data-stale]').waitFor();
 await a.keyboard.press('Escape');
 await a.locator('.blank').waitFor();
 assert.equal(await a.locator('#download').count(),0);
 console.log('PASS legacy records, dialog cancel, keyboard, fresh export, print line breaks and remote wipe');
}
async function quota(c){
 const a=await open(c);
 await save(a,'Сохранённая запись');
 const b=await open(c,'book');
 await entries(b,1);
 // A new task has its own first attempt, independent of the saved one.
 await a.goto(base+'#repeat/93');
 await a.locator('h1').filter({hasText:'К-93'}).waitFor();
 await a.evaluate(()=>{
   const set=Storage.prototype.setItem;
   Storage.prototype.setItem=function(key,value){
     if(key.startsWith('mathExam.studio.1.note.'))throw new DOMException('full','QuotaExceededError');
     return set.call(this,key,value);
   };
   window.restore=()=>{Storage.prototype.setItem=set;};
 });
 await save(a,'Только в памяти');
 assert.match(await status(a).innerText(),/до перезагрузки/);
 await a.locator('.notebook').click();
 await entries(a,2);
 await wipe(b);
 await entries(a,1);
 assert.match(await a.locator('.entry').innerText(),/Временная запись/);
 const data=await download(a);
 assert(data.includes('Только в памяти')&&!data.includes('Сохранённая запись'));
 await a.evaluate(()=>window.restore());
 await a.locator('.entry button').click();
 await a.locator('.blank').waitFor();
 await a.goBack();
 assert.doesNotMatch(await status(a).innerText(),/Запись сохранена/);
 await a.goto(base+'#repeat/39');
 await a.locator('h1').filter({hasText:'К-39'}).waitFor();
 await save(a,'После очистки');
 await b.locator('.entry').filter({hasText:'После очистки'}).waitFor();
 await b.reload();
 await entries(b,1);
 assert.doesNotMatch(await download(b),/Сохранённая запись|Только в памяти/);
 console.log('PASS quota failure, temporary download, no resurrection after wipe and recovery');
}
async function navigation(c){
 const p=await open(c);
 await p.evaluate(()=>new Promise(resolve=>{
   navigator.locks.request('mathExam.studio.1.write',()=>new Promise(release=>{
     window.release=release;resolve();
   }));
 }));
 await field(p).fill('Снимок при нажатии');
 await p.locator('.save-panel button').press('Enter');
 assert.match(await status(p).innerText(),/Сохраняем/);
 await field(p).fill('Позднее изменение');
 await p.locator('.notebook').click();
 await p.locator('.blank').waitFor();
 await p.evaluate(()=>window.release());
 await entries(p,1);
 assert.match(await p.locator('.entry').innerText(),/Снимок при нажатии/);
 assert.doesNotMatch(await p.locator('.entry').innerText(),/Позднее изменение/);
 await p.goBack();
 assert.equal(await status(p).innerText(),'');
 console.log('PASS queued save completes after navigation, status respects edits');
}
async function volume(c){
 const p=await open(c);
 const [elapsed,bytes]=await p.evaluate(async key=>{
   const canvas=document.createElement('canvas');
   canvas.width=156;canvas.height=104;
   const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(canvas.width,canvas.height);
   crypto.getRandomValues(pixels.data);
   ctx.putImageData(pixels,0,0);
   const sketch=canvas.toDataURL();
   for(let i=0;i<50;i++)localStorage.setItem(key+i,JSON.stringify({
     id:'repeat/46',title:'К-46',time:i+1,problem:['Проверка '+i],
     first:'x < 3',draft:'x² = 1',sketch
   }));
   const t=performance.now();
   location.hash='book';
   await new Promise(resolve=>window.addEventListener('hashchange',resolve,{once:true}));
   await Promise.all([...document.querySelectorAll('.entry img')].map(img=>img.decode()));
   return [Math.round(performance.now()-t),50*sketch.length];
 },prefix+'note.');
 await entries(p,50);
 assert.equal(await p.locator('.entry img').count(),50);
 assert.match(await p.locator('.entry').first().innerText(),/Проверка 49/);
 await wipe(p);
 assert.equal(await p.evaluate(k=>Object.keys(localStorage).filter(x=>x.startsWith(k)).length,prefix),0);
 console.log('PASS render 50 records with',bytes,'PNG data URL characters in',elapsed,'ms and clear all');
}
async function offline(c){
 const p=await open(c,'repeat/46',pathToFileURL(process.argv[2]).href);
 await save(p,'Автономная запись');
 await p.locator('.notebook').click();
 await entries(p,1);
 await p.reload();
 await entries(p,1);
 assert.match(await download(p),/Автономная запись/);
 await wipe(p);
 console.log('PASS offline file, download, reload, erase');
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 base='http://127.0.0.1:'+server.address().port+'/ege-profil/masterskaya/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 try{
   for(const check of [c=>paired(c,true),c=>paired(c,false),sync,quota,navigation,volume,...(process.argv[2]?[offline]:[])]){
     const c=await browser.newContext({reducedMotion:'reduce'});
     try{await check(c);}finally{await c.close();}
   }
   assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
