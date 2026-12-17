'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const offline=pathToFileURL(path.resolve(__dirname,'../stereo-course/sections/download/Sections_From_Zero.html')).href;

async function check(browser,url,width){
 const page=await browser.newPage({viewport:{width,height:880}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(12000);
 try{
  await page.goto(url);
  const current=()=>page.evaluate(()=>{const s=SECTIONS_APP.getState();return s.tasks[s.current]});
  const before=await current();
  const map=page.locator('.stage-figure svg');
  await map.waitFor();
  assert.equal(await map.locator('[data-segment],[data-active-plane],[data-section-polygon]').count(),0);
  await map.press('ArrowRight');
  assert.deepEqual(await current(),before,'rotating the preview does not alter a lesson');
  const stages=await page.evaluate(()=>{
   const path=COURSE.learningPath;
   return path.map(stage=>{
    document.querySelector('[data-path-stage="'+stage.id+'"]').click();
    const figure=document.querySelector('.stage-figure svg');
    return {stage:stage.id,active:document.querySelector('.gentle-stage').dataset.stageId,
     lines:figure.querySelectorAll('[data-edge]').length,answers:figure.querySelectorAll('[data-segment],[data-section-polygon],[data-active-plane]').length,
     overflow:document.documentElement.scrollWidth-innerWidth};
   });
  });
  assert.equal(stages.length,26);
  for(const item of stages)assert(item.lines>0&&!item.answers&&item.overflow<2&&item.active===item.stage,JSON.stringify(item));
  await page.click('[data-path-stage="begin-01"]');
  await page.click('[data-stage-prediction="0"]');
  assert.equal(await page.inputValue('#research-prediction'),'0');
  assert.equal(await page.locator('.research-observation').count(),0);
  assert.equal((await current()).helpUsed,false);
  await page.click('[data-experiment="view-1"]');
  assert.equal((await current()).helpUsed,true);
  await page.reload();
  assert.equal(await page.inputValue('#research-prediction'),'0');
  assert(await page.isDisabled('#research-prediction'));
  await page.evaluate(()=>SECTIONS_MASTER.openLesson('auth-core-02'));
  await page.click('[data-action="start-interactive"]');
  await page.click('[data-plane-choice="A1B1C1D1"]');
  assert.match(await page.innerText('.step-panel .feedback.retry'),/K.*DD₁/);
  assert.equal((await current()).revealed,0);
  await page.click('.step-hint summary');
  assert.match(await page.innerText('.step-hint'),/грани при ребре A₁B₁/);
  await page.click('[data-plane-choice="MNK"]');
  await page.click('[data-reason-choice="2"]');
  assert.match(await page.innerText('.step-question .feedback.retry'),/Поверни куб/);
  assert.equal((await current()).revealed,0);
  await page.click('[data-reason-choice="1"]');
  assert.equal((await current()).revealed,1);
  assert.equal((await current()).independentSteps,0);
  await page.evaluate(()=>SECTIONS_MASTER.openLesson('theory-1'));
  await page.click('[data-action="start-interactive"]');
  await page.click('[data-plane-choice="ABCD"]');
  assert.match(await page.innerText('.step-panel .feedback.retry'),/M.*AA₁/);
  await page.click('[data-plane-choice="DD1A1A"]');
  await page.click('[data-check-option="1"]');
  assert.match(await page.innerText('.check-options + .feedback'),/AA₁ и AD/);
  await page.click('[data-check-option="2"]');
  await page.click('[data-transfer-lesson="starter-06"]');
  assert.equal(await page.evaluate(()=>SECTIONS_APP.getState().current),'starter-06');
  assert.equal((await current()).revealed,0);
  assert.equal(await page.evaluate(()=>SECTIONS_APP.getState().tasks['theory-1'].choiceEvidence),'corrected');
  assert.deepEqual(errors,[]);
 }finally{await page.close();}
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true});
 try{
  for(const width of [320,1280])await check(browser,process.env.SECTIONS_ENTRY_URL||offline,width);
 }finally{await browser.close();}
 console.log('Sections: 26 unrevealed previews, forecast, persistence, error to transfer and retained evidence at two widths.');
})().catch(e=>{console.error(e);process.exitCode=1;});
