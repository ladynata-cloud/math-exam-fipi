'use strict';
// Part of the existing profile-active suite. No network or student data.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const {sources,bank,asText,expected,D,fullCourse,selection}=require('./profile-transfer.test.cjs');
for(const source of sources)require('./profile-'+source+'-transfer.test.cjs');
const base='http://localhost',start=base+'/ege-profil/start/';
const dialog='[data-profile-practice] dialog[open]';
const key='mathexam.profileStart2027.v1';
const read=page=>page.evaluate(k=>JSON.parse(localStorage[k]),key);
const viewport={width:320,height:640};
async function run(check){
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7500);
  await page.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!==base)return r.abort();
   const file='.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':'');
   if(file.includes('..')||!fs.existsSync(file))return r.fulfill({status:404,body:''});
   return r.fulfill({path:file});
  });
  await check(page);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
test('320 px · весь новый банк через меню каждого номера, диагностические ответы и шаги',async()=>{
 await run(async page=>{
  const d=page.locator(dialog);
  let count=0,steps=0;
  for(let n=1;n<=12;n++){
   const route='#fipi/2027/'+n;
   await page.goto(start+route,{waitUntil:'domcontentloaded'});
   await page.locator('[data-rehearse="'+n+'"]').first().press('Enter');
   await d.waitFor();
   const menu=d.locator('select');
   const choices=selection(route);
   assert.deepEqual(await menu.locator('option').evaluateAll(opts=>opts.map(o=>o.value)),choices);
   for(const name of choices.filter(k=>Object.hasOwn(bank,k))){
    await menu.selectOption(name);
    await d.getByText(bank[name](0).prompt,{exact:true}).waitFor();
    const tasks=[0,1,2].map(i=>{
     const q=bank[name](i);
     return {q,wrong:asText(q.mistake[0]),answers:q.steps.map(s=>asText(s[2]))};
    });
    await d.evaluate((dlg,tasks)=>{
     const el=sel=>dlg.querySelector(sel);
     const submit=value=>{
      el('input').value=value;
      el('input').dispatchEvent(new Event('input',{bubbles:true}));
      el('form').requestSubmit();
     };
     for(const {q,wrong,answers} of tasks){
      const check=(v,why)=>{if(!v)throw Error(q.prompt+' · '+why);};
      const fits=()=>check(dlg.scrollWidth<=dlg.clientWidth+1,'horizontal overflow');
      check(el('.prompt').textContent===q.prompt,'prompt');fits();
      check(!el('.hint,.solution,.good,.method')&&!el('input').value,'fresh');
      if(q.figure)check(el('figure svg')?.getAttribute('aria-label'),'figure');
      submit(wrong);
      check(el('#message').textContent===q.mistake[1],'mistake');fits();
      el('.row button:first-child').click();
      for(const i of [1,2,0]){
       const button=Array.from(dlg.querySelectorAll('button.method')).find(b=>b.textContent===q.methods[i][0]);
       check(button&&!button.disabled,'method '+i);
       button.click();
       if(i)check(el('#why'+i)?.textContent===q.methods[i][1],'explanation '+i);
       else check(el('.good')?.textContent.includes(q.methods[0][1]),'method feedback');
       fits();
      }
      q.steps.forEach((s,j)=>{
       check(el('#step').textContent.includes(s[0]),'step '+j);
       el('.row button:first-child').click();
       check(el('.hint')?.textContent===s[1]&&!el('.solution'),'hint '+j);
       fits();submit(answers[j]);
      });
      check(el('.solution')?.textContent===q.solution,'solution');
      check(el('#status').textContent.includes('с помощью'),'false credit');fits();
      el('.row button.primary').click();
     }
     if(!el('.eyebrow').textContent.includes('Знакомый'))throw Error('repeat was not flagged');
     submit(tasks[0].answers.at(-1));
     if(!el('#status').textContent.includes('Знакомый'))throw Error('repeat received credit');
    },tasks);
    count+=tasks.length;steps+=tasks.reduce((n,t)=>n+t.answers.length,0);
   }
   await page.keyboard.press('Escape');
   await page.locator('[data-profile-practice]').waitFor({state:'detached'});
   assert(await page.evaluate(()=>document.activeElement?.hasAttribute('data-rehearse')));
  }
  assert.equal(count,558);
  console.log(count+' conditions, '+steps+' steps and '+count*2+' wrong methods at 320px');
 });
});
test('Клавиатура · ошибка в №9, разбор, новые данные, возврат, перезагрузка и отдельный результат',async()=>{
 await run(async page=>{
  const id='applied-formula-limit',session=id+':independent';
  const d=page.locator(dialog);
  const target=page.locator('#feedback [data-rehearse="aBrake"]');
  const press=text=>d.getByText(text,{exact:true}).press('Enter');
  const send=async value=>{
   await page.locator('#answer').fill(value);
   await page.locator('#submit-answer').press('Enter');
  };
  await page.goto(start+'#practice/'+id+'/independent');
  await send('13');
  await target.press('Enter');
  await press('Подсказка к первому шагу');
  await press('Показать решение');
  await press('Решить другую задачу');
  assert.equal(await d.locator('.prompt').textContent(),bank.aBrake(1).prompt);
  assert.equal(await d.locator('.hint,.solution').count(),0);
  await d.locator('#value').fill('6');
  await d.locator('#value').press('Enter');
  assert.match(await d.locator('#status').textContent(),/с первой попытки/);
  await press('К уроку');
  await page.locator('[data-profile-practice]').waitFor({state:'detached'});
  assert(await target.evaluate(el=>el===document.activeElement));
  assert.equal(await page.locator('#answer').inputValue(),'13');
  const s=(await read(page)).sessions[session];
  assert(s.wrong&&s.assisted&&!s.done);
  await page.reload();
  assert.equal(await page.locator('#answer').inputValue(),'13');
  assert.equal((await read(page)).sessions[session].taskId,s.taskId);
  await send('5');
  await page.locator('#next').press('Enter');
  await page.locator('.result-handoff [data-rehearse="aBrake"]').waitFor();
  assert.deepEqual((await read(page)).records[id].independent,[]);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.locator('#independent-check').press('Enter');
  await page.locator('#answer').waitFor();
  const next=(await read(page)).sessions[session];
  assert.notEqual(next.taskId,s.taskId);
  assert(!next.wrong&&!next.assisted&&!next.familiar&&!next.draft);
  await page.goto(start+'#practice/calc-sign/independent');
  await page.locator('.condition-panel [data-local-extrema]').waitFor();
  assert.match(await page.locator('[data-local-extrema]').textContent(),/внутри отрезка/);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 });
});
test('№2 · пятнадцать типичных ошибок на реальных формах, включая знак косинуса',async()=>{
 const samples=[
  ['vec-coordinates',2,'-15','из координаты начала'],['vec-coordinates',3,'4','точка старта'],
  ['vec-coordinates',5,'-4','вертикальный сдвиг'],['vec-length',4,'144','квадрат x'],
  ['vec-operations',0,'3','вторые координаты'],['vec-operations',1,'-15','сумма вторых'],
  ['vec-operations',2,'-14','оба отрицательны'],['vec-operations',3,'-2','перед 3b'],
  ['vec-operations',4,'6','порядок вычитания'],['vec-dot',0,'-7','два отрицательных'],
  ['vec-dot',1,'14','первых координат'],['vec-dot',2,'0','компенсировать'],
  ['vec-dot',3,'48','учесть угол'],['vec-dot',4,'10','квадрат длины'],
  ['vec-dot',5,'0,5','Угол тупой']
 ];
 await run(async page=>{
  const histories=samples.map(([id,i])=>{
   const l=D.find(l=>l.id===id);
   return Object.fromEntries(l.tasks.filter(t=>t!==l.tasks[i]).map(t=>[t.id,1]));
  });
  await page.addInitScript(({key,histories})=>{
   if(window!==window.top||location.origin!=='http://localhost')return;
   const seen=histories[new URL(location.href).searchParams.get('case')];
   if(seen)localStorage[key]=JSON.stringify({version:1,records:{},seen,sessions:{}});
  },{key,histories});
  for(const [index,[id,i,value,clue]] of samples.entries()){
   const l=D.find(l=>l.id===id),mode=i<3?'plan':'independent';
   await page.goto(start+'?case='+index+'#practice/'+id+'/'+mode);
   await page.locator('#answer').fill(value);
   await page.locator('#submit-answer').press('Enter');
   const button=page.locator('#feedback [data-rehearse="'+expected[id].split(' ')[i]+'"]');
   await button.waitFor();
   assert((await page.locator('#feedback').textContent()).includes(clue),l.tasks[i].id);
   if(index===samples.length-1){
    await button.press('Enter');
    const d=page.locator(dialog);
    await d.getByText(bank.vCos(0).prompt,{exact:true}).waitFor();
    await page.keyboard.press('Escape');
    await page.locator('[data-profile-practice]').waitFor({state:'detached'});
    assert.equal(await page.locator('#answer').inputValue(),'0,5');
   }
  }
 });
});
test('№12 · восемь вопросов практикума и разбор в основном уроке',async()=>{
 await require('node:util').promisify(require('node:child_process').execFile)(
  process.execPath,['tools/profile-extreme.browser.cjs'],{timeout:100000});
});
test('320 px · после ошибки в каждом из 390 исходных условий предложено нужное действие',async()=>{
 await run(async page=>{
  const lessons=fullCourse.filter(l=>Object.hasOwn(expected,l.id));
  const histories=Array.from({length:6},(_,i)=>Object.fromEntries(
   lessons.flatMap(l=>l.tasks.filter(t=>t!==l.tasks[i]).map(t=>[t.id,1]))
  ));
  await page.addInitScript(({key,histories})=>{
   if(window!==window.top||location.origin!=='http://localhost')return;
   const seen=histories[new URL(location.href).searchParams.get('round')];
   localStorage[key]=JSON.stringify({version:1,records:{},seen,sessions:{}});
  },{key,histories});
  let count=0;
  for(let i=0;i<6;i++){
   const mode=i<3?'plan':'independent';
   const cases=lessons.map(l=>{
    // A fresh attempt can use different point names than the shared catalogue.
    const current=globalThis.ProfileVectorPractice[l.id]?.[i] || l.tasks[i];
    assert.equal(current.id,l.tasks[i].id);
    return {id:l.id,task:current.id,answer:String(current.answer),skill:expected[l.id].split(' ')[i]};
   });
   await page.goto(start+'?round='+i+'#practice/'+cases[0].id+'/'+mode);
   const failures=await page.evaluate(async({cases,mode,key})=>{
    const issues=[];
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    for(const {id,task,answer,skill} of cases){
     const hash='#practice/'+id+'/'+mode;
     if(location.hash!==hash){
      const changed=new Promise(resolve=>addEventListener('hashchange',resolve,{once:true}));
      location.hash=hash;
      await changed;
     }
     await frame();
     const form=document.querySelector('#answer-form');
     const state=()=>JSON.parse(localStorage[key]).sessions[id+':'+mode];
     if(!form||state()?.taskId!==task){issues.push([task,'route',state()?.taskId]);continue;}
     const input=form.querySelector('#answer');
     if(input){
      input.value='987654';
      input.dispatchEvent(new Event('input',{bubbles:true}));
     }else{
      const options=[...form.querySelectorAll('input[type=radio]')];
      if(options.filter(el=>el.value===answer).length!==1)issues.push([task,'answer choice']);
      const wrong=options.find(el=>el.value!==answer);
      if(!wrong){issues.push([task,'no choice']);continue;}
      wrong.click();
     }
     form.requestSubmit();
     await frame();
     const button=document.querySelector('#feedback [data-rehearse]');
     if(!state()?.wrong||button?.dataset.rehearse!==skill||!button.offsetWidth||button.textContent.includes('undefined')){
      issues.push([task,'mistake',button?.dataset.rehearse]);
     }
     if(button&&(parseFloat(getComputedStyle(button).fontSize)<16||button.offsetHeight<44))issues.push([task,'button']);
     if(document.documentElement.scrollWidth>innerWidth+1)issues.push([task,'overflow',document.documentElement.scrollWidth]);
    }
    return issues;
   },{cases,mode,key});
   assert.deepEqual(failures,[]);
   count+=cases.length;
  }
  assert.equal(count,390);
 });
});
