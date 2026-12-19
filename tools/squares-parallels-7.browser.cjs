'use strict';
// BROWSER_EXECUTABLE_PATH=/path/to/chromium node tools/squares-parallels-7.browser.cjs
// LESSON_URL optionally selects the published copy. All work uses fresh browser contexts.
const assert = require('node:assert/strict');
const path = require('node:path');
const { createServer } = require('node:http');
const { once } = require('node:events');
const { readFileSync, existsSync } = require('node:fs');
const { chromium } = require('playwright');
let url = process.env.LESSON_URL;
async function serveLesson() {
  const folder = '/trainers/lesson-practice/';
  const entry = folder + 'squares-parallels-7.html';
  const files = new Map([
    [entry, 'text/html; charset=utf-8'],
    [folder + 'orchard/nunito.woff', 'font/woff']
  ].map(([name, type]) => [name, {type, body: readFileSync(path.resolve(__dirname, '..' + name))}]));
  const server = createServer((req, res) => {
    const file = files.get(req.url.split('?')[0]);
    if (!file) return res.writeHead(404).end();
    res.writeHead(200, {'Content-Type': file.type}).end(file.body);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port + entry;
  return server;
}

// Independent expansion of each binomial. Include equivalent fractions, reversed
// factors, both decimal separators and two ways of entering integer powers.
const squares = [
  ['815 в', 'b^2', '6b', '9', [/b/, /b · 3/, /3 на себя/]],
  ['815 г', '100', '-20c', 'c²', [/10/, /10.*−c/, /−c/]],
  ['824 а', '81a²', '-72ba', '16b^2', [/−9/, /−9.*4/, /4b/]],
  ['824 б', '121x^2', '154xy', '49y²', [/−11x/, /−11.*−7/, /−7.*y/]],
  ['824 в', '0.64x²', '0,8bx', 'b^2/4', [/8 на 8/, /−0,5.*−0,8/, /−1\/2/]],
  ['824 г', '(16/9)p²', '−16pq', '36q²', [/−4\/3/, /6.*3/, /6q/]],
  ['824 д', '0,0064a²', '-8ab', '2500b²', [/8\/100/, /−50.*0,08/, /5².*10²/]],
  ['824 е', '1/4x²', '60yx', '3600y^2', [/−1\/2/, /−0,5.*−60/, /−60/]],
  ['827 а', 'x^4', '-10x²', '25', [/x²/, /−5/, /−5/]],
  ['827 б', '49', '-14y³', 'y^6', [/7/, /7.*−y³/, /y³ · y³/]],
  ['827 в', '4a²', '4ab^4', 'b⁸', [/2.*a/, /b⁴/, /4 на 2/]],
  ['827 г', '9p²', '-6q³p', 'q^6', [/−3p/, /−3/, /q³ · q³/]],
  ['828 а', 'a⁴', '-6a³', '9a²', [/a²/, /2 и 1/, /−3/]],
  ['828 б', 'x^6/4', '6x⁴', '36x²', [/1\/2/, /3 и 1/, /6x/]],
  ['828 в', 'c⁴', '−1.4c^5', '0,49c⁶', [/c²/, /−0,7/, /−0,7/]],
  ['828 г', '16y^6', '-4y⁵', 'y⁴/4', [/3/, /−0,5/, /−0,5/]],
  ['828 д', '(9/4)a¹⁰', '24a^7', '64a⁴', [/3\/2/, /5 и 2/, /8 на 8/]],
  ['828 е', '9/25b²', '-72b³', '3600b^4', [/0,6/, /−60/, /−60/]],
  ['С урока', 'a^8/49', '-4b²a⁴', '196b⁴', [/1\/7/, /14 и 7/, /−14/]]
];
const join = (...terms) => terms.map((t,i) => i && !/^[-−]/.test(t) ? '+' + t : t).join('');
const wrongSign = term => /^[-−]/.test(term) ? term.slice(1) : '-' + term;
// For choice steps verify the answer's actual label, not just the button index.
const proofs = [
  ['194', [
    [1, 'AC', 0, /AB/, /основание/i],
    [0, '∠BCA', 1, /B.*вершин/, /AC/],
    [2, '∠BCA', 0, /ACD/, /∠BAC/],
    [2, 'Равны накрест лежащие углы', 1, /180°/, /секущую AC/]
  ]],
  ['195', [
    [70, null, 40, /40°.*вершин/, /AB.*BC/],
    [35, null, 105, /вычти/i, /∠EAC/],
    [35, null, 110, /110°.*вершин/, /ADE/],
    [1, '∠AED и ∠EAC', 0, /AD.*DE/, /EA.*ED/],
    [0, 'Накрест лежащие углы равны', 1, /35°.*35°/, /35°/]
  ]]
];

let phase = 'open', hints = 0;
const errors = [];
const action = (page, name) => page.locator('[data-action="' + name + '"]:visible').first().click();
async function open(browser, width, {storage = true, search = '', mobile = false} = {}) {
  const page = await browser.newPage({
    viewport: {width, height: 820}, reducedMotion: 'reduce', isMobile: mobile, hasTouch: mobile
  });
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  if (!storage) await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {get(){throw new DOMException('Blocked', 'SecurityError')}});
  });
  const response = await page.goto(search ? new URL(search, url).href : url);
  if (response) assert(response.ok());
  await page.locator('#meta .badge').waitFor();
  await page.evaluate(() => document.fonts.ready);
  const home = page.locator('[data-mathexam-home-link]');
  const box = await home.boundingBox();
  assert(box && box.height >= 44 && box.x >= 0 && box.x + box.width <= width + 1, 'home link fits ' + width);
  await home.click({trial:true});
  return page;
}
async function fits(page) {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement, popup = document.querySelector('#modal[open]');
    return Math.max(root.scrollWidth - root.clientWidth, popup ? popup.scrollWidth - popup.clientWidth : 0);
  });
  assert(overflow <= 1, phase + ': horizontal overflow ' + overflow);
}
async function fill(page, ...values) {
  const fields = page.locator('.entry');
  assert.equal(await fields.count(), values.length, phase);
  for (const [i, value] of values.entries()) await fields.nth(i).fill(String(value));
}
async function expectMistake(page, pattern = /[а-яё]/i) {
  assert.equal(await page.locator('#continue').count(), 0, phase);
  const message = await page.locator('#notice').innerText();
  assert.match(message, pattern, phase);
  assert.doesNotMatch(message, /undefined|NaN|null/);
}
async function hint(page, pattern, diagram) {
  const button = page.locator('#hint');
  assert.equal(await button.getAttribute('aria-expanded'), 'false', phase);
  const before = diagram && await diagram.innerHTML();
  await button.click();
  assert.equal(await button.getAttribute('aria-expanded'), 'true');
  if (diagram) assert.notEqual(await diagram.innerHTML(), before, phase + ': geometry hint');
  const text = await page.locator('#clue').innerText();
  assert.match(text, pattern, phase + ': ' + text);
  assert.doesNotMatch(text, /undefined|NaN|null/);
  await fits(page);
  await button.click();
  assert.equal((await page.locator('#clue').textContent()).trim(), '');
  if (diagram) assert.equal(await diagram.innerHTML(), before);
  hints++;
}
async function progress(page, count, total) {
  assert.equal(await page.locator('#amount').textContent(), count + ' / ' + total, phase);
  await fits(page);
}
async function next(page, count, total = 21) {
  await progress(page, count, total);
  await page.locator('#continue').click();
}
async function algebra(page, guided, total = 21) {
  for (const [i,[id, a, b, c, clues]] of squares.entries()) {
    phase = id;
    const meta = await page.locator('#meta').textContent();
    assert(meta.includes(i === 18 ? 'Пример с урока' : id) && meta.includes('Пример ' + (i+1) + ' из 19'), meta);
    const fields = page.locator('.entry'), split = i < 8;
    assert.equal(await fields.count(), split ? 3 : 1);
    if (guided) {
      await hint(page, clues[0]);
      const wrong = wrongSign(b);
      // Keep only the middle term incorrect, then only the last term absent.
      if (split) await fill(page, a, wrong, c);
      else await fill(page, join(c, wrong, a));
      await page.locator('#check').click();
      await expectMistake(page, /знак среднего члена/i);
      await hint(page, clues[1]);
      if (split) await fill(page, a, b, '');
      else await fill(page, join(b, a));
      await hint(page, clues[2]);
      if (i === 1) {
        await page.locator('[data-action=mode][aria-pressed=false]').click();
        await fill(page, '100 - 20c');
        await page.reload();
        assert.equal(await fields.inputValue(), '100 - 20c');
        await page.locator('[data-action=mode][aria-pressed=false]').click();
        assert.deepEqual(await fields.evaluateAll(els => els.map(el => el.value)), [a,b,'']);
      }
    }
    if (split) await fill(page, a, b, c);
    else await fill(page, guided ? join(c,b,a) : join(a,b,c));
    await page.locator('#check').click();
    await next(page, i + 1, total);
  }
}
async function geometry(page, guided, total = 21) {
  for (const [k,[id,steps]] of proofs.entries()) {
    for (const [j,[correct, label, wrong, feedback, clue]] of steps.entries()) {
      phase = id + ' step ' + (j+1);
      assert((await page.locator('#meta').textContent()).includes('№ ' + id));
      assert.equal(await page.locator('#meta .muted').innerText(), 'Рис. ' + (113+k));
      assert.equal(await page.locator('.stepHead span').first().innerText(), 'Шаг ' + (j+1) + ' из ' + steps.length);
      const diagram = page.locator('#figure svg[role="img"]');
      const description = await diagram.getAttribute('aria-label');
      assert.match(description, k === 0 ? /ABCD с диагональю AC/ : /Треугольник ABC.*70°.*35°/);
      assert.doesNotMatch(description, /Доказано/);
      if (label) assert.equal((await page.locator('[data-choice="' + correct + '"]').innerText()).trim(), label);
      const answer = async n => {
        if (label) await page.locator('[data-choice="' + n + '"]').click();
        else { await fill(page,n); await page.locator('#check').click(); }
      };
      if (guided) {
        await answer(wrong);
        await expectMistake(page, feedback);
        await hint(page, clue, diagram);
      }
      await answer(correct);
      assert.notEqual(await diagram.getAttribute('aria-label'), description);
      if ((guided || total === 2) && id === '195' && j === 1) {
        await page.reload();
        assert.match(await diagram.getAttribute('aria-label'), /∠DAE = 35°/);
      }
    }
    assert.equal(await page.locator('.history li').count(), steps.length);
    assert.match(await page.locator('#figure svg').getAttribute('aria-label'),
      k === 0 ? /BC параллельна AD/ : /DE параллельна AC/);
    await next(page, total - proofs.length + k + 1, total);
  }
}
async function dialog(page, name, pattern) {
  await action(page, name);
  assert.match(await page.locator('#modal[open]').innerText(), pattern, name);
  await fits(page);
  await page.keyboard.press('Escape');
  await page.locator('#modal').waitFor({state:'hidden'});
}
async function edgeCases(browser) {
  phase = 'storage disabled, skipping, partial and malformed answers';
  const page = await open(browser, 390, {storage: false});
  assert.match(await page.locator('#storage').innerText(), /недоступна/i);
  await dialog(page, 'typing', /x\^2-8x\+16/);
  await dialog(page, 'reference', /Квадрат разности/);
  assert(await page.locator('#prev').isDisabled());
  await page.locator('#next').click();
  assert.match(await page.locator('#meta').textContent(), /815 г/);
  await page.locator('#prev').click();
  await page.locator('.entry').first().focus();
  for (const key of ['b','²','erase','²']) await page.locator('[data-key="' + key + '"]').click();
  assert.equal(await page.locator('.entry').first().inputValue(), 'b²');
  await fill(page, 'b²','3b','9');
  await page.locator('#check').click();
  await expectMistake(page, /удвой/i);
  await page.locator('[data-action=mode][data-full="1"]').click();
  for (const [attempt, warning] of [
    ['b²+9', /удвоенное/],
    ['b²+6b+9+0', /трёх/],
    ['b²+6b+9/0', /знаменатель/i],
    ['b²++6b+9', /знака/],
    ['b³+6b+9', /показатель/],
    ['b²+6x+9', /буквы/]
  ]) {
    await fill(page, attempt);
    await page.locator('#check').click();
    await expectMistake(page, warning);
  }
  await dialog(page, 'explain', /Как получились три слагаемых/);
  await fill(page,'9 + 6*b + b^2');
  await page.locator('.entry').press('Enter');
  await next(page, 1);
  await page.close();
}

