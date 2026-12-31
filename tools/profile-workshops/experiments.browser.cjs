'use strict';
// Replay each experiment on the actual homepage. Capture the mathematical change
// at two sizes, including the wrong move and its repair, with the same controls.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {catalog,getLesson} = require('../../assets/profile-workshops/catalog.js');
const {engine,openBrowser,newPage,out} = require('./local-browser.cjs');
const widths = (process.env.WORKSHOP_WIDTHS || '320,1280').split(',').map(Number);
const changes = {
  14:{
    '':['[data-face=side]','[data-flat]'],
    dihedral:[['[data-shift]','Home'],'[data-cross]'],
    distance:['[data-view-mode]', ['[data-distance-slider]','Home'],['[data-distance-slider]','ArrowRight',8]],
    section:['[data-ratio="0.5"]','[data-plate]'],
    skew:['[data-translate]', ['[data-skew-height]','End']]
  },
  17:{
    '':[['[data-p17-shift]','End'],'[data-p17-measure]','[data-p17-common]'],
    circle:['[data-show-ring]','[data-shift]'],
    secant:['[data-compare]',['input','End']],
    median:['[data-middle]','[data-reflect]'],
    tangents:['[data-side=inner]','[data-offset]', ['input','End']]
  },
  18:{
    '':['.pw-controls button:last-child'],
    degree:['[data-a="2"]'],
    domain:['[data-a="-1"]'],
    roots:['[data-a="3"]'],
    symmetry:['[data-a="-0.5"]']
  },
  19:{
    '':[...[1,2,3,5,7].map(n => '.pw-deck button:nth-child('+n+')'),'[data-sum="12"]'],
    remainders:['[data-begin="25"]','[data-remainder="3"]'],
    digits:[['input','Home',1,2]],
    boxes:[['[data-packs]','ArrowRight',3]],
    invariant:['[data-record="0"]','[data-record="1"]','[data-record="0"]','[data-record="1"]']
  }
};

async function observe(ctx,n,method,width) {
  const {experiment} = (await getLesson(n,method)).lesson;
  const {enter,q,capture,fits} = ctx;
  const code=n+'-'+(method || 'start');
  const query='ege='+n+'&proof=try'+(method ? '&method='+method : '');
  await enter(query,'[data-stage=try]');
  await fits();
  // Capture the actual viewport on entry, before the first scroll or selection.
  if(out) await ctx.page.screenshot({
    path:path.join(out,code+'-entry-'+width+'.png'),animations:'disabled'
  });
  const pad=q('.pw-source .pw-pad');
  const read=async()=>({
    output:await pad.locator('output').textContent(),
    caption:await pad.locator('svg[aria-label]').evaluateAll(els=>els.map(e=>e.getAttribute('aria-label')))
  });
  const before = await read();
  if (n!==19) assert.ok(before.caption.length && before.caption.every(Boolean));
  await capture(code+'-before',pad);
  for(const move of changes[n][method]){
    const [selector,key='Enter',times=1,index=0] = typeof move==='string' ? [move] : move;
    for(let i=0;i<times;i++) await pad.locator(selector).nth(index).press(key);
  }
  const after=await read();
  assert.notDeepEqual(after,before,code);
  if(n===14 && method==='skew') {
    assert.match(after.output,/тупым.*меньший/);
  }
  if(n===17 && method==='circle') {
    assert.doesNotMatch(before.caption[0],/диаметром BC/);
    assert.match(after.output,/снаружи/);
  }
  if(n===19 && !method) assert.match(after.output,/5 \+ 7/);
  await fits();
  await capture(code+'-after',pad);
  const wrong = (experiment.correct+1)%experiment.options.length;
  await q('.pw-choices button').nth(wrong).press('Enter');
  assert.equal(await q('.pw-feedback').textContent(),'Проверь ещё раз. '+experiment.feedback[wrong]);
  await q('.pw-tip summary').press('Enter');
  assert.equal(await q('.pw-tip p').textContent(),experiment.hint);
  await capture(code+'-hint',q('.pw-columns'));
  await q('.pw-choices button').nth(experiment.correct).press('Enter');
  assert.equal(await q('.pw-feedback.pw-right').textContent(),'Верно. '+experiment.feedback[experiment.correct]);
  assert.deepEqual(await read(),after);
  await ctx.page.reload();
  await q('[data-stage=try]').waitFor();
  assert.deepEqual(await read(),before);
  assert.equal(await q('.pw-choices [aria-pressed=true],.pw-right').count(),0);
  return {width,code,query,before,after,wrong:experiment.options[wrong],
    feedback:experiment.feedback[wrong],hint:experiment.hint};
}

(async()=>{
  const browser=await openBrowser();
  try {
    for(const width of widths) {
      const file=out && path.join(out,'observations-'+width+'.json');
      const ctx=await newPage(browser,width,{noStorage:true});
      const results=[];
      for(const [n,group] of Object.entries(catalog)){
        for(const [method] of group.topics) {
          results.push(await observe(ctx,Number(n),method,width));
          if(file) fs.writeFileSync(file,JSON.stringify(results,null,2));
          console.log(engine,width,n,method||'start','observation and reset passed');
        }
      }
      await ctx.finish();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
