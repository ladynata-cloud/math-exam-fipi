'use strict';
// From the repository root against a static site on port 8765.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require('playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765';
const catalogue = fs.readFileSync('pedagogam/50-trenazherov/index.html','utf8');
const tasks = Array.from(catalogue.matchAll(/class="topic" href="(\/trainers\/oge-basics\/[^"]+)"/g),m=>m[1]);
assert.equal(tasks.length,23);
(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    const context = await browser.newContext({reducedMotion:'reduce'});
    context.setDefaultTimeout(9000);
    await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
    const errors=[];
    context.on('page',p=>p.on('pageerror',e=>errors.push([p.url(),e.message])));
    await Promise.all(Array.from({length:3},async()=>{
      const teacher=await context.newPage(), pupil=await context.newPage();
      await pupil.setViewportSize({width:390,height:700});
      const action=key=>teacher.locator('[data-mx="'+key+'"]').click();
      const problem='#mx-notebook .mx-problem';
      while (tasks.length) {
        const path=tasks.shift();
        await teacher.goto(base+path+'?mode=projector');
        assert.equal(await teacher.locator('#mx-notebook').count(),0);
        assert.ok(!await teacher.evaluate(()=>window.MathExamRemediationBank));
        if (path.endsWith('/negative-add-subtract.html')) {
          await action('qr');
          assert.match(await teacher.locator('.mx-qr-screen').innerText(),/Числа могут измениться/);
          await teacher.keyboard.press('Escape');
          await teacher.locator('.mx-qr-screen').waitFor({state:'detached'});
        }
        await action('example');
        await teacher.locator(problem).waitFor();
        const content=await teacher.locator(problem).innerHTML();
        assert.ok(content && !content.includes('undefined'),path);
        for (const key of ['question','answer']) {
          await action(key);
          const text=await teacher.locator('#mx-stage').innerText();
          assert.ok(text && !text.includes('undefined'),path);
        }
        await action('qr');
        const code=teacher.locator('.mx-qr-screen .mx-code');
        await code.locator('svg').waitFor();
        const url=new URL(await code.getAttribute('data-link'));
        assert.equal(url.origin+url.pathname,base+path);
        assert.equal(url.searchParams.get('mode'),'class');
        assert.equal(url.searchParams.get('view'),'notebook');
        assert.match(url.searchParams.get('seed'),/^\d+$/);
        await pupil.goto(url.href);
        await pupil.locator(problem).waitFor();
        assert.equal(await pupil.locator(problem).innerHTML(),content,path);
        assert.equal(await pupil.locator('#mx-stage,.mx-projection,input:visible,.solution:visible').count(),0);
        assert.ok(await pupil.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path);
      }
    }));
    assert.deepEqual(errors,[]);
    console.log('CLASSROOM_NOTEBOOK_OK 23 matching tasks after QR handoff');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
