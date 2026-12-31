'use strict';
// Integration on the actual homepage. The four subject fixtures cover the interactive models.
// Run with Node 24 + Playwright. WORKSHOP_BROWSER=firefox or webkit selects another engine.
const assert = require('node:assert/strict');
const local = require('./profile-workshops/local-browser.cjs');
const {catalog,practiceCards,getLesson,getProblem} = require('../assets/profile-workshops/catalog.js');
const draft = 'Сначала разберу все случаи. <b>Только в этом окне</b> 697875.';
const params = page => new URL(page.url()).searchParams;
const query = (n,proof,suffix='') => 'ege='+n+'&proof='+proof+suffix;

// WORKSHOP_TOUCH=1 uses the phone viewport, taps and a keyboard's
// Enter key for text fields. The default still exercises both mouse and keyboard.
const touch = process.env.WORKSHOP_TOUCH === '1';
function activate(control,key) {
  if (touch) return control.tap();
  return key ? control.press(key) : control.click();
}

async function directory(ctx,n) {
  const {q,page,fits} = ctx;
  await q('.pw-directory').waitFor();
  assert.equal(await q('.pw-numbers a').count(),4);
  assert.equal(await q('.pw-topic-list li').count(),5);
  assert.equal(await q('.pw-cards a').count(),15);
  assert.equal(await q('.pw-resources a').count(),3);
  assert.equal(await q('.pw-numbers a[aria-current=page] b').innerText(),'№ '+n);
  assert.deepEqual(await q('.pw-title').allTextContents(),catalog[n].topics.map(topic=>topic[1]));
  assert.equal(params(page).get('proof'),'topics');
  await fits();
}

