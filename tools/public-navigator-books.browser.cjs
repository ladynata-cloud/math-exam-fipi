'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const origin = process.env.NAV_ORIGIN || 'http://127.0.0.1:3114';
const mz = '/school/merzlyak/#g8/p20';
const v6 = '/school/index.html?course=vilenkin6#v6-unit/22';
const ex = '/courses/vilenkin-6-part-1/textbook.html#unit/22/task/v6-book-3-128-b';
const p7 = [101,102,103].map(id=>'/school/index.html#book/source-'+id);
async function test(browser,width) {
  const page = await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce'});
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin ? route.continue() : route.abort());
  if(width===390) await page.addInitScript(()=>{
    if(!['/','/courses/','/trainers/'].includes(location.pathname)) return;
    for(const key of ['localStorage','sessionStorage']) Object.defineProperty(window,key,{get(){throw new Error('Storage disabled');}});
  });
  const field = page.locator('#mx-school-query');
  const results = page.locator('#mx-school-answer:visible');
  async function check(query,expected) {
    await field.fill(query);
    await field.press('Enter');
    await results.locator('a').first().waitFor();
    assert.equal(await results.locator('a').first().getAttribute('href'),expected,query);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),query);
  }
  async function open(path) {
    await page.goto(origin+path,{waitUntil:'domcontentloaded'});
    await field.waitFor();
  }
  await open('/');
  assert.equal(await page.locator('h1').first().innerText().then(x=>x.replace(/\s+/g,' ')),'Что сейчас трудно?');
  await check('Петерсон 7',p7[0]);
  assert.deepEqual(await results.locator('a').evaluateAll(rows=>rows.map(a=>a.getAttribute('href'))),p7);
  assert.match(await results.innerText(),/Упражнения по темам класса/);
  await check('Мерзляк 8, 2022, § 20, с. 164',mz);
  assert.match(await results.innerText(),/Ещё практика · Макарычев 8/);
  await results.locator('a').first().press('Enter');
  await page.waitForURL(origin+mz);
  await page.getByText('Дискриминант и формула корней',{exact:false}).first().waitFor();
  await page.goBack();
  await results.locator('a[href$="#g8/p20"]').waitFor();
  assert.equal(await field.inputValue(),'Мерзляк 8, 2022, § 20, с. 164');
  const task='Макарычев 9 №79а',url='/school/m9-exercises/index.html#79/';
  const action=[320,390,768,1280].indexOf(width);
  await check(task,url+'0');
  assert.deepEqual(await results.locator('a').evaluateAll(as=>as.map(a=>a.getAttribute('href'))),[0,1,2,3].map(i=>url+i));
  await results.locator('a').nth(action).press('Enter');
  await page.waitForURL(origin+url+action);
  await page.locator('#start-learn').click();
  assert.equal(await page.locator('main .question').innerText(),'Как построить '+['2a','−a','a+1','a−2'][action]+'?');
  await page.goBack();
  await results.locator('a[href$="#79/3"]').waitFor();
  assert.equal(await field.inputValue(),task);
  assert.equal(await results.locator('a').count(),4);
  await check('Виленкин 6 ч. 1 п. 22 с. 142',v6);
  await results.locator('a').first().click();
  await page.waitForURL(origin+v6);
  await page.locator('h1').filter({hasText:/симметрия/i}).first().waitFor();
  await open('/courses/');
  const partTwo='Петерсон 7 2011 ч. 2';
  await page.locator('.mx-grade button').filter({hasText:/^7$/}).click();
  await check(partTwo,p7[1]);
  await results.locator('a').first().press('Enter');
  await page.waitForURL(origin+p7[1]);
  await page.goBack();
  await results.locator('a[href$="source-102"]').waitFor();
  assert.equal(await field.inputValue(),partTwo);
  assert.equal(await results.locator('a').count(),1);
  assert.equal(await page.locator('.mx-grade button[aria-pressed=true]').textContent(),'7');
  await check('Виленкин 6 № 3.130',v6);
  assert.match(await results.innerText(),/Точного разбора пока нет/);
  await check('Виленкин 6 2024 ч. 1 № 3.128 (б)',ex);
  await results.locator('a').first().click();
  await page.waitForURL(origin+ex);
  await page.locator('main').filter({hasText:/3\.128/}).waitFor();
  await page.goto(origin+'/trainers/');
  const search = page.locator('#search');
  for(const section of ['Все','По учебникам']){
    await page.locator('#chips .chip[data-filter="'+section+'"]').click();
    await search.fill('Петерсон 7');
    await page.locator('.mx-picks a[href$="source-103"]').waitFor();
    assert.deepEqual(await page.locator('.mx-picks a').evaluateAll(rows=>rows.map(a=>a.getAttribute('href'))),p7);
    await search.fill('Макарычев 8 2024 №1076');
    await page.locator('.mx-picks a[href$="p42/43"]').waitFor();
    assert.match(await page.locator('.mx-picks').innerText(),/Авторский аналог/);
  }
  await search.fill(partTwo);
  await page.locator('.mx-picks a[href$="source-102"]').click();
  await page.waitForURL(origin+p7[1]);
  await page.goBack();
  await page.locator('.mx-picks a[href$="source-102"]').waitFor();
  assert.equal(await search.inputValue(),partTwo);
  assert.equal(await page.locator('.mx-picks a').count(),1);
  assert.equal(await page.locator('#chips .chip.active').getAttribute('data-filter'),'По учебникам');
  await page.emulateMedia({media:'print'});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('BOOK_SEARCH_OK',width);
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try { for(const width of [320,390,768,1280])await test(browser,width); }
  finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
