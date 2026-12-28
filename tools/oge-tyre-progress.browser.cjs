'use strict';
// node tools/oge-tyre-progress.browser.cjs
// OGE_SOURCE_ROOT may point to a second checkout to reproduce the old failure.
// Load the real HTML and its local assets. Never contact the live site.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(process.env.OGE_SOURCE_ROOT || path.join(__dirname, '..'));
const origin = 'https://mathexam.space';
const pageURL = origin + '/trainers/oge-1-5-trainers/practice-1-5-tires.html';
const cards = ['t1-final', 't2-H', 't3-D', 't4-diff', 't5-final'];
const first = '0ACF28';
const second = '0FF955';

async function check(browser, width, tableOnly = false) {
  const context = await browser.newContext({
    viewport:{width, height:800}, isMobile:width < 500, hasTouch:width < 500,
    locale:'ru-RU', serviceWorkers:'block'
  });
  try {
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
      if (url.origin !== origin || !file.startsWith(root + path.sep) ||
          !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.abort();
      return route.fulfill({path:file});
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    const ui = selector => page.locator(selector);
    const ready = () => ui('html[data-tire-variant-layout="ready"]').waitFor();
    const field = id => ui('#' + id + ' .substep-input');
    async function answer(id, value, ok = true) {
      await field(id).fill(value);
      await ui('#' + id + ' .substep-check-btn').click();
      assert.equal(await field(id).isDisabled(), ok, id + ' ' + value);
      assert.equal(await ui('#' + id + ' .substep-feedback').isVisible(), true);
    }
    async function status(code, solved, step, streak, total) {
      const stored = await page.evaluate(() => ({
        own:JSON.parse(localStorage.getItem('tiresTrainerV2')),
        course:JSON.parse(localStorage.getItem('mathExamCourseProgress.v1')).practiceTiresTrainer
      }));
      const current = stored.own.byCode[code];
      assert.equal(stored.own.selectedCode, code);
      assert.equal(stored.course.solved, total, width + 'px course progress, ' + code);
      assert.equal(current.currentStep, step, width + 'px saved step, ' + code);
      assert.equal(current.streak, streak, 'restoring a card must not award it twice');
      assert.deepEqual(current.solvedSteps, [false, false, ...cards.map(id => id in solved)]);
      assert.equal(await ui('#step-stepper .step-btn.active').getAttribute('data-step'), String(step));
      for (const [i, id] of cards.entries()) {
        const done = id in solved;
        assert.equal(await field(id).inputValue(), solved[id] || '', id + ' value');
        assert.equal(await field(id).isDisabled(), done, id + ' lock');
        assert.equal(await ui('#' + id + ' .substep-check-btn').isDisabled(), done, id + ' button');
        assert.equal(await ui('#step-stepper .step-btn.done[data-step="' + (i+2) + '"]').count(), Number(done));
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    async function openMenu() {
      if (!await ui('#step-stepper').isVisible())
        await page.getByText('Перейти к вопросу', {exact:true}).click();
    }
    async function reset(confirmed) {
      await openMenu();
      const dialog = page.waitForEvent('dialog').then(async dialog => {
        assert.equal(dialog.type(), 'confirm');
        if (confirmed) await dialog.accept();
        else await dialog.dismiss();
      });
      await Promise.all([dialog, ui('#reset-btn').click()]);
    }

    await page.goto(pageURL);
    await ready();
    if (tableOnly) {
      // A wrong row and the wrong extreme need different actions. Neither
      // the inline feedback nor the optional final hint should name the answer.
      async function tableAttempt(index, correct, cases) {
        await ui('#variant-select').selectOption(String(index));
        await openMenu();
        await ui('#step-stepper [data-step="2"]').click();
        const feedback = ui('#t1-final .substep-feedback');
        for (const [value, action] of cases) {
          await answer('t1-final', value, false);
          assert.equal(await field('t1-final').inputValue(), value);
          const text = await feedback.innerText();
          assert.ok(!text.includes(correct), 'Answer disclosed in ' + text);
          assert.match(text, action);
          assert.equal(await ui('#t1-final.done').count(), 0);
        }
        const hint = await ui('#section-2 .substep-hint').last().textContent();
        assert.ok(!hint.includes(correct), 'Explicit hint disclosed ' + correct);
        assert.match(hint, /прочерк/);
        assert.ok((await ui('#section-2 .teacher-block .answer-display').textContent()).includes(correct));
        await answer('t1-final', correct);
        assert.equal(await ui('#t1-final.done').count(), 1);
      }
      await tableAttempt(0, '195', [['185', /прочерк/], ['205', /меньш/], ['16', /миллиметрах/], ['199', /строки/]]);
      await tableAttempt(1, '235', [['225', /прочерк/], ['245', /меньш/]]);
      await tableAttempt(4, '235', [['215', /больш/], ['225', /больш/]]);
      await page.reload();
      await ready();
      await status('07BC41', {'t1-final':'235'}, 2, 1, 3);
      assert.deepEqual(errors, []);
      console.log('PASS tyre table hints, retry, fresh min/max and reload at ' + width);
      return;
    }

    // First set. 225 * 40 / 100 = 90. Factory diameter 14*25.4+2*185*0.70.
    await answer('t2-H', '9000', false);
    await answer('t2-H', '90');
    await answer('t3-D', '614,6');
    await answer('t4-diff', '0,4');
    await answer('t5-final', '2,3');
    const done = {'t2-H':'90', 't3-D':'614,6', 't4-diff':'0,4', 't5-final':'2,3'};
    await openMenu();
    await ui('#step-stepper [data-step="4"]').click();
    await status(first, done, 4, 4, 4);
    await page.reload();
    await ready();
    await status(first, done, 4, 4, 4);

    // A second code must never inherit the first code's answers or reset it.
    await ui('#vb-next').click();
    await status(second, {}, 0, 0, 4);
    await answer('t2-H', '135'); // 225 * 60 / 100
    await ui('#vb-prev').click();
    await status(first, done, 4, 4, 5);
    await answer('t1-final', '195');
    done['t1-final'] = '195';
    await page.reload();
    await ready();
    await status(first, done, 2, 5, 6);
    await reset(false);
    await status(first, done, 2, 5, 6);
    await reset(true);
    await status(first, {}, 0, 0, 1);
    await page.reload();
    await ready();
    await status(first, {}, 0, 0, 1);
    await ui('#variant-select').selectOption('1');
    await status(second, {'t2-H':'135'}, 3, 1, 1);
    assert.deepEqual(errors, []);
    console.log('PASS tyre progress at ' + width + 'px: reload, navigation, two variants, cancel and reset');
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    for (const width of [360, 1280]) await check(browser, width, true);
    for (const width of [360, 1366]) await check(browser, width);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode=1; });
