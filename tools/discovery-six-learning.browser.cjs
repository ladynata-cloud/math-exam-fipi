'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const bank = require('../trainers/discovery-workshop-transfer.js');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const offline = process.env.WORKSHOP_FILE;
const folder = process.env.ARTIFACT_DIR;
const pathname = offline ? '/six.html' : '/trainers/discovery-workshop.html';

async function run(browser,width,height) {
  const context = await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
  const problems = [];
  await context.route('**/*', route=>{
    const req = route.request(), url = new URL(req.url());
    if (offline && url.pathname!==pathname) problems.push('Offline request '+url.pathname);
    if (url.origin!==origin || req.method()!=='GET') return route.abort();
    const file = offline ? offline : path.resolve(root, '.'+url.pathname);
    if ((!offline && !file.startsWith(root+path.sep)) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) return route.abort();
    return route.fulfill({path:file});
  });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  page.on('pageerror',e=>problems.push(e.message));
  const $ = selector=>page.locator(selector);
  const open=async(topic,mode='')=>{
    await page.goto(origin+pathname+'?topic='+topic+mode);
    await $('#choose-transfer').waitFor();
  };
  const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal scroll');
  const enter=async(input,value)=>{await input.fill(String(value));await input.press('Enter')};
  const click=async selector=>$(selector).click();
  let count=0,wrong=0,changes=0,changeErrors=0;
  for (const [topic,cases] of Object.entries(bank)) {
    await open(topic);
    await click('#choose-transfer');
    for (const [i,task] of cases.entries()) {
      const tab=$('.task-switch button').nth(i);
      await tab.press('Enter');
      const box=$('#transfer-'+i),field=box.locator('input'),feedback=box.locator('.feedback');
      assert.equal(await box.locator('h2').innerText(),task.prompt);
      assert(await box.locator('.result').isHidden());
      await enter(field,'1/0');
      // Task 2 was opened while testing draft switching. The review during
      // task 1 applies to both seen tasks. A malformed input consumes neither.
      assert.equal(await box.locator('.note').innerText(),i===1?'Был переход к материалам темы.':'');
      await field.fill('7,5');
      await $('.task-switch button').nth(i===0?1:0).click();
      await tab.click();
      assert.equal(await field.inputValue(),'7,5');
      for (const [value,reply] of Object.entries(task.errors)) {
        await enter(field,value.replace('.',','));
        assert.equal(await feedback.innerText(),reply);
        assert(await box.locator('.result').isHidden());
        wrong++;
      }
      if (i===0) {
        await box.locator('button.secondary').first().press('Enter');
        assert.equal(await feedback.innerText(),task.hint);
        await click('#choose-discovery');
        await click('#choose-transfer');
        assert.equal(await feedback.innerText(),task.hint);
      }
      await enter(field,(100*task.answer)+'/100');
      assert.match(await feedback.innerText(),i===0?/после подсказки/:/после возврата/);
      assert.match(await box.locator('.note').innerText(),/Первый ответ/);
      assert.equal(await box.locator('.result p').first().innerText(),task.why);
      assert(await box.locator('.explain').isHidden());
      await box.locator('summary').press('Enter');
      assert.equal(await box.locator('.explain').innerText(),task.explain);
      assert(await field.isEditable()===false);
      count++;
      await fits();
      if (i===0 && folder) await page.screenshot({path:path.join(folder,topic+'-'+width+'-explain.png'),fullPage:true});
    }
    await open(topic);
    await click('#choose-transfer');
    for(const [i,task] of cases.entries()){
      await $('.task-switch button').nth(i).click();
      const box=$('#transfer-'+i);
      await enter(box.locator('input'),String(task.answer).replace('.',','));
      assert.match(await box.locator('.feedback').innerText(),/с первой попытки без подсказки/);
      await box.locator('.result .next-task').press('Enter');
      assert(await $('#transfer-'+((i+1)%cases.length)).isVisible());
    }
    // The optional follow-up can be solved without opening the explanation.
    const task=cases[2].change,probe=$('#transfer-3'),input=$('#result-3');
    assert.equal(await $('.task-switch button').count(),topic==='percent'?4:3);
    await $('.task-switch button').nth(2).press('Enter');
    assert(await $('#transfer-2 .explain').isHidden());
    await $('#transfer-2 .try-change').press('Enter');
    assert.equal(await $('.task-switch button').count(),topic==='percent'?5:4);
    assert.equal(await probe.locator('h2').innerText(),task.prompt);
    assert.equal(await input.inputValue(),'');
    await enter(input,'1/0');
    if(topic==='probability'){
      const reply=await probe.locator('.feedback').innerText();
      assert.match(reply,/точную дробь.*Знаменатель/);
      assert.doesNotMatch(reply,/запятую/);
    }
    assert.equal(await probe.locator('.note').innerText(),'');
    const repeated=String(cases[2].answer);
    await enter(input,repeated);
    assert(await probe.locator('.result').isHidden());
    assert((await probe.locator('.note').innerText()).includes(repeated));
    for (const [value,reply] of Object.entries(task.errors)) {
      await enter(input,value.replace('.',','));
      assert.equal(await probe.locator('.feedback').innerText(),reply);
      assert(await probe.locator('.result').isHidden());
      changeErrors++;
    }
    await enter(input,topic==='probability'?'14/38':String(task.answer).replace('-', '−'));
    assert.match(await probe.locator('.feedback').innerText(),/исправил/);
    assert.equal(await probe.locator('.result p').first().innerText(),task.why);
    await probe.locator('.next-task').press('Enter');
    assert(await $('#transfer-2').isVisible());
    await $('#transfer-2 .try-change').press('Enter');
    assert.equal(await $('.task-switch button').count(),topic==='percent'?5:4);
    assert(!await input.isEditable());
    assert((await probe.locator('.note').innerText()).includes(repeated));
    await probe.locator('summary').press('Enter');
    assert.equal(await probe.locator('.explain').innerText(),task.explain);
    await fits();
    changes++;
  }
  assert.deepEqual([count,wrong,changes,changeErrors],[18,74,6,26]);
  await open('percent');
  await click('#restart');
  await click('#choose-transfer');
  await enter($('#result-0'),'960');
  assert.match(await $('#transfer-message-0').innerText(),/с первой попытки без подсказки/);
  await open('percent');
  await click('#choose-transfer');
  await $('#result-0').fill('90');
  await $('.task-switch button').nth(1).click();
  await click('#choose-discovery');
  await click('#choose-transfer');
  await $('.task-switch button').first().click();
  assert.equal(await $('#result-0').inputValue(),'90');
  await enter($('#result-0'),'960');
  assert.match(await $('#transfer-message-0').innerText(),/после возврата/);
  await open('probability','&start=practice');
  for (const value of [8,2,'1/4']) {
    await enter($('#answer'),value);
    if(value==='1/4')assert.match(await $('#feedback').innerText(),/2\/8 = 1\/4 = 0,25/);
    await click('#next-step');
  }
  await click('#choose-discovery');
  await $('#controls button').first().click();
  for (const value of [20,20,200])await page.getByRole('button',{name:value+' опытов',exact:true}).click();
  const lastPrompt=await $('#observation').innerText();
  await click('#choose-transfer');await click('#choose-discovery');
  assert.equal(await $('#observation').innerText(),lastPrompt);
  assert.match(lastPrompt,/Обязательно ли/);
  const series=await $('.sample-results li').allInnerTexts();
  assert.equal(series.length,3);
  for(const row of series){
    const [n,green,orange]=row.match(/\d+/g).map(Number);
    assert.equal(green+orange,n);
  }
  assert(await $('#to-practice').isEnabled());
  await click('#to-practice');
  assert.match(await $('#question').innerText(),/оранжевого/);
  await open('derivative');
  const slider=$('#controls input');
  await slider.fill('0');
  assert(await $('#to-practice').isDisabled());
  assert.match(await $('#observation').innerText(),/не определена/);
  await slider.fill('-0.5');await slider.fill('0.5');await slider.fill('0');
  assert(await $('#to-practice').isEnabled());
  assert.match(await $('#observation').innerText(),/стремится к 2/);
  await open('section');
  for (const [v,n] of [['0.5',3],['1',3],['1.05',6],['1.95',6],['2',3],['2.5',3]]) {
    await slider.fill(v);
    const cube=$('#visual').getByRole('img',{name:'Сечения куба',exact:true});
    assert(await cube.isVisible());
    assert.equal(await cube.getAttribute('aria-describedby'),'cube-plane-description');
    const description=await cube.locator('desc#cube-plane-description').textContent();
    assert(description.includes('x + y + z = '+v.replace('.',',')+'.'),description);
    assert.equal(await $('#visual svg circle').count(),n);
  }
  await open('percent','&start=practice');
  await enter($('#answer'),'8');
  await click('#choose-discovery');await click('#choose-practice');
  assert(await $('#answer').isDisabled());
  assert(await $('#next-step').isVisible());
  for (const v of [120,85,680]) {await click('#next-step');await enter($('#answer'),v)}
  await click('#next-step');await click('#next-example');
  await $('#answer').fill('15');
  await click('#choose-discovery');await click('#choose-practice');
  for (const v of [15,600,60,900]) {await enter($('#answer'),v);await click('#next-step')}
  assert.match(await $('#summary-text').innerText(),/3 разных шагов.*5 разных шагов/);
  await click('#transfer-after');
  assert(await $('#transfer-4').isVisible(),'Direct percentage is offered before reverse percentage');
  assert(await $('#transfer-4 .explain').isHidden());
  await enter($('#result-4'),'150');
  assert.match(await $('#transfer-message-4').innerText(),/размер скидки/);
  await enter($('#result-4'),'1100');
  assert.match(await $('#transfer-message-4').innerText(),/исправил/);
  await $('#transfer-4 .next-task').press('Enter');
  assert(await $('#transfer-0').isVisible());
  await click('#choose-practice');
  assert(await $('#summary').isVisible());
  // A score screen and a blank step without a model contain no new
  // explanation. Earlier support still belongs in the record.
  await click('#choose-transfer');
  await $('#result-0').fill('96');
  for(const screen of ['score','blank']){
    await click('#choose-practice');
    if(screen==='blank')await click('#next-example');
    assert(await $('#visual').isHidden());
    assert.equal(await $('#summary').isVisible(),screen==='score');
    await click('#choose-transfer');
    assert.equal(await $('#result-0').inputValue(),'96');
    assert.doesNotMatch(await $('#transfer-0 .note').innerText(),/переход к материалам/);
  }
  await enter($('#result-0'),'960');
  assert.equal(await $('#transfer-message-0').innerText(),'В этой задаче число верно с первой попытки без подсказки.');
  assert.equal(await $('#transfer-0 .route-history').innerText(),'В предыдущих заданиях были пояснения.');
  assert(await $('#transfer-0 .route-history').isVisible());
  await $('.task-switch button').nth(1).press('Enter');
  await click('#choose-practice');await click('#hint');await click('#choose-transfer');
  await enter($('#result-1'),'420');
  assert.match(await $('#transfer-message-1').innerText(),/после возврата/);
  // Requesting a hint before the next task is different from requesting
  // it while solving that task. A non-numeric entry only reports format.
  for(const action of ['hint','format','generic']){
    await open('percent');await click('#choose-transfer');
    await $('.task-switch button').nth(2).press('Enter');
    await enter($('#result-2'),'806');
    await click('#choose-practice');
    if(action==='hint')await click('#hint');
    else await enter($('#answer'),action==='format'?'1/0':'99999');
    await click('#choose-transfer');await click('#transfer-2 .try-change');
    await enter($('#result-3'),'266');
    const prior=action==='hint';
    assert.equal(await $('#transfer-message-3').innerText(),'В этой задаче число верно с первой попытки без подсказки.');
    assert.equal(await $('#transfer-3 .route-history').isVisible(),prior);
    assert.equal(await $('#transfer-message-3').getAttribute('data-outcome'),'first');
  }
  // The answers used to coincide (900); keep testing the same boundary
  // with distinct numbers. Switching alone provides no help. Viewing the
  // worked solution, a targeted explanation or a hint must not earn credit.
  for (const action of ['switch','hint','targeted','solution']){
    await open('percent','&start=practice');
    const step=async n=>{await enter($('#answer'),n);await click('#next-step')};
    for(const n of [8,120,85,680])await step(n);
    await click('#next-example');
    for(const n of [15,600,60])await step(n);
    await $('#answer').fill('90');
    await click('#choose-transfer');
    if(action==='hint')await $('#transfer-0 button.secondary').first().click();
    if(action==='targeted')await enter($('#result-0'),'938,4');
    if(action==='solution'){
      await enter($('#result-0'),'960');
      await page.evaluate(()=>{
        document.querySelector('#transfer-0 summary').click();
        document.getElementById('choose-practice').click();
      });
    }else await click('#choose-practice');
    assert.equal(await $('#answer').inputValue(),'90');
    await step(900);
    const score=(await $('#summary-text').innerText()).match(/\d+/g).map(Number);
    assert.deepEqual(score,action==='switch'?[4,4]:[3,5],action);
  }
  for (const action of ['switch','hint','targeted','solution']){
    await open('percent');await click('#choose-transfer');
    await $('#result-0').fill('90');
    await $('.task-switch button').nth(1).click();
    if(action==='hint')await $('#transfer-1 button.secondary').first().click();
    if(action==='targeted')await enter($('#result-1'),'450');
    if(action==='solution'){
      await enter($('#result-1'),'420');await click('#transfer-1 summary');
    }
    await $('.task-switch button').first().click();
    await click('#topics [aria-current="page"]');
    assert.equal(await $('#result-0').inputValue(),'90');
    await enter($('#result-0'),'960');
    assert.match(await $('#transfer-message-0').innerText(),
      action==='switch'?/с первой попытки без подсказки/:/после возврата/);
  }
  // Both buttons must keep the data from the completed experiment.
  for (const next of ['#choose-practice','#to-practice']){
    await open('percent');
    await $('#controls input').fill('25');
    await click(next);
    assert.match(await $('#problem').innerText(),/2000.*25%/);
    await $('#answer').fill('17,5');
    await click('#choose-discovery');
    await $('#controls button').first().press('Enter');
    assert.equal(await $('#controls input').inputValue(),'0');
    await click('#restart');
    assert(await $('#reset-prompt').isVisible());
    await page.keyboard.press('Escape');
    await click('#choose-practice');
    assert.equal(await $('#answer').inputValue(),'17,5');
    await click('#choose-transfer');
    await $('#result-0').fill('11');
    await $('#transfer-0 button.secondary').first().click();
    await click('#restart');await click('#keep-work');
    assert.equal(await $('#result-0').inputValue(),'11');
    await click('#restart');await click('#reset-steps');
    assert(await $('#discovery').isVisible());
    await click('#choose-practice');
    assert.equal(await $('#answer').inputValue(),'');
    await click('#choose-transfer');
    assert.equal(await $('#result-0').inputValue(),'11');
    await enter($('#result-0'),'960');
    assert.match(await $('#transfer-message-0').innerText(),/после подсказки/);
  }
  // Reporting a prediction is optional and cannot advance a solved step.
  await open('percent');
  await $('#controls input').fill('25');
  assert.equal(await $('#investigation .comparison').innerText(),'');
  assert(await $('#to-practice').isEnabled());
  await $('#investigation button').nth(1).press('Enter');
  const comparison=await $('#investigation .comparison').innerText();
  assert.match(comparison,/2000 ₽ = 500 ₽[\s\S]*1500 ₽ = 375 ₽[\s\S]*1875 ₽[\s\S]*125 ₽/);
  await fits();
  if(folder)await page.screenshot({path:path.join(folder,'percent-'+width+'-bases.png'),fullPage:true});
  await click('#choose-practice');await click('#choose-discovery');
  assert.equal(await $('#investigation .comparison').innerText(),comparison);
  await $('#controls input').press('ArrowRight');
  assert(await $('#investigation').isHidden());
  await $('#controls input').press('ArrowLeft');
  assert.equal(await $('#investigation .comparison').innerText(),'');
  await open('percent','&start=practice');
  const solve=async raw=>{await enter($('#answer'),raw);await $('#next-step').press('Enter')};
  await solve('8 ₽');await solve('120 руб.');
  assert.equal(await $('#answer-unit').innerText(),'%');
  assert.doesNotMatch(await $('#visual').innerText(),/85/);
  assert.doesNotMatch(await $('.hundred').getAttribute('aria-label'),/85/);
  await enter($('#answer'),'85 ₽');
  assert.match(await $('#feedback').innerText(),/в процентах/);
  await solve('85%');
  await enter($('#answer'),'120,000000000000001');
  assert.doesNotMatch(await $('#feedback').innerText(),/сумма скидки/);
  await enter($('#answer'),'240/2 ₽');
  assert.match(await $('#feedback').innerText(),/сумма скидки/);
  await enter($('#answer'),'85');
  assert.match(await $('#feedback').innerText(),/доля оплаты/);
  await solve('680');
  await click('#next-example');
  await enter($('#answer'),'не число');
  await solve('15');
  await enter($('#answer'),'600%');
  assert(await $('#next-step').isHidden());
  for(const n of ['600 ₽','60 %','900 ₽'])await solve(n);
  assert.match(await $('#summary-text').innerText(),/3 разных шагов.*5 разных шагов/);
  await open('pythagoras');
  assert.equal(await $('#visual rect').count(),25);
  const rearrange=$('#controls button').first();
  await rearrange.press('Enter');
  assert.match(await $('#visual').innerText(),/9 см² \+ 16 см² = 25 см²/);
  assert.match(await $('#observation').innerText(),/один треугольник/);
  await $('#investigation summary').press('Enter');
  assert.equal(await $('#investigation svg').count(),2);
  assert.equal(await $('#investigation polygon').count(),8);
  const adjust=$('#investigation input');
  await adjust.press('End');
  assert.equal(await adjust.inputValue(),'150');
  assert.match(await $('#investigation .identity').innerText(),/a² \+ b² = c²/);
  await fits();
  if(folder)await page.screenshot({path:path.join(folder,'pythagoras-'+width+'-proof.png'),fullPage:true});
  await click('#choose-practice');await click('#choose-discovery');
  assert(await adjust.isVisible());
  assert.equal(await adjust.inputValue(),'150');
  await rearrange.press('Enter');
  assert(await $('#investigation').isHidden());
  assert.equal(await $('#visual rect').count(),25);
  await open('pythagoras','&start=practice');
  await enter($('#answer'),'36 см');
  assert.match(await $('#feedback').innerText(),/площадь/);
  for (const n of ['36 см²','64см^2','100см2'])await solve(n);
  await enter($('#answer'),'100');
  assert.match(await $('#feedback').innerText(),/площадь/);
  await enter($('#answer'),'10 см²');
  assert.match(await $('#feedback').innerText(),/длина/);
  await solve('10 см');
  // Check all drafts, not just the first two. A support action for the
  // third item must not turn into first-try credit after switching tabs.
  for(const [id,oldKey,newKey,wrongUnit] of [['percent',900,'806 ₽','806%'],['pythagoras',24,'7 м','7 м²']]){
    await open(id);
    await click('#choose-transfer');
    await enter($('#result-0'),oldKey);
    assert(await $('#transfer-0 .result').isHidden());
    await $('.task-switch button').nth(2).press('Enter');
    await enter($('#result-2'),'1/0');
    assert.equal(await $('#transfer-2 .note').innerText(),'');
    await enter($('#result-2'),wrongUnit);
    assert.match(await $('#transfer-message-2').innerText(),/единицу/);
    assert(await $('#transfer-2 .result').isHidden());
    await $('.task-switch button').first().press('Enter');
    await $('.task-switch button[aria-controls="transfer-2"]').press('Enter');
    assert(await $('#transfer-2').isVisible());
    assert.equal(await $('#result-2').inputValue(),wrongUnit);
    await enter($('#result-2'),newKey);
    assert.match(await $('#transfer-message-2').innerText(),/исправил/);
    await open(id);
    await click('#choose-transfer');
    await $('.task-switch button[aria-controls="transfer-2"]').press('Enter');
    assert(await $('#transfer-2').isVisible());
    await $('#transfer-2 button.secondary').first().press('Enter');
    await enter($('#result-2'),newKey);
    assert.match(await $('#transfer-message-2').innerText(),/после подсказки/);
    await fits();
  }
  // The physical run halves when each grid cell is worth two x units.
  // The points, equation and entry into practice must remain the same.
  await open('graph');
  await $('#controls input').first().fill('-1');
  await $('#controls input').last().fill('2');
  const points=()=>$('#visual svg circle').evaluateAll(list=>list.map(p=>[p.getAttribute('aria-label'),Number(p.getAttribute('cx'))]));
  const before=await points();
  await $('#x-scale').press('Enter');
  const after=await points();
  assert.deepEqual(before.map(p=>p[0]),after.map(p=>p[0]));
  assert(before[1][1]>before[0][1]);
  assert.equal(before[1][1]-before[0][1],2*(after[1][1]-after[0][1]));
  assert.match(await $('#visual').innerText(),/Шаг по x — 2/);
  await fits();
  if(folder)await page.screenshot({path:path.join(folder,'graph-'+width+'-scale.png'),fullPage:true});
  await click('#choose-transfer');await click('#choose-discovery');
  assert.deepEqual(await points(),after);
  await click('#to-practice');
  assert.doesNotMatch(await $('#visual').innerText(),/y\s*=/);
  for(const v of [3,-3,-1,0])await solve(v);
  await open('graph','&start=practice');
  await solve(4);await solve(8);
  await enter($('#answer'),8);
  assert.match(await $('#feedback').innerText(),/за весь путь/);
  assert(await $('#next-step').isHidden());
  await solve(2);await solve(3);
  await click('#choose-transfer');
  for(const [i,wrong,correct] of [[1,10,'8,5 мин'],[2,2,'7/2']]){
    await $('.task-switch button').nth(i).press('Enter');
    await enter($('#result-'+i),wrong);
    assert.equal(await $('#transfer-message-'+i).innerText(),bank.graph[i].errors[wrong]);
    await enter($('#result-'+i),correct);
    assert.match(await $('#transfer-message-'+i).innerText(),/исправил/);
  }
  await open('probability');
  const controls=$('#controls button');
  for(const i of [1,1,0])await controls.nth(i).press('Enter');
  assert.deepEqual(await $('.trial-mark').evaluateAll(list=>list.map(m=>m.style.left)),['60%','60%']);
  const reply=$('.trial-reply');
  assert.equal(await reply.innerText(),'');
  await $('#investigation button').first().press('Enter');
  const counterexample=await reply.innerText();
  assert.match(counterexample,/Условный пример[\s\S]*108.*54 %.*110.*55 %.*118.*59 %/);
  await fits();
  if(folder)await page.screenshot({path:path.join(folder,'probability-'+width+'-series.png'),fullPage:true});
  await click('#choose-transfer');await click('#choose-discovery');
  assert.equal(await reply.innerText(),counterexample);
  await controls.last().press('Enter');
  assert.equal(await $('.sample-results li').count(),0);
  assert(await $('#to-practice').isDisabled());
  // A wrong percentage is a numeric attempt, just like a wrong fraction.
  for(const [i,wrong,correct] of [[0,'55 %','45 %'],[2,'45%','35 %'],[2,'34,999999999999999999999 %','7/20'],[2,'1/0','35%']]){
    await open('probability');await click('#choose-transfer');
    await $('.task-switch button').nth(i).press('Enter');
    await enter($('#result-'+i),wrong);
    assert(await $('#transfer-'+i+' .result').isHidden());
    if(wrong==='45%')assert.match(await $('#transfer-message-'+i).innerText(),/частота/);
    await enter($('#result-'+i),correct);
    assert.match(await $('#transfer-message-'+i).innerText(),wrong==='1/0'?/с первой попытки/:/исправил/);
    if(wrong!=='1/0')assert((await $('#transfer-'+i+' .note').innerText()).includes(wrong));
  }
  // An abbreviated or written unit must not change the first numerical attempt.
  for(const raw of ['10 мин','10 минут','10 л']){
    await open('graph');await click('#choose-transfer');
    await $('.task-switch button').nth(1).press('Enter');
    await enter($('#result-1'),raw);
    assert.match(await $('#transfer-message-1').innerText(),raw==='10 л'?/единицу/:/12 л/);
    assert(await $('#result-1').evaluate(input=>input===document.activeElement));
    await enter($('#result-1'),'8,5 минуты');
    assert.match(await $('#transfer-message-1').innerText(),/исправил/);
    assert.equal(await $('#transfer-1 .note').innerText(),'Первый ответ — '+raw+'.');
  }
  // Keep the timing of the first hint, even when a learner requests a second
  // hint after a numerical attempt. A malformed fraction is not a number.
  for(const before of [true,false]){
    await open('probability');await click('#choose-transfer');
    await $('.task-switch button').nth(2).press('Enter');
    const help=$('#transfer-2 button.secondary').first();
    await enter($('#result-2'),'1/0');
    if(before)await help.press('Enter');
    await enter($('#result-2'),'45 процентов');
    assert.match(await $('#transfer-message-2').innerText(),/частота/);
    await help.press('Enter');
    await enter($('#result-2'),'35 процентов');
    assert.match(await $('#transfer-message-2').innerText(),/после подсказки/);
    const note=await $('#transfer-2 .note').innerText();
    assert.match(note,/Первый ответ — 45 процентов/);
    assert.match(note,before?/до первой попытки/:/после первой попытки/);
    await $('.task-switch button').nth(1).press('Enter');
    assert.equal(await $('#transfer-1 .note').innerText(),'');
    await enter($('#result-1'),'15 шаров');
    assert.equal(await $('#transfer-message-1').innerText(),'В этой задаче число верно с первой попытки без подсказки.');
    assert(await $('#transfer-1 .route-history').isVisible());
    assert.equal(await $('#transfer-1 .route-history').innerText(),'В предыдущих заданиях были пояснения.');
    // Task one was already open when assistance was provided in task three.
    await $('.task-switch button').first().press('Enter');
    await enter($('#result-0'),'90/2 процентов');
    assert.match(await $('#transfer-message-0').innerText(),/после возврата/);
    assert(await $('#transfer-0 .route-history').isHidden());
    await fits();
  }
  // A review must count even if the next click beats the toggle event.
  // Neither toggle nor a later layout pass should pull focus back.
  await open('graph');await click('#choose-transfer');
  await $('.task-switch button').nth(1).press('Enter');
  await $('#result-1').fill('8,5');
  await $('.task-switch button').first().press('Enter');
  await enter($('#result-0'),'-5');
  const switched=await page.evaluate(async()=>{
    const summary=document.querySelector('#transfer-0 summary');
    summary.focus();summary.click();
    const next=document.querySelector('[aria-controls="transfer-1"]');
    next.click();
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return document.activeElement===next&&summary.parentElement.open;
  });
  assert(switched,'late layout stole focus from the new task');
  assert.equal(await $('#result-1').inputValue(),'8,5');
  await $('#result-1').press('Enter');
  assert.match(await $('#transfer-message-1').innerText(),/после возврата/);
  // Native maxlength used to truncate the last digit or the wrong unit.
  await open('probability','&start=practice');
  const tooLong='8,'+'0'.repeat(45)+'1';
  await enter($('#answer'),tooLong);
  assert.equal(await $('#answer').inputValue(),tooLong);
  assert.match(await $('#feedback').innerText(),/слишком длинная/);
  assert(await $('#next-step').isHidden());
  await solve('8 шт.');await solve(2);
  await enter($('#answer'),'0,25'+'0'.repeat(32)+'1');
  assert(await $('#next-step').isHidden());
  await solve('25 %');await solve('75%');
  for(const [i,raw,correct] of [[0,'0,45'+'0'.repeat(32)+'1','45%'],[1,'15'+' '.repeat(35)+'%','15 шт.']]){
    await open('probability');await click('#choose-transfer');
    await $('.task-switch button').nth(i).press('Enter');
    const field=$('#result-'+i);
    await enter(field,raw);
    assert.equal(await field.inputValue(),raw);
    assert(await $('#transfer-'+i+' .result').isHidden());
    if(i===1)assert.match(await $('#transfer-message-1').innerText(),/единицу/);
    await fits();
    await enter(field,correct);
    assert.match(await $('#transfer-message-'+i).innerText(),/исправил/);
  }
  await open('derivative','&start=practice');
  await solve('2,25');await solve('1');
  for(const raw of ['-1,25','-2,5','3']){
    await enter($('#answer'),raw);
    assert(await $('#next-step').isHidden());
  }
  await solve('5/2');
  assert.equal(await $('#visual svg circle').count(),1);
  assert.match(await $('#visual svg').getAttribute('aria-label'),/Касательная/);
  if(width===320){
    // The correct explanation and its Next button should fit even after
    // a hint, a change of usable height and a keyboard submission.
    await page.setViewportSize({width,height:320});
    await $('#hint').press('Enter');
    await enter($('#answer'),'3');
    assert(await page.evaluate(async()=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const button=document.getElementById('next-step');
      return document.activeElement===button&&button.getBoundingClientRect().bottom<=innerHeight+1&&
        document.getElementById('feedback').getBoundingClientRect().top>=-1;
    }),'derivative feedback or next button is outside the short viewport');
    await page.keyboard.press('Enter');
    assert(await $('#summary').isVisible());
    await page.setViewportSize({width,height});
  }else await solve('3');
  await open('section','&start=practice');
  for(const [i,row] of [[0,[3,'1/2',1,9]],[1,[3,'1/2',7,9]]]){
    if(i){await click('#next-example');await click('#show-model')}
    await solve(row[0]);
    // A vertical SVG line has a zero-width bounding box even with a
    // visible stroke. Inspect its paint and the projected endpoints.
    assert(await $('#visual .chosen-edge').evaluate((edge,vertical)=>{
      const css=getComputedStyle(edge);
      return edge.checkVisibility({opacityProperty:true,visibilityProperty:true})&&
        css.stroke!=='none'&&parseFloat(css.strokeWidth)>=5&&edge.getTotalLength()>100&&
        (edge.x1.baseVal.value===edge.x2.baseVal.value)===Boolean(vertical);
    },i));
    await solve(row[1]);
    if(i){
      await enter($('#answer'),1);
      assert(await $('#next-step').isHidden());
    }
    await solve(row[2]);await solve(row[3]);
  }
  await fits();
  assert.deepEqual(problems,[]);
  console.log((offline?'OFFLINE':'SOURCE'),'PASS',width,count,'new problems,',wrong,'targeted errors, fresh and assisted states, repeated trials, derivatives, sections, return, units, price bases and area proof, slopes and frequency, intact pasted answers, Russian units and hint timing, fast switch, short viewport,',changes,'changed conditions,',changeErrors,'additional error checks, step support and score-only returns');
  await context.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
  try{for(const [w,h] of [[320,740],[390,844],[1280,900]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
