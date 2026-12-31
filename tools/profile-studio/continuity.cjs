'use strict';
// Leave one written attempt open while independent sessions exercise the reader and saved copies.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=(process.env.STUDIO_ORIGIN||'http://127.0.0.1:3000')+'/ege-profil/masterskaya/';
const deadline=Date.parse(process.argv[2]);assert.ok(Number.isFinite(deadline));
const log=(...v)=>console.log(new Date().toISOString(),...v);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium'});
 let exceptions=[];
 try{
 const ctx=await b.newContext({reducedMotion:'reduce',viewport:{width:390,height:840}});
 const old=await ctx.newPage();old.on('pageerror',e=>exceptions.push(e.message));
 await old.goto(url+'#repeat/46');
 const draft=old.locator('.work form textarea');
 await draft.fill('Начну с наименьшего нечётного числа.');
 await old.locator('.fix').click();await old.locator('.help .model summary').click();
 await draft.fill('Разобью числа на цепочки с нечётным началом.');
 await old.locator('form [name=count]').fill('14');
 await old.locator('form [name=result]').fill('152');
 await old.locator('form button[type=submit]').click();
 await old.locator('.save-panel button').click();
 await old.locator('.save-panel [role=status] a').waitFor();
 const guest=await ctx.newPage();
 const online=await b.newContext({reducedMotion:'reduce'});
 const check=await online.newPage();check.on('pageerror',e=>exceptions.push(e.message));
 const routes=['home','lesson/18/solve','lab/14','lab/17','lab/18','lab/19','review/14/1','review/19/3','repeat/71','book'];
 let i=0;
 do {
   await guest.goto(url+'#book');await guest.reload();
   await guest.locator('.entry').first().waitFor();
   assert.match(await guest.locator('.entry').first().innerText(),/нечётного числа/);
   assert.equal(await draft.inputValue(),'Разобью числа на цепочки с нечётным началом.');
   assert.match(await old.locator('.first div').innerText(),/нечётного числа/);
   assert(await old.locator('.help .model').evaluate(e=>e.open));
   const route=routes[i%routes.length],width=[320,360,414,768,1024,1440,1920][i%7];
   await check.setViewportSize({width,height:850});
   await check.goto(url+'#'+route);await check.reload();
   await check.locator('header nav').waitFor();
   await check.evaluate(()=>document.fonts.ready);
   assert(!await check.locator('.entry').count());
   assert(!await check.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1));
   assert.deepEqual(exceptions,[]);
   log('PASS',++i,route,width,'snapshot + draft + saved notebook + separate profile');
   if(Date.now()>=deadline)break;
   await wait(Math.min(10*60*1000,Math.max(1,deadline-Date.now())));
 }while(true);
 log('COMPLETE',i,'checks');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
