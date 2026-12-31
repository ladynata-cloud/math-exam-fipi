'use strict';
// The two entrances to a condition must share its optional draft. Adjacent
// methods, numbers and follow-up tasks must not acquire that text or its help.
const assert = require('node:assert/strict');
const {openBrowser,newPage,engine} = require('./local-browser.cjs');
const {practiceCards} = require('../../assets/profile-workshops/catalog.js');

async function run(browser,width) {
  const ctx = await newPage(browser,width);
  const {page,enter,finish,q,requests,fits} = ctx;
  const keys = () => page.evaluate(() => Object.keys(sessionStorage)
    .filter(k => k.startsWith('mathexam:proof:')).sort());
  const draft = q('textarea'), copy = q('.pq-save button');
  const entries = [
    [14,'section','solve'], [14,'','solve'], [14,'skew','solve'],
    [14,'section','again'], [14,'section','challenge'], [17,'secant','solve'],
    [18,'roots','again'], [19,'invariant','challenge']
  ].map(([n,method,stage],i) => {
    const card = practiceCards(n).find(c=>c.method===method && c.stage===stage).card;
    const mixed = 'ege='+n+'&proof=mix&card='+card;
    const normal = stage==='challenge' ? mixed : 'ege='+n+'&proof='+stage+(method?'&method='+method:'');
    return {mixed,normal,stage,token:'Условие '+i+' <b>черновик 913577</b>',
      key:'mathexam:proof:v1:'+[n,method,stage].filter(Boolean).join(':')};
  });
  const recorded = [];
  for (const entry of entries) {
    await enter(entry.mixed+'&from=class','.pw-anonymous');
    assert.equal(await draft.inputValue(),'');
    assert.equal(await q('.pw-assisted').textContent(),'');
    await draft.fill(entry.token);
    await q('.pw-signal summary').press('Enter');
    await q('.pw-assisted').filter({hasText:'выбор метода'}).waitFor();
    assert.deepEqual(await keys(),recorded);
    await copy.press('Enter');
    recorded.push(entry.key);
    recorded.sort();
    assert.deepEqual(await keys(),recorded);
    await q('.pw-head a:not(.pq-link)').press('Enter');
    const resume = page.locator('#atlas-part-10-11 .ap-resume:focus');
    await resume.waitFor();
    assert.equal(new URL(await resume.evaluate(a=>a.href)).search.slice(1),entry.mixed);
    await resume.press('Enter');
    await q('.pw-anonymous').waitFor();
    assert.equal(await draft.inputValue(),entry.token);
    assert.equal(await q('details[open]').count(),0);
    await fits();
  }
  for (const entry of entries.reverse()) {
    // The last card can be its own only entrance. Open a new document even
    // when its URL (including the fragment) already matches the current URL.
    await page.goto('about:blank');
    await enter(entry.normal,'[data-stage='+entry.stage+']');
    assert.equal(await draft.inputValue(),entry.token);
    assert.equal(await q('.pw-draft').textContent(),entry.token);
    assert.equal(await q('details[open],.pw-right,.pw-draft b').count(),0);
    assert.match(await q('.pw-assisted').innerText(),/выбор метода/);
    await copy.press('Enter');
    recorded.splice(recorded.indexOf(entry.key),1);
    assert.deepEqual(await keys(),recorded);
    await page.reload();
    await draft.waitFor();
    assert.equal(await draft.inputValue(),'');
    assert.equal(await q('.pw-assisted').textContent(),'');
  }
  assert.ok(requests.every(request=>!JSON.stringify(request).includes('913577')));
  await finish();
  console.log(engine,width,'PASS eight isolated drafts, exact return, reload and removal');
}
(async()=>{
  const browser = await openBrowser();
  try {
    for(const width of (process.env.WORKSHOP_WIDTHS || '320,1280').split(',').map(Number))
      await run(browser,width);
  } finally {await browser.close();}
})().catch(e=>{console.error(e); process.exitCode=1;});
