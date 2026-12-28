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
    const submit = async(id,value) => {
      await byId(id).fill(value);
      await byId(id).press('Enter');
    };
    if(width<=760){
      const launcher=page.locator('header #maxexam-public-assistant .launcher');
      assert.equal(await launcher.evaluate(el=>getComputedStyle(el).position),'static');
      await launcher.click();
      const chat=page.locator('#maxexam-public-assistant textarea');
      await chat.waitFor();
      await chat.press('Escape');
      assert(!await chat.isVisible());
    }
    await choose('try', 2);
    assert.match(await byId('play').innerText(), /осталось заплатить/);
    await click('again');
    await choose('try', 1);
    assert.match(await byId('play').innerText(), /36\s%/);
    assert.doesNotMatch(await byId('play').innerText(), /80/);
    await submit('stepNum','80 ₽');
    assert.match(await byId('play').innerText(),/Верно, экономия 36 %/);
    await click('again');

    const cases = [
      [0, '20', '25', /20 % от цены/],
      [2, '45', '60', /три четверти/],
      [1, '<', '=', /знак у произведения/],
      [0, '9', '2', /остался после деления/],
      [0, '6', '5', /шаг раньше/]
    ];
    for (const [i,[guess,miss,correct,feedback]] of cases.entries()) {
      await fits();
      await choose('try', guess);
      if (i === 0) {
        assert.match(await byId('play').innerText(), /если сложить/);
        assert.doesNotMatch(await byId('play').innerText(), /80/);
        await submit('stepNum','');
        assert.equal(await byId('stepHelp').isVisible(),false);
        await submit('stepNum','100');
        assert.match(await byId('stepHint').innerText(), /Вычти/);
        assert(await byId('stepHelp').isVisible());
        await fits();
        await submit('stepNum','80');
      } else if (i === 1) {
        await set('weight', 80);
        assert.match(await byId('portions').innerText(), /Поровну/);
        await set('weight',60);
        assert.match(await byId('portions').innerText(),/У Ани на 10/);
        assert.equal(await byId('practice').getAttribute('href'),origin+'/trainers/oge-basics/fraction-meaning.html?from=chocolate');
      } else if (i === 3) {
        await submit('stepNum','7');
        assert.match(await byId('stepHint').innerText(),/На 7 делить можно/);
        await submit('stepNum','0');
        assert.match(await byId('play').innerText(),/Ноль тоже корень/);
      } else if (i === 4) {
        await action('step');
        await action('back');
        await action('six');
        assert.match(await byId('lead').innerText(), /61 < 64/);
        for(const [a,b] of [[61,64],[51,32]]){
          const widths=await byId('bars').locator('.bar i').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().width/el.parentElement.getBoundingClientRect().width));
          assert(Math.abs(widths[0]-a/65)<.001 && Math.abs(widths[1]-b/65)<.001);
          await action('back');
        }
        await action('six');
      }
      await action('test');
      if(i===2)assert((await byId('practice').getAttribute('href')).endsWith('/school/makarychev7/#lesson/p18/2'));
      await byId('play').locator('details.hint > summary').click();
      if (i===4){
        assert.doesNotMatch(await byId('play').innerText(), /12/);
        await byId('play').locator('details details summary').click();
        assert.match(await byId('play').innerText(), /12/);
      }
      const reply = async value => {
        if (i === 2) return choose('reply', value === '=' ? 1 : 0);
        await byId('num').fill(value);
        await byId('num').press('Enter');
      };
      if(i===3){
        await reply('0');
        assert.match(await byId('response').innerText(),/x − 2 = 0/);
      }
      await reply(miss);
      assert.match(await byId('response').innerText(), feedback);
      assert.equal(await byId('play').locator('details[open]').count(), 0);
      await fits();
      if(i===0){
        const reveal=byId('play').locator('[data-go="solution"]');
        assert(!await reveal.isVisible());
        await submit('returnBase','');
        assert(!await reveal.isVisible());
        await submit('returnBase','80');
        assert(await reveal.isVisible());
      }
      if(i===1){
        await reply('15');
        assert.match(await byId('response').innerText(),/одна четверть/);
      }
      if(i===4){
        await reply('4');
        assert.match(await byId('response').innerText(),/Сделай ещё шаг/);
      }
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
      assert((await byId('corner').innerText()).endsWith([n-1,1,n-1].join(' + ')+' = '+(2*n-1)));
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
    // The intercepted arc is always the arc that does not contain C.
    await set('alpha',90);
    await click('minorArc');
    await click('moveC');
    assert.match(await byId('angles').innerText(), /135°$/);
    await click('majorArc');
    assert.match(await byId('angles').innerText(), /45°$/);
    assert.equal(await byId('wavePart').isVisible(),true);
    await click('toCube');
    for (const level of [20,100,101,120,150,180,199,200,280]) {
      await set('level',level);
      const triangle = level <= 100 || level >= 200;
      assert.equal((await byId('vertices').innerText()).includes('Треугольник'),triangle);
      assert.equal((await byId('vertices').innerText()).includes('Правильный'),level===150);
      assert.equal(await byId('cube').locator('path[stroke="#ac1045"]').count(),!triangle&&level!==150?3:0);
      assert.equal(await byId('cube').locator('circle[stroke="#ac1045"]').count(),level>=100&&level<=200&&level!==150?3:0);
    }
    await click('toWave');
    assert(await byId('guessSign').isVisible());
    await byId('guessSign').locator('button').nth(1).click();
    assert.match(await byId('prediction').innerText(), /Верно/);
    assert.equal(await byId('spin').innerText(),'Пуск');
    assert.match(await byId('sine').innerText(), /225°.*≈ −0,707/);
    for(const [angle,expected] of [[0,'0'],[90,'1'],[180,'0'],[270,'−1'],[360,'0']]){
      await set('turn',angle);
      assert((await byId('sine').innerText()).endsWith(' = '+expected));
    }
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
    await page.locator('.mx-revisit > summary').click();
    assert.equal(await page.locator('.mx-revisit li details:not([open])').count(),5);
    await page.locator('.mx-revisit li summary').nth(3).click();
    assert.match(await page.locator('.mx-revisit li details[open]').innerText(),/−3 и 2/);
    await page.locator('#mx-school-query').fill('ОГЭ 9 уравнения');
    await page.locator('#mx-school-query').press('Enter');
    await page.locator('.mx-find a[href*="oge-task9-equations"]').first().waitFor();
    assert.match(await byId('play').innerText(),/Две скидки подряд/);
    await checkChocolate(page,width);
    assert.deepEqual(errors, []);
    console.log('PASS puzzles, transfer, discoveries, old fractions', width);
  } finally {
    await browser.close();
  }
}
async function checkChocolate(page,width){
  const url=origin+'/trainers/oge-basics/fraction-meaning.html';
  if(width===390) await page.route('**/trainer-lesson-choice.css*',r=>r.abort());
  if(width===320) await page.route('**/oge-wayfinding.css*',r=>r.abort());
  await page.goto(url+'?from=chocolate');
  const warm=page.locator('#bs-chocolate');
  await warm.waitFor();
  const native=page.locator('#practicePrompt');
  const original=await native.textContent();
  assert(!await native.isVisible());
  assert.equal(await page.locator('#view-practice').evaluate(el=>getComputedStyle(el).opacity),'1');
  for(const selector of ['nav.oge-wayfinding','nav.trainer-entry-links']){
    const nav=page.locator(selector);
    assert.equal(await nav.evaluate(el=>getComputedStyle(el).display),'flex');
    assert(await nav.evaluate(el=>parseFloat(getComputedStyle(el).columnGap)>0));
  }
  for(const name of ['Поровну','Аня'])await warm.getByRole('button',{name,exact:true}).click();
  const grams=warm.locator('input');
  for(const value of ['','40','20']){
    await grams.fill(value);
    await grams.press('Enter');
  }
  assert.match(await warm.innerText(),/Разница составляет 20 г/);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await warm.getByRole('button',{name:/К тренировке/}).click();
  assert(await native.isVisible());
  assert.equal(await native.textContent(),original);
  assert(await page.locator('#checkTask').isVisible());
  await page.goto(url);
  await page.locator('body.bs-practice').waitFor();
  assert.equal(await warm.count(),0);
  assert(await native.isVisible());
  if(width===390){
    await page.goto(url+'?from=chocolate&board=1');
    assert.equal(await warm.count(),0);
  }
}

(async () => {
  for (const width of [320,390,768,1280]) await verify(width);
})().catch(error => {console.error(error);process.exitCode=1;});
