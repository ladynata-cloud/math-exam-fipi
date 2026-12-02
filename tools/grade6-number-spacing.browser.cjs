'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const routes = [
  ['learning/grade6-ratios-proportions.html', 'proportions'],
  ['learning/grade6-decimals-mul-div.html', 'decimals'],
  ['downloads/individual-practice/grade6-decimals-mul-div.html', 'decimals']
];
const accepted = [
  ['  +45  ', 45], ['−,5', -0.5], ['.75', 0.75], ['3.', 3],
  ['1 234,50', 1234.5], ['12\u00a0345', 12345], ['1\u202f234\u202f567', 1234567]
];
const rejected = ['4 5', '4,2 7', '1 23', '1 2345', '1 234 56', '1\u00a02', '4\t5', '2 ,5', '2, 5', '1/2', ''];

async function checkRoute(browser, file, topic) {
  const ctx = await browser.newContext({viewport:{width:390,height:844}});
  try {
    const page = await ctx.newPage();
    await page.goto(pathToFileURL(path.resolve(__dirname, '..', file)).href);
    const key = 'mathexam-grade6-' + topic + '-v4';
    const record = () => page.evaluate(k => JSON.parse(localStorage.getItem(k))?.records[0], key);
    const answer = page.locator('#ans');
    const submit = async (field, value) => {
      await field.fill(value);
      await page.locator('#check').click();
    };
    if (topic === 'proportions') await submit(answer, '2');
    const before = await record();
    await submit(answer, topic === 'proportions' ? '4 5' : '4,2 7');
    assert.match(await page.locator('#feedback').innerText(), /Введи число/);
    assert.deepEqual(await record(), before);
    await submit(answer, topic === 'proportions' ? ' 45 ' : '4.270');
    const saved = await record();
    assert.equal(saved.steps, (before?.steps || 0) + 1);
    await page.reload();
    assert.deepEqual(await record(), saved);
    if (topic === 'proportions') {
      await submit(answer, '75');
      const num = page.locator('#num'), den = page.locator('#den');
      const beforeFraction = await record();
      for (const [a, b] of [['0 3', '5'], ['3', '0 5']]) {
        await num.fill(a);
        await submit(den, b);
        assert.match(await page.locator('#feedback').innerText(), /целые числитель/);
        assert.deepEqual(await record(), beforeFraction);
      }
      await num.fill('3');
      await submit(den, '5');
      assert.equal((await record()).done, true);
    }
    for (const [input, expected] of accepted) {
      assert.equal(await page.evaluate(v => number(v), input), expected, file + ' ' + input);
    }
    for (const input of rejected) {
      assert.ok(await page.evaluate(v => Number.isNaN(number(v)), input), file + ' ' + input);
    }
    const completed = await record();
    await page.evaluate(({ key, count, completed }) => {
      const blank = {steps:0, errors:0, hints:0, reveals:0, done:false};
      const records = Array.from({length:count}, () => ({...blank}));
      records[0] = completed;
      localStorage.setItem(key.replace('-v4', '-v3'), JSON.stringify({current:1, records, finished:false}));
      localStorage.removeItem(key);
    }, {key, count:topic === 'proportions' ? 24 : 28, completed});
    await page.reload();
    assert.match(await page.locator('#taskNumber').innerText(), /Задание 2 /);
    assert.deepEqual(await page.evaluate(() => state.records[0]), completed);
    console.log(file, 'PASS');
  } finally {
    await ctx.close();
  }
}
(async () => {
  const browser = await chromium.launch();
  try { for (const [file, topic] of routes) await checkRoute(browser, file, topic); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
