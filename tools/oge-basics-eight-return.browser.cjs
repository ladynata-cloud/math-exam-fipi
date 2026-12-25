'use strict';
// Run with Playwright available on NODE_PATH from the repository root.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const origin='https://mathexam.space';
const ids=['order-of-operations','negative-add-subtract','negative-number-line','units-area',
 'units-length-time','multiplication-division','rounding','fraction-meaning'];
const handle=r=>{
 const url=new URL(r.request().url());
 if(url.origin!==origin||r.request().method()!=='GET')return r.abort();
 return r.fulfill({path:path.resolve('.'+url.pathname)});
};

// Compute from the question. A repeated role or button position isn't a repeated answer.
function solve(t){
 const [a,b,c,k]=t.prompt.match(/-?\d+(?:,\d+)?/g).map(x=>Number(x.replace(',','.')));
 switch(t.skill){
  case 'parts':return t.prompt.includes('разделили')?b:a;
  case 'equal':return a*c/b;
  case 'simplify':return a/b;
  case 'compare':return /\d\/\d/.test(t.prompt)?Math.max(a/b,c/k):Math.max(a,b);
  case 'brackets':return (a+b)*c;
  case 'priority':return t.prompt.includes('·')?a+b*c:a-b/c;
  case 'full':return a-(b+c)*k;
  case 'left':return a/b*c;
  case 'mul':return a*b;
  case 'div':return a/b;
  case 'missing':return b/a;
  case 'mcm':return a*100;
  case 'cmm':return a/100;
  case 'kmm':return a*1000;
  case 'time':return a*60;
  case 'area':return a*b/100;
  case 'm2cm2':return a*10000;
  case 'cm2m2':return a/10000;
  case 'abs':return Math.abs(a);
  case 'opposite':return -a;
  case 'move':return a+(t.prompt.includes('влево')?-b:b);
  case '0':case '3':return a+b;
  case '1':case '2':return a-b;
  case 'ceil':return Math.ceil(a);
  case 'int':return t.prompt.includes('десятков')?10*Math.floor((a+5)/10):100*Math.floor((a+50)/100);
  case 'dec':{
   const thousandths=Math.round(a*1000);
   return t.prompt.includes('десятых')?Math.floor((thousandths+50)/100)/10:Math.floor((thousandths+5)/10)/100;
  }
  default:throw Error(t.skill);
 }
}
function verify(t){
 const key=t.kind==='choice'?t.options.find(o=>o.id===t.answer).html:t.answer;
 const raw=typeof key==='object'?key.n+'/'+key.d:String(key);
 const [n,d=1]=raw.replace(',','.').split('/').map(Number);
 assert.ok(Math.abs(solve(t)-n/d)<1e-8,JSON.stringify(t));
}
async function test(browser,id,width){
 const page=await browser.newPage({viewport:{width,height:820}});
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.route('**/*',handle);
 await page.goto(origin+'/trainers/oge-basics/'+id+'.html');
 await page.waitForSelector('#bs-work',{state:'attached'});
 const trials=await page.evaluate(async()=>{
  let seed=81441;
  Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
  const api=window.__trainerDebug;
  const tick=()=>new Promise(r=>queueMicrotask(()=>queueMicrotask(r)));
  const result=[];
  for(let i=0;i<100;i++){
   const t=api.state().current;
   const input=document.querySelector('#practiceAnswer input');
   if(input)input.value=api.fmtAnswer(t.answer);
   else document.querySelector('#practiceAnswer [data-id="'+t.answer+'"]').click();
   document.querySelector('#checkTask').click();await tick();
   const attempts=JSON.stringify(api.state());
   document.querySelector('.bs-follow button').click();await tick();
   const fresh=history.state.mxBasicsCheck.task;
   if(attempts!==JSON.stringify(api.state()))throw Error('parent changed');
   if(!document.querySelector('.bs-follow .bs-work'))throw Error('missing retry');
   const panel=document.querySelector('.bs-follow .bs-work');
   const btn=label=>Array.from(panel.querySelectorAll('button')).find(b=>b.textContent===label);
   if(btn('Показать разбор')||btn('Как действовать без ответа'))throw Error('premature help');
   if(fresh.kind==='choice')panel.querySelector('[data-option="'+fresh.options.find(o=>o.id!==fresh.answer).id+'"]').click();
   else {panel.querySelector('input').value='999999';btn('Проверить себя').click()}
   btn('Как действовать без ответа').click();
   const tip=panel.querySelector('.bs-note').textContent;
   if(!tip.startsWith('Способ.')||/NaN|undefined|Разбор/.test(tip))throw Error('method: '+tip);
   if(fresh.skill==='3'&&!tip.includes('вправо'))throw Error('subtraction');
   if(attempts!==JSON.stringify(api.state()))throw Error('help changed parent');
   result.push([t,fresh]);
   document.querySelector('#nextTask').click();await tick();
  }
  return result;
 });
 for(const [t,u]of trials){
  verify(t);verify(u);
  assert.notEqual(t.prompt,u.prompt);
  assert.equal(t.skill,u.skill);
  assert.equal(t.label,u.label);
  if(t.skill==='parts')assert.equal(t.answer,u.answer);
  assert.ok(Math.abs(solve(t)-solve(u))>1e-8);
 }
 const loc=s=>page.locator(s);
 const press=s=>loc(s).first().press('Enter');
 const primary=await page.evaluate(()=>window.__trainerDebug.state().current);
 if(primary.kind==='choice')await press('#practiceAnswer [data-id="'+primary.options.find(o=>o.id!==primary.answer).id+'"]');
 else await loc('#practiceAnswer input').fill('999999');
 await press('#checkTask');
 const parent=()=>page.evaluate(()=>JSON.stringify(window.__trainerDebug.state()));
 const snapshot=await parent();
 await press('.bs-follow button');
 const record=()=>page.evaluate(()=>history.state.mxBasicsCheck);
 const fresh=(await record()).task;
 verify(fresh);
 const section='.bs-follow .bs-work';
 assert.equal(await loc(section).getByText('Показать разбор').count(),0);
 if(fresh.kind==='choice')await press(section+' [data-option="'+fresh.options.find(o=>o.id!==fresh.answer).id+'"]');
 else{
  await loc(section+' input').fill('999999');await press(section+' input');
 }
 assert.equal((await record()).status,'wrong');
 assert.equal(await parent(),snapshot);
 await loc(section).getByText('Как действовать без ответа').press('Enter');
 const guide=await record();
 assert.equal(guide.guided,true);
 assert.equal(guide.assisted,false);
 const tip=await loc(section+' .bs-note').innerText();
 assert.match(tip,/^Способ/);
 await page.reload();
 await page.getByText('Продолжить прошлую самопроверку',{exact:true}).press('Enter');
 assert.deepEqual(await record(),guide);
 assert.equal(await loc(section+' .bs-note').innerText(),tip);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await loc(section).getByText('Показать разбор').press('Enter');
 assert.match(await loc(section+' .bs-note').innerText(),/Разбор/);
 const earlier=await record();
 assert.equal(earlier.assisted,true);
 await page.reload();
 await page.getByText('Продолжить прошлую самопроверку',{exact:true}).press('Enter');
 assert.deepEqual(await record(),earlier);
 assert.match(await loc(section+' .bs-note').innerText(),/Разбор/);
 const other=await parent();
 if(fresh.kind==='choice')await press(section+' [data-option="'+fresh.answer+'"]');
 else{
  assert.equal(await loc(section+' input').inputValue(),'999999');
  const answer=await page.evaluate(t=>window.__trainerDebug.fmtAnswer(t.answer),fresh);
  await loc(section+' input').fill(answer);await press(section+' input');
 }
 assert.match(await loc(section+' .bs-note').innerText(),/после разбора/);
 assert.equal(await parent(),other);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 // A generator stuck on the current example must not fall through to a duplicate.
 await page.evaluate(()=>{
  history.replaceState=()=>{throw Error('disabled')};
  const api=window.__trainerDebug;
  window.restoreGenerator=api.makePracticeTask;
  api.makePracticeTask=()=>api.state().current;
  const t=api.state().current;
  if(t.kind==='choice')document.querySelector('#practiceAnswer [data-id="'+t.answer+'"]').click();
  else document.querySelector('#practiceAnswer input').value=api.fmtAnswer(t.answer);
  document.querySelector('#checkTask').click();
 });
 const start=page.getByText('Похожая задача для самопроверки',{exact:true});
 await start.press('Enter');
 assert.equal(await loc('.bs-follow').first().locator('.bs-work').count(),0);
 await page.evaluate(()=>{window.__trainerDebug.makePracticeTask=window.restoreGenerator;});
 await page.getByText('Найти другой пример ещё раз',{exact:true}).press('Enter');
 assert.equal(await loc('.bs-follow').first().locator('.bs-work').count(),1);
 assert.equal(await loc('.bs-follow').last().locator('.bs-work').count(),0);
 assert.deepEqual(errors,[]);
 console.log('EIGHT_BANK_OK',id,width,trials.length);
 await page.close();
}
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const id of ids)await Promise.all([320,1280].map(width=>test(browser,id,width)));
  console.log('EIGHT_RETRY_OK');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
