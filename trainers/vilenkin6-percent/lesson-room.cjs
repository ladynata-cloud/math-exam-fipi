'use strict';
// Default: local static site and local Socket.IO. PERCENT_LIVE=1 explicitly
// requests a fresh public board using the site's configured default server.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const live = process.env.PERCENT_LIVE === '1';
const lesson = '/trainers/vilenkin6-percent/index.html?lesson=chocolate';
const board = '/trainers/trainer-board.html';
const tile = '.tile[aria-pressed]';
const selected = '.tile[aria-pressed="true"]';
let site, backend, browser, stage = 'setup', pageErrors = 0;

async function listen(server) {
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  return server.address().port;
}

async function localServers() {
  const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' };
  site = http.createServer((req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      let file = path.resolve(root, '.' + pathname);
      if (!file.startsWith(root + path.sep)) throw Error();
      if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      const type = types[path.extname(file)];
      if (!type) throw Error();
      res.setHeader('Content-Type', type + '; charset=utf-8');
      res.end(fs.readFileSync(file));
    } catch {
      res.writeHead(404).end();
    }
  });
  const origin = 'http://127.0.0.1:' + await listen(site);
  const probe = net.createServer();
  const port = await listen(probe);
  await new Promise(resolve => probe.close(resolve));
  const env = { ...process.env, HOST: '127.0.0.1', PORT: String(port) };
  for (const key of ['TRAINER_REGISTRY_PATH', 'PROGRESS_STORE_PATH', 'PROGRESS_PERSISTENCE_CONFIRMED']) delete env[key];
  backend = spawn(process.execPath, ['index.js'], { cwd: path.join(root, 'board-server'), env, stdio: 'ignore' });
  const server = 'http://127.0.0.1:' + port;
  for (let i = 0; i < 150 && backend.exitCode === null; i++) {
    try {
      if ((await fetch(server + '/health', { signal: AbortSignal.timeout(1000) })).ok) return { origin, server };
    } catch {}
    await delay(100);
  }
  throw Error('Local board did not start');
}

async function ready(page, writable) {
  await page.waitForFunction(write => {
    const iframe = document.getElementById('trainerFrame');
    return document.querySelector('#mirrorStatus')?.dataset.mirrorStatus === 'connected' &&
      iframe?.inert === !write && typeof iframe.contentWindow?.getBoardTrainerState === 'function' &&
      typeof iframe.contentWindow?.applyBoardTrainerState === 'function' &&
      iframe.contentDocument.querySelector('#lesson-prompt')?.textContent.trim();
  }, writable);
  return page.locator('#trainerFrame').elementHandle().then(h => h.contentFrame());
}

const state = frame => frame.evaluate(() => getBoardTrainerState());
const visible = frame => frame.evaluate(() => ({
  prompt: document.querySelector('#lesson-prompt').innerText,
  task: document.querySelector('#lesson-task').value,
  message: document.querySelector('#lesson-message')?.innerText,
  answer: document.querySelector('#lesson-answer')?.value,
  notes: document.querySelector('#lesson-notes').value,
  tiles: Array.from(document.querySelectorAll('.tile[aria-pressed]'), t => t.getAttribute('aria-pressed')),
  text: document.querySelector('main')?.innerText
}));

async function same(from, to) {
  const expected = await state(from);
  await to.waitForFunction(s => JSON.stringify(getBoardTrainerState()) === JSON.stringify(s), expected);
  assert.deepEqual(await visible(to), await visible(from));
}

async function change(label, from, to, run) {
  stage = label;
  const before = JSON.stringify(await state(from));
  await run();
  await from.waitForFunction(previous => JSON.stringify(getBoardTrainerState()) !== previous, before);
  await same(from, to);
}

const strokes = page => page.evaluate(() => publicSnapshot().pages[0].strokes.map(({ createdAt, ...data }) => data));
async function ink(student, teacher) {
  stage = 'student handwriting';
  const canvas = student.locator('#canvas');
  await canvas.scrollIntoViewIfNeeded();
  const { x, y } = await canvas.boundingBox();
  await student.mouse.move(x + 70, y + 80);
  await student.mouse.down();
  await student.mouse.move(x + 190, y + 120, { steps: 8 });
  await student.mouse.up();
  await teacher.waitForFunction(() => publicSnapshot().pages[0].strokes.length > 0);
  assert.deepEqual(await strokes(teacher), await strokes(student));
}

