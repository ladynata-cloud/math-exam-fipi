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

// The observer cannot scroll an inert iframe. Check actual on-screen geometry.
async function onScreen(f,selector){
 await f.waitForFunction(q=>{
  const r=document.querySelector(q)?.getBoundingClientRect();
  return r?.height>0&&Math.min(innerHeight,r.bottom)-Math.max(0,r.top)>=Math.min(r.height,innerHeight)*.75;
 },selector);
}
async function pickTask(f,index){
 const button=f.locator('.navitem').nth(index);
 if(!await button.isVisible())await f.locator('#toggleNav').click();
 await button.click();
}
async function carryDraft(teacher,student,origin,backend,pathName){
 const short='/trainers/college-exam/?utm_source=chatgpt.com';
 await teacher.goto(origin+'/trainers/trainer-board.html?server='+encodeURIComponent(backend)+'&trainer='+encodeURIComponent(origin+short));
 const setup=teacher.frameLocator('#trainerFrame');
 await setup.locator('#learnForm').waitFor();
 const source=new URL(await teacher.locator('#trainerFrame').getAttribute('src'),teacher.url());
 assert.equal(source.pathname,pathName,'short address must open the registered file');
 assert.equal(source.searchParams.get('utm_source'),'chatgpt.com');
 await pickTask(setup,3);
 await setup.locator('[data-variant="1"]').click();
 await setup.locator('[data-edit=number]').fill('37');
 await teacher.locator('#openShare').click();
 await teacher.locator('#continueRoom').click();
 await teacher.waitForFunction(()=>document.querySelector('#studentLink').value.includes('room='));
 const invitation=await teacher.locator('#studentLink').inputValue();
 await teacher.keyboard.press('Escape');
 const a=await frame(teacher);
 await a.waitForFunction(()=>document.querySelector('[data-edit]')?.value==='37');
 await student.goto(invitation);
 const b=await frame(student);
 await same(a,b);
 const snapshot=await state(b);
 assert.equal(snapshot.index,3);
 assert.equal(snapshot.variants[3],1);
 assert.equal(await b.locator('[data-edit=number]').inputValue(),'37');
 assert.equal(await student.locator('#trainerFrame').evaluate(el=>el.inert),true);
 // Keep the clean-room test below independent of this teacher session.
 await student.goto('about:blank');
 await teacher.goto('about:blank');
}

