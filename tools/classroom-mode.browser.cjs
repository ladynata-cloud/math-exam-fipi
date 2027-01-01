'use strict';
// Run against a local static checkout alongside classroom-links.browser.cjs.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const origin = new URL(process.env.BASE_URL || 'http://127.0.0.1:8765').origin;
const grid = '/school-discovery/grid-area.html';
const plan = '/trainers/oge-1-5-trainers/practice-1-5-plan-reading.html';

async function mode(page, path, screen) {
  await page.goto(origin+path);
  await page.locator('html[data-view-mode=class] .mx-classbar').waitFor();
  assert.equal(await page.locator('.mx-projection:visible').count(), Number(screen),path);
  assert.equal(await page.locator([
    '#mx-site-return:visible','[data-mx-return]:visible','[data-class-share]:visible',
    'button[data-mode=teacher]:visible','#maxexam-public-assistant .launcher:visible'
  ].join(',')).count(),0,path);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path);
}

async function projector(page) {
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
  const at = s=>page.locator(s);
  const choose = key=>at('[data-mx="'+key+'"]').click();
  for (const alias of ['wl=1','class=1','student=1','clean=1','embed=1','mode=class']) {
    await mode(page,grid+'?'+alias+'&teacher=1#teacher',false);
    assert.equal(await at('#goTeacher').count(),0);
    await at('#y').waitFor();
  }
  await mode(page,grid+'?wl=1&projector=1',true);
  await mode(page,grid+'?mode=projector&teacher=1&draft=private#teacher',true);
  assert.equal(await at('#goTeacher').count(),0);
  await choose('timer');
  await page.waitForFunction(()=>/Пауза · 00:0[1-9]/.test(document.querySelector('[data-mx=timer]').textContent));
  await choose('question');
  assert.equal(await at('[data-mx=timer]').getAttribute('aria-pressed'),'false');
  assert.doesNotMatch(await at('#mx-stage').innerText(),/72/);
  await choose('answer');
  assert.match(await at('#mx-stage').innerText(),/72/);
  await choose('start');
  assert.equal(await at('#mx-stage').isVisible(),false);
  assert.match(await at('[data-mx=timer]').innerText(),/00:00/);
  await choose('qr');
  const dialog = at('dialog.mx-qr-screen');
  await dialog.locator('svg').waitFor();
  assert.ok((await dialog.locator('svg').boundingBox()).width>=320);
  const link = origin+grid+'?mode=class&step=1';
  assert.equal(await dialog.locator('[data-link]').getAttribute('data-link'),link);
  await dialog.locator('.mx-diary').click();
  assert.ok(await dialog.locator('textarea').evaluate((el,link)=>
    el.selectionStart===0 && el.selectionEnd===el.value.length &&
    el.value.includes(link) && !/72|private|teacher/.test(el.value),link));
  await page.emulateMedia({media:'print'});
  assert.equal(await at('body > :visible').count(),1);
  assert.ok(await dialog.locator('svg').isVisible());
  assert.equal(await dialog.locator('button:visible,textarea:visible').count(),0);
  await page.emulateMedia({media:'screen'});
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  const enter = async (field,value)=>{
    await at(field).fill(value);
    await at(field).press('Enter');
  };
  await enter('#y','36');
  await enter('#y','72');
  assert.equal(await at('#next').count(),0);
  await at('#cell').click();
  await enter('#mini','4');
  await enter('#y','72');
  await at('#next').click();
  await choose('answer');
  assert.match(await at('#mx-stage').innerText(),/90/);
  await choose('qr');
  assert.equal(await dialog.locator('[data-link]').getAttribute('data-link'),origin+grid+'?mode=class&step=2');
  await page.goto(origin+'/school-discovery/class-set.html');
  await at('#mx-site-return').waitFor();
  await mode(page,'/school-discovery/class-set.html?mode=class',false);
}

async function scoring(page) {
  const at = s=>page.locator(s);
  await page.goto(origin+plan);
  const more = at("details:has([data-mode=teacher]):not([open]) > summary");
  if (await more.count()) await more.click();
  await at('[data-mode=teacher]').click();
  assert.match(await at('#feedback').innerText(),/Правильный ответ/);
  await at('[data-mode=train]').click();
  assert.equal(await at('#hint').isVisible(),false);
  await at('#check').click();
  assert.match(await at('#feedback').innerText(),/Сначала/);
  assert.match(await at('#side-score').textContent(),/0/);
  await mode(page,plan+'?mode=class',false);
  await mode(page,'/geometry-course/trainers/ch2-p1-t2-overlay-sas.html?mode=class#task-4',false);
  assert.match(await at('#pnum').innerText(),/4 из 5/);
  await at('#neqBtn').click();
  assert.match(await at('#msg').innerText(),/Сначала наложите/);
  await mode(page,'/trainers/equations-builder.html?mode=class',false);
  await at('.mbtn').first().click();
  await at('[data-class-hint]').click();
  const select = async (op,expr)=>{
    await at('#ops button').filter({hasText:op}).click();
    await at('#exprs button').filter({hasText:expr}).click();
  };
  const enter = async value=>{
    await at('#ans').fill(value);
    await at('#ans').press('Enter');
  };
  await select(/вычесть/i,'x = 9 − 5');
  await enter('4.9');
  assert.equal(await at('.donecard').count(),0);
  await enter('4');
  assert.match(await at('#sbar').innerText(),/Самостоятельно\s*0\/1/);
  await at('.donecard .next').click();
  await select(/прибавить/i,'x = 3 + 7');
  await enter('10');
  assert.match(await at('#sbar').innerText(),/Самостоятельно\s*1\/2/);
}

async function catalogue(context) {
  const hub = await context.newPage();
  await hub.goto(origin+'/pedagogam/50-trenazherov/');
  const paths = await hub.locator('a.topic').evaluateAll(links=>links.map(link=>link.pathname));
  assert.equal(new Set(paths).size,50);
  await hub.close();
  await Promise.all(Array.from({length:3},async()=>{
    const tab=await context.newPage();
    while (paths.length) {
      const path=paths.shift();
      await tab.setViewportSize({width:390,height:700});
      await mode(tab,path+'?mode=class',false);
      await tab.setViewportSize({width:1280,height:720});
      await mode(tab,path+'?mode=projector',true);
      await tab.locator('[data-mx=qr]').click();
      const qr=tab.locator('dialog.mx-qr-screen .mx-code');
      await qr.locator('svg').waitFor();
      assert.ok((await qr.locator('svg').boundingBox()).width>=320,path);
      const url=new URL(await qr.getAttribute('data-link'));
      assert.equal(url.origin+url.pathname,origin+path);
      assert.equal(url.searchParams.get('mode'),'class');
      assert.equal(url.searchParams.has('projector'),false);
    }
    await tab.close();
  }));
}

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
  try {
    const context=await browser.newContext({viewport:{width:390,height:760},reducedMotion:'reduce'});
    context.setDefaultTimeout(10000);
    const errors=[];
    context.on('page',page=>page.on('pageerror',e=>errors.push(page.url()+' '+e.message)));
    await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    await projector(await context.newPage());
    await scoring(await context.newPage());
    await catalogue(context);
    assert.deepEqual(errors,[]);
    console.log('CLASSROOM_MODE_OK 50 class + 50 projector, aliases, QR, print, feedback, scoring');
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
