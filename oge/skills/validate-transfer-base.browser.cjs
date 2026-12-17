"use strict";
// Real generated page, no external requests, no use of existing browser data.
const assert=require("node:assert/strict");
const path=require("node:path"), fs=require("node:fs");
const {chromium}=require("playwright");
const origin="https://mathexam.test/oge/skills/";
const file=path.join(__dirname,"index.html");
const cases={
  base:[
    ["place","0,68","40","4","десятых","сотых","decimal-add-subtract.html"],
    ["groups","56","24","10","коробки","6 + 6","multiplication-division/multiplication-meaning.html"],
    ["division","14","4","18","поровну","6 · 4","multiplication-division/tabular-division.html"],
    ["sign",0,"−3","−7","влево","вправо","negative-add-subtract.html"]
  ],
  n6:[
    ["subtract","1/8","4","1","восьмые","4/8","fraction-common-denominator.html"],
    ["decimal","4","120","12","запятая","100","multiplication-division/decimal-divisor-shift.html"],
    ["actions","−7","−6","6","множители","умножение","order-of-operations.html"],
    ["fraction-division",0,"7/3","3/7","обратной","7/3","/trainers/drobi-oge-trainer.html#practice=fraction-multiply"]
  ]
};
const errors=[];
async function open(browser,width){
  const p=await browser.newPage({viewport:{width,height:720},hasTouch:width<800,isMobile:width<800,
    colorScheme:width===390?"dark":"light",reducedMotion:"reduce",serviceWorkers:"block"});
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(4500);
  await p.route("**/*",r=>r.request().url().startsWith(origin)?r.fulfill({path:file}):r.abort());
  return p;
}
async function probe(p){
  return p.evaluate(()=>JSON.stringify([window.OGESkillLab.progress,window.OGESkillLab.state.taskStates,localStorage]));
}
async function miss(p,bad,second=false){
  if(typeof bad==="number")await p.locator('button[data-action=option][data-index="'+(second?2:1)+'"]').click();
  else await p.locator("#skill-answer").fill(second?"999":"998");
  await p.locator('.task [data-action="check"]').click();
}
async function routine(p,topic,row){
  const [name,expected,value,trap,explanation,proof,link]=row;
  const id=topic+"-q-"+name;
  assert.equal(await p.evaluate(()=>OGESkillLab.task().id),id);
  const box=p.locator(".foundation-return");
  assert.equal(await box.count(),0);
  await miss(p,expected);
  assert.equal(await box.count(),0);
  await miss(p,expected,true);
  assert.equal(await box.count(),1,id+" repeated error");
  const main=()=>p.evaluate(id=>{
    const app=window.OGESkillLab, step=app.state.taskStates[id];
    return [app.task().id,step.answer,step.selected,step.helpUsed,app.progress[id]];
  },id);
  const snapshot=await main();
  await p.reload();
  assert.deepEqual(await main(),snapshot,id+" resume original attempts after reload");
  assert.equal(await box.count(),1,id+" resume follow-up after reload");
  const before=await probe(p);
  const field=p.locator("#foundation-answer");
  assert(await field.isVisible());
  const anchor=box.locator("a");
  assert.equal(await anchor.getAttribute("href"),link.startsWith("/")?link:"/trainers/oge-basics/"+link);
  assert.equal(await anchor.getAttribute("target"),"_blank");
  assert.match(await anchor.getAttribute("rel"),/noopener/);
  assert.match(await box.locator("#foundation-return-note").textContent(),/закрой/);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,id+" panel width");
  const status=box.locator("#foundation-status");
  if(name==="sign")assert.notEqual(value,"−4","additional example does not reveal the original result");
  if(name==="fraction-division"||name==="subtract")assert((await box.locator("label .transfer-ratio").count())>0);
  await field.fill("1/00");await field.press("Enter");
  assert.match(await status.textContent(),/ноль/);
  await field.fill(trap);
  await box.locator('[data-transfer="foundation-check"]').click();
  assert((await status.textContent()).toLowerCase().includes(explanation),id+" diagnostic");
  assert.equal(await field.getAttribute("aria-invalid"),"true");
  await field.fill("888");await field.press("Enter");
  assert((await status.textContent()).length>=12,id+" second cue");
  if(value.startsWith("−")){
    await field.fill(value.slice(1));
    await box.locator('[data-transfer="foundation-key"]').click();
  }else if(value.includes("/")){
    await field.fill("7");await box.locator('[data-transfer="foundation-key"]').click();
    await field.press("3");
  }else await field.fill(value);
  assert.equal(await field.inputValue(),value);
  await field.press("Enter");
  assert.equal(await field.count(),0,id+" substep solved");
  assert((await status.textContent()).toLowerCase().includes(proof),id+" proof");
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,id+" proof width");
  await box.locator('[data-transfer="foundation-back"]').click();
  assert.equal(await p.evaluate(()=>document.activeElement.matches("#skill-answer,button[data-action=option]")),true,id+" focus");
  assert.equal(await probe(p),before,id+" side exercise leaves main grade and draft untouched");
  if(typeof expected==="number")await p.locator('button[data-action=option][data-index="'+expected+'"]').click();
  else await p.locator("#skill-answer").fill(expected);
  await p.locator('.task [data-action="check"]').click();
  assert.equal(await box.count(),0);
  assert.match(await p.locator(".task .after").textContent(),/с помощью/);
  const score=await p.evaluate(id=>OGESkillLab.progress[id],id);
  assert.deepEqual([score.attempts,score.helped,score.independent,score.feedbackHints],[3,1,0,2]);
  await p.locator('.task [data-action="next"]').click();
}
(async()=>{
 const b=await chromium.launch();
 let passed=0,blocked=0;
 try {
  for(const width of [320,390,1280]){
   for(const topic of Object.keys(cases)){
    const p=await open(b,width);
    await p.goto(origin+"?topic="+topic);
    for(const row of cases[topic]){
     console.log(width,topic,row[0]);
     await routine(p,topic,row);passed++;
    }
    await p.close();
   }
  }
  for(const mode of ["board","learning","embed","embedded","groupLesson","exam","room","teacher","mode=exam"]){
    const p=await open(b,320);
    await p.goto(origin+"?topic=base&"+mode);
    await miss(p,"");await miss(p,"",true);
    assert.equal(await p.locator(".foundation-return").count(),0,mode);
    await p.reload();
    assert.equal(await p.locator(".foundation-return").count(),0,mode+" reload");
    await p.close();blocked++;
  }
  assert.deepEqual(errors,[]);
  console.log("OGE_TRANSFER_BASE_OK",{passed,blocked});
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
