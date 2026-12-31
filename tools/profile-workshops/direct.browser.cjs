'use strict';
// Independent first visits, including every QR destination. Test a second viewport
// while the page is open so that both sides of the responsive breakpoints are used.
const assert = require('node:assert/strict');
const {catalog,getLesson,getProblem,practiceCards,lessonStages,sheets} = require('../../assets/profile-workshops/catalog.js');
const {engine,openBrowser,newPage} = require('./local-browser.cjs');
const {quick} = require('../../assets/profile-workshops/quick-data.js');
const defaultWidths = [320,360,390,420,421,560,561,740,760,761,768,850,851,960,1000,1001,1280,1440];
const widths = (process.env.WORKSHOP_WIDTHS||defaultWidths.join(',')).split(',').map(Number);

function entries(n) {
  const topics = catalog[n].topics;
  return [
    {proof:'topics'},
    {proof:'quick'},
    ...topics.flatMap(([method])=>lessonStages(n,method).map(([proof])=>({proof,...(method ? {method} : {})}))),
    ...practiceCards(n).map(({card})=>({proof:'mix',card})),
    ...sheets.map(({sheet})=>({proof:'sheet',sheet}))
  ];
}

async function direct(ctx,n,index,route) {
  const {page,enter,q,fits} = ctx;
  const {proof,card,sheet,method=''}=route;
  const width = widths[index%widths.length];
  await page.setViewportSize({width,height:width < 760 ? 760 : 900});
  const path = new URLSearchParams({ege:n,...route});
  const selector = {topics:'.pw-directory',mix:'.pw-anonymous',sheet:'.pw-paper'}[proof] || '[data-stage='+proof+']';
  await enter(path.toString(),selector);
  const url = new URL(page.url());
  assert.equal(url.hash,'#10-11');
  assert.equal(url.searchParams.toString(),path.toString());
  assert.equal(await q('h2:visible').count(),1);
  assert.equal(await q('details[open],.pw-right,.pw-confirmed,input:checked').count(),0);
  if (proof==='topics') {
    assert.equal(await q('.pw-topic-list li').count(),5);
    assert.equal(await q('.pw-cards a').count(),15);
  } else if (proof==='quick') {
    assert.equal(await q('h2').textContent(),quick[n].title);
    assert.deepEqual(await q('.pw-source > p:not(.pq-kicker)').allTextContents(),quick[n].problem);
    assert.equal(await q('.pq-step').inputValue(),'');
    assert.equal(await q('.pq-link').innerText(),'К занятию →');
    if (n===18) {
      // The number line repeats the adjacent live text. Check that alternative
      // both before and after crossing an excluded endpoint.
      await q('.pw-lab summary').click();
      const axis=q('.pw-lab .pq-axis > svg[aria-hidden=true]');
      const output=q('.pw-lab .pq-axis ~ output');
      assert.ok(await axis.isVisible());
      assert.equal(await output.innerText(),'В (0; 8] корней — 4. Это 1, 2, 6, 7.');
      const slider=q('.pw-lab input[type=range]');
      for (let i=0;i<4;i++) await slider.press('ArrowRight');
      assert.equal(await slider.getAttribute('aria-valuetext'),'2');
      assert.ok(await axis.isVisible());
      assert.equal(await output.innerText(),'В (2; 8] корней — 2. Это 6, 7. Левый конец исключён.');
    }
  } else if (proof==='sheet') {
    assert.equal(await q('.pw-problem').count(),5);
    assert.ok((await q('.pw-paper-label').textContent()).endsWith('Лист '+sheet));
    assert.equal(await q('.pw-answers,.pw-sample').count(),0);
    assert.equal(await q('.pw-problem svg').count(),n<18 ? 5 : 0);
  } else if(proof==='mix') {
    const item=practiceCards(n)[card-1];
    const {lesson}=await getLesson(n,item.method);
    const task=item.stage==='challenge' ? await getProblem(n,item.method) :
      item.stage==='solve' ? lesson.independent : lesson.transfer;
    assert.equal(await q('h2').textContent(),'№ '+n+' · Задача '+card+' из 15');
    assert.deepEqual(await q('.pw-source > p').allTextContents(),task.problem);
    assert.equal(await q('textarea').inputValue(),'');
    assert.equal(await q('.pw-seen').count(),0);
    assert.equal(await q('.pw-signal p:visible,.pw-model p:visible,.pw-checkpoint input').count(),0);
  } else {
    const {lesson}=await getLesson(n,method);
    assert.equal(await q('h2').textContent(),lesson.title);
    assert.equal(await q('.pw-stages [aria-current=step] span').innerText(),String(lessonStages(n,method).findIndex(([p])=>p===proof)+1));
    if(proof==='try') {
      assert.equal(await q('.pw-choices button').count(),lesson.experiment.options.length);
      assert.ok((await q('.pw-pad output').textContent()).length>4);
    } else {
      const task = {steps:lesson.guided,solve:lesson.independent,bridge:lesson.bridge,again:lesson.transfer}[proof];
      assert.deepEqual(await q('.pw-source > p').allTextContents(),task.problem);
      if(proof==='steps') assert.equal(await q('.pw-current h3').textContent(),task.steps[0].ask);
      else assert.equal((await q('form label').textContent()).trim(),task.label);
    }
  }
  const subjects=await ctx.panel.evaluate(el=>{
    const missing=[];
    const duplicate = [...el.querySelectorAll('[id]')].map(x=>x.id);
    if(duplicate.length!==new Set(duplicate).size) missing.push('duplicate id');
    const visible = elem=>elem.getBoundingClientRect().width>0;
    for(const elmt of el.querySelectorAll('svg,button,input,textarea,a,summary')) {
      if(!visible(elmt)) continue;
      if (elmt.matches('svg')) {
        const axis=elmt.matches('[data-stage=quick] .pw-lab .pq-axis > svg[aria-hidden=true]') &&
          elmt.parentElement.parentElement.querySelector('output')?.textContent.trim();
        if(!axis && (!elmt.getAttribute('aria-label') || elmt.getAttribute('role')!=='img')) missing.push('svg');
        if(/NaN|undefined|Infinity/.test(elmt.outerHTML)) missing.push('invalid coordinates');
      } else if (!elmt.textContent.trim() && !elmt.getAttribute('aria-label') && !elmt.labels?.length)
        missing.push(elmt.outerHTML.slice(0,55));
    }
    return missing;
  });
  assert.deepEqual(subjects,[],JSON.stringify(path.toString()));
  await fits();
  // Rotate a handset or resize a desktop while this condition remains mounted.
  const resized = width<760 ? 851 : 320;
  await page.setViewportSize({width:resized,height:resized===320?696:390});
  await fits();
  assert.equal(await q('h2:visible').count(),1);
  if (card) {
    assert.equal(await q('.pw-cards').isVisible(),resized>850);
    assert.equal(await q('.pw-pick-card').isVisible(),resized<=850);
    assert.equal(await q('.pw-skip-cards').isVisible(),resized>850);
  }
}

(async()=>{
  const browser=await openBrowser();
  let count=0;
  try {
    const ctx=await newPage(browser,widths[0],{noStorage:true});
    for (const n of [14,17,18,19]){
      for (const route of entries(n)) {
        await direct(ctx,n,count,route);
        count++;
        if(count%10===0) console.log(engine,count,'direct URLs passed');
      }
      console.log(engine,'№'+n,entries(n).length,'direct URLs and viewport changes passed');
    }
    assert.equal(count,162);
    await ctx.finish();
  } finally {await browser.close();}
})().catch(error => {console.error(error);process.exitCode=1;});
