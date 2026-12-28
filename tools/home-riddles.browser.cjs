'use strict';
// node tools/home-riddles.browser.cjs. Load the public entry and its real resources from the checkout.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';

async function verify(width) {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({
      viewport:{width,height:844}, reducedMotion:'reduce', hasTouch:width < 760, serviceWorkers:'block'
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(6000);
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
      if (!file.startsWith(root + path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
        errors.push(url.pathname);
        return route.abort();
      }
      return route.fulfill({path:file});
    });
    await page.goto(origin + '/');
    const byId = id => page.locator('#mxq-' + id);
    const click = id => byId(id).click();
    const action = name => byId('play').locator('[data-go="' + name + '"]').click();
    const choose = (key, index) => byId('play').locator('[data-' + key + '="' + index + '"]').click();
    const fits = async () => {
      const issues = await page.evaluate(() => {
        const bad = [...document.querySelectorAll('.mx-home-puzzles button, .mx-home-puzzles input, .mx-home-puzzles p')]
          .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 2)
          .map(el => el.outerHTML.slice(0,90));
        if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('page overflow');
        return bad;
      });
      assert.deepEqual(issues, []);
    };
    const set = (id, value) => byId(id).evaluate((el, n) => {
      el.value = n;
      el.dispatchEvent(new Event('input',{bubbles:true}));
    }, value);
    assert.match(await byId('play').innerText(), /Две скидки подряд/);
    assert.equal(await page.locator('#mx-discover .scene').count(), 10);
    assert.equal(await page.locator('#mx-school-query').count(), 1);
    assert.equal(await page.locator('#vybor .choices a').count(), 6);
    assert.equal(await page.locator('[data-home-view], .picker-lesson, .mx-practice').nth(20).getAttribute('href'), '/trainers/oge-task6-fractions.html');
    assert.equal(await byId('practice').getAttribute('href'),origin + '/trainers/oge-basics/percentages/percent-change.html');
    if (width <= 760) assert((await byId('riddle').boundingBox()).y < (await page.locator('#vybor .choices').boundingBox()).y);
    await fits();
    await choose('try', 2);
    assert.match(await byId('play').innerText(), /осталось заплатить/);
    await click('again');
    await choose('try', 1);
    assert.match(await byId('play').innerText(), /36 %/);
    await click('again');

    const cases = [
      [0, '20', '25', /20 % от 80/],
      [2, '45', '60', /три четверти/],
      [1, '<', '=', /знак произведения/],
      [0, '9', '2', /остался после деления/],
      [0, '6', '5', /шаг раньше/]
    ];
    for (const [i,[guess,miss,correct,feedback]] of cases.entries()) {
      await fits();
      await choose('try', guess);
      if (i === 0) {
        await choose('base', 0);
        assert(await byId('baseHint').isVisible());
        await choose('base', 1);
      } else if (i === 1) {
        await set('weight', 80);
        assert.match(await byId('portions').innerText(), /Поровну/);
      } else if (i === 3) {
        await choose('divisor', 2);
        assert(await byId('zeroHint').isVisible());
        await choose('divisor', 0);
      } else if (i === 4) {
        await action('step');
        await action('back');
        await action('six');
        assert.match(await byId('lead').innerText(), /61 < 64/);
      }
      await action('test');
      await byId('play').locator('details summary').click();
      const reply = async value => {
        if (i === 2) return choose('reply', value === '=' ? 1 : 0);
        await byId('num').fill(value);
        await byId('num').press('Enter');
      };
      await reply(miss);
      assert.match(await byId('response').innerText(), feedback);
      assert.equal(await byId('play').locator('details[open]').count(), 0);
      await fits();
      await reply(correct);
      assert.match(await byId('play').innerText(), /Верно!/);
      await action('next');
    }
    assert.match(await byId('play').innerText(), /Две скидки подряд/);
    await click('pick');
    await page.keyboard.press('Escape');
    assert.equal(await byId('pick').getAttribute('aria-expanded'), 'false');
    await click('next');
    assert.match(await byId('play').innerText(), /шоколада/);
    await click('pick');
    await byId('topicsList').locator('button').first().click();
    assert.match(await byId('play').innerText(), /Две скидки подряд/);

    for (let n = 1; n <= 10; n++) {
      await set('size', n);
      assert.equal(await byId('squares').locator('rect').count(), n*n);
      assert.equal(await byId('squares').locator('rect[fill="#ffb353"]').count(), 2*n-1);
    }
    await click('grow');
    assert.equal(await byId('size').inputValue(), '1');
    for (const a of [36, 90, 112, 168]) {
      await set('alpha', a);
      await click('moveC');
      await byId('circle').press('ArrowRight');
      assert((await byId('angles').innerText()).endsWith(a/2 + '°'));
      assert.equal(await byId('circle').locator('path[d="M169 96 L160 105 L151 96"]').count(), Number(a===90));
    }
    for (const level of [20,100,101,150,199,200,280]) {
      await set('level',level);
      const triangle = level <= 100 || level >= 200;
      assert.equal((await byId('vertices').innerText()).includes('Треугольник'),triangle);
    }
    await click('toWave');
    await click('mode');
    await set('turn', 270);
    assert.match(await byId('sine').innerText(), /3π\/2.*−1/);
    await click('spin');
    await page.waitForFunction(() => Number(document.getElementById('mxq-turn').value) > 270);
    await click('spin');
    await fits();
    await click('toCube');
    await page.locator('#sample-action').click();
    const sixths = page.locator('.mx-sixths');
    for (const [index, result] of [[1,/короче/],[3,/середину/],[2,/совпали/]]) {
      await sixths.locator('button').nth(index).click();
      assert.match(await sixths.locator('[role=status]').innerText(), result);
    }
    assert((await sixths.locator('a').getAttribute('href')).endsWith('fraction-studio.html#ribbon-play'));
    assert.deepEqual(errors, []);
    console.log('PASS puzzles, transfer, discoveries, old fractions', width);
  } finally {
    await browser.close();
  }
}
(async () => {
  for (const width of [320,390,768,1280]) await verify(width);
})().catch(error => {console.error(error);process.exitCode=1;});
