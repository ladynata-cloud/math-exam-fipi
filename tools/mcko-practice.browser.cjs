'use strict';
// Run against a local static server. No answers or progress leave the browser.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const origin=process.env.MCKO_ORIGIN || 'http://localhost:8183';
const out=process.env.MCKO_SHOTS;
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  const errors=[];
  let checked=0;
  try {
    const ctx=await browser.newContext({viewport:{width:320,height:720}});
    await ctx.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.hostname==='demo.mcko.ru') errors.push(url.href);
      return url.origin===origin?route.continue():route.abort();
    });
    const page=await ctx.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(origin+'/mcko/');
    const links=await page.locator('.run').evaluateAll(ls=>ls.map(a=>a.href));
    assert.equal(links.length,63);
    await page.locator('a[href="?work=41965"]').click();
    await page.fill('#final-field','-100');
    await page.click('#final button');
    await page.click('#hint');
    await page.fill('#step-field','-200');
    await page.click('#step button');
    await page.reload();
    assert.equal(await page.inputValue('#step-field'),'-200');
    assert.equal(await page.inputValue('#final-field'),'-100');
    if(out) await page.screenshot({path:out+'/step.png',fullPage:true});
    await page.click('.toolbar a');
    await page.locator('#resume a').waitFor();
    assert.equal(await page.locator('#resume a').count(),1);
    for (const url of links) {
      assert.equal(new URL(url).origin,origin);
      await page.goto(url,{waitUntil:'domcontentloaded'});
      const result=await page.evaluate(()=>{
        const id=new URLSearchParams(location.search).get('work');
        const config=document.querySelector('.run[href="?work='+id+'"]').dataset;
        const tasks=MckoBank.build(config);
        const $=s=>document.querySelector(s);
        const check=(ok,what)=>{if(!ok)throw Error(id+' '+what)};
        function submit(part,value){
          const field=$('#'+part+'-field');
          field.value=value;
          field.dispatchEvent(new Event('input'));
          $('#'+part).requestSubmit();
        }
        check(tasks.length===Number(config.size),'length');
        for(const [i,t] of tasks.entries()){
          $('.steps [data-go="'+i+'"]').click();
          check($('.question').textContent===t.question,t.id);
          check(document.documentElement.scrollWidth<=innerWidth+1,'question width '+t.id);
          submit('final','-9999999');
          check($('#final .feedback').textContent,'incorrect '+t.id);
          $('#hint')?.click();
          submit('step','-9999999');
          check($('#step .feedback').textContent.includes(t.hint),'hint '+t.id);
          submit('step',MckoBank.show(t.step));
          check($('aside').textContent.includes(t.next),'step '+t.id);
          check(document.documentElement.scrollWidth<=innerWidth+1,'hint width '+t.id);
          submit('final',MckoBank.show(t.answer));
          check($('.success')&&$('.solution').textContent.includes(t.next),'answer '+t.id);
        }
        $('#summary').click();
        check($('.paper h2').textContent==='Работа завершена','summary');
        return tasks.length;
      });
      checked+=result;
    }
    assert.equal(checked,644);
    await page.setViewportSize({width:1280,height:840});
    await page.goto(origin+'/mcko/?work=41986');
    assert.match(await page.locator('.paper h2').innerText(),/завершена/);
    page.once('dialog',dialog=>dialog.accept());
    await page.click('#restart');
    await page.locator('#final-field').waitFor();
    await page.fill('#final-field','3,14');
    await page.press('#final-field','Enter');
    assert.match(await page.locator('.success').innerText(),/первой/);
    await page.locator('.steps [data-go="3"]').click();
    await page.click('#hint');
    if(out) await page.screenshot({path:out+'/chart.png',fullPage:true});
    assert.deepEqual(errors,[]);
    console.log('MCKO browser OK',links.length,checked);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
