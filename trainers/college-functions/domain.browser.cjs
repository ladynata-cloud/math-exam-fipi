'use strict';
// node trainers/college-functions/domain.browser.cjs from the repository root.
const {chromium}=require("playwright"),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=process.cwd(), origin='https://mathexam.space',app='/trainers/college-functions/';
const E=require(root+app+'engine.js'),D=require(root+app+'data.js');
const tasks=D.tasks.filter(t=>['sqrt','log'].includes(t.family));
async function start(b,width){
 const page=await b.newPage({viewport:{width,height:800},reducedMotion:'reduce'}),errors=[];
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
  if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.abort();
  return r.fulfill({path:file});
 });
 page.setDefaultTimeout(4500);
 page.on('pageerror',err=>errors.push(err.message));
 const get=s=>page.locator(s),press=s=>get(s).press('Enter');
 await page.goto(origin+app);
 const select=async t=>{
  await press('[data-family="'+t.family+'"]');
  await get('#task-select').selectOption(t.id);
 };
 const wrong=t=>{const x={...t.domain.intervals[0]};if(x.lo==='-inf')x.rc=!x.rc;else x.lc=!x.lc;return E.formatSet({intervals:[x],points:[]});};
 return {page,get,press,select,wrong,errors};
}
async function verify(b,width){
 let n=0;
 for(const t of tasks){
  const {page,get,press,select,wrong,errors}=await start(b,width);
  try{
   await select(t);
   const answer=get('#answer-domain'),msg=get('#feedback');
   const submit=async v=>{await answer.fill(v);await press('#check-step');};
   assert.equal(await get('#domain-practice').count(),0);
   await submit(wrong(t));
   const feedback=await msg.innerText();
   assert.match(feedback,/Граница и направление верны/);
   assert.match(feedback,t.family==='log'?/логарифм нуля/:/под корнем/);
   assert(!feedback.includes(E.formatSet(t.domain)));
   assert(await get('#check-step').evaluate(el=>el===document.activeElement));
   await page.keyboard.press('Tab');
   await page.keyboard.press('Tab');
   assert(await get('#domain-practice summary').evaluate(el=>el===document.activeElement));
   await page.keyboard.press('Enter');
   await press('[data-domain-choice=outside]');
   assert.match(await get('#domain-reason').innerText(),/Знак y/);
   await press('[data-domain-choice=inside]');
   assert.match(await get('#domain-reason').innerText(),/Подходит/);
   assert(await get('#domain-practice').evaluate(el=>document.documentElement.scrollWidth<=innerWidth+1&&
    [...el.querySelectorAll('button,summary')].every(x=>{
      const r=x.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&x.scrollWidth<=x.clientWidth+1;
    })),t.id+' overflow');
   await page.reload();
   assert.equal(await msg.innerText(),feedback);
   assert.equal(await answer.inputValue(),wrong(t));
   assert.equal(await get('[data-domain-choice=inside]').getAttribute('aria-pressed'),'true');
   await press('#domain-other');
   const nextId=await get('#task-select').inputValue();
   const next=tasks.find(x=>x.id===nextId);
   assert(next&&next.family===t.family&&!E.sameSet(next.domain,t.domain),t.id);
   assert.equal(await answer.inputValue(),'');
   assert.equal(await get('#domain-practice').count(),0);
   assert(await answer.evaluate(el=>el===document.activeElement));
   await get('#task-select').selectOption(t.id);
   assert.equal(await msg.innerText(),feedback);
   await answer.fill('(-');
   await page.reload();
   assert.equal(await answer.inputValue(),'(-');
   assert.equal(await msg.innerText(),'');
   await press('#toggle-help');
   await press('#more-help');
   await page.reload();
   assert.match(await get('#help-area').innerText(),/Разбор текущего шага/);
   await submit(E.formatSet(t.domain));
   assert.equal(await get('#step-counter').innerText(),'ШАГ 2 ИЗ 8');
   assert.equal(await get('#domain-practice').count(),0);
   assert.deepEqual(errors,[]);
   n++;
  }catch(e){console.error(t.id,width);throw e;}finally{await page.close();}
 }
 assert.equal(n,16);
 console.log('DOMAIN_OK',width,n);
}
(async()=>{const b=await chromium.launch();
 try{for(const width of [320,1280])await verify(b,width);}finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
