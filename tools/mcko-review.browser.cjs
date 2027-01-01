// Use the local MCKO server. Print via Chromium and check the resulting PDF with Poppler.
'use strict';
const assert=require('node:assert/strict');
const {existsSync}=require('node:fs');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const origin=process.env.MCKO_ORIGIN || 'http://localhost:8183';
const shots=process.env.MCKO_SHOTS;

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    const page=await browser.newPage({viewport:{width:320,height:720}});
    const errors=[];
    page.on('pageerror',error=>errors.push(String(error)));
    await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    page.setDefaultTimeout(5000);
    await page.goto(origin+'/mcko/');
    // Retain the current direct destination after the catalogue update.
    assert.equal(await page.locator('a[href="/trainers/oge-basics/multiplication-division/multiplication-mixed.html"]').count(),1);
    assert.equal(await page.locator('a[href="/trainers/multiplication-table/"]').count(),0);
    const {urls,trainers,count}=await page.evaluate(()=>{
      const links=[...document.querySelectorAll('.run')];
      const trainers=new Set();
      let count=0;
      for (const link of links) {
        const work=new URL(link.href).searchParams.get('work');
        for (const task of MckoBank.build(link.dataset)) {
          const box=document.createElement('div');
          box.innerHTML=MckoPracticeTools.reviewLink(task,work);
          const dest=new URL(box.querySelector('a').href);
          if (dest.origin!==location.origin) throw Error('External review');
          if (dest.pathname==='/mcko/') {
            const more=MckoPracticeTools.exercises(task,links);
            const answers=new Set([task,...more].map(item=>MckoBank.show(item.answer)));
            if (dest.searchParams.get('topic')!==task.id || !more.length ||
                more.some(item=>item.id!==task.id) || answers.size!==more.length+1) throw Error(work+' '+task.id);
          } else trainers.add(dest.pathname);
          count++;
        }
      }
      return {urls:links.map(l=>l.href),trainers:[...trainers],count};
    });
    assert.equal(count,644);
    for (const path of trainers) assert.ok(existsSync('.'+path+(path.endsWith('/')?'index.html':'')),path);
    for (const grade of [7,8,10]) {
      await page.click('a[href="#class'+grade+'"]');
      for (const level of ['base','adv','']) {
        await page.click('[data-filter="'+level+'"]');
        const groups=await page.locator('article:visible details').evaluateAll(nodes=>nodes.map(n=>({
          hidden:n.hidden,
          levels:[...n.querySelectorAll('[data-level]:not([hidden])')].map(el=>el.dataset.level)
        })));
        assert.equal(groups[1].hidden,grade===10 && level==='adv');
        for(const group of groups) {
          assert.equal(group.hidden,group.levels.length===0);
          if (level) assert.ok(group.levels.every(item=>item===level));
        }
      }
    }

    await page.goto(urls[0]);
    await page.fill('#final-field','-999999');
    await page.click('#final button');
    const draft=()=>page.evaluate(()=>JSON.stringify(localStorage));
    const before=await draft();
    const question=await page.innerText('.question');
    if(shots)await page.screenshot({path:shots+'/review-entry.png',fullPage:true});
    await page.click('#review-topic a');
    await page.locator('#final-field').waitFor();
    assert.notEqual(await page.innerText('.question'),question);
    assert.equal(await page.locator('#print-work').count(),0);
    await page.click('#hint');
    await page.fill('#step-field','-200');
    await page.click('#step button');
    assert.equal(await draft(),before);
    await page.click('.toolbar a');
    assert.equal(await page.inputValue('#final-field'),'-999999');
    await page.click('#summary');
    assert.equal(await page.locator('.review .repeat').count(),1);
    for (const url of urls) {
      await page.goto(url,{waitUntil:'domcontentloaded'});
      const id=new URL(url).searchParams.get('work');
      // Keep the print command synchronous for the mode test. page.pdf emits both print events.
      await page.evaluate(()=>{
        window.print=()=>{window.dispatchEvent(new Event('beforeprint'))};
      });
      const size=await page.locator('.steps button').count();
      for (const mode of url===urls[0]?['student','key','both']:['both']) {
        await page.click('#print-work');
        await page.click('#print-options button[value="'+mode+'"]');
        await page.waitForFunction(()=>document.querySelector('#practice-print section'));
        if(mode!=='key') {
          const qr=page.locator('#practice-print .print-top a');
          assert.equal(await qr.getAttribute('href'),'https://mathexam.space/mcko/?work='+id);
          assert.equal(await qr.locator('svg path').count(),1);
          assert.equal(await page.locator('.print-answer').count(),size);
        }
        const pdf=await page.pdf({format:'A4',preferCSSPageSize:true,
          path:shots&&mode==='both'&&[urls[0],urls[urls.length-1]].includes(url)?shots+'/sheet-'+id+'.pdf':undefined});
        const text=execFileSync('pdftotext',['-layout','-','-'],{input:pdf,encoding:'utf8'});
        assert.doesNotMatch(text,/999999|undefined|NaN|Отработать тему|Сохранить как/);
        const pages=text.split('\f').filter(x=>x.trim());
        if(mode!=='student') {
          const key=pages.pop();
          assert.match(key,/Ключ для учителя/);
          assert.equal(key.match(/Первый шаг/g)?.length,size,id);
          assert.doesNotMatch(key,/Имя и фамилия/);
        }
        assert.doesNotMatch(pages.join(''),/Ключ для учителя|Первый шаг/);
        assert.equal((pages.join('').match(/Ответ/g)||[]).length,mode==='key'?0:size,id);
      }
    }
    assert.deepEqual(errors,[]);
    console.log('MCKO review OK, 644 exercises, drafts, levels, 63 worksheets and answer keys');
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
