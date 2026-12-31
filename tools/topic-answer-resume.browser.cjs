'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),origin='https://draft.example';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 try{
  for(const width of [320,390,768,1280]){
   const context=await browser.newContext({viewport:{width,height:820},reducedMotion:'reduce'});
   const errors=[];
   await context.route('**/*',route=>{
    const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
   });
   const p=await context.newPage();
   p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
   const base=origin+'/school/merzlyak/',url=base+'#g8/p20',box=p.locator('#answer');
   const submit=async s=>{await box.fill(s);await box.press('Enter');};
   const next=async()=>p.locator('#next').press('Enter');
   const storage=()=>p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort(([a],[b])=>a.localeCompare(b))));
   const mark=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('mathexam.bookmark.v1')));
   const score=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('mathexam.merzlyak.2022.v1.8.20')));
   await p.goto(url);
   await submit('73');assert.match(await p.locator('#feedback').textContent(),/сложении/);
   await p.locator('#hint').click();assert.match(await p.locator('#tip').textContent(),/вычти/);
   await submit('50/2');await next(); // D = 49 - 24 = 25
   await box.fill('1/');await p.reload();
   assert.equal(await box.inputValue(),'1/');
   assert.equal((await score()).solved,1);
   assert.deepEqual(await mark(),{type:'topic',ref:'#g8/p20'});
   await p.goto(base+'#g8/p19');await p.locator('#question').filter({hasText:/уравнени/}).waitFor();
   assert.equal(await box.inputValue(),'');
   await p.locator('.neighbors a[href="#g8"]').click();
   await p.locator('#start').press('Enter');assert.equal(p.url(),url);
   assert.equal(await box.inputValue(),'1/');
   const other=await context.newPage();await other.goto(url);
   const stale=other.locator('#answer');
   // Same round and step. Neither new typing nor a previously valid pending
   // answer submitted in the older tab may erase the more recent draft.
   await box.fill('1/2');
   const newer=await storage();
   await stale.fill('1/4');
   assert.match(await other.locator('#feedback').innerText(),/другой вкладке/);
   assert.equal(await stale.inputValue(),'1/4');
   assert.equal(await storage(),newer);
   await other.locator('#draft-reload').press('Enter');
   assert.equal(await stale.inputValue(),'1/2');
   await box.fill('2/4');
   const priorSubmit=await storage();
   await stale.press('Enter');
   assert.match(await other.locator('#feedback').innerText(),/другой вкладке/);
   assert.equal(await other.locator('#next').count(),0);
   assert.equal(await storage(),priorSubmit);
   await other.locator('#draft-reload').click();
   assert.equal(await stale.inputValue(),'2/4');
   // Returning to the same visible text still represents a later edit.
   await box.fill('2/');await box.fill('2/4');
   const restored=await storage();
   await stale.press('Enter');
   assert.match(await other.locator('#feedback').innerText(),/другой вкладке/);
   assert.equal(await storage(),restored);
   await other.locator('#draft-reload').click();
   await submit('0,50');await next(); // roots 1/2 and 3
   await box.fill('2');await other.locator('#answer').fill('3');
   assert.match(await other.locator('#feedback').innerText(),/другой вкладке/);
   await other.close();await p.reload();
   assert.equal(await box.inputValue(),'2');assert.equal((await score()).solved,2);
   await submit('2');assert.match(await p.locator('#feedback').innerText(),/знак/);
   await p.locator('#hint').click();await submit('0');await next(); // D = -24
   assert.equal((await score()).first,'help');assert.equal(await mark(),null);
   await p.locator('#repeat').click();assert.equal(await box.inputValue(),'');
   await box.fill('15/');const before=await storage();
   await p.goto(base+'?room=test#g8/p20');
   assert.equal(await box.inputValue(),'');await submit('25');await next();
   assert.equal(await box.inputValue(),'');
   assert.equal(await storage(),before);
   await p.evaluate(url=>{
    const frame=document.createElement('iframe');
    frame.src=url;document.body.appendChild(frame);
   },url);
   const frameInput=p.frameLocator('iframe').locator('#answer');
   assert.equal(await frameInput.inputValue(),'');
   await frameInput.fill('25');await frameInput.press('Enter');
   assert(await p.frameLocator('iframe').locator('#next').isVisible());
   assert.equal(await storage(),before);
   await p.goto(url);assert.equal(await box.inputValue(),'15/');
   // A previous release could already have a round number without a variant.
   await p.evaluate(()=>localStorage.removeItem('mathexam.merzlyak.2022.v1.variant.8.20'));
   await p.reload();await box.fill('25/');
   await p.evaluate(()=>{
    const k='mathexam.merzlyak.2022.v1.draft.8.20',d=JSON.parse(localStorage.getItem(k));
    delete d.revision;localStorage.setItem(k,JSON.stringify(d));
   });
   await p.reload();
   assert.equal(await box.inputValue(),'25/');
   await submit('25');await next();assert.equal(await box.inputValue(),'');
   await p.goto(origin+'/school/nikolsky11/#u4.1');
   await submit('14/2');await next(); // (4h+h²+3h)/h = 7+h
   await box.fill('1/2');await p.reload();assert.equal(await box.inputValue(),'1/2');
   assert.deepEqual(await mark(),{type:'topic',ref:'#u4.1'});
   await box.press('Enter');await next();
   await submit('−5');await next();
   await p.emulateMedia({media:'print'});
   assert(await p.locator('#worksheet').isVisible());assert(!await box.isVisible());
   await p.emulateMedia({media:'screen'});
   await p.evaluate(()=>{
    localStorage.setItem('mathexam.bookmark.v1',JSON.stringify({type:'topic',ref:'#u18.2'}));
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(name,value){
     if(name.endsWith('.draft.11.20'))throw new DOMException('Full','QuotaExceededError');
     return set.call(this,name,value);
    };
   });
   await p.goto(origin+'/school/nikolsky11/#u4.2');
   await p.locator('.topic-title').filter({hasText:'4.2'}).waitFor();
   await box.fill('2/');
   assert.deepEqual(await mark(),{type:'topic',ref:'#u18.2'});
   assert(await p.locator('#storage-note').isVisible());
   await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled');}}));
   await p.goto(url);await box.fill('2/');await p.locator('.neighbors a[href="#g8"]').click();
   await p.locator('#start').press('Enter');assert.equal(await box.inputValue(),'2/');
   await submit('25');await next();assert.equal(await box.inputValue(),'');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);
   console.log('TOPIC_DRAFT_OK',width);
   await context.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
