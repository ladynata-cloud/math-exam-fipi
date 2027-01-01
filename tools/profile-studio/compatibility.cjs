// Same public assets and no external services. Optional browser engines are installed by the test runner.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const pw=require('playwright');
const {handler}=require('./preview.cjs');
const server=http.createServer(handler);
async function check(browser,engine,width,base){
 const p=await browser.newPage({viewport:{width,height:880},hasTouch:width<720,reducedMotion:'reduce'});
 const errors=[];
 p.setDefaultTimeout(9000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(r.url().startsWith('http')&&!r.url().startsWith(new URL(base).origin+'/')) errors.push(r.url());});
 const go=async(hash,sel)=>{
    await p.goto(base+'#'+hash);
    await p.locator(sel).first().waitFor();
    await p.evaluate(()=>document.fonts.ready);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+engine+' '+width+' '+hash);
 };
 try{
   await go('home','.faces button');
   await p.locator('.faces button').nth(1).click();
   assert.equal(await p.locator('.projection b').first().innerText(),'AB₁');
   await p.locator('.copy a').click();
   await p.locator('[data-stage=try]').waitFor();
   await go('lesson/18/solve','.pw-action form');
  await p.locator('.draft-consent input').check();
   const input=p.locator('.pw-action form input');
   await input.fill('a=[1;2)');await input.press('Enter');
   assert.match(await p.locator('form+.pw-feedback').textContent(),/множество/);
   await input.fill('1 <= а < 2');await input.press('Enter');
   assert(await p.locator('form+.pw-right').count());
   await p.locator('.pq-link').click();
   await p.locator('.pq-step').fill('2');
   await p.locator('.pq-answer').fill('2,0 ⩽ a < 6,0');
   await p.locator('form .pw-primary').click();
   assert(await p.locator('form+.pw-right').count());
   await p.locator('.pq-note summary').click();
   await p.locator('.draft-state small').filter({hasText:'сохранён'}).waitFor();
   await p.reload();
   await p.locator('.pq-answer').waitFor();
   assert.equal(await p.locator('.pq-answer').inputValue(),'2,0 ⩽ a < 6,0');
   for(const n of [14,17]){
     await go('lab/'+n,'.gx-show');
     await p.locator('[data-gx-mode]').nth(1).click();
     await p.locator('.gx-show').click();
     assert(await p.locator('svg.gx-svg').count());
   }
   await go('lab/18','input[name=roots]');
   await p.locator('input[name=roots]').fill('1 3 7 9');
   await p.locator('input[name=roots]').press('Enter');
   await p.locator('[data-nx=current]').waitFor();
   await go('lab/19','.nx-panel select');
   await p.locator('.nx-panel select').first().selectOption('15');
   await p.locator('.compare-lab summary').click();
   await p.locator('.capture').click();
   await p.locator('[data-card="1"]').click();
   await p.locator('.pin-second').click();
   await p.locator('[data-card="2"]').click();
   await p.locator('.pair-drift').waitFor();
   await p.locator('.beyond-link').click();
   await p.locator('.work textarea').fill('Сравню два набора.');
   await p.locator('.model summary').click();
   assert.match(await p.locator('.beyond-key').innerText(),/14 чисел/);
   await go('review/17/2','.options');
   assert(!await p.locator('.extra h2').isVisible());
   await p.locator('.options summary').click();
   await p.locator('.choices button').first().click();
   assert.equal(await p.locator('.response').textContent(),'');
   await p.locator('.verify-opinion').click();
   assert((await p.locator('.response').innerText()).length>10);
   await p.locator('.transfer > summary').click();
   await p.locator('.transfer textarea').fill('Нужно проверить обе стороны.');
   await p.locator('.transfer-answer summary').click();
   await p.locator('.transfer textarea').fill('Проверю отношение отрезков.');
   await p.locator('.save-panel button').click();
   await p.locator('.save-panel [role=status] a').click();
   const follow=p.locator('.follow-note').first();
   assert.match(await follow.innerText(),/проверить обе стороны/);
   assert.match(await follow.innerText(),/отношение отрезков/);
   await go('repeat/93','.card-page .sk-sheet');
   await p.locator('.sk-sheet summary').click();
   const sheet=p.locator('.sk-paper');
   await p.locator('[data-sk-mode=line]').click();
   await sheet.click({position:{x:16,y:17}});
   await sheet.click({position:{x:130,y:103}});
   assert(await p.locator('[data-sk-undo]').isEnabled());
   assert.equal(await p.locator('.assist').textContent(),'');
   await p.locator('form textarea').fill('На ободе есть переход через 21.');
   await p.locator('.fix').click();
   await p.locator('form [name=count]').fill('9');
   await p.locator('form [name=result]').fill('343');
   await p.locator('form button[type=submit]').click();
   await p.locator('form .success').waitFor();
   await p.locator('.save-panel button').click();await p.locator('.save-panel [role=status] a').waitFor();
   await p.locator('.notebook').click();
   await p.locator('.entry img').waitFor();
   await p.reload();
   const result=p.locator('.entry img');
   await result.waitFor();
   assert(await result.evaluate(async el=>{await el.decode();return el.naturalWidth>300;}));
   assert.match(await p.locator('.entry').first().innerText(),/переход через 21/);
   await p.goto(base+'#lesson/19/pair-a');
   await p.locator('.ab-form input').nth(0).fill('7');
   await p.locator('.ab-form input').nth(1).fill('32');
   await p.locator('.ab-check').click();
   await p.locator('.ab-match').waitFor();
   await p.locator('.ab-next').click();
   await p.locator('[data-stage=pair-b]').waitFor();
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.equal(await p.locator('.ab-form input').nth(0).inputValue(),'');
   assert.deepEqual(errors,[]);
   console.log('PASS',engine,browser.version(),width,'workshop, quick exercise, A/B, draft, labs, reasoning, sketch, check and reload');
 }finally{await p.close();}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/ege-profil/masterskaya/';
 const engines=process.argv.slice(2);
 try{
   for(const engine of engines.length?engines:['chromium']){
     const opt=engine==='chromium'&&fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{};
     const custom=process.env[engine.toUpperCase()+'_PATH'];
     if(custom)opt.executablePath=custom;
     const browser=await pw[engine].launch({...opt,timeout:45000});
     try{for(const width of [360,1280])await check(browser,engine,width,base);}
     finally{await browser.close();}
   }
 }finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
