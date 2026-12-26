'use strict';
// node tools/profile-recovery.browser.cjs [--offline] — real controls in a fresh profile.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { selection, asText, bank } = require('./profile-transfer.test.cjs');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const offline = process.argv.includes('--offline');
const course = offline
  ? require('node:url').pathToFileURL(
      path.join(root, 'downloads/trainers/ege-profil-start/ege-profil-start.html'),
    ).href
  : origin + '/ege-profil/start/';
async function learner(browser, width) {
  const ctx = await browser.newContext({
    viewport: { width, height: 800 },
    offline,
    serviceWorkers: 'block',
  });
  if (!offline) await ctx.route('**/*', handle);
  return ctx;
}
async function handle(route) {
  const request = route.request(),
    url = new URL(request.url());
  if (url.origin !== origin || request.method() !== 'GET') return route.abort();
  const file = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file))
    return route.fulfill({ status: 404, body: '' });
  return route.fulfill({ path: file });
}

async function check(browser, width) {
  const ctx = await learner(browser, width);
  const errors = [];
  const p = await ctx.newPage();
  p.setDefaultTimeout(20000);
  p.setDefaultNavigationTimeout(120000);
  p.on('pageerror', (e) => errors.push(e.message));
  if (offline)
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
  const dialog = p.locator('[data-profile-practice] dialog[open]');
  let total = 0,
    steps = 0,
    figures = 0;
  try {
    for (let n = 1; n <= 12; n++) {
      const route = '#fipi/2027/' + n;
      const keys = selection(route).filter((k) => Object.hasOwn(bank, k));
      assert(keys.length);
      await p.goto(course + route);
      for (let i = 0; i < 3; i++) {
        const records = keys.map((key) => {
          const q = bank[key](i);
          total++;
          steps += q.steps.length;
          if (q.figure) figures++;
          return {
            key,
            q,
            first: asText(q.mistake[0]),
            trap: asText(q.recovery.trap[0]),
            answers: q.steps.map((s) => asText(s[2])),
            next: bank[key]((i + 1) % 3).prompt,
            repeat: asText(bank[key](0).answer),
          };
        });
        for (const reload of [false, true]) {
          if (reload) await p.reload();
          await p
            .locator('[data-rehearse="' + n + '"]')
            .first()
            .press('Enter');
          await dialog.evaluate(
            async (d, { i, reload, records }) => {
              const el = (s) => d.querySelector(s),
                text = (s) => el(s)?.textContent;
              const menu = el('select');
              for (const { key, q, first, trap, answers, next, repeat } of records) {
                const verify = (ok, what) => {
                  if (!ok) throw Error(key + '/' + i + ' ' + what + ' · ' + text('#message'));
                };
                const fit = () => {
                  verify(d.scrollWidth <= d.clientWidth + 1, 'horizontal overflow');
                  for (const x of d.querySelectorAll('input,button,svg')) {
                    const r = x.getBoundingClientRect();
                    verify(r.left >= -1 && r.right <= innerWidth + 1, 'clipped ' + x.tagName);
                  }
                };
                const press = (label) => {
                  const b = Array.from(d.querySelectorAll('button')).find(
                    (b) => !b.hidden && b.textContent === label,
                  );
                  verify(b && !b.disabled, label);
                  b.click();
                };
                const submit = (v) => {
                  const field = el('#value');
                  field.value = v;
                  field.dispatchEvent(new Event('input', { bubbles: true }));
                  verify(text('#message') === '' && !field.hasAttribute('aria-invalid'), 'stale error');
                  el('form').requestSubmit();
                };
                menu.value = key;
                menu.dispatchEvent(new Event('change', { bubbles: true }));
                const start = performance.now();
                while (menu.disabled) {
                  verify(performance.now() - start < 60000, 'load');
                  await new Promise((resolve) => setTimeout(resolve, 10));
                }
                verify(text('.prompt') === q.prompt, 'prompt');
                fit();
                if (q.figure) verify(el('figure svg')?.getAttribute('aria-label'), 'figure');
                const r = q.recovery;
                const checkOtherChoice = () => {
                  if (!r.other) return;
                  submit(String(r.other[0]));
                  verify(text('#message') === r.other[1], 'remaining distractor');
                  verify(el('form > button').hidden, 'option mistaken for a step');
                  fit();
                };
                if (!reload) {
                  verify(
                    !el('#value').value &&
                      !el('.hint,.solution,#status,.method') &&
                      !/помощ|Знакомый/.test(text('.eyebrow')),
                    'fresh',
                  );
                  submit('1/0');
                  verify(/знаменатель/i.test(text('#message')) && !/помощ/.test(text('.eyebrow')), 'format');
                  checkOtherChoice();
                  submit(first);
                  verify(text('#message') === q.mistake[1], 'first');
                  q.steps.slice(0, -1).forEach((s, j) => {
                    submit(answers[j]);
                    const choice = q.choiceCount && s[2] >= 1 && s[2] <= q.choiceCount;
                    const expected =
                      s[2] === q.mistake[0]
                        ? q.mistake[1]
                        : choice
                          ? r.resume[j]
                          : q.steps[j + 1][j + 2 === q.steps.length ? 1 : 0];
                    verify(text('#message').includes(expected), 'unfinished ' + j);
                    verify(!el('form > button').hidden === (j === 0 && !choice), 'wrong resume');
                  });
                  submit('999999999');
                  verify(text('#message') === 'Проверь первый шаг. ' + q.steps[0][0], 'first action');
                  submit(trap);
                  verify(d.getRootNode().activeElement === el('#value'), 'focus');
                }
                verify(
                  el('#value').value === trap && el('#value').getAttribute('aria-invalid') === 'true',
                  'wrong draft',
                );
                verify(text('#message') === r.trap[1] && el('form > button').hidden, 'trap');
                verify(text('.eyebrow').includes('с помощью') && !el('.solution,#status'), 'assistance');
                fit();
                if (!reload) continue;
                press('Подсказка к первому шагу');
                q.steps.forEach((s, j) => {
                  if (j) press('Подсказка');
                  verify(text('.hint') === s[1] && !el('.solution'), 'hint ' + j);
                  if (j) {
                    submit(answers[j - 1]);
                    const choice =
                      q.choiceCount && q.steps[j - 1][2] >= 1 && q.steps[j - 1][2] <= q.choiceCount;
                    const cue = choice && q.steps[j - 1][2] === q.mistake[0] ? q.mistake[1] : r.resume[j - 1];
                    verify(text('#message').includes(cue), 'previous ' + j);
                    fit();
                  }
                  if (j === answers.length - 1) {
                    checkOtherChoice();
                    submit(trap);
                    verify(text('#message') === r.trap[1], 'last step');
                  }
                  fit();
                  submit(answers[j]);
                });
                verify(text('#status').includes('с помощью') && text('.solution') === q.solution, 'result');
                press(i === 2 ? 'Повторить знакомый пример' : 'Решить другую задачу');
                verify(
                  !el('#value').value &&
                    !text('#message') &&
                    !el('.hint,.solution') &&
                    text('.prompt') === next,
                  'next',
                );
                if (i === 2) {
                  submit(repeat);
                  verify(text('#status').includes('Знакомый пример'), 'repeat');
                }
              }
            },
            { i, reload, records },
          );
          await p.keyboard.press('Escape');
          await dialog.waitFor({ state: 'detached' });
          assert(await p.evaluate(() => document.activeElement?.hasAttribute('data-rehearse')));
        }
      }
      console.log('RECOVERY', width, n, total, steps, figures);
    }
    assert.deepEqual([total, steps, figures], [558, 1392, 327]);
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}
test('Профиль №1–12. Помощь, возврат, шаги и знакомый повтор', async () => {
  const b = await chromium.launch();
  try {
    await Promise.all([320, 1280].map((width) => check(b, width)));
  } finally {
    await b.close();
  }
});

async function legacy(browser, width) {
  const ctx = await learner(browser, width);
  try {
    const p = await ctx.newPage();
    const id = 'syLinear',
      key = 'mathexam.profile.rehearsal.v1.' + id;
    const q = bank[id](0),
      answer = asText(q.answer);
    await p.goto(course + '#fipi/2027/6', { timeout: 120000 });
    const d = p.locator('[data-profile-practice] dialog[open]');
    const state = () => p.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
    const blank = {
      round: 0,
      stage: 'try',
      step: 0,
      draft: '',
      work: '',
      picked: [],
      help: false,
      wrong: false,
      mistake: false,
      hint: false,
      result: '',
      attempt: '',
    };
    const restore = async (s) => {
      await p.evaluate(([key, s]) => localStorage.setItem(key, JSON.stringify(s)), [key, s]);
      await p.reload();
      await p.locator('[data-rehearse="6"]').first().press('Enter');
      await d.locator('select').selectOption({ value: id });
      await d.getByText(q.prompt, { exact: true }).waitFor();
    };
    const submit = async (v) => {
      const input = d.locator('#value');
      await input.fill(v);
      await input.press('Enter');
    };
    const old = { ...blank, draft: '999999999', wrong: true, mistake: true };
    await restore(old);
    assert.deepEqual(await state(), { ...old, help: true });
    assert.equal(await d.locator('#message').textContent(), 'Проверь первый шаг. ' + q.steps[0][0]);
    await submit(answer);
    assert.equal((await state()).result, 'help');
    for (const result of ['corrected', 'alone', 'repeat', 'shown', 'help']) {
      const done = {
        ...blank,
        stage: 'done',
        round: result === 'repeat' ? 3 : 0,
        result,
        attempt: result === 'shown' ? '' : answer,
        help: ['shown', 'help'].includes(result),
        mistake: result === 'corrected',
      };
      await restore(done);
      assert.deepEqual(await state(), done);
    }
    const edited = { ...old, wrong: false };
    await restore(edited);
    assert.deepEqual(await state(), edited);
    assert.equal(await d.locator('#message').textContent(), '');
    await submit(answer);
    assert.equal((await state()).result, 'corrected');
    await restore(blank);
    await submit('1/0');
    await submit(answer);
    assert.equal((await state()).result, 'alone');
    await restore(blank);
    await submit(asText(q.recovery.trap[0]));
    await submit(answer);
    assert.equal((await state()).result, 'help');
    await d.getByText('Решить другую задачу', { exact: true }).press('Enter');
    assert.equal((await state()).help, false);
    const fresh = bank[id](1);
    await d.getByText('Выбрать способ', { exact: true }).press('Enter');
    await d.getByText(fresh.methods[1][0], { exact: true }).press('Enter');
    assert.equal(await d.locator('#why1').textContent(), fresh.methods[1][1]);
    await d.getByText(fresh.methods[0][0], { exact: true }).press('Enter');
    await d.getByText('Показать решение', { exact: true }).press('Enter');
    const shown = await state();
    assert.equal(shown.result, 'shown');
    assert.equal(shown.help, true);
    await p.reload();
    await p.locator('[data-rehearse="6"]').first().press('Enter');
    await d.locator('select').selectOption({ value: id });
    await d.getByText(fresh.solution, { exact: true }).waitFor();
    assert.deepEqual(await state(), shown);
    await d.getByText('Решить другую задачу', { exact: true }).press('Enter');
    await submit(asText(bank[id](2).answer));
    assert.equal((await state()).result, 'alone');
  } finally {
    await ctx.close();
  }
}
test('Старые результаты, исправление и возврат после разбора', async () => {
  const b = await chromium.launch();
  try {
    await Promise.all([320, 1280].map((width) => legacy(b, width)));
  } finally {
    await b.close();
  }
});
