'use strict';
// Run against the same local HTTP server as pedagogam-class.browser.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require('playwright');
const origin = new URL(process.env.BASE_URL || 'http://127.0.0.1:8765').origin;
const card = (id, mode) => origin + '/pedagogam/task.html?mode=' + mode + '&id=' + id;

async function clean(page) {
  await page.locator('html[data-view-mode="class"]').waitFor();
  const actual = await page.evaluate(() => ({
    fits: document.documentElement.scrollWidth <= innerWidth + 1,
    notes: /Скройте название метода|Вопросы для учителя|Наблюдения по выбранной теме|Записаться на занятие/i.test(document.body.innerText)
  }));
  assert.deepEqual(actual,{fits:true, notes:false},page.url());
  const hidden = ['[data-role=teacher-only]','[data-class-hide]','a[href="/"]',
    'a[href^="/lessons/"]','a[href^="https://t.me/"]','a[href^="mailto:"]','#maxexam-public-assistant .launcher'];
  assert.equal(await page.locator(hidden.map(x => x + ':visible').join(',')).count(),0,page.url());
}

async function share(page, expected, diary) {
  await page.locator('.mx-open-qr').click();
  const dialog = page.locator('dialog.mx-lesson-code[open]');
  const qr = dialog.locator('svg');
  await qr.waitFor();
  const {width,height} = await qr.boundingBox();
  assert.ok(width >= 320 && height >= 320, page.url());
  assert.equal(await dialog.locator('.mx-lesson-qr').getAttribute('data-link'),expected);
  assert.ok(await qr.evaluate((svg,url) => {
    const markup = window.QR.svg(window.QR.encode(url));
    return markup.includes(svg.querySelector('path').getAttribute('d'));
  },expected));
  await dialog.locator('.mx-copy').click();
  const manual = dialog.locator('textarea');
  await manual.waitFor();
  const copied = await manual.inputValue();
  if (diary) assert.equal(copied,diary + '\n' + expected);
  assert.ok(copied.endsWith('\n' + expected),copied);
  assert.doesNotMatch(copied,/private|utm_|mode=projector/);
  await dialog.getByRole('button',{name:'Закрыть'}).click();
  await dialog.waitFor({state:'detached'});
}

