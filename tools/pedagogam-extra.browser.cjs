'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.env.BASE_URL || 'http://127.0.0.1:8765';
const works=require('../pedagogam/praktikum/catalog.json');
const fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:700}});
    const problems=[];
    await page.route('**/*',r=>new URL(r.request().url()).origin===origin ? r.continue():r.abort());
    await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
    page.on('pageerror',e=>problems.push(e.message));
    page.on('response',r=>{if(r.status()>=400) problems.push(r.url());});
    page.setDefaultTimeout(7000);
    const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.goto(origin+'/pedagogam/#class-practice');
    await page.waitForSelector('.series-row');
    assert.equal(await page.locator('.series-row').count(),12);
    for (const width of [320,390,1280]){
      await page.setViewportSize({width,height:700});
      await fit();
    }
    for (const [i,work] of works.entries()) {
      const row=page.locator('.series-row').nth(i);
      await row.getByText('Печать А4').click();
      const files=await page.locator('#dialog-body a').evaluateAll(nodes=>nodes.map(a=>a.pathname));
      assert.deepEqual(files,['compact','work','keys'].map(name=>'/pedagogam/praktikum/'+work.id+'/'+name+'.pdf'));
      for(const f of files) assert.ok(fs.existsSync('.'+f),f);
      await page.keyboard.press('Escape');
      await row.getByText('Для ЭЖД').click();
      const text=await page.inputValue('#dialog-body textarea');
      assert.ok(text.includes('?')&&text.includes('тетрад')&&text.endsWith('work='+work.id+'&mode=class'),text);
      await page.keyboard.press('Escape');
      const trainer=await browser.newPage();
      trainer.setDefaultTimeout(7000);
      trainer.on('pageerror',e=>problems.push(e.message));
      await trainer.goto(await row.locator('a').evaluate(a=>a.href));
      await trainer.selectOption('#variant','Г');
      await trainer.click('#next');
      const prompt=await trainer.textContent('#prompt');
      await trainer.click('[data-mx=answer]');
      await trainer.click('[data-mx=qr]');
      await trainer.waitForSelector('.mx-code svg');
      const link=new URL(await trainer.textContent('.mx-qr-link'));
      assert.equal(link.searchParams.get('mode'),'class');
      assert.equal(link.searchParams.get('variant'),'4');
      assert.equal(link.searchParams.get('step'),'2');
      trainer.on('request',r=>{if(r.url().endsWith('answer.json'))problems.push(r.url());});
      await trainer.setViewportSize({width:390,height:700});
      await trainer.goto(origin+link.pathname+link.search);
      await trainer.waitForSelector('#variant:visible');
      assert.equal(await trainer.textContent('#prompt'),prompt);
      assert.equal(await trainer.locator('[data-role=teacher-only]:visible').count(),0);
      await trainer.close();
    }
    await page.goto(origin+'/pedagogam/#extra-exams');
    await page.waitForSelector('.hub-pair');
    assert.equal(await page.locator('.hub-pair:visible').count(),9);
    await fit();
    assert.deepEqual(problems,[]);
    console.log('PASS 12 sets, 36 PDF links, diary fallback and QR for variant 4 step 2, 9 exam pairs');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
