'use strict';
// Local, disposable teacher/student integration test. Use only with a local server.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fixture=process.argv.includes('--fixture');
const site='http://127.0.0.1:31011',server='http://127.0.0.1:31010';
const trainer=fixture?'vilenkin5-35':'lesson-lab',adapter=fixture?'Vilenkin35Board':'LessonLabBoard';
const f=p=>p.frameLocator('#trainerFrame');
const state=p=>p.evaluate(key=>document.querySelector('#trainerFrame').contentWindow[key].getState(),adapter);
const click=(p,key)=>f(p).locator(key).click();
const same=async(src,dest)=>{
 const current=await state(src);
 try {
   await dest.waitForFunction(({key,current})=>{
     const frame=document.querySelector('#trainerFrame');
     const v=frame.contentWindow?.[key]?.getState();
     return JSON.stringify(v)===JSON.stringify(current);
   },{key:adapter,current});
 }catch(e){
   console.warn('wanted:',JSON.stringify(current).slice(0,500));
   console.warn('actual:',JSON.stringify(await state(dest)).slice(0,500));
   throw e
 }
 const x=await state(dest);assert.deepEqual(x,current);return x;
};
const isReady=async p=>{
 await p.locator('#mirrorStatus[data-mirror-status="connected"]').waitFor({state:'attached'});
 await p.waitForFunction(key=>document.querySelector('#trainerFrame').contentWindow?.[key]?.getState(),adapter);
};
async function test(browser,unit,carry){
 const pages=[],errors=[];
 async function open(url,student=false){
   assert.equal(new URL(url).origin,site);
   const page=await browser.newPage({viewport:{width:student?1080:1366,height:930}});
   pages.push(page);page.setDefaultTimeout(5800);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>[site,server].includes(new URL(r.request().url()).origin)?r.continue():r.abort());
   await page.goto(url,{waitUntil:'domcontentloaded'});
   return page;
 }
 const url=new URL(site+'/trainers/trainer-board.html');
 url.searchParams.set('trainer','/trainers/'+trainer+'.html?unit='+(!carry&&unit==='sections'?'pyth':unit));
 url.searchParams.set('server',server);
 try{
   const t=await open(url.toString());
   await t.waitForFunction(key=>document.querySelector('#trainerFrame').contentWindow?.[key]?.getState(),adapter);
   if(!fixture){
     if(!carry&&unit==='sections'){
       await f(t).locator('#unit').selectOption('sections');
       await click(t,'#help');
       await t.locator('#openedTrainerTitle').filter({hasText:'сечени'}).waitFor();
     }
     assert.equal((await state(t)).unit,unit);
     if(carry) await click(t,'#help');
   }
   const before=await state(t);
   await t.locator('#openShare').click();
   await t.locator(carry?'#continueRoom':'#createRoom').click();
   await isReady(t);
   if(carry)assert.deepEqual(await state(t),before,'prepared task and progress');
   const invite=await t.locator('#studentLink').inputValue();
   assert.equal(new URL(invite).searchParams.get('server'),server);
   await t.keyboard.press('Escape');
   const s=await open(invite,true);await isReady(s);
   const initial=await same(t,s);
   if(!fixture){assert.equal(initial.unit,unit);assert.equal(initial.hint,carry)}
   assert.equal(await s.locator('#trainerFrame').evaluate(el=>el.inert),true);
   if(fixture)await f(t).locator('#edit').press('End');
   else await click(t,'#help');
   const second=await same(t,s);
   assert.notDeepEqual(initial,second);
   await t.locator('#boardControlToggle').click();
   await s.waitForFunction(()=>!document.querySelector('#trainerFrame').inert);
   assert.equal(await t.locator('#trainerFrame').evaluate(el=>el.inert),true);
   if(fixture)await f(s).locator('#edit').press('ArrowLeft');
   else await click(s,'#help');
   assert.notDeepEqual(await same(s,t),second);
   if(!fixture)await actions(unit,t,s);
   await s.locator('#releaseControl').click();
   await t.waitForFunction(()=>!document.querySelector('#trainerFrame').inert);
   await same(s,t);
   if(fixture)await f(t).locator('#edit').press('ArrowLeft');
   else await f(t).locator('#task').selectOption('1');
   await same(t,s);
   await s.reload({waitUntil:'domcontentloaded'});
   await isReady(s);
   await same(t,s);
   if(unit==='college'){
     await click(t,'[data-exam="11"]');
     for(const p of [t,s]){
       await p.waitForFunction(()=>document.querySelector('#trainerFrame').contentWindow?.CollegeExamBoard?.getState().index===10);
       await p.locator('#mirrorStatus[data-mirror-status="connected"]').waitFor({state:'attached'});
     }
     await f(t).locator('[data-edit=number]').fill('2');
     await f(t).locator('#checkStep').click();
     await f(s).locator('#stepFeedback .ok').or(f(s).locator('#stepFeedback').filter({hasText:'Верно'})).first().waitFor();
     console.log('PASS same room transfer to #11, first correct answer visible to student');
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',unit,carry?'prepared':'fresh','teacher + student, handoff both ways, state, reload');
 }catch(e){
   for(const p of pages)console.error(await p.evaluate(()=>[document.querySelector('#mirrorStatus')?.textContent,document.querySelector('#shareStatus')?.textContent,document.querySelector('#trainerFrame')?.contentDocument?.body?.innerText?.slice(0,200)]).catch(()=>null));
   console.error(errors);throw e;
 }finally{for(const p of pages.reverse())await p.close()}
}
async function actions(unit,t,s){
 const act=async(selector,verify={})=>{
  const before=await state(s);
  await click(s,selector);
  const current=await same(s,t);assert.notDeepEqual(current,before,selector);
  for(const [field,value] of Object.entries(verify))assert.deepEqual(current[field],value,selector);
 };
 if(unit==='atansections'){
    await act('[data-choice="1"]',{result:-1});
    await act('[data-choice="0"]',{result:1});
    await act('#forward',{k:1});
    await act('[data-choice="0"]',{result:1});
    await act('#forward',{k:2});
    await act('[data-choice="1"]',{result:1});
    await act('#forward',{k:3});
    for(const [i,p] of [...'QPNM'].entries()){
      await act('svg [data-pick="'+p+'"]',{sel:[...'QPNM'.slice(0,i+1)],result:i===3?1:0});
    }
    await act('#numberList',{ref:true});
    await act('[data-problem="4"]',{task:4,k:0});
    await f(s).locator('#chapter').selectOption({index:1});
    assert.equal((await same(s,t)).task,6);
    await f(s).locator('#task').selectOption('8');
    assert.equal((await same(s,t)).task,8);
    for(let i=0;i<2;i++){
      await f(s).getByRole('button',{name:i?/PK ∥ AC/:/MN = 5 см/}).first().click();
      assert.equal((await same(s,t)).result,1);
      await act('#forward',{k:i+1});
    }
    await f(s).locator('#answer').fill('22');
    assert.equal((await same(s,t)).draft,'22');
    await act('#check',{result:1});
 }else if(unit==='pyth'){
    await act('[data-pick="8"]',{result:1});
    await act('#forward',{k:1});
    await act('[data-pick="6"]',{result:1});
    await act('#forward',{k:2});
    await act('[data-pick="A"]',{sel:['A']});
    await act('[data-pick="B"]',{result:1});
 }else if(unit==='quad'){
    await act('[data-choice="0"]',{result:-1});
    await act('[data-choice="1"]',{result:1});
    await act('#forward',{k:1});
    if(await f(s).locator('[data-choice]').count()){
      await f(s).getByRole('button',{name:'Выразить x²',exact:true}).click();
      assert.equal((await same(s,t)).result,1);
      await act('#forward',{k:2});
    }
    await f(s).locator('#answer').fill('2');
    assert.equal((await same(s,t)).draft,'2');
    await f(s).locator('#answer').fill('25');
    await f(s).locator('#answer').press('Enter');
    assert.equal((await same(s,t)).result,1);
 }else if(unit==='sections'){
    await act('[data-choice="1"]',{result:1});
    await act('#forward',{k:1});
    await act('[data-pick="M"]',{sel:['M']});
    await act('[data-pick="N"]',{result:1});
 }else if(unit==='college'){
    for(const number of ['1','4']){
      await f(s).locator('#answer').fill(number);
      await act('#check',{result:1});
      await act('#forward');
    }
    await act('[data-pick="Б"]',{result:1});
    await f(s).locator('#task').selectOption('2');
    assert.equal((await same(s,t)).task,2);
    await act('[data-ticket="18"]',{task:20,k:0});
    await act('[data-choice="2"]',{result:1});
    await act('#forward',{k:1});
    await f(s).locator('#answer').fill('−2');
    assert.equal((await same(s,t)).draft,'−2');
    await act('#check',{result:1});
    await act('[data-ticket="22"]',{task:24,k:0});
    await act('[data-choice="0"]',{result:-1});
    await act('#help',{hint:true});
    await act('[data-choice="2"]',{result:1});
    await act('[data-ticket="24"]',{task:26,k:0});
    await act('[data-choice="1"]',{result:1});
 }
}
(async()=>{
 const registryResponse=await fetch(server+'/api/trainer-registry',{headers:{Origin:'https://mathexam.space'}});
 assert.equal(registryResponse.status,200);assert.equal(registryResponse.headers.get('cache-control'),'no-store');
 assert.equal(registryResponse.headers.get('access-control-allow-origin'),'https://mathexam.space');
 const registry=await registryResponse.json(),health=await (await fetch(server+'/health')).json();
 assert.equal(registry.digest,health.registryDigest);assert.equal(health.registryLoaded,true);
 assert.ok(registry.trainers.find(row=>row.trainerId===trainer));
 console.log(registry.trainers.length,'mirror entries, digest OK, CORS and no-store OK');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const requested=process.argv[2];
  if(fixture)await test(browser,'fixture',false);
  else if(requested)await test(browser,requested,!!process.argv[3]);
  else for(const [i,unit]of ['pyth','quad','sections','college','atansections','atansections'].entries())await test(browser,unit,i%2===1);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