async function advance(page, item) {
  const button = page.locator('.mx-advance');
  const content = page.locator('.mx-reveal');
  await button.waitFor();
  assert.equal(await content.innerText(),'');
  await button.click();
  const trap = await content.innerText();
  assert.ok(trap.length > 8,page.url());
  if (item) {
    assert.equal(trap,item.trap);
    assert.ok(!(await page.locator('body').innerText()).includes(item.solution));
  }
  await button.click();
  const solution = await content.locator('div').last().innerText();
  assert.ok(solution.length > 4 && !/undefined|\[object /.test(solution),page.url());
  if (item) assert.equal(solution,item.solution);
  await button.click();
  assert.equal(await content.innerText(),'');
}

async function run() {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {});
  try {
    const context = await browser.newContext({viewport:{width:390,height:700},reducedMotion:'reduce'});
    context.setDefaultTimeout(5000);
    await context.route('**/*',r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror',e => errors.push(page.url()+' '+e.message));
    await page.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:undefined}));
    await page.goto(origin + '/pedagogam/task.html');
    const home = page.locator('a[data-mathexam-home-link][href="/"]');
    assert.ok((await home.boundingBox()).height >= 44);
    await home.click({trial:true});
    await page.goto(card('grid','class'));
    const catalog = await page.evaluate(() => window.MathExamCatalog);
    assert.ok(catalog.length >= 20);
    for (const item of catalog) {
      await page.goto(card(item.id,'class'));
      await clean(page);
      assert.equal(await page.locator('.task-problem p').innerText(),item.prompt);
      assert.equal(await page.locator('.task-notes, .mx-projector-panel, a[data-mathexam-home-link]').count(),0);
      const body = await page.locator('body').textContent();
      assert.ok(!body.includes(item.solution) && !body.includes(item.trap),item.id);
      const draft = page.locator('#draft');
      await draft.scrollIntoViewIfNeeded();
      assert.ok(await draft.evaluate(n => {
        const r = n.getBoundingClientRect();
        return document.elementFromPoint(r.left + r.width/2,r.top + r.height/2) === n;
      }),item.id);
    }
    await page.locator('#draft').fill('Мой первый ход');
    await page.locator('.task-fix').click();
    assert.ok(await page.locator('#draft').evaluate(n => n.readOnly));
    await page.reload();
    assert.equal(await page.locator('#draft').inputValue(),'');
    for (const item of catalog.filter(t => t.followUp)) {
      await page.goto(card(item.id,'teacher'));
      assert.ok(await page.locator('a[data-mathexam-home-link][href="/"]').isVisible());
      const notes = await page.locator('.task-notes').innerText();
      assert.ok(notes.includes(item.solution) && notes.includes(catalog.find(t => t.id === item.followUp).solution));
      assert.equal(await page.locator('.task-notes a').getAttribute('href'),card(item.followUp,'class'));
    }
    await page.goto(card('invalid','projector'));
    assert.match(await page.locator('h1').innerText(),/Не удалось/);
    assert.equal(await page.locator('button').count(),0);
    for (const [width,id] of [[390,'grid'],[1280,'profile13']]) {
      await page.setViewportSize({width,height:700});
      await page.goto(card(id,'projector') + '&utm_source=private');
      await clean(page);
      const item = catalog.find(t => t.id === id);
      assert.ok(await page.locator('.task-problem p').evaluate(n => parseFloat(getComputedStyle(n).fontSize)>=20));
      const timer = page.locator('.mx-time button');
      await timer.click();
      assert.equal(await timer.innerText(),'Пауза');
      await advance(page,item);
      assert.equal(await timer.innerText(),'Старт');
      await share(page,card(id,'class'),item.diary);
    }
    await page.setViewportSize({width:390,height:700});
    for (const alias of ['wl','student','class','clean','embed']) {
      await page.goto(origin + '/exam-lab/tutor.html?' + alias + '=1');
      await clean(page);
      await page.locator('#add').click();
      const url = new URL(await page.locator('#path a').first().getAttribute('href'));
      assert.equal(url.searchParams.get('wl'),'1');
    }
    // Opening the same lab on a projector must not expose the previous draft.
    const lab = origin + '/exam-lab/profile13.html';
    await page.goto(lab);
    await page.locator('#idea').fill('Only on my own page');
    await page.locator('#start').click();
    await page.goto(lab + '?mode=class');
    assert.equal(await page.locator('#idea').inputValue(),'');
    await page.locator('#idea').fill('Only in my class');
    await page.locator('#start').click();
    await page.goto(lab + '?mode=projector');
    assert.equal(await page.locator('#idea').inputValue(),'');
    await page.goto(lab);
    assert.equal(await page.locator('#idea').inputValue(),'Only on my own page');
    const labs = fs.readdirSync('exam-lab',{recursive:true})
      .filter(f => f.endsWith('.html')).map(f => '/exam-lab/' + f);
    const exercises = labs.concat(['/docs/exam-lab/profile16-repayment-plans.html','/school-discovery/grid-area.html']);
    for (const file of exercises) {
      await page.goto(origin + file + '?mode=class' + (file.includes('grid-area') ? '#teacher' : ''));
      await clean(page);
      await page.goto(origin + file + '?mode=projector');
      await page.locator('.mx-projector-panel').waitFor();
      await clean(page);
      // The indexes and route builders lead to exercises and have no answer key.
      if (!/\/(?:index|help|tutor)\.html$/.test(file)) await advance(page);
    }
    await share(page,origin + '/school-discovery/grid-area.html?mode=class');
    await page.evaluate(() => {location.hash = 'week';});
    await page.waitForSelector('.mx-projector-panel');
    await advance(page);
    await share(page,origin + '/school-discovery/grid-area.html?mode=class#week');
    for (const [path,answer] of [
      ['/docs/exam-lab/profile16-repayment-plans.html?mode=projector#later','727,5'],
      ['/docs/exam-lab/profile16-repayment-plans.html?mode=projector#week','1100'],
      ['/exam-lab/rescue.html?mode=projector&probe=3#gapPanel','Ответ: 27.']
    ]) {
      await page.goto(origin + path);
      await page.locator('.mx-advance').click();
      await page.locator('.mx-advance').click();
      assert.ok((await page.locator('.mx-reveal').innerText()).includes(answer),path);
      await share(page,origin + path.replace('projector','class'));
    }
    for (const set of ['procenty','drobi','delenie','uravneniya','treugolniki']) {
      const suffix = '&set=' + set + '&hints=0';
      const warmup = origin + '/pedagogam/class.html?mode=';
      await page.goto(warmup + 'projector' + suffix);
      await clean(page);
      await advance(page);
      await share(page,warmup + 'class' + suffix);
      await page.goto(warmup + 'class' + suffix);
      await clean(page);
      assert.ok(await page.locator('[data-pupil=help]').isHidden());
    }
    assert.deepEqual(errors,[]);
    console.log('Classroom, projection and QR passed for ' + catalog.length + ' cards, ' + exercises.length + ' lab/grid pages and 5 warmups.');
  } finally {
    await browser.close();
  }
}
run().catch(error => {console.error(error);process.exitCode=1;});
