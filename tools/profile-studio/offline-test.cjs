'use strict';
// Load the exact output bytes in memory with network disabled, even in managed
// browsers that forbid direct file URLs. No http server or online resources needed.
const {chromium}=require('playwright');
const input=process.argv[2];
if(!input)throw Error('Use node tools/profile-studio/offline-test.cjs path/to/MathExam.html');
const assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium'});
try{
 for(const width of [320,1280]){
 const p=await b.newPage({viewport:{width,height:900},offline:true,reducedMotion:'reduce'});
 p.setDefaultTimeout(7500);
 const errors=[],net=[];
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:3322/MathExam.html'))net.push(r.url().slice(0,80))});
 const base='http://127.0.0.1:3322/MathExam.html';
 const html=require('node:fs').readFileSync(input,'utf8');
 await p.route(base,r=>r.fulfill({contentType:'text/html; charset=UTF-8',body:html}));
 await p.goto(base);
 await p.locator('.faces button').nth(2).click();
 await p.evaluate(()=>document.fonts.ready);
 for(const hash of ['lesson/19/solve','lab/18','lab/14','beyond/14','beyond/17','beyond/18','beyond/19','review/18/1','repeat/48','book']){
   await p.goto(base+'#'+hash);await p.waitForTimeout(120);
   const state=await p.evaluate(()=>[document.title,document.documentElement.scrollWidth]);
   assert(!state[0].includes('Мастерская решений')&&state[1]<=width,JSON.stringify(state));
   if(hash.startsWith('lesson')){await p.locator('form input').fill('127');await p.locator('form button[type=submit]').click();assert(await p.locator('.pw-right').count());}
   if(hash==='repeat/48'){await p.locator('.work form input').fill('9/17');await p.locator('form button[type=submit]').click();
   assert(await p.locator('form .success').count());await p.locator('.save-panel button').click();await p.locator('.save-panel [role=status] a').waitFor();}
   if(hash.startsWith('beyond/')){
     assert(!await p.locator('.beyond-key').isVisible());
     await p.locator('.model summary').click();
     assert(await p.locator('.beyond-key').isVisible());
   }
   if(hash==='book')assert(await p.locator('.entry').count());
 }
 for (let n=13;n<=19;n++){
   await p.goto(base+'#experiment/'+n);
   await p.locator('.experiment .explore summary').click();
   await p.locator('.experiment .diagram svg').waitFor();
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 for(const n of [13,15,16]){
   await p.goto(base+'#lab/'+n);
   const knobs=p.locator('.experiment input[type=range]');
   await knobs.first().press('End');
   assert.equal(await knobs.count(),2);
   await p.locator('.experiment .next a').click();
   await p.locator('.challenge-page').waitFor();
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 }
 await p.goto(base+'#beyond/18/circle');
 await p.locator('input[name=tangent]').fill('1/√3');
 await p.locator('input[name=two]').fill('(-√3/3;√3/3)');
 await p.locator('.challenge-page button[type=submit]').click();
 await p.locator('.response.success').waitFor();
 await p.goto(base+'#lesson/19/quick');
 await p.locator('.pq-step').fill('5');
 for(const k of [1,2,7,8])await p.locator('[data-card="'+k+'"]').click();
 await p.locator('form .pw-primary').click();
 assert.equal(await p.locator('form+.pw-right').count(),1);
 await p.goto(base+'#lab/17');
 await p.locator('.gx-show').click();
 await p.locator('.compare-lab summary').click();
 await p.locator('.compare-lab textarea').first().fill('Проверю сдвиг.');
 await p.locator('.capture').click();
 await p.locator('[data-gx-slider=shift]').press('End');
 await p.locator('.pin-second').click();
 await p.locator('[data-gx-slider=shift]').press('Home');
 await p.locator('.pair-drift').waitFor();
 await p.locator('.save-panel button').click();
 await p.locator('.save-panel [role=status] a').click();
 await p.locator('.ev-pair').waitFor();
 await p.reload();
 await p.locator('.ev-pair').waitFor();
 assert.equal(await p.locator('.entry').count(),2);
 assert.equal(await p.locator('.entry .ev-pair .gx-svg').count(),2);
 await p.goto(base+'#lesson/19/pair-a');
 await p.locator('.ab-form input').nth(0).fill('7');
 await p.locator('.ab-form input').nth(1).fill('32');
 await p.locator('.ab-check').click();
 await p.locator('.ab-match').waitFor();
 await p.locator('.ab-next').click();
 await p.locator('[data-stage=pair-b]').waitFor();
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.equal(await p.locator('.ab-form input').nth(0).inputValue(),'');
 assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
 await p.close();console.log('PASS offline',width,'px, no external requests, math, A/B, models, navigation and notebook')
 }
}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
