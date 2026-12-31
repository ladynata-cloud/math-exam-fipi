'use strict';
// Exercise the actual training and ribbon pages using only checked-out files.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'..'),origin='https://mathexam.space';
const training=origin+'/route/fractions/',lesson=training+'lesson/';
const key='mathexam.route.fractions.v1';

async function check(browser,width,height){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  await ctx.route('**/*',route=>{
    const url=new URL(route.request().url());
    const file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if(url.origin!==origin||!file.startsWith(root+path.sep))return route.abort();
    return route.fulfill({path:file});
  });
  try{
    const p=await ctx.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    const fields=p.locator('#work input'),note=p.locator('#notice'),guide=p.locator('#guide');
    const draft=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    await p.goto(training);
    await fields.first().fill('2/10');
    await fields.last().press('Enter');
    const before=await draft(),feedback=await note.innerText();
    assert.match(feedback,/Число 10 — сумма знаменателей/);
    await note.locator('a').press('Enter');
    await p.waitForURL(lesson);
    await p.locator('#join').press('Enter');
    await p.locator('#quick').press('Enter');
    await p.waitForURL(training);
    for(const reload of [false,true]){
      if(reload)await p.reload();
      assert.deepEqual(await draft(),before);
      assert.equal(await note.innerText(),feedback);
      assert.deepEqual(await p.locator('.math [role=img]').evaluateAll(ns=>ns.map(n=>n.getAttribute('aria-label'))),
        ['Дробь с числителем 1 и знаменателем 4','Дробь с числителем 1 и знаменателем 6']);
      assert.deepEqual(await fields.evaluateAll(ns=>ns.map(n=>n.value)),['2','10']);
      assert.equal(await fields.last().getAttribute('aria-invalid'),'true');
      assert.equal(await p.locator('#work [aria-current]').innerText(),'1. Разбор');
      assert.equal(await p.locator('#check').innerText(),'Проверить ещё раз');
      assert.equal(await guide.innerText(),'Найти общий знаменатель');
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      const box=await note.boundingBox();
      assert(box.y>=0&&box.y+box.height<=height,'explanation outside the viewport');
    }
    // Typing the same mistake again does not count as submitting it.
    await fields.last().fill('11');
    assert.equal(await note.innerText(),'');
    await fields.last().fill('10');
    await p.reload();
    assert.equal(await note.innerText(),'');
    await fields.last().press('Enter');
    await note.locator('a').press('Enter');
    await p.waitForURL(lesson);
    await p.goBack();
    assert.equal(await note.innerText(),feedback);
    await guide.press('Enter');
    assert.equal(await p.locator('#task').innerText(),'Найди общий знаменатель');
    await fields.first().fill('12');
    await fields.first().press('Enter');
    assert.equal(await p.locator('#task').innerText(),'Сколько новых долей закрашено?');
    assert.equal(await note.innerText(),'');
    assert.deepEqual(errors,[]);
    console.log('FRACTIONS_COMPARISON_PASS',width,height);
  }finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const [width,height] of [[320,568],[390,844],[1280,720]])await check(browser,width,height);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
