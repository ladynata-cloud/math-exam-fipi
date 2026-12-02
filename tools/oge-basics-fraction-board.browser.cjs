'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { readFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const { extname, join, resolve, sep } = require('node:path');
const { setTimeout: wait } = require('node:timers/promises');
const { chromium } = require('playwright');

const ROOT = resolve(__dirname, '..');
const PUBLIC = '/trainers/oge-basics/fraction-common-denominator.html';
const TRAINER = '/trainers/fraction-common-denominator-board.html';
const ID = 'fraction-common-denominator';

async function listen(server) {
  await new Promise((done, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', done);
  });
  return server.address().port;
}

async function serve(request, response) {
  const url = new URL(request.url, 'http://localhost');
  const file = resolve(ROOT, '.' + url.pathname);
  if (!file.startsWith(ROOT + sep)) return response.writeHead(404).end();
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
    '.css': 'text/css', '.svg': 'image/svg+xml' };
  try {
    const content = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    response.writeHead(404).end();
  }
}

async function client(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 1360, height: 940 } });
  await context.addInitScript(({ id, trainer }) => {
    if (window === top) {
      window.fractionStates = [];
      addEventListener('message', event => {
        if (event.source === document.querySelector('#trainerFrame')?.contentWindow &&
            event.data?.type === 'mathexam:trainer-state' && event.data.trainerId === id) {
          window.fractionStates.push(event.data.state);
        }
      });
    }
    if (location.pathname === trainer) {
      window.fractionStorageCalls = [];
      for (const method of ['getItem', 'setItem', 'removeItem', 'clear']) {
        const original = Storage.prototype[method];
        Storage.prototype[method] = function (...args) {
          window.fractionStorageCalls.push(method);
          return original.apply(this, args);
        };
      }
    }
  }, { id: ID, trainer: TRAINER });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  return page;
}

const frame = page => page.frameLocator('#trainerFrame');
const state = page => page.evaluate(() => window.fractionStates.at(-1));

async function connected(page) {
  await page.locator('#mirrorStatus[data-mirror-status="connected"]').waitFor();
  await frame(page).locator('#fg-select').waitFor();
}

async function createRoom(teacher, student) {
  await teacher.locator('#openShare').click();
  await teacher.locator('#createRoom').click();
  await teacher.waitForFunction(() => document.querySelector('#shareStatus').textContent === 'подключено');
  const link = await teacher.locator('#studentLink').inputValue();
  await teacher.locator('#sharePanel [data-close-panel]').click();
  await student.goto(link);
  await teacher.waitForFunction(() => shared.participants.some(p =>
    p.role === 'student' && (p.connected === true || p.onlineCount > 0)));
  return link;
}

async function chooseTrainer(teacher, student, manual = false) {
  await teacher.locator('#chooseTrainer').click();
  if (manual) {
    if (!await teacher.locator('#manualTrainerEntry').evaluate(entry => entry.open)) {
      await teacher.locator('#manualTrainerEntry summary').click();
    }
    await teacher.locator('#trainerUrl').fill(PUBLIC + '?board=1');
    await teacher.locator('#openTrainer').click();
  } else {
    await teacher.locator('#pickerSearch').fill('общий знаменатель');
    await teacher.locator('#pickerResults .picker-item').filter({ hasText: 'дополнительные множители' }).click();
  }
  await Promise.all([connected(teacher), connected(student)]);
  assert.equal(await frame(teacher).locator('h1').innerText(), 'Общий знаменатель');
  assert.equal(await frame(student).locator('h1').innerText(), 'Общий знаменатель');
  assert.equal(new URL(await teacher.locator('#trainerFrame').evaluate(el => el.src)).pathname, TRAINER);
}

async function handoff(teacher, student, studentWrites) {
  await teacher.locator('#boardControlToggle').click();
  await student.waitForFunction(expected => document.body.classList.contains('control-owner') === expected, studentWrites);
  await teacher.waitForFunction(expected => document.body.classList.contains('control-owner') !== expected, studentWrites);
  assert.equal(await student.locator('#trainerFrame').evaluate(el => el.inert), !studentWrites);
  assert.equal(await teacher.locator('#trainerFrame').evaluate(el => el.inert), studentWrites);
}

