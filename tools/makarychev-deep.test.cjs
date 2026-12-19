'use strict';

require('./makarychev-deep.logic.cjs');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

// Run from makarychev-audit.browser.cjs with its local HTTP server and Chromium.
// All interactions use disposable browser contexts, never an existing profile.
module.exports = async function (browser, origin, artifacts) {
  const base = origin + '/school/makarychev-deep/index.html';
  const key = 'MathExam_Mak_Advanced_2026_2';
  const log = { cases: [], errors: [], external: [] };
  const button = (p, name) => p.getByRole('button', { name, exact: true });
  // Playwright also sees the shared search box in the navigator's shadow root.
  // It must be closed. No other textarea may exist, even if hidden.
  async function noWrittenAnswers(p) {
    assert.equal(await p.locator('textarea:visible').count(), 0);
    const inputs = await p.locator('textarea').evaluateAll(nodes => nodes.map(n => [
      n.getRootNode()?.host?.id, !!n.closest('#maxexam-public-panel[hidden]')
    ]));
    assert(inputs.length <= 1);
    for (const info of inputs) assert.deepEqual(info, ['maxexam-public-assistant', true]);
  }
  const submit = p => p.locator('#answerForm button[type=submit]').click();
  const work = (p, id) => p.evaluate(([k, id]) => {
    const db = JSON.parse(localStorage.getItem(k));
    return db.profiles[db.index].work[id];
  }, [key, id]);
  const prompt = p => p.locator('#voice h1').innerText();
  const option = (p, j) => p.locator('#answerForm input[type=radio][value="' + j + '"]');
  const numeric = p => p.locator('#answerForm input[name=ans]');
  const checkWidth = async (p, label) => {
    const sizes = await p.evaluate(async () => {
      await document.fonts.ready;
      return [innerWidth, document.documentElement.scrollWidth, document.body.scrollWidth];
    });
    assert(Math.max(...sizes.slice(1)) <= sizes[0] + 1, label + ' overflow ' + sizes);
  };
  async function run(name, width, body) {
    const ctx = await browser.newContext({
      viewport: { width, height: 900 }, reducedMotion: 'reduce', locale: 'ru-RU', serviceWorkers: 'block'
    });
    const row = { name, width, status: 'running', screenshots: [] };
    log.cases.push(row);
    ctx.setDefaultTimeout(8500);
    ctx.on('page', p => p.on('pageerror', e => log.errors.push(name + ': ' + e.message)));
    await ctx.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === origin || ['blob:', 'data:'].includes(url.protocol)) return route.continue();
      log.external.push(url.origin);
      return route.abort();
    });
    const p = await ctx.newPage();
    const shot = async label => {
      const file = 'deep-' + name + '-' + label + '.png';
      await p.screenshot({path: path.join(artifacts, file), animations: 'disabled', fullPage: true});
      row.screenshots.push(file);
    };
    try {
      await body(p, ctx, shot);
      row.status = 'passed';
    } catch (err) {
      row.status = 'failed';
      row.error = err.stack || String(err);
      try { await shot('failure'); } catch { /* Keep the original assertion. */ }
      throw err;
    } finally {
      await ctx.close();
      fs.writeFileSync(path.join(artifacts, 'deep-evidence.json'), JSON.stringify(log, null, 2) + '\n');
    }
  }
  async function route(p, hash, ready) {
    // A changed fragment resolves before the page's hashchange event. Check
    // both the fragment and a destination-specific element before continuing.
    await p.goto(base + '#' + hash);
    await p.locator(ready).first().waitFor({ state: 'visible' });
    assert.equal(new URL(p.url()).hash, '#' + hash);
    await checkWidth(p, hash);
  }
  async function complete(p, numbers) {
    for (const n of numbers) {
      await numeric(p).fill(n);
      await submit(p);
    }
    await option(p, 0).check();
    await submit(p);
    await p.locator('.arena .notice.correct').waitFor();
  }
  await run('mobile-lesson', 360, async (p, ctx, shot) => {
    await route(p,'practice/7/3/5','#answerForm');
    await noWrittenAnswers(p);
    await p.getByRole('radio',{name:/Вычесть 5 из 7/}).check();
    await submit(p);
    await p.locator('.arena .notice.correct').waitFor();
    assert((await work(p,'7.3.5')).solo);
    await route(p,'unit/7/3','.roadrow');
    await route(p,'work/7/3/guide','#workForm');
    await p.locator('#workForm input.answer').fill('7');
    await button(p,'Проверить').click();
    await p.locator('#workForm .notice').waitFor();
    await p.reload();
    await noWrittenAnswers(p);
    await button(p,'Сменить знак').click();
    assert.equal(await p.locator('#workForm input.answer').inputValue(),'−');
    await p.locator('#workForm input.answer').fill('1');
    await button(p,'Дробь a/b').click();
    assert.equal(await p.locator('#workForm input.answer').inputValue(),'1/');
    await route(p,'work/9/28/model','.examplebox');
    await button(p,'Увеличится').click();
    await p.locator('#expRange').press('ArrowRight');
    await button(p,'Завершить опыт').click();
    await checkWidth(p,'New model');
    await shot('phone');
  });
  await run('module-path', 390, async (p, ctx, shot) => {
    await route(p, 'studio/8', '.modintro');
    await p.getByRole('link', {name:'Что мне непонятно?'}).click();
    for(let i=1;i<=5;i++){
      await p.locator('#stageForm').waitFor();
      assert.equal(await p.locator('.skill .tag').innerText(), i+' из 5');
      assert.equal(await p.locator('#stageForm .notice').count(),0);
      await button(p,'Не знаю').click();
    }
    await p.locator('.rule a.btn').click();
    await p.waitForURL(base+'#skill/8/0/1');
    await p.locator('#stageForm input.answer').fill('-4');
    await button(p,'Проверить').click();
    await p.locator('.skill .notice.correct').waitFor();
    await route(p,'skill/9/0/3','#stageForm .answer');
    await noWrittenAnswers(p);
    await p.locator('#stageForm .answer').fill('-3');
    await button(p,'Проверить').click();
    await p.reload();
    assert.match(await p.locator('#stageForm .notice').innerText(),/x = 1/);
    await p.locator('#stageForm .answer').fill('3');
    await button(p,'Проверить ещё раз').click();
    await p.getByRole('link',{name:'Новая задача без опоры'}).waitFor();
    await p.getByRole('link',{name:'Итоги модуля'}).click();
    await p.locator('.evidence-stats').waitFor();
    assert.deepEqual(await p.locator('.evidence-stats b').allTextContents(),['0/5','0/5','0/5','0/5']);
    assert.match(await p.locator('article.entry').innerText(),/-3 → 3/);
    await checkWidth(p, 'teacher evidence');
    await shot('corrected');
  });
  for (const width of [320, 390, 768, 1280]) {
    await run(String(width), width, async (p, ctx, shot) => {
      await route(p, 'course/8/1', '#query');
      await shot('catalog');
      await route(p, 'lesson/8/29', '#stepBtns');
      await button(p, 'Первый шаг').click();
      assert.match(await p.locator('#stepNum').innerText(), /Шаг 1/);
      await p.reload();
      assert.match(await p.locator('#stepNum').innerText(), /Шаг 1/);
      for (const g of [7, 9, 8]) {
        await route(p, 'master/' + g + '/0', '#answerForm input[type=radio]');
        await p.waitForFunction(g => document.body.dataset.grade === String(g), g);
        assert.equal(await p.locator('#answerForm input[type=radio]').count(), 3);
        assert((await prompt(p)).length > 8);
        await checkWidth(p, 'master ' + g);
        await shot('master-' + g);
      }
      assert(await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches &&
        getComputedStyle(document.querySelector('#answerForm button')).animationName === 'none'));
      const original = await prompt(p);
      await noWrittenAnswers(p);
      await p.locator('#answerForm input[type=radio]').first().focus();
      await p.keyboard.press('Tab');
      await p.keyboard.press('Shift+Tab');
      assert(await p.evaluate(() => document.activeElement.matches('#answerForm input[type=radio]') &&
        getComputedStyle(document.activeElement).outlineStyle !== 'none'), 'Tab must show focus on a choice');
      await p.keyboard.press('Space');
      assert.equal(await p.locator('#answerForm input:checked').count(), 1);
      await option(p, 1).check();
      const order = await p.locator('.pick').allTextContents();
      await p.reload();
      assert(await option(p, 1).isChecked());
      assert.deepEqual(await p.locator('.pick').allTextContents(), order);
      await submit(p);
      assert.match(await p.locator('#answerForm .notice').innerText(), /может быть нулём/);
      await option(p, 0).check();
      await submit(p);
      await numeric(p).fill('0/3');
      await p.reload();
      assert.equal(await numeric(p).inputValue(), '0/3');
      assert.equal((await work(p, '8.m.0')).at, 1);
      await button(p, 'Открыть опыт').click();
      assert.equal(await p.locator('#experiment input[type=range]').count(), 0);
      assert.equal(await p.locator('#canvas svg').count(), 0);
      const forecast = 'Начало координат останется, при k = 0 это единственная точка';
      await button(p, forecast).click();
      const slider = p.locator('#experiment input[type=range]');
      const before = await p.locator('#canvas').innerHTML();
      await slider.press('ArrowLeft');
      assert.notEqual(await p.locator('#canvas').innerHTML(), before);
      const moved = await slider.inputValue();
      await button(p, 'Проверить прогноз').click();
      await p.reload();
      assert.equal(await slider.inputValue(), moved);
      assert((await p.locator('#experiment').innerText()).includes(forecast));
      assert(await p.locator('#compare .challenge').isVisible());
      await checkWidth(p, 'restored model ' + width);
      await shot('prediction');
      if (width === 390 || width === 768) return;
      await p.getByRole('button', {name: /Показать всё решение/}).click();
      assert.equal(await p.locator('.arena .border .step').count(), 5);
      await p.reload();
      assert.equal(await p.locator('.arena .border .step').count(), 5);
      assert.equal(await numeric(p).inputValue(), '0/3');
      await complete(p, ['0/3', '4', '48']);
      const helped = await work(p, '8.m.0');
      assert(helped.done && helped.errors === 1 && helped.shown && helped.full && !helped.solo);
      assert(helped.used.includes('опыт') && helped.concluded && helped.cells[0].first !== helped.cells[0].val);
      await p.getByRole('link', {name: /Решить новую задачу/}).click();
      await p.waitForURL(base + '#master/8/20');
      await button(p, 'Проверить свои шаги').waitFor();
      assert.notEqual(await prompt(p), original);
      assert.equal(await p.locator('#answerForm').count(), 0, 'No suggested moves before written transfer');
      const fresh = await work(p, '8.m.20');
      assert(!fresh.helps && !fresh.errors && !fresh.done && !fresh.shown);
      await button(p, 'Проверить свои шаги').click();
      await option(p, 0).check();
      await submit(p);
      await complete(p, ['0', '5', '70']);
      const transfer = await work(p, '8.m.20');
      assert(transfer.solo && transfer.transfer && transfer.done && !transfer.delayed);
      assert(!(await work(p, '8.m.0')).solo);
      await route(p, 'master/8/40', '.compact h2');
      assert.match(await p.locator('#main').innerText(), /через 2–3 дня/);
      assert.equal(await work(p, '8.m.40'), undefined);
      await route(p, 'practice/8/29/4', '#answerForm .answer');
      await numeric(p).fill('1/2');
      await submit(p);
      assert.match(await p.locator('#answerForm .notice').innerText(), /оба и сравни/);
      await button(p, 'Выбрал действие').click();
      await numeric(p).fill('25');
      await submit(p);
      assert.match(await p.locator('#answerForm .notice').innerText(), /значение дискриминанта/);
      await button(p, 'Вычислил').click();
      await numeric(p).fill('6/2');
      await submit(p);
      const corrected = await work(p, '8.29.4');
      assert(corrected.done && !corrected.solo && corrected.errors === 2);
      await route(p, 'progress/8', '.reviewitem');
      assert((await p.locator('#main').innerText()).includes(forecast));
      await p.emulateMedia({media:'print'});
      assert.equal(await p.locator('header:visible').count(), 0);
      assert.equal(await p.locator('header#head').count(), 1);
      assert(await p.locator('.report').isVisible());
      assert(await p.locator('.reviewitem').first().isVisible());
      await shot('report-print');
      const pdf = await p.pdf({format:'A4', printBackground:true});
      assert(pdf.length > 2000 && pdf.subarray(0,5).toString() === '%PDF-');
      await p.emulateMedia({media:'screen'});
      await route(p, 'sheet/8/4/chapter', '.sheet');
      await p.emulateMedia({media:'print'});
      assert.equal(await p.locator('.sheet li:visible').count(),5);
      assert.equal(await p.locator('.sheet .good:visible').count(),0);
      assert.equal(await p.locator('.noprint:visible').count(),0);
      await shot('worksheet-print');
      await p.emulateMedia({media:'screen'});
      if (width === 1280) {
        // Only the isolated test clock changes. No stored completion times are edited.
        await p.addInitScript(t => { Date.now = () => t; }, transfer.when + 49 * 3600000);
        await p.reload();
        await route(p, 'master/8/40', '.arena > section .row .btn');
        assert.notEqual(await prompt(p), original);
        await button(p, 'Проверить свои шаги').click();
        await option(p, 0).check();
        await submit(p);
        await complete(p, ['0', '-5', '185']);
        assert((await work(p, '8.m.40')).delayed, 'Fresh work 49 hours later');
      }
    });
  }
  await run('blocked', 390, async (p, ctx, shot) => {
    await p.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable:true, get(){throw new DOMException('Storage disabled for test', 'SecurityError');}
      });
    });
    await route(p, 'master/8/0', '#answerForm');
    assert.match(await p.locator('#warn').innerText(), /не сохраняет/);
    await option(p, 0).check();
    await submit(p);
    assert(await p.locator('#answerForm .answer').isVisible(), 'Memory-only attempt advances');
    await shot('in-memory');
  });
  await run('iframe', 768, async (p, ctx, shot) => {
    // Count even a failed attempt to acquire storage, including bracket access
    // and enumeration. A sentinel alone could not detect an unintended read.
    await p.addInitScript(() => {
      if (self === top) return;
      window.deepStorageAccess = 0;
      Object.defineProperty(window, 'localStorage', {
        configurable:true,
        get(){window.deepStorageAccess++;throw new Error('Demo accessed personal storage');}
      });
    });
    await p.goto(origin + '/__makarychev_audit_frame');
    const marker = 'personal-sentinel-deep';
    await p.evaluate(([k, value, url]) => {
      localStorage.setItem(k, value);
      document.querySelector('#audit-frame').src = url;
    }, [key, marker, base + '#master/8/0']);
    const f = p.frameLocator('#audit-frame');
    await f.locator('#answerForm').waitFor();
    assert.match(await f.locator('#warn').innerText(), /Демонстрация/);
    await button(f, 'Подсказка').click();
    await option(f, 0).check();
    await submit(f);
    await f.locator('#answerForm .answer').waitFor();
    assert.equal(await f.locator('body').evaluate(() => window.deepStorageAccess), 0);
    assert.equal(await p.evaluate(k => localStorage.getItem(k),key),marker);
    await shot('isolated');
  });
  await run('two-tabs', 1280, async (p, ctx, shot) => {
    await route(p, 'master/8/0', '#answerForm');
    const other = await ctx.newPage();
    // Open exactly the same task so merely visiting cannot create a new record.
    await route(other, 'master/8/0', '#answerForm');
    const authoritative = '1';
    await option(other,1).check();
    await p.locator('#warn').getByText(/другой вкладке/i).waitFor();
    const snapshot = await other.evaluate(k => localStorage.getItem(k),key);
    await option(p,2).check();
    assert.equal(await p.evaluate(k => localStorage.getItem(k),key),snapshot);
    assert.equal((await work(p, '8.m.0')).cells[0].draft,authoritative);
    await shot('protected');
    await other.close();
    await p.reload();
    assert(await option(p,1).isChecked());
  });
  assert.deepEqual(log.external, [], 'External requests in offline algebra app');
  assert.deepEqual(log.errors, [], 'Unhandled errors in algebra app');
  console.log('PASS deep algebra: responsive navigation, reasoning, assisted work, transfer, recall, print, tab conflicts, isolated demo.');
};
