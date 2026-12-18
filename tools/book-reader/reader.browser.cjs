'use strict';
// Serve the checkout from its root and set BOOK_ORIGIN for this browser gate.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BOOK_ORIGIN||'http://127.0.0.1:8721';
const edition={
  atanasyan:['textbook','textbookApp','source-main-0478'],
  pogorelov:['pogorelov-10-11','PogorelovCourse','pog-ex-6-29']
};
const url = key => base+'/stereo-course/'+edition[key][0]+'/';
let browser;
(async()=>{
 browser=await chromium.launch();
 const context=await browser.newContext();
 const errors=[];
 context.on('page',p=>p.on('pageerror',e=>errors.push(String(e))));
 const page=await context.newPage();
 page.setDefaultTimeout(7000);
 async function go(p,k,id=''){
   await p.goto(url(k)+(id?'#'+id:''));
   await p.waitForFunction(name=>window[name],edition[k][1]);
   if(id)await p.locator('[data-card="'+id+'"]').waitFor();
 }
 for(const [key,[,api,id]] of Object.entries(edition)){
  if(process.env.BOOK_ONLY&&key!==process.env.BOOK_ONLY)continue;
  const rows=require('../../stereo-course/reader/'+key+'.json').cards;
  if(!process.env.BOOK_SMOKE){
   await go(page,key);
   for(const width of [320,1280]){
    await page.setViewportSize({width,height:800});
    const result=await page.evaluate(({api,rows})=>{
      const issues=[];
      let numeric=0;
      for(const row of rows){
        const [id,title,,question,good,bad,clue,steps,answer,model]=row;
        const check=(cond,why)=>{if(!cond)issues.push([id,why]);};
        check(window[api].open(id),'route');
        const wrap=document.querySelector('.br-lesson');
        check(wrap?.dataset.card===id&&wrap.querySelector('h1').textContent===title,'identity');
        if(!wrap)continue;
        const q=s=>wrap.querySelector(s);
        check(!q('.br-finish').textContent&&!q('li')&&!q('.br-first').open,'no answer yet');
        const field=q('#br-answer');
        if(field.tagName==='INPUT')numeric++;
        const pic=q('.br-figure svg,.br-scene svg');
        if(model!=='none')check(pic&&!/NaN|undefined|Infinity/.test(pic.outerHTML),'illustration');
        const slider=q('.br-figure input[type=range]');if(q('.br-experiment'))q('.br-experiment').open=true;
        if(slider)for(const value of [slider.min,slider.max]){
          slider.value=value;slider.dispatchEvent(new Event('input'));
          check(!/NaN|undefined|Infinity/.test(pic.outerHTML),'model endpoint');
        }
        const first=q('.br-first');
        first.open=true;
        const options=[...first.querySelectorAll('button')];
        if(!options.some(x=>x.textContent===good)||!options.some(x=>x.textContent===bad))throw Error(id+' '+JSON.stringify([good,bad,options.map(x=>x.textContent)]));
        check(options.length===2&&first.querySelector('p').textContent===question,'choice');
        options.find(x=>x.textContent===bad).click();
        check(q('.br-first .br-feedback').textContent===clue,'wrong attempt');
        options.find(x=>x.textContent===good).click();
        check(!!q('.br-first .br-right'),'correction');
        for(let n=1;n<=steps.split(' | ').length;n++){
          q('.br-steps>button').click();
          check(wrap.querySelectorAll('li').length===n&&!q('.br-finish').textContent,'one step');
        }
        q('.br-steps>button').click();
        check(!!q('.br-finish p'),'conclusion');
        if(field.tagName==='INPUT'){
          field.value=answer;field.dispatchEvent(new Event('input'));
          q('.br-own').requestSubmit();
          check(q('.br-path .br-mark').textContent==='С помощью','assistance');
        }else{
          q('.br-finish button').click();
          check(q('.br-path .br-mark').textContent==='Сверено с разбором','written work');
        }
        if(q('.br-extra'))q('.br-extra').open=true;
        check(document.documentElement.scrollWidth<=innerWidth+1,'page overflow');
        for(const node of wrap.querySelectorAll('.br-statement,li,.br-options button,.br-finish p,.br-feedback,.br-figure,.br-related')){
          if(node.scrollWidth>node.clientWidth+2)issues.push([id,node.className||node.tagName,node.clientWidth,node.scrollWidth]);
        }
      }
      localStorage.clear();
      return {numeric,issues};
    },{api,rows});
    console.log(key,width,rows.length,'cards',result.numeric,'numeric',result.issues.length,'issues');
    if(result.issues.length)console.log(JSON.stringify(result.issues.slice(0,40)));
    assert.deepEqual(result.issues.slice(0,5),[]);
   }
  }
  await page.setViewportSize({width:375,height:810});
  await page.goto('about:blank');
  await go(page,key,id);
  const field=page.locator('#br-answer');
  const mark=page.locator('.br-path .br-mark');
  const submit=page.locator('.br-own button[type=submit]');
  await field.fill('1/0');await submit.click();
  assert.match(await page.locator('.br-own .br-feedback').textContent(),/ноль/);
  await field.fill(key==='atanasyan'?'169*sqrt(3)':'16*pi');await submit.click();
  assert.equal(await mark.textContent(),'Самостоятельно');
  await page.reload();await field.waitFor();
  assert.equal(await mark.textContent(),'Самостоятельно');
  assert.equal(await field.inputValue(),key==='atanasyan'?'169*sqrt(3)':'16*pi');
  await page.locator('button.br-reset').click();
  await page.locator('.br-reset .br-primary').click();
  await field.fill('1');await submit.click();
  await page.locator('.br-own .br-feedback button').click();
  assert((await page.locator('.br-first .br-feedback').textContent()).length>15);
  await field.fill(key==='atanasyan'?'169√3':'16π');await submit.click();
  assert.equal(await mark.textContent(),'С помощью');
  await page.locator('.br-extra summary').click();
  await page.locator('.br-extra input').fill('0');
  await page.locator('.br-extra button').click();
  assert((await page.locator('.br-extra .br-feedback').textContent()).length>20);
  const second=await context.newPage();
  await go(second,key,id);
  await field.fill('7');
  await second.locator('.br-warning button').waitFor();
  assert(await second.locator('#br-answer').evaluate(n=>n.readOnly));
  await second.locator('.br-warning button').click();
  assert.equal(await second.locator('#br-answer').inputValue(),'7');
  await second.close();
  await page.evaluate(()=>localStorage.clear());
  await page.goto('about:blank');
  await go(page,key);
  if(key==='atanasyan'){
    await page.locator('#catalog-search').fill('477');
    await page.locator('[data-lesson="source-main-0477"]').click();
    await page.locator('.br-back').click();
    assert.equal(await page.locator('#catalog-search').inputValue(),'477');
    await page.locator('#catalog-search').fill('870');
    await page.locator('[data-lesson="source-main-0870"]').click();
    await page.locator('.br-back').click();
    await page.evaluate(()=>window.textbookApp.open('theory-014'));
    await page.locator('[data-main-model] svg').first().waitFor();
  }else{
    await page.locator('.br-hero input').fill('3');
    await page.locator('.br-hero .br-primary').click();
    assert.match(await page.locator('.br-hero .br-feedback').textContent(),/катеты 3 и 4/);
    const search=page.locator('.br-search input');
    await search.fill('§ 6 № 29');
    await page.locator('[data-book-entry="pog-ex-6-29"]').click();
    await page.locator('.br-back').click();
    assert.equal(await search.inputValue(),'§ 6 № 29');
    await search.fill('с. 105');
    assert.equal(await page.locator('[data-book-entry="pog-ex-6-29"]').count(),1);
    await search.fill('');
    await page.locator('.br-filters select').last().selectOption('hard');
    assert.match(await page.locator('.br-count').textContent(),/50$/);
  }
  const blocked=await browser.newPage();
  await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('blocked');}}));
  await go(blocked,key,id);
  await blocked.locator('#br-answer').fill('37');
  await blocked.locator('.br-back').click();
  await blocked.evaluate(([api,id])=>window[api].open(id),[api,id]);
  assert.equal(await blocked.locator('#br-answer').inputValue(),'37');
  assert.match(await blocked.locator('.br-warning').textContent(),/на открытой странице/);
  await blocked.close();
  console.log(key,'routes, independent solution, recovery, assistance, local state OK');
 }
 assert.deepEqual(errors,[]);
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>browser?.close());
