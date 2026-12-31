// Confirm paired observations survive outside the lab, in the same units as the model.
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http');
const {chromium}=require('playwright');
const {handler}=require('./preview.cjs');
const {evidence,ask,renderEvidence,changed}=require('../../ege-profil/masterskaya/evidence.js');
const sample=process.env.EVIDENCE_SHOTS;
function data(){
 const faces=['ABCD','ABB₁A₁','ADD₁A₁'];
 for(let i=0;i<3;i++){
  const item=evidence(14,[4,3,12,i]);
  assert(item.caption.includes(faces[i]));
  assert(item.result.endsWith([12,3,4][i]+'/13'));
 }
 for(let s=-5;s<=5;s+=.5){
  assert.equal(evidence(17,[8,12,5,s,0]).result,'S(MBO) = S(NCO) = 12, S(MNO) = 8');
  assert.equal(evidence(17,[8,12,5,s,1]).result,'PO = OQ = 24/5, PQ = 48/5');
 }
 for(let v=.5;v<10;v+=.5)for(let i=0;i<4;i++){
  const roots=[1,3,7,9].filter(x=>[x<v,x<=v,x>v,x>=v][i]);
  assert(evidence(18,[v,i]).result.includes(roots.length?roots.join(', '):'Корней нет'));
 }
 assert.match(ask(19,[20,6,1,3],[20,6,1,4]),/размер каждого набора/);
 assert.match(ask(19,[9,3,1,3,5],[9,3,1,5,6]),/размер каждого набора/);
 assert.match(ask(19,[6,1,1,3,5],[6,1,2,4,6]),/нет общих/);
 assert.match(ask(19,[6,5,1,2,3,4,5],[6,5,2,3,4,5,6]),/2, 3, 4, 5/);
 assert.match(changed(17,[6,12,5,0,0],[6,12,6,3,0]),/высота, сдвиг/);
 assert.match(changed(18,[7,0],[7,1]),/скобка/);
 assert.match(changed(18,[7,0],[8,2]),/значение a, сторона промежутка/);
 assert.match(changed(19,[6,1,1],[6,1,1,3]),/выбранные числа/);
 // Disjoint clashes (1,2) and (3,4) cannot both be removed with one replacement.
 // Four cards exceed the maximum of three, even with arbitrary replacements.
 const repair=ask(19,[6,1,1,3,5],[6,1,1,2,3,4]);
 assert.match(repair,/Достаточно ли одной замены/);
 assert.match(repair,/уменьшить/);
 assert.match(evidence(19,[20,6,1,3,7,13]).result,/\(1, 7\), \(7, 13\)/);
 for(const v of [[6,'5',8,0],[],[9,2,1,1],[2,6,5,3],null,['<b>'],[7,7],['0',1]]){
  assert.equal(renderEvidence('lab/14',[v,v]),'');
 }
 for(const [n,v] of [[17,[7,12,5,3.3,0]],[18,[7,7]],[19,[9,2,1,1]],[19,[7,2,9]]]){
  assert.equal(renderEvidence('lab/'+n,[v,v]),'');
 }
 console.log('PASS comparison figures, exact lengths, shifts, boundary cases, card clashes and invalid records');
}
async function check(browser,base,width){
 const p=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
 p.setDefaultTimeout(6000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('requestfailed',r=>errors.push(r.url()));
 const go=hash=>p.goto(base+'#'+hash);
 const get=sel=>p.locator(sel);
 const click=sel=>get(sel).first().click();
 const noOverflow=async()=>{
   const over=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   assert(over<2,width+' px overflow '+over);
 };
 try{
 for(const n of [14,17,18,19]){
  await go('lab/'+n);
  await click('.compare-lab summary');
  if(n===14||n===17){
    assert(await get('.capture').isDisabled());
    await click('.gx-show');
  }
  if(n===18){
    const f=get('input[name=roots]');
    await f.fill('1,3;7,9');await f.press('Enter');
    assert.match(await get('[data-nx=notice]').textContent(),/Запятую/);
    await f.fill('1 3 7 9');await f.press('Enter');
  }
  if(n===19){
    await get('[data-nx=n]').selectOption('9');
    await get('[data-nx=d]').selectOption('3');
    for(const i of [1,2,3,7,8,9])await click('[data-card="'+i+'"]');
    await click('[data-nx=keep]');await click('[data-nx=keep]');
    assert.match(await get('[data-nx=result]').innerText(),/Все ли наборы наибольшего размера найдены/);
    assert.doesNotMatch(await get('[data-nx=result]').innerText(),/единственн|найдёшь другой/);
  }
  const draft=get('.compare-lab textarea').first();
  await draft.fill('Думаю, всё останется по-прежнему.');
  await click('.capture');
  assert(await draft.evaluate(e=>e.readOnly));
  assert(await get('.deposit').isHidden());
  const first=await get('.ev-pair figure').first().innerText();
  await click('.to-controls');
  if(n===14)await click('[data-gx-mode="2"]');
  if(n===17)await get('[data-gx-slider=shift]').press('End');
  if(n===18)await click('[data-mode="1"]');
  if(n===19)await click('[data-card="4"]');
  await get('.deposit').waitFor();
  const figures=get('.ev-pair figure');
  assert.equal(await figures.count(),2);
  assert.equal(await figures.first().innerText(),first);
  const second=await figures.last().innerText();
  assert.match(second,{14:/4\/13/,17:/вправо на 5/,18:/1, 3, 7/,19:/Запрет нарушен/}[n]);
  await noOverflow();
  await get('.ev-observation textarea').fill('Объяснение '+n+'\nСтрока <b>без разметки</b>');
  if(sample&&width===1280)await get('.compare-lab').screenshot({path:sample+'/paired-'+n+'.png'});
  await click('.save-panel button');
  await click('.save-panel [role=status] a');
  await get('.entry').first().waitFor();
  await p.reload();
  await get('.entry').first().waitFor();
  const record=get('.entry').first();
  assert.equal(await record.locator('.ev-pair figure').first().innerText(),first);
  assert.equal(await record.locator('.ev-pair figure').last().innerText(),second);
  assert.doesNotMatch(await record.innerText(),/Помощь (до|после) выбора/);
  assert.match(await record.innerText(),/<b>без разметки<\/b>/);
  await noOverflow();
 }
 assert.equal(await get('.entry').count(),4);
 if(sample&&width===1280)await p.pdf({path:sample+'/paired-notes.pdf',format:'A4',printBackground:true});
 await go('review/18/2');await click('.options summary');await get('.choices button').nth(1).click();
 assert.equal(await get('.response').textContent(),'');await click('.verify-opinion');
 assert(await get('.response.success').count());
 await get('.work textarea').fill('Я передумал.');
 assert.equal(await get('.response.success').count(),0);
 assert.equal(await get('.choices [aria-pressed=true]').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS',width,'four changed conditions, predictions, preserved pairs on reload, input and verdict regression');
 }finally{await p.close();}
}
async function helpHistory(browser,base,width){
 const page=await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce'});
 const errors=[];
 page.setDefaultTimeout(8000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 const get=selector=>page.locator(selector);
 const click=selector=>get(selector).first().click();
 const receipt=get('.save-panel [role=status] a');
 const save=async()=>{await click('.save-panel button');await receipt.waitFor();};
 const flash=()=>get('.gx-details').evaluate(el=>{el.open=true;el.open=false;});
 const previous={14:'обоснование угла',17:'',18:'решение уравнения',19:'обоснование максимума, готовый набор'};
 const latest={14:'обоснование угла',17:'разбор трапеции',18:'доказательство для промежутка',19:'разбор обязательных чисел, второй готовый набор'};
 try{
   for(const n of [14,17,18,19]){
     await page.goto(base+'#lab/'+n);
     if(n<=17)await click('.gx-show');
     if(n===14)await flash();
     if(n===18)await click('[data-nx=solve]');
     if(n===19){await click('[data-nx=limit] summary');await click('[data-nx=sample]');}
     await click('.compare-lab summary');
     await get('.compare-lab textarea').first().fill('Догадка '+n);
     await click('.capture');
     if(n===14)await click('[data-gx-mode="2"]');
     if(n===17)await get('[data-gx-slider=shift]').press('End');
     if(n===18)await click('[data-mode="1"]');
     if(n===19)await click('[data-card="1"]');
     await get('.ev-observation textarea').fill('Довод '+n);
     await save();
     // Seeing a proof changes the current note, never the earlier saved copy.
     if(n<=17)await flash();
     if(n===18)await click('[data-nx=proof] summary');
     if(n===19){
       await click('[data-nx=must] summary');
       assert.equal(await receipt.count(),0);
       await click('[data-nx=another]');
     }
     assert.equal(await receipt.count(),0);
     const label='Помощь после выбора первого случая — '+latest[n]+'.';
     assert((await get('.compare-help').innerText()).includes(label));
     await save();
     if(n===17){
       await click('.cancel-pair');
       assert.match(await get('.compare-help').innerText(),/до выбора первого случая — разбор трапеции/);
       await click('a.notebook');
     }else await receipt.click();
     await get('.entry').first().waitFor();
     await page.reload();
     await get('.entry').first().waitFor();
     const pair=get('.entry').filter({hasText:'Догадка '+n});
     assert.equal(await pair.count(),2);
     for(const entry of await pair.all()){
       const first=await entry.locator('.versions section').first().locator('small').textContent();
       if(previous[n])assert.equal(first,'Помощь до выбора первого случая — '+previous[n]+'.');
       else assert.doesNotMatch(first,/Помощь/);
     }
     assert.equal(await pair.filter({hasText:label}).count(),1);
     const download=page.waitForEvent('download');
     await click('#download');
     const raw=fs.readFileSync(await (await download).path(),'utf8');
     const rows=raw.split('———').filter(r=>r.includes('Догадка '+n));
     assert.equal(rows.length,2);
     assert.equal(rows.filter(r=>r.includes(label)).length,1);
     if(previous[n])assert(rows.every(r=>r.includes('Помощь до выбора первого случая — '+previous[n]+'.')));
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'help before and after predictions, quick close, reset, receipts, all four labs, notebook and text export');
 }finally{await page.close();}
}

// Two copies of Р-06 share a notebook, not each other's help history.
async function pageScopedHelp(browser,base){
 const context=await browser.newContext({viewport:{width:390,height:830},reducedMotion:'reduce'});
 const errors=[];
 context.setDefaultTimeout(7000);
 const save=async page=>{
   await page.locator('.save-panel button').click();
   await page.locator('.save-panel [role=status] a').waitFor();
 };
 try{
   const [a,b]=await Promise.all([context.newPage(),context.newPage()]);
   for(const page of [a,b]){
     page.on('pageerror',e=>errors.push(e.message));
     await page.goto(base+'#review/14/2');
     await page.locator('.work textarea').waitFor();
   }
   const own='Двух прямых углов недостаточно для подобия.';
   const guided='Проверю отношение катетов после разбора.';
   await b.locator('.work .model summary').click();
   await b.locator('.work textarea').fill(guided);
   await save(b);
   assert.equal(await a.locator('.work textarea').inputValue(),'');
   assert.equal(await a.locator('.work details[open]').count(),0);
   await a.locator('.work textarea').fill(own);
   await save(a);
   for(const page of [a,b]){
     await page.locator('.save-panel [role=status] a').click();
     await page.locator('.entry').nth(1).waitFor();
     await page.reload();
     await page.locator('.entry').nth(1).waitFor();
     const records=page.locator('.entry');
     assert.equal(await records.count(),2);
     for(const text of [own,guided]){
       const row=records.filter({hasText:text});
       assert.equal(await row.count(),1);
       assert.equal(await row.locator('a[href="#review/14/2"]').count(),1);
       const versions=row.locator('.versions section');
       for(const section of await versions.all())assert.equal(await section.locator('div').first().innerText(),text);
       const before=await versions.first().locator('small').innerText();
       const help=await versions.last().locator('small').innerText();
       if(text===guided){
         assert.match(before,/До записи в этом разборе уже открывались материалы/);
         assert.match(help,/В этом разборе открывались/);
       }else{
         assert.equal(before,'');
         assert.equal(help,'На этой странице помощь не открывалась.');
       }
     }
   }
   // The native toggle event may be coalesced when a hint is closed immediately.
   await b.goto(base+'#repeat/71');
   const hint=b.locator('.help>details').nth(1).locator('summary');
   await hint.evaluate(el=>{el.click();el.click();});
   assert.equal(await b.locator('.help details[open]').count(),0);
   const first='Учту оба положения на расстоянии 12 от начала отсчёта.';
   await b.locator('form textarea').fill(first);
   await save(b);
   await a.locator('.entry').nth(2).waitFor();
   await a.reload();
   const card=a.locator('.entry').filter({hasText:first});
   await card.waitFor();
   assert.equal(await a.locator('.entry').count(),3);
   assert.equal(await card.locator('a[href="#repeat/71"]').count(),1);
   const stages=card.locator('.versions section');
   assert.equal(await stages.first().locator('div').innerText(),first);
   assert.match(await stages.first().locator('small').innerText(),/До записи открывались материалы — Подсказка 1/);
   assert.match(await stages.last().locator('small').innerText(),/Подсказка 1/);
   assert.deepEqual(errors,[]);
   console.log('PASS Р-06 separate help history in two tabs, both saved, К-71 first hint before writing, persisted after reload');
 }finally{await context.close();}
}

(async()=>{
 data();
 const server=http.createServer(handler);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/ege-profil/masterskaya/';
 const browser=await chromium.launch(fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{});
 try{
   await pageScopedHelp(browser,base);
   for(const width of [1280,320])await helpHistory(browser,base,width);
   for(const width of [1280,320,390,768])await check(browser,base,width);
 }
 finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
