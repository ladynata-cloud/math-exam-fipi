'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
 const server=http.createServer((req,res)=>{
   const pathname=(req.url||'/').split('?')[0];
   const files={'/books/oge-links.html':['books/oge-links.html','text/html; charset=utf-8'],'/books/oge-cover.webp':['books/oge-cover.webp','image/webp']};
   const item=files[pathname];
   if(!item){res.writeHead(404);return res.end();}
   res.writeHead(200,{'Content-Type':item[1]});res.end(fs.readFileSync(path.join(root,item[0])));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/books/oge-links.html');
   assert(await page.locator('.welcome .cover').evaluate(img=>img.complete&&img.naturalWidth>0));
   assert.equal(await page.locator('.routes article:visible').count(),76);
   assert.equal(await page.locator('.showcase a').count(),6);
   const q=page.locator('#book-query');await q.fill('12');
   const shown=await page.locator('.routes article:visible .pages').allTextContents();
   assert(shown.length>0&&shown.length<76&&shown.every(s=>s.split('·')[0].match(/\d+/g).includes('12')));
   for(const number of [1,2,3,4,5]){
    await q.fill('№'+number);
    assert.equal(await page.locator('.routes article:visible').count(),10);
   }
   await q.fill('№6');
   assert.equal(await page.locator('.routes article:visible').count(),1);
   assert.match(await page.locator('.routes article:visible h3').textContent(),/№6(?:\D|$)/u);
   await q.fill('№11');assert.equal(await page.locator('.routes article:visible').count(),1);
   assert.match(await page.locator('.routes article:visible h3').textContent(),/Графики функций/);
   await q.fill('несуществующая тема');assert.equal(await page.locator('.routes article:visible').count(),0);assert(await page.locator('#book-empty').isVisible());
   await page.locator('#book-clear').click();assert.equal(await page.locator('.routes article:visible').count(),76);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);await page.close();
  }
  console.log('BOOK_READER_WELCOME_OK — 76 cards, finder, reset, 3 screen widths');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
