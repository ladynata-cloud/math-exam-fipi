'use strict';
// Exercise the real directory and the published index together, with no external requests.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),searchRoot=path.resolve(process.env.BOOK_SEARCH_ROOT||root),origin='https://school.example';
async function test(browser,width){
 const page=await browser.newPage({viewport:{width,height:820},reducedMotion:'reduce'});
 const errors=[];
 let offline=false,blocked=false;
 page.on('pageerror',err=>errors.push(err.message));
 page.setDefaultTimeout(7500);
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),resource=url.pathname;
  if(offline&&resource.endsWith('/book-search.js')){blocked=true;return route.abort();}
  const dir=/^\/assets\/assistant\/book-(search\.js|index\.json)$/.test(resource)?searchRoot:root;
  const file=path.resolve(dir,'.'+resource+(resource.endsWith('/')?'index.html':''));
  if(url.origin!==origin||!file.startsWith(dir+path.sep)||!fs.existsSync(file))return route.abort();
  return route.fulfill({path:file});
 });
 if(width===390)await page.addInitScript(()=>{
  if(location.pathname==='/school/index.html')Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError');}});
 });
 const field=page.locator('#book-search'),box=page.locator('#book-match'),main=page.locator('#main');
 async function check(text,end){
  await field.fill(text);
  await box.locator('a[href$="'+end+'"]').waitFor();
  assert((await box.locator('a').first().getAttribute('href')).endsWith(end),text);
  assert(await page.locator('#book-empty').isHidden());
  assert.equal(await main.locator('a.button:not(.quiet)').count(),1,text);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),text+' '+width);
 }
 await page.goto(origin+'/school/index.html#books');
 const exact='Виленкин 6 2024 ч. 1 № 3.128 (б)';
 await check(exact,'v6-book-3-128-b');
 assert.doesNotMatch(await main.innerText(),/Точного разбора пока нет/);
 await box.locator('a').first().press('Enter');
 await page.locator('main').filter({hasText:/3\.128/}).waitFor();
 await page.goBack();await field.waitFor();
 assert.equal(await field.inputValue(),exact);
 await box.locator('a[href$="v6-book-3-128-b"]').waitFor();
 await check('Мерзляк 8 №20','/school/merzlyak/#g8');
 assert.match(await box.innerText(),/Точного разбора пока нет/);
 await check('Петерсон 5 ч.1 № 1(3)','#lesson/p01/0');
 assert.doesNotMatch(await main.innerText(),/Точного разбора пока нет/);
 await check('Макарычев 8 2024 №1076','#lesson/p42/43');
 assert.equal(await box.locator('a').filter({hasText:'Авторский аналог'}).count(),2);
 assert.match(await box.innerText(),/Точного разбора пока нет.*В авторских задачах другие данные/);
 assert.equal(await box.locator('a[href$="#lesson/p42/44"]').count(),1);
 if(width===320)for(const [task,prompt] of [[43,'диагональ 12 см'],[44,'128 см²']]){
  await box.locator('a[href$="#lesson/p42/'+task+'"]').click();
  await page.locator('.lesson-layout #problem').filter({hasText:prompt}).waitFor();
  await page.locator('.source-note').filter({hasText:/^Авторская альтернатива к (?:месту )?№ 1076, с\. 238 · своё условие и данные$/}).waitFor();
  await page.goBack();await field.waitFor();
  assert.equal(await field.inputValue(),'Макарычев 8 2024 №1076');
 }
 await check('Виленкин 6 №3.130','#v6-unit/22');
 assert.match(await box.innerText(),/Только тема/);
 await check('Мерзляк 8 с.20','#g8/p3');
 assert.match(await box.innerText(),/Ближайшее начало темы/);
 await check('Никольский 11 п. 4.1','#u4.1');
 await page.emulateMedia({media:'print'});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.emulateMedia({media:'screen'});
 await page.locator('#book-grade').selectOption('8');
 assert(await box.isHidden());
 await check('Мерзляк с.20','#g8/p3');
 await page.locator('#book-kind').selectOption('print');
 assert(await box.isHidden());
 await page.locator('[data-reset-books]').click();
 await field.fill(exact);
 await field.fill('Петерсон 7');
 assert.equal(await page.locator('#book-list article').count(),3);
 assert(await box.isHidden());
 offline=true;
 await page.reload();
 await field.fill(exact);
 await page.locator('[data-edition=vilenkin6] a[href*="textbook"]').waitFor();
 await field.fill('Мерзляк 8 с.20');
 await page.locator('[data-edition=source-64] a[href$="#g8"]').waitFor();
 await field.fill('Никольский 11 п. 4.1');
 await page.locator('#other-courses a[href="nikolsky11/"]').waitFor();
 await field.fill(exact);
 assert(blocked);
 await box.waitFor();
 assert.match(await box.innerText(),/Не удалось проверить задание/);
 assert.doesNotMatch(await main.innerText(),/Точного разбора пока нет/);
 assert.deepEqual(errors,[]);
 console.log('BOOK_DIRECTORY_SEARCH_OK',width);
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 try{for(const width of [320,390,768,1280])await test(browser,width);}
 finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