function view() {
  const panel = document.querySelector('#fraction-guided');
  return {
    content: panel.innerText,
    inputs: [...panel.querySelectorAll('input,select')].map(el => [el.id, el.value]),
    pressed: [...panel.querySelectorAll('[aria-pressed]')].map(el => el.getAttribute('aria-pressed')),
    help: panel.querySelector('#fg-help')?.getAttribute('aria-expanded')
  };
}

async function mirrored(writer, reader) {
  const expected = await writer.frames().find(item => item.url().includes(TRAINER)).evaluate(view);
  const child = reader.frames().find(item => item.url().includes(TRAINER));
  for (let attempt = 0; attempt < 80; attempt++) {
    if (JSON.stringify(await child.evaluate(view)) === JSON.stringify(expected)) return;
    await wait(100);
  }
  assert.deepEqual(await child.evaluate(view), expected);
}

async function run(browser, origin, socketOrigin) {
  const errors = [];
  const direct = await browser.newPage();
  await direct.goto(origin + TRAINER);
  const home = direct.locator('#mathexam-home-navigation a');
  await home.waitFor({timeout: 4000});
  assert.equal(await home.getAttribute('href'), '/');
  await direct.close();
  const teacher = await client(browser, errors);
  const student = await client(browser, errors);
  await teacher.goto(origin + '/trainers/trainer-board.html?server=' + encodeURIComponent(socketOrigin));
  const firstRoom = await createRoom(teacher, student);
  await chooseTrainer(teacher, student);
  await mirrored(teacher, student);
  const f = page => frame(page);
  assert.equal(await f(student).locator('#mathexam-home-navigation').count(), 0, 'the board keeps its own navigation');
  const check = page => f(page).locator('#fg-check').click();
  const fill = (page, field, answer) => f(page).locator('#fg-' + field).fill(String(answer));
  const click = (page, selector) => f(page).locator(selector).click();
  const step = (page, label) => f(page).getByRole('heading', { name: label }).waitFor();

  const layout = await f(teacher).locator('.fg-expression .fg-frac').evaluateAll(fractions =>
    fractions.map(fraction => {
      const numerator = fraction.firstElementChild;
      return getComputedStyle(numerator).borderBottomStyle === 'solid' &&
        numerator.getBoundingClientRect().bottom <= fraction.lastElementChild.getBoundingClientRect().top;
    }));
  assert.deepEqual(layout, [true, true], 'both fractions have a horizontal bar');

  // Example 7 covers a missing prime, a changed common denominator and reduction.
  await f(teacher).locator('#fg-select').selectOption('6');
  await mirrored(teacher, student);
  await click(teacher, '#fg-help');
  await click(teacher, '[data-prime="2"]');
  await mirrored(teacher, student);
  assert.match(await f(student).locator('#fg-feedback').innerText(), /105 не делится/);
  await click(teacher, '[data-prime="7"]');
  await fill(teacher, 'quot', 15);
  await mirrored(teacher, student);
  assert.equal(await f(student).locator('#fg-quot').inputValue(), '15');
  await student.reload();
  await connected(student);
  await mirrored(teacher, student);
  const teacherMessages = await teacher.evaluate(() => window.fractionStates.length);
  await handoff(teacher, student, true);
  await check(student);
  await mirrored(student, teacher);
  for (const [divisor, quotient] of [[3, 5], [5, 1], [7, 6], [3, 2], [2, 1]]) {
    await click(student, `[data-prime="${divisor}"]`);
    await fill(student, 'quot', quotient);
    await mirrored(student, teacher);
    await check(student);
    await mirrored(student, teacher);
  }
  assert.equal(await teacher.evaluate(() => window.fractionStates.length), teacherMessages, 'observer does not echo updates');
  await step(teacher, 'Найди одинаковые множители');
  for (let i = 0; i < 2; i++) {
    await click(student, `[data-pair-side="0"][data-pair-index="${i}"]`);
    await mirrored(student, teacher);
    await click(student, `[data-pair-side="1"][data-pair-index="${i}"]`);
    await mirrored(student, teacher);
  }
  await check(student);
  await step(teacher, 'Собери НОК');
  await click(student, '[data-chip="2"]');
  await fill(student, 'lcm', 210);
  await mirrored(student, teacher);
  await handoff(teacher, student, false);

  // Disconnect the existing transport, leave the iframe alive, then resume.
  await student.context().setOffline(true);
  await student.evaluate(() => shared.socket.io.engine.close());
  await student.waitForFunction(() => !shared.connected);
  await check(teacher);
  await fill(teacher, 'm', 2);
  await fill(teacher, 'k', 5);
  await teacher.waitForFunction(() => window.fractionStates.at(-1)?.draft.k === '5');
  await student.context().setOffline(false);
  await connected(student);
  await mirrored(teacher, student);
  for (const [label, fields] of [
    ['Приведи обе дроби к общему знаменателю', { u: 26, v: 85 }],
    ['Сложи числители', { n: 111 }],
    ['Сократи результат', { rn: 37, rd: 70 }]
  ]) {
    await check(teacher);
    await step(student, label);
    for (const [field, value] of Object.entries(fields)) await fill(teacher, field, value);
    await mirrored(teacher, student);
  }
  await check(teacher);
  await step(student, 'Пример решён!');
  await mirrored(teacher, student);
  assert.equal((await state(teacher)).stage, 'finish');
  await student.setViewportSize({ width: 390, height: 760 });
  const fits = await f(student).locator('html').evaluate(el => el.scrollWidth <= el.clientWidth + 1);
  assert.equal(fits, true, 'trainer fits a mobile board pane');
  assert.deepEqual(await f(student).locator('html').evaluate(() => window.fractionStorageCalls), []);

  const late = await client(browser, errors);
  await late.goto(firstRoom);
  await connected(late);
  await mirrored(teacher, late);

  // Open the same trainer in a second room using the same teacher browser.
  const anotherStudent = await client(browser, errors);
  assert.notEqual(await createRoom(teacher, anotherStudent), firstRoom);
  await chooseTrainer(teacher, anotherStudent, true);
  await mirrored(teacher, anotherStudent);
  assert.match(await f(anotherStudent).locator('.fg-count').innerText(), /^Пример 1 из 12 · решено 0$/);
  assert.equal(await f(anotherStudent).locator('.fg-column tr').count(), 2);
  await click(teacher, '[data-prime="2"]');
  await fill(teacher, 'quot', 8);
  await mirrored(teacher, anotherStudent);
  await step(late, 'Пример решён!');
  assert.match(await f(late).locator('.fg-count').innerText(), /^Пример 7 из 12 · решено 1$/);
  assert.deepEqual(await f(teacher).locator('html').evaluate(() => window.fractionStorageCalls), []);
  assert.deepEqual(errors, []);
  console.log('FRACTION_COMMON_BOARD_OK: catalogue and original link, fraction bars, all steps, drafts and feedback, control, reload and reconnect, late join, room isolation');
}

(async () => {
  const web = createServer(serve);
  let board, browser;
  try {
    const origin = 'http://127.0.0.1:' + await listen(web);
    const portProbe = createServer();
    const port = await listen(portProbe);
    await new Promise(done => portProbe.close(done));
    const socketOrigin = 'http://127.0.0.1:' + port;
    const env = { HOST: '127.0.0.1', PORT: String(port), CORS_ALLOWED_ORIGINS: origin, NODE_ENV: 'test' };
    board = spawn(process.execPath, ['index.js'], { cwd: join(ROOT, 'board-server'), env, stdio: 'inherit' });
    for (let attempt = 0; ; attempt++) {
      const response = await fetch(socketOrigin + '/health', { signal: AbortSignal.timeout(1000) }).catch(() => null);
      if (response?.ok) break;
      if (attempt === 50 || board.exitCode !== null) throw new Error('Local board server failed to start');
      await wait(100);
    }
    browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE, headless: true });
    await run(browser, origin, socketOrigin);
  } finally {
    await browser?.close();
    board?.kill('SIGTERM');
    await new Promise(done => web.close(done));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
