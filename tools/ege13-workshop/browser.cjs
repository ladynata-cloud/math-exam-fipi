'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../..'), bank=require('./verify.cjs');
async function launch(){
 const server=http.createServer((req,res)=>{
   const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   const name=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
   if(!name.startsWith(root+path.sep)||!fs.existsSync(name)||!fs.statSync(name).isFile()){res.writeHead(404);res.end();return;}
   res.setHeader('content-type',({'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.pdf':'application/pdf'})[path.extname(name)]||'application/octet-stream');fs.createReadStream(name).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port, start='/ege-profil/trigonometry/workshop/';
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const page=await browser.newPage({viewport:{width:375,height:812}});
  const failures=[];page.on('pageerror',e=>failures.push(e.message));page.setDefaultTimeout(4500);
  await page.goto(origin+'/ege-profil/trigonometry/');await page.locator('a[href="workshop/#map"]').click();
  assert.equal(await page.locator('.card').count(),bank.length);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const api=require(path.join(root,'ege-profil/trigonometry/workshop/parser.js'));
  for(const route of bank){
   await page.locator('a[href="#route/'+route.slug+'"]').first().click();
   const existing=await page.locator('a[href*="#lesson/p14-"]').getAttribute('href');
   assert.ok(fs.readFileSync(path.join(root,'ege-profil/part-two/content-algebra.js'),'utf8').includes("'"+existing.split('#lesson/')[1]+"'"));
   for(const t of route.tasks){
    await page.locator('a[href="#task/'+t.id+'"]').click();
    assert.equal(await page.locator('.equation').innerText(),t.eq);
    if(t.id==='b1'){await page.locator('#hint').click();assert.ok((await page.locator('#support').innerText()).includes(t.hint));await page.locator('[data-choice="'+((t.correct+1)%3)+'"]').click();}
    await page.locator('[data-choice="'+t.correct+'"]').click();
    const fmt=a=>a.length?a.map(n=>route.algebra?String(n):api.format(n)).join('; '):'∅';
    await page.locator('#general').fill(fmt(t.residues));await page.locator('#general-form button').click();
    if(t.id==='e3'){await page.locator('#final').fill('π/3');await page.locator('#final-form button').click();assert.match(await page.locator('#final-fb').innerText(),/границ/);}
    await page.locator('#final').fill(fmt(t.roots));await page.locator('#final-form button').click();assert.ok(await page.locator('#finish').isVisible(),t.id);
    if(t.id==='b1'){
      await page.locator('#proof').fill('Проверены обе серии.');await page.reload();assert.equal(await page.locator('#proof').inputValue(),'Проверены обе серии.');
      assert.equal(await page.locator('#result-kind').innerText(),'С опорой');await page.locator('#solution').click();assert.equal(await page.locator('svg.circle circle[fill="#ad4b17"]').count(),t.residues.length);
    }
    await page.locator('#finish a[href="#route/'+route.slug+'"]').click();
   }
   await page.locator('header a[href="#map"]').click();
  }
  await page.locator('a[href="#diagnostic"]').click();
  for(const id of ['b1','p3','q2','o2','a2','l1','s1','r2']){
   const t=bank.flatMap(r=>r.tasks).find(t=>t.id===id);
   await page.locator('[data-choice="'+(id==='q2'?(t.correct+1)%3:t.correct)+'"]').click();await page.locator('#next').click();
  }
  assert.ok(await page.locator('a[href="#route/quadratic"]').isVisible());
  await page.setViewportSize({width:320,height:680});await page.goto(origin+start+'#task/o2');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setViewportSize({width:1280,height:800});await page.goto(origin+'/ege-profil/part-two/index.html#fipi/2027/13');await page.locator('a[href="../trigonometry/workshop/#map"]').click();assert.equal(new URL(page.url()).pathname,start);
  for (const width of [320, 1280]) {
    await page.setViewportSize({width, height: 900});
    const home = page.locator('[data-mathexam-home-link]');
    await home.scrollIntoViewIfNeeded();
    const box = await home.boundingBox();
    assert.ok(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 1 && box.height >= 44, 'home link at ' + width);
    assert.equal(await home.getAttribute('href'), '/');
    await home.click({trial: true});
  }
  const offline=await browser.newContext({javaScriptEnabled:false});const staticPage=await offline.newPage();await staticPage.goto(origin+'/ege-profil/trigonometry/');assert.ok(await staticPage.locator('a[href="workshop/#map"]').isVisible());await offline.close();
  assert.deepEqual(failures,[]);console.log('Chromium passed all 31 student flows, diagnosis, assisted progress, persisted proof, both public entries, legacy lesson links and mobile widths.');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
}
launch().catch(e=>{console.error(e);process.exitCode=1;});