async function stagesOfLesson(ctx,n,index,width) {
  const {q,page,panel,capture,fits} = ctx;
  const [method] = catalog[n].topics[index];
  const {lesson} = await getLesson(n,method);
  await activate(q('.pw-title').nth(index), 'Enter');
  await q('[data-stage=try]').waitFor();
  assert.equal(await q('h2').innerText(),lesson.title);
  assert.equal(params(page).get('method')||'',method);
  assert.equal(await q('.ab-entry a').count(),method ? 0 : 2);
  assert.equal(await q('.pw-stages a').count(),lesson.bridge ? 5 : 4);
  assert.ok(await q('h2:focus').count());
  assert.equal(await q('.pw-pad output').count(),1);
  const plan = q('.pw-plan');
  assert.equal(await plan.isVisible(),width<=760);
  if (width<=760) {
    assert.ok(await q('.pw-stages').isHidden());
    await activate(plan,'Enter');
    assert.equal(await plan.getAttribute('aria-expanded'),'true');
    assert.equal(await q('.pw-goal').innerText(),lesson.goal);
    assert.ok(await q('.pw-stages a').last().isVisible());
    await fits();
    await activate(plan,'Space');
    assert.ok(await q('.pw-stages').isHidden());
  }
  if(n<18) assert.ok(await q('.pw-observe').evaluate(p => !!p.previousElementSibling.querySelector('svg')));
  await fits();
  const choice = q('.pw-choices button');
  const choose = async (task,i) => {
    await activate(choice.nth(i));
    const feedback = q('.pw-feedback');
    assert.equal((await feedback.innerText()).replace(/\s+/g,' '),
      ((i===task.correct?'Верно. ':'Проверь ещё раз. ')+task.feedback[i]).replace(/\s+/g,' '));
    assert.equal(await q('.pw-right').count(),Number(i===task.correct));
  };
  await choose(lesson.experiment,(lesson.experiment.correct+1)%3);
  await activate(q('.pw-tip summary'));
  assert.ok(await q('.pw-tip p').isVisible());
  await choose(lesson.experiment,lesson.experiment.correct);
  assert.ok(await q('.pw-tip').isHidden());
  await activate(q('.pw-bottom a'));
  await q('[data-stage=steps]').waitFor();
  assert.equal(await q('.pw-steps [aria-current=step]').innerText(),'1');
  assert.equal(await q('.pw-steps button').count(),lesson.guided.steps.length);
  assert.equal(await q('.pw-recall').count(),1);
  await activate(q('.pw-recall summary'), 'Enter');
  assert.ok(await q('.pw-recall p').first().isVisible());
  await activate(q('.pw-forward'));
  assert.match(await q('.pw-progress').innerText(),/Без ответа — 1/);
  await activate(q('.pw-steps button').first());
  for(const [i,task] of lesson.guided.steps.entries()) {
    if(i) await activate(q('.pw-forward'));
    assert.equal(await q('.pw-current h3').textContent(),task.ask);
    assert.deepEqual(await choice.allTextContents(),task.options);
    await choose(task,(task.correct+task.options.length-1)%task.options.length);
    await activate(q('.pw-tip summary'));
    assert.equal(await q('.pw-tip p').textContent(),task.hint);
    await fits();
    await choose(task,task.correct);
    assert.equal(await q('.pw-done').count(),i+1);
  }
  assert.match(await q('.pw-progress').innerText(),/Ход решения собран/);
  await activate(q('.pw-critique > summary'));
  await activate(q('.pw-critique details summary'));
  assert.deepEqual(await q('.pw-critique p').allTextContents(),lesson.guided.critique);
  await activate(q('.pw-model summary'));
  assert.deepEqual(await q('.pw-model > p').allTextContents(),lesson.guided.solution);
  await fits();
  if(index===3 && (width===1280 || touch)) await capture('steps-'+n,panel);

  for(const [stage,task] of [['solve',lesson.independent],['again',lesson.transfer]]) {
    if (stage==='again' && lesson.bridge) {
      await activate(q('.pw-bottom a'));
      await q('[data-stage=bridge]').waitFor();
      assert.deepEqual(await q('.pw-source > p').allTextContents(),lesson.bridge.problem);
      assert.equal(await q('details[open], .pw-choices').count(),0);
      await fits();
    }
    await activate(q('.pw-bottom a'));
    await q('[data-stage='+stage+']').waitFor();
    assert.equal(params(page).get('proof'),stage);
    assert.equal(await q('.pw-choices, details[open]').count(),0);
    assert.deepEqual(await q('.pw-source > p').allTextContents(),task.problem);
    if(n===18) assert.equal(await q('svg').count(),0);
    await fits();
    const input=q('input[type=text]');
    await q('textarea').fill(draft);
    await input.press('Enter');
    assert.match(await q('.pw-feedback').innerText(),/Впиши свой ответ/);
    const wrong = Object.keys(task.mistakes);
    for(const key of wrong) {
      await input.fill(key);
      await input.press('Enter');
      assert.equal(await q('.pw-feedback').textContent(),task.mistakes[key]);
      assert.equal(await q('.pw-right').count(),0);
    }
    for(const [i,hint] of task.hints.entries()){
      await activate(q('.pw-tip summary').nth(i));
      assert.equal(await q('.pw-tip p').nth(i).textContent(),hint);
    }
    await activate(q('.pw-signal summary'));
    assert.ok((await q('.pw-signal p').innerText()).length>30);
    await activate(q('.pw-model summary'));
    assert.deepEqual(await q('.pw-model > p').allTextContents(),task.solution);
    if(n===18) await q('.pw-answer-picture svg').waitFor();
    await activate(q('.pw-check summary'));
    assert.deepEqual(await q('.pw-check label').allTextContents(),task.checklist);
    await fits();
    await activate(q('.pw-retry'));
    assert.equal(await q('details[open]').count(),0);
    assert.equal(await q('textarea').inputValue(),draft);
    assert.equal(await input.inputValue(),'');
    assert.match(await q('.pw-assisted').innerText(),/подсказки.*выбор метода.*разбор решения.*самопроверки/);
    await input.fill(task.answer);
    await input.press('Enter');
    assert.match(await q('.pw-right').innerText(),/Проверь по образцу/);
    await activate(q('.pw-check summary'), 'Enter');
    for(const checkbox of await q('[type=checkbox]').all()) await (touch ? checkbox.tap() : checkbox.check());
    assert.match(await q('.pw-review').innerText(),/Самопроверка завершена/);
    await q('textarea').fill('Расширю доказательство');
    assert.equal(await q('input:checked,.pw-right').count(),0);
    await fits();
  }
  await activate(q('.pw-stages a').nth(2));
  await q('[data-stage=solve]').waitFor();
  assert.equal(await q('textarea').inputValue(),'Расширю доказательство');
  assert.equal(await q('input[type=text]').inputValue(),lesson.independent.answer);
  assert.equal(params(page).get('method')||'',method);
  assert.equal(await q('.ab-entry a').count(),method ? 0 : 2);
  await activate(q('.pw-switch a').first());
  await directory(ctx,n);
}

