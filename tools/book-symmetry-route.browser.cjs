'use strict';
// Local only. The optional integration test runs after the trainer's draft update.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),origin='https://school.example';
const names={33:'Равные расстояния',2:'Треугольник и ось',5:'Точка и центр O',6:'Треугольник и центр O'};
const integrated=process.argv.includes('--integrated');
const books=[
 ['peterson','/school/peterson6/#lesson/p55/1','Красота и симметрия','140'],
 ['merzlyak','/school/merzlyak/#g6/p44','§ 44','259'],
 ['vilenkin','/school/index.html?course=vilenkin6#v6-unit/22','симметрия','142']
];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 try{
  for(const width of (process.argv.includes('--quick')?[390]:[320,390,768,1280])){
   const page=await browser.newPage({viewport:{width,height:810},reducedMotion:'reduce'});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(16000);
   await page.route('**/*',route=>{
    const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
   });
   const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' '+page.url());
   for(const [book,url,title,printed] of books){
    const query=book+(book==='peterson'?'&item=1':'');
    await page.goto(origin+url);
    for(const n of [2,33,5,6]){
     await page.locator('[data-symmetry-lesson]').waitFor();
     assert((await page.locator('main h1').first().textContent()).toLowerCase().includes(title.toLowerCase()),url);
     assert((await page.locator('main').textContent()).includes('с. '+printed));
     await fits();
     await page.locator('[data-symmetry-lesson] a[href$="#task-'+n+'"]').press('Enter');
     assert.equal(page.url(),origin+'/trainers/symmetry-6.html?book='+query+'#task-'+n);
     assert.equal(await page.locator('#info h2').textContent(),names[n]);
     await fits();
     assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://mathexam.space/trainers/symmetry-6.html');
     if(integrated&&n===5){
      await page.locator('.options button').first().click();
      await page.goto(origin+'/courses/');
      await page.locator('[data-book-continue]').press('Enter');
      assert.equal(page.url(),origin+'/trainers/symmetry-6.html?book='+query+'&resume=1#task-5');
      assert(await page.locator('.options button').first().getAttribute('aria-pressed')==='true');
     }
     await page.locator('[data-symmetry-back]').press('Enter');
     assert.equal(page.url(),origin+url);
    }
   }
   for(const [,url] of books){
    const shared=new URL(url,origin);
    shared.searchParams.set('room','test');
    await page.goto(shared.href);
    await page.locator('main h1').first().waitFor();
    assert.equal(await page.locator('[data-symmetry-lesson]').count(),0);
   }
   await page.goto(origin+'/trainers/symmetry-6.html?book=https://evil.invalid/#task-2');
   assert(await page.locator('[data-symmetry-back]').isHidden());
   assert.equal(await page.locator('#info h2').textContent(),names[2]);
   // The public bookmark does not include school answers or the learner's score.
   for(const [ref,address] of [['#g8/p20','/school/merzlyak/'],['#u4.1','/school/nikolsky11/'],
    ['#g8/p25',null],['#u1.9',null],['https://evil.invalid/',null]]){
    await page.evaluate(ref=>localStorage.setItem('mathexam.bookmark.v1',JSON.stringify({type:'topic',ref})),ref);
    await page.goto(origin+'/courses/');
    const link=page.locator('[data-book-continue]');
    if(!address){assert(await link.isHidden());continue;}
    assert.equal(await link.getAttribute('href'),address+ref);
    await link.press('Enter');
    assert.equal(page.url(),origin+address+ref);
    await page.locator('#answer').waitFor();
   }
   await page.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Denied','SecurityError');}});
   });
   await page.goto(origin+books[2][1]);
   await page.locator('[data-symmetry-lesson]').waitFor();
   assert.match(await page.locator('#notice').innerText(),/Сохранение отключено/);
   await page.locator('[data-symmetry-lesson] a[href$="#task-33"]').press('Enter');
   assert.equal(await page.locator('#info h2').textContent(),names[33]);
   assert.deepEqual(errors,[]);
   console.log('BOOK_SYMMETRY_ROUTE_OK',width,books.length,'books',integrated?'with drafts':'links');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
