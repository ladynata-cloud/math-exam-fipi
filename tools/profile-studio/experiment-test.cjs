'use strict';
const http=require('node:http');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {handler}=require('./preview.cjs');
const server=http.createServer(handler);
const answers={13:['5pi/3;pi/3'],14:['0','0','4'],15:['{2} ∪ (-2;-1)'],16:['63/2','32'],17:['12','90'],18:['(-2/√5;√20/5)'],19:['30','30 2 1 4 3']};
const presets={14:['section','skew'],17:['circle','tangents'],18:['degree','symmetry'],19:['digits','boxes']};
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
  const visit=async hash=>{
   await p.goto(base+hash);
   await p.waitForFunction(h=>document.querySelector('.pw-stages a[aria-current=step]')?.hash===h,hash).catch(e=>{console.error(hash,errors);throw e;});
   await fit(hash);
  };
  for(const [n,methods] of Object.entries(presets))for(const key of methods){
   const {lesson}=require('../../assets/profile-workshops/'+n+'-'+key+'.js');
   for(const stage of ['try','steps','solve','again']){
    const hash='#lesson/'+n+'/'+stage+'/'+key;
    await visit(hash);
    if(stage==='solve'||stage==='again'){
     const field=p.locator('.pw-action form [type=text]');
     await field.fill(lesson[stage==='again'?'transfer':'independent'].answer);
     await field.press('Enter');
     assert(await p.locator('form+.pw-right').count(),hash);
    }
   }
  }
  await p.goto(base+'#experiment/13');
  await p.locator('.experiment .eyebrow').filter({hasText:'№13'}).waitFor();
  await p.locator('form textarea').fill('Первый вариант');
  const sw=p.locator('.pq-save button');
  await sw.click();
  await p.locator('.sk-sheet summary').click();
  const sheet=p.locator('.sk-paper');
  await sheet.press('Enter');await sheet.press('ArrowRight');await sheet.press('Enter');
  await p.clock.fastForward(601);
  assert.match(await p.locator('.pq-save small').innerText(),/сохранён в этом браузере/);
  const other=await ctx.newPage();await other.goto(p.url());
  assert.equal(await other.locator('form textarea').inputValue(),'Первый вариант');
  await other.locator('.sk-sheet summary').click();
  assert(await other.locator('[data-sk-undo]').isEnabled());
  await p.locator('form textarea').fill('Другая мысль');
  await p.clock.fastForward(601);
  await other.locator('form textarea').fill('Отдельная запись');
  await other.reload();
  assert.equal(await other.locator('form textarea').inputValue(),'Отдельная запись');
  await p.reload();
  assert.equal(await p.locator('form textarea').inputValue(),'Другая мысль');
  assert.deepEqual(errors,[]);
  console.log('PASS 7 experiments, 32 lesson screens, bracket timers, sketch autosave and cross-tab conflicts');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
