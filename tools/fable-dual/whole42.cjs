'use strict';
// Run via whole42.py, which pins every local asset and quotes the plain text hint.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright-core');

async function run(browser, fixture, width) {
  const {files, root, hint} = fixture;
  const ctx = await browser.newContext({viewport:{width,height:820},serviceWorkers:'block',offline:true});
  const loaded = new Set();
  const errors = [];
  try {
    await ctx.route('**/*', route => {
      const url = new URL(route.request().url());
      const entry = url.pathname === '/b/oge26-2/42/';
      const path = entry ? '@entry' : url.pathname.slice(root.length) + (url.pathname.endsWith('/')?'index.html':'');
      if (url.origin !== 'https://mathexam.invalid' || (!entry && !url.pathname.startsWith(root)) ||
          !Object.hasOwn(files, path)) return route.abort();
      const mime = entry ? 'text/html' : {js:'application/javascript',css:'text/css',html:'text/html'}[path.split('.').pop()];
      loaded.add(path);
      return route.fulfill({body:files[path],contentType:mime+'; charset=utf-8'});
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', err => errors.push(err.name));
    await page.goto('https://mathexam.invalid/b/oge26-2/42/');
    const labels = [];
    labels.push(await page.locator('#practice').innerText());
    await page.locator('#practice').click();
    await page.waitForURL('https://mathexam.invalid'+root+'percentages/');
    const item = page.locator('#map a[href="percent-meaning.html"]');
    labels.push(await item.locator('h3').innerText());
    await item.click();
    await page.waitForURL('https://mathexam.invalid'+root+fixture.page);
    await page.waitForFunction(() => !!window.MathExamBasicsStandalone);
    // The standalone loader selects practice on arrival and moves the nav into a menu.
    assert.ok(await page.locator('#view-practice').isVisible());
    labels.push(await page.locator('.bs-navigation > summary').innerText());
    await page.locator('.bs-navigation > summary').click();
    labels.push(await page.locator('button[data-nav="learn"]').innerText());
    await page.locator('button[data-nav="learn"]').click();
    labels.push(await page.locator('#l-title').innerText());
    assert.deepEqual(labels, ['Начать заниматься →','100%, 1% и доля','Тема и результаты',
      'Разбор','Целое — это всегда 100%']);
    const fb = page.locator('#l-fb'), next = page.locator('#l-next');
    assert.deepEqual(await page.locator('#l-q label span').allTextContents(),['30%','100%','300%','1%']);
    assert.ok(await next.isDisabled());
    for (const [index, expected] of [[0,'Тридцать'], [3,'Один процент'], [2,hint], [1,'Верно.']]) {
      await page.locator('#l-q input[value="'+index+'"]').check();
      await page.locator('#l-check').click();
      assert.ok(await fb.isVisible());
      const message = await fb.textContent();
      assert.ok(message.includes(expected), 'feedback at index '+index);
      assert.equal(await next.isEnabled(), index===1, 'next at index '+index);
      assert.equal(message.includes(hint), index===2, 'wrong hint');
      if (index===2) {
        assert.ok(await fb.evaluate(e => e.scrollWidth<=e.clientWidth &&
          e.getBoundingClientRect().left>=0 && e.getBoundingClientRect().right<=innerWidth), 'overflow');
      }
    }
    await next.click();
    assert.ok((await page.locator('#l-title').innerText()).includes('Один процент'));
    assert.deepEqual(errors, []);
    assert.deepEqual([...loaded].sort(), Object.keys(files).sort());
    return {width, options:4, next_step:true, overflow:false, labels};
  } finally {
    await ctx.close();
  }
}

async function main() {
  const data = JSON.parse(fs.readFileSync(0,'utf8'));
  const browser = await chromium.launch({executablePath:data.executable,timeout:45000,
    env:{HOME:process.env.HOME,PATH:'/usr/bin:/bin',LANG:'C.UTF-8'}});
  try {
    const checks = [];
    for (const width of [360,1280]) checks.push(await run(browser, data, width));
    console.log(JSON.stringify({chromium:browser.version(),checks}));
  } finally {
    await browser.close();
  }
}
main().catch(err => {console.error(err.name, err.message.slice(0,280));process.exitCode=1;});
