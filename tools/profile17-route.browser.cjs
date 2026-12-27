'use strict';
// Integrated route. Only serve files from the tested repository, never a learner's storage.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),origin='http://math.test',part=origin+'/ege-profil/part-two/',map=part+'index.html#fipi/2027/17',oral=origin+'/ege-profil/planimetry-oral/index.html';
const lessons=require('../ege-profil/part-two/content-geometry.js').filter(l=>l.exam===18);
const answer=['13','25','19','35/2','22;50','12','120','100/7','24','49/2','180;420','51/5'];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||process.env.LOCAL_CHROMIUM});
 try{
  const page=await browser.newPage({viewport:{width:320,height:800}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),f=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
   if(url.origin!==origin||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
   return r.fulfill({path:f});
  });
  const $=s=>page.locator(s);
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url());
  const go=async(url,s)=>{await page.goto(url);await $(s).first().waitFor();await fit()};
  const run=fn=>page.evaluate(fn);
  await go(map,'#p17-first');
  const links=await $('.path17 a').evaluateAll(a=>a.map(x=>x.href));
  for(const href of links){
   const f=new URL(href);
   assert.equal(f.origin,origin);assert.ok(fs.existsSync(path.join(root,f.pathname)),href);
  }
  await $('#p17-first').press('Enter');
  await $('#p17-ready [data-choice="0"]').click();
  const first=await $('#p17-ready [role=status]').innerText();
  await $('#p17-ready [data-choice="0"]').click();
  assert.notEqual(await $('#p17-ready [role=status]').innerText(),first);
  for(const [i,[a,b]] of [[1,0],[2,1],[0,2],[1,2],[1,0],[2,0]].entries()){
   if(i)await $('[data-probe="'+i+'"]').click();
   await $('#p17-ready [data-choice="'+a+'"]').press('Enter');
   await $('#p17-ready [data-next]').click();
   await $('#p17-ready [data-choice="'+b+'"]').click();
   await $('#p17-ready [data-again]').waitFor();await fit();
  }
  await page.reload();await $('[data-state="0"]').waitFor();assert.match(await $('[data-state="0"]').innerText(),/с опорой/);
  const mix=await $('#p17-mix').getAttribute('href');
  await $('#p17-mix').click();await $('#proof-draft').waitFor();
  assert.equal(await $('main h1').innerText(),'Самостоятельная задача № 17');
  assert.equal(await $('.pp17').count(),0);
  await $('#p17-idea').fill('Сохранить отдельно');
  await $('#proof-draft').fill('Независимый первый довод');
  await $('#proof-draft').blur();
  await page.waitForFunction(()=>Object.values(localStorage).some(x=>x.includes('Независимый первый довод')));
  await page.reload();await $('#proof-draft').waitFor();assert.equal(await $('#proof-draft').inputValue(),'Независимый первый довод');
  assert.equal(await $('#p17-idea').inputValue(),'Сохранить отдельно');
  await $('.proof-criteria summary').click();
  assert.ok(await $('#p17-idea').evaluate(x=>x.readOnly));
  await page.waitForFunction(()=>Object.values(localStorage).some(x=>x.includes('Независимый первый довод')&&JSON.parse(x).helped));
  await go(map,'#p17-mix');
  assert.notEqual(await $('#p17-mix').getAttribute('href'),mix);
  for(const l of lessons){
   const t=l.tasks[0];
   await go(part+'index.html#task/'+t.id+'/guided','.pp17');
   for(let j=0;j<t.final.length;j++)await $('#final-'+j).fill(String(t.final[j].answers[0]));
   const index=t.final.length-1,box=$('#final-'+index);
   const send=async v=>{
    const previous=await $('#feedback').innerText();
    await box.fill(v);await page.locator('#final-form button').click();
    await page.waitForFunction(p=>{const el=document.querySelector('#feedback');return el&&!el.hidden&&el.innerText!==p},previous);
    await $('#feedback').waitFor();return $('#feedback').innerText();
   };
   const value=l===lessons[0]?'9':'987654';
   const hint=await send(value);assert.ok(hint);
   assert.match(await send(value),/Разберём иначе/);
   if(l===lessons[0]){
    assert.match(hint,/один размер/);assert.match(await send('24'),/всего ABC/);
   }
   await $('#step-answer').fill('987654');await $('#step-answer').press('Enter');
   await $('#step-form #feedback').waitFor();
   await $('#step-answer').press('Enter');await page.waitForFunction(()=>document.querySelector('#step-form #feedback')?.innerText.includes('Разберём иначе'));
   await fit();
   await box.fill(String(t.final[index].answers[0]));await $('#final-form button').click();
   await $('#completion').waitFor();assert.match(await $('#completion').innerText(),/пункт а/);
   await go(map,'#p17-first');
  }
  await $('.path17 details').last().locator('summary').click();
  const [file]=await Promise.all([page.waitForEvent('download'),$('#p17-report').click()]);
  const report=fs.readFileSync(await file.path(),'utf8');
  assert.match(report,/Независимый первый довод/);assert.match(report,/Сохранить отдельно/);
  for(const width of [320,768,1280]){
   await page.setViewportSize({width,height:800});
   for(const l of lessons){
    await go(part+'index.html#lesson/'+l.id,'.path17');
    await go(part+'index.html#task/'+l.tasks[0].id+'/guided','.pp17');
    await go(part+'index.html#task/'+l.tasks[4].id+'/independent','#proof-draft');
    assert.equal(await $('main h1').innerText(),'Самостоятельная задача № 17');
    assert.ok(!(await $('main').innerText()).includes(l.title));
   }
   await go(map,'#p17-first');
   for(let j=1;j<=12;j++){
    await go(part+'plane-exam.html#'+j,'#numbers a[aria-current="page"][href="#'+j+'"]');
    if(width===320){
     await $('#result').fill(answer[j-1]);await $('#check').click();await $('#feedback .ok').waitFor();
     assert.equal(await $('#grader').isVisible(),false);
    }
    await fit();
   }
  }
  for(const h of ['mixed','gordin','G-5','G-8','blind','review','exam','bridge','arguments','facts','transfer']){
   await go(oral+'#'+h,'main');
   await page.waitForFunction(h=>h==='mixed'?!!document.querySelector('#trDesk'):!!document.querySelector('main')?.innerText.trim(),h);
   await fit();
  }
  const transfer=await run(()=>{
   let moves=0;
   for(const c of transfers){
    trOpen(c.sourceId);
    if(c.answer){
     $('trNumber').value='-876543';trCheckInput();
     if(tw.ok||!tw.firstWrong)throw Error(c.sourceId);
     $('trNumber').value=String(c.answer);trCheckInput();
     if(!tw.ok)throw Error('answer '+c.sourceId);
    }else trHint();
    if($('trHint').textContent!==c.hint)throw Error('hint '+c.sourceId);
    if(c.sourceId==='G-7'){
     if(!$('trBound'))throw Error('missing boundary check');
     trBoundary(1);if(tw.boundary)throw Error('wrong reason');trBoundary(2);
    }
    for(let i=0;i<c.steps.length;i++){
     trAdvance();moves++;
     if(trProof(c)&&tw.step===trPart(c))trAssess(true);
    }
    if(!tw.result)trFinish(true);
    if(!trDone(c)||!trRetry(c))throw Error('follow-up '+c.sourceId);
   }
   trOpen('G-7');$('trNumber').value='100';trCheckInput();trAdvance();
   if(tw.step!==0)throw Error('answer without reason');
   trBoundary(2);
   for(let i=0;i<tc.steps.length;i++){trAdvance();if(tw.step===trPart(tc))trAssess(true)}
   trFinish(true);
   return [transfers.length,moves,tw.result];
  });
  assert.deepEqual(transfer,[89,387,'Повтор без подсказки']);
  assert.deepEqual(errors,[]);
  console.log('PROFILE17_PROOF_OK',transfer);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
