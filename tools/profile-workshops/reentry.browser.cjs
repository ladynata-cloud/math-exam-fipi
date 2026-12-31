'use strict';
// The same written task is reachable from a lesson, a worksheet and the mixed set.
// A previous solution must not become the condition, even in the browser's print view.
const assert = require('node:assert/strict');
const path = require('node:path');
const {practiceCards,getLesson,getProblem} = require('../../assets/profile-workshops/catalog.js');
const {engine,openBrowser,newPage,out} = require('./local-browser.cjs');
const widths = (process.env.WORKSHOP_WIDTHS || '320,1280').split(',').map(Number);

async function inspect(ctx,n,card,width) {
  const {page,q,fits,capture} = ctx;
  const {method,stage} = card;
  const {lesson} = await getLesson(n,method);
  const task = stage==='challenge' ? await getProblem(n,method) :
    stage==='solve' ? lesson.independent : lesson.transfer;
  const sample = task.diagnosis;
  const name = n+'-'+(method || 'start');
  const draft = 'Моя первая версия <b>№ '+n+' / '+card.card+'</b>';
  await q('.pw-card-index a').nth(card.card-1).press('Enter');
  await q('.pw-anonymous').waitFor();
  assert.equal(await q('.pw-first:visible,details[open],.pw-notebook,.pw-extension,.pw-contrast').count(),0);
  const picture = q('.pw-source .pw-pad svg');
  const initial = n<18 ? await picture.evaluate(el=>el.outerHTML) : null;
  assert.equal(await q('.pw-print-picture:visible').count(),0);
  await q('textarea').fill(draft);
  await q('.pw-prompt > summary').press('Enter');
  await q('.pw-first').waitFor();
  assert.equal(await q('.pw-prompt p').textContent(),task.prompt);
  await q('.pw-first summary').press('Enter');
  assert.equal(await q('.pw-draft').innerText(),draft);
  assert.equal(await q('.pw-draft b').count(),0);
  assert.match(await q('.pw-before').innerText(),/помощь на этом этапе не открывалась/);
  await q('textarea').fill('Новая версия');
  const answer = q('.pw-action > form input');
  await answer.fill(Object.keys(task.mistakes)[0]);
  await answer.press('Enter');
  assert.equal(await q('.pw-notebook,.pw-extension,.pw-contrast').count(),0);
  if(n===18) {
    await q('.pw-reference').press('Enter');
    await q('dialog').waitFor();
    assert.equal(await q('dialog svg').count(),0);
    await page.keyboard.press('Escape');
    await q('dialog').waitFor({state:'detached'});
  }
  if (sample) {
    await answer.fill(task.answer);
    await answer.press('Enter');
    await q('.pw-notebook > summary').press('Enter');
    assert.deepEqual(await q('.pw-notebook li').allTextContents(),sample.sample);
    assert.equal(await q('.pw-notebook strong').innerText(),sample.ask);
    assert.equal(await q('.pw-notebook details p:visible').count(),0);
    const buttons = q('.pw-lines button');
    const correction = q('.pw-why');
    assert.equal(await correction.textContent(),'');
    assert.equal(await buttons.count(),sample.sample.length);
    for (let i=1;i<=sample.sample.length;i++) {
      if (i===sample.line) continue;
      await buttons.nth(i-1).press('Enter');
      assert.match(await correction.innerText(),i<sample.line ? /дальше/ : /вверх/);
      assert.equal(await q('.pw-notebook details[open]').count(),0);
    }
    await buttons.nth(sample.line-1).press('Enter');
    assert.match(await correction.innerText(),/возник пропуск/);
    assert.equal(await q('.pw-lines [aria-pressed=true]').innerText(),String(sample.line));
    if(!method || method==='tangents') await capture('diagnosis-'+name,q('.pw-notebook'));
    await q('.pw-notebook details summary').press('Enter');
    await q('.pw-assisted').filter({hasText:'разбор чужой записи'}).waitFor();
    assert.deepEqual(await q('.pw-notebook details p').allTextContents(),sample.explanation);
    await fits();
    await q('.pw-retry').press('Enter');
    assert.equal(await q('.pw-notebook,.pw-extension,.pw-lines,details[open]').count(),0);
    assert.equal(await q('textarea').inputValue(),'Новая версия');
  }
  await q('.pw-model summary').press('Enter');
  if(sample) await q('.pw-notebook').waitFor();
  if(n===18) await q('.pw-answer-picture svg').waitFor();
  assert.deepEqual(await q('.pw-model > p').allTextContents(),task.solution);
  assert.equal(await q('.pw-draft').textContent(),draft);
  await page.emulateMedia({media:'print'});
  assert.ok(await q('.pw-action').isHidden());
  assert.ok(await q('.pw-source').isVisible());
  assert.equal(await q('.pw-pad svg:visible,textarea:visible,.pw-draft:visible').count(),0);
  if (initial) {
    assert.equal(await q('.pw-print-picture svg:visible').evaluate(el=>el.outerHTML),initial);
  }
  if(out && width===1280 && engine==='chromium') {
    await page.pdf({path:path.join(out,'condition-'+n+'-'+card.card+'.pdf'),format:'A4',
      margin:{top:'13mm',bottom:'13mm',left:'14mm',right:'14mm'}});
  }
  await page.emulateMedia({media:'screen'});
  await q('.pw-signal summary').press('Enter');
  await q('.pw-signal a').press('Enter');
  await q('[data-stage=steps]').waitFor();
  if (stage==='challenge') await q('.pw-resume').press('Enter');
  else if (stage==='solve') await q('.pw-bottom a').press('Enter');
  else await q('.pw-stages a').last().press('Enter');
  await q('[data-stage='+stage+']').waitFor();
  assert.equal(await q('details[open],.pw-answer-picture,.pw-contrast').count(),0);
  if(initial) assert.equal(await picture.evaluate(el=>el.outerHTML),initial);
  assert.equal(await q('textarea').inputValue(),'Новая версия');
  assert.equal(await q('.pw-draft').textContent(),draft);
  assert.match(await q('.pw-assisted').innerText(),/разбор решения/);
  if(n===17 && !method && stage==='again')
    assert.match(await q('.pw-source h3').innerText(),/Новый приём/);
  await fits();
  await q('.pw-switch a').first().press('Enter');
  await q('.pw-directory').waitFor();
  return Number(!!sample);
}

(async()=>{
  const browser = await openBrowser();
  try {
    for(const width of widths) {
      const ctx=await newPage(browser,width,{noStorage:true});
      for (const n of [14,17,18,19]) {
        await ctx.enter('ege='+n+'&proof=topics','.pw-directory');
        let count=0;
        for(const card of practiceCards(n)) count+=await inspect(ctx,n,card,width);
        assert.equal(count,5);
        console.log(engine,width,'№'+n,'15 first drafts, print and return, 5 missing arguments passed');
      }
      await ctx.finish();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
