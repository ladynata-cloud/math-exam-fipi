'use strict';
// Called with the same local server as the other planimetry checks.
const assert = require('node:assert/strict');
module.exports = async (browser, origin) => {
  for (const author of ['merzlyak','pogorelov']) {
    const context = await browser.newContext({viewport:{width:375,height:812}});
    try {
      const page = await context.newPage(), errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const base = origin + '/geometry-' + author + '/atlas/' + author + '-base-7-';
      const go = point => page.goto(base + point + '.html', {waitUntil:'domcontentloaded'});
      const stage = n => page.locator('[data-stage="' + n + '"]').click();
      const action = a => page.locator('[data-action="' + a + '"]').click();
      const state = () => page.evaluate(() => JSON.parse(localStorage.getItem(GeoStore.KEY)).units[COURSE_CONFIG.unit.id]);
      const input = page.locator('#answer');
      const question = page.locator('.task-question');
      const submit = async value => {
        await input.fill(value);
        await page.locator('#answer-form button').click();
      };
      const answer = () => page.evaluate(() => {
        const u = COURSE_CONFIG.unit;
        const s = JSON.parse(localStorage.getItem(GeoStore.KEY)).units[u.id];
        return GeoTasks.format(GeoTasks.task(u.calc, s.seed, s.practiceEdition !== 2).answer);
      });
      await go(author === 'merzlyak' ? 2 : 1);
      await stage(4);
      const first = await question.innerText();
      for (const invalid of ['3/', '1/0']) {
        await submit(invalid);
        assert.match(await page.locator('#answer-feedback').innerText(), /Число попыток не изменилось/);
        const s = await state();
        assert.equal(s.attempts, 0);
        assert.equal(s.assisted, false);
        assert.equal(s.checked, false);
      }
      await input.fill('123/4');
      await stage(0);
      await page.reload();
      await stage(4);
      assert.equal(await question.innerText(), first);
      assert.equal(await input.inputValue(), '123/4');
      const firstAnswer = await answer();
      await submit(firstAnswer);
      const feedback = page.locator('#answer-feedback');
      const noVerdict = async () => {
        assert.equal(await feedback.textContent(), '');
        assert.doesNotMatch(await feedback.getAttribute('class'), /good|error/);
      };
      assert.match(await feedback.innerText(), /Верно/);
      await input.fill('1/0');
      await noVerdict();
      await page.locator('#answer-form button').click();
      assert.match(await feedback.innerText(), /Число попыток не изменилось/);
      await stage(0);
      await stage(4);
      assert.equal(await input.inputValue(), '1/0');
      await noVerdict();
      await page.reload();
      await noVerdict();
      const edited = await state();
      assert.equal(edited.lastCheck, '');
      assert.equal(edited.solvedDraft, firstAnswer);
      assert.equal(edited.independent, 1);
      assert.equal(edited.tries, 1);
      await action('new-task');
      const [archived] = (await state()).recentAttempts;
      assert.equal(archived.solvedDraft, firstAnswer);
      assert.equal(archived.draft, '1/0');
      assert.equal(archived.result, 'first');
      assert.notEqual(await question.innerText(), first);
      await input.fill('83');
      await stage(3);
      assert.equal(await input.inputValue(), '');
      await input.fill('7');
      await stage(4);
      assert.equal(await input.inputValue(), '83');
      await stage(3);
      assert.equal(await input.inputValue(), '7');
      await stage(4);
      await action('new-task');
      await submit('0');
      assert.equal((await state()).assisted, false);
      assert.equal(await page.locator('[data-help-step]').count(), 0);
      await action('error-advice');
      assert.ok((await page.locator('#error-advice-box').innerText()).length > 35);
      await input.fill('3/');
      await noVerdict();
      assert.equal(await page.locator('#error-advice-box').count(), 0);
      assert.equal(await page.locator('[data-action="error-advice"]').count(), 0);
      await page.locator('#answer-form button').click();
      await stage(0);
      await stage(4);
      await noVerdict();
      assert.equal(await page.locator('#error-advice-box').count(), 0);
      assert.equal((await state()).assisted, true);
      await action('show-solution');
      assert.equal(await page.locator('[data-help-step]').count(), 1);
      assert.equal(await page.locator('[data-help-explanation]').count(), 0);
      await page.locator('[data-help-explain="0"]').click();
      await page.reload();
      assert.equal(await page.locator('[data-help-explanation]').count(), 1);
      await submit(await answer());
      assert.equal((await state()).assistedSolved, 1);
      assert.equal((await state()).independent, 1);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

      // Reopening an old logic attempt keeps the earlier prompt as well as its text.
      const point = author === 'merzlyak' ? 6 : 17;
      await page.evaluate(id => {
        const db = JSON.parse(localStorage.getItem(GeoStore.KEY));
        const old = GeoTasks.task('logic', 1, true);
        db.units[id] = {stage:4,seed:1,contentVersion:1,attemptSchema:2,independent:3,
          currentTaskKey:GeoTasks.fingerprint(old),draft:'старый черновик'};
        localStorage.setItem(GeoStore.KEY, JSON.stringify(db));
      }, author + '-base-7-' + point);
      await go(point);
      assert.match(await question.innerText(), /каждый квадрат/);
      assert.equal(await input.inputValue(), 'старый черновик');
      const prompts = new Set();
      for (let i=0; i<4; i++) {
        await action('new-task');
        prompts.add(await question.innerText());
        assert.equal((await state()).independent, 3);
      }
      assert.equal(prompts.size, 4);
      assert.match(await page.locator('#attempt-history').textContent(), /старый черновик/);
      await action('new-task');
      assert.equal(await page.locator('#fresh-task-notice').count(), 1);
      assert.equal((await state()).independent, 3);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  }
};
