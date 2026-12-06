'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(pathToFileURL(path.join(__dirname,'../books/oge-links.html')).href);
   assert.equal(await page.locator('.routes article:visible').count(),76);
   assert.equal(await page.locator('.showcase a').count(),6);
   const q=page.locator('#book-query');await q.fill('12');
   const shown=await page.locator('.routes article:visible .pages').allTextContents();
   assert(shown.length>0&&shown.length<76&&shown.every(s=>s.split('·')[0].match(/\d+/g).includes('12')));
   await q.fill('№11');assert.equal(await page.locator('.routes article:visible').count(),1);
   assert.match(await page.locator('.routes article:visible h3').textContent(),/Графики функций/);
   await q.fill('несуществующая тема');assert.equal(await page.locator('.routes article:visible').count(),0);assert(await page.locator('#book-empty').isVisible());
   await page.locator('#book-clear').click();assert.equal(await page.locator('.routes article:visible').count(),76);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);await page.close();
  }
  console.log('BOOK_READER_WELCOME_OK — 76 cards, finder, reset, 3 screen widths');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
