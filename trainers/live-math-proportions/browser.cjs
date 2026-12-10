'use strict';
// Real board, local server and separate browser contexts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),net=require('node:net'),{spawn}=require('node:child_process'),{chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'../..'),FILE='/trainers/live-math-proportions/index.html',C=require('./core.js');
let browser,child;const errors=[];
const site=http.createServer((req,res)=>{try{
 const u=new URL(req.url,'http://localhost');let file=path.resolve(ROOT,'.'+decodeURIComponent(u.pathname));
 if(!file.startsWith(ROOT+path.sep))throw Error('outside root');
 if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
}catch(_){res.writeHead(404).end()}});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function frame(p){
 await p.waitForFunction(()=>document.querySelector('#mirrorStatus')?.dataset.mirrorStatus==='connected',null,{timeout:30000});
 const f=p.frames().find(x=>{try{return new URL(x.url()).pathname===FILE}catch(_){return false}});
 assert(f);await f.waitForFunction(()=>typeof getBoardTrainerState==='function');return f;
}
const state=f=>f.evaluate(()=>getBoardTrainerState());
const visible=f=>f.evaluate(()=>({condition:document.querySelector('#condition')?.innerText||'',counter:document.querySelector('#counter').innerText,answer:document.querySelector('#answer')?.value||'',feedback:document.querySelector('#feedback')?.innerText||'',hint:document.querySelector('#hint-text')&&!document.querySelector('#hint-text').hidden?document.querySelector('#hint-text').innerText:'',world:document.querySelector('#world').innerHTML}));
async function same(a,b){
 const expected=await state(a);try{await b.waitForFunction(v=>JSON.stringify(getBoardTrainerState())===JSON.stringify(v),expected,{timeout:20000});}catch(error){console.error('STATE_MISMATCH',JSON.stringify({expected,actual:await state(b)}));throw error;}
 assert.deepEqual(await visible(a),await visible(b));
}
async function action(a,b,run){const before=JSON.stringify(await state(a));await run();await a.waitForFunction(v=>JSON.stringify(getBoardTrainerState())!==v,before);await same(a,b);}
(async()=>{try{
 await new Promise(r=>site.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+site.address().port;
 const probe=net.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));
 const env={...process.env,HOST:'127.0.0.1',PORT:String(port)};
 for(const key of ['TRAINER_REGISTRY_PATH','PROGRESS_STORE_PATH','PROGRESS_PERSISTENCE_CONFIRMED','BOARD_ROOM_STORE_DIR'])delete env[key];
 child=spawn(process.execPath,['index.js'],{cwd:path.join(ROOT,'board-server'),env,stdio:['ignore','ignore','pipe']});child.stderr.on('data',()=>{});
 const backend='http://127.0.0.1:'+port;let ready=false;
 for(let i=0;i<150;i++){try{if((await fetch(backend+'/health')).ok){ready=true;break}}catch(_){}await pause(50)}
 assert(ready,'backend starts');
 const registry=await(await fetch(backend+'/api/trainer-registry')).json();
 assert.equal(registry.trainers.find(x=>x.trainerId==='live-math-proportions').file,FILE.slice(1));
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const tc=await browser.newContext({viewport:{width:1280,height:900}}),sc=await browser.newContext({viewport:{width:1280,height:900}});
 const teacher=await tc.newPage(),student=await sc.newPage();
 for(const p of [teacher,student]){p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message))}
 await teacher.goto(origin+'/trainers/trainer-board.html?server='+encodeURIComponent(backend)+'&trainer='+encodeURIComponent(FILE));
 await teacher.locator('#openShare').click();await teacher.locator('#createRoom').click();
 await teacher.waitForFunction(()=>document.querySelector('#studentLink').value.includes('room='));
 const invitation=await teacher.locator('#studentLink').inputValue();await teacher.keyboard.press('Escape');await student.goto(invitation);
 let a=await frame(teacher),b=await frame(student);await same(a,b);assert.equal(await student.evaluate(()=>canWrite()),false);
 await action(a,b,()=>a.locator('#answer').fill('999'));
 await action(a,b,()=>a.locator('#check').click());assert.equal((await state(b)).phase,'wrong');
 await action(a,b,()=>a.locator('#hint').click());assert.equal(await b.locator('#hint-text').isVisible(),true);
 for(let i=0;i<C.size;i++){
  if(i===3){await teacher.locator('#boardControlToggle').click();await Promise.all([student.waitForFunction(()=>canWrite()),teacher.waitForFunction(()=>!canWrite())]);}
  const writer=i<3?a:b,reader=i<3?b:a;
  console.log('Checking board stage',i+1);
  assert.equal(await (i<3?teacher:student).evaluate(()=>canWrite()),true);
  await action(writer,reader,()=>writer.locator('#answer').fill(String(C.tasks[i].answer).replace('.',',')));
  await action(writer,reader,()=>writer.locator('#check').click());
  assert.equal(C.completed(await state(reader)),i+1);
  await action(writer,reader,()=>writer.locator('#next').click());
  if(i===7){
   const saved=await state(a);
   // Disconnect fully before rejoining so a new socket cannot race the old socket's disconnect.
   await student.goto('about:blank');
   // The server returns control to the teacher when the last student socket disconnects.
   await teacher.waitForFunction(()=>canWrite());
   await student.goto(invitation);b=await frame(student);
   await student.waitForFunction(()=>!canWrite());
   await same(a,b);assert.deepEqual(await state(b),saved);
   await teacher.locator('#boardControlToggle').click();
   await Promise.all([student.waitForFunction(()=>canWrite()),teacher.waitForFunction(()=>!canWrite())]);
   await same(a,b);
  }
 }
 assert.equal((await state(a)).index,15);assert.equal(await a.getByText('Станция готова!',{exact:true}).isVisible(),true);
 await teacher.reload();a=await frame(teacher);await same(a,b);
 for(const f of [a,b])assert.equal(await f.evaluate(()=>localStorage.getItem('mathexam-proportions-expedition-v1')),null);
 const mobile=await tc.newPage();mobile.on('pageerror',e=>errors.push(e.message));
 for(const width of [320,390,1280]){await mobile.setViewportSize({width,height:900});await mobile.goto(origin+FILE);await mobile.locator('#condition').waitFor();assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'width '+width);}
 assert.deepEqual(errors,[]);console.log('LIVE_MATH_PROPORTIONS_BOARD_OK: 15 stages, two clients, hint, wrong, handoff, reload, no solo progress mutation');
}finally{if(browser)await browser.close();if(child)child.kill();await new Promise(r=>site.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
