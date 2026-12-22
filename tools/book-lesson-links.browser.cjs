'use strict';
// Local fixture only, including the registered mirror. No room is opened.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),origin='https://school.example';
const pages=[5,10,19,24,35,41,51,59,67,75,89,94,105,109,116,126,133,144,157,164,172,182,188,197];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 try{
  for(const width of [320,390,768,1280]){
   const page=await browser.newPage({viewport:{width,height:820},reducedMotion:'reduce'});
   const errors=[];
   page.setDefaultTimeout(7500);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    const file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
   });
   const school=origin+'/school/index.html';
   const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' '+page.url());
   const field=page.locator('#book-search'),cards=page.locator('#book-list article');
   await page.goto(school+'#books');
   assert.equal(await cards.count(),84);
   await field.fill('Петерсон 7 2011');
   assert.equal(await cards.count(),3);
   for(let p=1;p<=3;p++){
    await field.fill('Петерсон 7 ч. '+p);
    assert.equal(await cards.count(),1);
    assert.equal(await cards.getAttribute('data-edition'),'source-'+(100+p));
    assert.match(await cards.innerText(),/Упражнения по темам класса/);
    await cards.locator('a[href^="#book/"]').press('Enter');
    await page.locator('#main .lead').filter({hasText:'Упражнения по темам класса'}).waitFor();
    await fits();
    await page.goBack();await field.waitFor();
    assert.equal(await field.inputValue(),'Петерсон 7 ч. '+p);
   }
   for(const [text,hash] of [['Мерзляк 6 § 44','#g6/p44'],['Виленкин 6 2024 ч. 1 п. 22','#v6-unit/22'],['Мерзляк 8 с. 164','#g8/p20'],['Мерзляк 8 2022 § 20','#g8/p20']]){
    await field.fill(text);
    assert.equal(await cards.count(),1,text);
    assert((await cards.locator('a').first().getAttribute('href')).endsWith(hash),text);
    await fits();
   }
   await cards.locator('a').first().press('Enter');
   await page.locator('.topic-title').filter({hasText:'Дискриминант и формула корней'}).waitFor();
   assert.match(await page.locator('#question').textContent(),/2x² − 7x \+ 3/);
   await page.goBack();await field.waitFor();
   assert.equal(await field.inputValue(),'Мерзляк 8 2022 § 20');
   await field.fill('Мерзляк 8 № 20');
   await page.locator('#book-match').waitFor();
   assert.match(await page.locator('#book-match').innerText(),/Точного разбора пока нет|Не удалось проверить задание/);
   assert.equal(await page.locator('[data-edition=source-64] a').first().getAttribute('href'),'merzlyak/#g8');
   assert.equal(await page.locator('#main a[href$="#g8/p20"]').count(),0);
   await page.locator('[href="#book/source-64"]').click();
   const rows=page.locator('#main article[data-section]');
   await rows.first().waitFor();
   assert.equal(await rows.count(),24);
   const routes=await rows.evaluateAll(rows=>rows.map(r=>({
    href:r.querySelector('a.button:not(.quiet)').href,
    extra:r.querySelector('a[href^="makarychev8/"]')?.href,
    board:r.querySelector('a[href*="trainer-board.html"]')?.href,
    label:r.querySelector('.eyebrow').textContent
   })));
   assert.equal(routes.filter(r=>r.board).length,20);
   for(const [i,r] of routes.entries()){
    assert.equal(r.label,'§ '+(i+1)+' · с. '+pages[i]);
    assert.equal(r.href,origin+'/school/merzlyak/#g8/p'+(i+1));
    if(r.board)assert.equal(new URL(r.board).searchParams.get('trainer'),'/trainers/makarychev8.html'+new URL(r.extra).hash);
   }
   const filter=page.locator('#section-term');
   await filter.fill('с. 20');assert.equal(await page.locator('[data-section]:visible').count(),0);
   await filter.fill('§ 20');assert.equal(await page.locator('[data-section]:visible').count(),1);
   await fits();
   await page.locator('[data-section="20"] a').first().click();await page.locator('#answer').waitFor();
   await page.goBack();await filter.waitFor();
   assert.equal(await filter.inputValue(),'§ 20');
   assert.equal(await page.locator('[data-section]:visible').count(),1);
   await page.evaluate(()=>localStorage.setItem('mathexam.merzlyak.2022.v1.grade','5'));
   for(const [i,r] of routes.entries()){
    await page.goto(r.href);
    await page.locator('h1.topic-title').filter({hasText:'§ '+(i+1)+'.'}).waitFor();
    assert.match(await page.locator('.crumbs').textContent(),new RegExp('с. '+pages[i]+'$'));
    assert(await page.locator('#answer').isVisible());
    await fits();
    if(width===320&&r.board){
     await page.goto(r.extra);await page.locator('.lesson-layout #problem').waitFor();
     const problem=await page.locator('#problem').innerText();
     await page.goto(origin+new URL(r.board).searchParams.get('trainer'));await page.locator('.lesson-layout #problem').waitFor();
     assert.equal(await page.locator('#problem').innerText(),problem);
    }
   }
   await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError');}}));
   await page.goto(school+'?course=vilenkin6#course/vilenkin6');
   await page.locator('.v6-summary').waitFor();
   assert.match(await page.locator('.v6-summary').textContent(),/185[\s\S]*6 проверочных работ[\s\S]*3 проекта/);
   assert.deepEqual(await page.evaluate(()=>WorkshopCurriculum.pathById.vilenkin6.units.reduce((a,u)=>{a[u.point<45?0:u.point-44]+=u.ids.length;return a;},[0,0,0])),[185,6,3]);
   await fits();assert.deepEqual(errors,[]);
   console.log('BOOK_LESSON_LINKS_OK',width);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
