// Node + Playwright. Local files by default, --live for the public site.
// Intercept at context level so the popup's initial request is covered too.
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {tasks} = require('../../assets/profile-workshops/pair/content.js');
const {repo,origin,out} = require('./local-browser.cjs');
const path = require('node:path'), fs = require('node:fs');
const live = process.argv.includes('--live');
const answers = {
  '19a':['7','32','6','64'], '19b':['6','16','6','27'],
  '18a':['2','(3;7]','2','(3;7]'], '18b':['2','[6;11]','2','(6;11]'],
  '14a':['20','3/5','20','3/5'], '14b':['15','8','20','32/3'],
  '17a':['125','320','625/3','1600/3'], '17b':['77','324','66','289']
};
async function check(browser, id, width = 320) {
  const n = id.slice(0,2), variant = id[2], task = tasks[n][variant === 'a' ? 0 : 1];
  const marker = 'ChangeTest' + id;
  const context = await browser.newContext({viewport:{width,height:width===320?640:840},
    hasTouch:width===320, isMobile:width===320, reducedMotion:'reduce', serviceWorkers:'block'});
  try {
    context.setDefaultTimeout(live ? 30000 : 8000);
    const errors = [];
    context.on('page', p => p.on('pageerror', e => errors.push(e.message)));
    await context.route('**/*', route => {
      const req = route.request(), u = new URL(req.url());
      if (req.url().includes(marker) || req.postData()?.includes(marker)) errors.push('Draft in request');
      if (u.origin !== origin || errors.length || req.method() !== 'GET') return route.abort();
      if (live) return route.continue();
      const file = path.resolve(repo, '.' + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : ''));
      if (!file.startsWith(repo + path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) return route.abort();
      return route.fulfill({path:file});
    });
    const page = await context.newPage();
    const capture = async (p, name, target) => {
      if (target) await target.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),id+' '+name+' overflow');
      if (out) await p.screenshot({path:path.join(out,id+'-'+width+'-'+name+'.png'),animations:'disabled'});
    };
    const entry = origin+'/?ege='+n+'&proof=pair-'+variant+'#10-11';
    assert((await page.goto(entry,{waitUntil:'domcontentloaded'})).ok());
    const root = page.locator('#atlas-part-10-11 .ab-root[data-stage="pair-'+variant+'"]');
    const q = s => root.locator(s), link = q('a[data-change-experiment]');
    const dest = origin+'/downloads/profile-change/MathExam.html#'+id;
    assert.equal(await link.evaluate(a=>a.href),dest);
    assert.equal(await link.getAttribute('target'),'_blank');
    await q('.ab-form textarea').fill(marker);
    await q('input[name=step]').fill(task.fields[0].wrong);
    await q('input[name=result]').fill(task.fields[1].answer);
    await q('.ab-check').click();
    await q('button.ab-hint').click();
    const snapshot = () => root.evaluate(el => ({
      fields:[...el.querySelectorAll('.ab-form input,.ab-form textarea')].map(x=>x.value),
      messages:['.ab-feedback','.ab-hints','.ab-used','.ab-history'].map(s=>el.querySelector(s).textContent),
      grade:el.querySelector('.ab-feedback').className
    }));
    const before = await snapshot();
    assert(before.messages[0].includes(task.fields[0].feedback));
    assert(before.messages[1].includes(task.hints[0]));
    assert.doesNotMatch(before.grade,/ab-match/);
    assert(await link.isVisible());
    assert.equal(await q('.ab-kit').count(),1);
    assert.equal(await q('details.ab-kit[open]').count(),0);
    assert.equal(await q('a[download][href^="/downloads/profile-change/"]').count(),2);
    assert.equal(await q('a[download][href$="/worksheets-'+n+'.pdf"]').count(),1);
    assert.equal(await q('a[download][href="/downloads/profile-change/MathExam.html"]').count(),1);
    const label = await link.textContent();
    const substitute = text => link.evaluate((a,s)=>{ a.textContent=s; },text);
    await substitute('Вариант '+(variant==='a'?'А':'Б')+' задания № '+n+'. Исследуй, как одно изменение в условии повлияет на вывод, и запиши объяснение.');
    await capture(page,'long',link);
    assert.deepEqual(await snapshot(),before);
    await substitute(label);
    await capture(page,'entry',link);
    const [p] = await Promise.all([context.waitForEvent('page'),link.click()]);
    await p.waitForURL(dest,{waitUntil:'domcontentloaded'});
    assert.equal(await p.evaluate(()=>window.opener),null);
    const panel = p.locator('article:visible');
    const find = s => panel.locator(s);
    assert.equal(await panel.getAttribute('aria-labelledby'),'title-'+id);
    assert(await find('.predict').isVisible());
    assert(await find('.work').isHidden());
    assert(await find('.proof').isHidden());
    assert(!((await p.locator('body').textContent()).includes(marker)));
    await capture(p,'first');
    await find('.skip').click();
    assert(await find('.stage').isVisible());
    await capture(p,'model',find('.stage'));
    const input = find('.answers input'), submit = find('.answers button[type=submit]');
    const fill = async values => {
      for (const [i,v] of values.entries()) await input.nth(i).fill(v);
      await submit.click();
    };
    await fill([task.fields[0].wrong,...answers[id].slice(1)]);
    assert.equal(await input.first().getAttribute('aria-invalid'),'true');
    assert((await find('.answers .msg').first().innerText()).trim());
    await find('.help').click();
    const hint = find('.hints li').first();
    assert((await hint.innerText()).trim());
    await capture(p,'hint',hint);
    await fill(answers[id]);
    assert.match(await find('.answers .result').innerText(),/Четыре значения совпали/);
    assert.equal(await find('.answers input[aria-invalid=true],.proof[open]').count(),0);
    await capture(p,'result',find('.answers .result'));
    await p.close();
    assert.equal(page.url(),entry);
    assert.deepEqual(await snapshot(),before);
    const other = variant === 'a' ? 'b' : 'a';
    await q('details.ab-kit > summary').click();
    await q('details.ab-kit details > summary').click();
    await q('.ab-switch a:not([aria-current])').click();
    const opposite = page.locator('#atlas-part-10-11 .ab-root[data-stage="pair-'+other+'"]');
    await opposite.locator('.ab-switch a:not([aria-current])').click();
    await link.waitFor();
    assert.equal(await q('details.ab-kit[open]').count(),0);
    assert.deepEqual(await snapshot(),before);
    assert.deepEqual(errors,[]);
    console.log('PASS',id,width,live?'live':'local','draft, label, popup, error, hint, correction, return');
  } finally { await context.close(); }
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH ||
    (fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)});
  try {
    for (const id of Object.keys(answers)) await check(browser,id);
    await check(browser,'14a',1280);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
