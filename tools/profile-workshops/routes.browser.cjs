'use strict';
// Simulate a late lesson, a failed module, reloading and sharing URLs in a new document.
// All requests are served locally. No learner input leaves the page.
const assert=require('node:assert/strict');
const {origin,engine,openBrowser,newPage}=require('./local-browser.cjs');
const exam=require('../../ege-profil/exam-map.js');

async function latestWins(browser,width) {
  const suffix='/profile-workshops/14-section.js';
  let release;
  const blocked = new Promise(resolve=>{release=resolve;});
  const ctx=await newPage(browser,width,{
    noStorage:true,
    intercept:async(_,url)=>{
      if (url.pathname.endsWith(suffix)) await blocked;
      return false;
    }
  });
  const {q,enter,page,finish,fits}=ctx;
  try {
    await enter('ege=14&proof=topics&from=class','.pw-directory');
    const started = page.waitForRequest(req => req.url().endsWith(suffix));
    await q('.pw-title').nth(3).press('Enter');
    await started;
    await page.locator('.ap-notice').filter({hasText:'Загружаем'}).waitFor();
    // Leave the slow transfer pending while another number becomes visible.
    await q('.pw-numbers a').nth(1).press('Enter');
    await q('.pw-topic-list li').first().filter({hasText:'Площади в трапеции'}).waitFor();
    await q('.pw-shortcuts').nth(1).locator('a').last().press('Enter');
    await q('[data-stage=solve]').waitFor();
    const draft='Мои рассуждения не должны исчезнуть.';
    await q('textarea').fill(draft);
    const arrived = page.waitForEvent('requestfinished',req=>req.url().endsWith(suffix));
    release();
    await arrived;
    // Wait until the delayed module and its dependencies have evaluated.
    await page.evaluate(() => import('/assets/profile-workshops/14-section.js').then(()=>undefined));
    assert.equal(await q('textarea').inputValue(),draft);
    assert.equal(new URL(page.url()).searchParams.get('ege'),'17');
    assert.equal(new URL(page.url()).searchParams.get('method'),'circle');
    assert.equal(new URL(page.url()).searchParams.get('from'),'class');
    assert.equal(await page.locator('.ap-notice').textContent(),'');
    await q('.pw-signal summary').press('Enter');
    await q('.pw-signal a').press('Enter');
    await q('[data-stage=steps]').waitFor();
    await q('.pw-resume').press('Enter');
    await q('[data-stage=solve]').waitFor();
    assert.equal(await q('textarea').inputValue(),draft);
    await fits();
    await page.reload();
    await q('[data-stage=solve]').waitFor();
    assert.equal(await q('textarea').inputValue(),'');
    assert.equal(await q('details[open],.pw-right').count(),0);
    assert.ok(ctx.requests.every(req => !req.join(' ').includes(draft)));
  } finally {release();await finish();}
}

async function fallback(browser,width) {
  const {page,panel,finish}=await newPage(browser,width,{
    noStorage:true,intercept:async(route,url)=>{
      if (!['/library.js','/17-circle.js','/problems/18.js','/print.js'].some(id => url.pathname.endsWith('profile-workshops'+id))) return false;
      if (url.pathname.endsWith('/library.js') && !page.url().includes('ege=14&')) return false;
      await route.abort('failed');
      return true;
    }
  });
  for(const [n,query] of [[14,'topics'],[17,'try&method=circle'],[18,'mix&card=13'],[19,'sheet&sheet=2']]) {
    await page.goto(origin+'/?ege='+n+'&proof='+query+'#10-11');
    await page.locator('.ap-notice').filter({hasText:'Не удалось открыть занятие'}).waitFor();
    assert.equal(await panel.isVisible(),false);
    const work=page.locator('#atlas-part-10-11 .ap-work');
    await work.waitFor();
    const links = await work.locator('a').evaluateAll(all => all.map(link => link.getAttribute('href')));
    assert.ok(links.includes(exam.href(n)),JSON.stringify(links));
    assert.equal(await page.locator('.ap-picker select').inputValue(),String(n));
  }
  await finish();
}

