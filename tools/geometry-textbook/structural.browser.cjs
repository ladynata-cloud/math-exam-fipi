'use strict';
const {chromium}=require('playwright');
const {createServer}=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),pathname=decodeURIComponent(url.pathname);
 const file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
 res.setHeader('Content-Type',({'.html':'text/html;charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const base=origin+'/geometry-course/textbook/';
 const browser=await chromium.launch({executablePath:process.env.GEOMETRY_CHROMIUM||chromium.executablePath()});
 try{
  for(const width of [390,320]){
   const page=await browser.newPage({viewport:{width,height:700}});
   page.setDefaultTimeout(18000);
   const errors=[];
   const $=s=>page.locator(s);
   page.on('pageerror',e=>errors.push(e.message));
   const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url());
   const check=async(text,success)=>{
    await $('#short-answer').fill(text);
    await $('[data-quantity-check]').click();
    assert.equal(/Численный ответ верен/.test(await $('[data-quantity-feedback]').innerText()),success,text);
   };
   const capture=async(name,element)=>{
    if(!process.env.BOOK_EVIDENCE)return;
    fs.mkdirSync(process.env.BOOK_EVIDENCE,{recursive:true});
    await element.screenshot({path:path.join(process.env.BOOK_EVIDENCE,name+'-'+width+'.png')});
   };
   await page.goto(base+'#atanasyan-7-9-main-41-part-1');
   const draft='Середины по разные стороны от точки O.\nСкладываю половины длин.';
   await $('#final-answer').fill(draft);
   await check('10,5 см²',false);
   await check('105 мм',true);
   await fits();
   await capture('draft',$('.textbook-main'));
   await page.reload();
   assert.equal(await $('#final-answer').inputValue(),draft);
   assert.equal(await $('#short-answer').inputValue(),'105 мм');
   for(const [number,answer] of [[547,'2400 мм²'],[546,'sqrt(12) м'],[62,'69°']]){
    await page.evaluate(([n,part])=>window.textbookApp.open('atanasyan-7-9-main-'+n+'-part-'+part),[number,number===546?3:1]);
    await check(answer,true);
    await fits();
   }
   assert.match(await $('.textbook-condition').innerText(),/∠ABC = 111°/);
   await page.evaluate(()=>window.textbookApp.open('atanasyan-7-9-main-108-part-1'));
   assert.deepEqual((await $('.planar-label').allTextContents()).sort(),[...'ABCMNP']);
   await fits();
   await capture('triangles',$('.textbook-problem + .textbook-model'));
   for(const [n,word] of [[885,'подобны'],[909,'четырёхугольника']]){
    await page.evaluate(number=>window.textbookApp.open('atanasyan-7-9-main-'+number+'-part-1'),n);
    await $('[data-main-help]>summary').click();
    await $('[data-help] summary').first().click();
    await page.getByRole('button',{name:'Разобрать по шагам'}).click();
    await $('[data-step] summary').first().click();
    assert((await $('[data-step]').innerText()).includes(word));
    await fits();
    await capture('proof-'+n,$('.textbook-layout'));
   }
   await page.evaluate(()=>window.textbookApp.home());
   await $('#grade9-course').click();
   assert(await $('[data-grade-nine]').evaluate(d=>d.open));
   await $('#catalog-search').fill('№ 1138');
   await $('[data-grade9-card]').click();
   await $('[data-trig-table] summary').click();
   assert.match(await $('[data-trig-table]').innerText(),/arccos/);
   assert.equal(new URL(page.url()).pathname,'/geometry-course/textbook/');
   await $('#reasoning').fill('Проверяю сумму углов.');
   for(const s of ["60°; 21°47'; 98°13'",'60; 21 : 47; 98 : 13']){
    await $('#final-answer').fill(s);
    await $('[data-final-form] button').click();
    assert.match(await $('[data-final-feedback]').innerText(),/совпал|уже проверен/);
   }
   await fits();
   await capture('minutes',$('.textbook-main'));
   await page.reload();
   assert.equal(await $('#reasoning').inputValue(),'Проверяю сумму углов.');
   await $('.textbook-lesson-header button').click();
   await $('#catalog-search').fill('1100');
   await $('[data-lesson="atanasyan-7-9-main-1100-part-1"]').click();
   await $('#final-answer').fill('sqrt ( 3 ) / 2');
   await $('[data-final-form] button').click();
   assert.match(await $('[data-final-feedback]').innerText(),/совпал/);
   for(const [n,answer] of [[1010,'( 3 ; 2 )'],[1304,'5 : 2'],[1380,'3 * sqrt(5) см']]){
    await page.goto(base+'#atanasyan-7-9-main-'+n+'-part-1');
    await $('#final-answer').fill(answer);
    await $('[data-final-form] button').click();
    assert.match(await $('[data-final-feedback]').innerText(),/совпал/);
    await fits();
   }
   await page.goto(origin+'/school/atanasyan9/?chapter=16#atanasyan-7-9-main-1380-part-1');
   assert.equal(await $('#final-answer').inputValue(),'3 * sqrt(5) см');
   await page.goto(base+'#atanasyan-7-9-theory-137-part-1');
   await $('[data-main-model] svg').waitFor();
   assert.match(await $('.textbook-lesson-header h1').innerText(),/137/);
   await page.goto(origin+'/geometry-course/ichenskaya-7-works/#ichenskaya-7-sr-04-v1-task-02');
   await $('#afs-answer').fill('Привожу все длины к одной единице.');
   await check('86 мм',false);
   await check('86 см',true);
   await fits();
   await capture('ichenskaya',$('.afs-written-work'));
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('Textbook and Ichenskaya · '+width+' px OK');
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
