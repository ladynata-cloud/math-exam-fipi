'use strict';
// Long-running local check for a pupil switching between the lesson and notebook.
// Supply an ISO UTC finish time, optionally an interval (ms). No real pupil data.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const start=Date.now(),deadline=Date.parse(process.argv[2]),delay=Number(process.argv[3]||30*60*1000);
assert(deadline>start&&delay>=1000);
const url=(process.env.STUDIO_ORIGIN||'http://127.0.0.1:3000')+'/ege-profil/masterskaya/';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const log=(...args)=>console.log(new Date().toISOString(),...args);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 const failures=[];
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  context.setDefaultTimeout(15000);
  context.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(url).origin!==new URL(r.url()).origin)failures.push('Unexpected origin');});
  context.on('page',p=>p.on('pageerror',e=>failures.push(e.message)));
  const teacher=await context.newPage(),p=await context.newPage();
  await p.goto(url+'#lesson/19/quick');
  await p.locator('.draft-consent input').check();
  await p.locator('.pq-note summary').click();
  const draft=p.locator('form textarea');
  await draft.fill('Сначала найду два разных набора.');
  await p.locator('.draft-state small').filter({hasText:'сохранён'}).waitFor();
  await p.locator('.pq-step').fill('5');
  const card=k=>p.locator('form [data-card="'+k+'"]');
  for(const k of [1,2,7,8])await card(k).click();
  await p.locator('.pw-prompt summary').click();
  await p.locator('.pw-assisted').filter({hasText:'вопрос'}).waitFor();
  const initial=await p.locator('.pw-draft').textContent();
  assert(initial.includes('два разных набора')&&initial.includes('1, 2, 7, 8'));
  await teacher.goto(url+'#book');
  const noteKey='mathexam:proof:v1:studio:19:quick';
  const verify=async(index,last)=>{
    const width=[390,320,1440,768,360,1024][(index-1)%6];
    await p.setViewportSize({width,height:844});
    await p.reload();
    await p.locator('.pq-note[open]').waitFor();
    assert.equal(await draft.inputValue(),last);
    assert.equal(await p.locator('.pw-draft').textContent(),initial);
    assert.match(await p.locator('.pw-assisted').innerText(),/вопрос/);
    assert.equal(await p.locator('.pq-step').inputValue(),'5');
    assert.deepEqual(await p.locator('form [data-card][aria-pressed=true]').allTextContents(),['1','2','7','8']);
    assert.equal(await p.locator('.pw-right').count(),0);
    assert.equal(await teacher.evaluate(key=>sessionStorage.getItem(key),noteKey),null);
    await p.locator('form .pw-primary').click();
    await p.locator('form+.pw-right').waitFor();
    const text='Проверю каждый ряд. Запись '+index;
    await draft.fill(text);
    await p.locator('.save-panel button').click();
    await p.locator('.save-panel [role=status] a').waitFor();
    await teacher.waitForFunction(count=>document.querySelectorAll('.entry').length===count,index);
    const top=teacher.locator('.entry').first();
    assert((await top.innerText()).includes(text));
    assert((await top.innerText()).includes('два разных набора'));
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    await p.locator('.pq-link').click();
    await p.locator('[data-stage=try]').waitFor();
    await p.locator('.pq-link').click();
    await p.locator('.pq-step').waitFor();
    assert.equal(await draft.inputValue(),text);
    assert.deepEqual(failures,[]);
    log('PASS',index,width,'px, browser draft restored, four numbers, initial version, help, fresh notebook');
    return text;
  };
  let i=0,last='Сначала найду два разных набора.';
  for(;;){
    last=await verify(++i,last);
    if(Date.now()>=deadline)break;
    await wait(Math.max(0,Math.min(deadline,start+i*delay)-Date.now()));
  }
  p.once('dialog',d=>d.accept());
  await p.locator('.draft-state button').click();
  await p.reload();await p.locator('.pq-step').waitFor();
  assert.equal(await p.locator('.pq-step').inputValue(),'');
  assert.equal(await draft.inputValue(),'');
  assert.equal(await teacher.locator('.entry').count(),i);
  log('COMPLETE',i,'checkpoints. Revoked session draft stayed deleted. Saved notebook copies remained.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
