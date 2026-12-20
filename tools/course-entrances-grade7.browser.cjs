'use strict';
const assert = require('node:assert/strict');

module.exports = async function checkGrade7(browser, origin) {
  const course = origin + '/school/makarychev7/';
  const topic = 'topics/umnozhenie-dvuchlenov/';
  const fit = async page => {
    assert.equal(await page.locator('h1').count(), 1);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url());
  };
  const enlarged = async page => {
    if (page.viewportSize().width !== 320) return;
    await page.evaluate(() => {
      const tag = document.createElement('style');
      tag.id = 'test-enlarged';
      tag.textContent = 'html {font-size:200%!important} body {font-size:1rem!important}';
      document.head.append(tag);
    });
    await fit(page);
    await page.evaluate(() => document.getElementById('test-enlarged').remove());
  };
  for (const width of [320, 1280]) {
    const viewport = {width, height: 800};
    const plain = await browser.newPage({viewport, javaScriptEnabled: false});
    const page = await browser.newPage({viewport, reducedMotion: 'reduce'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await plain.goto(course);
      await fit(plain);
      const chapters = plain.locator('main section');
      assert.equal(await chapters.count(), 6);
      const topics = await plain.locator('main details').evaluateAll(items =>
        items.map(item => {
          item.open = true;
          return [item.id, item.querySelector('a').hash, item.querySelector('summary').textContent];
        }));
      assert.equal(topics.length, 46);
      assert.doesNotMatch(await plain.locator('main').innerText(), /\{\{|undefined/);
      await fit(plain);
      await enlarged(plain);
      await plain.locator('a[href="' + topic + '"]').click();
      assert.equal(await plain.locator('link[rel=canonical]').getAttribute('href'),
        'https://mathexam.space/school/makarychev7/' + topic);
      assert.equal(await plain.locator('main button:visible,main input:visible,main .online a:visible').count(), 0);
      await plain.locator('details').evaluateAll(items => items.forEach(item => { item.open = true; }));
      assert.match(await plain.locator('main').innerText(), /a² − 3a − 4/);
      await fit(plain);

      await page.goto(course);
      await enlarged(page);
      const lessons = await page.evaluate(() => window.MakarychevCourse.lessons.map(l => [l.id, l.title]));
      assert.equal(lessons.length, topics.length);
      lessons.forEach(([id, title], i) => {
        assert.deepEqual(topics[i].slice(0, 2), ['lesson/' + id, '#lesson/' + id]);
        assert(topics[i][2].includes(title));
      });
      // Leave an actual draft on the destination before following the new link.
      await page.goto(course + '#lesson/p29/1');
      await page.locator('#final-answer').fill('a^2-3a');
      await page.locator('.breadcrumb a[href="#home"]').click();
      await page.locator('main a[href="' + topic + '"]').click();
      await fit(page);
      const first = page.locator('[data-x="0"]');
      assert((await first.boundingBox()).y < viewport.height);
      await first.press('Enter');
      assert.match(await page.locator('#comparison').innerText(), /−15, справа −15/);
      await page.locator('[data-x="1"]').press('Space');
      assert.match(await page.locator('#comparison').innerText(), /−6, справа −13/);
      await page.locator('[data-x="-5"]').click();
      assert.match(await page.locator('#comparison').innerText(), /0, справа 35/);
      const check = async (field, value, text) => {
        const input = page.locator(field);
        await input.fill(value);
        await input.press('Enter');
        assert.match(await page.locator(field === '#sum' ? '#coefficient [role=status]' : '#fresh [role=status]').innerText(), text);
      };
      await check('#sum', '13', /перед тройкой/);
      await page.locator('section[aria-labelledby=restore] summary').first().click();
      assert.match(await page.locator('section[aria-labelledby=restore] details[open]').innerText(), /умножь 2 на 5/);
      assert.equal(await page.locator('#sum').inputValue(), '13');
      await check('#sum', '7x', /только число/);
      await check('#sum', '7,0', /Верно/);
      await check('#factor', '', /введи/);
      await check('#factor', '12', /−4 и 3x/);
      await page.locator('section[aria-labelledby=another] summary').first().click();
      assert.match(await page.locator('section[aria-labelledby=another] details[open]').innerText(), /Сравни их коэффициенты/);
      await check('#factor', '0', /Верно/);
      await fit(page);
      await enlarged(page);
      await page.locator('a[href="../../#lesson/p29/1"]').click();
      assert.equal(await page.locator('#final-answer').inputValue(), 'a^2-3a');
      assert.match(await page.locator('#problem').innerText(), /Один отрицательный член/);
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
      await plain.close();
    }
  }
  console.log('ALGEBRA7_ENTRANCE_OK: 46 topics, counterexamples, feedback, no-JS, keyboard and draft');
};
