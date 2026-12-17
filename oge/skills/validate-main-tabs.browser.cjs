"use strict";
// Run beside index.html or set SKILLS_DIR to a generated skills folder.
// Every pair uses a separate disposable context. No outside HTTP traffic.
const {chromium}=require("playwright");
const fs=require("node:fs"), path=require("node:path"), assert=require("node:assert/strict");
const html=fs.readFileSync(path.resolve(process.env.SKILLS_DIR||__dirname,"index.html"),"utf8");
const origin="https://skills.invalid/oge/skills/";
const progress="mathexam.skillLab.v1", session="mathexam.skillLab.session.v2";
const read=(p,key)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const input=p=>p.locator("#skill-answer");
const tap=(p,action)=>p.locator('.task [data-action="'+action+'"]').tap();
const id=p=>p.evaluate(()=>window.OGESkillLab.task().id);
async function answer(p,value){
  await input(p).fill(value);await tap(p,"check");
  assert(await p.locator(".task .feedback.good").isVisible(),"Correct main answer accepted");
}
function counters(data,name,counts){
  const r=data[name];
  assert(r,"Missing record "+name);
  assert.deepEqual([r.attempts,r.successful,r.independent,r.helped,r.hints],counts,name);
}
async function different(a,b){
  await answer(a,"0,68");await tap(a,"next");await input(a).fill("55");
  await answer(b,"1/8");await tap(b,"next");await input(b).fill("3,5");
  const checkBoth=async p=>{
    const data=await read(p,progress);
    counters(data,"base-q-place",[1,1,1,0,0]);
    counters(data,"n6-q-subtract",[1,1,1,0,0]);
    const saved=await read(p,session);
    assert.equal(saved.indices.base,1);assert.equal(saved.indices.n6,1);
    assert.equal(saved.taskStates["base-q-groups"].answer,"55");
    assert.equal(saved.taskStates["n6-q-decimal"].answer,"3,5");
  };
  await checkBoth(a);
  await a.reload();await b.reload();
  await checkBoth(b);
  assert.equal(await id(a),"base-q-groups");assert.equal(await input(a).inputValue(),"55");
  assert.equal(await id(b),"n6-q-decimal");assert.equal(await input(b).inputValue(),"3,5");
  await answer(b,"4");await tap(b,"next");
  await answer(a,"56");await tap(a,"next");
  await b.reload();await a.reload();
  assert.equal(await id(a),"base-q-division");assert.equal(await id(b),"n6-q-actions");
  const after=await read(a,progress);
  for(const name of ["base-q-place","n6-q-subtract","base-q-groups","n6-q-decimal"])
    counters(after,name,[1,1,1,0,0]);
}
async function same(a,b){
  await answer(a,"0,68");
  counters(await read(a,progress),"base-q-place",[1,1,1,0,0]);
  await tap(a,"hint");
  assert.equal(await a.evaluate(()=>OGESkillLab.progress["base-q-place"].hints),1);
  counters(await read(a,progress),"base-q-place",[1,1,1,0,1]);
  await answer(b,"0,68");
  assert.match(await b.locator(".task .after").innerText(),/с помощью/i);
  counters(await read(b,progress),"base-q-place",[2,2,1,1,1]);
  await b.reload();await a.reload();
  counters(await read(a,progress),"base-q-place",[2,2,1,1,1]);
}
async function conflict(a,b){
  await input(a).fill("0,14");
  await input(b).fill("0,608");
  assert.equal((await read(a,session)).taskStates["base-q-place"].answer,"0,14","Stale draft replaced saved answer");
  assert.equal(await input(b).inputValue(),"0,608","Keep unsaved text visible in the second tab");
  assert.match(await b.locator("body").innerText(),/обнови[а-яё]* (?:эту )?страниц|перезагрузи[а-яё]* (?:эту )?страниц/i);
  await b.reload();
  assert.equal(await input(b).inputValue(),"0,14");
  assert.equal((await read(b,progress))?.["base-q-place"],undefined,"Typing does not count as a check");
}
async function run(browser,width,scenario){
  const c=await browser.newContext({viewport:{width,height:width===320?568:840},
    hasTouch:true,isMobile:width<600,offline:true,serviceWorkers:"block",reducedMotion:"reduce"});
  c.setDefaultTimeout(6000);
  const errors=[];
  c.on("page",p=>p.on("pageerror",e=>errors.push(e.message)));
  await c.route("**/*",r=>{
    if(!r.request().url().startsWith(origin)){errors.push(r.request().url());return r.abort();}
    return r.fulfill({contentType:"text/html; charset=utf-8",body:html});
  });
  try{
    const a=await c.newPage(),b=await c.newPage();
    await a.goto(origin+"?topic=base");await b.goto(origin+"?topic="+(scenario===different?"n6":"base"));
    await scenario(a,b);assert.deepEqual(errors,[]);
    console.log("PASS",width,scenario.name);
  }finally{await c.close();}
}
(async()=>{
  const browser=await chromium.launch(),failed=[];
  try{
    for(const width of [320,390,1280])for(const scenario of [different,same,conflict]){
      try{await run(browser,width,scenario);}catch(e){failed.push([width,scenario.name,e.stack]);console.error("FAIL",width,scenario.name,e.message);}
    }
    if(failed.length)throw new Error(JSON.stringify(failed));
    console.log("OGE_MAIN_TABS_OK 9/9");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
