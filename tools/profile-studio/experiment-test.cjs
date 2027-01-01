'use strict';
const http=require('node:http');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {handler}=require('./preview.cjs');
const server=http.createServer(handler);
const answers={13:['5pi/3;pi/3'],14:['0','0','4'],15:['{2} ∪ (-2;-1)'],16:['63/2','32'],17:['12','90'],18:['(-2/√5;√20/5)'],19:['30','30 2 1 4 3']};
async function checkSlopes(p){
 const stops=await p.locator('.explore input').evaluate(input=>{
  const results=[];
  for(let i=+input.min;i<=+input.max;i++){
   input.value=i;
   input.dispatchEvent(new Event('input'));
   results.push([input.getAttribute('aria-valuetext'),document.querySelector('.explore output').value,
    document.querySelectorAll('.diagram circle[r="5"]').length,document.querySelector('.explain').textContent]);
  }
  return results;
 });
 const tangent=[];
 for(const [label,value,count,text] of stops){
  assert.equal(label,value);
  assert(text.includes('Точек пересечения — '+count));
  if(count===1)tangent.push(label);
  else assert.equal(count,Math.abs(Number(label.replace('−','-').replace(',','.')))<2/Math.sqrt(5)?2:0);
 }
 assert.deepEqual(tangent,['−2/√5','2/√5']);
 assert.deepEqual([...new Set(stops.map(s=>s[2]))],[0,1,2]);
}
async function checkNumbers(p){
 const samples=await p.locator('.explore input').evaluateAll(([first,gap])=>{
  const rows=[];
  for(let i=+first.min;i<=+first.max;i++)for(let j=+gap.min;j<=+gap.max;j++){
   first.value=i;
   gap.value=j;
   gap.dispatchEvent(new Event('input'));
   rows.push([[...document.querySelectorAll('.diagram text')].map(t=>Number(t.textContent)),
    document.querySelector('.explain').textContent]);
  }
  return rows;
 });
 let repeated=false,maximum=0;
 for(const [nums,text] of samples){
  assert.equal(nums.length,5);
  assert(nums.every(v=>Number.isInteger(v)&&v>0));
  assert.equal(nums.reduce((a,b)=>a+b),40);
  const duplicate=new Set(nums).size<5;
  assert.equal(text.includes('Есть повтор'),duplicate);
  if(duplicate)repeated=true;
  else maximum=Math.max(maximum,...nums);
 }
 assert(repeated);
 assert.equal(maximum,30);
}
async function checkConsent(p,base){
 const open=async n=>{
  await p.goto(base+'#experiment/'+n);
  await p.locator('.experiment .eyebrow').filter({hasText:'№'+n}).waitFor();
 };
 const toggle=p.locator('.draft-consent input'),status=p.locator('.draft-state small');
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('mathExam.studio.1.draft.experiment/13')));
 await open(13);
 assert(!await toggle.isChecked());
 assert.equal(await saved(),null);
 await open(14);
 await toggle.check();
 await open(13);
 assert(await toggle.isChecked());
 assert.match(await status.textContent(),/сохраняются на этом устройстве/);
 await p.locator('.work textarea').fill('Сохранить');
 await p.clock.fastForward(700);
 assert.equal((await saved()).fields[0],'Сохранить');
 await open(14);
 await toggle.uncheck();
 await open(13);
 assert(!await toggle.isChecked());
 assert.match(await status.textContent(),/Автосохранение выключено/);
 await p.locator('.work textarea').fill('Только на экране');
 await p.clock.fastForward(700);
 await open(14);
 assert.equal((await saved()).fields[0],'Сохранить');
}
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
  const home=p.locator('#mx-site-return a.brand');
  await home.waitFor({state:'visible'});
  assert.equal(await home.getAttribute('href'),'/');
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
   if(n==='18')await checkSlopes(p);
   if(n==='19')await checkNumbers(p);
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
  await checkConsent(p,base);
  assert.deepEqual(errors,[]);
  console.log('PASS 7 experiments, domain exclusions, bracket timers, notebook version, cached consent, both tangencies, valid and duplicate sets');

 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
