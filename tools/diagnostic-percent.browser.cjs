'use strict';
const assert=require("node:assert/strict"), fs=require('node:fs'), {chromium}=require('playwright');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const rel='trainers/oge-basics/percentages/percent-of-number-and-whole.html';
const file=path.join(root,rel);
const html=fs.readFileSync(file,'utf-8'),code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const driver=code.replace("document.addEventListener('DOMContentLoaded',boot);","document.addEventListener('DOMContentLoaded',boot); Object.assign(window,{getTask:()=>task, getTest:()=>check,getState:()=>state, forceTask:(kind)=>{task=norm(kind==='diagnosis'?priceBeforeRise(100,10):kind==='same'?taskWhole(kind):kind==='ordinary'?taskWhole('part'):makeTask(kind));task.skill=['diagnosis','same','ordinary'].includes(kind)?'whole':kind;tries=0;hint=0;solved=false;done=false; renderPractice()}})");
const testHTML=html.replace(code,driver);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||process.env.CHROMIUM_BIN||undefined,headless:true,args:['--disable-dev-shm-usage']});
 try{
 for(const width of [320,390,1100]){
   const page=await browser.newPage({viewport:{width,height:800}});
   page.setDefaultTimeout(7000);
   const failures=[]; page.on('pageerror',err=>failures.push(err.message));
   const url='https://trainer.test/'+rel;
   await page.route('**/*',route=>{
     const src=new URL(route.request().url()), requested=path.resolve(root,'.'+src.pathname);
     if(src.origin!=='https://trainer.test'|| !requested.startsWith(root+path.sep))return route.abort();
     if(requested===file)return route.fulfill({contentType:'text/html',body:testHTML});
     if(!fs.existsSync(requested)||!fs.statSync(requested).isFile()){
       failures.push('Missing dependency '+src.pathname);
       return route.fulfill({status:404,body:''});
     }
     return route.fulfill({path:requested});
   });
   await page.goto(url);
   await page.waitForSelector('body[data-basics-standalone="percent"]');
   const capture=async (id, name)=>{
     if(process.env.CAPTURE&&width===320){
       fs.mkdirSync(process.env.CAPTURE,{recursive:true});
       await page.locator(id).screenshot({path:path.join(process.env.CAPTURE,name+'.png')});
     }
   };
   const showMenu=async()=>{
      if(!await page.locator('[data-nav="learn"]').isVisible())await page.click('.bs-navigation summary');
   };
   await showMenu();
   async function fit(){
     const w=await page.evaluate(()=>[document.documentElement.clientWidth, document.documentElement.scrollWidth]);
     assert.ok(w[0]===w[1],'overflow '+w);
   }
   await fit();
   await page.click('[data-nav="learn"]');
   const answers=[1,'700','45','400 ₽','30%'],bad=[0,'70','90','375','40'];
   for(let i=0;i<5;i++){
      await fit();
      await capture('#view-learn','percent-lesson-'+i);
      if(i===0)await page.locator('#l-q input').nth(0).check();
      else await page.fill('#lesson-in',bad[i]);
      await page.click('#l-check'); assert.ok(await page.locator('#l-fb.bad').isVisible());
      assert.ok(await page.locator('#l-next').isDisabled());
      if(i===3)assert.match(await page.textContent('#l-fb'),/четверть/);
      if(i===0)await page.locator('#l-q input').nth(1).check();
      else await page.fill('#lesson-in',answers[i]);
      await page.click('#l-check'); assert.ok(await page.locator('#l-fb.good').isVisible());
      assert.ok(await page.locator('#l-next').isEnabled());
      await fit();
      await page.click('#l-next');
   }
   assert.deepEqual(await page.evaluate(()=>getState().lessonDone),[true,true,true,true,true]);
   await page.click('.bs-practice-options summary');
   await page.getByRole('button',{name:'Число по проценту'}).click();
   assert.equal(await page.evaluate(()=>getTask().skill),'whole');
   for(const kind of ['diagnosis','same','ordinary','part','percent']){
      await page.evaluate(kind=>forceTask(kind),kind);
      await fit();
      const t=await page.evaluate(()=>getTask());
      const wrong=t.traps[0];
      await page.fill('#practice-in',String(wrong.v).replace('.',','));
      await page.click('#p-check');
      assert.ok((await page.textContent('#p-fb')).includes(wrong.msg));
      if(kind==='diagnosis')assert.equal(wrong.v,99);
      await page.click('#p-check');
      assert.ok((await page.textContent('#p-fb')).includes(wrong.msg));
      assert.ok((await page.textContent('#p-fb')).includes(t.hint1));
      await fit();
      assert.ok(await page.locator('#p-fb').isVisible());
      await page.click('.bh-toggle');
      await page.click('#p-h1');assert.ok((await page.innerText('.bs-hint-output')).endsWith(t.hint1));
      await page.click('#p-h2');assert.ok((await page.innerText('.bs-hint-output')).endsWith(t.hint2));
      await fit();
      if(kind==='diagnosis')await capture('#view-practice','percent-practice');
      await page.click('.bh-toggle');
      await page.fill('#practice-in',String(t.answer).replace('.',','));
      await page.click('#p-check');
      assert.ok((await page.textContent('#p-fb')).includes('с поддержкой'));
      assert.ok((await page.textContent('#p-fb')).includes(t.solution.replace(/<[^>]*>/g,'')));
      await fit();
      await page.click('#p-next');
   }
   assert.equal(await page.textContent('#s-sup'),'5');
   assert.equal(await page.textContent('#s-ind'),'0');
   for(let i=0;i<3;i++){
     const a=await page.evaluate(()=>getTask().answer);
     await page.fill('#practice-in',String(a));await page.click('#p-check');
     assert.ok((await page.textContent('#p-fb')).includes('Самостоятельно'));
     if(i!==2)await page.click('#p-next');
   }
   assert.equal(await page.textContent('#s-ind'),'3');
   assert.equal(await page.evaluate(()=>getState().streak.whole),3);
   await showMenu(); await page.click('[data-nav="check"]');await page.click('#check-start');
   assert.equal(await page.locator('#check-list input').count(),6);
   assert.equal(await page.locator('#p-h1:visible,#p-h2:visible,#p-sol:visible').count(),0);
   const check=await page.evaluate(()=>getTest().map(t=>[t.answer,t.unit]));
   for(let i=0;i<check.length;i++)await page.fill('#chk'+i+'-in',String(check[i][0]).replace('.',',')+(check[i][1]||''));
   await fit(); await page.click('#check-finish');
   assert.equal(await page.textContent('#r-score'),'6 / 6');
   assert.equal(await page.evaluate(()=>getState().streak.whole),3);
   await fit();
   await page.click('#check-again');await page.click('#check-finish');assert.equal(await page.textContent('#r-score'),'0 / 6');
   assert.equal(await page.locator('#r-list .why').count(),6);
   await fit(); await page.reload();
   assert.equal(await page.evaluate(()=>getState().streak.whole),3);
   assert.equal(await page.evaluate(()=>getState().bestCheck),6);
   assert.equal(await page.textContent('#ring-num'),'1/3');
   await page.goto(url+'?start=part'); await page.waitForSelector('.part-intro-strip');
   assert.equal(await page.evaluate(()=>getTask().skill),'part');
   await page.fill('#practice-in','20');await page.click('#p-check');
   assert.ok((await page.textContent('#p-fb')).includes('с поддержкой'));
   await fit();
   assert.deepEqual(failures,[]);
   console.log(width,'passed: lesson error + correction, contextual hints, 99/110, independent, 6/6 and 0/6 check, no hints in check, reload progress, ?start=part, no page overflow/errors');
   await page.close();
 }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
