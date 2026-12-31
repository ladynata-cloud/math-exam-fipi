'use strict';
// Optional CHROMIUM_EXECUTABLE_PATH and LESSON_EXAMPLES_ARTIFACTS. No external requests.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const origin = 'http://mathexam.test';
const lesson = origin + '/lessons/';
const out = process.env.LESSON_EXAMPLES_ARTIFACTS;

async function swapPhrases(page, choice) {
  const box = page.locator('.lesson-experiments');
  const state = () => box.evaluate(el => ({
    shift:el.querySelector('input').value,
    points:el.querySelector('polygon').getAttribute('points'),
    buttons:[...el.querySelectorAll('button')].map(b => [b.value,b.getAttribute('aria-pressed')]),
    open:el.querySelector('details').open,
    code:el.querySelector('#lesson-sign-result').dataset.code
  }));
  const change = messages => box.evaluate((el, messages) =>
    el.dispatchEvent(new CustomEvent('lesson-language',{detail:{messages}})), messages);
  const summary = box.locator('summary').first();
  await summary.click();
  const original = await state();
  const wording = await box.textContent();
  assert.equal(original.code, 'error.brackets');
  assert(original.open);
  await change({
    'area.move':'Move the vertex horizontally as far to the left or right as you would like.',
    'area.figure':'A moving triangle between two parallel lines.',
    'foot.outside':'Area {area}, height {height}.',
    'sign.negative':'Negative sixteen',
    'sign.positive':'Positive sixteen',
    'error.brackets':'Which number is multiplied by itself in the first expression?'
  });
  const verify = async () => {
    assert.deepEqual(await state(), original);
    assert.equal(await box.locator('#lesson-area-result').textContent(),'Area 12, height 4.');
    assert.match(await box.locator('#lesson-sign-result').textContent(),/^Which/);
    assert.equal(await choice.innerText(),'Negative sixteen');
    assert(await box.evaluate(el => [...el.querySelectorAll('button,svg,label')].every(node => {
      const rect = node.getBoundingClientRect();
      return rect.left >= 0 && rect.right <= innerWidth && rect.width > 0 && node.scrollWidth <= node.clientWidth + 1;
    })));
  };
  await verify();
  await choice.tap();
  await verify();
  await change({});
  assert.deepEqual(await state(), original);
  assert.equal(await box.textContent(), wording);
  await summary.click();
}

async function test(browser, width, javaScriptEnabled = true) {
  const touch = width < 500;
  const context = await browser.newContext({
    viewport:{width, height:touch ? 700 : 900}, hasTouch:touch,
    reducedMotion:'reduce', javaScriptEnabled, serviceWorkers:'block'
  });
  const errors = [];
  context.on('page', tab => tab.on('pageerror', error => errors.push(error.message)));
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    const file = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (url.origin !== origin || route.request().method() !== 'GET' || !file.startsWith(root + path.sep) ||
        !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
      errors.push(url.pathname);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  const page = await context.newPage();
  const capture = async label => {
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (out) await page.screenshot({path:path.join(out, 'lesson-' + width + '-' + label + '.png')});
  };
  await page.goto(lesson);
  const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
  const offers = graph.find(item => item['@type'] === 'Service').offers;
  const prices = await page.locator('.lesson-rate strong').allTextContents();
  assert.deepEqual(offers.map(offer => offer.price), prices.map(text => Number(text.replace(/\D/g, ''))));
  const questions = graph.find(item => item['@type'] === 'FAQPage').mainEntity;
  for (const item of questions) {
    const answer = page.locator('#faq details').filter({hasText:item.name});
    assert.equal(await answer.locator('p').textContent(), item.acceptedAnswer.text);
  }
  const contact = await page.locator('.hero a[href="#contact"]').boundingBox();
  assert(contact && contact.y < page.viewportSize().height);
  await capture(javaScriptEnabled ? 'intro' : 'nojs');
  if (width === 390) {
    for (const [id, query] of [['school',''], ['oge','?track=oge'], ['ege-base','?track=base'], ['ege','?track=profile']]) {
      const [tab] = await Promise.all([page.waitForEvent('popup'), page.locator('#' + id + ' .check-link').click()]);
      await tab.waitForLoadState('load');
      assert.equal(tab.url(), lesson + 'diagnostika/' + query);
      if (query) assert.match(await tab.locator('#progress').innerText(), /Задача 1 из 4/);
      else assert.equal(await tab.locator('.tracks a').count(), 6);
      await tab.close();
    }
  }

  await page.goto(lesson + '#lesson-area');
  if (javaScriptEnabled) {
    const shift = page.locator('#lesson-shift');
    const status = page.locator('#lesson-area-result');
    assert.doesNotMatch(await status.innerText(), /12/);
    await capture('area-start');
    for (const [key,x,expected] of [['Home',30,/продолжении/],['End',330,/продолжении/],
      ['ArrowLeft',315,/продолжении/]]) {
      await shift.press(key);
      assert.equal(await page.locator('#lesson-triangle').getAttribute('points'), '90,152 ' + x + ',32 270,152');
      assert.equal(await page.locator('#lesson-vertex').getAttribute('transform'), 'translate(' + x + ' 0)');
      assert.match(await status.innerText(), expected);
      assert.match(await status.innerText(), /площадь 12/);
    }
    await capture('area-outside');
    for (let i=0; i<3; i++) await shift.press('ArrowLeft');
    assert.match(await status.innerText(), /в точке B/);
    await shift.press('ArrowLeft');
    assert.match(await status.innerText(), /внутри AB/);
    if (touch) {
      await shift.tap({position:{x:5,y:20}});
      assert.match(await status.innerText(), /продолжении AB/);
    }
    await page.goto(lesson + '#lesson-sign');
    await capture('sign-start');
    const choices = page.locator('#lesson-sign button');
    for (const [index, message] of [[1,/первой строке/],[2,/второй строке/],[0,/второй строке/],
      [3,/Оба ответа верны/],[2,/второй строке/],[3,/Оба ответа верны/]]) {
      const choice = choices.nth(index);
      if (touch) await choice.tap();
      else await choice.press('Space');
      assert.match(await page.locator('#lesson-sign-result').innerText(), message);
      assert.equal(await choice.getAttribute('aria-pressed'), 'true');
      assert.equal(await choices.nth(index ^ 1).getAttribute('aria-pressed'), 'false');
      if (index === 1) await capture('sign-hint');
      if (index === 1 && width === 320) await swapPhrases(page, choice);
    }
    await capture('sign-done');
  } else {
    assert.equal(await page.locator('.experiment :is(button,input):visible').count(), 0);
  }
  for (const id of ['lesson-area','lesson-sign']) {
    const detail = page.locator('#' + id + ' details');
    await detail.locator('summary').press('Enter');
    assert(await detail.locator('p').last().isVisible());
  }
  await page.emulateMedia({media:'print'});
  assert(await page.locator('#lesson-right-angles').isVisible());
  assert.deepEqual(errors, []);
  await context.close();
}

(async () => {
  if (out) fs.mkdirSync(out, {recursive:true});
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  try {
    for (const width of [320,360,390,768,1280]) await test(browser, width);
    await test(browser, 320, false);
    console.log('LESSON_EXAMPLES_OK: four diagnostic routes, structured offers and FAQ, triangle, signs, retry, no-JS and print.');
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode = 1;});
