'use strict';
// Called by the contextual course suite with its local HTTP server and Chromium.
const assert = require('node:assert/strict');

async function checkStaleTabs(browser, origin) {
  const reports = [];
  for (const slug of ['course-column-zeros', 'course-mixed-guided']) {
    const id = 'multiplication-division/' + slug;
    const url = origin + '/trainers/oge-basics/' + id + '.html';
    const key = 'mathExamBasics.divisionCourse.v1.' + id;
    const context = await browser.newContext({viewport:{width:390, height:844}});
    const errors = [];
    context.on('page', p => p.on('pageerror', e => errors.push(e.message)));
    try {
      const a = await context.newPage(), b = await context.newPage();
      const read = page => page.evaluate(name => localStorage.getItem(name), key);
      const input = page => page.locator('#lm-answer');
      const help = page => page.locator('#lm-help-slot .bh-toggle');
      async function recovered(expected) {
        await b.waitForFunction(draft => document.querySelector('#lm-answer')?.value === draft,
          JSON.parse(expected).state.answer, {timeout:5000});
        await b.locator('.course-local-notice:visible').waitFor({timeout:5000});
        assert.match(await b.locator('.course-local-notice').innerText(), /вкладк|обновл|другом окне/i);
        assert.equal(await read(b), expected, slug + ': stale action changed saved bytes');
      }
      for (const page of [a,b]) {
        assert.equal((await page.goto(url)).status(), 200);
        await help(page).waitFor();
      }
      await input(a).fill('7');
      assert.equal(JSON.parse(await read(a)).assisted, false);
      const noHelp = await read(a);
      await help(b).click();
      await recovered(noHelp);
      assert.equal(await help(b).getAttribute('aria-expanded'),'false','A stale hint must not open without its mark');
      await help(b).click();
      assert.equal(await help(b).getAttribute('aria-expanded'),'true');
      assert.equal(JSON.parse(await read(b)).assisted,true);
      await a.reload();
      await help(a).waitFor();
      if (await help(a).getAttribute('aria-expanded') === 'true') await help(a).click();
      await input(a).fill('77');
      const withHelp = await read(a);
      assert.equal(JSON.parse(withHelp).assisted, true);
      assert.equal(JSON.parse(withHelp).state.answer, '77');
      await input(b).fill('9');
      await recovered(withHelp);
      // Start a separate stale view before checking the hint action.
      await b.reload();
      await help(b).waitFor();
      // A restored hint may already be expanded. Make the stale click an open action.
      if (await help(b).getAttribute('aria-expanded') === 'true') await help(b).click();
      const first = await a.evaluate(id =>
        String(window.MathExamRemediation.create(id, 1).taskSpec.steps[0].answer), id);
      await input(a).fill(first);
      await a.locator('#lm-check').click();
      await input(a).fill('3');
      const advanced = await read(a);
      const record = JSON.parse(advanced);
      assert.equal(record.state.step, 1);
      assert.deepEqual(record.state.answers, [first]);
      assert.equal(record.state.answer, '3');
      assert.equal(record.assisted, true);
      await help(b).click();
      await recovered(advanced);
      assert.equal(await help(b).getAttribute('aria-expanded'),'false');
      assert.equal(await b.locator('.lm-card progress').getAttribute('value'), '1');
      await input(a).fill('6');
      const latest = JSON.parse(await read(a));
      assert.equal(latest.state.answer, '6');
      assert.equal(latest.assisted, true);
      assert.deepEqual(latest.state.answers, [first]);
      await b.reload();
      await help(b).waitFor();
      assert.equal(await input(b).inputValue(), '6');
      assert.deepEqual(errors, []);
      reports.push({scenario:'stale-input-and-help', slug, width:390, step:1, assisted:true});
    } finally { await context.close(); }
  }
  console.log('OGE_BASICS_STALE_TABS_OK', JSON.stringify(reports));
  return reports;
}
module.exports = {checkStaleTabs};
