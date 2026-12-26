'use strict';
// Run from the repository root with Playwright available on NODE_PATH.
// Every browser context below is disposable and contains synthetic work only.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const M=require(path.resolve('school/peterson5/math.js'));
const origin='https://mathexam.space';
const url=origin+'/school/peterson5/index.html';
const key='mathexam.peterson5.v1';
const handle=r=>{
 const u=new URL(r.request().url());
 if(u.origin!==origin||r.request().method()!=='GET')return r.abort();
 return r.fulfill({path:path.resolve('.'+u.pathname)});
};
const same=(a,b)=>a===b||M.equal(a,b);
function collisions(){
 let total=0;const pairs=[];
 for(const {id} of M.skills)for(let level=1;level<=3;level++){
  const seen=new Set();let prev;
  for(let seed=1;seed<=51;seed++){
   const t=M.generate(id,seed,level);
   const canonical=id==='letter-product'?t.answer:JSON.stringify([t.prompt,t.answer,t.answerFormat]);
   if(seen.has(canonical))continue;
   seen.add(canonical);
   if(prev){
    total++;
    if(same(t.answer,prev.answer))pairs.push({id,level,seed:prev.seed});
   }
   prev={seed,answer:t.answer};
  }
 }
 assert.equal(total,3948);
 assert.equal(pairs.length,53);
 console.log('P5_BASELINE_SAMPLE',total,pairs.length,new Set(pairs.map(t=>t.id)).size);
 return pairs;
}

async function test(browser,width,pairs){
 const context=await browser.newContext({viewport:{width,height:820}});
 const errors=[];
 context.on('page',p=>p.on('pageerror',err=>errors.push(err.message)));
 await context.route('**/*',handle);
 const page=await context.newPage();
 page.setDefaultNavigationTimeout(120000);
 page.setDefaultTimeout(7500);
 const route='#practice/fraction-to-decimal/1';
 await page.goto(url+route);
 const state=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const field=page.locator('#final-answer');
 const action=(name)=>page.locator('[data-action="'+name+'"]').first().press('Enter');
 const feedback=page.locator('[data-final-feedback]');
 const focus=()=>page.evaluate(()=>document.activeElement?.id);
 const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 const stale=await context.newPage();
 await stale.goto(url+route,{timeout:120000});
 await field.fill('12');
 await field.press('Enter');
 assert.equal(await focus(),'final-answer');
 assert.match(await feedback.innerText(),/числитель на знаменатель/);
 assert.doesNotMatch(await feedback.innerText(),/0[,.]5/);
 await page.reload();
 assert.equal(await field.inputValue(),'12');
 assert.match(await feedback.innerText(),/числитель на знаменатель/);
 await action('hint');
 await action('guided');
 await page.reload();
 const first='practice:fraction-to-decimal:1:1';
 assert((await state()).tasks[first].guided);
 assert((await state()).tasks[first].assisted);
 await field.fill('0,5');
 await field.press('Enter');
 assert.equal((await state()).tasks[first].independent,false);
 await action('independent-check');
 assert.equal(await focus(),'final-answer');
 assert.equal((await state()).practice['fraction-to-decimal:1'].seed,3);
 assert.equal(await field.inputValue(),'');
 await field.fill('0,7');
 await page.reload();
 assert.equal(await field.inputValue(),'0,7');
 await field.fill('0,75');
 await field.press('Enter');
 const saved=await state();
 assert(saved.tasks['practice:fraction-to-decimal:1:3'].independent);
 assert(await fits());
 await stale.locator('[data-action=hint]').press('Enter');
 assert.deepEqual(await state(),saved);
 assert.match(await stale.locator('#storage-warning').innerText(),/другой вкладке/);
 await stale.close();
 await page.goto(url+'#progress');
 await page.locator('.saved-exercises summary').press('Enter');
 await page.locator('[data-task="'+first+'"]').press('Enter');
 assert.equal(await field.inputValue(),'0,5');
 assert.equal((await state()).tasks[first].firstErrors.final.value,'12');

 // Exercise every collision in the bounded sample through the actual retry button.
 for(const {id,level,seed} of pairs){
  const before=M.generate(id,seed,level);
  const tasks={};
  for(let n=1;n<seed;n++)tasks['practice:'+id+':'+level+':'+n]={};
  const slot=id+':'+level;
  const fixture={version:1,tasks,practice:{[slot]:{seed}}};
  await page.evaluate(({key,fixture,id,level})=>{
   localStorage.setItem(key,JSON.stringify(fixture));
   history.replaceState(null,'','#practice/'+id+'/'+level);
  },{key,fixture,id,level});
  await page.reload();
  await action('hint');
  await action('independent-check');
  const next=await state();
  const after=M.generate(id,next.practice[slot].seed,level);
  assert.notEqual(after.prompt,before.prompt);
  assert(!same(after.answer,before.answer),[id,level,seed].join('/'));
  assert(next.tasks['practice:'+slot+':'+seed].assisted);
  assert.equal(await field.inputValue(),'');
  assert(await fits());
 }

 // A first error should give a usable next action in all 84 skill/level combinations.
 for(const {id} of M.skills)for(let level=1;level<=3;level++){
  const t=M.generate(id,1,level);
  await page.evaluate(({key,id,level})=>{
   localStorage.setItem(key,JSON.stringify({version:1,tasks:{},practice:{}}));
   history.replaceState(null,'','#practice/'+id+'/'+level);
  },{key,id,level});
  await page.reload();
  assert.equal(await page.locator('[data-action=independent-check]').count(),0);
  if(t.kind==='choice'){
   await page.locator('[data-choice="'+t.choices.findIndex(x=>x!==t.answer)+'"]').press('Enter');
   await page.locator('#answer-form [type=submit]').press('Enter');
  }else{
   await field.fill('999999');
   await field.press('Enter');
   assert.equal(await focus(),'final-answer');
  }
  const cue=await feedback.innerText();
  assert(cue.length>26 && !/Проверь вычисление и требуемую|Проверь смысл каждого|undefined/.test(cue),id+' '+cue);
  assert(await fits(),id+' overflow '+width);
  assert(!(await state()).tasks['practice:'+id+':'+level+':1'].assisted);
 }
 assert.deepEqual(errors,[]);
 console.log('P5_RETURN_OK',width,pairs.length,'collisions and',M.skills.length*3,'error prompts');
 await context.close();
}
(async()=>{
 const pairs=collisions();
 const browser=await chromium.launch();
 try{await Promise.all([320,1280].map(width=>test(browser,width,pairs)));}
 finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
