'use strict';
// Run with node tools/oge-honest-results.browser.cjs after installing Playwright Chromium.
// All requests stay local. Each viewport gets an independent storage context.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const open = (page, name) => page.goto(origin + '/trainers/oge-task' + name + '.html');
const settings = page => page.getByText('Выбрать тему · мои результаты', {exact:true}).first().click();
const progress = page => page.evaluate(()=>CP.readAll());
const fit = async page => {
  const overflow = await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  assert.ok(overflow<=2, 'page overflow: '+overflow+' px');
};

async function graphs(page) {
  await open(page,'11-graphs-trainer');
  await settings(page);
  const select = type => page.locator('[data-t="'+type+'"]').click();
  const submit = async () => {
    await page.locator('#m4-answer').fill(await page.evaluate(() => M4.task.key.join('')));
    await page.locator('#m4-check').click();
  };
  await select('t41');
  await page.locator('#m4-hint').click();
  await submit();
  assert.equal(await page.evaluate(()=>CP.ext().matchFirst),undefined);
  assert.equal(await page.evaluate(()=>CP.ext().withoutHelp?.oge),undefined);
  await select('t43');
  for (let n=0;n<3;n++) {
    if (n) await page.locator('#m4-next').click();
    await submit();
  }
  await page.locator('#task11-more summary').first().click();
  const tab = n => page.locator('[data-m="m'+n+'"]').click();
  const report = page.locator('#m5-map .skill:last-child');
  await tab(5);
  assert.match(await report.innerText(),/1 из 5/);
  assert.doesNotMatch(await report.innerText(),/освоено/);
  for (const type of ['t41','t42','t44','t45']) {
    await fit(page);
    // In mixed practice the first type is available only by explicit choice.
    await report.locator('[data-practice-type="'+type+'"]').click();
    assert.equal(await page.evaluate(()=>M4.task.type),type);
    assert.equal(await page.locator('#m4-answer').inputValue(),'');
    await submit();
    await tab(5);
  }
  assert.equal(await report.locator('[data-practice-type]').count(),0);
  assert.match(await report.innerText(),/освоено/);
  // Read the generated key without changing the generated task or scoring.
  await page.evaluate(() => {
    const generate = buildQuiz11;
    buildQuiz11 = () => (window.quizSample = generate());
  });
  await tab(6);
  for (const score of [10,8,0]) {
    await page.locator(score===10 ? '#m6-start' : '#m6-again').click();
    for(let n=0;n<10;n++) {
      const {key,type}=await page.evaluate(i=>({key:window.quizSample[i].key,type:window.quizSample[i].type}),n);
      if(!score || (score===8 && type==='t44')) [key[0],key[1]]=[key[1],key[0]];
      await page.locator('#m6-answer').fill(key.join(''));
      await page.locator('#m6-ok').click();
      await page.locator('#m6-next').click();
    }
    assert.equal(await page.locator('#m6-box h2').innerText(),score+' / 10');
    await tab(5);
    assert.equal(await page.locator('#m5-quiz b').innerText(),score+' из 10');
    assert.equal(await page.locator('#m5-quiz li').count(),(10-score)/2);
    if(score===8){
      assert.match(await page.locator('#m5-quiz').innerText(),/Гиперболы/);
      assert.doesNotMatch(await report.innerText(),/освоено/);
      assert.equal(await report.locator('button').getAttribute('data-practice-type'),'t44');
    }
    assert.match(await report.innerText(),/7 из 7/);
    await tab(6);
  }
  await page.reload();
  await page.locator('#task11-more summary').first().click();
  await tab(5);
  assert.match(await page.locator('#m5-quiz').innerText(),/0 из 10/);
  assert.doesNotMatch(await report.innerText(),/освоено/);
  assert.match(await report.innerText(),/Повтори/);
  assert.deepEqual(await page.evaluate(()=>CP.ext().withoutHelp.oge),{total:7,first:7});
  assert.equal(await page.evaluate(()=>CP.readAll()[TID].best),10);
  assert.equal(await page.evaluate(()=>CP.readAll()[TID].runs),3);
}

