'use strict';

const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { createReadStream, statSync } = require('node:fs');
const { extname, resolve, sep, join } = require('node:path');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const { chromium } = require('playwright');
const root = resolve(__dirname, '..'), path = '/trainers/ege-part-two-workshop.html';
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const listen = async server => {
  await new Promise((yes,no) => server.once('error',no).listen(0,'127.0.0.1',yes));
  return 'http://127.0.0.1:' + server.address().port;
};
const close = server => new Promise(resolveClose => server.close(resolveClose));
const site = createServer((req,res) => {
  try {
    let file = resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
    if (!file.startsWith(root+sep)) return res.writeHead(403).end();
    if (statSync(file).isDirectory()) file = join(file,'index.html');
    res.setHeader('Content-Type',(mime[extname(file)]||'application/octet-stream')+'; charset=utf-8');
    createReadStream(file).on('error',() => res.destroy()).pipe(res);
  } catch { res.writeHead(404).end(); }
});
async function frame(page) {
  try {
    await page.waitForFunction(() => document.getElementById('mirrorStatus').dataset.mirrorStatus === 'connected' &&
      document.getElementById('trainerFrame').src.includes('/trainers/ege-part-two-workshop.html'));
  } catch (error) {
    console.error('Mirror:',await page.locator('#mirrorStatus').textContent(),await page.evaluate(() => ({
      registered:!!bridgeSession,ready:!!readyCandidate,paused:!!pausedTrainerBridge,frameLoaded,roomStateReceived,
      path:new URL(frame.src).pathname,referrerPath:frame.contentDocument.referrer ? new URL(frame.contentDocument.referrer).pathname : '',
      frameUrl:new URL(frame.contentWindow.location.href).pathname
    })));
    throw error;
  }
  return page.frames().find(f => new URL(f.url()).pathname === path);
}
async function valueAt(f, selector, value) {
  await f.waitForFunction(([selector,value]) => document.querySelector(selector)?.value === value,[selector,value]);
}
async function makeRoom(teacher,origin,serverOrigin,entry='') {
  const params = new URLSearchParams({server:serverOrigin,trainer:path+entry});
  await teacher.goto(origin+'/trainers/trainer-board.html?'+params);
  await teacher.locator('#openShare').click();
  await teacher.locator('#createRoom').click();
  await teacher.waitForFunction(() => document.querySelector('#shareStatus').textContent === 'подключено' &&
    document.querySelector('#studentLink').value.includes('role=student'));
  const link = await teacher.locator('#studentLink').inputValue();
  await teacher.locator('#sharePanel [data-close-panel]').click();
  return link;
}
async function exercise(t,s,student,group) {
  await t.locator('#exam').selectOption(group);
  await valueAt(s,'#exam',group);
  // Pick a different task after writes in the preceding class.
  await t.locator('#task').selectOption({index:1});
  const selected = await t.locator('#task').inputValue();
  await valueAt(s,'#task',selected);
  assert.equal(await s.locator('#answer').inputValue(),'');
  assert.equal(await s.locator('#proof').inputValue(),'');
  assert.equal(await s.locator('#hint-text').isVisible(),false);
  const echo = await student.evaluate(() => window.workshopMessages);
  await t.locator('#answer').fill('Шаг '+group);
  await valueAt(s,'#answer','Шаг '+group);
  await t.locator('#hint').click();
  await s.locator('#hint-text').waitFor({state:'visible'});
  await t.locator('#next').click();
  await s.waitForFunction(() => document.getElementById('step-title').textContent.startsWith('Шаг 2 '));
  await t.locator('#prev').click();
  await valueAt(s,'#answer','Шаг '+group);
  await t.locator('#proof').fill('Обоснование '+group);
  await valueAt(s,'#proof','Обоснование '+group);
  await t.locator('#model-toggle').click();
  await s.locator('#model').waitFor({state:'visible'});
  await t.locator('#parameter').focus();
  await t.locator('#parameter').press('End');
  const expected = await t.locator('#summary').textContent();
  await s.waitForFunction(v => document.getElementById('summary').textContent === v,expected);
  assert.deepEqual(await s.locator('#scene').innerHTML(),await t.locator('#scene').innerHTML());
  assert.deepEqual(await s.locator('#figure').innerHTML(),await t.locator('#figure').innerHTML());
  await delay(250);
  assert.equal(await student.evaluate(() => window.workshopMessages),echo,'remote actions were not re-emitted by observer');
  console.log('PASS route '+group+' '+selected+'; step / answer / hints / proof / model / diagram / no echo');
}
// Hydrate saved classroom data from the earlier release through the real
// child SDK. Current-room tests below use the unmodified Socket.IO board.
async function legacySnapshots(client,origin){
  const bank=require('../ege-profil/part-two/content-geometry.js');
  const optimal=require('../ege-profil/part-two/optimal-choice.js');
  const task=bank.find(l=>l.id==='p2-18-altitude').tasks[1];
  const work=optimal.emptyRoom(optimal.stations.find(s=>s.id==='budget').tasks[1],false);
  delete work.moves;delete work.claims;work.move=2;work.firstOpen=true;
  work.proof='Сохранённый расчёт выпуска';
  const common={task:task.id,step:1,hints:task.steps.map(()=>false),answers:task.steps.map((_,i)=>i===1?'Прежний шаг':''),
    proof:'Прежнее обоснование',model:false,parameter:1};
  const method={...common,firstMove:'Две пары углов',recovery:{picks:[
    {first:{option:0,by:'teacher'},last:{option:1,by:'student'}},{first:null,last:null},{first:null,last:null}
  ]}};
  for(const [state,proofField,proof] of [[common,'#proof',common.proof],[method,'#proof',method.proof],[{task:'oc-budget-2',work},'#oc-proof',work.proof]]){
    const previous=await client();
    await previous.route('**/trainers/trainer-board.html',route=>route.fulfill({contentType:'text/html',
      body:'<!doctype html><meta charset="utf-8"><script>addEventListener("message", e=>{const m=e.data;'+
       'if(e.source===document.querySelector("iframe")?.contentWindow && m?.type==="mathexam:trainer-ready")'+
       'e.source.postMessage({...m,type:"mathexam:hydrate",mode:"state",state:'+JSON.stringify(state)+'},location.origin);});</script>'+
       '<iframe src="'+path+'"></iframe>'}));
    await previous.goto(origin+'/trainers/trainer-board.html');
    const view=previous.frameLocator('iframe');
    await view.locator(proofField).waitFor();
    await previous.waitForFunction(([q,value])=>document.querySelector('iframe').contentDocument?.querySelector(q)?.value===value,[proofField,proof]);
    assert.equal(await view.locator('#first-move').inputValue(),state.firstMove||'');
    if(state.task===task.id){
      assert.equal(await view.locator('#answer').inputValue(),'Прежний шаг');
      if(state.recovery)assert.match(await view.locator('[data-choices] li').innerText(),/Первый выбор: Учитель.*Последний выбор: Ученик/);
      else assert.equal(await view.locator('[data-choices] li').count(),0);
      assert.equal(await view.locator('#compare-toggle').getAttribute('aria-expanded'),'false');
      await view.locator('#compare-toggle').click();
      assert.equal(await view.locator('#compare-history li').count(),0);
    }else{
      assert.match(await view.locator('#oc-room-picks').textContent(),/Прежний выбор/);
      assert.equal(await view.locator('[data-oc-move="2"]').getAttribute('aria-pressed'),'true');
    }
    await previous.context().close();
  }
  console.log('PASS legacy common and specialized snapshots retain work with empty new fields');
}
async function switchControl(teacher,holder){
  await teacher.locator('#openShare').click();await teacher.locator('#controlToggle').click();
  await holder.waitForFunction(()=>document.body.classList.contains('control-owner'));
  await teacher.locator('#sharePanel [data-close-panel]').click();
}
async function comparisonExercises(teacher,student,t,s){
  const {methodComparisons}=require('../ege-profil/part-two/models.js');
  const bank=['algebra','models','geometry','finance'].flatMap(name=>require('../ege-profil/part-two/content-'+name+'.js'));
  const reachText=(view,sel,text)=>view.waitForFunction(([q,v])=>document.querySelector(q)?.textContent.includes(v),[sel,text]);
  assert(await t.evaluate(()=>{
    const api=ProfileBoardTaskMethods,v=api.emptyComparison('13');
    const malformed={option:0,by:['teacher']};
    return api.validComparison('13',v) && !api.validComparison('13',{...v,at:2}) &&
      !api.validComparison('13',{...v,picks:[v.picks[0]]}) &&
      !api.validComparison('13',{...v,picks:[v.picks[0],{first:malformed,last:malformed}]}) &&
      api.validComparison('optimal-choice',null);
  }));
  for(const [group,pair] of Object.entries(methodComparisons)){
    const [a,b]=pair.cases;
    const lesson=bank.find(l=>l.tasks.some(task=>task.id===a.id));
    await t.locator('#exam').selectOption(group);await t.locator('#lesson').selectOption(lesson.id);
    await t.locator('#task').selectOption(a.id);await valueAt(s,'#task',a.id);
    await t.locator('#proof').fill('Общий черновик '+a.id);await valueAt(s,'#proof','Общий черновик '+a.id);
    const echo=await student.evaluate(()=>window.workshopMessages);
    await t.locator('#compare-toggle').click();
    await reachText(s,'#compare-question',pair.question);
    for(const [i,item] of pair.cases.entries())assert.equal(await s.locator('[data-compare-text="'+i+'"]').textContent(),item.text);
    const options=v=>v.locator('[data-compare-option]');
    assert.deepEqual(await options(s).allTextContents(),pair.choices);
    await options(t).nth(1-a.answer).click();await reachText(s,'#compare-feedback','Проверьте выбор. '+a.why);
    await reachText(s,'#compare-history li','Учитель');
    assert.equal(await student.evaluate(()=>window.workshopMessages),echo);
    await switchControl(teacher,student);
    const teacherEcho=await teacher.evaluate(()=>window.workshopMessages);
    await s.locator('[data-compare-case="1"]').click();await reachText(t,'#compare-active','условия Б');
    assert.equal(await t.locator('#compare-history li').count(),0);
    await options(s).nth(b.answer).click();await reachText(t,'#compare-feedback','Верно. '+b.why);
    await s.locator('[data-compare-case="0"]').click();await reachText(t,'#compare-history','Учитель');
    await options(s).nth(a.answer).click();
    await reachText(t,'#compare-history','Последний выбор: Ученик');
    assert.match(await t.locator('#compare-history').innerText(),/Первый выбор: Учитель.*нужно исправить.*Последний выбор: Ученик.*верно/);
    assert.equal(await teacher.evaluate(()=>window.workshopMessages),teacherEcho);
    await switchControl(teacher,teacher);
    await t.locator('#compare-open-task').click();await s.locator('#compare-question').waitFor({state:'hidden'});
    await valueAt(s,'#proof','Общий черновик '+a.id);
    await t.locator('#compare-toggle').click();
    await t.locator('[data-compare-case="1"]').click();await reachText(s,'#compare-feedback','Верно. '+b.why);
    await t.locator('#compare-open-task').click();
    await valueAt(s,'#task',b.id);assert.equal(await s.locator('#proof').inputValue(),'');
    await s.locator('#compare-question').waitFor({state:'hidden'});
    await t.locator('#compare-toggle').click();await reachText(s,'#compare-history','Ученик');
    await student.reload();s=await frame(student);
    await reachText(s,'#compare-feedback','Верно. '+b.why);
    await t.locator('[data-compare-case="0"]').click();
    await reachText(s,'#compare-history','Последний выбор: Ученик');
    await t.locator('#compare-open-task').click();await valueAt(s,'#task',a.id);
    console.log('PASS comparison №'+group+'; both selected tasks, first/latest roles, return and reload');
  }
  await t.locator('#exam').selectOption('13');await valueAt(s,'#exam','13');
  await t.locator('#compare-toggle').click();await s.locator('#compare-question').waitFor({state:'visible'});
  assert.equal(await s.locator('#compare-history li').count(),0);
  await t.locator('#compare-toggle').click();
  return s;
}
async function methodExercises(teacher,student,t,s){
  // These number-specific models are separate teaching examples. Exercise
  // a critical level and adjacent values by keyboard, then compare both SVGs.
  for(const [group,checks] of [
    ['13',[[0,'В интервале 2 корня'],[2,'В интервале 4 корня']]],
    ['18',[[3,'Решений нет'],[4,'каждая точка отрезка [−1; 1]'],[5,'Два решения: −1,25; 1,25']]]
  ]){
    await t.locator('#exam').selectOption(group);await valueAt(s,'#exam',group);
    await t.locator('#model-toggle').click();
    for(const [ticks,expected] of checks){
      await t.locator('#parameter').focus();await t.locator('#parameter').press('Home');
      for(let i=0;i<ticks;i++)await t.locator('#parameter').press('ArrowRight');
      await s.waitForFunction(fragment=>document.getElementById('summary').textContent.includes(fragment),expected);
      assert.equal(await s.locator('#scene').innerHTML(),await t.locator('#scene').innerHTML());
    }
  }
  const lessons=require('../ege-profil/part-two/content-geometry.js');
  const labs=require('../ege-profil/part-two/models.js');
  const checkText=(f,q,value)=>f.waitForFunction(([selector,v])=>document.querySelector(selector)?.textContent.includes(v),[q,value]);
  for(const [group,id,idea] of [['17','p2-18-altitude',labs.altitudeIdea],['14','p2-15-projection',labs.projectionIdea]]){
    await t.locator('#exam').selectOption(group);await t.locator('#lesson').selectOption(id);
    for(const [i,task] of lessons.find(lesson=>lesson.id===id).tasks.entries()){
      await t.locator('#task').selectOption(task.id);await valueAt(s,'#task',task.id);
      assert.equal(await s.locator('#first-move').inputValue(),'');
      const echo=await student.evaluate(()=>window.workshopMessages);
      await t.locator('#first-move').fill('Сначала назову углы и основания '+task.id);
      await valueAt(s,'#first-move','Сначала назову углы и основания '+task.id);
      const wrong=(idea.steps[0].correct+1)%3;
      await t.locator('[data-method-choice="'+wrong+'"]').click();
      await checkText(s,'[data-method-feedback]',idea.steps[0].feedback[wrong]);
      await checkText(s,'[data-choices]','Учитель');
      const transfer=i===0;
      if(transfer)await switchControl(teacher,student);
      const writer=transfer?s:t,observer=transfer?t:s;
      for(const [i,step] of idea.steps.entries()){
        await checkText(writer,'[data-method-prompt]',step.prompt);
        await writer.locator('[data-method-choice="'+step.correct+'"]').click();
        await checkText(observer,'[data-method-feedback]',step.feedback[step.correct]);
        await checkText(observer,'[data-choices] li:last-child','верно');
        assert.equal(await observer.locator('#figure').innerHTML(),await writer.locator('#figure').innerHTML());
        if(i+1===idea.revealAt){
          const revealed=id==='p2-18-altitude'?'[data-altitude-triangle]':'[data-opening-projection]';
          assert.equal(await observer.locator(revealed).count(),id==='p2-18-altitude'?2:1);
        }
      }
      await checkText(observer,'[data-method-prompt]',idea.finish);
      if(transfer){
        await checkText(observer,'[data-choices] li:first-child','Последний выбор: Ученик');
        await writer.locator('#proof').fill('Черновик доказательства ученика');
        await valueAt(observer,'#proof','Черновик доказательства ученика');
        await switchControl(teacher,teacher);
        await student.reload();s=await frame(student);
        await checkText(s,'[data-method-prompt]',idea.finish);
        await checkText(s,'[data-choices] li:first-child','Первый выбор: Учитель');
        await checkText(s,'[data-choices] li:first-child','Последний выбор: Ученик');
        await valueAt(s,'#proof','Черновик доказательства ученика');
        await valueAt(s,'#first-move','Сначала назову углы и основания '+task.id);
      }else assert.equal(await student.evaluate(()=>window.workshopMessages),echo,'receiving geometry choices did not emit');
    }
  }
  const algebra=require('../ege-profil/part-two/content-algebra.js').find(l=>l.id==='p16-repeated-root');
  await t.locator('#exam').selectOption('15');await t.locator('#lesson').selectOption(algebra.id);
  for(const [i,task] of algebra.tasks.entries()){
    await t.locator('#task').selectOption(task.id);await valueAt(s,'#task',task.id);
    const {a,b,c}=task.meta,wrong='{'+a+'} ∪ ('+c+'; +∞)',input=t.locator('#sign-draft');
    assert(!await t.locator('#prompt').textContent().then(v=>v.includes('L]')));
    await input.fill('это не множество');await t.locator('#sign-check').click();
    await checkText(s,'#recovery [role=status]','Запишите множество');
    assert.equal(await s.locator('#recovery fieldset').count(),0);
    await input.fill('(-∞; '+b+']');await t.locator('#sign-check').click();
    await checkText(s,'#recovery [role=status]',task.independentFinal.feedback);
    assert.equal(await s.getByRole('button',{name:'Проверить один промежуток на числовом примере'}).count(),0);
    await input.fill(wrong);await t.locator('#sign-check').click();
    await t.getByRole('button',{name:'Проверить один промежуток на числовом примере'}).click();
    await checkText(s,'#recovery legend','x = '+(b-1));
    await t.getByRole('button',{name:'Дробь отрицательна'}).click();
    await checkText(s,'#recovery fieldset [role=status]','Квадрат положителен');
    if(i===0){
      await switchControl(teacher,student);
      await s.getByRole('button',{name:'Дробь положительна'}).click();
      await checkText(t,'#recovery [data-choices]','Последний выбор: Ученик');
      await switchControl(teacher,teacher);
      await student.reload();s=await frame(student);
      await valueAt(s,'#sign-draft',wrong);
      await checkText(s,'#recovery fieldset [role=status]','Верно');
      await checkText(s,'#recovery [data-choices]','Первый выбор: Учитель');
      await checkText(s,'#recovery [data-choices]','Последний выбор: Ученик');
    }else{
      await t.getByRole('button',{name:'Дробь положительна'}).click();
      await checkText(s,'#recovery fieldset [role=status]','Верно');
    }
    await input.fill(task.independentFinal.answers[0]);await t.locator('#sign-check').click();
    await checkText(s,'#recovery [role=status]','Множество решений верно');
    assert.equal(await s.locator('#recovery fieldset').count(),0);
  }
  console.log('PASS 6 altitude / 6 spatial projection / 6 omitted-ray tasks; role attribution, retry, recovery, no echo, separate first move and proof');
  return s;
}
async function specializedExercises(teacher,student,t,s) {
  const {stations,emptyRoom,validRoom}=require('../ege-profil/part-two/optimal-choice.js');
  const all=stations.flatMap(station=>station.tasks);
  for(const task of all)assert(validRoom(task,emptyRoom(task,false)));
  const fixed=all.find(task=>task.kind==='fixed' && task.params.cap!=null);
  assert(!validRoom(fixed,{...emptyRoom(fixed,false),ticks:10*fixed.params.cap+1}));
  assert(!validRoom(fixed,{...emptyRoom(fixed,false),total:'8'}));
  const whole=all.find(task=>task.kind==='integerBudget');
  const attempt={...emptyRoom(whole,false),total:'2',ticks:10};
  assert(validRoom(whole,attempt));
  assert(!validRoom(whole,{...attempt,ticks:11}));
  assert(!validRoom(whole,{...attempt,total:'0x10'}));
  assert(!validRoom(whole,{...attempt,total:'2.5'}));
  assert(validRoom(whole,{...attempt,total:'2.5',ticks:0}));
  await t.locator('#exam').selectOption('optimal-choice');
  await valueAt(s,'#exam','optimal-choice');
  let tasks=0,plots=0;
  for(const station of stations){
    await t.locator('#lesson').selectOption('oc-'+station.id);
    for(const [index,task] of station.tasks.entries()){
      const id='oc-'+station.id+'-'+(index+1);
      await t.locator('#task').selectOption(id);
      await valueAt(s,'#task',id);
      assert.equal(await s.locator('#oc-proof').inputValue(),'');
      assert.equal(await s.locator('[data-oc-field]').count(),task.fields.length);
      assert.equal(await s.locator('#specialized .condition h2 + p').textContent(),task.prompt);
      const echo=await student.evaluate(() => window.workshopMessages);
      await t.locator('#oc-firstmove summary').click();
      await t.locator('[data-oc-move="2"]').click();
      await s.waitForFunction(()=>document.querySelector('#oc-move-note')?.textContent.includes('Прочитайте схему'));
      const facts=await t.locator('#oc-evidence dl').innerText();
      assert.equal(await s.locator('#oc-evidence dl').innerText(),facts);
      assert.equal(await s.locator('#oc-evidence dl dt').count(),3);
      assert.equal(await s.locator('#oc-proof-choice').isVisible(),false);
      if(tasks===0){
        await t.locator('[data-oc-move="3"]').click();
        await s.locator('#oc-proof-choice').waitFor({state:'visible'});
      }
      await t.locator('[data-oc-move="1"]').click();
      await s.waitForFunction(()=>document.querySelector('#oc-move-note')?.textContent.startsWith('Верно'));
      await t.locator('[data-oc-evidence="trap"]').click();
      await s.waitForFunction(()=>document.querySelector('#oc-evidence-note')?.textContent.startsWith('Пока обоснована'));
      await t.locator('[data-oc-evidence="valid"]').click();
      await s.waitForFunction(()=>document.querySelector('#oc-evidence-note')?.textContent.startsWith('Верно'));
      assert.equal(await s.locator('[data-oc-evidence="valid"]').isDisabled(),true);
      assert.equal(await s.locator('#oc-room-picks').innerText(),await t.locator('#oc-room-picks').innerText());
      await t.locator('#oc-hint').click();
      await s.waitForFunction(v=>document.querySelector('#oc-help').textContent===v,task.hint);
      await t.locator('#oc-example').click();
      await s.waitForFunction(v=>document.querySelector('#oc-help').textContent===v,task.proof);
      await t.locator('#oc-form button[type=submit]').click();
      await s.waitForFunction(()=>document.querySelector('#oc-feedback')?.textContent.includes('Заполните'));
      for(const [j,f] of task.fields.entries()) await t.locator('#oc-'+j).fill(String(f.answer+(j===0?7:0)));
      await t.locator('#oc-form button[type=submit]').click();
      await s.waitForFunction(label=>document.querySelector('#oc-feedback')?.textContent.includes('Проверьте поля: '+label),task.fields[0].label);
      await t.locator('#oc-0').fill(String(task.fields[0].answer));
      await t.locator('#oc-form button[type=submit]').click();
      await s.waitForFunction(()=>document.querySelector('#oc-feedback')?.textContent.startsWith('Числовые ответы верны'));
      await t.locator('#first-move').fill('Назову ограничения '+id);
      await valueAt(s,'#first-move','Назову ограничения '+id);
      await t.locator('#oc-proof').fill('Общий черновик '+id);
      await valueAt(s,'#oc-proof','Общий черновик '+id);
      if(await t.locator('#oc-lab').count()){
        await t.locator('#oc-lab summary').click();
        if(await t.locator('#oc-total').count()){
          await t.locator('#oc-total').fill('');
          await s.waitForFunction(()=>document.querySelector('#oc-x')?.disabled);
          await t.locator('#oc-total').fill('12');
          await valueAt(s,'#oc-total','12');
        }
        await t.locator('#oc-x').focus();await t.locator('#oc-x').press('End');
        const value=await t.locator('#oc-lab-out').textContent();
        await s.waitForFunction(v=>document.querySelector('#oc-lab-out')?.textContent===v,value);
        assert.equal(await t.locator('#oc-bars').innerHTML(),await s.locator('#oc-bars').innerHTML());
        plots++;
      }
      assert.equal(await student.evaluate(()=>window.workshopMessages),echo,'no observer echo '+id);
      tasks++;
    }
    console.log('PASS all six tasks at station '+station.id);
  }
  // A late/reloaded pupil must see the active budget and allocation, even
  // though neither participant's personal work is read in these sessions.
  await t.locator('#lesson').selectOption('oc-budget');await t.locator('#task').selectOption('oc-budget-2');
  await t.locator('#oc-lab summary').click(); await t.locator('#oc-total').fill('23.5');
  await t.locator('#oc-x').focus();await t.locator('#oc-x').press('End');
  await t.locator('#oc-firstmove summary').click();await t.locator('[data-oc-move="1"]').click();
  await t.locator('[data-oc-evidence="trap"]').click();
  await s.waitForFunction(()=>document.querySelector('#oc-evidence-note')?.textContent.startsWith('Пока'));
  await t.locator('[data-oc-coefficient="-4"]').click();
  await s.waitForFunction(()=>document.querySelector('#oc-expansion-note')?.textContent.includes('−2Sx'));
  await switchControl(teacher,student);await s.locator('[data-oc-evidence="valid"]').click();
  await s.locator('[data-oc-coefficient="-8"]').click();
  await t.waitForFunction(()=>!document.querySelector('#oc-square-bound').hidden);
  await s.locator('[data-oc-square-reason="square"]').click();
  await t.waitForFunction(()=>document.querySelector('#oc-room-picks')?.textContent.includes('Равенство: Ученик'));
  await t.waitForFunction(()=>document.querySelector('#oc-room-picks')?.textContent.includes('Ученик'));
  await switchControl(teacher,teacher);
  await t.locator('#oc-proof').fill('Проверка сохранения ограничения бюджета');
  await valueAt(s,'#oc-proof','Проверка сохранения ограничения бюджета');
  const expected=await t.locator('#oc-lab-out').textContent();
  await student.reload();
  const restored=await frame(student);await valueAt(restored,'#task','oc-budget-2');
  assert.match(await restored.locator('#oc-room-picks').textContent(),/Учитель.*Ученик/);
  assert.equal(await restored.locator('[data-oc-evidence="valid"]').isDisabled(),true);
  assert.equal(await restored.locator('[data-oc-square-reason="square"]').isDisabled(),true);
  await valueAt(restored,'#oc-total','23.5');
  await restored.waitForFunction(v=>document.querySelector('#oc-lab-out')?.textContent===v,expected);
  await teacher.locator('#openShare').click();await teacher.locator('#controlToggle').click();
  await student.waitForFunction(()=>document.body.classList.contains('control-owner'));
  await teacher.locator('#sharePanel [data-close-panel]').click();
  await restored.locator('#oc-proof').fill('Запись ученика при совместном решении');
  await valueAt(t,'#oc-proof','Запись ученика при совместном решении');
  await teacher.locator('#openShare').click();await teacher.locator('#controlToggle').click();
  await teacher.waitForFunction(()=>document.body.classList.contains('control-owner'));
  await teacher.locator('#sharePanel [data-close-panel]').click();
  console.log('PASS specialized optimization: '+tasks+' two-participant tasks, '+plots+' interactive production/budget models, first moves, hints, writing and control handoff');
  return restored;
}
(async function run() {
  let backend,browser;
  try {
    const origin = await listen(site), reserve = createServer(), serverOrigin = await listen(reserve);
    await close(reserve);
    backend = spawn(process.execPath,['index.js'],{cwd:join(root,'board-server'),env:{
      HOST:'127.0.0.1',PORT:new URL(serverOrigin).port,NODE_ENV:'test',CORS_ALLOWED_ORIGINS:origin
    },stdio:['ignore','ignore','pipe']});
    let log=''; backend.stderr.on('data',chunk => log+=chunk);
    for (let i=0;i<100;i++) {
      if (backend.exitCode !== null) throw Error(log);
      if (await fetch(serverOrigin+'/health').then(r => r.ok,()=>false)) break;
      await delay(100);
    }
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox']});
    const errors=[],personalAccess=[];
    async function client(exerciseReadyOrder=false) {
      const context=await browser.newContext({viewport:{width:1350,height:900}});
      await context.route('**/*',route => [origin,serverOrigin].includes(new URL(route.request().url()).origin) ? route.continue() : route.abort());
      if(exerciseReadyOrder){
        await context.route('**/workshop-ready-order.svg',async route=>{
          await delay(70);await route.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});
        });
      }
      await context.exposeBinding('noteWorkshopStorage',(_source,name)=>personalAccess.push(name));
      await context.addInitScript(({path,exerciseReadyOrder}) => {
        if (self===top) {
          if(exerciseReadyOrder){
            // A coarse clock can report equal ready/load timestamps for two
            // documents. Delay a child resource to put ready before load.
            const wall=Date.now.bind(Date),tick=wall();Date.now=()=>tick;
            window.restoreTestClock=()=>{Date.now=wall;};
            window.readyWhileLoading=0;
            addEventListener('message',e=>{
              const frame=document.getElementById('trainerFrame');
              if(e.source===frame?.contentWindow && e.data?.type==='mathexam:trainer-ready' &&
                frame.contentDocument?.readyState!=='complete')window.readyWhileLoading++;
            });
          }
          window.workshopMessages=0;
          addEventListener('message',e => {
            if (e.source===document.getElementById('trainerFrame')?.contentWindow && e.data?.type==='mathexam:trainer-state') window.workshopMessages++;
          });
        } else if (location.pathname===path) {
          if(exerciseReadyOrder) addEventListener('DOMContentLoaded',()=>{
            const image=new Image();image.hidden=true;image.src='/workshop-ready-order.svg';document.body.append(image);
          });
          for (const name of ['localStorage','sessionStorage']) {
            Object.defineProperty(window,name,{get(){window.noteWorkshopStorage(name);throw Error('Room frame attempted to access personal '+name);}});
          }
        }
      },{path,exerciseReadyOrder});
      const page=await context.newPage();
      page.on('pageerror',e => {errors.push(e.message);console.error('Browser script error:',e.name,e.message);});
      page.setDefaultTimeout(12000);
      return page;
    }
    const teacher=await client(),student=await client();
    const link=await makeRoom(teacher,origin,serverOrigin,'#task/param-linear-2');
    await student.goto(link);
    const t=await frame(teacher); let s=await frame(student);
    await valueAt(t,'#task','param-linear-2');
    await valueAt(s,'#task','param-linear-2');
    for (const group of ['13','14','15','16','optimization','17','18','19']) await exercise(t,s,student,group);
    await t.locator('#exam').selectOption('13');
    await t.locator('#task').selectOption('p14-circle-selection-8');
    await valueAt(s,'#task','p14-circle-selection-8');
    await t.locator('#answer').fill('x = 3π/4 + 2πk или x = 5π/4 + 2πk');
    await t.locator('#next').click();
    await t.locator('#answer').fill('∅');
    await valueAt(s,'#answer','∅');
    await t.locator('#exam').selectOption('14');
    await t.locator('#lesson').selectOption('p2-15-dihedral');
    await valueAt(s,'#lesson','p2-15-dihedral');
    for(const [i,choice] of ['AB','MS','MO'].entries()){
      assert.equal(await t.locator('#step-title').textContent(),'Шаг '+(i+1)+' из 6');
      await t.getByRole('button',{name:choice,exact:true}).click();
      await valueAt(s,'#answer',choice);
      assert.match(await s.locator('#choice-feedback').textContent(),/Верно/);
      assert.deepEqual(await s.locator('#figure').innerHTML(),await t.locator('#figure').innerHTML());
      assert.equal(await t.locator('#construction button').count(),2);
      await t.locator('#next').click();
      await s.waitForFunction(v => document.getElementById('step-title').textContent === v,'Шаг '+(i+2)+' из 6');
    }
    await t.locator('#exam').selectOption('17');
    await t.locator('#model-toggle').click();
    await t.locator('#parameter').focus(); await t.locator('#parameter').press('Home');
    await valueAt(s,'#parameter','0.5');
    console.log('PASS progressive dihedral construction and fractional model parameter');
    s=await comparisonExercises(teacher,student,t,s);
    s=await methodExercises(teacher,student,t,s);
    s=await specializedExercises(teacher,student,t,s);
    await t.locator('#exam').selectOption('19');await valueAt(s,'#exam','19');
    const canvas=teacher.locator('#canvas');
    await canvas.scrollIntoViewIfNeeded();
    const box=await canvas.boundingBox();
    await teacher.mouse.move(box.x+60,box.y+90); await teacher.mouse.down();
    await teacher.mouse.move(box.x+180,box.y+110,{steps:5}); await teacher.mouse.up();
    await student.waitForFunction(() => publicSnapshot().pages[0].strokes.length===1);
    await teacher.locator('#addSheet').click();
    await student.waitForFunction(() => publicSnapshot().currentPage===1 && publicSnapshot().pages[1].strokes.length===0);
    await teacher.locator('#openShare').click(); await teacher.locator('#controlToggle').click();
    await student.waitForFunction(() => document.body.classList.contains('control-owner'));
    await teacher.locator('#sharePanel [data-close-panel]').click();
    await s.locator('#proof').fill('Ход ученика');
    await valueAt(t,'#proof','Ход ученика');
    await teacher.locator('#openShare').click(); await teacher.locator('#controlToggle').click();
    await teacher.waitForFunction(() => document.body.classList.contains('control-owner'));
    await teacher.locator('#sharePanel [data-close-panel]').click();
    const other=await client(true),otherLink=await makeRoom(other,origin,serverOrigin,'#exam/14');
    assert.notEqual(link,otherLink);
    const isolated=await frame(other); await valueAt(isolated,'#exam','14');
    assert(await other.evaluate(()=>window.readyWhileLoading>0),'received ready before load');
    await other.evaluate(()=>window.restoreTestClock());
    assert.equal(await isolated.locator('#proof').inputValue(),'');
    assert.equal(await isolated.locator('#first-move').inputValue(),'');
    assert.equal(await isolated.locator('#recovery [data-choices] li').count(),0);
    assert.equal(await other.evaluate(() => publicSnapshot().pages[0].strokes.length),0);
    await isolated.locator('#proof').fill('Только во второй комнате');
    await teacher.waitForFunction(() => publicSnapshot().pages[0].strokes.length===1);
    // Close only the transport of our own synthetic pupil. Socket.IO reconnects
    // without a document reload; the room should hydrate the latest teacher edit.
    const documentId=await student.evaluate(() => window.workshopDocumentId=Math.random());
    await student.evaluate(() => {
      window.workshopDisconnected=false;
      shared.socket.once('disconnect',() => {window.workshopDisconnected=true;});
      shared.socket.io.engine.close();
    });
    await student.waitForFunction(() => window.workshopDisconnected);
    await t.locator('#proof').fill('После переподключения');
    await student.waitForFunction(() => shared.socket.connected && document.getElementById('shareStatus').textContent==='подключено');
    s=await frame(student);
    await valueAt(s,'#proof','После переподключения');
    assert.equal(await student.evaluate(() => window.workshopDocumentId),documentId);
    assert.equal(await student.evaluate(() => publicSnapshot().pages[0].strokes.length),1);
    assert.equal(await student.evaluate(() => publicSnapshot().pages[1].strokes.length),0);
    await student.reload();
    await valueAt(await frame(student),'#proof','После переподключения');
    await student.goto(otherLink);
    await valueAt(await frame(student),'#proof','Только во второй комнате');
    assert.equal(await student.evaluate(() => publicSnapshot().pages[0].strokes.length),0);
    const parallel=await client(), parallelLink=await makeRoom(parallel,origin,serverOrigin,'#task/oc-budget-2');
    const parallelForm=await frame(parallel); await valueAt(parallelForm,'#task','oc-budget-2');
    assert.equal(await parallelForm.locator('#oc-proof').inputValue(),'');
    await parallelForm.locator('#oc-proof').fill('Бюджет отдельной комнаты');
    await student.goto(parallelLink);
    await valueAt(await frame(student),'#oc-proof','Бюджет отдельной комнаты');
    await student.goto(link);
    await valueAt(await frame(student),'#proof','После переподключения');
    assert.equal(await parallelForm.locator('#oc-proof').inputValue(),'Бюджет отдельной комнаты');
    // Two concurrent rooms choose differently on the very same geometry task.
    // Reusing one pupil context across their invitation links must replace both
    // the common draft and the authorship/feedback of the previous room.
    for(const view of [t,parallelForm]){
      await view.locator('#exam').selectOption('17');await view.locator('#lesson').selectOption('p2-18-altitude');
      await view.locator('#task').selectOption('p2-18-altitude-4');
    }
    await t.locator('#compare-toggle').click();await t.locator('[data-compare-option="0"]').click();
    await t.locator('#compare-toggle').click();
    await parallelForm.locator('#compare-toggle').click();await parallelForm.locator('[data-compare-option="1"]').click();
    await parallelForm.locator('#compare-toggle').click();
    await t.locator('#first-move').fill('Первая комната');await t.locator('[data-method-choice="0"]').click();
    await parallelForm.locator('#first-move').fill('Другая комната');
    await student.goto(parallelLink);s=await frame(student);await valueAt(s,'#first-move','Другая комната');
    assert.equal(await s.locator('[data-choices] li').count(),0);
    await switchControl(parallel,student);
    await s.locator('[data-method-choice="1"]').click();
    await parallelForm.waitForFunction(()=>document.querySelector('[data-choices] li')?.textContent.includes('Ученик'));
    await switchControl(parallel,parallel);
    await student.goto(link);s=await frame(student);await valueAt(s,'#first-move','Первая комната');
    assert.match(await s.locator('[data-choices] li').textContent(),/Учитель.*нужно исправить/);
    assert.match(await parallelForm.locator('[data-choices] li').textContent(),/Ученик.*верно/);
    await student.evaluate(()=>{
      window.recoveryDisconnected=false;shared.socket.once('disconnect',()=>{window.recoveryDisconnected=true;});
      shared.socket.io.engine.close();
    });
    await student.waitForFunction(()=>window.recoveryDisconnected);
    await t.locator('#first-move').fill('После восстановления связи');
    await student.waitForFunction(()=>shared.socket.connected && document.getElementById('shareStatus').textContent==='подключено');
    s=await frame(student);await valueAt(s,'#first-move','После восстановления связи');
    assert.match(await s.locator('[data-choices] li').textContent(),/Учитель.*нужно исправить/);
    assert.match(await parallelForm.locator('[data-choices] li').textContent(),/Ученик.*верно/);
    await t.locator('#compare-toggle').click();await s.locator('#compare-question').waitFor({state:'visible'});
    await parallelForm.locator('#compare-toggle').click();
    assert.equal(await s.locator('[data-compare-option="0"]').getAttribute('aria-pressed'),'true');
    assert.equal(await parallelForm.locator('[data-compare-option="1"]').getAttribute('aria-pressed'),'true');
    await legacySnapshots(client,origin);
    const phone=await client();
    await phone.setViewportSize({width:320,height:740});
    await phone.goto(origin+path+'#exam/17');
    await valueAt(phone,'#exam','17');
    assert(await phone.evaluate(() => document.documentElement.scrollWidth<=innerWidth),'320px fits');
    const census=await phone.evaluate(() => {
      const el=id => document.getElementById(id);
      const values=id => [...el(id).options].map(o => o.value);
      const select=(id,value) => {el(id).value=value;el(id).dispatchEvent(new Event('change'));};
      const seen=new Set(); let steps=0,min=Infinity,max=0;
      for(const group of values('exam').filter(key => key !== 'optimal-choice')){
        select('exam',group);
        for(const lesson of values('lesson')){
          select('lesson',lesson);
          for(const task of values('task')){
            if(seen.has(task)) throw Error('Duplicate task '+task);
            seen.add(task);select('task',task);
            if(!el('prompt').textContent.trim()) throw Error('Missing condition '+task);
            let count=0;
            for(;;){
              if(!el('step-prompt').textContent.trim() || !el('step-title').textContent.startsWith('Шаг '+(count+1)+' из ')) throw Error('Missing step '+task);
              el('hint').click();
              if(!el('hint-text').textContent.trim()) throw Error('Missing hint '+task);
              steps++;count++;
              if(el('next').disabled) break;
              el('next').click();
            }
            min=Math.min(min,count);max=Math.max(max,count);
          }
        }
      }
      return {tasks:seen.size,steps,min,max};
    });
    const bank=['algebra','geometry','models','finance'].flatMap(key => require('../ege-profil/part-two/content-'+key+'.js'));
    assert.equal(census.tasks,bank.reduce((n,l) => n+l.tasks.length,0));
    assert(census.min>=1);
    console.log('PASS whole-bank DOM census '+JSON.stringify(census));
    assert.deepEqual(errors,[]);
    assert.deepEqual(personalAccess,[],'even intercepted reads of personal storage are forbidden in the workshop');
    console.log('PASS transfer of control / fresh sheet / second room isolation / automatic reconnect / reload / room switch / 320px');
  } finally { await browser?.close(); backend?.kill(); await close(site); }
})().catch(error => { console.error(error); process.exitCode=1; });
