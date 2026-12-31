'use strict';
// Run with Playwright and Chromium. Synthetic work only, all HTTP(S) requests intercepted.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const origin = 'https://catalog.test';
const metadata = require('../courses/catalog.json');
const {rows} = require('../school/vilenkin6-lessons.js');
const annual = '185 тематических занятий по 44 пунктам, 6 проверочных работ и 3 проекта';
const numbered = '/courses/vilenkin-6-part-1/textbook.html#book';
const parts = [101,102,103].map(id=>'/school/index.html#book/source-'+id);
const algebra = '/school/merzlyak/#g8/p20';
const merzlyak = '/school/merzlyak/#g6/p44';
const vilenkin = '/school/index.html?course=vilenkin6#v6-unit/22';
const squares = './lesson-practice/squares-parallels-7.html?subject=algebra';
const parallels = './lesson-practice/squares-parallels-7.html?subject=geometry';

function checkContents() {
  const count = test => rows.filter(row=>test(row.point)).length;
  assert.equal(new Set(rows.map(row=>row.key)).size,194);
  assert.deepEqual([count(n=>n>=1 && n<=44),count(n=>n===45),count(n=>n===46)],[185,6,3]);
  const book = url => metadata.find(row=>row.url===url);
  assert(book('/courses/vilenkin-6/').description.includes(annual));
  parts.forEach((url,i)=>{
    const row=book(url);
    assert(row.title.includes('часть '+(i+1)) && row.title.includes('2011'));
    assert(row.description.includes('Упражнения по темам класса'));
  });
}

async function local(route) {
  const url = new URL(route.request().url());
  const file = path.resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
  if(url.origin!==origin || !file.startsWith(root+path.sep) || !fs.existsSync(file))return route.abort();
  return route.fulfill({path:file});
}

