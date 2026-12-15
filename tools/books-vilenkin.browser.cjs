'use strict';
// Local files only. Synthetic work in a new browser context.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');
const contents = require('../school/editions-content').v6;
const root = path.resolve(__dirname, '..');
const origin = 'https://courses.test';

async function local(route) {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  const file = path.resolve(root, '.' + decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : ''));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.abort();
  return route.fulfill({ path: file });
}

async function test() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 840 } });
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', local);
    const go = url => page.goto(origin + url);
    const get = selector => page.locator(selector);
    const fit = async () => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), page.url());
    };
    const shot = async (selector, name) => {
      if (process.env.VILENKIN_SHOTS) await get(selector).screenshot({ path: path.join(process.env.VILENKIN_SHOTS, name + '.png') });
    };
    const answer = async (raw, selector = '#answer') => {
      await get(selector).fill(String(raw));
      await get(selector).press('Enter');
    };

    await go('/courses/vilenkin-5/');
    await get('#packing summary').press('Enter');
    await fit();
    await shot('#packing','five');
    await get('#packing ol a').nth(1).click();
    const fifth = id => page.evaluate(id => JSON.parse(localStorage.getItem('mathexam-vilenkin5-part1-v1')).lessons[id.split('-')[0]].tasks[id], id);
    await answer('12/2');
    await fit();
    assert.equal(await get('.top nav a[href="/courses/vilenkin-5/"]').count(), 1);
    await shot('.top','five-nav');
    assert.match(await get('#feedback').textContent(), /48 яблок/);
    await get('#answer').fill('7');
    assert.doesNotMatch(await get('#feedback').textContent(), /48 яблок/);
    await page.reload();
    assert.equal(await get('#answer').inputValue(), '7');
    await get('#answer').press('Enter');
    assert.equal((await fifth('14-10')).result, 'corrected');
    await go('/courses/vilenkin-5-part-1/#lesson/14/practice/8');
    await get('#hint').click();
    await answer('6');
    assert.equal((await fifth('14-09')).result, 'assisted');
    await go('/courses/vilenkin-5-part-1/#lesson/21/practice/0');
    await answer('1/0');
    assert.equal((await fifth('21-01')).attempts, 0);
    await answer('26');
    assert.match(await get('#feedback').textContent(), /длина границы/);
    await get('#trainArithmetic').click();
    await get('#arithmeticSkill').selectOption('remainder');
    await get('#arithmeticLevel').selectOption('1');
    const [a, b] = (await get('#arithmeticPrompt').textContent()).match(/\d+/g).map(Number);
    await answer(Math.floor(a / b), '#arithmeticAnswer');
    assert.match(await get('#arithmeticFeedback').textContent(), /неполное частное/);
    await answer(a % b, '#arithmeticAnswer');
    await get('#arithmeticReturn').click();
    assert.equal(await get('#answer').inputValue(), '26');
    await answer('40');
    assert.equal((await fifth('21-01')).result, 'assisted');

    await go('/courses/vilenkin-6/');
    await get('#percent summary').press('Enter');
    await fit();
    await shot('#percent','six');
    for (const el of await get('#year-map summary').all()) await el.press('Enter');
    const points = await get('[data-v6-point] a').evaluateAll(links =>
      links.map(a => [a.querySelector('span').textContent, a.querySelector('small').textContent, a.getAttribute('href')]));
    assert.deepEqual(points, contents.map(([title,,page],i) =>
      [(i+1) + '. ' + title, 'с. ' + page, '/school/index.html?course=vilenkin6#v6-unit/' + (i+1)]));
    await fit();
    await get('#percent a[href*="textbook.html"]').click();
    const sixth = id => page.evaluate(id => JSON.parse(localStorage.getItem('mathexam-vilenkin6-textbook-2024-v1')).tasks[id], id);
    const exercise = (unit, id) => go('/courses/vilenkin-6-part-1/textbook.html#unit/' + unit + '/task/' + encodeURIComponent(id));
    const note = get('.work .feedback');
    await answer('1/0');
    assert.match(await note.textContent(), /Знаменатель/);
    await fit();
    assert.equal(await get('.site-header nav a[href="/courses/"]').count(), 1);
    await shot('.site-header','six-nav');
    assert.equal((await sixth('v6-book-2-1-54')).attempts, 0);
    await answer('4');
    assert.match(await note.textContent(), /1 %/);
    await get('#answer').fill('400');
    assert.equal(await note.count(), 0);
    await page.reload();
    assert.equal(await get('#answer').inputValue(), '400');
    await get('#answer').press('Enter');
    assert.match(await get('.work').textContent(), /после исправления/);
    await exercise(0,'v6-book-0-intro-reduce');
    await answer('4/6');
    assert.match(await note.textContent(), /Значение верное/);
    assert.equal((await sixth('v6-book-0-intro-reduce')).attempts, 0);
    await answer('2/3');
    assert.equal((await sixth('v6-book-0-intro-reduce')).status, 'independent');
    await exercise(9,'v6-book-2-134-в');
    await answer('65/150;28/150');
    assert.match(await note.textContent(), /в каком порядке/);
    await answer('14/75;13/30');
    assert.match(await note.textContent(), /общий знаменатель/);
    await exercise(8,'v6-book-2-97-е');
    await answer('12');
    assert.match(await note.textContent(), /делится ли твой ответ на 8/);
    await answer('48');
    assert.match(await note.textContent(), /есть меньшее/);

    const school = '/school/index.html?course=vilenkin6#lesson/v6f-percent-';
    await go(school + 'chain');
    await get('#v6-total').fill('1000');
    await get('#v6-rise').fill('20');
    await get('#v6-drop').fill('20');
    const prediction = '#v6-prediction';
    const result = get('.v6-model-check + .v6-result');
    await answer(1000, prediction);
    assert.match(await result.textContent(), /если оба процента/);
    await fit();
    await shot('.v6-lab','chain-small');
    await answer(1200, prediction);
    assert.match(await result.textContent(), /цена после повышения/);
    await answer(960, prediction);
    assert.match(await result.textContent(), /^Верно/);
    await get('#v6-rise').press('ArrowRight');
    assert.equal(await get(prediction).inputValue(), '');
    assert.equal(await result.textContent(), '');
    await page.setViewportSize({ width: 1280, height: 900 });
    await fit();
    await shot('.v6-lab','chain');
    for (const [key, field] of [['reverse','known'],['whole','known'],['ratio','part']]) {
      await go(school + key);
      await get('#v6-' + field).waitFor();
      assert.equal(await get('#v6-p').count(), 0);
      assert.equal(await get('#v6-total').count(), 0);
      const expected = await page.evaluate(key => WorkshopMath.generate('v6f-percent-' + key, 0).answer, key);
      await answer(expected, prediction);
      assert.match(await result.textContent(), /^Верно/);
    }
    await go('/school/index.html?course=vilenkin5#lesson/v5f-remainder-pack');
    await get('[data-cmd=mode][data-value=check]').click();
    const q = await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem(WorkshopState.KEY));
      return WorkshopMath.generate(s.last.skill, s.last.seed).data.quot;
    });
    await answer(q);
    assert.match(await get('.feedback.error').textContent(), /коробок заполнится доверху/);
    await answer(q + 1);
    assert.equal(await get('.feedback.error').count(), 0);
    assert.deepEqual(errors, []);
    console.log('PASS Vilenkin 5–6 lesson links, drafts, error feedback, progress and percentage models');
  } finally {
    await browser.close();
  }
}
test().catch(e => { console.error(e); process.exitCode = 1; });
