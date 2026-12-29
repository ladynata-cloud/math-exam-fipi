// Real public documents, isolated sessions and no external data services.
'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const school = require('../learning/school-journey.js');
const registry = require('../learning/preparation-map.js');
const origin = 'https://mathexam.space';
const plan = '/#learning-journey';
const cases = [
  ['oge', 'fractions'], ['oge', 'linear'], ['school', 'trig'],
  ['profile', 'trig'], ['profile', 'analysis']
];

async function check(browser, width, goal, topic, mode) {
  const ctx = await browser.newContext({
    viewport: { width, height: 820 }, serviceWorkers: 'block', reducedMotion: 'reduce'
  });
  const expected = school.lessonRoute(goal, topic, registry);
  const errors = [];
  try {
    await ctx.route('**/*', route => {
      const url = new URL(route.request().url());
      const file = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
      if (url.origin !== origin || !file.startsWith(root + path.sep) ||
          !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.abort();
      return route.fulfill({ path: file });
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(6500);
    p.on('pageerror', e => errors.push(e.message));
    const back = p.locator('a[href="/#learning-journey"]:visible');
    const topicBox = p.locator('#sj-topic'), goalBox = p.locator('#sj-goal');
    const primary = p.locator('#sj-resources > li:first-child > a');
    const active = mode === 'plan' || mode === 'storage-off';
    if (mode === 'storage-off') {
      await p.addInitScript(() => Object.defineProperty(window, 'localStorage', {
        get() { throw new DOMException('Storage unavailable','SecurityError'); }
      }));
    }
    if (mode === 'direct') {
      await p.goto(origin + expected.href);
    } else {
      await p.goto(origin + plan);
      await goalBox.selectOption(goal);
      await topicBox.selectOption(topic);
      assert.equal(await primary.getAttribute('href'), expected.href);
      assert.equal(await primary.innerText(), expected.action);
      // The same referrer is insufficient if any additional data is present.
      if (mode === 'extra') await primary.evaluate(a => a.href += '&other=1');
      if (mode === 'unrelated') await p.evaluate(() => history.replaceState(null, '', '/#vybor'));
      await primary.click();
      await p.waitForLoadState('load');
    }
    if (active) {
      await p.waitForURL(origin + expected.href);
      await back.first().waitFor();
      assert.equal(await back.count(), 1);
      assert.match(await back.innerText(), /К плану занятий/i);
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await back.click();
      await p.waitForURL(origin + plan);
      await topicBox.waitFor();
      await p.waitForFunction(title => document.querySelector('#sj-title')?.textContent === title, school.find(topic).title);
      assert.equal(await goalBox.inputValue(), goal);
      assert.equal(await topicBox.inputValue(), topic);
      assert.equal(await primary.getAttribute('href'), expected.href);
    } else {
      await p.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
      assert.equal(await back.count(), 0, mode + ' ' + expected.href);
    }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
}
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [360, 1280]) {
      for (const [g,t] of cases) {
        for (const mode of ['plan','direct','extra','unrelated']) {
          await check(browser, width, g, t, mode);
        }
      }
      await check(browser, width, 'oge', 'linear', 'storage-off');
      console.log('PASS 5 exam entrances, 15 isolation checks, restricted storage', width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
