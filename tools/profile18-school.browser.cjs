'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),prefix='/ege-profil/trainers/parameters-18/';
const mime={'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
 try{
  let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://fixture').pathname));
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  res.setHeader('content-type',mime[path.extname(file)]||'text/html');
  res.end(fs.readFileSync(file));
 }catch{res.writeHead(404).end()}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port,base=origin+prefix+'school.html';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
 const errors=[],widths=[320,390,768,1280];
 let screens=0;
 try{
  for(const width of widths){
   const ctx=await browser.newContext({viewport:{width,height:900},locale:'ru-RU'});
   const page=await ctx.newPage();page.setDefaultTimeout(4500);
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
   const fit=async name=>{
    await page.locator('#school h1').waitFor();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' '+width);
    if(process.env.PROFILE18_SHOTS&&[320,1280].includes(width))
     await page.screenshot({path:path.join(process.env.PROFILE18_SHOTS,name+'-'+width+'.png')});
    screens++;
   };
   const submit=async s=>{await page.fill('#answer',s);await page.click('#submit')};
   await page.goto(base);await fit('home');
   const home=page.locator('a[data-mathexam-home-link][href="/"][target="_self"]');
   const homeBox=await home.boundingBox();
   assert(homeBox&&homeBox.x>=0&&homeBox.x+homeBox.width<=width+1&&homeBox.height>=44,'home link '+width);
   await home.click({trial:true});
   await page.click('.hero a.main');await page.locator('.pick').first().waitFor();await fit('first');
   await page.getByText('Отброшу второй',{exact:false}).click();await page.locator('#reply:visible').waitFor();
   await page.getByText('Приравняю каждый',{exact:false}).click();
   await submit('0');const reply=await page.textContent('#reply');
   await submit('0');assert.notEqual(await page.textContent('#reply'),reply);
   await submit('3');await page.reload();await submit('2');
   await page.fill('#reason','Корни должны совпасть.');await submit('3');
   await page.locator('[href="#try/1"]').click();await page.locator('#reason').waitFor();
   assert(!await page.locator('main').textContent().then(s=>s.includes('Приравняю каждый')));
   await page.fill('#reason','Проверю совпадение корней.');await page.reload();
   assert.equal(await page.inputValue('#reason'),'Проверю совпадение корней.');
   await submit('x=5');assert((await page.textContent('#reply')).length>5);
   await submit('5');await fit('checked');
   await page.goto(base+'#review');await page.locator('article').first().waitFor();await fit('report');
   await page.click('[href="#redo/15"]');await page.locator('#reason').waitFor();
   assert.equal(await page.inputValue('#reason'),'');
   await page.goto(base+'#system');await page.click('[data-stop="2"]');await page.click('[data-guess="4"]');
   assert.equal(await page.locator('#picture circle').count(),5);await fit('circle');
   await page.goto(base+'#pairs');await page.locator('#pair0 .pick').first().waitFor();await fit('pairs');
   await page.goto(base+'#proof');await page.click('[data-work="2"] [data-mark="3"]');await fit('proof');
   await page.goto(base+'#choice');await page.locator('a[href="#check/1"]').first().click();
   await page.locator('#reason').waitFor();await fit('blind');
   await page.goto(base+'#learn/14');await page.locator('.pick').first().waitFor();await fit('hard');
   await page.goto(base+'#route');await page.locator('.hero').waitFor();
   const launcher=page.locator('[data-practice-anchor] [data-rehearse="18"]').first();
   await launcher.click();await page.locator('[data-profile-practice] dialog[open] .prompt').waitFor();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await ctx.close();
  }
  assert.deepEqual(errors,[]);console.log('PROFILE18_INDEPENDENT_OK',JSON.stringify({screens,widths}));
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
