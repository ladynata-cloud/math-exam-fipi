'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765';
const output = process.env.ARTIFACT_DIR || '/tmp/pedagogam-catalog';
fs.mkdirSync(output,{recursive:true});

async function checkCatalog(){
  const browser=await chromium.launch();
  try {
    for (const width of [320,390,1280]) {
      const page=await browser.newPage({viewport:{width,height:width>500?800:700}});
      const issues=[];
      page.on('pageerror',e=>issues.push(e.message));
      page.on('response',r=>{if(r.status()>=400 && r.url().startsWith(base)) issues.push(r.url());});
      await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{
        if(window.denyClipboard) throw new Error('Denied');
        window.latest=text;
      }}}));
      const hub=base+'/pedagogam/';
      const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url());
      const snap=name=>page.screenshot({path:path.join(output,name+'-'+width+'.png')});
      await page.goto(hub+'#school');
      await fit();
      await snap('school');
      assert.match(await page.textContent('#hub-count'),/162/);
      await page.click('.hub-roles a[href="#tutor"]');
      await fit();
      await snap('tutor');
      assert.equal(await page.locator('#hub-pairs .hub-pair:visible').count(),9);
      await page.goto(hub);
      await page.waitForSelector('#tutor:visible');
      await page.click('.hub-roles a[href="#school"]');
      await page.click('[data-lesson-grade="5"]');
      await page.selectOption('#hub-book','Виленкин');
      await page.selectOption('#hub-format','print');
      await page.fill('#hub-search','Десятичными');
      assert.ok(await page.locator('#hub-results .hub-files').count()>=2);
      assert.equal(await page.locator('#hub-results .hub-actions').count(),0);
      await page.fill('#hub-search','нет такого учебника');
      assert.match(await page.textContent('#hub-count'),/Нет совпадений/);
      await page.click('#hub-reset');
      for(let g=5;g<=11;g++){
        await page.selectOption('#hub-check',String(g));
        for (const [id,role] of [['hub-pupil','pupils'],['hub-teacher','teacher']]){
          const href=await page.getAttribute('#'+id,'href');
          assert.equal(href,'/pedagogam/praktikum/ponimanie/'+g+'-'+role+'.pdf');
          assert.ok(fs.existsSync(path.join(root,href)),href);
        }
      }
      await page.selectOption('#hub-format','diary');
      const diary=page.locator('.ready-lessons .hub-actions button').first();
      await diary.click();
      await page.waitForFunction(()=>window.latest);
      assert.match(await page.evaluate(()=>window.latest),/тетради.*\?\s+https:\/\/mathexam.space.*mode=class/);
      await page.evaluate(()=>window.denyClipboard=true);
      await page.locator('#hub-results .hub-actions button').first().click();
      await page.waitForSelector('#hub-diary[open]');
      assert.match(await page.inputValue('#hub-diary textarea'),/тетрад.*\?\s+https:\/\/mathexam.space.*mode=class/);
      assert.ok(await page.evaluate(()=>document.querySelector('#hub-diary textarea').selectionEnd>25));
      await page.keyboard.press('Escape');
      await page.click('#hub-reset');
      await page.evaluate(()=>{for(let i=0;i<24&&!document.querySelector('#hub-more').hidden;i++)document.querySelector('#hub-more').click();});
      assert.equal(await page.locator('#hub-results .hub-lesson').count(),157);
      await fit();
      const links=await page.locator('#hub-results a').evaluateAll(nodes=>nodes.map(a=>a.href));
      const bank=fs.readFileSync(path.join(root,'pedagogam/raboty/index.html'),'utf8');
      let anchors=0,pdfs=0;
      for(const href of links){
        const u=new URL(href);
        const file=u.pathname+(u.pathname.endsWith('/')?'index.html':'');
        assert.ok(fs.existsSync(path.join(root,file)),file);
        if(u.hash){assert.ok(bank.includes('id="'+u.hash.slice(1)+'"'),u.hash);anchors++;}
        if(file.endsWith('.pdf'))pdfs++;
      }
      assert.equal(anchors,145);
      assert.equal(pdfs,906);
      await page.goto(await page.locator('#hub-results .hub-actions a').first().evaluate(a=>a.href));
      await page.waitForSelector('#variant:visible');
      await page.selectOption('#variant','В');
      await page.click('#next');
      const current=await page.textContent('#prompt');
      await page.click('[data-mx=question]');
      await page.click('[data-mx=answer]');
      await snap('projector');
      await page.click('[data-mx=qr]');
      await page.waitForSelector('.mx-qr-screen svg');
      const url=new URL(await page.textContent('.mx-qr-link'));
      assert.equal(url.searchParams.get('step'),'2');
      assert.equal(url.searchParams.get('variant'),'3');
      assert.equal(url.searchParams.get('mode'),'class');
      page.on('request',r=>{if(r.url().endsWith('/answer.json'))issues.push('Student keys');});
      await page.goto(base+url.pathname+url.search);
      await page.waitForSelector('#variant:visible');
      assert.equal(await page.textContent('#prompt'),current);
      await fit();
      await snap('class');
      assert.deepEqual(issues,[]);
      await page.close();
      console.log('TEACHER_CATALOG_OK',width,anchors,pdfs);
    }
  } finally {await browser.close();}
}
module.exports=checkCatalog;
if (require.main===module) checkCatalog().catch(e=>{console.error(e);process.exitCode=1;});