async function proof(page) {
  await open(page,'24-proofs');
  const card = (kind,i) => page.locator(".pool button[onclick*=\"i:"+i+"}\"][onclick*=\"'"+kind+"'\"]").click();
  for(let run=0;run<3;run++){
    await page.evaluate(()=>startStudy('t14'));
    if(!run) await card('s',2);
    for(const i of [1,0,2,3]) await card('s',i);
    assert.equal(await page.evaluate(()=>weakTop().includes('t14')),run<2);
  }
  await settings(page);
  await page.getByRole('button',{name:'Зачёт',exact:true}).click();
  const start = () => page.locator('[onclick="startExam()"]').click();
  await start();
  const first=await page.evaluate(()=>ST.queue);
  assert.ok(!first.includes('t14'));
  assert.equal(await page.evaluate(()=>TASKS.every(t=>t.traps.every((_,i)=>
    proofTrap(t,i)==='Эта карточка не подходит.'))),true);
  for(let n=0;n<5;n++){
    const [trap,start,count]=await page.evaluate(()=>{
      const phase=phasesOf(curTask()).find(p=>p.x.length);
      return [phase.x[0],phase.s[0],curTask().steps.length];
    });
    for(let i=0;i<start;i++) await card('s',i);
    assert.equal(await page.locator('#view .hinthelp, #view [onclick="useHint()"]').count(),0);
    await card('x',trap);
    assert.equal((await page.locator('.pool .dead .dmsg').innerText()).trim(),'✗ Эта карточка не подходит.');
    if(n===0){
      const history=await progress(page);
      const state=()=>page.evaluate(()=>[ST.qi,ST.queue,ST.order,[...ST.dead],ST.err,ST.hints]);
      const before=await state();
      await page.getByRole('button',{name:'Зачёт',exact:true}).click();
      assert.deepEqual(await state(),before);
      await page.getByRole('button',{name:'Справочник',exact:true}).click();
      await page.getByRole('button',{name:'Зачёт',exact:true}).click();
      assert.deepEqual(await state(),before);
      assert.deepEqual(await progress(page),history);
      assert.equal((await page.locator('.pool .dead .dmsg').innerText()).trim(),'✗ Эта карточка не подходит.');
    }
    for(let i=start;i<count;i++) await card('s',i);
    assert.match(await page.locator('#view').innerText(),/разбор ошибок/i);
    assert.doesNotMatch(await page.locator('#view').innerText(),/Эта карточка не подходит/);
    await page.locator('[onclick="nextTask()"]').click();
  }
  assert.match(await page.locator('.fin').innerText(),/Без промахов — 0 из 5/);
  const summary=await page.locator('.fin').innerText(),status=await page.locator('#succ').innerText();
  const history=await progress(page);
  await page.getByRole('button',{name:'Справочник',exact:true}).click();
  await page.getByRole('button',{name:'Зачёт',exact:true}).click();
  assert.equal(await page.locator('.fin').innerText(),summary);
  assert.equal(await page.locator('#succ.show').innerText(),status);
  assert.deepEqual(await progress(page),history);
  await page.getByRole('button',{name:'Пройти ещё раз',exact:true}).click();
  assert.equal(await page.locator('[onclick="startExam()"]').isVisible(),true);
  await page.reload();
  await settings(page);
  await page.getByRole('button',{name:'Зачёт',exact:true}).click();
  await start();
  const second=await page.evaluate(()=>ST.queue);
  assert.equal(second.length,5);
  assert.ok(second.every((id,i)=>id!==first[i]));
}

