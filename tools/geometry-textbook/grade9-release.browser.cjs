'use strict';
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const prefix='/learning/atanasyan-grade9/';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json'};
(async()=>{
  const server=createServer((req,res)=>{
    let pathname=new URL(req.url,'http://localhost').pathname;
    if(pathname.endsWith('/'))pathname+='index.html';
    const file=path.resolve(root,'.'+pathname);
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404).end();return;}
    res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    const origin='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});
    for(const width of [320,1280]){
      const context=await browser.newContext({viewport:{width,height:850}});
      const page=await context.newPage();
      const errors=[],downloads=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('request',req=>{if(req.url().includes(prefix+'data/'))downloads.push(req.url());});
      await page.goto(origin+'/courses/');
      await page.locator('a[href="'+prefix+'"]').click();
      assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth), 'entry fits viewport');
      const home=page.getByRole('link',{name:'На главную MathExam'});
      assert.equal(await home.getAttribute('href'),'https://mathexam.space/');
      assert.equal(await home.getAttribute('target'),'_self');
      assert(await home.isVisible());
      const homeBox=await home.boundingBox();
      assert(homeBox && homeBox.x>=0 && homeBox.y>=0 && homeBox.x+homeBox.width<=width+1 && homeBox.height>=44,'home link fits the viewport and is at least 44px high');
      await page.locator('#grade9-number').fill('1000');
      assert.deepEqual(downloads,[]);
      await page.locator('#grade9-finder button').click();
      await page.waitForFunction(()=>document.querySelector('.lesson-permalink')?.hash==='#atanasyan-7-9-main-1000-part-1');
      assert.deepEqual(downloads,[origin+prefix+'data/chapter-11.json']);
      await page.locator('#final-answer').fill('Моя запись в координатах');
      await page.reload();
      await page.locator('#final-answer').waitFor();
      assert.equal(await page.locator('#final-answer').inputValue(),'Моя запись в координатах');
      await page.getByRole('button',{name:'← Все материалы курса'}).click();
      await page.locator('#catalog-search').fill('1000');
      const second=page.locator('a[data-lesson="atanasyan-7-9-main-1000-part-2"]');
      await second.click();
      await page.locator('[data-main-model] svg').first().waitFor();
      for(const n of [926,1098,1189]){
        const id='atanasyan-7-9-main-'+n+'-part-1';
        await page.goto(origin+prefix+'#'+id);
        await page.waitForFunction(id=>document.querySelector('.lesson-permalink')?.hash==='#'+id,id);
        assert.match(page.url(),/\?chapter=1[023]#/);
      }
      await page.goto(origin+prefix+'?chapter=10#atanasyan-7-9-main-997-part-1');
      const figure=page.locator('[data-main-model] svg').first();
      await figure.waitFor();
      assert.match(await figure.getAttribute('aria-label'),/PH, PK и PS/);
      assert.equal(await figure.locator('polyline.planar-marker').count(),3,'three visible perpendiculars from P');
      assert(await page.getByText('Найди биссектрисы AP и BP.',{exact:false}).first().isVisible());
      assert.doesNotMatch(await page.locator('#grade9-app').innerText(),/острия стрелки|стрелки к её острию/);
      await page.goto(origin+prefix+'?chapter=13#atanasyan-7-9-main-1189-part-1');
      await page.locator('[data-main-model] svg').first().waitFor();
      await page.route('**/data/chapter-13.json',route=>route.fulfill({status:503,body:'retry'}));
      await page.reload();await page.locator('#grade9-retry').waitFor();
      await page.unroute('**/data/chapter-13.json');await page.locator('#grade9-retry').click();
      await page.locator('[data-main-model] svg').first().waitFor();
      assert.deepEqual(errors,[]);
      console.log(width,'catalogue, native cards, subparts, isolated chapter load, persistence and retry passed');
      await context.close();
    }
  } finally {await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(err=>{console.error(err);process.exitCode=1;});