async function practice(ctx,n,width) {
  const {page,q,enter,capture,fits} = ctx;
  // Direct link in a fresh document, with no hints used before entering the blind set.
  await enter(query(n,'mix','&card=1'),'.pw-anonymous');
  for(const {card,method,stage} of practiceCards(n)){
    const {lesson} = await getLesson(n,method);
    const task = stage==='challenge' ? await getProblem(n,method) : stage==='solve' ? lesson.independent : lesson.transfer;
    const title = '№ '+n+' · Задача '+card+' из 15';
    await q('h2').filter({hasText:title}).waitFor();
    assert.equal(await q('h2').textContent(),title);
    assert.equal(await q('.pw-cards [aria-current=page]').innerText(),String(card));
    const choose = q('.pw-pick-card');
    assert.equal(await choose.isVisible(),width<=850);
    assert.equal(await q('.pw-cards').isVisible(),width>850);
    if (width<=850 && card===1) {
      await activate(choose, 'Enter');
      assert.equal(await choose.getAttribute('aria-expanded'),'true');
      assert.equal(await q('.pw-cards a:visible').count(),15);
      await fits();
      await activate(choose, 'Space');
      assert.equal(await q('.pw-cards').isVisible(),false);
    }
    assert.equal(params(page).get('card'),String(card));
    assert.equal(params(page).get('method'),null);
    assert.deepEqual(await q('.pw-source > p').allTextContents(),task.problem);
    assert.equal(await q('.pw-source h3').innerText(),'Условие');
    assert.equal(await q('.ab-entry:visible').count(),0,'Pair titles would reveal the method');
    if(n<18) assert.equal(await q('.pw-source h3 + .pw-pad svg').count(),1);
    assert.equal(await q('details[open],.pw-choices').count(),0);
    assert.equal(await q('textarea').inputValue(),'');
    assert.equal(await q('input[type=text]').inputValue(),'');
    assert.ok(await q('.pw-links,.pw-goal,.pw-stages,.pw-bottom').evaluateAll(items=>items.every(item=>!item.getClientRects().length)));
    const text = await q('.pw-anonymous').innerText();
    assert.ok(!text.includes(lesson.title) && !text.includes(task.solution[0]));
    await fits();
    if(card===1 || stage==='challenge') {
      if([320,390,1280].includes(width)) await capture('mix-'+n+'-'+card);
      await q('textarea').fill(draft);
      await activate(q('.pw-signal summary'));
      await activate(q('.pw-signal a'));
      await q('[data-stage=steps]').waitFor();
      assert.equal(params(page).get('method')||'',method);
      assert.equal(await q('.ab-entry a').count(),method ? 0 : 2);
      assert.equal(await q('h2').innerText(),lesson.title);
      await activate(q('.pw-stages a').first());
      await activate(q('.pw-resume'), 'Enter');
      await q('.pw-anonymous').waitFor();
      assert.equal(await q('textarea').inputValue(),draft);
      assert.equal(await q('details[open]').count(),0);
      assert.match(await q('.pw-assisted').innerText(),/выбор метода/);
      assert.equal(params(page).get('card'),String(card));
    }
    if (stage==='challenge') {
      const input=q('input[type=text]');
      for (const [wrong,response] of Object.entries(task.mistakes)){
        await input.fill(wrong);
        await input.press('Enter');
        assert.equal(await q('.pw-feedback').textContent(),response);
        assert.equal(await q('.pw-right').count(),0);
      }
      for (const [i,hint] of task.hints.entries()){
        await activate(q('.pw-tip summary').nth(i));
        assert.equal(await q('.pw-tip p').nth(i).textContent(),hint);
      }
      await input.fill(task.answer);
      await input.press('Enter');
      assert.match(await q('.pw-right').innerText(),/Проверь по образцу/);
      await activate(q('.pw-check summary'));
      assert.deepEqual(await q('.pw-check label').allTextContents(),task.checklist);
    }
    await activate(q('.pw-model summary'));
    assert.ok(await q('.pw-model > p').first().isVisible());
    assert.deepEqual(await q('.pw-model > p').allTextContents(),task.solution);
    if (stage==='challenge') {
      if (n===18) await q('.pw-answer-picture svg').waitFor();
      await fits();
    }
    await activate(q('.pw-mixed-bottom a').first());
  }
  await q('h2').filter({hasText:'Задача 1 из 15'}).waitFor();
  assert.equal(await q('.pw-seen').count(),15);
  assert.equal(await q('details[open]').count(),0);
  assert.equal(await q('textarea').inputValue(),draft);
  await page.goBack();
  await q('h2').filter({hasText:'Задача 15 из 15'}).waitFor();
  await page.goForward();
  await q('h2').filter({hasText:'Задача 1 из 15'}).waitFor();
  await activate(q('.pw-switch a').first(), 'Enter');
  await directory(ctx,n);
  assert.equal(await q('.pw-seen').count(),15);
}