async function completedReport(page, total, first, mistakes) {
  phase = 'results for ' + total + ' tasks';
  const modal = page.locator('#modal[open]');
  assert.match(await modal.innerText(), /Тренировка завершена/);
  const report = await modal.locator('#report').inputValue();
  assert(report.includes('Решено ' + total + ' из ' + total + '. С первой попытки без подсказки — ' + first + '.'), report);
  assert(report.includes('Ошибок при проверке — ' + mistakes + '.'), report);
  assert.doesNotMatch(report, /Осталось|undefined|NaN/);
  await fits(page);
  return report;
}
async function summary(page, guided) {
  const modal = page.locator('#modal[open]');
  const report = await completedReport(page, 21, guided ? 0 : 21, guided ? 28 : 0);
  if (guided) {
    assert.match(report, /Повторить.*815 в.*828 е.*С урока.*194.*195/);
    assert.match(await modal.locator('[data-action=retry]').innerText(), /\(21\)/);
    await action(page, 'retry');
    assert.equal(await page.locator('#amount').textContent(), '0 / 21');
  } else {
    assert.equal(await modal.locator('[data-action=retry]').count(), 0);
    await page.keyboard.press('Escape');
  }
}
async function reset(page) {
  await action(page, 'results');
  await action(page, 'reset');
  await action(page, 'confirm');
  await page.reload();
}
async function selectiveRetry(page) {
  phase = 'retry a single assisted example, then reset';
  await page.locator('#prev').click();
  await page.locator('#prev').click();
  await action(page, 'again');
  await page.locator('#hint').click();
  await fill(page, 'a⁸/49 - 4a⁴b² + 196b⁴');
  await page.locator('#check').click();
  await next(page, 21);
  assert.match(await page.locator('#report').inputValue(), /Повторить — С урока\./);
  await action(page, 'retry');
  assert.match(await page.locator('#meta').textContent(), /Пример с урока/);
  assert.equal(await page.locator('#amount').textContent(), '20 / 21');
  assert.equal(await page.locator('.entry').inputValue(), '');
  await reset(page);
  assert.match(await page.locator('#meta').textContent(), /815 в/);
  assert.equal(await page.locator('#amount').textContent(), '0 / 21');
}

