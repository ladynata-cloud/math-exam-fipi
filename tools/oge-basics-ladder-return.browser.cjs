'use strict';
// Exercise the two sources of ladder help after recording an unsubmitted answer.
const assert = require('node:assert/strict');
const directory = '/trainers/oge-basics/multiplication-division/';

async function runCase(context, origin, slug, width, blocked) {
  const fullId = 'multiplication-division/' + slug;
  const key = 'mathExamBasics.divisionCourse.v1.' + fullId;
  const sourcePath = directory + slug + '.html' + (width === 390 ? '?edition=79' : '');
  const sourceUrl = origin + sourcePath;
  const errors = [];
  context.setDefaultTimeout(10000);
  context.on('page', page => page.on('pageerror', e => errors.push(e.message)));
  if (blocked) {
    await context.addInitScript(name => {
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function(k, v) {
        if (this === localStorage && k === name) {
          window.__rejectedAttempt = JSON.parse(v);
          throw new DOMException('Synthetic quota failure', 'QuotaExceededError');
        }
        return write.call(this, k, v);
      };
    }, key);
  }
  const source = await context.newPage();
  async function attempt() {
    const pair = await source.evaluate(name => ({
      stored: JSON.parse(localStorage.getItem(name)), rejected: window.__rejectedAttempt
    }), key);
    if (blocked) assert.equal(pair.stored, null);
    return blocked ? pair.rejected : pair.stored;
  }
  async function snapshot() {
    await source.locator('#lm-answer').waitFor();
    return source.evaluate(() => ({
      questions:[...document.querySelectorAll('.lm-card .lm-prompt')].map(p => p.innerText),
      step:document.querySelector('.lm-card progress').value,
      draft:document.querySelector('#lm-answer').value,
      note:document.querySelector('#lm-note').value,
      expanded:document.querySelector('#lm-notes').open
    }));
  }
  async function fitScreen(page) {
    assert.ok(await page.evaluate(() =>
      document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'page overflows');
  }
  assert.equal((await source.goto(sourceUrl)).status(), 200);
  await source.locator('#lm-help-slot .bh-toggle').waitFor();
  const accepted = [];
  const input = source.locator('#lm-answer');
  if (width === 390) {
    const first = await source.evaluate(id =>
      String(window.MathExamRemediation.create(id, 1).taskSpec.steps[0].answer), fullId);
    await input.fill(first);
    await source.locator('#lm-check').click();
    accepted.push(first);
  }
  await input.fill('7');
  const notes = source.locator('#lm-notes summary');
  const note = 'Проверить разряды ' + width;
  await notes.click();
  await source.locator('#lm-note').fill(note);
  await notes.click();
  const before = await snapshot();
  assert.ok(before.questions[0]?.trim());
  assert.equal(before.draft, '7');
  assert.equal(before.step, accepted.length);
  assert.equal(before.note, note);
  assert.equal(before.expanded, false);
  const initial = await attempt();
  assert.deepEqual(initial.state.answers, accepted);
  assert.equal(initial.assisted, width === 390);
  if (blocked) assert.match(await source.locator('.course-local-notice').innerText(),/сохран/i);

  await source.locator('.skill-support-more summary').click();
  const link = source.locator('a[href*="multiplication-ladder.html"]');
  let ladder = source;
  if (blocked) {
    [ladder] = await Promise.all([context.waitForEvent('page'), link.click()]);
    assert.equal(source.url(), sourceUrl);
    assert.equal(await link.getAttribute('target'), '_blank');
    assert.match(await link.getAttribute('rel'), /\bnoopener\b/);
    assert.equal(await ladder.evaluate(() => window.opener === null), true);
  } else {
    await Promise.all([source.waitForURL(url => url.pathname === directory + 'multiplication-ladder.html'), link.click()]);
    assert.equal(context.pages().length, 1);
  }
  await ladder.locator('#practiceAnswer input:visible').waitFor();
  const dest = new URL(ladder.url());
  assert.equal(dest.origin, origin);
  assert.equal(dest.pathname, directory + 'multiplication-ladder.html');
  assert.equal(dest.searchParams.get('edition'), width === 390 ? '79' : null);
  assert.equal(dest.searchParams.get('skillReturn'), blocked ? null : sourcePath);
  assert.equal(dest.searchParams.get('skillReturnMode'), blocked ? 'tab' : null);
  const answer = await ladder.evaluate(() => String(window.__trainerDebug.state().current.answer));
  await ladder.locator('#practiceAnswer input').fill(answer);
  await ladder.locator('#checkTask').click();
  await ladder.locator('#practiceFeedback.good.show').waitFor();
  const back = ladder.locator('[data-skill-return="only"]');
  await back.waitFor();
  assert.equal(await ladder.locator('[data-skill-return]').count(), 1);
  assert.equal(await ladder.locator('[data-skill-support]').count(), 0);
  await fitScreen(ladder);
  if (blocked) {
    assert.equal((await attempt()).assisted, true);
    await Promise.all([ladder.waitForEvent('close'), back.locator('button').click()]);
    assert.equal(source.isClosed(), false);
  } else {
    assert.equal(await back.locator('a').getAttribute('href'), sourcePath);
    await Promise.all([source.waitForURL(sourceUrl), back.locator('a').click()]);
  }
  assert.deepEqual(context.pages().map(p => p.url()), [sourceUrl]);
  assert.deepEqual(await snapshot(), before);
  const restored = await attempt();
  assert.equal(restored.assisted, true);
  assert.equal(restored.seed, initial.seed);
  assert.deepEqual(restored.state.answers, accepted);
  await fitScreen(source);
  await input.fill('6');
  const edited = await attempt();
  assert.equal(edited.assisted, true);
  assert.equal(edited.state.answer, '6');
  if (!blocked) await source.reload();
  assert.deepEqual(await snapshot(), {...before, draft:'6'});
  assert.deepEqual(errors, []);
  return {scenario:'multiplication-ladder-return',slug,width,step:before.step,
    storage:blocked?'rejected':'saved',assisted:true,returnMode:blocked?'tab':'same'};
}

async function checkLadderReturns(browser, origin) {
  const results = [];
  for (const slug of ['course-column-zeros','course-mixed-guided']) {
    for (const width of [320,390]) {
      for (const blocked of [false,true]) {
        const context = await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true});
        try { results.push(await runCase(context,origin,slug,width,blocked)); }
        catch (e) { throw new Error([slug,width,blocked?'blocked':'saved',e.message].join(' '), {cause:e}); }
        finally { await context.close(); }
      }
    }
  }
  console.log('OGE_BASICS_LADDER_RETURN_OK',JSON.stringify(results));
  return results;
}
module.exports = {checkLadderReturns};