async function run() {
  const { origin, server } = live ? { origin: 'https://mathexam.space' } : await localServers();
  const url = new URL(board, origin);
  if (server) url.searchParams.set('server', server);
  url.searchParams.set('trainer', lesson);
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
  const open = async () => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 930 } });
    const page = await context.newPage();
    page.setDefaultTimeout(live ? 35000 : 15000);
    page.on('pageerror', () => pageErrors++);
    return page;
  };
  const teacher = await open(), student = await open();
  stage = 'load lesson';
  await teacher.goto(url.href, { waitUntil: 'domcontentloaded' });
  await teacher.frameLocator('#trainerFrame').locator(tile).first().waitFor({ state: 'visible' });
  stage = 'create shared session';
  await teacher.locator('#openShare').click();
  await teacher.locator('#createRoom').click();
  await teacher.waitForFunction(() => document.querySelector('#studentLink').value.includes('room='));
  const invite = new URL(await teacher.locator('#studentLink').inputValue());
  assert(invite.origin === origin && invite.pathname === board && invite.searchParams.get('role') === 'student');
  assert(live ? new URL(invite.searchParams.get('server')).protocol === 'https:' : invite.searchParams.get('server') === server);
  await teacher.keyboard.press('Escape');
  stage = 'student joins';
  await student.goto(invite.href, { waitUntil: 'domcontentloaded' });
  const a = await ready(teacher, true);
  let b = await ready(student, false);
  await same(a, b);
  assert.equal(await a.locator(tile).count(), 100);
  assert.equal(await b.locator(selected).count(), 0);

  const show = (label, run) => change(label, a, b, run);
  const solve = (label, run) => change(label, b, a, run);
  const check = frame => frame.locator('#lesson-check').click();
  const pick = n => a.locator(tile).nth(n).click();
  const first = await a.locator('#lesson-task').inputValue();
  await show('one piece', () => pick(0));
  assert.equal(await b.locator(selected).count(), 1);
  await show('extra piece', () => pick(1));
  await show('wrong selection', () => check(a));
  const wrong = await visible(b);
  assert(wrong.message.trim());
  await show('hint', () => a.locator('#lesson-hint').click());
  assert.notEqual((await visible(b)).text, wrong.text);
  await show('remove extra piece', () => pick(1));
  assert.equal(await b.locator(selected).count(), 1);
  await show('check one piece', () => check(a));
  assert.notEqual((await visible(b)).message, wrong.message);
  await show('next task', () => a.locator('#lesson-next').click());
  assert.notEqual(await b.locator('#lesson-task').inputValue(), first);
  assert.equal(await b.locator(selected).count(), 0);
  await show('ten pieces', async () => { for (let i = 0; i < 10; i++) await pick(i); });
  assert.equal(await b.locator(selected).count(), 10);
  await show('check ten pieces', () => check(a));
  await show('textbook 47', () => a.locator('#lesson-task').selectOption('book47'));
  assert.equal(await b.locator('#lesson-task').inputValue(), 'book47');
  await show('draft', () => a.locator('#lesson-answer').fill('3,'));
  assert.equal(await b.locator('#lesson-answer').inputValue(), '3,');
  stage = 'pass control to student';
  await teacher.locator('#boardControlToggle').click();
  await Promise.all([ready(teacher, false), ready(student, true)]);
  await same(a, b);
  await solve('student first answer', () => b.locator('#lesson-answer').fill('3,4'));
  await solve('check first step', () => check(b));
  await solve('student final answer', () => b.locator('#lesson-answer').fill('85'));
  await solve('check final answer', () => check(b));
  assert.match((await visible(a)).message, /верно|правильно|готово|решен[ао]|решён|отлично|получилось/i);
  const note = '340 : 100 = 3,4';
  await solve('shared note', () => b.locator('#lesson-notes').fill(note));
  assert.equal(await a.locator('#lesson-notes').inputValue(), note);
  await solve('percentage with a proportion', () => b.locator('#lesson-task').selectOption('cocoa'));
  await solve('choose the whole', () => b.locator('.alternatives button').nth(1).click());
  await solve('check whole', () => check(b));
  for (const i of [1, 0, 3, 2]) {
    await solve('build proportion', () => b.locator('.pieces [data-value="'+i+'"]').click());
  }
  await solve('check proportion', () => check(b));
  await solve('result in grams', () => b.locator('#lesson-answer').fill('63'));
  await solve('accept result', () => check(b));
  assert.equal((await state(a)).work.cocoa.done.length, 3);
  await solve('return to field problem', () => b.locator('#lesson-task').selectOption('book47'));
  await ink(student, teacher);
  stage = 'return control';
  await student.locator('#releaseControl').click();
  await Promise.all([ready(teacher, true), ready(student, false)]);
  const before = await state(a), marks = await strokes(teacher);
  stage = 'restore after student reload';
  await student.reload({ waitUntil: 'domcontentloaded' });
  b = await ready(student, false);
  await same(a, b);
  assert.deepEqual(await state(b), before);
  assert.deepEqual(await strokes(student), marks);
  assert.equal(await b.locator('#lesson-notes').inputValue(), note);
  assert.equal(pageErrors, 0);
  console.log('PERCENT_LESSON_PAIR_OK', live ? 'live' : 'local', 'tiles, hint, book47, draft, control, notes, ink, reload');
}

run().finally(async () => {
  if (browser) await browser.close();
  if (backend) backend.kill();
  if (site) await new Promise(resolve => site.close(resolve));
}).catch(error => {
  // Never print Playwright call logs, page URLs or any invitation material.
  const line = error.stack?.match(/lesson-room\.cjs:(\d+)/)?.[1] || '?';
  console.error('PERCENT_LESSON_PAIR_FAILED', stage, 'line', line, error.name);
  process.exitCode = 1;
});