async function geometry(page) {
  await open(page,'25-geometry');
  await settings(page);
  const tab=name=>page.locator('[data-tab="'+name+'"]').click();
  const action=name=>page.locator('[data-act="exam-'+name+'"]');
  // Reproduce an exact collision with a draft and with every first worked
  // example, without modifying the question builder or the answer checker.
  const collide=page.viewportSize().width===320;
  const draft=page.locator('#panel-train input[data-ai]').first();
  const refPractice=id=>page.locator('#panel-ref [data-act="train-this"][data-id="'+id+'"]').click();
  if(collide){
    await page.evaluate(()=>{window.savedRandom=Math.random; Math.random=()=>0;});
    await tab('ref');
    await refPractice(9);
    await draft.fill('123,45');
  }
  await tab('exam');
  await action('start').click();
  if(collide){
    const saved=await progress(page);
    const ids=await page.evaluate(()=>exS.list.map(q=>q.id));
    assert.equal(ids[0],9);
    assert.equal(await page.evaluate(()=>exS.list.every(q=>byId(q.id).pool[0]===q.p)),true);
    await tab('train');
    assert.equal(await page.locator('#panel-train .cond').count(),0);
    await action('return').click();
    await tab('learn');
    for(const id of ids){
      await page.locator('#panel-learn [data-act="learn-open"][data-id="'+id+'"]').click();
      assert.equal(await page.evaluate(id=>{
        const t=byId(id);
        return document.querySelector('#panel-learn .cond').innerHTML!==t.cond(t.pool[0]);
      },id),true);
      await page.locator('#panel-learn [data-act="learn-back"]').click();
    }
    await tab('exam');
    assert.deepEqual(await progress(page),saved);
    assert.deepEqual(await page.evaluate(()=>exS.list.map(q=>q.id)),ids);
    assert.equal(await page.evaluate(()=>exS.list.every(q=>byId(q.id).pool[0]===q.p)),true);
  }
  await action('answer').click();
  assert.match(await page.locator('#exFb').innerText(),/Введите|Заполните/);
  assert.equal(await action('next').count(),0);
  for(let i=0;i<8;i++){
    const values=await page.evaluate(()=>exS.list[exS.i].b.ans.map(a=>a.v.toFixed(2).replace('.',',')));
    if(i===0) values[0]='-9999';
    const fields=page.locator('#panel-exam input[data-ai]');
    for(let j=0;j<values.length;j++) await fields.nth(j).fill(values[j]);
    const beforeSubmit=await progress(page);
    await tab('ref');
    await tab('exam');
    assert.deepEqual(await fields.evaluateAll(nodes=>nodes.map(n=>!n.disabled && n.value)),values);
    assert.deepEqual(await progress(page),beforeSubmit);
    await action('answer').click();
    const before=await page.locator('#exFb').innerText();
    const stored=await progress(page);
    await tab('ref');
    await tab('exam');
    assert.equal(await page.locator('#exFb').innerText(),before);
    assert.equal(await action('answer').isDisabled(),true);
    assert.deepEqual(await fields.evaluateAll(nodes=>nodes.map(n=>n.disabled && n.value)),values);
    assert.deepEqual(await progress(page),stored);
    assert.match(await action('next').innerText(),i===7?/Итоги/:/Следующая/);
    await action('next').click();
  }
  const result=await page.locator('#panel-exam').innerText();
  assert.match(result,/7 \/ 8/);
  const finished=await progress(page);
  await tab('ref');
  await tab('exam');
  assert.equal(await page.locator('#panel-exam').innerText(),result);
  assert.deepEqual(await progress(page),finished);
  assert.doesNotMatch(JSON.stringify(finished),/-9999/);
  if(collide){
    await tab('train');
    assert.equal(await draft.inputValue(),'123,45');
    assert.equal(await page.evaluate(()=>trS.p===byId(9).pool[0]),true);
    await tab('exam');
    assert.deepEqual(await progress(page),finished);
  }
  await action('again').click();
  assert.equal(await action('start').isVisible(),true);
  assert.equal(await page.evaluate(()=>myRec().runs),1);
  if(collide){
    await action('start').click();
    const exam=await page.evaluate(()=>exS.list.map(q=>[q.id,q.p]));
    for(const [id] of exam){
      await tab('ref');
      await refPractice(id);
      assert.equal(await page.evaluate(id=>{
        const q=exS.list.find(x=>x.id===id);
        return trS.id===id && trS.p!==q.p && trS.b.ans.some((a,i)=>!finalAnswerEq(a.v,q.b.ans[i].v));
      },id),true);
    }
    await tab('exam');
    assert.deepEqual(await page.evaluate(()=>exS.list.map(q=>[q.id,q.p])),exam);
    assert.deepEqual(await page.evaluate(()=>exS.res),[]);
    assert.equal(await page.evaluate(()=>myRec().runs),1);
    await page.evaluate(()=>{Math.random=window.savedRandom;});
  }
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined});
  try {
    for(const width of [320,390,1280]){
      const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
      page.setDefaultTimeout(5000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        if(url.origin!==origin) return route.abort();
        const file=path.resolve(root,'.'+url.pathname);
        if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
          if(['document','script','stylesheet'].includes(route.request().resourceType()))errors.push(url.pathname);
          return route.fulfill({status:404});
        }
        return route.fulfill({path:file});
      });
      try {
        for(const suite of [graphs,proof,geometry]){
          await suite(page);
          const saved = await progress(page);
          // Other trainers retain their records when the learner switches topics.
          if (suite !== graphs) assert.equal(saved['oge-t11-grafiki'].best,10);
          if (suite === geometry) assert.equal(saved['oge24-dokazatelstva'].runs,1);
          assert.deepEqual(errors,[]);
          console.log('PASS',width,suite.name);
        }
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