async function selectSubject(page, subject, count, total) {
  phase = 'switch to ' + (subject || 'full lesson');
  const search = subject ? '?subject=' + subject : '?';
  const link = page.locator('#subjects a[href="' + search + '"]');
  assert(await link.isVisible(), phase);
  await link.tap();
  await page.waitForURL(u => (u.searchParams.get('subject') || '') === subject);
  assert.equal(await link.getAttribute('aria-current'), 'page', phase);
  await progress(page, count, total);
}

async function subjects(browser) {
  phase = 'direct mobile link to 195, previous task, geometry plan';
  const page = await open(browser, 390, {search: '?subject=geometry&problem=195', mobile: true});
  const meta = page.locator('#meta');
  assert.equal(await page.locator('#subjects a').count(), 3);
  await progress(page, 0, 2);
  assert.match(await meta.textContent(), /№ 195.*Рис\. 114/);
  assert(await page.locator('#next').isDisabled());
  await page.locator('#prev').tap();
  const back = new URL(page.url());
  if (back.protocol !== 'file:') {
    assert.equal(back.searchParams.get('problem'), '194');
    await page.reload();
  }
  assert.match(await meta.textContent(), /№ 194.*Рис\. 113/);
  assert(await page.locator('#prev').isDisabled());
  await page.locator('#mobilePlan').tap();
  const chapters = page.locator('#modal[open] .chapterTitle');
  assert.equal(await chapters.count(), 2);
  assert.match(await chapters.first().innerText(), /№ 194/);
  assert.match(await chapters.last().innerText(), /№ 195/);
  await fits(page);
  await page.keyboard.press('Escape');

  // An algebra mistake must count in algebra and in the full lesson only.
  await selectSubject(page, 'algebra', 0, 19);
  assert(await page.locator('#prev').isDisabled());
  await page.locator('#mobilePlan').tap();
  assert.equal(await chapters.count(), 5);
  assert.doesNotMatch(await page.locator('#modal[open]').innerText(), /194|195/);
  await page.keyboard.press('Escape');
  await fill(page, 'b²', '-6b', '9');
  await page.locator('#check').click();
  await expectMistake(page, /знак среднего члена/i);
  await algebra(page, false, 19);
  const algebraReport = await completedReport(page, 19, 18, 1);
  assert.match(algebraReport, /Повторить.*815 в/);
  assert.doesNotMatch(algebraReport, /194|195/);
  await page.keyboard.press('Escape');
  assert(await page.locator('#next').isDisabled());

  await selectSubject(page, 'geometry', 0, 2);
  await geometry(page, false, 2);
  const geometryReport = await completedReport(page, 2, 2, 0);
  assert.match(geometryReport, /^Геометрия · Атанасян № 194 и 195 · Параллельные прямые · 7 класс/);
  assert.match(geometryReport, /Задача № 194 — 1 из 1\nЗадача № 195 — 1 из 1/);
  assert.doesNotMatch(geometryReport, /815|824|827|828|С урока|Повторить/);
  assert.equal(await page.locator('#modal .stats .line').count(), 2);
  assert.equal(await page.locator('#modal [data-action=retry]').count(), 0);
  await page.keyboard.press('Escape');
  await selectSubject(page, '', 21, 21);
  await action(page, 'results');
  assert.match(await completedReport(page, 21, 20, 1), /815.*194.*195/s);
  await page.keyboard.press('Escape');

  // Reset one subject at a time. Preserve completed tasks and unfinished proof steps.
  await selectSubject(page, 'geometry', 2, 2);
  await reset(page);
  await progress(page, 0, 2);
  assert.match(await meta.textContent(), /№ 194/);
  await page.locator('[data-choice="1"]').tap();
  await selectSubject(page, '', 19, 21);
  await selectSubject(page, 'algebra', 19, 19);
  await action(page, 'results');
  assert.equal(await completedReport(page, 19, 18, 1), algebraReport);
  await page.keyboard.press('Escape');
  await reset(page);
  await progress(page, 0, 19);

  // Continue in the full lesson, then restore the new step and draft in subject views.
  await selectSubject(page, '', 0, 21);
  await fill(page, 'b²', '6b', '');
  await page.locator('#mobilePlan').tap();
  await chapters.filter({hasText: '№ 194'}).tap();
  assert.match(await page.locator('.stepHead').innerText(), /Шаг 2 из 4/);
  await page.locator('[data-choice="0"]').tap();
  await selectSubject(page, 'geometry', 0, 2);
  assert.match(await meta.textContent(), /№ 194/);
  assert.match(await page.locator('.stepHead').innerText(), /Шаг 3 из 4/);
  await selectSubject(page, 'algebra', 0, 19);
  assert.deepEqual(await page.locator('.entry').evaluateAll(els => els.map(el => el.value)), ['b²','6b','']);
  await page.close();
}

