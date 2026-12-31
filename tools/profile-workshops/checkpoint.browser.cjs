'use strict';
// Follow the optional calculation from a blank page, a written draft and a checked solution.
// Go back without duplicating the question. A step can neither clear nor validate a proof.
const assert = require('node:assert/strict');
const {catalog,getLesson,practiceCards} = require('../../assets/profile-workshops/catalog.js');
const {engine,openBrowser,newPage} = require('./local-browser.cjs');
const widths = (process.env.WORKSHOP_WIDTHS || '320,360,768,1280').split(',').map(Number);

async function testStep(ctx,n,method) {
  const {page,enter,q,fits,capture} = ctx;
  const condition = (await getLesson(n,method)).lesson.independent;
  const step = condition.calculation;
  const card = practiceCards(n).find(item=>item.method===method && item.stage==='solve');
  await enter('ege='+n+'&proof=mix&card='+card.card,'.pw-anonymous');
  const area = q('.pw-checkpoint');
  const part = area.locator('input');
  const summary = area.locator(':scope > summary');
  const full = q('textarea').locator('..').locator('input');
  const report = area.locator('[role=status]');
  const draft = 'Я проверю одну величину. '+n+'-'+method;
  assert.equal(await q('details[open],.pw-checkpoint input,.pw-checkpoint p').count(),0);
  assert.equal(await q('.pw-assisted').innerText(),'');
  await q('textarea').fill(draft);
  await full.fill('314159');
  if (!method) {
    // Opening and closing both kinds of help in one turn coalesces native
    // toggle events. The original attempt and both labels must survive.
    await q('.pw-action').evaluate(column => {
      for (const selector of ['.pw-checkpoint', '.pw-signal']) {
        const button = column.querySelector(selector+' > summary');
        button.click();
        button.click();
      }
    });
    assert.equal(await q('details[open]').count(),0);
    assert.equal(await q('.pw-assisted').innerText(),'Помощь на этом этапе — проверка шага, выбор метода.');
    assert.ok((await q('.pw-draft').textContent()).includes(draft));
    assert.equal(await q('.pw-step-result').count(),0);
  }
  await summary.press('Enter');
  await part.waitFor();
  assert.equal(await area.locator('p').first().textContent(),step.ask);
  assert.equal((await area.locator('label').textContent()).trim(),step.label);
  assert.match(await q('.pw-assisted').textContent(),/проверка шага/);
  assert.equal(await q('.pw-model[open],.pw-signal[open]').count(),0);
  await part.press('Enter');
  assert.match(await report.textContent(),/Впиши/);
  for (const [input,help] of Object.entries(step.mistakes)) {
    await part.fill(input);
    await part.press('Enter');
    assert.equal(await report.textContent(),help);
    assert.equal(await q('.pw-right,.pw-confirmed').count(),0);
  }
  if (!method) await capture('step-error-'+n,area);
  await part.fill('314159');
  await part.press('Enter');
  assert.equal(await report.textContent(),step.hint);
  await area.locator('details summary').press('Enter');
  assert.equal(await area.locator('details p').textContent(),step.explanation);
  await fits();
  await part.fill(step.answer);
  assert.equal(await report.textContent(),'');
  assert.equal(await area.locator('details[open]').count(),0);
  await part.press('Enter');
  assert.equal(await report.textContent(),'Шаг верен. '+step.explanation);
  assert.equal(await q('.pw-confirmed').count(),1);
  assert.equal(await q('.pw-right,.pw-check input:checked').count(),0);
  assert.equal(await full.inputValue(),'314159');
  assert.equal(await q('.pw-feedback').textContent(),'');
  await fits();
  await area.locator('.pw-return').press('Enter');
  await part.waitFor({state:'detached'});
  assert.equal(await q('textarea:focus').count(),1);
  assert.equal(await q('textarea').inputValue(),draft);
  await full.fill(condition.answer);
  await full.press('Enter');
  assert.equal(await q('.pw-right').count(),1);
  await q('.pw-check summary').press('Enter');
  await q('.pw-check input').first().check();
  await summary.press('Enter');
  await part.waitFor();
  assert.equal(await part.inputValue(),step.answer);
  await part.fill('1/0');
  await part.press('Enter');
  assert.match(await report.textContent(),/ненулевым/);
  assert.equal(await q('.pw-right,.pw-check input:checked').count(),2);
  assert.equal(await q('.pw-confirmed').count(),0);
  await q('.pw-retry').press('Enter');
  await part.waitFor({state:'detached'});
  assert.equal(await q('details[open],.pw-right,input:checked').count(),0);
  await summary.press('Enter');
  await part.waitFor();
  assert.equal(await part.inputValue(),'');
  assert.equal(await report.textContent(),'');
  await q('.pw-signal summary').press('Enter');
  await q('.pw-signal a').press('Enter');
  await q('.pw-stages a').last().press('Enter');
  await q('[data-stage=again]').waitFor();
  assert.equal(await area.count(),0);
  await page.goBack();
  await q('.pw-anonymous').waitFor();
  assert.equal(await q('details[open]').count(),0);
  assert.equal(await q('textarea').inputValue(),draft);
  const used = await q('.pw-assisted').innerText();
  assert.equal(used.split('проверка шага').length,2);
  assert.equal(used.split('выбор метода').length,2);
}

(async()=>{
  const browser = await openBrowser();
  try {
    for (const width of widths) {
      const ctx = await newPage(browser,width,{noStorage:true});
      for(const [number,group] of Object.entries(catalog)) {
        const n=Number(number);
        for (const [method] of group.topics) await testStep(ctx,n,method);
        console.log(engine,width,'№'+n,'5 optional calculations passed');
      }
      assert.ok(ctx.requests.every(r => !JSON.stringify(r).includes('314159')));
      await ctx.finish();
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