async function shared(browser,width) {
  const {page,enter,q,finish,fits}=await newPage(browser,width,{noStorage:true});
  await enter('ege=19&proof=try&method=unavailable','.pw-directory');
  await q('.pw-title').first().press('Enter');
  await q('[data-stage=try]').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('method'),null);
  await enter('ege=18&proof=mix&card=16','.pw-directory');
  await q('.pw-resources a').last().press('Enter');
  await q('.pw-paper').waitFor();
  await q('.pw-sheet-tools [role=group] button').last().press('Enter');
  await q('.pw-answers').waitFor();
  await page.reload();
  await q('.pw-paper').waitFor();
  assert.equal(await q('.pw-answers,.pw-sample').count(),0);
  await q('.pw-online').first().press('Enter');
  await q('.pw-anonymous').waitFor();
  assert.equal(await q('.pw-skip-cards').isVisible(),width>850);
  if (width>850) {
    assert.equal(await q('h2:focus').count(),1);
    await page.keyboard.press('Tab');
    assert.equal(await q('.pw-skip-cards:focus').count(),1);
    await page.keyboard.press('Enter');
    assert.equal(await q('.pw-source h3:focus').count(),1);
    await page.keyboard.press('Tab');
    assert.equal(await q('.pw-cards a:focus').count(),0);
    assert.equal(await q('.pw-body :focus').count(),1);
  }
  await q('textarea').fill('Моё решение');
  await q('.pw-model summary').press('Enter');
  await q('.pw-answer-picture svg').waitFor();
  await page.goBack();
  await q('.pw-paper').waitFor();
  assert.equal(await q('.pw-answers,.pw-sample').count(),0);
  await page.goForward();
  await q('.pw-anonymous').waitFor();
  assert.equal(await q('textarea').inputValue(),'Моё решение');
  assert.equal(await q('details[open],.pw-answer-picture').count(),0);
  await q('.pw-signal summary').press('Enter');
  await q('.pw-signal a').press('Enter');
  await q('[data-stage=steps]').waitFor();
  assert.equal(await page.evaluate(()=>history.state.proofReturn),'ege=18&proof=mix&card=11');
  await q('.pw-choices button').first().focus();
  await page.goBack();
  await q('.pw-anonymous h2:focus').waitFor();
  assert.equal(await q('textarea').inputValue(),'Моё решение');
  await page.goForward();
  await q('[data-stage=steps]').waitFor();
  assert.equal(await q('h2:focus').count(),1);
  await q('.pw-resume').press('Enter');
  await q('.pw-anonymous').waitFor();
  await page.goForward();
  await q('[data-stage=steps]').waitFor();
  await q('.pw-resume').press('Enter');
  await q('.pw-anonymous').waitFor();
  await page.goBack();
  await q('.pw-paper').waitFor();
  await page.goForward();
  await q('.pw-anonymous').waitFor();
  assert.equal(await q('textarea').inputValue(),'Моё решение');
  if (width <= 850) await q('.pw-pick-card').press('Enter');
  await q('.pw-cards a').nth(11).press('Enter');
  await q('.pw-anonymous h2').filter({hasText:'Задача 12 из 15'}).waitFor();
  assert.equal(await q('textarea').inputValue(),'');
  assert.equal(await q('.pw-cards').isVisible(),width>850);
  await page.goBack();
  await q('.pw-anonymous h2').filter({hasText:'Задача 11 из 15'}).waitFor();
  assert.equal(await q('h2:focus').count(),1);
  assert.equal(await q('textarea').inputValue(),'Моё решение');
  await fits();
  if (width>850) {
    await q('.pw-mixed-bottom a').first().press('Enter');
    await q('.pw-anonymous h2').filter({hasText:'Задача 12 из 15'}).waitFor();
    await page.keyboard.press('Tab');
    assert.equal(await q('.pw-skip-cards:focus').count(),1);
    await page.goBack();
    await q('.pw-anonymous h2:focus').filter({hasText:'Задача 11 из 15'}).waitFor();
  }
  await q('.pw-signal summary').press('Enter');
  await q('.pw-signal a').press('Enter');
  await q('[data-stage=steps]').waitFor();
  await q('.pw-switch a').first().press('Enter');
  await q('.pw-title').nth(2).press('Enter');
  await q('[data-stage=try]').waitFor();
  assert.equal(await q('.pw-resume').isVisible(),false);
  await finish();
}

(async()=>{
 const browser=await openBrowser();
 try {
   for(const width of (process.env.WORKSHOP_WIDTHS || '320,1280').split(',').map(Number)){
     for(const check of [latestWins,shared,fallback]) {
       await check(browser,width);
       console.log(engine,width,check.name,'passed');
     }
   }
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
