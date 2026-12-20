'use strict';
// node tools/skobki-7-board.browser.cjs
// MATHEXAM_PUBLISHED_SMOKE=1 node tools/skobki-7-board.browser.cjs --published
// Use a new anonymous room only. Never print invitations, room IDs or tokens.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { withLocalBoard, connected } = require('./profile-added-board.browser.cjs');

const trainer = '/trainers/skobki-7.html';
const key = 'mathexam:skobki-7:v1';
const marker = 'SKOBKI_PRIVATE_';
const published = process.argv.includes('--published');
const errors = [];
let phase = 'start';

async function participant(browser, site, service, role, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(published ? 30000 : 12000);
  page.on('pageerror', e => errors.push(role + ': ' + e.message));
  page.on('console', message => {
    if (message.text() === 'SKOBKI_PRIVATE_ACCESS') errors.push(role + ' accessed personal progress in the board');
  });
  await page.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    if (![site, service].includes(url.origin) || /^\/api\/(learning|progress)\//.test(url.pathname)) return route.abort();
    if (url.href.includes(marker) || req.postData()?.includes(marker)) errors.push(role + ' leaked a private draft over HTTP');
    return route.continue();
  });
  page.on('websocket', socket => socket.on('framesent', frame => {
    if (String(frame.payload).includes(marker)) errors.push(role + ' leaked a private draft over WebSocket');
  }));
  await page.addInitScript(({ trainer, key }) => {
    if (window !== top && location.pathname === trainer) {
      for (const method of ['getItem', 'setItem', 'removeItem', 'clear']) {
        const original = Storage.prototype[method];
        Storage.prototype[method] = function (...args) {
          if (method === 'clear' || args[0] === key) console.error('SKOBKI_PRIVATE_ACCESS');
          return original.apply(this, args);
        };
      }
    }
    if (window !== top) return;
    // Compare the rendered mathematics, shuffled choices, feedback and draft
    // independently of the trainer's own state codec and the participants' widths.
    window.readExercise = () => {
      const game = document.querySelector('#trainerFrame')?.contentDocument?.querySelector('#game');
      if (!game?.textContent) return null;
      return {
        text: game.textContent.replace(/\s+/g, ' ').trim(),
        choices: Array.from(game.querySelectorAll('[data-act="opt"]'), el =>
          [el.textContent.trim(), el.getAttribute('aria-pressed'), el.className]),
        draft: game.querySelector('#answer')?.value ?? null
      };
    };
  }, { trainer, key });
  await page.goto(site + trainer);
  const link = page.locator('a#openBoard');
  await link.waitFor();
  const url = new URL(await link.getAttribute('href'), site + trainer);
  assert.equal(url.origin, site);
  assert.equal(url.pathname, '/trainers/trainer-board.html');
  assert.equal(url.searchParams.get('trainer'), trainer);
  if (!published) url.searchParams.set('server', service);
  // Produce a valid personal save in a different series from the shared lesson.
  await page.locator('[data-act="picker"]').click();
  await page.locator('[data-act="series"][data-arg="5"]').click();
  await page.locator('#answer').fill(marker + role);
  const before = await page.evaluate(k => localStorage.getItem(k), key);
  assert(before?.includes(marker + role));
  return { page, url, before, frame: page.frameLocator('#trainerFrame') };
}

async function ownership({ page }, active) {
  await page.waitForFunction(active => document.body.classList.contains('control-owner') === active &&
    document.querySelector('#trainerFrame').inert === !active, active);
}

async function match(writer, reader) {
  const expected = await writer.page.evaluate(() => window.readExercise());
  assert(expected && !JSON.stringify(expected).includes(marker));
  await reader.page.waitForFunction(e => JSON.stringify(window.readExercise()) === JSON.stringify(e), expected);
  assert.deepEqual(await writer.page.evaluate(() => window.readExercise()), expected);
  return expected;
}

