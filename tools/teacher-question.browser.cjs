'use strict';
// Serve the repository at 127.0.0.1:8765. Only synthetic questions are used.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const host='http://127.0.0.1:'+(process.env.MATHEXAM_PORT||'8765');
const key='mathexam.teacher.question.v1.5';
const saved='Где находится отметка <b>половины</b> метра?';
const note='Пример заметки для проверки';
const other='Как сравнить отрезки?';

async function run(browser,width,denied){
 const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).origin===host?r.continue():r.abort());
 if(denied)await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}}));
 const el=s=>page.locator(s);
 const click=s=>el(s).click();
 const value=()=>el('#question').inputValue();
 const storage=()=>page.evaluate(k=>localStorage.getItem(k),key);
 const panel=()=>click('#questionSummary');
 await page.goto(host+'/pedagogam/podskazki/#klass-5');
 await el('#fractionHelp a').waitFor();
 assert.equal(await el('#fractionHelp a').getAttribute('href'),'/route/fractions/');
 const sample=await value();
 await el('#question').fill(saved);
 await panel();
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 if(denied){
  assert(await el('#keepQuestion').isDisabled());
  assert.match(await el('#questionStatus').innerText(),/недоступна/);
  assert.equal(await value(),saved);
  await click('#try');
  await page.frameLocator('#tester').locator('body').waitFor();
  await click('#shut');
 }else{
  assert.equal(await storage(),null);
  await el('#comment').evaluate((e,text)=>{e.value=text;e.dispatchEvent(new Event('input'))},note);
  await el('#keepQuestion').press('Enter');
  assert.equal(await storage(),saved);
  assert(!await page.evaluate(text=>JSON.stringify(localStorage).includes(text),note));
  await click('#grades button:nth-child(2)');
  assert.equal(await el('#percentLesson a[target="_blank"][rel~="noopener"]').count(),3);
  assert(!await el('#fractionHelp').isVisible());
  await panel();
  assert(!await el('#loadQuestion').isVisible());
  await page.reload();
  await click('#grades button:first-child');
  assert.equal(await value(),sample);
  assert.equal(await el('#comment').inputValue(),'');
  await click('#try');
  assert(!(await el('#tester').getAttribute('srcdoc')).includes('половины'));
  await click('#shut');
  await click('#observe');
  await page.frameLocator('#sheet-5').locator('#steps input').first().check();
  await click('#closeSheet');
  await el('#offer').uncheck();
  await click('#try');
  const field=page.frameLocator('#tester').locator('#answer input').first();
  await field.fill('50');
  assert.equal(await field.inputValue(),'50');
  await click('#shut');
  await panel();
  await click('#loadQuestion');
  assert.equal(await value(),saved);
  assert.equal(await el('#hint-typeset b').count(),0);
  await el('#question').fill(other);
  for(const action of ['#keepQuestion','#loadQuestion','#clearQuestion','#original']){
   page.once('dialog',d=>d.dismiss());
   await click(action);
   assert.equal(await storage(),saved);
   assert.equal(await value(),other);
  }
  page.once('dialog',d=>d.accept());
  await click('#clearQuestion');
  assert.equal(await storage(),null);
  assert.equal(await value(),other);
  assert(!await el('#loadQuestion').isVisible());
  await page.evaluate(k=>localStorage.setItem(k,'?'.repeat(351)),key);
  await page.reload();
  await panel();
  assert(!await el('#loadQuestion').isVisible());
  assert.match(await el('#questionStatus').innerText(),/повреждена/);
 }
 assert.deepEqual(errors,[]);
 await page.close();
 console.log('PASS',width,denied?'storage disabled':'save, restore and delete');
}
(async()=>{
 const browser=await chromium.launch();
 try{for(const width of [320,390,1280])await run(browser,width,false);await run(browser,390,true)}
 finally{await browser.close()}
 console.log('TEACHER_QUESTION_PASS');
})().catch(err=>{console.error(err);process.exitCode=1});
