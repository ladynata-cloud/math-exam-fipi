'use strict';
// Full production board host and SDK, two isolated Chromium contexts, real local
// Socket.IO service. Native UI events; no state injection or production pupils.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),net=require('node:net'),{spawn}=require('node:child_process'),{chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'../..');
let browser,child;const errors=[];
const site=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost');let file=path.resolve(ROOT,'.'+decodeURIComponent(u.pathname));if(!file.startsWith(ROOT+path.sep))throw Error();if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch(_){res.writeHead(404).end();}});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function frame(page){await page.waitForFunction(()=>document.querySelector('#mirrorStatus')?.dataset.mirrorStatus==='connected');const f=page.frames().find(x=>x.url().includes('/college-exam/'));assert(f);await f.waitForFunction(()=>typeof getBoardTrainerState==='function');return f;}
const state=f=>f.evaluate(()=>getBoardTrainerState());
async function same(a,b){const expected=await state(a);await b.waitForFunction(v=>JSON.stringify(getBoardTrainerState())===JSON.stringify(v),expected);const visible=f=>f.evaluate(()=>({content:document.querySelector("#content").innerText,inputs:[...document.querySelectorAll("[data-edit]")].map(e=>e.value)}));assert.deepEqual(await visible(a),await visible(b));}
async function action(a,b,run){const before=JSON.stringify(await state(a));await run();await a.waitForFunction(v=>JSON.stringify(getBoardTrainerState())!==v,before);await same(a,b);}

// Native Chromium geometry, rather than only comparing formula text.
async function testMathLayout(page,origin,pathName){
 for(const width of [1280,390]){
  await page.setViewportSize({width,height:900});
  await page.goto(origin+pathName);
  const stats=await page.evaluate(()=>{
   const fail=[],measure=(el)=>el.getBoundingClientRect();
   function lastBase(script){
    const n=script.previousSibling;
    if(n?.nodeType!==Node.TEXT_NODE)return null;
    const i=n.textContent.trimEnd().length-1;if(i<0)return null;
    const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);return r.getBoundingClientRect();
   }
   let powers=0,lower=0,pairs=0,roots=0,questions=0;
   for(let i=0;i<DATA.length;i++)for(let v=0;v<3;v++){
    S.index=i;S.variants[i]=v;S.learn={};S.mode='learn';showHint=false;render();
    const root=document.querySelector('.mathbox'),box=measure(root);questions++;
    const tag='№'+(i+1)+' / '+v+' / '+innerWidth;
    const check=(ok,what)=>{if(!ok)fail.push(tag+': '+what)};
    const template=document.createElement('template');template.innerHTML=DATA[i].variants[v].q;
    check(root.textContent===template.content.textContent,'formula text changed');
    for(const exponent of root.querySelectorAll('sup:has(.frac)')){
     const base=lastBase(exponent),r=measure(exponent);
     powers++;
     check(!!base,'no preceding base');
     if(base){check(r.top<base.top-base.height*.1,'compound power not raised');check(r.bottom<=base.top+base.height*.55,'compound power overlaps base baseline');}
     check(r.top>=box.top&&r.bottom<=box.bottom,'exponent clipped');
     for(const f of exponent.querySelectorAll('.frac')){const a=measure(f.firstElementChild),z=measure(f.lastElementChild);check(a.bottom<=z.top+1,'fraction not vertical');}
    }
    for(const sub of root.querySelectorAll('sub:has(.frac)')){
     lower++;const r=measure(sub);
     check(r.top>=box.top&&r.bottom<=box.bottom,'fractional logarithm base clipped');
     if(!sub.closest('.log-scripts')){const base=lastBase(sub);if(base)check(r.bottom>base.bottom,'fractional base not lowered');}
    }
    for(const pair of root.querySelectorAll('.log-scripts')){
     pairs++;const a=measure(pair.firstElementChild),z=measure(pair.lastElementChild);
     check(Math.abs(a.left-z.left)<1,'log upper and lower indices not aligned');
     check(a.bottom<=z.top+1,'log indices overlap');
    }
    for(const index of root.querySelectorAll('.radical>sup')){
     roots++;const a=measure(index),z=measure(index.parentElement.lastElementChild);
     check(a.top<z.top+z.height*.4,'root index not raised');
    }
   }
   return {fail,powers,lower,pairs,roots,questions};
  });
  assert.equal(stats.questions,72);assert.equal(stats.powers,9);assert.ok(stats.lower>=4);assert.equal(stats.pairs,3);assert.equal(stats.roots,3);
  assert.deepEqual(stats.fail,[]);
 }
 await page.setViewportSize({width:1280,height:900});await page.goto(origin+pathName);
 await page.evaluate(()=>{S=initial();go(8)});
 await page.locator('[data-edit=number]').fill('2');await page.locator('#checkStep').click();assert.match(await page.locator('#stepFeedback').innerText(),/Верно/);
 await page.locator('[data-act=advance]').click();await page.locator('[data-edit=number]').fill('1');await page.locator('#checkStep').click();assert.match(await page.locator('#stepFeedback').innerText(),/Верно/);
 await page.locator('[data-act=advance]').click();await page.locator('[data-edit=number]').fill('10');await page.locator('#checkStep').click();assert.match(await page.locator('#stepFeedback').innerText(),/Верно/);
 await page.locator('[data-act=advance]').click();await page.locator('[data-edit=number]').fill('10');await page.locator('#checkStep').click();assert.match(await page.locator('#stepFeedback').innerText(),/Верно/);
 console.log('COLLEGE_MATH_LAYOUT_OK: 72 variants at two widths, compound powers, fractional log bases, aligned log indices, root indices, exercise 9A answers');
}