// Dispatch an input and use the real host control in the same event turn,
// before the SDK has had time to send its debounced draft.
async function typeAndPass(writer,viewer,receivingPage,value,button){
 await writer.evaluate(([text,id])=>{
  const field=document.querySelector('[data-edit=number]');
  field.value=text;
  field.dispatchEvent(new Event('input',{bubbles:true}));
  parent.document.getElementById(id).click();
 },[value,button]);
 await receivingPage.waitForFunction(()=>canWrite());
 await same(writer,viewer);
 assert.equal(await viewer.locator('[data-edit=number]').inputValue(),value);
}
async function trialExam(a,b){
 await action(a,b,()=>a.locator('#examBtn').click());
 await action(a,b,()=>a.locator('[data-exam-start="1"]').click());
 await action(a,b,()=>a.locator('[data-edit=number]').fill('14/9'));
 await action(a,b,()=>a.locator('[data-act=saveExam]').click());
 assert.equal((await state(b)).index,1);
 await action(a,b,()=>pickTask(a,15));
 await action(a,b,()=>a.locator('[data-edit]').first().fill('∪'));
 await action(a,b,()=>pickTask(a,1));
 await action(a,b,()=>pickTask(a,15));
 assert.equal(await b.locator('[data-edit]').first().inputValue(),'∪');
 await action(a,b,()=>a.locator('[data-act=finish]').click());
 assert.equal(await b.locator('.score strong').first().innerText(),'1/24');
 await action(a,b,()=>a.locator('[data-act=firstError]').click());
 assert.equal((await state(b)).index,1);
 assert.equal(await b.locator('[data-edit]').first().evaluate(el=>el.readOnly),true);
 await action(a,b,()=>a.locator('[data-act=reviewExam]').click());
 const reviewed=await state(b);
 assert.equal(reviewed.mode,'learn');assert.equal(reviewed.variants[1],1);
 await action(a,b,()=>a.locator('#examBtn').click());
 assert.equal(await b.locator('.score strong').first().innerText(),'1/24');
 await action(a,b,()=>a.locator('#learnBtn').click());
 assert.equal((await state(b)).mode,'learn');
}
// Variant A is available as a complete practice paper on both screens.
async function modelExam(a,b){
 await action(a,b,()=>a.locator('#examBtn').click());
 await action(a,b,()=>a.locator('[data-act=newExam]').click());
 await action(a,b,()=>a.locator('[data-exam-start="0"]').click());
 assert.equal((await state(b)).exam.variant,0);
 for(const [n,value] of [[2,'3/2'],[3,'60'],[9,'10'],[11,'-0,5'],[18,'√14'],[24,'-1']]){
  await action(a,b,()=>pickTask(a,n-1));
  assert.equal(await b.locator('#rule,.hint,.workline,.source-notes:visible,.feedback').count(),0);
  assert.match(await b.locator('.eyebrow').first().innerText(),n<18?/модель/i:/адаптация/i);
  await action(a,b,()=>a.locator('[data-edit]').first().fill(value));
 }
 await action(a,b,()=>a.locator('[data-act=finish]').click());
 assert.equal(await b.locator('.score strong').first().innerText(),'6/24');
 await action(a,b,()=>a.locator('[data-go="2"]').click());
 await action(a,b,()=>a.locator('[data-act=reviewExam]').click());
 assert.equal((await state(b)).variants[2],0);
 assert.equal(await b.locator('.mathbox .radical>sup').innerText(),'4');
 assert.deepEqual(await b.locator('.mathbox .radical>span sup').allTextContents(),['8','4','4']);
 await action(a,b,()=>a.locator('[data-edit]').first().fill('4'));
 await action(a,b,()=>a.locator('#checkStep').click());
 assert.match(await b.locator('#stepFeedback').innerText(),/показатель/);
 await action(a,b,()=>a.locator('[data-edit]').first().fill('2'));
 await action(a,b,()=>a.locator('#checkStep').click());
 assert.match(await b.locator('#stepFeedback').innerText(),/Верно/);
}
// Practice and the printed sheet share one bank. The 3 exams keep their own answers.
async function sharedPractice(a,b){
 await action(a,b,()=>a.locator('#practiceBtn').click());
 await action(a,b,()=>a.locator('#drillSelect').selectOption('20'));
 assert.equal(await b.locator('#drillSelect').inputValue(),'20');
 await action(a,b,()=>a.locator('[data-edit]').first().fill('314'));
 await action(a,b,()=>a.locator('#checkStep').click());
 assert.equal(await b.locator('#stepFeedback .bad').count(),1);
 await action(a,b,()=>a.locator('[data-act=hint]').click());
 assert.equal(await b.locator('.hint').count(),1);
 await action(a,b,()=>a.locator('[data-sheet]').click());
 assert.match(await b.locator('.paper-note').innerText(),/задача 7/);
 await action(a,b,()=>pickTask(a,23));
 assert.match(await b.locator('.mathbox').innerText(),/косинус/);
 await action(a,b,()=>a.locator('.drill [data-drill]').click());
 assert.equal(await b.locator('#drillSelect').inputValue(),'7');
 await action(a,b,()=>pickTask(a,2));
 assert.equal(await b.locator('#drillSelect').inputValue(),'20');
 assert.equal(await b.locator('[data-edit]').first().inputValue(),'314');
 assert.equal(await a.evaluate(()=>{
  const snap=getBoardTrainerState();
  return [{at:{0:21}},{at:{24:1}},{done:{'0:23':1}},{sheet:'yes'}].every(change=>
   !CollegeExamBoard.validateState({...snap,practice:{...snap.practice,...change}}));
 }),true);
 await action(a,b,()=>a.locator('#learnBtn').click());
 assert.equal((await state(b)).learn['2:0'].records[0].passed,true);
}
async function practiceChecks(page,origin,pathName){
 await page.goto(origin+pathName);
 for(const width of [320,1280]){
  await page.setViewportSize({width,height:900});
  for(const selector of ['[data-mathexam-home-link]','.board-link']){
   const box=await page.locator(selector).boundingBox();
   assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.height>=44,selector+' reachable at '+width);
  }
 }
 const counts=await page.evaluate(()=>{
  const normalize=q=>q.replace(/\s/g,'').replaceAll('−','-');
  let total=0,steps=0;
  if(drills.length!==24)throw Error('missing topic');
  for(const [i,tasks] of drills.entries()){
   const used=new Set(DATA[i].variants.map(t=>normalize(t.q)));
   if(tasks.length!==20||DATA[i].variants.length!==3)throw Error('task count');
   for(const [k,t] of tasks.entries()){
    const label='№'+(i+1)+'.'+(k+1);
    if(used.has(normalize(t.q))||!t.q||t.steps.length<3||/NaN|undefined|Infinity|\$\{/.test(JSON.stringify(t)))throw Error(label);
    used.add(normalize(t.q));total++;
    for(const s of t.steps){
     if(!s.work||!s.q||!s.hint||!s.why||!s.fields.length)throw Error('incomplete '+label);
     for(const f of s.fields)if(!matches(f,f.answer,'learn')||matches(f,'','learn')||matches(f,'not-a-number','learn'))throw Error('bad field '+label);
     steps++;
    }
   }
  }
  return {total,steps};
 });
 assert.deepEqual(counts,{total:480,steps:3185});
 await page.locator('#sheetBtn').click();
 for(let i=0;i<24;i++){
  await pickTask(page,i);
  assert.equal(await page.evaluate(()=>getVariant()),9);
  assert.equal(await page.evaluate(()=>document.querySelector('.mathbox').innerHTML===formatTaskMath(drills[S.index][6].q)),true);
 }
 await page.locator('.drill [data-drill]').click();
 await page.locator('#drillSelect').selectOption('18');
 await page.locator('[data-edit]').first().fill('313');
 await page.reload();
 assert.equal(await page.locator('#drillSelect').inputValue(),'18');
 assert.equal(await page.locator('[data-edit]').first().inputValue(),'313');
 const url=new URL(await page.locator('.board-link').getAttribute('href'),origin);
 assert.equal(url.searchParams.get('trainer'),pathName+'?n=24&p=18');
 await page.locator('#examBtn').click();
 assert.equal(await page.locator('[data-exam-start]').count(),3);
 await page.locator('#practiceBtn').click();
 assert.equal(await page.locator('#drillSelect').inputValue(),'18');
 await page.goto(origin+pathName+'?board=1&n=24&p=18');
 assert.equal(await page.locator('#drillSelect').inputValue(),'18');
 assert.equal(await page.locator('[data-edit]').first().inputValue(),'');
 console.log('COLLEGE_PRACTICE_OK: 480 new exercises, 3185 steps, paper selection, reload, isolated board entry');
}

