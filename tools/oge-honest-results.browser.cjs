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

async function graphs(page) {
  await open(page,'11-graphs-trainer');
  await settings(page);
  const select = type => page.locator('[data-t="'+type+'"]').click();
  const submit = async () => {
    await page.locator('#m4-answer').fill(await page.evaluate(() => M4.task.key.join('')));
    await page.locator('#m4-check').click();
  };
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
  await tab(4);
  for (const type of ['t41','t42','t44','t45']) {
    await select(type);
    await submit();
  }
  await tab(5);
  assert.match(await report.innerText(),/освоено/);
  // Read the generated key without changing the generated task or scoring.
  await page.evaluate(() => {
    const generate = buildQuiz11;
    buildQuiz11 = () => (window.quizSample = generate());
  });
  await tab(6);
  for (const pass of [true,false]) {
    await page.locator(pass ? '#m6-start' : '#m6-again').click();
    for(let n=0;n<10;n++) {
      const key=await page.evaluate(i=>window.quizSample[i].key,n);
      if(!pass) [key[0],key[1]]=[key[1],key[0]];
      await page.locator('#m6-answer').fill(key.join(''));
      await page.locator('#m6-ok').click();
      await page.locator('#m6-next').click();
    }
    assert.equal(await page.locator('#m6-box h2').innerText(),pass?'10 / 10':'0 / 10');
    await tab(5);
    assert.match(await page.locator('#m5-quiz').innerText(),pass?/10 из 10/:/0 из 10/);
    assert.equal(await page.locator('#m5-quiz li').count(),pass?0:5);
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
    for(let i=start;i<count;i++) await card('s',i);
    assert.match(await page.locator('#view').innerText(),/разбор ошибок/i);
    await page.locator('[onclick="nextTask()"]').click();
  }
  assert.match(await page.locator('.fin').innerText(),/Без промахов — 0 из 5/);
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
  await tab('exam');
  await action('start').click();
  for(let i=0;i<8;i++){
    const values=await page.evaluate(()=>exS.list[exS.i].b.ans.map(a=>a.v.toFixed(2).replace('.',',')));
    if(i===0) values[0]='-9999';
    const fields=page.locator('#panel-exam input[data-ai]');
    for(let j=0;j<values.length;j++) await fields.nth(j).fill(values[j]);
    await action('answer').click();
    const before=await page.locator('#exFb').innerText();
    if(i===0 || i===7){
      const stored=await page.evaluate(()=>CP.readAll());
      await tab('ref');
      await tab('exam');
      assert.equal(await page.locator('#exFb').innerText(),before);
      assert.equal(await action('answer').isDisabled(),true);
      assert.deepEqual(await fields.evaluateAll(nodes=>nodes.map(n=>n.disabled && n.value)),values);
      assert.deepEqual(await page.evaluate(()=>CP.readAll()),stored);
    }
    await action('next').click();
  }
  assert.match(await page.locator('#panel-exam').innerText(),/7 \/ 8/);
  assert.equal(await page.evaluate(()=>myRec().runs),1);
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined});
  try {
    for(const width of [390,1280]){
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
          assert.deepEqual(errors,[]);
          console.log('PASS',width,suite.name);
        }
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
