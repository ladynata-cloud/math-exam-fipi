'use strict';
// Run against a static copy of the site on port 8765. Optionally set BASE_URL.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.env.BASE_URL||'http://127.0.0.1:8765';
const base=origin+'/pedagogam/';
const topics=[
  ['procenty','120','480','270'],
  ['drobi','2/7','14/20','0,5'],
  ['delenie','14','104','105'],
  ['uravneniya','1','5','7'],
  ['treugolniki','K','L','A']
];
const pupil=(page,id)=>page.locator('[data-pupil="'+id+'"]');
async function answer(page,value) {
  if(/^[A-Z]$/.test(value))await pupil(page,'group').getByRole('button',{name:value,exact:true}).click();
  else await pupil(page,'value').fill(value);
  await pupil(page,'check').click();
}
async function fits(page){
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url());
}
async function solve(page,key,wrong,first,second,hints) {
  assert.equal(await page.locator('a,iframe,form,nav,.site-header,.md-desk').count(),0);
  assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/);
  assert.equal(await pupil(page,'help').isVisible(),!!hints);
  await pupil(page,'check').click();
  assert.match(await pupil(page,'message').innerText(),/Сначала/);
  if(key==='drobi') {
    await answer(page,'1/0');
    assert.match(await pupil(page,'message').innerText(),/ноль/);
  }
  if(hints) {
    await pupil(page,'help').click();
    assert.ok(await pupil(page,'clue').isVisible());
    assert.doesNotMatch(await pupil(page,'clue').innerText(),/not-for-link/);
    await answer(page,wrong);
    assert.ok((await pupil(page,'message').innerText()).length>0);
    await answer(page,first);
    await pupil(page,'next').click();
    await answer(page,second);
    assert.match(await pupil(page,'summary').innerText(),/после подсказки и исправления/);
  } else {
    assert.match(await pupil(page,'title').innerText(),/^(Запиши|Выбери) ответ$/);
    await answer(page,wrong);
    assert.match(await pupil(page,'stage').innerText(),/2 из 2/);
    assert.equal(await pupil(page,'message').innerText(),'');
    assert.equal(await page.locator('.class-results section').count(),0);
    await pupil(page,'previous').click();
    assert.equal(await pupil(page,'value').inputValue(),wrong);
    await pupil(page,'check').click();
    await answer(page,second);
    assert.match(await pupil(page,'title').innerText(),/1 из 2/);
    assert.equal(await page.locator('.class-results section').count(),2);
  }
  await fits(page);
  await pupil(page,'next').click();
  assert.ok(await pupil(page,'summary').isHidden());
  assert.equal(await pupil(page,'value').inputValue(),'');
  await answer(page,first);
  if(hints)await pupil(page,'next').click();
  await answer(page,second);
  if(hints)assert.match(await pupil(page,'summary').innerText(),/Повтор тех же заданий/);
  else {
    assert.match(await pupil(page,'stage').innerText(),/Повтор/);
    assert.match(await pupil(page,'title').innerText(),/2 из 2/);
  }
}
async function run() {
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try {
    for(const width of [320,390,768,1280]){
      const context=await browser.newContext({viewport:{width,height:700},reducedMotion:'reduce'});
      const errors=[],seen=[];
      context.setDefaultTimeout(5000);
      await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
      await context.grantPermissions(['clipboard-read','clipboard-write'],{origin});
      const teacher=await context.newPage();
      const page=await context.newPage();
      page.on('request',request=>seen.push(new URL(request.url()).pathname));
      for(const tab of [teacher,page])tab.on('pageerror',error=>errors.push(error.message));
      await teacher.goto(base+'?utm_source=diary#lesson-board');
      await teacher.locator('[data-panel=class]:visible').waitFor();
      await teacher.goto(base);
      await teacher.locator('.work-map a[href="#lesson-board"]').click();
      await teacher.locator('[data-panel=class]:visible').waitFor();
      await teacher.reload();
      await teacher.locator('[data-panel=class]:visible').waitFor();
      assert.ok(await teacher.locator('.md-desk').evaluate(e=>{
        const y=e.getBoundingClientRect().top;
        return y>=0 && y<innerHeight/2;
      }),'Direct link should position the teacher at the sharing controls');
      const issue=name=>teacher.locator('[data-issue="'+name+'"]');
      for(const [key,wrong,first,second] of topics){
        await teacher.locator('[data-topic="'+key+'"]').click();
        await teacher.locator('#md-hint').fill('not-for-link');
        for (const hints of [1,0]){
          await teacher.bringToFront();
          await teacher.locator('[name=class-hints][value="'+hints+'"]').check();
          const url=base+'class.html?mode=class&set='+key+'&hints='+hints;
          assert.equal(await teacher.locator('#class-link').inputValue(),url);
          assert.equal(await issue('open').getAttribute('href'),url);
          await issue('copy').click();
          await teacher.waitForFunction(()=>document.querySelector('[data-issue=notice]').textContent.includes('скопирована'));
          assert.equal(await teacher.evaluate(()=>navigator.clipboard.readText()),url);
          await issue('zoom').click();
          const svg=teacher.locator('dialog.class-qr[open] svg');
          assert.ok(await svg.isVisible());
          assert.ok(await svg.evaluate((el,url)=>{
            const qr=QR.encode(url);
            const markup=QR.svg(qr,{border:4});
            return markup.includes(el.querySelector('path').getAttribute('d'));
          },url));
          await teacher.keyboard.press('Escape');
          await fits(teacher);
          if (key==='procenty') {
            await teacher.locator('[data-md=board]').click();
            assert.equal(await pupil(teacher,'help').isVisible(),!!hints);
            if(hints){
              await pupil(teacher,'help').click();
              assert.doesNotMatch(await pupil(teacher,'clue').innerText(),/not-for-link/);
            }
            await teacher.locator('.md-display .md-back').click();
          }
          await page.bringToFront();
          await page.goto(url);
          await solve(page,key,wrong,first,second,hints);
        }
      }
      await page.goto(base+'class.html?set=drobi&hints=0');
      await pupil(page,'check').waitFor();
      assert.equal(await page.locator('#mx-site-return,nav,a').count(),0);
      await page.goto(base+'class.html');
      await page.locator('#mx-site-return').waitFor();
      assert.ok(await page.locator('a[data-mathexam-home-link][href="/"]').isVisible());
      assert.ok(await page.locator('a[href="/pedagogam/#lesson-board"]').isVisible());
      assert.equal(await page.locator('[data-pupil]').count(),0);
      for (const qs of ['?set=unknown','?set=drobi&set=procenty','?set=drobi&hints=2','?set=drobi&hints=1&hints=0']){
        await page.goto(base+'class.html'+qs);
        assert.match(await page.locator('#class-exercise').textContent(),/Ссылка/);
        assert.equal(await page.locator('button,a').count(),0);
      }
      assert.deepEqual([...new Set(seen)].sort(),['/learning/site-return.js','/pedagogam/class-issue.css','/pedagogam/class.html','/pedagogam/lesson-desk.js','/shared/classroom-mode.css','/shared/classroom-mode.js']);
      assert.deepEqual(errors,[]);
      console.log('CLASS_ISSUE_OK',width,topics.length*2,'links, clipboard, QR, two attempts each');
      await context.close();
    }
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
