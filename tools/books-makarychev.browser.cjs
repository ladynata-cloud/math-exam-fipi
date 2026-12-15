'use strict';
// Local-only regression checks for the 2024 algebra books and the 2023 workshop.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');
const root = path.resolve(__dirname,'..');
const base = 'https://math.test';
const mime = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json'};
async function local(route) {
 const url = new URL(route.request().url());
 if(url.origin !== base) return route.abort();
 let file = path.resolve(root,'.'+decodeURIComponent(url.pathname));
 if(url.pathname.endsWith('/')) file = path.join(file,'index.html');
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())
  return route.fulfill({status:404,body:''});
 return route.fulfill({path:file,contentType:(mime[path.extname(file)]||'application/octet-stream')+';charset=utf-8'});
}
async function submit(page, value, field='#final-answer'){
 await page.locator(field).fill(value);
 await page.locator(field).press('Enter');
}
async function openNumber(page,grade,n,route){
 const home=base+'/school/makarychev'+grade+'/';
 await page.goto(home);
 await submit(page,String(n),'#exercise-number');
 assert.equal(new URL(page.url()).hash,'#number/'+n);
 const source=page.locator('#number-result a[href="'+route+'"]');
 await source.click();
 await page.locator('details:has(> #notebook) > summary').click();
 await page.locator('#notebook').fill('Здесь проверяю обратной подстановкой');
 await page.locator('.breadcrumb a[href="#number/'+n+'"]').click();
 await page.locator('#exercise-number').waitFor();
 assert.equal(await page.locator('#exercise-number').inputValue(),String(n));
 await page.reload();
 assert(await source.isVisible());
 await source.click();
 await page.locator('#notebook').waitFor();
 assert.match(await page.locator('#notebook').inputValue(),/подстановкой/);
 await page.goBack();
 await source.waitFor();
 assert.equal(await page.locator('#exercise-number').inputValue(),String(n));
 await source.click();
 await page.locator('#notebook').waitFor();
}
async function gradeSevenHints(page){
 await page.goto(base+'/school/makarychev7/');
 // Enter the preceding steps through the live forms. Check the changed hint
 // after one wrong number, then check the separate disclosure of the result.
 const count=await page.evaluate(()=>{
  const checks={
   'p01-t04':[3],'p01-t06':[3],'p07-t05':[1],'p12-t02':[2],'p12-t06':[2],
   'p14-t04':[2],'p14-t06':[1],'p15-t02':[1],'p15-t04':[1],'p16-t04':[1,3],'p17-t06':[2],
   'p19-t04':[2],'p20-t03':[1],'p21-t05':[1],'p22-t05':[2,3],'p23-t02':[1],'p23-t03':[1],'p23-t05':[1],
   'p24-t01':[3],'p24-t02':[1,2],'p24-t04':[3],'p24-t05':[3],'p24-t06':[1,2,3],
   'p31-t04':[2],'p33-t02':[1],'p34-t01':[2],'p34-t03':[2],'p34-t04':[2],'p34-t05':[2],
   'p35-t02':[1],'p35-t03':[2],'p36-t01':[1],'p36-t02':[1],'p36-t03':[1],'p36-t06':[2],
   'p44-t06':[3],'p45-t05':[2]
  };
  let opened=0;
  for(const l of MakarychevCourse.lessons){
   l.tasks.forEach((t,i)=>{
    const numbers=checks[t.id];
    if(!numbers)return;
    history.replaceState(null,'','#lesson/'+l.id+'/'+i);
    MakarychevApp.route();
    document.querySelector('[data-action="guided"]').click();
    for(let k=0;k<Math.max(...numbers);k++){
     const step=t.steps[k];
     const send=v=>{
      const input=document.querySelector('[data-step-input="'+k+'"]');
      input.value=v;
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.form.requestSubmit();
     };
     if(numbers.includes(k+1)){
      send('919');
      if(!document.querySelector('#step-feedback-'+k).textContent)throw Error('Missing feedback '+t.id);
      document.querySelector('[data-action="step-hint"][data-step="'+k+'"]').click();
      const box=document.querySelector('.step:not(.completed) .help');
      if(!box||box.textContent!==step.hint||box.textContent.includes('= '+step.answer))throw Error('Premature result '+t.id);
      document.querySelector('[data-action="reveal"][data-step="'+k+'"]').click();
      if(!document.querySelector('.step:not(.completed)').textContent.includes('Результат шага'))throw Error('Missing explanation '+t.id);
      opened++;
     }
     send(step.answer);
     if(MakarychevApp.getState().tasks[t.id].step!==k+1)throw Error('Blocked '+t.id);
    }
   });
  }
  return opened;
 });
 assert.equal(count,42);
}
async function junior(page){
 const feedback=page.locator('#answer-form .feedback');
 await openNumber(page,7,1084,'#lesson/p43/0');
 await submit(page,'3,−1');
 assert.match(await feedback.textContent(),/два числа/i);
 assert.equal(await page.evaluate(()=>MakarychevApp.getState().tasks['p43-t01'].attempts),0);
 await submit(page,'−1;3');
 assert.match(await feedback.textContent(),/обратном порядке/);
 await page.locator('#final-answer').fill('6/2;−1');
 assert.equal(await feedback.textContent(),'');
 await page.reload();
 assert.equal(await feedback.textContent(),'');
 await page.locator('#final-answer').press('Enter');
 const saved=await page.evaluate(()=>MakarychevApp.getState().tasks['p43-t01']);
 assert(saved.correct&&!saved.independent&&saved.attempts===2);
 assert.equal(saved.learning.firstAnswer.value,'−1;3');
 await page.goto(base+'/school/makarychev7/#lesson/p07/4');
 await page.waitForFunction(()=>MakarychevApp.getState().last.hash==='#lesson/p07/4');
 await submit(page,'−2;;2');
 assert.match(await feedback.textContent(),/запись множества/);
 await submit(page,'2');
 assert.match(await feedback.textContent(),/противоположным/);
 await submit(page,'±2');
 assert(await page.locator('#final-answer').isEditable()===false);
 const legacy=await page.evaluate(()=>{
  const state=MakarychevApp.getState();
  const accepted=value=>{
   state.tasks['p07-t05'].value=value;
   return MakarychevApp.validateState(state).tasks['p07-t05'].correct;
  };
  return [accepted('−2;;2'),accepted('−2;;3')];
 });
 assert.deepEqual(legacy,[true,false]);
 const examples=[[3,142,'купон'],[8,24,'бака'],[10,27,'равных'],[13,7,'Температура'],[16,6,'часов'],[17,60,'минут'],[19,7,'показатель'],[20,6,'ребро'],[22,16,'площадь']];
 for(const [p,v,needle] of examples){
  const id='p'+String(p).padStart(2,'0');
  await page.goto(base+'/school/makarychev7/#lesson/'+id+'/6');
  await page.waitForFunction(k=>MakarychevApp.getState().last.hash==='#lesson/'+k+'/6',id);
  await submit(page,String(v));
  assert((await feedback.textContent()).includes(needle),id);
  await page.locator('[data-action=hint]').click();
  assert((await page.locator('#problem .help').first().textContent()).length>20);
 }
 await openNumber(page,8,532,'#lesson/p21/10');
 await submit(page,'1;2');
 assert.match(await feedback.textContent(),/Один корень подходит.*x = 2.*получается 7/);
 await submit(page,'1;2/2');
 assert.match(await feedback.textContent(),/один и тот же/);
 await page.locator('#final-answer').fill('3/5;1');
 assert.equal(await feedback.textContent(),'');
 await page.locator('#final-answer').press('Enter');
 assert(await page.locator('#final-answer').isEditable()===false);
 await page.goto(base+'/school/makarychev8/#lesson/p01/41');
 await page.waitForFunction(()=>MakarychevApp.getState().last.hash==='#lesson/p01/41');
 await submit(page,'0;;3');
 assert.match(await feedback.textContent(),/пустое место/);
 await submit(page,'0;1');
 assert.match(await feedback.textContent(),/значении 1.*знаменатель/);
 await submit(page,'0');
 assert.match(await feedback.textContent(),/ограничения верны/);
 await page.locator('[data-action=guided]').click();
 const step=page.locator('#step-feedback-0');
 await submit(page,'0;1','[data-step-input="0"]');
 assert.match(await step.textContent(),/значении 1/);
 await page.locator('[data-step-input="0"]').fill('0;3');
 assert.equal(await step.textContent(),'');
 await submit(page,'0;3');
 assert(await page.locator('#final-answer').isEditable()===false);
 await page.goto(base+'/school/makarychev8/#lesson/p01/65');
 await page.waitForFunction(()=>MakarychevApp.getState().last.hash==='#lesson/p01/65');
 await submit(page,'0;−3');
 assert.match(await feedback.textContent(),/Числитель и знаменатель обращаются в нуль/);
 await submit(page,'0');
 assert.equal(await page.locator('#final-answer').isEditable(),false);
 assert(await page.evaluate(()=>MakarychevApp.getState().tasks['p01-ex015-г'].correct));
}
async function ninth(page){
 const workshop=base+'/school/index.html?course=makarychev9#';
 await page.goto(workshop+'m9-check/m9f-price-change');
 const feedback=page.locator('#task-panel .feedback.error');
 await page.locator('#answer').waitFor();
 const data=()=>page.evaluate(()=>{
  const {last}=JSON.parse(localStorage.getItem(WorkshopState.KEY));
  return WorkshopMath.generate(last.skill,last.seed).data;
 });
 const d=await data();
 await submit(page,String(d.price),'#answer');
 assert.match(await feedback.textContent(),/какой суммы/);
 await page.locator('#answer').fill('12/');
 assert.equal(await feedback.count(),0);
 await page.reload();
 await page.locator('#answer').waitFor();
 assert.equal(await feedback.count(),0);
 assert.equal(await page.locator('#answer').inputValue(),'12/');
 await page.goto(workshop+'m9-check/m9f-interval-rational');
 await page.waitForFunction(()=>document.querySelector('.question')?.textContent.includes('≥0'));
 const {lo,hi}=await data();
 await submit(page,'(-inf;'+lo+'] U ['+hi+';inf)','#answer');
 assert.match(await feedback.textContent(),/знаменатель/);
 await submit(page,'(-inf;'+lo+') U ['+hi+';inf)','#answer');
 assert(await page.locator('#answer').isDisabled());
 await page.goto(workshop+'m9-check/m9f-shift-vertex');
 await page.waitForFunction(()=>document.querySelector('.question')?.textContent.includes('вершину'));
 await submit(page,'1,2','#answer');
 assert.match(await feedback.textContent(),/Запись пока не распознана.*Введи 2 числа.*точку с запятой/);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(WorkshopState.KEY)).m9Drafts['m9f-shift-vertex'].attempt),0);
}
async function guided(page){
 const url=base+'/school/index.html?course=makarychev9#lesson/';
 await page.goto(url+'m9f-root-square');
 const ids=await page.evaluate(()=>WorkshopCurriculum.pathById.makarychev9.ids);
 assert.equal(ids.length,93);
 // Use a clean profile: exercise the actual forms, help level, assisted outcome and restore.
 for(const [index,id] of ids.entries()){
  if(index%25===0)console.log('9 grade final hints',index);
  await page.goto(url+id);
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(WorkshopState.KEY))?.last?.skill===k,id);
  const check=await page.evaluate(k=>{
   const t=WorkshopMath.generate(k,0);
   const fmt=x=>Array.isArray(x)?x.map(fmt).join(';'):typeof x==='object'?WorkshopMath.fmt(x):String(x);
   const send=value=>{
    const input=document.querySelector('#answer');
    input.value=value;
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.form.requestSubmit();
   };
   for(const step of t.steps){
    send(fmt(step.answer));
    const next=document.querySelector('[data-cmd=next]');
    if(!next)throw Error(k+' '+step.prompt);
    next.click();
   }
   const btn=document.querySelector('[data-cmd=hint]');
   btn.click();
   const hint=document.querySelector('#help').textContent;
   const answer=t.answerFormat==='m9-pairs'?t.answer.map(p=>'('+fmt(p)+')').join(';'):fmt(t.answer);
   send(answer);
   const rec=JSON.parse(localStorage.getItem(WorkshopState.KEY)).m9Drafts[k];
   return {hint,correct:rec.correct,assisted:rec.assisted,question:document.querySelector('.question').textContent};
  },id);
  assert(check.correct&&check.assisted,id);
  assert.doesNotMatch(check.hint,/undefined|NaN|Все корни и допустимые границы|Ответ этого шага/);
  assert.match(check.hint,/Подсказка 1 из 3/);
  if(id==='m9f-powers'||id==='m9f-scale-ratio')assert.doesNotMatch(check.question,/\^|⁻[0-9]/);
  if(id==='m9f-arithmetic-slice')assert.doesNotMatch(check.question,/a[0-9]/);
  if(id==='m9f-complete-square')assert.match(check.question,/Запиши x²/);
  if(id==='m9f-price-change'){
   assert.match(check.hint,/100%/);
   await page.reload();
   assert.match(await page.locator('#help').textContent(),/100%/);
  }
 }
}
(async()=>{
 const errors=[];
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 try{
  for(const width of [320,1280]){
   const page=await browser.newPage({viewport:{width,height:850}});
   page.setDefaultTimeout(15000);
   await page.route('**/*',local);
   page.on('pageerror',err=>errors.push(err.message));
   if(width===320){
    await page.setViewportSize({width,height:900});
    await page.goto(base+'/school/makarychev8/#lesson/p17/86');
    const launcher=page.locator('#maxexam-public-assistant .launcher');
    await launcher.waitFor();
    for(const font of ['system-ui','"DejaVu Sans",sans-serif']){
     await page.addStyleTag({content:':root{font-family:'+font+'}'});
     const prompt=await page.locator('.prompt').boundingBox();
     const button=await launcher.boundingBox();
     assert(prompt.y+prompt.height<=button.y,'№ 412а: condition fits above the navigator, '+font);
     const links=page.locator('.breadcrumb a');
     assert.equal(await links.count(),3);
     for(const link of await links.all()){
      const box=await link.boundingBox();
      assert(box.x>=0&&box.x+box.width<=width+1&&box.height>=24);
     }
    }
    await page.setViewportSize({width,height:850});
   }
   await junior(page);
   console.log('7+8 grades OK',width);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await ninth(page);
   console.log('9 grade corrections OK',width);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.close();
  }
  const page=await browser.newPage({viewport:{width:390,height:850}});
  await page.route('**/*',local);
  page.on('pageerror',err=>errors.push(err.message));
  await gradeSevenHints(page);
  console.log('42 assisted steps OK');
  await guided(page);
  assert.deepEqual(errors,[]);
  console.log('MAKARYCHEV_BOOKS_OK · numbers, notebook, 42 step hints, 9 semester checks, substitution, corrections, 93 final hints in Chromium');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
