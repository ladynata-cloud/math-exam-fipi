'use strict';
const {chromium}=require('playwright');
const {strict:assert}=require('node:assert');
const {createServer}=require('node:http');
const {handler}=require('./preview.cjs');
const {variations}=require('../../ege-profil/masterskaya/variations.js');
const server=createServer(handler);
const drafts='mathExam.studio.1.draft.';
async function activities(p,url){
  await p.clock.install();
  for(const n of [13,15,16]){
    await p.goto(url+'#lab/'+n);
    const sliders=p.locator('.experiment input[type=range]');
    await sliders.first().waitFor();
    for(const slider of await sliders.all()){
      const graph=p.locator('.graph-panel svg'),before=await graph.innerHTML();
      await slider.press('Home');
      assert.notEqual(await graph.innerHTML(),before);
      await slider.press('End');
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    }
    await p.locator('.experiment .next a').click();
    await p.locator('.challenge-page').waitFor();
    assert.equal(new URL(p.url()).hash,'#beyond/'+n);
  }
  for(const [key,t] of Object.entries(variations)){
    await p.goto(url+'#beyond/'+key);
    await p.locator('h1').filter({hasText:t.title}).waitFor();
    const check=p.locator('.challenge-page button[type=submit]');
    const feedback=p.locator('.response');
    await check.click();
    assert.match(await feedback.innerText(),/Заполни/);
    assert.equal(await p.locator('.model p').first().isVisible(),false);
    for(const [name,,mode,val,message] of t.fields){
      const field=p.locator('input[name='+name+']');
      for(const [id,,,answer] of t.fields)await p.locator('input[name='+id+']').fill(answer??'1;2;3;4;5;57');
      await field.fill(mode==='witness'?'1;1;3;4;6;57':'999');
      await check.click();
      assert((await feedback.textContent()).includes(message),key+' '+name);
      assert(await field.getAttribute('aria-invalid'));
      await field.fill(val??'57;1;2;3;4;5');
    }
    if(key==='15'||key==='18/circle'){
      const field=p.locator('.challenge-page form input[type=text]').last();
      const answer=await field.inputValue();
      await field.fill('['+answer.slice(1));await check.click();
      assert(await check.isDisabled());
      await field.fill(answer);
      await field.press('Enter');
      assert.equal(await p.locator('.response.success').count(),0);
      await p.clock.fastForward(12500);
      assert(await check.isEnabled());
    }
    await check.click();
    assert.equal(await p.locator('.response.success').count(),1,key);
    await p.locator('.help summary').first().click();
    assert((await p.locator('.help').innerText()).includes(t.hint));
    await p.locator('.model summary').click();
    assert((await p.locator('.model').innerText()).includes(t.solution[0]));
    await p.locator('.save-panel button').click();
    await p.locator('.save-panel a').waitFor();
  }
  await p.goto(url+'#book');
  await p.locator('.entries').waitFor();
  assert.equal(await p.locator('.entry').count(),11);
  const tasks=await p.evaluate(()=>Array.from({length:7},(_,i)=>window.ProfileStore.get(i+13)));
  assert(tasks.every(t=>t.assistedSolves>0&&t.cleanSolves===0));
  console.log('PASS 3 experiments, 11 new tasks, all hints, wrong inputs and solutions, 2 bracket locks, assisted results');
}
async function versions(context,url){
  const a=await context.newPage(),b=await context.newPage();
  const address=url+'#lesson/18/bridge';
  await Promise.all([a.goto(address),b.goto(address)]);
  await b.locator('.draft-state').waitFor();
  const toggle='.draft-consent input';
  assert(!await a.locator(toggle).isChecked());
  await a.locator('.pw-action textarea').fill('Пока без сохранения');
  await a.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  assert.equal(await a.evaluate(k=>localStorage.getItem(k),drafts+'18:bridge'),null);
  await a.locator(toggle).check();
  await a.locator('.pw-action textarea').fill('Первая запись');
  const canvas=a.locator('.sk-paper');
  await a.locator('.sk-sheet summary').click();
  await canvas.press('Enter');await canvas.press('ArrowLeft');await canvas.press('Enter');
  await a.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.ink?.length===1,drafts+'18:bridge');
  await b.locator(toggle).check();
  await b.locator('.pw-action textarea').fill('Вторая вкладка');
  await b.locator('.draft-state small').filter({hasText:'только в этой вкладке'}).waitFor();
  await Promise.all([a.reload(),b.reload()]);
  assert.equal(await a.locator('.pw-action textarea').inputValue(),'Первая запись');
  assert.equal(await b.locator('.pw-action textarea').inputValue(),'Вторая вкладка');
  assert.equal(await a.locator('[data-sk-undo]').isEnabled(),true);
  await a.locator('.pw-action form input').fill('[3;(4+√12)/2)');
  await a.locator('.pw-action button[type=submit]').click();
  await a.locator('.pw-right').waitFor();
  await a.locator('.save-panel button').click();
  await a.locator('.save-panel a').waitFor();
  await a.locator('.pw-action textarea').fill('Правка после сохранения');
  await a.locator('[data-sk-undo]').click();
  await a.goto(url+'#book');
  const entry=a.locator('.entry').filter({has:a.locator('a[href="#lesson/18/bridge"]')});
  assert((await entry.locator('.versions section').last().innerText()).includes('Первая запись'));
  assert(!(await entry.innerText()).includes('Правка после сохранения'));
  assert.equal(await entry.locator('img').count(),1);
  await a.reload();
  await entry.locator('a').click();
  assert.equal(await a.locator('.pw-action textarea').inputValue(),'Правка после сохранения');
  assert.equal(await a.locator('[data-sk-undo]').isEnabled(),false);
  console.log('PASS two tabs, shared radical parser, editable reloaded drawing, immutable version and thumbnail');
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/ege-profil/masterskaya/';
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
  try{
    const c=await browser.newContext({viewport:{width:390,height:866},reducedMotion:'reduce'});
    c.setDefaultTimeout(9000);
    const errors=[];
    c.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    await activities(await c.newPage(),url);
    await versions(c,url);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
