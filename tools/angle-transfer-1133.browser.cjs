'use strict';
// Run with a local HTTP root on 8175. Every scenario uses a fresh browser context.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const root = new URL(process.env.MATHEXAM_ORIGIN || 'http://127.0.0.1:8175/').origin;
const start = root + '/ggb/15/';

async function lab(page) {
  const cv = page.locator('#cv');
  async function drag(points) {
    await cv.scrollIntoViewIfNeeded();
    const box = await cv.boundingBox();
    const move = (x, y) => page.mouse.move(box.x + box.width*x/640, box.y + box.height*y/440);
    await move(265, 135);
    await page.mouse.down();
    for (const [x, y] of points) await move(x, y);
    await page.mouse.up();
  }
  const next = () => page.locator('#nextBtn').click();
  await drag([[150,110], [220,210], [360,110], [420,220]]);
  await page.locator('.opt').filter({hasText:'Нет'}).click();
  await next();
  await drag([[320,160]]);
  await next();
  await page.locator('.opt').filter({hasText:'Не больше одного'}).click();
  await next();
  await drag([[26,344]]);
  await next();
  await page.locator('#foldBtn').click();
  await next();
  await page.locator('.bridge a[href$="t2-proof-angle-sum.html"]').click();
  const pick = text => page.locator('.pcard').filter({hasText:text}).click();
  await pick('Проведём через C');
  await pick('секущей AC');
  await pick('секущей BC');
  await next();
  await pick('развёрнутый угол при');
  await pick('поэтому');
  assert.match(await page.locator('#msg').innerText(), /Доказано/);
  await next();
  await next();
  await page.locator('.bridge a[href$="t3-exterior-angle.html"]').click();
  await page.locator('#taskText').waitFor();
  assert.match(await page.title(), /Внешний угол/);
}

