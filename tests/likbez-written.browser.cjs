// Run from repository root. All requests are served from the checkout.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const {series} = require('../likbez/written.js');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const topics = {
  div: ['zero-mid', 'zero-end', 'decimal-tail', 'decimal-shift', 'trial-digit', 'base'],
  mul: ['zero-multiplier', 'zero-multiplicand', 'row-shift', 'base']
};
const url = op => origin + '/trainers/' + (op === 'mul' ? 'umnozhenie-stolbikom' : 'delenie-ugolkom') + '-trainer.html';

function verifyNumbers(op, trap) {
  for (let seed = 0; seed < 100; seed++) {
    const plans = series(op, trap, 'mix', seed, 15);
    assert.equal(new Set(plans.map(t => t.label)).size, plans.length);
    for (const [i, p] of plans.entries()) {
      assert.equal(!!p.audit, i % 5 === 4);
      if (op === 'div') {
        const q = p.steps.filter(s => s.type === 'q' || s.type === 'comma').map(s => s.answer).join('');
        assert.equal(q, String(p.a / p.b).replace('.', ','));
        if (trap === 'zero-mid') assert.match(q, /^[1-9]0+[1-9]$/);
        if (trap === 'zero-end') assert.match(q, /0$/);
        for (const s of p.steps.filter(s => s.type === 'q')) {
          const remainder = s.part - s.answer * p.b;
          assert(remainder >= 0 && remainder < p.b);
        }
      } else {
        for (const [i, row] of p.rows.entries()) {
          const str = p.steps.filter(s => s.row === i && ['partial','leading'].includes(s.type)).map(s => s.answer).reverse().join('');
          assert.equal(Number(str), p.a * row.factor);
        }
        const sum = p.steps.filter(s => s.type === 'sum').map(s => s.answer).reverse().join('');
        assert.equal(Number(sum), p.a * p.b);
        if (p.audit) assert.notEqual(p.audit.sheet.sum, p.a * p.b);
      }
    }
  }
}

// Complete sheets through the actual controls. Fail the first task on purpose,
// ask for help at each step, then finish the rest independently.
function runSeries(plans) {
  const $ = s => document.querySelector(s);
  const check = (value, why) => {
    if (!value) throw Error(why + ' · ' + $('#expression').textContent + ' · ' + $('#message').textContent);
  };
  const click = selector => {
    const control = $(selector);
    check(control && control.offsetWidth && !control.disabled, selector);
    control.click();
  };
  const choose = (zone, key) => click('#' + zone + ' [data-answer="' + key + '"]');
  const warned = () => check($('.prompt').dataset.tone === 'warn' && $('#message').textContent.length > 12, 'feedback');
  const fits = () => {
    check(document.documentElement.scrollWidth <= innerWidth + 1, 'horizontal overflow');
    if (innerWidth === 390) check($('.work').getBoundingClientRect().height + $('.work').offsetTop <= innerHeight, 'below fold');
    check(!/undefined|NaN/.test($('.work').innerText), 'invalid values');
  };
  for (const [i, plan] of plans.entries()) {
    check($('#expression').textContent === plan.label, 'wrong task');
    fits();
    if (plan.audit) {
      const {target, answer} = plan.audit;
      if (!i) {
        click('#hint'); warned();
        const wrong = [...document.querySelectorAll('#stage button')].find(el => el.dataset.answer !== target);
        if (wrong) { wrong.click(); warned(); }
      }
      choose('stage', target);
      if (!i) { choose('controls', (answer + 1) % 3); warned(); }
      choose('controls', answer);
    } else {
      for (const [j, step] of plan.steps.entries()) {
        const {type, answer} = step;
        check($('#message').textContent === step.prompt, 'prompt for ' + type);
        if (!i) {
          click('#hint'); warned();
          check($('#message').textContent === step.hint, 'step hint');
          if (type === 'shift') click('#confirm');
          else if (type === 'arc') choose('stage', (answer + 1) % plan.top.length);
          else if (type === 'place') choose('stage', 0);
          else if (type === 'dots') choose('controls', 1 + answer % 4);
          else choose('keys', answer === ',' ? 0 : (answer + 1) % 10);
          warned();
        }
        if (type === 'shift') {
          for (let k = 0; k < answer; k++) click('#right');
          check($('output').textContent === plan.a + ' : ' + plan.b, 'synchronous decimal shift');
          click('#confirm');
        } else if (type === 'arc' || type === 'place') {
          check(!$('.pocket.source'), 'stale carry');
          choose('stage', answer);
        } else if (type === 'dots') choose('controls', answer);
        else if (type === 'bring' && !step.extra) choose('stage', step.col);
        else {
          choose('keys', answer);
          if (j === 0 && type === 'partial') {
            click('#undo');
            check($('#message').textContent === step.prompt, 'undo');
            choose('keys', answer);
          }
        }
        if (i < 6) fits();
      }
    }
    check($('#message').textContent.endsWith(' = ' + plan.result), 'wrong result');
    const final = $('.sum') || $('.right .line');
    check(final.textContent === plan.result, 'wrong written answer');
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Backspace'}));
    click('#next');
  }
  const record = Object.values(window.Likbez.read().skills).find(r => r.trap === $('#trap').value);
  check(record.correct === plans.length - 1 && record.total === plans.length, 'wrong credit');
  check(record.errors[0] === plans[0].label, 'missing error');
  check($('.summary a').pathname === '/courses/', 'return link');
}

(async () => {
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? {executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE} : {});
  try {
    const page = await browser.newPage({viewport: {width:390, height:700}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => {
      const u = new URL(r.request().url());
      const file = path.resolve(root, '.' + u.pathname);
      if (u.origin !== origin || !file.startsWith(root + path.sep)) return r.abort();
      return r.fulfill({path:file}).catch(() => r.abort());
    });
    for (const [op, traps] of Object.entries(topics)) {
      for (const trap of traps) {
        verifyNumbers(op, trap);
        for (const mode of ['mix', 'audit']) {
          const count = mode === 'mix' ? 15 : 4;
          await page.goto(url(op) + '?trap=' + trap + '&seed=42&mode=' + mode + '&count=' + count + '&from=%2Fcourses%2F');
          await page.evaluate(() => localStorage.clear());
          await page.evaluate(runSeries, series(op, trap, mode, 42, count));
        }
      }
      await page.setViewportSize({width:320, height:700});
      await page.goto(url(op) + '?trap=__proto__&mode=bad&seed=-1023&from=//example.org');
      assert.equal(await page.getAttribute('#back', 'href'), '/likbez/');
      await page.click('#share');
      assert(await page.locator('dialog svg').isVisible());
      await page.keyboard.press('Escape');
      await page.click('#board');
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.setViewportSize({width:390, height:700});
    }
    assert.deepEqual(errors, []);
    console.log('LIKBEZ_WRITTEN_OK');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