async function sheets(ctx,n,width) {
  const {page,q,fits,capture} = ctx;
  for(const sheet of [1,2,3]){
    const cards=practiceCards(n).filter(c=>c.stage===['solve','again','challenge'][sheet-1]);
    await activate(q('.pw-resources a').nth(sheet-1));
    await q('.pw-paper').waitFor();
    assert.equal(await q('.pw-problem').count(),5);
    assert.equal(await q('form,textarea,.pw-sample,.pw-check').count(),0);
    assert.equal(await q('.pw-problem .pw-writing').count(),5);
    assert.equal(await q('.pw-new-page').count(),1);
    for(const [i,card] of cards.entries()){
      const {lesson}=await getLesson(n,card.method);
      const task=sheet===3 ? await getProblem(n,card.method) : sheet===1?lesson.independent:lesson.transfer;
      const article=q('.pw-problem').nth(i);
      assert.deepEqual(await article.locator('.pw-given p').allTextContents(),task.problem);
      const href=await article.locator('.pw-online').getAttribute('href');
      assert.equal(new URL(href,local.origin).searchParams.get('card'),String(card.card));
      assert.ok(!(await article.textContent()).includes(task.solution[0]));
    }
    await fits();
    await page.evaluate(()=> {window.print=()=>{window.calls=(window.calls||0)+1;};});
    await activate(q('.pw-sheet-tools .pw-primary'));
    assert.equal(await page.evaluate(()=>window.calls),2*sheet-1);
    await activate(q('.pw-sheet-tools [role=group] button').last());
    assert.equal(await q('.pw-sample').count(),5);
    assert.equal(await q('.pw-new-page').count(),4);
    if(n<18) assert.equal(await q('.pw-given svg').count(),5);
    await activate(q('.pw-sheet-tools .pw-primary'), 'Space');
    assert.equal(await page.evaluate(()=>window.calls),2*sheet);
    await fits();
    if(width===1280 && sheet===2) await capture('key-'+n,q('.pw-problem').first());
    await activate(q('.pw-online').first());
    await q('.pw-anonymous').waitFor();
    assert.equal(params(page).get('card'),String(cards[0].card));
    await page.goBack();
    await q('.pw-paper').waitFor();
    assert.equal(await q('.pw-sample').count(),0);
    await activate(q('.pw-head a'));
    await directory(ctx,n);
  }
}

async function run(browser,width) {
  const ctx = await local.newPage(browser,width,{noStorage:touch || width===320, mobile:touch, height:touch ? 844 : 930});
  const {page,capture,enter,q,requests,finish} = ctx;
  console.log(local.engine,width,'starting');
  for(const n of [14,17,18,19]){
    console.log(local.engine,width,'№'+n,'topics and lessons');
    await enter(query(n,'topics'),'.pw-directory');
    await directory(ctx,n);
    if([320,390,1280].includes(width) && n===14) await capture('topics-'+n);
    for(const [i,[method]] of catalog[n].topics.entries()){
      console.log(local.engine,width,'№'+n,method||'original');
      await stagesOfLesson(ctx,n,i,width);
    }
    console.log(local.engine,width,'№'+n,'mixed conditions');
    await practice(ctx,n,width);
    await sheets(ctx,n,width);
    assert.equal(await q('.pw-directory input').count(),0);
    assert.equal(new URL(page.url()).searchParams.get('method'),null);
  }
  assert.ok(requests.every(request=>!JSON.stringify(request).includes('697875')));
  await finish();
  console.log(local.engine,width,'20 lessons, 60 blind conditions and 12 sheets passed');
}

(async()=>{
  const browser=await local.openBrowser();
  const widths=(process.env.WORKSHOP_WIDTHS || (touch ? '390' : '320,360,768,1280')).split(',').map(Number);
  try {for (const width of widths) await run(browser,width);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
