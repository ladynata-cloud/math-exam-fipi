'use strict';
const assert = require('node:assert/strict');
const C = require('../../equations/data.js');

// Uses the local server from browser.cjs with its own, initially empty progress.
module.exports = async function checkBrackets(browser, base) {
  const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
  const errors = [];
  try {
    page.on('pageerror', e => errors.push(e.message));
    const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('mathexam.equations.v2')).units.brackets);
    const submit = async (value, input = '#answer') => {
      await page.fill(input, String(value));
      await page.press(input, 'Enter');
    };
    const noOverflow = async () => assert.ok(await page.evaluate(() =>
      document.documentElement.scrollWidth <= innerWidth + 1 &&
      [...document.querySelectorAll('#bracket-mini button, #bracket-repeat, .bracket-diagram svg, #bracket-input')]
        .every(el => el.getBoundingClientRect().right <= innerWidth + 1)
    ));
    const checkBack = async () => assert.ok(await page.locator('#bracket-back').evaluate(el => {
      const rect = el.getBoundingClientRect();
      return [rect.left + 5, rect.right - 5].every(x =>
        el.contains(document.elementFromPoint(x, rect.top + rect.height / 2)));
    }), 'Return button must be visible and clear of the floating navigator');
    const task = C.generate('brackets', 1);
    await page.goto(base + '#brackets');
    assert.equal(await page.textContent('.equation'), task.q);
    const step = await page.textContent('.steps');
    await page.click('#lab summary');
    await page.waitForSelector('.bracket-diagram svg');
    assert.equal(await page.locator('#lab-content .balance').count(), 0);
    assert.match(await page.textContent('#lab-content'), /2 · x \+ 2 · \(−4\)/);
    assert.doesNotMatch(await page.textContent('#lab-content'), /[−-]\s*8/);
    await submit('8');
    assert.match(await page.textContent('#feedback'), /знак/);
    await submit('-4');
    const before = await read();
    const feedback = await page.textContent('#feedback');
    assert.match(feedback, /−4 без изменения/);
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 840 });
      await page.click('#help summary');
      assert.equal(await page.locator('#help a').count(), 0);
      await page.click('#bracket-repeat');
      assert.ok(await page.locator('#bracket-input').evaluate(el => el === document.activeElement));
      assert.equal(await page.textContent('.bracket-example'), '3(x − 5) = 3x + □');
      await checkBack();
      await submit('-5', '#bracket-input');
      assert.match(await page.textContent('#bracket-note'), /−5 без изменения/);
      await checkBack();
      await submit('15', '#bracket-input');
      assert.match(await page.textContent('#bracket-note'), /знак/);
      assert.doesNotMatch(await page.textContent('#bracket-mini'), /[−-]\s*(8|15)/);
      await noOverflow();
      await submit('−15', '#bracket-input');
      assert.match(await page.textContent('#bracket-note'), /Верно.*3x − 15/);
      await noOverflow();
      await checkBack();
      await page.click('#bracket-back');
      assert.equal(page.url(), base + '#brackets');
      assert.ok(await page.locator('#answer').evaluate(el => {
        const rect = el.getBoundingClientRect();
        return el === document.activeElement && rect.top >= 0 && rect.bottom <= innerHeight;
      }));
      assert.equal(await page.inputValue('#answer'), '-4');
      assert.equal(await page.textContent('.equation'), task.q);
      assert.equal(await page.textContent('.steps'), step);
      assert.equal(await page.textContent('#feedback'), feedback);
      assert.ok(await page.locator('.bracket-diagram').isVisible());
      assert.ok(await page.locator('#bracket-mini').isHidden());
      assert.deepEqual(await read(), before);
      console.log('PASS brackets practice and return', width);
    }
    await submit('-8');
    await page.click('#lab summary');
    await page.waitForSelector('#lab-content .balance');
    await submit('6');
    await submit('3');
    await page.click('#next-task');
    const next = C.generate('brackets', (await read()).seed);
    assert.equal(await page.locator('#lab').count(), 0);
    await page.click('#help summary');
    await page.click('#bracket-repeat');
    const [m, n] = (await page.textContent('.bracket-example')).match(/\d+/g).map(Number);
    assert.notEqual(m, next.params.a);
    assert.notEqual(n, next.params.b);
    assert.notEqual(-m * n, next.steps[0].a);
    await page.click('#bracket-back');
    await submit(next.roots.join(';'));
    assert.equal((await read()).resultKind, 'assisted');
    assert.deepEqual((await read()).passed, []);
    await page.goto(base + '#linear');
    await page.waitForSelector('#help a', { state: 'attached' });
    assert.equal(await page.locator('#bracket-repeat').count(), 0);
    assert.deepEqual(errors, []);
    console.log('PASS balance after expansion, assisted assessment and adjacent lesson');
  } finally {
    await page.close();
  }
};
