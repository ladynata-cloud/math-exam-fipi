'use strict';
const assert = require('node:assert/strict');
const {lessons} = require('./data.js');
const practice = require('./practice-data.js');
const targets = ['g5-parts','g6-ratio','g6-percent','g7-percent','g8-percent','g10-percent'];
const decimal = value => String(value).replace('.',',');
const saved = page => page.evaluate(()=>JSON.parse(localStorage.getItem('mathexam.vpr2027.offline.v1')));
async function submit(input,value) {
  await input.fill(decimal(value));
  await input.press('Enter');
}
async function layout(page,label) {
  assert.ok(await page.evaluate(()=>innerWidth===320 && document.documentElement.scrollWidth<=320),label+' overflow');
}
async function checkGuide(page,model,input,label) {
  const guide=page.locator('.step.current .hint-text + .quantity-guide');
  assert.ok(await guide.isVisible(),label);
  const text=await guide.textContent();
  assert.ok(text.includes(model.question),label);
  const widths=await guide.locator('.quantity-track').evaluateAll(tracks=>tracks.map(track=>({
    width:track.getBoundingClientRect().width, full:track.parentElement.clientWidth,
    fill:track.querySelector('.quantity-fill').getBoundingClientRect().width,
    cuts:track.querySelectorAll('.quantity-cut').length
  })));
  assert.equal(widths.length,model.bars.length,label);
  const max=Math.max(...model.bars.map(b=>b.extent));
  for (const [i,bar] of model.bars.entries()) {
    const {width,full,fill,cuts}=widths[i];
    assert.ok(text.includes(bar.label),label);
    assert.ok(width>0 && Math.abs(width-full*bar.extent/max)<2,label+' extent '+i);
    assert.ok(fill>0 && Math.abs(fill-width*bar.part/bar.extent)<2,label+' part '+i);
    assert.equal(cuts,(bar.units===true?bar.extent:bar.units||1)-1,label+' divisions '+i);
  }
  const buttons=guide.locator('button.quantity-choice'), reply=guide.locator('.quantity-reply[role=status]');
  assert.equal(await buttons.count(),2,label);
  const before=await input.inputValue(), index=await page.locator('.step.current').getAttribute('data-step');
  for (const j of [1-model.correct,model.correct]) {
    const choice=buttons.nth(j);
    assert.ok((await choice.textContent()).includes(model.choices[j].text),label);
    await choice.press('Enter');
    assert.equal(await choice.getAttribute('aria-pressed'),'true',label);
    assert.equal(await buttons.nth(1-j).getAttribute('aria-pressed'),'false',label);
    assert.equal(await reply.evaluate(el=>el.classList.contains('correct')),j===model.correct,label);
    assert.ok(await reply.isVisible() && (await reply.textContent()).includes(model.choices[j].reply),label);
    assert.equal(await page.locator('.step.current').getAttribute('data-step'),index,label);
    assert.equal(await input.inputValue(),before,label+' changed answer');
    await layout(page,label);
  }
  await guide.locator('.quantity-return').press('Enter');
  assert.ok(await input.evaluate(el=>document.activeElement===el),label+' return focus');
  assert.equal(await input.inputValue(),before,label);
}
async function shortRetry(page,task,answer) {
  const check=page.locator('.short-check'), input=check.locator('input');
  assert.equal(task.retryMistakes.length,2,task.id);
  for (const [i,wrong] of task.retryMistakes.entries()) {
    await submit(input,wrong.value);
    assert.ok((await check.locator('#retry-message').textContent()).includes(wrong.message),task.id);
    assert.equal(await check.locator('[data-reveal]').isVisible(),i===1,task.id);
    await layout(page,task.id);
  }
  await page.reload();
  assert.equal(await input.inputValue(),decimal(task.retryMistakes[1].value),task.id);
  assert.equal((await saved(page)).learning.practice[task.id].errors,2,task.id);
  await submit(input,answer);
  await check.locator('.retry-result').waitFor({state:'visible'});
  await page.reload();
  await check.locator('.retry-result').waitFor({state:'visible'});
  const state=(await saved(page)).learning.practice[task.id];
  assert.deepEqual([state.correct,state.shown,state.errors],[true,false,2],task.id);
  await layout(page,task.id);
}
module.exports = async function quantityGuides(browser,origin,shot) {
  let tasks=0,steps=0,guides=0,retries=0;
  for (const lesson of targets) {
    const section=lessons.find(l=>l.id===lesson);
    const context=await browser.newContext({viewport:{width:320,height:740},locale:'ru-RU',reducedMotion:'reduce'});
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(8000);
    const current=page.locator('.step.current'), input=current.locator('[data-answer=task]');
    const hint=current.locator('[data-action=hint]');
    try {
      for (const [n,task] of section.tasks.entries()) {
        const params=new URLSearchParams({route:section.routes[0],lesson,task:task.id,mode:'learn'});
        await page.goto(origin+'/trainers/vpr-math/index.html?'+params);
        assert.equal(task.steps.filter(s=>s.quantityGuide).length,1,task.id);
        for (const [i,s] of task.steps.entries()) {
          const label=task.id+' step '+(i+1);
          assert.equal(await current.getAttribute('data-step'),String(i),label);
          for (let k=0;k<2;k++) {
            await submit(input,s.mistake.value);
            assert.ok((await current.locator('.feedback').textContent()).includes(s.mistake.message),label);
            assert.equal(await hint.count(),k,label);
            assert.equal(await page.locator('.hint-text,.quantity-guide').count(),0,label);
          }
          await hint.press('Enter');
          assert.equal(await current.locator('.hint-text').textContent(),s.hint,label);
          assert.equal(await page.locator('.quantity-guide').count(),s.quantityGuide?1:0,label);
          await layout(page,label);
          if (s.quantityGuide) {
            await checkGuide(page,s.quantityGuide,input,label);
            if (n===4) await shot(page,'quantity-'+task.id);
            guides++;
          }
          await submit(input,s.answer.value);
          assert.equal(await page.locator('.step.done').count(),i+1,label);
          steps++;
        }
        const row=practice[lesson].find(([nums])=>nums.includes(String(n+1)));
        assert.equal(Boolean(row[3]),Boolean(task.retryMistakes),task.id);
        if (task.retryMistakes) { await shortRetry(page,task,row[4]); retries++; }
        const state=await saved(page);
        assert.equal(state.achievements['learn:'+task.id].assisted,true,task.id);
        assert.equal(state.learning.verified[task.id],undefined,task.id);
        assert.deepEqual(errors,[]);
        tasks++;
      }
    } catch (e) { await shot(page,'failure-quantity-'+lesson); throw e; }
    finally { await context.close(); }
  }
  assert.deepEqual([tasks,steps,guides,retries],[36,86,36,16]);
  console.log('VPR_QUANTITY_GUIDES_OK',{tasks,steps,guides,retries});
};