async function check(browser, width, js) {
  const page = await browser.newPage({javaScriptEnabled:js, viewport:{width, height:width === 320 ? 568 : 844}});
  const errors = [];
  page.setDefaultTimeout(6500);
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => {
    if (r.status() >= 400 && new URL(r.url()).origin === root) errors.push(r.url());
  });
  const el = s => page.locator(s);
  async function fits() {
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), page.url());
  }
  async function enter(prefix, value, rx) {
    const field = el('#'+prefix+'answer'), out = el('#'+prefix+'feedback');
    await field.fill(value);
    assert.equal(await out.innerText(), '');
    if (prefix === 'solo-') await field.press('Enter');
    else await field.locator('..').locator('button').click();
    assert.match(await out.innerText(),rx);
  }
  try {
    assert.equal((await page.goto(start)).status(),200);
    assert.equal(await el('#solo-solution p').first().isVisible(),false);
    assert.equal(await el('#solo-form').isVisible(),js);
    if (js) {
      await enter('', '38', /Верно/);
      await page.waitForFunction(() => document.querySelector('#try-exterior').getBoundingClientRect().bottom < innerHeight-50);
      await el('#try-exterior a').click();
      await page.waitForURL(start+'#transfer');
      await page.reload();
      await enter('transfer-', '54', /внутренний угол/);
      assert.equal(await el('#try-alone').isVisible(),false);
      await enter('transfer-', '126°', /Верно/);
      await page.waitForFunction(() => document.querySelector('#try-alone').getBoundingClientRect().bottom < innerHeight-50);
    }
    assert(await el('#transfer').isVisible());
    await el('#proof summary').press('Enter');
    assert.match(await el('#proof').innerText(), /∠ABD = ∠A \+ ∠C/);
    if (js) {
      await el('#try-alone a').press('Enter');
      await page.waitForURL(start+'#independent');
      assert(await el('#independent:focus').count());
      for (const [value, rx] of [
        ['39x', /одним числом/], ['-3', /больше 0/], ['63', /внутренний угол B/],
        ['78°', /больший угол C/], ['117', /сумма/], ['58,5', /поровну/], ['40', /Удвойте/]
      ]) {
        await enter('solo-', value, rx);
        assert.doesNotMatch(await el('#solo-feedback').innerText(), /39/);
      }
    }
    await el('#solo-hint summary').press('Enter');
    assert.equal(await el('.parts span').count(),3);
    if (js) await enter('solo-', '39,0 °', /Верно/);
    await el('#solo-solution summary').press('Enter');
    assert.match(await el('#solo-solution').innerText(),/39° \+ 78° \+ 63° = 180°/);
    await fits();
    await el('#independent a[href$="#practiceSection"]').press('Enter');
    await page.waitForURL(root+'/oge/geometry/task-15-external-angle.html#practiceSection');
    if (js) {
      await el('#btnC').press('Enter');
      assert.match(await el('#warningMsg').innerText(), /смежные/);
      for (const [i, degrees] of ['102', '97'].entries()) {
        if (i) await el('#practiceNext').click();
        await el('#btnA').press('Enter');
        await el('#btnB').press('Enter');
        await el('#practiceInput').fill(degrees);
        await el('#practiceCheck').click();
        assert.match(await el('#practiceFeedback').innerText(), i ? /Верно самостоятельно/ : /Верно после помощи/);
        assert.equal(await el('#practiceNext').isVisible(), i === 0);
      }
      assert.equal(await el('#scoreCount').innerText(),'1');
      assert.equal(await el('#hintCount').innerText(),'1');
      await page.reload();
      assert.equal(await el('#scoreCount').innerText(),'1');
      await page.goto(start+'#independent');
      await el('#independent a[href$="t3-exterior-angle.html"]').click();
      await el('#taskText').waitFor();
      await page.goto(start);
      await el('a[href$="t1-angle-sum-lab.html"]').click();
      await lab(page);
    } else {
      assert.match(await el('#practiceSection').innerText(), /бумажного опыта/);
    }
    assert.deepEqual(errors,[]);
    console.log(width,js?'interactive':'HTML','OK');
  } finally { await page.close(); }
}
// Reloading the last step creates a new document with the previous step hidden.
// Traverse the real history entries, including the browser's scroll restoration.
async function checkHistory(browser, width, height) {
  const page = await browser.newPage({viewport:{width, height}, hasTouch: true});
  page.setDefaultTimeout(6500);
  const el = selector => page.locator(selector);
  async function at(hash) {
    await page.waitForURL(start + hash);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.waitForFunction(selector => {
      const step = document.querySelector(selector);
      const heading = step.querySelector('h2').getBoundingClientRect();
      return !step.hidden && step === document.activeElement &&
        heading.height > 0 && heading.top >= 0 && heading.bottom <= innerHeight;
    }, hash);
  }
  try {
    await page.goto(start + '#transfer');
    await el('#transfer-answer').fill('126');
    await el('#transfer-answer').press('Enter');
    await el('#try-alone a').press('Enter');
    await at('#independent');
    await page.reload();
    await el('#solo-hint summary').tap();
    await el('#solo-answer').fill('37');
    await page.goBack();
    await at('#transfer');
    await el('#transfer-answer').fill('54');
    await el('#transfer-answer').press('Enter');
    assert.match(await el('#transfer-feedback').innerText(), /внутренний угол/);
    await page.goForward();
    await at('#independent');
    assert.equal(await el('#solo-answer').inputValue(), '37');
    assert.equal(await el('#solo-solution').getAttribute('open'), null);
    await el('#solo-form button').tap();
    await page.goBack();
    await at('#transfer');
    assert.equal(await el('#transfer-answer').inputValue(), '54');
    console.log(width, 'reload, back, forward, back OK');
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    for (const width of [320,390,1280]) for (const js of [false,true]) await check(browser,width,js);
    for (const [width,height] of [[320,568],[390,844],[568,320],[1280,844]]) {
      await checkHistory(browser,width,height);
    }
    console.log('ANGLE_TRANSFER_1133_OK');
  } finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
