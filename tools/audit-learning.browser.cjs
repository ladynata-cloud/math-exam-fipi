'use strict';
// Browser acceptance against working-tree files. No visits to analytics or messaging services.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'http://localhost';
const output = process.env.AUDIT_SCREENSHOTS;
async function shot(page, name) {
  if (output) {
    fs.mkdirSync(output, {recursive:true});
    await page.screenshot({path:path.join(output, name+'-'+page.viewportSize().width+'.png')});
  }
}
async function open(browser, width, url, javaScriptEnabled = true) {
  const page = await browser.newPage({viewport:{width,height:800}, javaScriptEnabled, reducedMotion:'reduce'});
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin !== origin || route.request().method() !== 'GET') return route.abort();
    const f = path.resolve(root, '.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
    if (!f.startsWith(root+path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile())
      return route.fulfill({status:404,body:''});
    return route.fulfill({path:f});
  });
  await page.addInitScript(() => {
    window.copies = [];
    Object.defineProperty(navigator, 'clipboard', {value:{writeText:async text=>window.copies.push(text)}});
  });
  await page.goto(origin+url);
  const fits = async () => {
    assert.deepEqual(errors, []);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),url+' fits '+width);
  };
  return {page, fits};
}
async function hyperbola(browser, width) {
  const {page, fits} = await open(browser,width,'/trainers/oge-task11-graphs-trainer.html');
  await page.locator('#task11-more > summary').click();
  await page.locator('#tabs [data-m=m2]').click();
  await page.locator('#m2-chips [data-k=hyp]').click();
  assert.equal(await page.locator('#con-hyp input[type=range]:visible').count(),3);
  assert.match(await page.locator('#m2 .intro').innerText(),/У гиперболы три ползунка/);
  assert.match(await page.locator('#con-hyp .slbox:nth-child(2) .note').innerText(),/x\s*−\s*a/);
  await page.locator('#ch-a').press('ArrowRight');
  await fits();
  await page.locator('#ch-b').press('ArrowDown');
  assert.match(await page.locator('#ch-notice').innerText(),/x = 1 .*y = −1/);
  // Moving just the labels would leave both dashed asymptotes on the axes.
  assert.deepEqual(await page.locator('#ch-graph svg').evaluate(svg=>{
    const [vertical,horizontal]=svg.querySelectorAll('line[stroke-dasharray]');
    return [+vertical.getAttribute('x1'),+vertical.getAttribute('x2'),
      +horizontal.getAttribute('y1'),+horizontal.getAttribute('y2')];
  }),[195,195,195,195]);
  await fits();
  await page.close();
}
async function formats(browser, width, js) {
  const {page, fits} = await open(browser,width,'/lessons/',js);
  const expected = [];
  for (const [id, word] of [['individual', /индивидуально/], ['group', /мини-группе/]]) {
    const hash = '#contact-'+id;
    const a = page.locator('.format-card a[href="'+hash+'"]');
    await a.scrollIntoViewIfNeeded();
    if (js && id==='individual') await shot(page,'rates');
    await a.click();
    const draft = page.locator(hash);
    await draft.waitFor({state:'visible'});
    assert.equal(new URL(page.url()).hash, hash);
    assert.equal(await page.locator('.sample-message:visible').count(),1);
    const text = (await draft.locator('span').first().innerText()).trim();
    assert.match(text,word);
    if (js) {
      assert.deepEqual(await page.evaluate(()=>window.copies),expected);
      await draft.locator('.draft-copy').click();
      expected.push(text);
      assert.deepEqual(await page.evaluate(()=>window.copies),expected);
      if (id==='group') await shot(page,'message');
    }
    await fits();
  }
  await page.close();
}
async function quiz(browser,width) {
  const {page,fits} = await open(browser,width,'/trainers/oge-task9-equations.html');
  const menu = page.locator('details.minimal-settings').filter({has:page.locator('nav.tabs')});
  if (await menu.getAttribute('open')===null) await menu.locator(':scope > summary').click();
  await page.locator('nav.tabs [data-pane="quiz"]').click();
  const pane=page.locator('#pane-quiz'), practice=pane.locator('.quiz-practice');
  // Observe real generator output without replacing exercises or the course's grader.
  await page.evaluate(()=>{
    const makeQuiz=buildQuiz, makeTask=genByFam;
    buildQuiz=()=>window.tasks=makeQuiz();
    genByFam=fam=>window.currentTask=makeTask(fam);
  });
  await pane.getByText('Начать зачёт',{exact:true}).click();
  const cases=await page.evaluate(()=>tasks.map(t=>({family:t.fam,key:decStr(taskKey(t))})));
  const wrong = key => Number(key.replace('−','-').replace(',','.'))===0?'1':'0';
  const missed = [cases.findLastIndex(t=>t.family!==cases.at(-1).family),cases.length-1];
  assert(missed[0]>=0);
  for (const [i,t] of cases.entries()) {
    await pane.locator('input.ans').fill(missed.includes(i)?wrong(t.key):t.key.replace(/−/g,'-'));
    await pane.getByText('Ответить',{exact:true}).click();
    await pane.getByRole('button',{name:/Дальше|Итоги/}).click();
  }
  const score=pane.locator('.quiz-score');
  assert.equal(await score.textContent(),'8 / 10');
  assert.equal(await pane.locator('.quiz-row.bad').count(),2);
  const snapshot=await pane.locator('.quiz-row').allTextContents();
  await fits();
  await shot(page,'quiz');
  await practice.locator('.practice-start').click();
  const answer=practice.locator('.generated-answer'), check=practice.locator('.generated-check');
  const next=practice.locator('.generated-next'), bars=practice.locator('.earned');
  async function solve() {
    await answer.fill(await page.evaluate(()=>decStr(taskKey(currentTask)).replace(/−/g,'-')));
    await check.click();
    await practice.locator('.generated-feedback.good').waitFor();
  }
  for (const index of missed) {
    const family=cases[index].family;
    assert.equal(await practice.locator('.card').getAttribute('data-task-family'),family);
    assert.equal(await bars.count(),0);
    if (index===missed[0]) {
      await solve(); assert.equal(await bars.count(),1); await next.click();
      await answer.fill(wrong(await page.evaluate(()=>decStr(taskKey(currentTask))))); await check.click();
      assert.equal(await bars.count(),0);
      await fits(); await shot(page,'remedy');
      await solve(); assert.equal(await bars.count(),0); await next.click();
      await practice.locator('.generated-help-toggle').click();
      await practice.locator('.generated-return').click();
      await solve(); assert.equal(await bars.count(),0); await next.click();
      await page.evaluate(()=>{quizPracticeRu.progress='First attempts completed without any assistance · {count} / 3';});
    }
    for (let n=1; n<=3; n++) {
      assert.equal(await practice.locator('.card').getAttribute('data-task-family'),family);
      assert(await page.evaluate(()=>tasks.every(t=>taskEqnHTML(t)!==taskEqnHTML(currentTask))));
      await solve();
      assert.equal(await bars.count(),n);
      await fits();
      await next.click();
    }
  }
  await practice.getByText(/Все типы из этого зачёта отработаны/).waitFor();
  assert.equal(await score.textContent(),'8 / 10');
  assert.deepEqual(await pane.locator('.quiz-row').allTextContents(),snapshot);
  await fits(); await shot(page,'complete');
  assert.deepEqual(await page.evaluate(()=>{
    const quiz=buildQuiz(),root=document.createElement('div'),head=document.createElement('div');
    mountQuizPractice(root,quiz.map(t=>({ok:true,t})),head);
    const perfect=root.childElementCount;
    const t=quiz[0];
    mountQuizPractice(root,[false,true,true,true].map(ok=>({t,ok})),head);
    const closed=root.childElementCount;
    mountQuizPractice(root,[false,true,true].map(ok=>({t,ok})),head);
    root.querySelector('.practice-start').click();
    const earned=root.querySelectorAll('.earned').length;
    root.replaceChildren();
    window.OgeCourseSharedMode=true;
    mountQuizPractice(root,quiz.map(t=>({ok:false,t})),head);
    return [perfect,closed,earned,root.childElementCount];
  }),[0,0,2,0]);
  await page.close();
}
(async()=>{
  const browser=await chromium.launch();
  try {
    for (const width of [320,360,1280]) {
      await hyperbola(browser,width);
      await quiz(browser,width);
      for (const js of [true,false]) await formats(browser,width,js);
      console.log('PASS',width,'hyperbola shifts, quiz and correction, two booking formats with/without JavaScript');
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
