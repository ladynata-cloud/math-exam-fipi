'use strict';
// Once a pupil begins an argument, do not save it against a later experiment.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const {chromium}=require('playwright');
const {handler}=require('./preview.cjs');
const server=http.createServer(handler);
const cases=[
 {n:14,first:[4,3,12,0],second:[4,3,12,2],other:[4,3,12,1],
  claim:'Для грани ADD₁A₁ синус равен 4/13.',match:/4\/13/,changed:/3\/13/},
 {n:17,first:[8,12,5,-1,0],second:[8,12,5,5,0],other:[8,12,5,-5,0],
  claim:'При сдвиге вправо на 5 обе площади равны 12.',match:/вправо на 5/,changed:/влево на 5/},
 {n:18,first:[7,0],second:[7,1],other:[7,2],
  claim:'На [0; 7] ровно три корня — 1, 3, 7.',match:/1, 3, 7/,changed:/Входят 9/},
 {n:19,first:[14,4,1,2],second:[14,4,1,3],other:[14,4,1,3,5],
  claim:'В наборе 1 и 3 нет запрещённой пары.',match:/1, 3\. Запрещённых пар нет/,changed:/Запрет нарушен/}
];

async function singleAndForecast(browser,url){
 const page=await browser.newPage({viewport:{width:390,height:850},hasTouch:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(7500);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
   if(r.request().url().startsWith(new URL(url).origin+'/'))return r.continue();
   errors.push('External request '+r.request().url());return r.abort();
 });
 const el=sel=>page.locator(sel),click=sel=>el(sel).first().click();
 async function reopen(claim){
   await click('.save-panel button');
   await click('.save-panel [role=status] a');
   const row=el('.entry').filter({hasText:claim});
   await row.waitFor();await page.reload();await row.waitFor();
   assert.equal(await row.count(),1);
   return row;
 }
 try{
   // The only maximum set for (9,3) contains both ends of all three rows.
   await page.goto(url+'#lab/19');
   await el('[data-nx=n]').selectOption('9');
   await el('[data-nx=d]').selectOption('3');
   for(const i of [1,2,3,7,8,9])await click('[data-card="'+i+'"]');
   await click('details[data-nx=trap] > summary');
   await click('.compare-lab > summary');await click('.capture');
   await click('[data-nx=trap-proof] > summary');
   await click('button.single-case');
   const one='В каждом ряду из трёх чисел нужны оба крайних, иначе шесть не набрать.';
   await el('.ev-observation textarea').fill(one);
   await click('[data-card="4"]');
   const single=await reopen(one);
   const saved=single.locator('.ev-pair figure');
   assert.equal(await saved.count(),1);
   assert.match(await saved.innerText(),/1, 2, 3, 7, 8, 9/);
   assert.doesNotMatch(await saved.innerText(),/Запрет нарушен/);
   const labels=single.locator('.versions section small');
   assert.match(await labels.first().innerText(),/до выбора первого случая — пример с общим числом/);
   assert.match(await labels.last().innerText(),/после выбора первого случая — разбор примера с общим числом/);
   console.log('PASS one fixed maximum, distinct question and solution events, preserved after adding a conflicting card');

   // [0; 7] contains three roots, [0; 7) contains two. A later correct
   // prediction must not replace the initial guess of four in the record.
   await page.goto(url+'#lab/18');
   const roots=el('[name=roots]');
   await roots.fill('1 3 7 9');await roots.press('Enter');
   await click('[data-guess="4"]');await click('[data-nx=swap]');
   assert.match(await el('[data-nx=reaction]').innerText(),/4 корня.*3 корня/);
   await click('.compare-lab > summary');await click('.capture');
   await click('[data-guess="2"]');await click('[data-nx=swap]');
   assert.match(await el('[data-nx=reaction]').innerText(),/2 корня.*Верно/);
   const two='При переходе к открытой границе корень 7 исключается.';
   await el('.ev-observation textarea').fill(two);
   const pair=await reopen(two);
   assert.equal(await pair.locator('.ev-pair figure').count(),2);
   const download=page.waitForEvent('download');
   await click('#download');
   const txt=fs.readFileSync(await (await download).path(),'utf8');
   const transfer=txt.split('———').find(s=>s.includes(two));
   assert(transfer);
   for(const text of [await pair.innerText(),transfer]){
     const summary='Сверок прогноза — 2. Первая сверка для [0; 7] — прогноз 4, на прямой 3. '+
       'Последняя сверка для [0; 7) — прогноз 2, на прямой 2.';
     assert(text.includes(summary),'Incorrect forecast history: '+text);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS first wrong forecast, second correct forecast, notebook reload and text download');
 }finally{await page.close();}
}

async function run(browser,url,collapsed){
 const width=collapsed?390:1280;
 const page=await browser.newPage({viewport:{width,height:880},hasTouch:collapsed,reducedMotion:'reduce'});
 const errors=[];
 page.setDefaultTimeout(7500);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
 await page.route('**/*',r=>{
   if(r.request().url().startsWith(new URL(url).origin+'/'))return r.continue();
   errors.push('External request '+r.request().url());return r.abort();
 });
 const el=s=>page.locator(s),click=s=>el(s).first().click();
 const toggle=()=>click('.compare-lab > summary');
 const draft=el('.ev-observation textarea'),prediction=el('.compare-lab textarea').first();
 const figures=el('.ev-pair figure'),prompt=el('.ev-observation .prompt');
 const drift=el('.pair-drift'),replace=el('.replace-second');
 const card=x=>click('[data-card="'+x+'"]');
 const saved=route=>page.evaluate(id=>Object.keys(localStorage)
   .filter(k=>k.startsWith('mathExam.studio.1.note.'))
   .map(k=>JSON.parse(localStorage.getItem(k))).filter(x=>x.id===id),route);
 async function swap(accept){
   let dialogType;
   page.once('dialog',async d=>{
     dialogType=d.type();
     if(accept)await d.accept();else await d.dismiss();
   });
   await replace.click();
   assert.equal(dialogType,'confirm','Replacing written work must require a confirmation');
 }
 try{
  for(const {n,first,second,other,claim,match,changed} of cases){
   const route='lab/'+n;
   await page.goto(url+'#'+route);
   if(n<=17)await click('.gx-show');
   if(n===18){
     await el('[name=roots]').fill('1 3 7 9');
     await el('[name=roots]').press('Enter');
   }
   if(n===19){await card(1);await card(2);}
   await toggle();
   const guess='Проверю второй случай № '+n;
   await prediction.fill(guess);await click('.capture');
   if(n===14)await click('[data-gx-mode="2"]');
   if(n===17)await el('[data-gx-slider=shift]').press('End');
   if(n===18)await click('[data-mode="1"]');
   if(n===19){await card(2);await card(3);}
   await draft.waitFor();
   const pair=await figures.allInnerTexts(),question=await prompt.innerText();
   assert.equal(pair.length,2);
   assert.match(pair[1],match);
   await draft.fill(claim);
   const checkPair=async()=>{
     assert.deepEqual(await figures.allInnerTexts(),pair,route+' changed the illustrations');
     assert.equal(await prompt.innerText(),question,route+' changed the question');
     assert.equal(await prediction.inputValue(),guess);
     assert.equal(await draft.inputValue(),claim);
   };
   if(n===14){
     await el('[data-gx-slider=yaw]').press('End');
     assert(await drift.isHidden(),'Rotating the camera does not change the problem');
     await checkPair();
   }
   async function change(away){
     if(collapsed)await toggle();
     if(n===14)await click('[data-gx-mode="'+(away?1:2)+'"]');
     if(n===17)await el('[data-gx-slider=shift]').press(away?'Home':'End');
     if(n===18)await click('[data-mode="'+(away?2:1)+'"]');
     if(n===19)await card(5);
     if(collapsed)await toggle();
     await drift.waitFor({state:away?'visible':'hidden'});
     await checkPair();
   }
   await change(true);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await swap(false);await checkPair();assert(await drift.isVisible());
   await change(false);await change(true);
   assert.deepEqual(await saved(route),[]);
   await click(collapsed?'.save-before':'.save-panel button');await el('.save-panel [role=status] a').waitFor();
   const rows=await saved(route);
   assert.equal(rows.length,1);
   assert.deepEqual(rows[0].samples,[first,second]);
   assert.equal(rows[0].draft,claim);
   assert.equal(rows[0].first,guess);
   assert(rows[0].problem.includes(question));
   await swap(true);
   assert(await drift.isHidden());
   assert.equal(await prediction.inputValue(),guess);
   assert.equal(await draft.inputValue(),'');
   assert.equal(await figures.first().innerText(),pair[0]);
   assert.match(await figures.last().innerText(),changed);
   assert.deepEqual(await saved(route),rows,'Replacing a comparison must leave the saved copy intact');
   await draft.fill('Пример после замены № '+n);
   await click('.save-panel button');await click('.save-panel [role=status] a');
   await el('.entry').first().waitFor();await page.reload();
   const original=el('.entry').filter({hasText:claim});
   await original.waitFor();
   assert.deepEqual(await original.locator('.ev-pair figure').allInnerTexts(),pair);
   assert((await original.innerText()).includes(question));
   const both=await saved(route);
   assert.equal(both.length,2);
   assert.deepEqual(both.find(x=>x.draft===claim),rows[0]);
   assert.deepEqual(both.find(x=>x.draft!==claim).samples,[first,other]);
   console.log('PASS',route,width,collapsed?'closed':'open','question, preserved pair, restore, cancel, replace, two saved copies');
  }
  // No text is needed to pin the second picture explicitly or to give
  // an oral argument. Returning to the first case must not duplicate it.
  await page.goto(url+'#lab/18');
  const roots=el('[name=roots]');
  await roots.fill('1 3 7 9');await roots.press('Enter');
  await toggle();
  assert.equal(await prediction.inputValue(),'Проверю второй случай № 18');
  assert.equal(await draft.inputValue(),'Пример после замены № 18');
  assert.equal(await figures.count(),2);
  page.once('dialog',dialog=>dialog.accept());
  await click('.cancel-pair');
  await click('.capture');await click('[data-mode="1"]');
  if(collapsed)await click('.pin-second');
  else await el('.oral-lab input').check();
  const pinned=await figures.allInnerTexts();
  assert.equal(pinned.length,2);
  await click('[data-mode="0"]');
  await drift.waitFor();
  assert(await replace.isHidden());
  assert.deepEqual(await figures.allInnerTexts(),pinned);
  await click('[data-nx=reset]');
  await roots.waitFor();
  assert(await replace.isHidden());
  assert.deepEqual(await figures.allInnerTexts(),pinned);
  if(collapsed)await draft.fill('После явного закрепления.');
  await click('.save-panel button');await el('.save-panel [role=status] a').waitFor();
  const all=await saved('lab/18');
  assert.equal(all.length,3);
  const extra=all.find(r=>collapsed?r.draft==='После явного закрепления.':r.oral);
  assert.deepEqual(extra.samples,[[7,0],[7,1]]);
  assert.equal(extra.oral,!collapsed);
  console.log('PASS',width,collapsed?'button pin':'oral pin','first case restored, experiment reset, pair retained');
  assert.deepEqual(errors,[]);
 }finally{await page.close();}
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/ege-profil/masterskaya/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 try{
   await singleAndForecast(browser,url);
   for(const hidden of [false,true])await run(browser,url,hidden);
 }
 finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
