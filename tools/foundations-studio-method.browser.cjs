'use strict';
// Exercise the shipped HTML with no network or learner account.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const studio=pathToFileURL(path.resolve(__dirname,'../foundations/fraction-studio.html')).href;
async function run(browser,width){
 const context=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width,height:820}});
 const p=await context.newPage(),errors=[],requests=[];
 p.on('request',r=>{
   if(r.url().split('#')[0]!==studio || !r.isNavigationRequest())requests.push(r.url());
 });
 p.setDefaultTimeout(6000);
 p.on('pageerror',e=>errors.push(e.message));
 const el=id=>p.locator('#'+id),txt=id=>el(id).innerText();
 const press=id=>el(id).press('Enter');
 const answer=async(id,s)=>{await el(id).fill(s);await press(id);};
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
   [...document.querySelectorAll('button,input,svg')].every(e=>!e.getClientRects().length||
     (e.getBoundingClientRect().left>=-1&&e.getBoundingClientRect().right<=innerWidth+1))));
 try{
  await p.goto(studio);
  assert.equal(await p.locator('script[src]').count(),0);
  assert.equal(await p.locator('a:visible:not([href^="#"])').count(),0);
  await el('ribbon-handle').press('ArrowLeft');await press('ribbon-next');
  for(let i=0;i<3;i++)await el('ribbon-handle').press('ArrowRight');
  await answer('ribbon-value','10/24');
  const begin=()=>p.locator('#ribbon-extra button').press('Enter');
  await begin();
  for(const [i,wrong,valid,n,clue] of [[1,'2/6','0,75',4,/четверт/],[2,'2/7','14/24',12,/клеток/]]){
   assert(await el('answer-support').isHidden());
   assert(await el('answer-model').isHidden());
   assert.doesNotMatch(await p.locator('body').innerText(),/3\/4|7\/12/);
   if(i===2){
    await answer('answerInput','3/4');
    assert.match(await txt('feedback-answer'),/вместо неё треть/);
   }
   await answer('answerInput',wrong);
   assert.match(await txt('feedback-answer'),/и числители, и знаменатели/);
   assert.match(await txt('feedback-answer'),clue);
   await el('answerInput').fill('3/');await p.reload();
   assert.equal(await el('answerInput').inputValue(),'3/');
   assert.equal(await txt('feedback-answer'),'');
   await press('answerHelp');
   assert.match(await el('answerCanvas').getAttribute('aria-label'),new RegExp(n+' клеток'));
   for(const color of ['green','copper']){
    assert.equal(await p.locator('#answerCanvas [data-cut='+color+']').count(),n-1);
    const span=async type=>Number(await p.locator('#answerCanvas [data-'+type+'='+color+']').getAttribute('width'));
    assert(Math.abs(await span('color')*(color==='green'?i+1:4)-await span('track'))<0.002);
   }
   await press('answer-method');await p.reload();
   assert(await el('answer-step').isVisible());
   assert.doesNotMatch(await txt('scene-answer'),/3\/4|7\/12/);
   await fit();
   if(i===1){
    await press('answer-reveal');await p.reload();
    assert.match(await txt('answer-solution'),/3\/4/);
    await fit();
   }
   await answer('answerInput',valid);
   assert.match(await txt('feedback-answer'),i===1?/после просмотра разбора/:/с подсказкой/);
   if(i===1)await press('nextTransfer');
  }
  await p.locator('#scene-answer .studio-return button').press('Enter');
  await begin();assert.equal(await el('answerInput').inputValue(),'');
  assert.match(await txt('answer-instruction'),/Знакомая/);
  await answer('answerInput','6/8');
  assert.match(await txt('feedback-answer'),/Знакомая/);
  await press('nextTransfer');await answer('answerInput','7/12');
  await p.locator('#transfer-done a').press('Enter');
  await el('park-value').waitFor();
  assert(await el('park-support').isHidden());
  await answer('park-value','5/18');assert.match(await txt('park-status'),/уже привели/);
  await el('park-value').fill('13/');await p.reload();
  await press('park-help');await press('park-method');
  assert.doesNotMatch(await txt('ribbon-park'),/13\/18/);
  await press('park-reveal');await p.reload();
  assert.match(await txt('park-solution'),/13\/18/);await fit();
  await answer('park-value','26/36');
  assert.match(await txt('park-status'),/после просмотра разбора/);
  assert.equal(await p.locator('#park-grid span').count(),18);
  assert.equal(await p.locator('#park-grid span:empty').count(),13);
  assert(await el('park-more').isHidden());
  await p.locator('#ribbon-park a[href="#ribbon-play"]').press('Enter');
  await el('ribbon-handle').waitFor();
  assert.deepEqual(requests,[],'The complete studio must work from one file');
  assert.deepEqual(errors,[]);
  console.log('STUDIO_METHOD_OK',width);
 }finally{await context.close();}
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 try{for(const width of [320,1280])await run(browser,width);}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
