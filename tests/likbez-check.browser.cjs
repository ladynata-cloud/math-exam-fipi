'use strict';
// Run from the repository root. Use the same-origin site routes with local files.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const {ArithmeticCheck: check} = require('../likbez/questions.js');
const origin = 'https://mathexam.space';
const root = path.resolve(__dirname,'..');
const route = '/likbez/rentgen-scheta.html';
const examples = check.variant(42);
const answers = examples.map(q => q.answer);
const slips = ['8','11','-5','3036','43','3,3','3','2/10'];

function verifyQuestions() {
  assert.deepEqual(answers,['9','-11','13','26796','403','3,75','30','5/12']);
  const checked = new Set();
  for (let seed = 1; seed < 200; seed++) {
    const sample = check.variant(seed);
    const replies = sample.map(q => ({value:q.answer}));
    assert.equal(check.evaluate(seed,replies).score,8);
    for (const [i,q] of sample.entries()) {
      if (checked.has(q.plain)) continue;
      checked.add(q.plain);
      const num = str => {
        const [n,d='1'] = str.replace(/[()]/g,'').replaceAll('−','-').replace(',','.').split('/');
        return Number(n) / Number(d);
      };
      const [left,op,right] = q.plain.split(' ');
      const a = num(left), b = num(right);
      const expected = {':':a/b, '·':a*b, '+':a+b, '−':a-b}[op];
      assert(Math.abs(num(q.answer)-expected) < 1e-12, q.plain);
      for (const [value,error] of Object.entries(q.distractors)) {
        const wrong = [...replies];
        wrong[i] = {value};
        const result = check.evaluate(seed,wrong);
        assert.equal(result.score,7,q.plain+' ~ '+value);
        assert.equal(result.priorities[0].diagnosis,error.diag);
        const url = new URL(result.priorities[0].route,origin);
        assert.equal(url.searchParams.get('trap'),error.trap);
        assert(fs.existsSync(path.join(root,url.pathname)));
      }
    }
  }
  assert.equal(checked.size,25);
  const all = check.evaluate(42,slips.map(value => ({value})));
  assert.deepEqual(all.priorities.map(it=>it.priorityGroup), [1,2]);
  assert.equal(all.items[4].trap,'zero-mid');
  assert.equal(all.items[5].trap,'decimal-tail');
  assert.equal(all.items[6].trap,'decimal-shift');
  assert.equal(all.items[7].trap,'lcm-denom');
}

async function run() {
  verifyQuestions();
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
  try {
    const page = await browser.newPage({viewport:{width:390,height:700}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => {
      const url = new URL(r.request().url());
      const file = path.resolve(root,'.'+url.pathname,url.pathname.endsWith('/')?'index.html':'');
      if (url.origin !== origin || !file.startsWith(root+path.sep)) return r.abort();
      return r.fulfill({path:file}).catch(()=>r.abort());
    });
    const go = url => page.goto(origin+url);
    async function fit() {
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
    const enter = async value => {
      for (const digit of value) await page.keyboard.press(digit);
      await page.keyboard.press('Enter');
    };
    await go('/likbez/');
    await fit();
    const sketch = page.locator('svg.notebook');
    const [dividend,divisor,,quotient] = await sketch.locator('text').allTextContents();
    assert.equal(Number(dividend)/Number(divisor),Number(quotient));
    assert.equal(await sketch.getAttribute('aria-label'),dividend+' разделить на '+divisor+' получится '+quotient+'. В разряде десятков частного обязательно запиши ноль.');
    await page.click('#start');
    const frame = page.frameLocator('#inline iframe');
    await frame.locator('#pad').waitFor();
    const plan = await frame.locator('body').evaluate(() =>
      ArithmeticCheck.variant(Number(document.getElementById('variant').textContent.split(' ').pop())).map(q=>q.answer));
    await frame.locator('#pad button').first().click();
    await frame.locator('#pad [data-key="Backspace"]').click();
    for (const v of plan) await enter(v);
    assert.equal(await frame.locator('#grade').innerText(),'8 из 8 верно');
    await page.locator('#score').filter({hasText:'8 из 8'}).waitFor();
    await page.click('#fold');
    await go(route+'?autostart=1&seed=42&from=oge-8');
    await page.click('#share');
    const url = new URL(await page.inputValue('dialog input'));
    assert.equal(url.searchParams.get('seed'),'42');
    assert.equal(url.searchParams.has('from'),false);
    assert(await page.isVisible('dialog svg'));
    await page.keyboard.press('Escape');
    await page.click('#next');
    assert.match(await page.innerText('#feedback'),/число/);
    await page.click('#value');
    await enter('8');
    await page.click('#previous');
    assert.equal(await page.innerText('#value'),'8');
    await page.click('#next');
    for (const v of slips.slice(1,7)) await enter(v);
    const last = await page.locator('#next').boundingBox();
    assert(last.y + last.height < 700);
    await enter('2/0');
    assert.match(await page.innerText('#feedback'),/нулём/);
    await page.keyboard.press('Backspace');
    await enter('10');
    assert.equal(await page.innerText('#grade'),'0 из 8 верно');
    assert.equal(await page.locator('#routes a').count(),2);
    assert.equal(await page.getAttribute('#return','href'),'/trainers/oge-task8-powers-roots.html');
    await page.click('#log summary');
    assert.equal(await page.locator('#log article').count(),8);
    assert.match(await page.locator('#log article').nth(4).innerText(),/ответ 43.*пропустили 0 в середине частного/s);
    await page.locator('#log article a').nth(4).click();
    assert.match(page.url(),/trap=zero-mid/);
    assert.equal(await page.getAttribute('#back','href'),'/trainers/oge-task8-powers-roots.html');
    await go('/likbez/');
    await page.click('[data-filter=review]');
    assert.equal(await page.locator('article:visible').count(),6);
    await page.click('#last');
    assert.equal(await page.innerText('#grade'),'0 из 8 верно');
    await page.setViewportSize({width:320,height:700});
    await go(route+'?seed=42&autostart=1&from=%2F%2Fevil.invalid');
    assert.equal(await page.getAttribute('#back','href'),'/likbez/');
    for (const v of [...answers.slice(0,7),'10/24']) { await fit(); await enter(v); }
    assert.equal(await page.innerText('#grade'),'8 из 8 верно');
    assert.match(await page.innerText('#routes'),/Сократи/);
    await fit();
    await go('/likbez/');
    await page.evaluate(()=>localStorage.setItem('other','kept'));
    page.once('dialog', box=>box.accept());
    await page.click('#reset');
    assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('mathexam_likbez_v1'),localStorage.getItem('other')]),[null,'kept']);
    await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('denied');}}));
    await go(route+'?seed=42&autostart=1');
    for (const v of answers) await enter(v);
    assert.match(await page.innerText('#status'),/не сохранил/);
    assert.deepEqual(errors,[]);
    console.log('Diagnostic: 25 expressions, distractors, mobile input, embedded results, QR, routes, reset, storage OK');
  } finally { await browser.close(); }
}
run().catch(err => { console.error(err); process.exitCode=1; });
