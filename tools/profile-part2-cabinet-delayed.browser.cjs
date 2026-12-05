'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const express = require(path.join(root, 'board-server/node_modules/express'));
const {LearningStore} = require('../board-server/learning-store');
const {createLearningApi} = require('../board-server/learning-api');
const {createTeachingRouter} = require('../board-server/learning-teaching');
const contracts = require('../board-server/learning-contracts');
const lessons = ['algebra','geometry','models','finance'].flatMap(name => require('../ege-profil/part-two/content-' + name));
const cases = [
  [13,'p14-trig-factors','Проверю оба множителя.'],
  [14,'p2-15-line-plane','Отмечу проекцию диагонали на основание.'],
  [15,'p16-cancelled-hole','Сохраню ограничение исходного знаменателя.'],
  [16,'h12-two-stage-balance','Запишу остатки долга в таблицу.'],
  [17,'p2-18-cevians','Сравню площади по общей высоте.'],
  [18,'param-hole','Сохраню запрещённую точку после сокращения.'],
  [19,'numbers-extremum','Обосную оценку и предъявлю пару, которая её достигает.']
];
const day = 86400000, initial = Date.parse('2026-11-03T07:00:00Z');
const listen = app => new Promise(resolve => {const s = app.listen(0,'127.0.0.1',() => resolve(s));});
const urlOf = server => 'http://127.0.0.1:' + server.address().port;
const close = server => new Promise(resolve => {server.closeAllConnections();server.close(resolve);});

