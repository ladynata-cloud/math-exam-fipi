'use strict';
const http=require('node:http');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {handler}=require('./preview.cjs');
const server=http.createServer(handler);
const answers={13:['5pi/3;pi/3'],14:['0','0','4'],15:['{2} ∪ (-2;-1)'],16:['63/2','32'],17:['12','90'],18:['(-2/√5;√20/5)'],19:['30','30 2 1 4 3']};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/ege-profil/masterskaya/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:866},reducedMotion:'reduce'});
  const errors=[];
  ctx.on('page',p=>{p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})});
  await ctx.route('**/*',r=>r.request().url().startsWith(new URL(base).origin+'/')?r.continue():r.abort());
  const p=await ctx.newPage();
  const fit=async hash=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),hash);
  await p.clock.install();
  await p.goto(base+'#lab');
  assert.equal(await p.locator('.experiments a').count(),7);
  for(const [n,values] of Object.entries(answers)){
   const hash='#experiment/'+n;
   await p.goto(base+hash);
   await p.locator('.experiment .eyebrow').filter({hasText:'№'+n}).waitFor();
   await p.locator('.explore summary').click();
   await p.locator('.explore input').first().press('ArrowRight');
   assert(await p.locator('.support').textContent());
   assert(await p.locator('.diagram svg').isVisible());
   await fit(hash);
   if(process.env.PROFILE_SCREENSHOTS)await p.screenshot({path:process.env.PROFILE_SCREENSHOTS+'/studio-'+n+'.png',fullPage:true});
   const input=p.locator('form [type=text]'),submit=p.locator('form [type=submit]');
   if(n==='15'||n==='18'){
    await input.fill(n==='15'?'[-2;-1) ∪ {2}':'[-2√5/5;2√5/5)');
    await submit.click();
    assert(await submit.isDisabled());
    await p.clock.fastForward(12000);
    assert(await submit.isEnabled());
   }
   if(n==='13'){
    await input.fill('π/3;π;5π/3');await submit.click();
    assert.match(await p.locator('.response').innerText(),/знаменатель/);
   }
   for(const [i,value] of values.entries())await input.nth(i).fill(value);
   await submit.click();
   assert(await p.locator('.response.success').count(),hash+' '+await p.locator('.response').innerText());
   await fit(hash);
  }
  await p.locator('.save-panel button').click();
  await p.locator('.save-panel a[href="#book"]').click();
  await p.locator('.book a[href="#experiment/19"]').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS 7 experiments, domain exclusions, bracket timers, notebook version');

 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
