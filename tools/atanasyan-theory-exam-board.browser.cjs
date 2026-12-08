'use strict';
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {createRequire}=require('node:module');
const {createServer}=require('node:net');
const path=require('node:path');
const {chromium}=require('playwright');
const {setTimeout:delay}=require('node:timers/promises');
const root=path.resolve(__dirname,'..');
const express=createRequire(path.join(root,'board-server/package.json'))('express');
const trainer='/trainers/atanasyan-theory-2-10.html';
const localKey='mathexam-atanasyan-2-10-v1';
const listen=app=>new Promise((resolve,reject)=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));s.once('error',reject)});
const close=s=>s&&new Promise(resolve=>{s.closeAllConnections?.();s.close(resolve)});
async function ready(host){
 await host.waitForFunction(trainer=>{const f=document.querySelector('#trainerFrame');return f&&new URL(f.src).pathname===trainer&&document.querySelector('#mirrorStatus')?.dataset.mirrorStatus==='connected'},trainer);
 const frame=await(await host.locator('#trainerFrame').elementHandle()).contentFrame();
 await frame.waitForFunction(()=>document.querySelector('#nav button'));
 return frame;
}
const click=(frame,action,value)=>frame.locator('button[data-action="'+action+'"]'+(value===undefined?'':'[data-v="'+value+'"]')).first().click();
const state=frame=>frame.evaluate(()=>({mode,current,tab,angle,oralOpen,oralDraft,oralChecks:Array.from({length:4},(_,i)=>!!oralChecks[i]),run:run&&{idx:run.idx,opts:run.opts,sel:run.sel,wrong:run.wrong,hint:run.hint,done:run.done},quiz:quiz&&{i:quiz.i,items:quiz.items.map(x=>[x.id,x.shuffled]),sel:quiz.sel,answers:quiz.answers},exam:selectedExam&&{questions:selectedExam.questions.map(x=>x.title),drafts:selectedExam.drafts,revealed:selectedExam.revealed,ratings:selectedExam.ratings,saved:selectedExam.saved},saved:{cards:saved.cards,quiz:saved.quiz,exam:saved.exam}}));
async function same(a,b){
 const expected=await state(a);
 await b.waitForFunction(expected=>JSON.stringify({mode,current,tab,angle,oralOpen,oralDraft,oralChecks:Array.from({length:4},(_,i)=>!!oralChecks[i]),run:run&&{idx:run.idx,opts:run.opts,sel:run.sel,wrong:run.wrong,hint:run.hint,done:run.done},quiz:quiz&&{i:quiz.i,items:quiz.items.map(x=>[x.id,x.shuffled]),sel:quiz.sel,answers:quiz.answers},exam:selectedExam&&{questions:selectedExam.questions.map(x=>x.title),drafts:selectedExam.drafts,revealed:selectedExam.revealed,ratings:selectedExam.ratings,saved:selectedExam.saved},saved:{cards:saved.cards,quiz:saved.quiz,exam:saved.exam}})===JSON.stringify(expected),expected);
}
(async()=>{
 let siteServer,room,browser;
 try{
  const site=express();site.use(express.static(root));siteServer=await listen(site);
  const origin='http://localhost:'+siteServer.address().port;
  const reservation=await listen(createServer()),port=reservation.address().port;await close(reservation);
  const roomOrigin='http://127.0.0.1:'+port;
  room=spawn(process.execPath,['index.js'],{cwd:path.join(root,'board-server'),env:{PATH:process.env.PATH,HOST:'127.0.0.1',PORT:String(port),NODE_ENV:'test',CORS_ALLOWED_ORIGINS:origin},stdio:'ignore'});
  const deadline=Date.now()+15000;
  for(;;){if(room.exitCode!==null||Date.now()>deadline)throw Error('Board server failed to start');const r=await fetch(roomOrigin+'/health',{signal:AbortSignal.timeout(750)}).catch(()=>null);if(r?.ok)break;await delay(100)}
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  const errors=[];
  async function page(width){
   const c=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
   await c.route('**/*',route=>[origin,roomOrigin].includes(new URL(route.request().url()).origin)?route.continue():route.abort());
   await c.addInitScript(({site,key,server})=>{if(location.origin===site){localStorage.setItem('mathexam.trainerBoard.serverUrl',server);if(!localStorage.getItem(key))localStorage.setItem(key,'private-record')}},{site:origin,key:localKey,server:roomOrigin});
   const p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));return p;
  }
  const teacher=await page(1280),pupil=await page(390);
  await teacher.goto(origin+'/trainers/trainer-board.html?trainer='+encodeURIComponent(trainer));
  await teacher.locator('#openShare').click();await teacher.locator('#createRoom').click();
  await teacher.waitForFunction(()=>document.querySelector('#studentLink')?.value.includes('role=student'));
  const link=await teacher.locator('#studentLink').inputValue();
  await teacher.locator('#sharePanel [data-close-panel]').click();await pupil.goto(link);
  let a=await ready(teacher),b=await ready(pupil);
  assert.equal(await a.evaluate(()=>C.length),44);
  const proof=await a.evaluate(()=>C.findIndex(c=>c.steps.length>0));
  await a.locator('.maptile[data-action="card"][data-v="'+await a.evaluate(i=>C.findIndex(c=>c.n===C[i].n),proof)+'"]').click();await a.locator('#pick').selectOption(String(proof));await same(a,b);
  await a.locator('#rot').focus();await a.locator('#rot').press('ArrowRight');await same(a,b);
  await a.locator('.tabs button[data-v="practice"]').click();await same(a,b);
  const correct=await a.evaluate(()=>run.opts.indexOf(C[current].opts[0]));
  await click(a,'practice-answer',correct);await same(a,b);
  await click(a,'practice-next');await same(a,b);
  await click(a,'hint');await same(a,b);
  await a.locator('.tabs button[data-v="oral"]').click();await a.locator('#oralDraft').fill('A ∈ α; <test>');await same(a,b);
  await click(a,'oral-reveal');await same(a,b);
  await click(a,'mode','quiz');await click(a,'quiz-start','all');await same(a,b);
  await click(a,'quiz-answer',0);await same(a,b);await click(a,'quiz-next');await same(a,b);
  await click(a,'mode','exam');await click(a,'exam-start');await same(a,b);
  await a.locator('textarea[data-draft="0"]').fill('Формулировка');await same(a,b);
  await teacher.locator('#openShare').click();await teacher.locator('#controlToggle').click();
  await pupil.waitForFunction(()=>document.body.classList.contains('control-owner'));
  await teacher.locator('#sharePanel [data-close-panel]').click();
  await b.locator('textarea[data-draft="1"]').fill('Условия и доказательство');await same(b,a);
  await click(b,'exam-reveal');await same(b,a);
  await click(b,'exam-rate','0,2');await click(b,'exam-rate','1,1');await click(b,'exam-rate','2,2');await same(b,a);
  await click(b,'exam-save');await same(b,a);
  await pupil.reload();b=await ready(pupil);await same(a,b);
  for(const f of [a,b])assert.equal(await f.evaluate(key=>localStorage.getItem(key),localKey),'private-record');
  assert.deepEqual(errors,[]);
  console.log('ATANASYAN_THEORY_BOARD_OK: 44 cards, proof, diagram, quiz, ticket, handover, reload, private progress isolated');
 }finally{await browser?.close();room?.kill();await close(siteServer)}
})().catch(e=>{console.error(e);process.exitCode=1});
