'use strict';
// Compare the learner's actual visible result before and after assistance on the two-exchange task.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const source = path.resolve(process.argv[2]);
const before = process.argv.includes('--before');
const upgradeAt = process.argv.indexOf('--upgrade-from');
const upgradeFrom = upgradeAt === -1 ? null : path.resolve(process.argv[upgradeAt + 1]);
const standalone = source.endsWith('.html');
const hundredths = value => {
  const [units, remainder] = value.split(',');
  return Number(units) * 100 + Number(remainder.padEnd(2,'0'));
};
const problem = ['2,76','3,58'];
assert.equal(hundredths(problem[0]) + hundredths(problem[1]),634);
assert.equal(6 + 8,14);
assert.equal(7 + 5 + 1,13);
function action(page, name) { return page.locator('#f56-actions [data-action="'+name+'"]'); }
async function answer(page, value) {
  const input=page.locator('#f56-answer');
  await input.focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type(value);
  await page.keyboard.press('Enter');
}
async function enter(page, locator) { await locator.focus();await page.keyboard.press('Enter'); }
async function run(browser,width,assistance,upgrade=false,supportedFinal=false) {
  let temp=null, filepath=standalone?source:path.join(source,'foundations/index.html');
  if(upgrade){
    assert(standalone && upgradeFrom);
    temp=await fs.mkdtemp(path.join(os.tmpdir(),'carry-upgrade-'));
    filepath=path.join(temp,path.basename(source));
    await fs.copyFile(upgradeFrom,filepath);
  }
  const context=await browser.newContext({viewport:{width,height:844},offline:true,reducedMotion:'reduce'});
  const page=await context.newPage();page.setDefaultTimeout(4000);
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url())) requests.push(r.url());});
  try {
    await page.goto(pathToFileURL(filepath).href);
    if(!standalone){
      await enter(page,page.locator('#f56-lessons-toggle'));
      await enter(page,page.locator('[data-lesson=decimal-ops]'));
      await enter(page,action(page,'startCarry'));
    }
    const warm=page.locator('#f56-warmup');
    for(const remaining of ['3','5']){
      await enter(page,warm.locator('[data-action=warmExchange]'));
      await enter(page,warm.locator('[data-value="'+remaining+'"]'));
    }
    await answer(page,'7,22');await enter(page,action(page,'next'));
    assert.match(await page.locator('.f56-outcome').innerText(),/самостоятельно/);
    await enter(page,action(page,'retry'));
    assert.match(await page.locator('#f56-question-text').innerText(),/7,85/);
    if(assistance){
      await enter(page,action(page,'hint'));
      assert.match(await page.locator('#f56-feedback').innerText(),/сотые/i);
      await page.reload();
    }
    await answer(page,'9,21');await enter(page,action(page,'next'));
    const status=await page.locator('.f56-outcome').innerText();
    assert.match(status,assistance?/с помощью/:/самостоятельно/);
    if(!assistance) {
      assert.equal(await action(page,'retry').count(),0,'independent double exchange stays completed');
      return;
    }
    if(upgrade){
      const legacy=await page.evaluate(()=>JSON.parse(localStorage.getItem('mathExamPreview.decimalCarry.v1')));
      assert.deepEqual(legacy.state.records['decimal-ops'].outcomes,['independent',null,'supported']);
      assert.equal(await action(page,'retry').count(),0);
      await fs.copyFile(source,filepath);
    }
    await page.reload();
    if(before){assert.equal(await action(page,'retry').count(),0,'old learner is stranded');console.log('BEFORE',width,'assisted two-exchange result persisted; no unseen two-exchange retry');return;}
    await enter(page,action(page,'retry'));
    const question=await page.locator('#f56-question-text').innerText();
    for(const operand of problem)assert(question.includes(operand));
    assert(!question.includes('6,34'));assert.equal(await page.locator('#f56-answer').inputValue(),'');
    assert.equal(await page.locator('#f56-exchange').count(),0);
    assert.equal((await page.locator('#f56-feedback').innerText()).trim(),'');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(supportedFinal){
      await answer(page,'6,24');
      assert.match(await page.locator('#f56-feedback').innerText(),/сотые/);
      await answer(page,'5,34');
      assert.match(await page.locator('#f56-feedback').innerText(),/десятые/);
      await page.reload();assert.equal(await page.locator('#f56-answer').inputValue(),'5,34');
      await answer(page,'6,34');await enter(page,action(page,'next'));
      assert.match(await page.locator('.f56-outcome').innerText(),/с помощью/);
      assert.equal(await action(page,'retry').count(),0);
      await page.reload();assert.match(await page.locator('.f56-outcome').innerText(),/с помощью/);
      console.log('SUPPORTED',width,'two distinct errors on fresh task; corrected and reloaded still assisted, no reused test');
      return;
    }
    await answer(page,'317/50');await enter(page,action(page,'next'));
    assert.match(await page.locator('.f56-outcome').innerText(),/самостоятельно/);
    assert.equal(await action(page,'retry').count(),0,'no repeated known tasks');
    await page.reload();assert.match(await page.locator('.f56-outcome').innerText(),/самостоятельно/);
    console.log(upgrade?'UPGRADED':'AFTER',width,'explicit help → retained supported → fresh double carry → 317/50 exact → independent after reload');
  } finally {assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);await context.close();if(temp)await fs.rm(temp,{recursive:true,force:true});}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true});
 try{
   if(upgradeFrom)await run(browser,390,true,true);
   if(!before)await run(browser,390,true,false,true);
   for (const width of [320,390,1280]){await run(browser,width,true);await run(browser,width,false);}
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
