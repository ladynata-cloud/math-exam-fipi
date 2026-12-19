'use strict';
// Local fixtures only, including the actual navigation from the grade 7 page.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),origin='https://mathexam.space';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 try{
  const c=await browser.newContext({viewport:{width:390,height:840},serviceWorkers:'block'}),errors=[];
  c.setDefaultTimeout(7500);
  c.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  await c.route('**/*',async r=>{
   const u=new URL(r.request().url()),f=path.resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
   return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)?r.fulfill({path:f}):r.abort();
  });
  const hub=await c.newPage();
  await hub.goto(origin+'/grade7/');
  const link=hub.locator('a[href*="lesson/alg-rational"]').first();
  const url=await link.getAttribute('href');
  async function reopen(){
   const [tab]=await Promise.all([c.waitForEvent('page'),link.click()]);
   await tab.locator('#answer').waitFor();
   return tab;
  }
  let p=await reopen();
  const input=()=>p.locator('#answer'),state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(WorkshopState.KEY)));
  const submit=async v=>{await input().fill(v);await input().press('Enter');};
  const move=async id=>{await p.goto(url.split('#')[0]+'#lesson/'+id);await p.waitForFunction(id=>JSON.parse(localStorage.getItem(WorkshopState.KEY)).last.skill===id,id);};
  const initial=await state();
  await input().fill('-5/7');
  assert.deepEqual((await state()).events,initial.events);
  await p.close();p=await reopen();
  assert.equal(await input().inputValue(),'-5/7');
  const personal=await state();
  await p.evaluate(url=>{const frame=document.createElement('iframe');frame.src=url;document.body.append(frame);},url);
  const board=p.frameLocator('iframe').first().locator('#answer');
  assert.equal(await board.inputValue(),'');
  await board.fill('777');await board.press('Enter');
  assert.deepEqual(await state(),personal);
  await p.evaluate(()=>document.querySelector('iframe').remove());
  await move('m7f-decimals');
  assert.equal(await input().inputValue(),'');
  await input().fill('0,25');
  await move('alg-rational');
  assert.equal(await input().inputValue(),'-5/7');
  await submit('1/4');
  await p.reload();
  assert(await input().isDisabled());
  await p.locator('[data-cmd=next]').click();
  assert.equal(await input().inputValue(),'');
  await input().fill('-3/4');
  await p.reload();
  assert.equal(await input().inputValue(),'-3/4');
  assert.equal(await p.locator('.v6-history li').count(),1);
  assert.deepEqual((await state()).events,initial.events);
  for(const mode of ['practice','check']){
   await p.locator('[data-cmd=mode][data-value='+mode+']').click();
   assert.equal(await input().inputValue(),'');
   await input().fill('777');
  }
  await p.close();p=await reopen();
  assert.equal(await input().inputValue(),'-3/4');
  await submit('-4');
  await p.locator('[data-cmd=next]').click();
  await submit('-1');
  assert.equal((await state()).m7Drafts?.['alg-rational'],undefined);
  assert.equal((await state()).events.length,initial.events.length+1);
  assert.equal((await state()).m7Drafts['m7f-decimals'].savedInput,'0,25');
  await p.reload();
  assert.equal(await input().inputValue(),'');
  assert.deepEqual(errors,[]);
  console.log('PASS grade 7 route, second tab, personal draft, isolated frame, skill and mode changes, accepted steps and completion');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