async function run(browser, site, service) {
  phase = 'private drafts and board entry';
  const teacher = await participant(browser, site, service, 'teacher', 1440);
  const student = await participant(browser, site, service, 'student', 1040);
  const t = teacher.frame, s = student.frame;
  const check = '[data-act="check"]';
  phase = 'board picker and prepared mistake';
  await teacher.page.goto(teacher.url.href);
  await t.locator('.choice').first().waitFor();
  await teacher.page.locator('#chooseTrainer').click();
  await teacher.page.locator('#pickerSearch').fill('раскрываем скобки 7');
  await teacher.page.locator('#pickerResults .picker-item').filter({ hasText: 'Раскрываем скобки' })
    .locator('[data-mirror-capability="supported"]').waitFor();
  await teacher.page.locator('#pickerClose').click();
  await t.locator('[data-act="opt"][data-arg="0"]').click();
  await t.locator(check).click();
  await t.locator('[role="alert"]').waitFor();
  phase = 'new room with prepared work';
  await teacher.page.locator('#openShare').click();
  // Delay only the initial server confirmation. At real network latency the
  // teacher used to see a writable exercise before the prepared work came back.
  if (!published) await teacher.page.evaluate(async origin => {
    await loadSocketClient(origin);
    const connect = window.io;
    window.io = (...args) => {
      const socket = connect(...args), listen = socket.on.bind(socket);
      let waiting = true;
      socket.on = (event, handler) => {
        if (event !== 'room:state') return listen(event, handler);
        return listen(event, packet => {
          if (!waiting || !packet.state) return handler(packet);
          waiting = false;
          window.confirmPreparedExercise = () => handler(packet);
        });
      };
      return socket;
    };
  }, service);
  await teacher.page.locator('#continueRoom').click();
  await teacher.page.waitForFunction(() => document.querySelector('#studentLink').value.includes('role=student'));
  const invite = new URL(await teacher.page.locator('#studentLink').inputValue());
  assert.equal(invite.origin, site);
  assert.equal(invite.searchParams.get('server'), service);
  assert(!new URL(teacher.page.url()).searchParams.has('token'));
  if (await teacher.page.locator('#sharePanel').isVisible()) {
    await teacher.page.locator('#sharePanel [data-close-panel]').click();
  }
  if (!published) {
    await teacher.page.waitForFunction(() => !!window.confirmPreparedExercise);
    assert(await teacher.page.locator('#trainerFrame').evaluate(frame => frame.inert),
      'The first teacher edit must wait for the prepared state to be confirmed');
    await teacher.page.evaluate(() => window.confirmPreparedExercise());
  }
  await connected(teacher.page);
  await ownership(teacher, true);
  phase = 'prepare hint before student joins';
  await t.locator('[role="alert"]').waitFor();
  await t.locator('[data-act="hint"]').click();
  await t.locator('.hintbox').waitFor();
  phase = 'late join with mistake and hint';
  await student.page.goto(invite.href);
  await connected(student.page);
  await ownership(student, false);
  await match(teacher, student);
  await s.locator('.hintbox').waitFor();
  await s.locator('.choice.wrong').waitFor();
  await t.locator('.hintbox [data-act="more"]').click();
  await t.locator('.tutorhead').filter({ hasText: 'Шаг 1 из 2' }).waitFor();
  await match(teacher, student);

  phase = 'student corrects the answer and starts the next question';
  await teacher.page.locator('#boardControlToggle').click();
  await Promise.all([ownership(teacher, false), ownership(student, true)]);
  await s.locator('[data-act="mini"]').filter({ hasText: /^3x·2$/ }).click();
  await s.locator('.tutorhead').filter({ hasText: 'Шаг 2 из 2' }).waitFor();
  await match(student, teacher);
  await s.locator('[data-act="opt"][data-arg="1"]').click();
  await match(student, teacher);
  await s.locator(check).click();
  await s.locator('.note.good').waitFor();
  await match(student, teacher);
  await s.locator(check).click();
  await s.locator('.stageindex').filter({ hasText: 'Шаг 1 из 4' }).waitFor();
  await match(student, teacher);
  await s.locator('.tile').filter({ hasText: /^2a$/ }).click();
  await s.locator(check).click();
  await s.locator('.stageindex').filter({ hasText: 'Шаг 2 из 4' }).waitFor();
  await match(student, teacher);

  phase = 'random series and student draft';
  await s.locator('[data-act="picker"]').click();
  await s.locator('[data-act="series"][data-arg="5"]').click();
  await s.locator('#answer').waitFor();
  assert.equal((await match(student, teacher)).draft, '');
  await s.locator('#answer').fill('12x²+');
  assert.equal((await match(student, teacher)).draft, '12x²+');
  // Return control in the same event loop turn as the last keystroke, before
  // the SDK debounce could deliver the final draft on its own.
  await student.page.evaluate(() => {
    const doc = document.querySelector('#trainerFrame').contentDocument;
    doc.querySelector('[data-act="key"][data-arg="7"]').click();
    document.querySelector('#releaseControl').click();
  });
  await Promise.all([ownership(teacher, true), ownership(student, false)]);
  assert.equal((await match(teacher, student)).draft, '12x²+7');
  await t.locator('[data-act="key"][data-arg="8"]').click();
  const draft = await match(teacher, student);
  assert.equal(draft.draft, '12x²+78');
  phase = 'wire limits, invalid algebra and blocked viewer input';
  await t.locator('#answer').fill('12x²+78>~<');
  assert.equal((await match(teacher, student)).draft, '12x²+78>~<');
  await s.locator('#answer').evaluate(field => {
    field.value = '999';
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  assert.equal(await s.locator('#answer').inputValue(), '12x²+78>~<');
  await t.locator('#answer').fill(draft.draft);
  await match(teacher, student);
  assert(await t.locator('#game').evaluate(() => {
    const { getState, validateState } = window.SkobkiBoard;
    const valid = getState();
    const invalid = [
      { ...valid, journal: [] }, { ...valid, seed: -1 }, { ...valid, panel: ['report', 'today'] },
      { ...valid, ops: [['shareReport', '']] }, { ...valid, ops: [['series', '39']] },
      { ...valid, ops: [['series', '5'], ['input', 'x'.repeat(81)]] },
      { ...valid, ops: Array(1801).fill(['go', '1']) }
    ];
    return validateState(valid) && invalid.every(s => !validateState(s)) &&
      JSON.stringify(valid) === JSON.stringify(getState());
  }));
  phase = 'reload and personal progress isolation';
  await student.page.reload();
  await connected(student.page);
  await ownership(student, false);
  assert.deepEqual(await match(teacher, student), draft);
  for (const { page, before } of [teacher, student]) {
    assert.equal(await page.evaluate(k => localStorage.getItem(k), key), before);
  }
  assert.deepEqual(errors, []);
  console.log('SKOBKI_7_BOARD_OK', published ? 'published' : 'local');
}

async function main() {
  if (process.env.CHROMIUM_PATH) process.env.CHROMIUM_EXECUTABLE_PATH = process.env.CHROMIUM_PATH;
  if (!published) return withLocalBoard(run);
  assert.equal(process.env.MATHEXAM_PUBLISHED_SMOKE, '1');
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || process.env.BROWSER_EXECUTABLE_PATH
  });
  try {
    await run(browser, 'https://mathexam.space', 'https://mathexam-board-ladynata.msk1.amvera.tech');
  } finally { await browser.close(); }
}

main().catch(error => {
  console.error('SKOBKI_7_BOARD_FAILED:', phase, published ? error.name : String(error.stack || error).replace(/https?:\/\/\S+/g, '[URL]'));
  process.exitCode = 1;
});
