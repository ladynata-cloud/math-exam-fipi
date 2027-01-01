'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const origin='https://mathexam.space',index='/books/oge-links.html',practice='/books/oge-practice/';
const files=new Map([[index,index],[practice,practice+'index.html'],['/books/oge-cover.webp','/books/oge-cover.webp'],['/learning/site-return.js','/learning/site-return.js']]);
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME75});
  try{
    for(const width of [320,390,1280]){
      const page=await browser.newPage({viewport:{width,height:720},serviceWorkers:'block'});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(4500);
      await page.route('**/*',route=>{
        const u=new URL(route.request().url()),file=files.get(u.pathname);
        if(u.origin!==origin||!file){errors.push(u.href);return route.abort();}
        return route.fulfill({path:path.join(__dirname,'..',file)});
      });
      const field=page.locator('#book-query'),results=page.locator('.routes article:visible');
      const onIndex=()=>page.waitForURL(u=>u.pathname===index&&u.hash==='#find-topic');
      const inPractice=()=>page.waitForURL(u=>u.pathname===practice);
      const param=k=>new URL(page.url()).searchParams.get(k);
      const enter=async()=>{await results.first().locator('.short').click();await inPractice();};
      const back=async()=>{await page.locator('#back').click();await onIndex();};
      for(const edition of ['75','79']){
        const url=origin+index+'?edition='+edition;
        await page.goto(url+'&task=3&open=1#find-topic');
        assert.equal(await results.count(),10);
        assert.equal(param('open'),null);
        await enter();
        assert.equal(param('fromTask'),'3');
        await back();
        assert.equal(param('task'),'3');
        assert.equal(await field.inputValue(),'3');
        assert.equal(await page.locator('#by-task').getAttribute('aria-pressed'),'true');
        assert.equal(await results.count(),10);
        await field.fill('проценты');
        assert.equal(await results.count(),7);
        await enter();
        assert(!decodeURIComponent(page.url()).includes('процент'));
        assert(!await page.evaluate(()=>JSON.stringify(localStorage).includes('процент')));
        await page.reload();
        await back();
        assert.equal(await field.inputValue(),'проценты');
        assert.equal(await results.count(),7);
        assert.equal(param('edition'),edition);
        assert.equal(await page.locator('#by-task').getAttribute('aria-pressed'),'true');
        assert(!decodeURIComponent(page.url()).includes('процент'));
        await field.fill('дроби');await enter();await page.goBack();
        assert.equal(await field.inputValue(),'дроби');
        assert.equal(await results.count(),6);
        await page.locator('#book-clear').click();await page.reload();
        assert.equal(await field.inputValue(),'');
        assert.equal(await results.count(),76);
        await page.goto(url+'&p=6&open=1#find-topic');
        assert.equal(await results.count(),1);
        assert.equal(await results.locator('.short').count(),0);
        await page.goto(url+'&p=31&open=1#find-topic');await inPractice();
        assert.match(await page.locator('#problem').innerText(),/√56/);
        await page.goBack();await onIndex();
        assert.equal(param('p'),'6','no automatic redirect loop');
        await page.goto(url+'&task=7&open=1#find-topic');await inPractice();
        assert.match(await page.locator('#problem').innerText(),/√56/);
        await back();
        assert.equal(param('task'),'7');
        assert.equal(await results.count(),1);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      }
      await page.addInitScript(()=>{
        for(const key of ['sessionStorage','localStorage']){
          Object.defineProperty(window,key,{get(){throw Error('disabled');}});
        }
      });
      await page.goto(origin+index+'?task=4');
      await enter();await back();
      assert.equal(param('task'),'4');
      await field.fill('проценты');await enter();await back();
      assert.equal(param('p'),'12');
      assert.equal(await field.inputValue(),'12');
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('OGE_PRINT_RETURN_OK',width);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
