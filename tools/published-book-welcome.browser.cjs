'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
 const server=http.createServer((req,res)=>{
   const pathname=(req.url||'/').split('?')[0];
   const files={'/books/oge-practice/':['books/oge-practice/index.html','text/html; charset=utf-8'],'/books/oge-links.html':['books/oge-links.html','text/html; charset=utf-8'],'/books/oge-cover.webp':['books/oge-cover.webp','image/webp']};
   const item=files[pathname];
   if(!item){res.writeHead(404);return res.end();}
   res.writeHead(200,{'Content-Type':item[1]});res.end(fs.readFileSync(path.join(root,item[0])));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME75,headless:true});
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/books/oge-links.html');
   assert(await page.locator('.welcome .cover').evaluate(img=>img.complete&&img.naturalWidth>0));
   assert.equal(await page.locator('.routes article:visible').count(),76);
   assert.equal(await page.locator('.showcase a').count(),6);
   const q=page.locator('#book-query');
   const edition=page.locator('#book-edition');
   await q.fill('66');
   assert.equal(await page.locator('.routes article:visible').count(),0);
   await edition.selectOption('79');
   assert.match(await page.locator('.routes article:visible h3').textContent(),/Касательная и радиус/);
   assert.match(await page.locator('.routes article:visible .pages').textContent(),/QR: 66/);
   await page.reload();
   assert.equal(await edition.inputValue(),'79');
   await q.fill('64');
   assert.match(await page.locator('.routes article:visible h3').textContent(),/признака равенства/);
   await q.fill('79');
   assert.match(await page.locator('.routes article:visible h3').textContent(),/Карта всех заданий/);
   await edition.selectOption('75');
   assert.equal(await page.locator('.routes article:visible').count(),0);
   await q.fill('65');
   assert.match(await page.locator('.routes article:visible h3').textContent(),/Касательная и радиус/);
   await q.fill('12');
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
   for(const [query,count] of [['дроби',6],['дробями',6],['ДРОБЕЙ',6],['проценты',7],['процентов',7],['ПРОЦЕНТАХ',7]]){
    await q.fill(query);
    assert.equal(await page.locator('.routes article:visible').count(),count,query);
   }
   for(const [query,anchor] of [['№25','basics'],['несуществующая тема','second'],['проценты','first']]){
    await q.fill(query);
    await page.locator('.jump a[href="#'+anchor+'"]').click();
    assert.equal(await q.inputValue(),'');
    assert.equal(await page.locator('.routes article:visible').count(),76);
    assert(await page.locator('#'+anchor).isVisible());
    assert.equal(new URL(page.url()).hash,'#'+anchor);
    assert.equal(await page.locator('#book-results').textContent(),'Найдено: 76 из 76');
    assert(!(await page.locator('#book-empty').isVisible()));
   }
   await q.fill('№25');
   await page.locator('.jump a[href="#basics"]').focus();
   await page.keyboard.press('Enter');
   assert.equal(await q.inputValue(),'');
   assert(await page.locator('#basics').isVisible());
   await q.fill('№25');
   assert.equal(await page.locator('.routes article:visible').count(),1);
   await q.fill('несуществующая тема');assert.equal(await page.locator('.routes article:visible').count(),0);assert(await page.locator('#book-empty').isVisible());
   await page.locator('#book-clear').click();assert.equal(await page.locator('.routes article:visible').count(),76);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const url='http://127.0.0.1:'+server.address().port+'/books/oge-links.html';
   const bank=JSON.parse(fs.readFileSync(path.join(root,'books/oge-practice/index.html'),'utf8').match(/id="bank">([^<]+)<\/script>/)[1]);
   const article=page.locator('.routes article:visible');
   for(const pages of ['75','79']){
    await page.goto(url+'?edition='+pages+'&p=31#find-topic');
    assert.equal(await q.inputValue(),'31');
    assert.equal(await article.count(),1);
    assert.equal(await edition.inputValue(),pages);
    assert((await article.locator('.short').boundingBox()).y<650);
    await q.press('Enter');
    await page.waitForURL('**/oge-practice/**');
    assert.match(await page.locator('#problem').innerText(),/√56/);
    await page.locator('#back').click();
    await page.waitForURL('**#find-topic');
    assert.equal(await q.inputValue(),'31');
    assert.equal(await article.count(),1);
    await q.fill('11');
    assert.equal(await article.count(),10);
    assert.match(await page.locator('[data-lesson="40"] .short').getAttribute('href'),/p=11$/);
    await page.locator('#by-task').click();
    assert.equal(await article.count(),1);
    assert.match(await article.locator('h3').innerText(),/Графики функций/);
    await page.reload();
    assert.equal(await q.inputValue(),'11');
    assert.equal(await page.locator('#by-task').getAttribute('aria-pressed'),'true');
    await q.fill('7');
    assert.match(await article.locator('.short').getAttribute('href'),/t=40&p=31$/);
    await page.locator('#by-page').click();
    await q.fill(pages==='75'?'65':'66');
    assert.match(await article.locator('.short').getAttribute('href'),/t=d01/);
    await page.locator('#book-clear').click();
    // Compare every participating page against the actual bank in both editions.
    let count=0;
    const targets=await page.evaluate(()=>{
      const result=[];
      for(const n of Array.from({length:Number(document.querySelector('#book-edition').value)},(_,i)=>i+1)){
        const field=document.querySelector('#book-query');
        field.value=String(n);field.dispatchEvent(new Event('input',{bubbles:true}));
        for(const a of document.querySelectorAll('article:not([hidden]) .short')){
          const u=new URL(a.href);
          result.push([u.searchParams.get('t'),+u.searchParams.get('p'),u.searchParams.get('edition'),n,u.pathname]);
        }
      }
      return result;
    });
    const expected=[];
    for(const c of bank)for(const n of pages==='75'?c.pages:c.alternate)expected.push(c.key+'|'+n);
    expected.push('40|31');
    for(const [,n,ed,actual,pathname] of targets){
      assert.equal(n,actual);assert.equal(ed,pages);assert.equal(pathname,'/books/oge-practice/');count++;
    }
    assert.deepEqual(targets.map(([k,n])=>k+'|'+n).sort(),expected.sort());
    assert.equal(count,pages==='75'?86:85);
   }
   assert.deepEqual(errors,[]);await page.close();
  }
  console.log('BOOK_READER_WELCOME_OK — 76 cards, finder, reset, 3 screen widths');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
