'use strict';
// Run with Playwright on NODE_PATH. All trainer resources come from this checkout.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const task = origin + '/trainers/oge-task6-fractions.html';
const basic = '/trainers/oge-basics/fraction-common-denominator.html';
const topLink = '[data-trainer-entry-links] a[href$="fraction-common-denominator.html"]';
const settingsLink = '#settings a[href$="fraction-common-denominator.html"]';

async function visit(browser, width, scenario) {
  const context = await browser.newContext({viewport:{width,height:800}, serviceWorkers:'block', reducedMotion:'reduce'});
  context.setDefaultTimeout(5500);
  const errors = [];
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    const name = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (url.origin !== origin || route.request().method() !== 'GET' ||
        !name.startsWith(root + path.sep) || !fs.existsSync(name) || !fs.statSync(name).isFile()) return route.abort();
    return route.fulfill({path:name});
  });
  try {
    const page = await context.newPage();
    await scenario(page);
    assert.equal(context.pages().length, 1);
    assert.deepEqual(errors, []);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } finally {
    await context.close();
  }
}

async function detour(page, link, browserBack) {
  const identity = await page.textContent('#taskInfo');
  if (link === settingsLink) await page.click('#settings > summary');
  await page.click(link);
  await page.waitForURL(origin + basic + '?oge6Task=0');
  await page.waitForSelector('[data-oge6-return]');
  await page.click('#fg-short');
  await page.fill('#fg-fast','16');
  await page.click('#fg-check');
  await page.waitForSelector('#fg-m');
  if (browserBack) await page.goBack();
  else await page.click('[data-oge6-return]');
  await page.waitForSelector('#ans');
  assert.equal(await page.textContent('#taskInfo'), identity);
  assert.equal(await page.inputValue('#ans'), '-31/');
}

async function sameCredit(page, link) {
  await page.goto(task);
  assert.equal(await page.inputValue('#ans'), '');
  await page.fill('#ans','-31/');
  await detour(page,link,link === settingsLink);
  await page.fill('#ans','-31/50');
  await page.click('#check');
  assert.match(await page.innerText('#taskState'), /с помощью/);
  await page.click('#check');
  assert.equal(await page.inputValue('#ans'), '');
  await page.fill('#ans','1,8');
  await page.press('#ans','Enter');
  assert.match(await page.innerText('#taskState'), /самостоятельно с первой/);
  assert.match(await page.textContent('#counter'), /самостоятельно 1 · с помощью 1/);
}

async function correctedDraft(page, keyboard) {
  await page.goto(task);
  await page.waitForSelector('#task6-credit',{state:'attached'});
  await page.fill('#ans','31/50');
  await page.click('#check');
  assert.equal(await page.locator('#task6-advice').count(), 0);
  await page.click('#hintToggle');
  await page.waitForSelector('#task6-advice');
  await page.fill('#ans','-31/');
  assert.equal(await page.textContent('#mark'), '');
  assert.equal(await page.locator('#task6-advice').count(), 0);
  await page.fill('#stepAnswer','50');
  await page.click('#stepCheck');
  const accepted = await page.textContent('#hintSteps');
  assert.match(accepted, /знаменатель/);
  async function wrongStep() {
    await page.fill('#stepAnswer','1');
    await page.press('#stepAnswer','Enter');
    await page.waitForSelector('#task6-step-advice');
    assert.equal(await page.getAttribute('#stepAnswer','aria-invalid'),'true');
  }
  async function noStaleError() {
    assert.equal(await page.getAttribute('#stepAnswer','aria-invalid'),null);
    assert.equal(await page.textContent('#stepFeedback'),'');
    assert.equal(await page.locator('#task6-step-advice').count(),0);
    assert.equal(await page.textContent('#hintSteps'),accepted);
  }
  await wrongStep();
  await page.fill('#stepAnswer','10');
  await noStaleError();
  await detour(page,topLink,false);
  assert.equal(await page.inputValue('#stepAnswer'),'10');
  await noStaleError();
  await wrongStep();
  await page.fill('#ans','-31/50');
  if (keyboard) await page.press('#ans','Enter');
  else await page.click('#check');
  assert.match(await page.innerText('#mark'), /Верно! Решено с помощью/);
  await noStaleError();
}

async function modelReturn(page) {
  await page.goto(origin + '/route/fractions/');
  await page.click('#guide');
  await page.fill('#work input','12');
  await page.click('#more > summary');
  await page.click('#more a[href*="grade6-nok"]');
  await page.click('#jump-launch');
  await page.click('[data-authored-case] a');
  const entry = origin + '/trainers/grade6-nok.html?task=nt-1-5#lcm-jumps';
  await page.waitForURL(entry);
  await page.click('#lcm-jumps [data-return]');
  await page.fill('#divisor-a','2');
  await page.click('#accept-a');
  await page.fill('#quotient-a','6');
  await page.reload();
  assert.equal(await page.inputValue('#quotient-a'),'6');
  assert(await page.isHidden('#lcm-jumps'));
  await page.goBack();
  await page.goBack();
  assert.equal(await page.inputValue('#work input'),'12');
  await page.goto(entry);
  await page.waitForSelector('#lcm-jumps');
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    for (const width of [360,1280]) {
      for (const link of [topLink,settingsLink]) await visit(browser,width,page => sameCredit(page,link));
      await visit(browser,width,page => correctedDraft(page,width === 360));
      await visit(browser,width,modelReturn);
      console.log('Fraction practice and LCM return passed at',width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