async function run(browser,width,javaScriptEnabled) {
  const errors=[];
  const page=await browser.newPage({viewport:{width,height:820},javaScriptEnabled,reducedMotion:'reduce'});
  page.setDefaultTimeout(30000);
  await page.route('**/*',local);
  page.on('pageerror',err=>errors.push(err.message));
  // Deny the catalogue storage getters themselves, not just setItem.
  // Workshop and trainer storage are exercised in their own route tests.
  if(width===390)await page.addInitScript(()=>{
    if(!location.pathname.startsWith('/courses/') && location.pathname!=='/trainers/')return;
    for(const key of ['localStorage','sessionStorage']){
      Object.defineProperty(window,key,{get(){throw new DOMException('Unavailable','SecurityError')}});
    }
  });
  const locate=selector=>page.locator(selector);
  const links=selector=>locate(selector).evaluateAll(items=>items.map(a=>a.getAttribute('href')));
  async function visit(url) {
    await page.goto(origin+url);
    assert.equal(await locate('link[rel=canonical]').getAttribute('href'),'https://mathexam.space'+url);
    assert.equal(await locate('meta[name=robots][content*=noindex]').count(),0);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),url+' '+width);
  }
  async function follow(selector,url) {
    const link=locate(selector+' a[href="'+url+'"]');
    assert(await link.isVisible(),url);
    await Promise.all([page.waitForURL(origin+url),link.press('Enter')]);
    const heading=await locate('main h1').first().innerText();
    await page.goBack();
    return heading;
  }
  try {
    await visit('/courses/');
    assert.deepEqual(await links('#peterson-7 a'),parts);
    assert((await locate('#peterson-7').innerText()).includes('Упражнения по темам класса'));
    assert((await locate('#class-6').innerText()).includes(annual));
    for (const url of [algebra,merzlyak,vilenkin,numbered]) assert((await links('#library .card a')).includes(url));
    if(javaScriptEnabled){
      const seven=locate('.mx-grade button').filter({hasText:/^7$/});
      await seven.click();
      for(const [index,url] of parts.entries()){
        const heading=await follow('#peterson-7',url);
        assert.match(heading,/Петерсон.*2011/);
        assert(heading.includes('Часть '+(index+1)));
        await locate('.mx-grade button[aria-pressed=true]').waitFor();
        assert.equal(await seven.getAttribute('aria-pressed'),'true');
      }
      await locate('.mx-show-all').click();
      assert.match(await follow('#class-8',algebra),/20.*[Дд]искриминант/);
      assert.match(await follow('#class-6',merzlyak),/симметри/);
      assert.match(await follow('#class-6',vilenkin),/симметри/);
    }
    await visit('/courses/vilenkin-6/');
    const counts=await locate('[data-v6-point] + .unit-options').evaluateAll(nodes=>nodes.map(node=>parseInt(node.textContent,10)));
    assert.deepEqual(counts,Array.from({length:44},(_,i)=>rows.filter(r=>r.point===i+1).length));
    assert((await locate('main').innerText()).includes(annual));
    assert(await locate('.topic-actions a[href="'+numbered+'"]').isVisible());
    await visit('/trainers/');
    assert.equal(+(await locate('#countLessons').innerText()),await locate('#catalog [data-lesson]').count());
    assert.equal(+(await locate('#countCards').innerText()),await locate('#catalog [data-card]').count());
    assert.equal(+(await locate('#countSections').innerText()),await locate('#catalog [data-section]').count());
    // Static counts must agree with the actual catalogue, even without JavaScript.
    for(const section of await locate('#catalog [data-section]').all()){
      const name=await section.getAttribute('id');
      assert.equal(parseInt(await section.locator('.section-note').innerText(),10),
        await section.locator('[data-card],[data-lesson]').count(),name+' catalogue count');
    }
    for(const [section,url] of [['#algebra',squares],['#geometry',parallels]]) {
      assert.equal(parseInt(await locate(section+' .section-note').innerText(),10),
        await locate(section+' [data-card],'+section+' [data-lesson]').count());
      assert.deepEqual(await links(section+' [data-lesson][data-grades="7"] a[href*="squares-parallels-7.html"]'),[url]);
    }
    assert.equal(parseInt(await locate('#books .section-note').innerText(),10),await locate('#books [data-card],#books [data-lesson]').count());
    assert((await locate('#books').innerText()).includes(annual));
    const addresses=await links('#books a');
    for (const url of [...parts,algebra,merzlyak,vilenkin,numbered]) assert(addresses.includes(url),url);
    if(javaScriptEnabled){
      const field=locate('#search');
      for(const [author,numbers,url] of [['Макарычев',[815,824,827,828],squares],['Атанасян',[194,195],parallels]]) {
        for(const number of numbers) {
          const query=author+' 7 класс № '+number;
          await field.fill(query);
          assert.deepEqual(await links('#catalog a:visible'),[url],query);
        }
      }
      await field.press('Escape');
      await locate('#chips [data-filter="По учебникам"]').click();
      for(const [query,result] of [
        ['Петерсон 7',parts],['Петерсон 7 ч. 2',[parts[1]]],['Петерсон 7 2011 часть 3',[parts[2]]],
        ['Мерзляк 8 § 20',[algebra]],['Мерзляк 8 № 20',[]],['Мерзляк 8 с. 20',[]],
        ['Мерзляк 8 2022 с. 164',[algebra]],['Мерзляк 6 § 44',[merzlyak]],
        ['Виленкин 6 2024 ч. 1 п. 22 с. 142',[vilenkin]]
      ]) {
        await field.fill(query);
        // Only the ordinary catalogue links. The shared navigator can offer additional suggestions above.
        assert.deepEqual(await links('#catalog a:visible'),result,query);
      }
      await field.press('Escape');
    }
    await page.emulateMedia({media:'print'});
    assert(await locate('#books a[href$="source-103"]').isVisible());
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}
(async()=>{
  checkContents();
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  try {
    await run(browser,320,false);
    for(const width of [320,390,768,1280]) {
      await run(browser,width,true);
      console.log('Catalogue keyboard, returns, local search and print',width);
    }
    console.log('BOOK_CATALOG_OK · 44 annual points, 185 + 6 + 3, 3 volumes, 3 direct lessons, 6 grade 7 exercises, static fallback, blocked storage');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