async function keyboardDraft(page) {
  phase = 'edit immediately after an Enter diagnosis';
  await fill(page, 'b²', '-6b', '9');
  const fields = page.locator('.entry');
  await fields.nth(2).press('Enter');
  await expectMistake(page, /знак среднего члена/i);
  // After a warning the trainer may focus the incorrect slot. The next
  // keystroke must always update the field whose contents changed.
  await page.keyboard.press('9');
  const drafts = () => fields.evaluateAll(els => els.map(el => el.value));
  const edited = await drafts();
  assert.notDeepEqual(edited, ['b²', '-6b', '9']);
  await page.reload();
  assert.deepEqual(await drafts(), edited);
}

async function run() {
  const executablePath = process.env.BROWSER_EXECUTABLE_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({executablePath});
  let server;
  try {
    if (!url) server = await serveLesson();
    const page = await open(browser, 320);
    assert.match(await page.locator('meta[name=robots]').getAttribute('content'), /noindex/i);
    await algebra(page, true);
    await dialog(page, 'reference', /накрест лежащие углы/);
    await geometry(page, true);
    await summary(page, true);
    assert.equal(hints, 66);
    await page.setViewportSize({width:1280, height:890});
    await algebra(page, false);
    await geometry(page, false);
    await summary(page, false);
    await selectiveRetry(page);
    await keyboardDraft(page);
    await edgeCases(browser);
    await subjects(browser);
    assert.deepEqual(errors, []);
    console.log('SQUARES_PARALLELS_7_OK: 19 expansions, 9 proof steps, 66 hints, 320/390/1280 px, reload, retry, subject links and shared progress');
  } finally {
    server?.close();
    await browser.close();
  }
}

run().catch(error => {
  console.error('SQUARES_PARALLELS_7_FAILED', phase, error, errors);
  process.exitCode = 1;
});