async function testRadical(page){
 await pickTask(page,17);
 await page.locator('[data-variant="0"]').click();
 for(const value of ['-2','3','-1','4','9','1','14']){
  await page.locator('[data-edit=number]').fill(value);
  await page.locator('#checkStep').click();
  assert.match(await page.locator('#stepFeedback').innerText(),/Верно/);
  await page.locator('[data-act=advance]').click();
 }
 const field=page.locator('[data-kind=radical] [data-edit]');
 await field.fill('√(14');await page.locator('#checkStep').click();
 assert.equal(await page.locator('#stepFeedback .bad').count(),1,'a missing parenthesis must not pass');
 await field.fill('√(14)');await page.locator('#checkStep').click();
 assert.match(await page.locator('#stepFeedback').innerText(),/Верно/);
}

async function testSelection(page,origin,pathName,backend){
 await page.goto(origin+pathName+'?utm_source=chatgpt.com');
 await pickTask(page,3);
 await page.locator('[data-variant="2"]').click();
 await page.locator('[data-edit]').first().fill('321');
 const target=new URL(await page.locator('.board-link').getAttribute('href'),origin);
 assert.equal(target.searchParams.get('trainer'),pathName+'?n=4&v=2');
 target.searchParams.set('server',backend);
 await page.goto(target.href);
 const task=page.frameLocator('#trainerFrame');
 await task.locator('[data-variant="2"][aria-pressed=true]').waitFor();
 assert.match(await task.locator('.panel h2').first().innerText(),/Вычитание комплексных/);
 assert.equal(await task.locator('[data-edit]').first().inputValue(),'');
}
async function testIntervals(a,b){
 await action(a,b,()=>pickTask(a,15));
 for(const values of [['0'],['3'],['-3','3'],['-9']]){
   for(const [j,text] of values.entries())await action(a,b,()=>a.locator('[data-edit]').nth(j).fill(text));
   await action(a,b,()=>a.locator('#checkStep').click());
   await action(a,b,()=>a.locator('[data-act=advance]').click());
 }
 await action(a,b,()=>a.locator('[data-add-part]').click());
 await action(a,b,()=>a.locator('[data-act=hint]').click());
 assert.equal(await b.locator('.interval-part').count(),2);
 await action(a,b,()=>a.locator('[data-act=hint]').click());
 for(const [j,v] of ['−∞','−3','3','+∞'].entries())await action(a,b,()=>a.locator('[data-edit]').nth(j).fill(v));
 await action(a,b,()=>a.locator('[data-bracket=right]').first().selectOption(']'));
 await action(a,b,()=>a.locator('#checkStep').click());
 assert.match(await b.locator('#stepFeedback').innerText(),/правую скобку/);
 await action(a,b,()=>a.locator('[data-bracket=right]').first().selectOption(')'));
 await action(a,b,()=>a.locator('#checkStep').click());
 assert.match(await b.locator('#stepFeedback').innerText(),/Верно/);
}
async function compactCheck(page,origin,pathName){
 for(const [width,height] of [[320,540],[390,720],[520,610]]){
  await page.setViewportSize({width,height});
  await page.goto(origin+pathName+'?board=1');
  const metrics=await page.evaluate(()=>{
    let count=0,maxWidth=0,maxBottom=0;
    for(const [i,t] of DATA.entries())for(const [v,task] of t.variants.entries()){
      S=initial();S.index=i;S.variants[i]=v;
      const st=getLearn();
      for(const [step] of task.steps.entries()){
        st.step=step;render();count++;
        maxWidth=Math.max(maxWidth,document.documentElement.scrollWidth);
        maxBottom=Math.max(maxBottom,$('checkStep').getBoundingClientRect().bottom);
        if(content.innerText.includes('${'))throw Error('Unrendered template');
      }
    }
    return {count,maxWidth,maxBottom};
  });
  assert.equal(metrics.count,456);
  assert.ok(metrics.maxWidth<=width);
  if(width>=390)assert.ok(metrics.maxBottom<=height+6);
 }
 console.log('COLLEGE_EXAM_COMPACT_OK: 456 steps, three compact viewports');
}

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
 await carryDraft(teacher,student,origin,backend,pathName);
 await teacher.goto(origin+'/trainers/trainer-board.html?server='+encodeURIComponent(backend)+'&trainer='+encodeURIComponent(pathName));
 await teacher.locator('#openShare').click();await teacher.locator('#createRoom').click();await teacher.waitForFunction(()=>document.querySelector('#studentLink').value.includes('room='));const studentURL=await teacher.locator('#studentLink').inputValue();await teacher.keyboard.press('Escape');await student.goto(studentURL);
 let a=await frame(teacher),b=await frame(student);await same(a,b);assert.equal((await state(a)).index,0,'personal course position must not enter shared room');
 assert.equal(await b.locator('[data-edit=number]').inputValue(),'','a clean room does not import the previous draft');
 assert.equal((await state(b)).learn['3:1'],undefined);
 await action(a,b,()=>a.locator('#checkStep').click());
 assert.ok((await b.locator('#stepFeedback').innerText()).trim(),'empty submission must show guidance on both sides');
 await onScreen(b,'#stepFeedback');
 await action(a,b,()=>a.locator('[data-edit=number]').fill('63'));
 await action(a,b,()=>a.locator('#checkStep').click());assert.match(await b.locator('#stepFeedback').innerText(),/Пока не получилось/);
 await onScreen(b,'#stepFeedback .bad');
 await action(a,b,()=>a.locator('[data-act=hint]').click());assert.equal(await b.locator('.hint').count(),1);
 await onScreen(b,'.hint');
 await action(a,b,()=>a.locator('[data-edit=number]').fill('64'));
 for(const f of [a,b])assert.equal(await f.locator('.editor.wrong,#stepFeedback .bad').count(),0,'editing must clear stale feedback');
 await action(a,b,()=>a.locator('#checkStep').click());assert.match(await b.locator('#stepFeedback').innerText(),/Верно/);
 await onScreen(b,'#stepFeedback .good');
 const checked=await state(b);
 assert.equal(await b.evaluate(()=>{
  const s=getBoardTrainerState();s.layout[0][1][1]='9876';
  try{applyBoardTrainerState(s);return false;}catch(_){return true;}
 }),true,'a verified answer and its visible value cannot disagree');
 assert.deepEqual(await state(b),checked);
 assert.equal(await b.locator('[data-edit=number]').inputValue(),'64');
 await action(a,b,()=>a.locator('[data-act=advance]').click());assert.equal(await b.locator('[data-edit=numerator]').count(),1);
 await action(a,b,()=>a.locator('[data-edit=numerator]').fill('64'));
 await action(a,b,()=>a.locator('[data-edit=denominator]').fill('0'));
 await action(a,b,()=>a.locator('#checkStep').click());
 assert.match(await b.locator('#stepFeedback').innerText(),/ноль/);
 await action(a,b,()=>a.locator('[data-edit=denominator]').fill('45'));
 await action(a,b,()=>a.locator('#checkStep').click());
 await action(a,b,()=>a.locator('[data-act=advance]').click());
 await action(a,b,()=>a.locator('#rule summary').click());
 await action(a,b,()=>a.locator('[data-variant="1"]').click());
 await action(a,b,()=>a.locator('[data-variant="0"]').click());assert.equal((await state(b)).learn['0:0'].step,2);
 await action(a,b,()=>a.locator('[data-variant="1"]').click());
 await typeAndPass(a,b,student,'31','boardControlToggle');
 await typeAndPass(b,a,teacher,'32','releaseControl');
 await action(a,b,()=>a.locator('[data-variant="0"]').click());
 assert.equal((await state(b)).learn['0:0'].step,2);
 await action(a,b,()=>a.locator('.source-notes summary').click());
 await action(a,b,()=>pickTask(a,5));
 assert.equal((await state(b)).panels[3],false);
 await onScreen(b,'.prompt');
 await testIntervals(a,b);
 await trialExam(a,b);
 await modelExam(a,b);
 await sharedPractice(a,b);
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
 await testRadical(own);
 await testMathLayout(own,origin,pathName);
 await testSelection(own,origin,pathName,backend);
 await compactCheck(own,origin,pathName);
 const practicePage=await browser.newPage();practicePage.on('pageerror',e=>errors.push(e.message));
 await practiceChecks(practicePage,origin,pathName);await practicePage.close();
 assert.deepEqual(errors,[]);console.log('COLLEGE_EXAM_BOARD_OK: actual board, drafts, incorrect and correct checks, hints, fractions, variant return, handoff, late join, reload and separate personal storage');
}finally{if(browser)await browser.close();if(child)child.kill();await new Promise(r=>site.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
