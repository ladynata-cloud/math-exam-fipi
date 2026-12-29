'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=process.cwd(), origin='https://mathexam.space',app='/trainers/oge-basics/decimal-add-subtract.html';
async function start(b,width){
 const context=await b.newContext({viewport:{width,height:800},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
 await context.route('**/*',r=>{
  const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
  if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.abort();
  return r.fulfill({path:file});
 });
 page.setDefaultTimeout(5000);
 page.on('pageerror',err=>errors.push(err.message));
 const get=s=>page.locator(s),press=s=>get(s).press('Enter');
 await page.goto(origin+app);
 const ready=async()=>get('.bh-toggle').waitFor();
 await ready();
 const reload=async()=>{await page.reload();await ready();};
 const submit=async(s,value)=>{await get(s).fill(value);await press(s);};
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mathExamBasics.decimal-add-subtract.v1')));
 const input='#practiceAnswer input';
 return {page,get,press,submit,state,reload,input,errors};
}
async function run(b,width){
 const {get,page,press,input,submit,reload,state,errors}=await start(b,width);
 const extra='#dcExtraValue',message='#dcExtra [role=status]';
 const score=async()=>{const s=await state();return [s.independent,s.supported,s.reviewed,s.best,s.practiceBySkill];};
 const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
   [...document.querySelectorAll('#dcExtra input,#dcExtra button,#dcExtra [role=status]')].filter(e=>e.getClientRects().length).every(e=>{
    const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+1;
   })),width+' overflow');
 const rows=[[240,135,370,214],[582,130,764,240],[485,276,397,285],[520,137,730,258],[600,245,800,367],[750,286,640,275],[175,240,285,340]];
 const number=n=>String(n/100).replace('.',',');
 const values=s=>s.match(/\d+(?:,\d+)?/g).map(v=>Math.round(Number(v.replace(',','.'))*100));
 try{
  for(const [i,[a,c,x,y]] of rows.entries()){
   const add=[0,2,6].includes(i),total=add?a+c:a-c,alternate=add?x+y:x-y;
   assert.notEqual(total,alternate);
   assert.deepEqual(values(await get('#practicePrompt').innerText()),[a,c]);
   await submit(input,i===0?'3,39':number(total+1));
   const wrong=await get('#practiceFeedback').innerText();
   assert(wrong.length>20);
   await reload();
   assert.equal(await get('#practiceFeedback').innerText(),wrong);
   assert.equal((await state()).pending.attempts,1);
   if(i===0){
    assert.match(await get('#practiceFeedback [role=img]').getAttribute('aria-label'),/столбцов/);
    await get(input).fill('3,');await reload();
    assert.equal(await get(input).inputValue(),'3,');
    assert.equal(await get('#practiceFeedback').innerText(),'');
   }
   await press('.bh-toggle');
   await get('#hintStack [data-h="1"]').waitFor();
   if(i===1){
    await press('#solutionBtn');
    assert.equal((await state()).reviewed,1);
    await reload();
    assert.match(await get('#practiceFeedback').innerText(),/Разбор просмотрен/);
    assert.equal((await state()).reviewed,1);
    assert.equal(await get(extra).count(),0);
   }else{
    await reload();
    assert((await state()).pending.help>0);
    await submit(input,number(total));
   }
   const before=await score();
   assert.equal(before[0],0);
   await press('#dcTry');
   assert.deepEqual(values(await get('#dcExtraQuestion').innerText()),[x,y]);
   await get(extra).fill('2,');await reload();
   assert.equal(await get(extra).inputValue(),'2,');
   assert.equal(await get(message).innerText(),'');
   await submit(extra,'1/0');
   assert.match(await get(message).innerText(),/Знаменатель/);
   assert(await get('#dcExtraExplain').isHidden());
   if(i!==2){
    await submit(extra,number(total));
    const note=await get(message).innerText();
    assert(note.length>20);
    assert(!note.includes(number(alternate)),note);
    await reload();
    assert.equal(await get(message).innerText(),note);
    await fit();
    await get(extra).fill('1,');await reload();
    assert.equal(await get(message).innerText(),'');
   }
   if(i===4)await press('#dcExtraExplain');
   else await submit(extra,alternate+'/100');
   await reload();
   assert(await get(extra).isDisabled());
   assert.match(await get(message).innerText(),i===2?/с первой попытки/:i===4?/Разбор открыт/:/Ошибка исправлена/);
   assert.deepEqual(await score(),before);
   await fit();
   await press('#nextTask');await reload();
   assert.equal(await get(extra).count(),0);
   assert.deepEqual(await score(),before);
  }
  assert.deepEqual(errors,[]);
  console.log('DECIMAL_RETURN_OK',width,rows.length);
 }finally{await page.context().close();}
}
async function boundaries(b){
 const {get,page,press,input,submit,reload,state,errors}=await start(b,320);
 const key='mathExamBasics.decimal-add-subtract.v1';
 try{
  await get(input).fill('3,');
  await page.evaluate(key=>{
   const old=JSON.parse(localStorage.getItem(key));
   delete old.pending.checked;
   localStorage.setItem(key,JSON.stringify(old));
   localStorage.setItem(key+'.similar.v1','{');
  },key);
  await reload();
  assert.equal(await get(input).inputValue(),'3,');
  assert.equal(await get('#practiceFeedback').innerText(),'');
  await submit(input,'3,75');
  await press('#dcTry');
  const stale=await page.context().newPage();
  await stale.goto(origin+app);
  await stale.locator('#dcExtraValue').waitFor();
  await submit('#dcExtraValue','1');
  await press('#dcExtraExplain');
  await stale.locator('#dcExtraValue').fill('5,8');
  assert(await stale.locator('#dcExtraValue').isDisabled());
  assert.match(await stale.locator('#dcExtra [role=status]').innerText(),/Разбор открыт/);
  await stale.close();
  await reload();
  assert.match(await get('#dcExtra [role=status]').innerText(),/Разбор открыт/);
  assert.equal((await state()).independent,1);
  await press('#nextTask');
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError');};});
  await submit(input,'4,52');
  await press('#dcTry');
  await submit('#dcExtraValue','5,24');
  assert.match(await get('#dcExtra [role=status]').innerText(),/первой попытки/);
  assert.deepEqual(errors,[]);
  console.log('DECIMAL_BOUNDARIES_OK');
 }finally{await page.context().close();}
}
(async()=>{let b=await chromium.launch();
try{await boundaries(b);for(const width of [320,390,1280])await run(b,width);}
finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
