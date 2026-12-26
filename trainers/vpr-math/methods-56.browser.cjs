'use strict';
// node trainers/vpr-math/methods-56.browser.cjs in an isolated Chromium profile.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),origin='https://mathexam.space';
// Add --all to exercise the other five routes in the same keyboard journey.
const all=process.argv.includes('--all');
const tasks=require('./data.js').lessons.filter(l=>all||/^g[56]-/.test(l.id)).flatMap(l=>l.tasks);
const groups=require('./practice-data.js'),core=require('./core.js');
const examples=tasks.flatMap(t=>{
 const cut=t.id.lastIndexOf('-'),row=groups[t.id.slice(0,cut)].find(r=>r[0]===t.id.slice(cut+1));
 return row?[{t,row}]:[];
});
async function run(b,width){
 const ctx=await b.newContext({viewport:{width,height:800},reducedMotion:'reduce'}),errors=[];
 await ctx.route('**/*',r=>{
  const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
  if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.abort();
  return r.fulfill({path:file});
 });
 const p=await ctx.newPage(),get=s=>p.locator(s);
 p.setDefaultTimeout(7500);
 p.on('pageerror',err=>errors.push(err.message));
 const form=get('.short-check input');
 const fit=async id=>assert(await get('.short-check').evaluate(e=>{
  const visible=[...e.querySelectorAll('input,button,svg')].filter(el=>el.getClientRects().length);
  return document.documentElement.scrollWidth<=innerWidth+1&&visible.every(el=>{
   const r=el.getBoundingClientRect();
   return r.left>=-1&&r.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1;
  });
 }),id);
 try{
  assert.equal(examples.filter(({t})=>/^g[56]-/.test(t.id)).length,121);
  assert.equal(examples.length,all?223:121);
  let count=0;
  for(const {t,row} of examples){
   const id=t.id,config=row[6];
   await p.goto(origin+'/trainers/vpr-math/#task='+id);
   await get('.step.current').first().waitFor();
   for(const step of t.steps){
    if(step.answer.kind==='choice'){
     await get('.step.current [data-action=choice][data-choice="'+step.answer.value+'"]').press('Enter');
     await get('.step.current [data-action=check]').press('Enter');
    }else{
     const input=get('.step.current [data-answer]');
     await input.fill(core.format(step.answer,step.options));
     await input.press('Enter');
    }
   }
   await form.waitFor();
   assert(await get('[data-methods]').isHidden(),id);
   await form.fill(config.wrong);
   await form.press('Enter');
   await fit(id);
   if(!/^g[56]-/.test(id)){
    const msg=await get('#retry-message').innerText();
    assert(msg.length>30&&!msg.includes('Перечитай вопрос на карточке'),id);
    if(!/^g8-percent-/.test(id))assert(msg.includes(config.why),id+' '+msg);
   }
   const area=get('[data-methods]');
   const toggle=area.getByRole('button',{name:'Выбрать способ',exact:true});
   assert.equal(await toggle.getAttribute('aria-expanded'),'false',id);
   if(await get('.short-check svg').count()){
    assert.equal(await get('.short-check summary').count(),1,id);
    await get('.short-check summary').press('Enter');
    assert(await get('#retry-data').isVisible(),id);
    await get('.short-check summary').press('Enter');
   }
   await toggle.press('Enter');
   assert.equal(await toggle.getAttribute('aria-expanded'),'true',id);
   const option=v=>area.getByRole('button',{name:v,exact:true});
   await option(config.bad).press('Enter');
   assert.match(await get('[data-reason]').innerText(),/^Проверь/,id);
   await fit(id);
   await option(config.good).press('Enter');
   assert.match(await get('[data-reason]').innerText(),/^Подходит/,id);
   await fit(id);
   if(++count%5===1){
    await form.fill('3/');
    await p.reload();
    assert.equal(await form.inputValue(),'3/',id);
    assert.equal(await option(config.good).getAttribute('aria-pressed'),'true',id);
   }
   await form.fill([].concat(row[4]).join(';'));
   await form.press('Enter');
   assert.match(await get('.short-check .retry-result').innerText(),/с выбором способа/i,id);
   await fit(id);
  }
  assert.deepEqual(errors,[]);
  console.log('VPR_METHODS_OK',width,count);
 }finally{await ctx.close();}
}
(async()=>{const browser=await chromium.launch();
 try{for(const width of [320,1280])await run(browser,width);}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