(async()=>{try{
 await new Promise(r=>site.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+site.address().port;
 const probe=net.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));
 const env={...process.env,HOST:'127.0.0.1',PORT:String(port)};delete env.TRAINER_REGISTRY_PATH;delete env.PROGRESS_STORE_PATH;delete env.PROGRESS_PERSISTENCE_CONFIRMED;
 child=spawn(process.execPath,['index.js'],{cwd:path.join(ROOT,'board-server'),env,stdio:['ignore','ignore','pipe']});child.stderr.on('data',()=>{});const backend='http://127.0.0.1:'+port;
 let ready=false;for(let i=0;i<150;i++){try{if((await fetch(backend+'/health')).ok){ready=true;break;}}catch(_){}await pause(50);}assert(ready,'backend starts');
 browser=await chromium.launch({headless:true});const teacherContext=await browser.newContext({viewport:{width:1280,height:900}}),studentContext=await browser.newContext({viewport:{width:1280,height:900}});const teacher=await teacherContext.newPage(),student=await studentContext.newPage();for(const p of [teacher,student]){p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());}

 const pathName='/trainers/college-exam/index.html',store='mathexam-college-exam-2026-v2';
 const seed=JSON.stringify({mode:'learn',index:9,variants:{},learn:{},exam:null});
 for(const p of [teacher,student]){
   await p.goto(origin+pathName);await p.evaluate(([key,value])=>localStorage.setItem(key,value),[store,seed]);
 }
 await teacher.goto(origin+'/trainers/trainer-board.html?server='+encodeURIComponent(backend)+'&trainer='+encodeURIComponent(pathName));
 await teacher.locator('#openShare').click();await teacher.locator('#createRoom').click();await teacher.waitForFunction(()=>document.querySelector('#studentLink').value.includes('room='));const studentURL=await teacher.locator('#studentLink').inputValue();await teacher.keyboard.press('Escape');await student.goto(studentURL);
 let a=await frame(teacher),b=await frame(student);await same(a,b);assert.equal((await state(a)).index,0,'personal course position must not enter shared room');
 await action(a,b,()=>a.locator('[data-edit=number]').fill('63'));
 await action(a,b,()=>a.locator('#checkStep').click());assert.match(await b.locator('#stepFeedback').innerText(),/Пока не получилось/);
 await action(a,b,()=>a.locator('[data-act=hint]').click());assert.equal(await b.locator('.hint').count(),1);
 await action(a,b,()=>a.locator('[data-edit=number]').fill('64'));
 await action(a,b,()=>a.locator('#checkStep').click());assert.match(await b.locator('#stepFeedback').innerText(),/Верно/);
 await action(a,b,()=>a.locator('[data-act=advance]').click());assert.equal(await b.locator('[data-edit=numerator]').count(),1);
 await action(a,b,()=>a.locator('[data-edit=numerator]').fill('64'));
 await action(a,b,()=>a.locator('[data-edit=denominator]').fill('45'));
 await action(a,b,()=>a.locator('#checkStep').click());
 await action(a,b,()=>a.locator('[data-act=advance]').click());
 await action(a,b,()=>a.locator('#rule summary').click());
 await action(a,b,()=>a.locator('[data-variant="1"]').click());
 await action(a,b,()=>a.locator('[data-variant="0"]').click());assert.equal((await state(b)).learn['0:0'].step,2);
 await teacher.locator('#boardControlToggle').click();await student.waitForFunction(()=>canWrite());
 if(!await b.locator('.navitem').nth(13).isVisible())await b.locator('#toggleNav').click();
 await action(b,a,()=>b.locator('.navitem').nth(13).click());
 await action(b,a,()=>b.locator('[data-variant="2"]').click());
 await action(b,a,()=>b.locator('[data-edit]').first().fill('2'));
 const prior=await state(a);
 const forged=await b.evaluate(()=>{const x=getBoardTrainerState();x.index=24;try{applyBoardTrainerState(x);return false;}catch(_){return true;}});
 assert(forged);assert.deepEqual(await state(b),prior);
 await student.reload();b=await frame(student);await same(a,b);
 const lateContext=await browser.newContext(),late=await lateContext.newPage();late.on('pageerror',e=>errors.push(e.message));await late.goto(studentURL);const c=await frame(late);await same(a,c);
 // Board mode never changes the independently saved learner state.
 for(const p of [teacher,student])assert.equal(await p.evaluate(k=>localStorage.getItem(k),store),seed);
 // The unchanged autonomous path still checks the exact first step and saves it.
 const solo=await browser.newContext();const own=await solo.newPage();own.on('pageerror',e=>errors.push(e.message));
 await own.goto(origin+pathName);await own.locator('[data-edit=number]').fill('64');await own.locator('#checkStep').click();assert.match(await own.locator('#stepFeedback').innerText(),/Верно/);await own.reload();assert.match(await own.locator('#stepFeedback').innerText(),/Верно/);
 await testMathLayout(own,origin,pathName);
 assert.deepEqual(errors,[]);console.log('COLLEGE_EXAM_BOARD_OK: actual board, drafts, incorrect and correct checks, hints, fractions, variant return, handoff, late join, reload and separate personal storage');
}finally{if(browser)await browser.close();if(child)child.kill();await new Promise(r=>site.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
