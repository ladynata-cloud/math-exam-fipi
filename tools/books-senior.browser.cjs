'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {createServer}=require('node:http');
const {chromium}=require('playwright');
const M=require('../school/peterson6/math.js');
const base=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json'};
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(base,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if (!file.startsWith(base+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const answers={
  10:['5','6','4','8','6','4','-15','39','3','-5','210','-5/12','-7/25','1/3','-15/17','-7/25','-6','-45','270','3','4/3','0','7','119','36','6','25','9','4','3','160','4','2','3','4','2','1'],
  11:['4','8','-4','-54','-4','-4','-3/4','-5','-13/12','10','0','-9','0.02','9','5','11','40','2/5','6','13','3']
};
async function within(page) {
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url());
}
async function nelin(page,origin,grade) {
  const units=require('../school/nelin/grade-'+grade+'.json');
  const target=origin+'/school/nelin/?grade='+grade+'#unit-1-check';
  await page.goto(target);
  await page.locator('#unit-1-transfer').waitFor();
  const launch=page.locator('#unit-1-transfer');
  await launch.fill('1/');
  await page.reload();
  assert.equal(await launch.inputValue(),'1/');
  await launch.press('Enter');
  assert.match(await page.locator('#unit-1-check .feedback').innerText(),/не потрачена/);
  await launch.fill(answers[grade][0]);
  await launch.press('Enter');
  assert.match(await page.locator('#unit-1-check .feedback').innerText(),/первой попытки/);
  for(const [i,lesson] of units.entries()){
    const q=lesson.transfer;
    const answer=answers[grade][i];
    assert(M.equal(q.answer,answer));
    assert(!M.equal(q.mistake.value,answer));
    const hash='#unit-'+lesson.section+'-check';
    if(i)await page.evaluate(hash=>{location.hash=hash;},hash);
    const form=page.locator(hash+' form');
    const input=form.locator('input');
    await input.fill(q.mistake.value);
    await input.press('Enter');
    const message=await form.locator('.feedback').textContent();
    assert(message.includes(q.mistake.hint.split(/\d+\/\d+/)[0]),[message,q.mistake.hint]);
    await form.locator('summary').click();
    assert(await form.locator('.hint p').isVisible());
    await input.fill(answer.replace('.',',').replace('-','−'));
    assert.equal(await form.locator('.feedback').textContent(),'');
    await input.press('Enter');
    assert.match(await form.locator('.feedback').innerText(),/после помощи/);
    await within(page);
  }
}
async function senior(page,origin,folder) {
  const alimov=folder==='alimov10-11';
  const url=origin+'/school/'+folder+'/';
  const answer=page.locator('#final-answer');
  const send=async v=>{await answer.fill(v);await answer.press('Enter');};
  const feedback=page.locator('#answer-feedback');
  await page.goto(url+'#home');
  if(alimov) {
    await page.locator('#exercise-number').fill('№ 277');
    await page.locator('#exercise-number').press('Enter');
    await page.locator('#number-result a').first().click();
  } else {
    await page.locator('#topic-search').fill('логарифм');
    await page.locator('#topic-level').selectOption('base');
    await page.locator('.lesson-card').first().click();
  }
  await page.locator('.breadcrumb a').click();
  if(alimov) {
    assert.equal(await page.locator('#exercise-number').inputValue(),'№ 277');
    await page.locator('#number-result a').first().waitFor();
  } else {
    assert.equal(await page.locator('#topic-search').inputValue(),'логарифм');
    assert.equal(await page.locator('#topic-level').inputValue(),'base');
  }
  await page.goto(url+(alimov?'#lesson/p19/0':'#lesson/p01/0'));
  await answer.waitFor();
  await page.locator('.side details').last().locator('summary').click();
  assert((await page.locator('.side a').count())>=3);
  await send('9/0');
  assert.match(await feedback.innerText(),/Знаменатель/);
  await send('4');
  assert.match(await feedback.innerText(),alimov?/под логарифмом/:/через ноль/);
  await answer.fill(alimov?'5':'6');
  assert.equal(await feedback.textContent(),'');
  await answer.press('Enter');
  assert.match(await page.locator('.task-heading .tag').innerText(),/исправления/);
  await within(page);
  await page.locator('.independent-next').click();
  const follow=page.locator('.task-heading .tag');
  await page.locator('.side-list .current[data-index="1"]').waitFor({state:'attached'});
  await send('abc');
  assert.match(await feedback.innerText(),/не потрачена/);
  await send(alimov?'10':'3/11');
  assert.equal(await follow.innerText(),'Самостоятельно');
  await page.locator('.independent-next').click();
  await page.locator('.side-list .current[data-index="2"]').waitFor({state:'attached'});
  if(!alimov) {
    await send('{-3;7/0}');
    assert.match(await feedback.innerText(),/Знаменатель.*не потрачена/);
    await send('-3;');
    assert.match(await feedback.innerText(),/не потрачена/);
    await send('-3');
    assert.match(await feedback.innerText(),/неполный/);
    await send('7;-3');
    assert.match(await follow.innerText(),/исправления/);
  }
  await page.goto(url+(alimov?'#lesson/p25/0':'#lesson/p39/1'));
  await page.locator('.side-list .current[data-index="'+(alimov?0:1)+'"]').waitFor({state:'attached'});
  await send(alimov?'4/5':'3');
  assert.match(await feedback.innerText(),alimov?/второй четверти/:/куб тройки/);
  await page.locator('[data-action="hint"]').click();
  assert(await page.locator('.problem>.help').isVisible());
  await page.locator('[data-action="guided"]').click();
  const field=page.locator('[data-step-input="0"]');
  await field.fill('999');await field.press('Enter');
  assert(await page.locator('#step-feedback-0').textContent());
  await field.fill('7');
  assert.equal(await page.locator('#step-feedback-0').textContent(),'');
  await page.locator('[data-action="step-hint"]').first().click();
  await within(page);
  await page.reload();
  assert.equal(await field.inputValue(),'7');
  await page.locator('[data-action="guided"]').click();
  await send(alimov?'-4/5':'-3');
  assert.match(await follow.innerText(),/помощью/);
}
async function checkTransfer(page,origin,folder) {
  const alimov=folder==='alimov10-11';
  const url=origin+'/school/'+folder+'/#lesson/';
  const send=async value=>{
    await page.fill('#final-answer',value);
    await page.press('#final-answer','Enter');
  };
  const visit=async route=>{
    await page.goto(url+route);
    await page.locator('.side-list .current[data-index="'+route.split('/')[1]+'"]').waitFor({state:'attached'});
  };
  const tag=page.locator('.task-heading .tag');
  const response=page.locator('#answer-feedback');
  // Different IDs and different sources can still represent the very same problem.
  const [first,second,answer]=alimov?['p15/2','p15/3','4']:['p61/1','p63/0','3pi/4'];
  await visit(first);
  await page.click('[data-action="hint"]');
  await send(answer);
  assert.match(await tag.innerText(),/помощью/);
  await visit(second);
  assert.equal(await page.locator('.detour').count(),0);
  await send(answer);
  assert.equal(await tag.innerText(),'Повторение');
  await page.reload();
  assert.equal(await tag.innerText(),'Повторение');
  assert.doesNotMatch(await page.locator('.problem').innerText(),/Верно, самостоятельно/);
  await within(page);
  if (!alimov) {
    await visit('p40/0');
    await send('6');
    assert.match(await response.innerText(),/знак перед последним/);
    assert.equal(await page.locator('.detour').count(),0);
    return;
  }
  await visit('p70/0');
  await page.click('[data-action="hint"]');
  await send('0,37');
  assert.equal(await page.locator('.independent-next').getAttribute('href'),'#lesson/p70/3');
  for(const i of [1,2]){
    await visit('p70/'+i);
    await send('0.37');
    assert.equal(await tag.innerText(),'Повторение');
  }
  // With fresh figures the same learner can still earn a first-try result.
  await page.click('.independent-next');
  await page.locator('.side-list .current[data-index="3"]').waitFor({state:'attached'});
  await send('28/80');
  assert.equal(await tag.innerText(),'Самостоятельно');
  await page.reload();
  assert.equal(await tag.innerText(),'Самостоятельно');
  await page.goto(origin+'/school/'+folder+'/#progress');
  const row=page.locator('tr').filter({hasText:'Статистическая вероятность'});
  assert.deepEqual(await row.locator('td').allTextContents(),['Статистическая вероятность','1','3','4']);
}
async function checkTransferHints(page,origin) {
  // Use a clean local progress record after the first-try test.
  const url=origin+'/school/alimov10-11/#lesson/';
  for(const [route,wrong,pattern] of [
    ['p04/3','-9',/квадратный корень/],['p17/3','3',/обратном порядке/],
    ['p23/3','5/13',/косинус/],['p40/3','-1',/минимум/],
    ['p41/3','7',/максимум/],['p70/3','0,65',/промахов/],
    ['p73/4','18',/сумма квадратов/],['p78/3','да',/равенство/]
  ]){
    await page.goto(url+route);
    await page.locator('.side-list .current[data-index="'+route.split('/')[1]+'"]').waitFor({state:'attached'});
    await page.fill('#final-answer',wrong);
    await page.press('#final-answer','Enter');
    assert.match(await page.locator('#answer-feedback').innerText(),pattern);
    await page.click('[data-action="hint"]');
    assert(await page.locator('.problem>.help').isVisible());
    await page.click('[data-action="guided"]');
    const steps=await page.evaluate(()=>window.AlimovCourse.lessons.find(l=>location.hash.startsWith('#lesson/'+l.id+'/')).tasks.at(-1).steps);
    for(const [i,step] of steps.entries()){
      const field=page.locator('[data-step-input="'+i+'"]');
      await field.fill('999');
      await field.press('Enter');
      await page.locator('[data-action="step-hint"][data-step="'+i+'"]').click();
      assert((await page.locator('.step:not(.completed) .help').innerText()).trim().length>0);
      await field.fill(step.answer);
      await field.press('Enter');
    }
    assert.match(await page.locator('.task-heading .tag').innerText(),/помощью/);
    await within(page);
  }
}

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    const origin='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
    for(const width of [320,1280]) {
      const context=await browser.newContext({viewport:{width,height:820}});
      const page=await context.newPage(), errors=[];
      page.setDefaultTimeout(6500);
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
      for(const folder of ['alimov10-11','nikolsky10']) await senior(page,origin,folder);
      for(const folder of ['alimov10-11','nikolsky10']) await checkTransfer(page,origin,folder);
      await page.evaluate(()=>localStorage.removeItem('mathexam.alimov10-11.2016.v1'));
      await checkTransferHints(page,origin);
      for(const grade of [10,11]) await nelin(page,origin,grade);
      assert.deepEqual(errors,[]);
      await context.close();
      console.log('SENIOR_PRACTICE_OK',width,'two course returns, typed errors and independent work, repeated problems, 8 contrast tasks, 58 Nelin transfers and targeted hints');
    }
  }finally{ await browser?.close(); server.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
