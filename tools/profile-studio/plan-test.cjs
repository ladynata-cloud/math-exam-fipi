'use strict';
// Run with node tools/profile-studio/plan-test.cjs. Every tab is local and disposable.
const assert=require('node:assert/strict');
const http=require('node:http');
const {chromium}=require('playwright');
const {handler}=require('./preview.cjs');
const server=http.createServer(handler);
const prefix='mathExam.studio.1.';
const part='[data-plan-section="18"]';
const first='.card-link[href="#repeat/39"]',second='.card-link[href="#repeat/71"]';
const errors=[];
let base;
async function open(c,route){
 const p=await c.newPage();
 p.setDefaultTimeout(8000);
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+route);
 await p.locator('main h1').waitFor();
 return p;
}
const due=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),prefix+'due18');
const focus=p=>p.evaluate(()=>window.focused===document.activeElement);
async function remember(p,selector){
 await p.locator(selector).evaluate(el=>{el.focus();window.focused=el;});
}
async function tabs(c,locks){
 if(!locks)await c.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
 const [list,lesson,book]=await Promise.all(['repeat','lesson/18/solve','book'].map(route=>open(c,route)));
 assert.equal(await list.evaluate(()=>!!navigator.locks),locks);
 await list.locator('.grouping > summary').click();
 await remember(list,first);
 await book.locator('.privacy > summary').click();
 await remember(book,'#erase');
 const draft=lesson.locator('.pw-action form textarea');
 await draft.fill('Мой первый ход');
 await lesson.locator('.pw-check summary').click();
 await lesson.locator('.pw-check input').first().check();
 await remember(lesson,'.pw-action form textarea');
 await draft.evaluate(el=>el.setSelectionRange(4,10));

 // The plan button existed before another tab opened the first of the two problems.
 const other=await open(c,'repeat/39');
 await list.locator(first).filter({hasText:'Уже открывалась'}).waitFor();
 assert(await focus(list));
 await list.locator(part+' [data-plan]').click();
 await list.locator(second).filter({hasText:'3 января'}).waitFor();
 assert.deepEqual(await due(list),{code:'К-71',date:Date.parse('2027-01-02T21:00:00Z')});
 for(const p of [lesson,book])await p.locator('.schedule').filter({hasText:'К-71'}).waitFor();
 assert(await focus(lesson));
 assert(await focus(book));
 assert.equal(await draft.inputValue(),'Мой первый ход');
 assert.deepEqual(await draft.evaluate(el=>[el.selectionStart,el.selectionEnd]),[4,10]);
 assert(await lesson.locator('.pw-check[open] input').first().isChecked());
 assert(await book.locator('.privacy[open]').isVisible());

 await remember(list,second);
 await other.goto(base+'repeat/71');
 await other.locator('.source .meta').filter({hasText:'раньше'}).waitFor();
 await list.locator(second).filter({hasText:'Уже открывалась'}).waitFor();
 await book.locator('.schedule').filter({hasText:'уже открывалась'}).waitFor();
 assert(await focus(list));
 await book.locator('[data-cancel]').click();
 await list.locator(part).filter({hasText:'Обе задачи уже открывались'}).waitFor();
 assert.equal(await due(list),null);
 assert(await list.locator('.grouping[open]').isVisible());
 assert(await book.locator('.privacy[open]').isVisible());
 assert(await focus(list));
 assert(await focus(lesson));
 assert(await lesson.locator('.pw-check[open] input').first().isChecked());
 console.log('PASS two tabs, early opening, new card, live schedule, drafts, selection and focus. Locks:',locks);
}
async function queued(c){
 const [list,writer]=await Promise.all(['repeat','book'].map(route=>open(c,route)));
 await list.locator('.grouping > summary').click();
 // A tab without Web Locks can change the same data while this action is queued.
 async function race(button,updates){
   await list.evaluate(key=>new Promise(resolve=>{
     navigator.locks.request(key,()=>new Promise(release=>{window.unlock=release;resolve();}));
   }),prefix+'write');
   await list.locator(part+' '+button).click();
   await writer.evaluate(([prefix,items])=>{
     for(const [k,v] of Object.entries(items))localStorage.setItem(prefix+k,JSON.stringify(v));
   },[prefix,updates]);
   await list.waitForFunction(([prefix,items])=>Object.entries(items).every(([k,v])=>
     localStorage.getItem(prefix+k)===JSON.stringify(v)),[prefix,updates]);
   await list.evaluate(key=>{window.unlock();return navigator.locks.request(key,()=>{});},prefix+'write');
 }
 await race('[data-plan]',{'seenК-39':1});
 assert.equal((await due(list)).code,'К-71');
 const replacement={code:'К-71',date:Date.parse('2027-01-03T21:00:00Z')};
 await race('[data-cancel]',{due18:replacement});
 assert.deepEqual(await due(list),replacement);
 await list.locator(part+' [data-cancel]').click();
 await list.locator(part+' [data-plan]').waitFor();
 await race('[data-plan]',{due18:replacement});
 assert.deepEqual(await due(list),replacement);
 await list.locator(part+' [data-cancel]').click();
 await list.locator(part+' [data-plan]').waitFor();
 await race('[data-plan]',{'seenК-71':2});
 assert.equal(await due(list),null);
 await list.locator(part).filter({hasText:'Обе задачи уже открывались'}).waitFor();
 console.log('PASS queued plan, stale cancellation, changed date and no new cards left');
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 base='http://127.0.0.1:'+server.address().port+'/ege-profil/masterskaya/#';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 try{
   for(const check of [c=>tabs(c,true),c=>tabs(c,false),queued]){
     const c=await browser.newContext({timezoneId:'Europe/Moscow',reducedMotion:'reduce'});
     try{
       // The clock is shared by every page. Install it once before opening tabs in parallel.
       await c.clock.setFixedTime(new Date('2026-12-31T20:58:00Z'));
       await check(c);
     }finally{await c.close();}
   }
   assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
