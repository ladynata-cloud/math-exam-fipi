'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const C=require('./core.js'),ROOT=path.resolve(__dirname,'../..'),FILE='/trainers/live-math-proportions-managed/index.html';
const site=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://local');const p=path.resolve(ROOT,'.'+u.pathname);if(!p.startsWith(ROOT+path.sep))throw Error();res.setHeader('Content-Type',({'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8'})[path.extname(p)]||'application/octet-stream');res.end(fs.readFileSync(p));}catch(_){res.writeHead(404).end()}});
const cabinet=http.createServer((req,res)=>{if(req.url==='/frame.js'){res.setHeader('Content-Type','text/javascript;charset=utf-8');return res.end(fs.readFileSync(path.join(ROOT,'learning/trainer-frame.js')))}res.setHeader('Content-Type','text/html;charset=utf-8');res.end('<!doctype html><meta charset="utf-8"><div id="host" style="width:100%;height:900px"></div><script src="/frame.js"></script>')});
(async()=>{let browser;try{
 await new Promise(r=>site.listen(0,'127.0.0.1',r));await new Promise(r=>cabinet.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1280,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const origin='http://127.0.0.1:'+site.address().port;await page.goto('http://127.0.0.1:'+cabinet.address().port);
 const generated=C.create(C.contentId,22);
 await page.evaluate(({origin,generated,FILE})=>{window.LearningTrainerOrigin=origin;window.events=[];window.attempt={...generated,version:0};window.frame=new LearningTrainerFrame(document.getElementById('host'),{item:{trainerId:'live-math-proportions',contentVersion:1,title:'Fixture',url:FILE},attempt,readOnly:false,onChange(change){events.push(change);attempt={...attempt,state:change.state,version:attempt.version+1};frame.update(attempt)}})}, {origin,generated,FILE});
 await page.waitForFunction(()=>window.frame?.ready);
 let f=page.frames().find(x=>x.url().includes(FILE));assert(f);
 await f.locator('#hint').click();await page.waitForFunction(()=>events.at(-1)?.kind==='hint');assert((await page.evaluate(()=>events.at(-1).state)).helpUsed);
 await f.locator('#answer').fill('999');await page.waitForFunction(()=>events.at(-1)?.kind==='input');await f.locator('#check').click();await page.waitForFunction(()=>events.at(-1)?.kind==='check');let event=await page.evaluate(()=>events.at(-1));assert.equal(C.evaluate(generated.taskSpec,event.details,event.state).correct,false);
 for(let i=0;i<C.size;i++){
  const answer=String(C.tasks[i].answer).replace('.',',');await f.locator('#answer').fill(answer);await page.waitForFunction(v=>events.at(-1)?.kind==='input'&&events.at(-1).state.answer===v,answer);
  await f.locator('#check').click();await page.waitForFunction(i=>events.at(-1)?.kind==='check'&&events.at(-1).state.index===i&&events.at(-1).state.phase==='correct',i);
  event=await page.evaluate(()=>events.at(-1));assert.deepEqual(C.evaluate(generated.taskSpec,event.details,event.state),{correct:true,complete:i===14,assisted:true});
  await f.locator('#next').click();await page.waitForFunction(i=>events.at(-1)?.state.index===i+1,i);
  if(i===4){await page.evaluate(()=>{window.frame.ready=false;window.frame.iframe.src=window.frame.iframe.src});await page.waitForFunction(()=>window.frame?.ready);f=page.frames().find(x=>x.url().includes(FILE));await f.waitForFunction(()=>typeof getLiveMathAssignmentState==='function'&&getLiveMathAssignmentState().index===5)}
 }
 assert.equal(await f.getByText('Станция готова!',{exact:true}).isVisible(),true);assert.deepEqual(errors,[]);console.log('LIVE_MATH_MANAGED_FRAME_OK');
}finally{if(browser)await browser.close();await Promise.all([new Promise(r=>site.close(r)),new Promise(r=>cabinet.close(r))])}})().catch(e=>{console.error(e);process.exitCode=1});