async function taskLink(frame, hash) {
  await frame.locator('a[href="'+hash+'"]:visible').first().click();
  await frame.waitForFunction(h => location.hash===h, hash);
}
async function map(frame) {
  if (new URL(frame.url()).hash==='#map') await reloadFrame(frame);
  else await taskLink(frame,'#map');
  await frame.locator('#start-number').waitFor();
}
async function reloadFrame(frame) {
  await Promise.all([frame.waitForNavigation({waitUntil:'load'}),frame.evaluate(() => location.reload())]);
}
async function read(frame,id) {
  return frame.evaluate(async id => {const s=ProfilePartTwoApp.store;await s.flush();return s.read(id);},id);
}
async function submit(frame,task,correct) {
  const fields=frame.locator('#final-form input[type=text]');
  assert.equal(await fields.count(),task.final.length);
  for (const [i,f] of task.final.entries()) {
    // Keep relation fields grammatically valid so a wrong number is a real attempt.
    await fields.nth(i).fill(correct||f.answerFormat==='relation' ? String(f.answers[0]) : '997');
  }
  await frame.locator('#final-form button[type=submit]').press('Enter');
  if (correct) await frame.locator('#completion').waitFor();
  else await frame.waitForFunction(id => ProfilePartTwoApp.store.read(id).attempts.some(a=>a.kind==='final'&&!a.correct),task.id);
}
async function fromMap(frame,number,lesson,task,mode) {
  await map(frame);await frame.locator('#start-number').selectOption(String(number));
  await frame.locator('#start-skill').selectOption(lesson.id);await frame.locator('[data-start=guided]').click();
  await taskLink(frame,'#lesson/'+lesson.id);await taskLink(frame,'#task/'+task.id+'/'+mode);
  await frame.locator('#proof-draft').waitFor();
}
async function journey(page,origin,number,lessonId,draft) {
  const lesson=lessons.find(l=>l.id===lessonId),[first,second]=lesson.tasks;
  await page.goto(origin+'/learning/?role=student#home');
  await page.locator('a[href="#program-course=ege-profile"]').press('Enter');
  const catalogue=page.locator('[data-profile-second-part] a');await catalogue.first().waitFor();assert.equal(await catalogue.count(),7);
  await catalogue.nth(number-13).press('Enter');
  const element=page.locator('[data-public-workspace] iframe');await element.waitFor();
  assert((await element.getAttribute('sandbox')).split(' ').includes('allow-forms'));
  const frame=await (await element.elementHandle()).contentFrame();
  await frame.waitForFunction(n=>location.hash==='#fipi/2027/'+n,number);
  if (number===16) await frame.getByRole('link',{name:/решить №16 письменно/i}).press('Enter');
  await taskLink(frame,'#lesson/'+lesson.id);await taskLink(frame,'#task/'+first.id+'/guided');
  const setTime=ms=>page.clock.setFixedTime(new Date(ms));
  const due=frame.locator('[aria-labelledby="return-practice"] li').filter({has:frame.locator('a[data-delayed-task][href*="'+lesson.id+'"]')});
  const fresh=due.locator('[data-delayed-task]');
  await setTime(initial);await frame.locator('#proof-draft').fill(draft);await frame.locator('#proof-draft').blur();
  assert.equal((await read(frame,first.id)).drafts.proof,draft);await reloadFrame(frame);
  assert.equal(await frame.locator('#proof-draft').inputValue(),draft);
  await submit(frame,first,false);assert.equal((await read(frame,first.id)).completed,false);
  await submit(frame,first,true);const r=await read(frame,first.id);
  assert.equal(r.attempts.find(a=>a.kind==='final'&&a.correct).at,initial);assert.deepEqual(r.proofChecks,[]);
  const criteria=frame.locator('details').filter({has:frame.locator('[data-proof-check]')}).first();
  await criteria.locator(':scope > summary').press('Enter');await frame.locator('[data-proof-check]').first().check();
  await frame.waitForFunction(id=>ProfilePartTwoApp.store.read(id).proofChecks.length>0,first.id);
  await reloadFrame(frame);assert(await frame.locator('[data-proof-check]').first().isChecked());
  assert.match(await frame.locator('#completion').innerText(),/проверк|обоснован/i);
  await map(frame);assert.equal(await due.count(),0);
  // A saved but unfinished task never becomes fresh independent material.
  const reserved=lesson.tasks[4];await fromMap(frame,number,lesson,reserved,'independent');
  await frame.locator('#proof-draft').fill('Отложенный черновик');await frame.locator('#proof-draft').blur();
  assert.equal((await read(frame,reserved.id)).completed,false);
  await setTime(initial+3*day-1);await map(frame);assert.equal(await due.count(),0);
  await setTime(initial+3*day);await map(frame);assert.equal(await due.count(),1);assert.match(await due.innerText(),/3 дн/);
  if(number===19){
    // First attempt was wrong, second was correct. The 59 later wrong answers
    // displace that success from the 60-entry trace without changing its due date.
    await fromMap(frame,number,lesson,first,'guided');
    for(let i=1;i<=59;i++){
      await submit(frame,first,false);
      await frame.waitForFunction(([id,count])=>ProfilePartTwoApp.store.read(id).attemptCount===count,[first.id,2+i]);
    }
    const bounded=await read(frame,first.id);
    assert.equal(bounded.attempts.length,60);assert(!bounded.attempts.some(a=>a.kind==='final'&&a.correct));
    assert.equal(bounded.lastCorrectFinalAt,initial);await map(frame);assert.equal(await due.count(),1);
  }
  const transfer=due.locator('[data-delayed-transfer]');assert.match(await transfer.getAttribute('href'),/^#transfer-check\//);
  await transfer.press('Enter');await frame.locator('#transfer-base').waitFor();await map(frame);
  for (const task of lesson.tasks.slice(3).filter(t=>t.id!==reserved.id)) {
    assert.equal(await fresh.getAttribute('href'),'#task/'+task.id+'/independent');
    await fresh.press('Enter');await frame.locator('#proof-draft').waitFor();
    assert.equal((await read(frame,task.id)).attemptCount,0);await map(frame);
  }
  assert.equal(await fresh.getAttribute('href'),'#lesson/'+lesson.id);assert.match(await due.innerText(),/уже открыты/);
  await fromMap(frame,number,lesson,second,'guided');await submit(frame,second,false);
  await map(frame);assert.equal(await fresh.getAttribute('href'),'#lesson/'+lesson.id);
  await fromMap(frame,number,lesson,second,'guided');await submit(frame,second,true);
  assert.equal((await read(frame,second.id)).drafts.proof,'');await map(frame);assert.equal(await due.count(),0);
  await setTime(initial+6*day-1);await map(frame);assert.equal(await due.count(),0);
  await setTime(initial+6*day);await map(frame);assert.equal(await fresh.getAttribute('href'),'#lesson/'+lesson.id);
  assert(await frame.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
}

test('signed-in student can save written work and recheck all seven topics after 72 hours', {timeout:180000}, async t=>{
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'part-two-cabinet-'));
  const store=new LearningStore({filePath:path.join(folder,'test.sqlite'),contracts});
  const pupilApp=express();pupilApp.use(express.json({limit:'1mb'}));const cabinet=await listen(pupilApp);
  const trainerApp=express();
  // An ordinary embedded course must never start recording views merely because its parent sends a string.
  trainerApp.get('/test-host',(_req,res)=>res.send('<iframe src="/ege-profil/part-two/#task/numbers-extremum-4/independent"></iframe>'));
  trainerApp.use(express.static(root));const trainer=await listen(trainerApp);
  const origin=urlOf(cabinet),publicOrigin=urlOf(trainer);
  const learning=createLearningApi({store,publicOrigin:origin,secureCookies:false});
  pupilApp.get('/api/learning/status',(_q,r)=>r.json({...store.status(),trainerOrigin:publicOrigin}));
  pupilApp.use('/api/learning',learning.router);pupilApp.use('/api/learning',createTeachingRouter(learning));pupilApp.use(express.static(root));
  const teacher=store.bootstrap({name:'Учитель теста',login:'test_teacher'}).account;
  const {student,invitationToken}=store.createStudent(teacher,{name:'Ученик теста',login:'test_student'});
  store.writeStudentProfile(teacher.id,student.id,{course:'ege-profile',goal:null,focus:'',program:{grade:11,courseIds:['ege-profile']}},1,Date.now());
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
  t.after(async()=>{await browser.close();await close(cabinet);await close(trainer);store.close();fs.rmSync(folder,{recursive:true,force:true});});
  async function context(saved){
    const c=await browser.newContext({storageState:saved,viewport:{width:320,height:850},timezoneId:'Asia/Novosibirsk'});
    await c.route('**/*',r=>[origin,publicOrigin].includes(new URL(r.request().url()).origin)?r.continue():r.abort());return c;
  }
  const login=await context(),p=await login.newPage();await p.goto(origin+'/learning/#invite='+invitationToken);
  await p.locator('[name=password]').fill('0823');await p.locator('[name=confirm]').fill('0823');await p.locator('#auth-form [type=submit]').click();
  await p.locator('#navigation').waitFor();if(await p.locator('[data-mw-close]').isVisible())await p.locator('[data-mw-close]').click();
  const saved=await login.storageState();await login.close();
  const stand=await context(saved),check=await stand.newPage();
  await check.goto(publicOrigin+'/test-host');const child=await (await check.locator('iframe').elementHandle()).contentFrame();await child.locator('#proof-draft').waitFor();
  await check.evaluate(()=>document.querySelector('iframe').contentWindow.postMessage('mathexam:part-two-student-practice',location.origin));
  await taskLink(child,'#lesson/numbers-extremum');await taskLink(child,'#task/numbers-extremum-6/independent');
  assert.equal(await child.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('mathexam.part2.opened.'))),false);
  for(const target of ['/trainers/ege-part-two-workshop.html','/ege-profil/start/#fipi/2027/15','/ege-profil/part-two/planimetry-school.html']){
    await check.goto(origin+'/learning/#public-practice='+encodeURIComponent(target)+'&return=home');
    const f=check.locator('[data-public-workspace] iframe');await f.waitFor();assert(!(await f.getAttribute('sandbox')).split(' ').includes('allow-forms'));
  }
  await check.goto(origin+'/learning/#public-practice='+encodeURIComponent('https://outside.invalid/ege-profil/part-two/')+'&return=home');
  await check.getByRole('heading',{name:'Не удалось открыть тренажёр'}).waitFor();assert.equal(await check.locator('[data-public-workspace] iframe').count(),0);
  await stand.close();
  const external=await context(saved),externalPage=await external.newPage();
  await external.route(origin+'/api/learning/status',r=>r.fulfill({json:{available:true,durable:true,trainerOrigin:'https://outside.invalid'}}));
  await externalPage.goto(origin+'/learning/#public-practice='+encodeURIComponent('/ege-profil/part-two/#map')+'&return=home');
  const other=externalPage.locator('[data-public-workspace] iframe');await other.waitFor();
  assert(!(await other.getAttribute('sandbox')).split(' ').includes('allow-forms'));await external.close();
  for(const entry of cases)await t.test('№'+entry[0]+' от кабинета до отложенной проверки',async()=>{
    const c=await context(saved),page=await c.newPage();try{await journey(page,origin,...entry);}finally{await c.close();}
  });
});
