'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const file = '/trainers/proportions-percent-route-6.html';
const storageKey = 'mathExam-percent-prop-v1';
const [manifestPath, pickerPath] = process.argv.slice(2);
const types = {'.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.json':'application/json'};

async function listen(server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server.address().port;
}

async function startBackend() {
  const probe = net.createServer();
  const port = await listen(probe);
  await new Promise(resolve => probe.close(resolve));
  const child = spawn(process.execPath, ['index.js'], {
    cwd:path.join(root, 'board-server'),
    env:{HOST:'127.0.0.1', PORT:String(port), TRAINER_REGISTRY_PATH:manifestPath},
    stdio:['ignore', 'ignore', 'pipe']
  });
  let errorLog = '';
  child.stderr.on('data', chunk => { errorLog += chunk; });
  const origin = 'http://127.0.0.1:' + port;
  try {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      if (child.exitCode !== null) break;
      try {
        if ((await fetch(origin + '/health')).ok) return {child, origin};
      } catch {}
      await delay(50);
    }
    throw new Error('Local board server did not start. ' + errorLog);
  } catch (error) {
    child.kill();
    throw error;
  }
}

async function openRoom(page, student, site, backend) {
  const board = new URL('/trainers/trainer-board.html', site);
  board.searchParams.set('server', backend);
  board.searchParams.set('trainer', file);
  await page.goto(board.href);
  await page.locator('#openShare').click();
  await page.locator('#createRoom').click();
  await page.waitForFunction(() => document.querySelector('#studentLink').value.includes('room='));
  const studentURL = await page.locator('#studentLink').inputValue();
  await page.keyboard.press('Escape');
  if (student) await student.goto(studentURL);
  return studentURL;
}

async function routeFrame(page) {
  await page.waitForFunction(() => document.querySelector('#mirrorStatus')?.dataset.mirrorStatus === 'connected');
  const frame = page.frames().find(candidate => new URL(candidate.url()).pathname === file);
  assert(frame, 'the exact percent route is open');
  return frame;
}

async function same(writer, viewer) {
  const expected = await writer.evaluate(() => getBoardState());
  await viewer.waitForFunction(state => JSON.stringify(getBoardState()) === JSON.stringify(state), expected);
  const visible = frame => frame.evaluate(() => ({
    body:document.querySelector('#app').textContent,
    draft:document.querySelector('#answer')?.value,
    percent:document.querySelector('#pct-range')?.value
  }));
  assert.deepEqual(await visible(viewer), await visible(writer));
}

async function testLesson(site, backend, browser) {
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  const pageErrors = [];
  for (const context of contexts) {
    context.setDefaultTimeout(12000);
    await context.route('**/*', route => {
      const origin = new URL(route.request().url()).origin;
      return [site, backend].includes(origin) ? route.continue() : route.abort();
    });
    context.on('page', page => page.on('pageerror', error => pageErrors.push(error.message)));
  }

  const [teacher, student] = await Promise.all(contexts.map(context => context.newPage()));
  const solo = await contexts[0].newPage();
  const legacy = {view:'tasks', intro:3, task:1, step:1, completed:false, done:[0], hints:2};
  await solo.goto(site + file);
  await solo.evaluate(([key, value]) => localStorage.setItem(key, JSON.stringify(value)), [storageKey, legacy]);
  await solo.reload();
  await solo.locator('#answer').fill('3');
  await solo.locator('#ansform button').click();
  assert.match(await solo.locator('#app').innerText(), /ШАГ 3 ИЗ 3/i);
  const privateProgress = await solo.evaluate(key => localStorage.getItem(key), storageKey);
  await solo.reload();
  assert.match(await solo.locator('#app').innerText(), /ШАГ 3 ИЗ 3/i);

  const firstRoom = await openRoom(teacher, student, site, backend);
  const writer = await routeFrame(teacher);
  let viewer = await routeFrame(student);
  await same(writer, viewer);
  assert.equal(await viewer.locator('#pct-range').inputValue(), '14');
  assert.equal(await student.locator('#trainerFrame').evaluate(frame => frame.inert), true);

  await teacher.locator('#chooseTrainer').click();
  await teacher.locator('#pickerSearch').fill('Проценты и пропорции');
  const result = teacher.locator('#pickerResults button').filter({hasText:'Проценты и пропорции'}).filter({hasText:'Школа · математика · 6 класс'});
  assert.match(await result.innerText(), /Совместные действия/);
  await teacher.locator('#pickerClose').click();

  await writer.locator('[data-p="50"]').click();
  await same(writer, viewer);
  assert.equal(await viewer.locator('#hundred .cell.on').count(), 50);
  for (let page = 0; page < 4; page += 1) {
    await writer.locator('#next').click();
    await same(writer, viewer);
  }
  await writer.locator('#answer').fill('100');
  await writer.locator('#ansform button').click();
  await same(writer, viewer);
  assert.match(await viewer.locator('#feedback').innerText(), /Пока не получилось/);
  await writer.locator('#hint').click();
  await same(writer, viewer);
  assert.match(await viewer.locator('#feedback').innerText(), /240 \+ 120/);

  await teacher.locator('#boardControlToggle').click();
  await student.waitForFunction(() => !document.querySelector('#trainerFrame').inert);
  await viewer.locator('#answer').fill('360');
  await same(viewer, writer);
  assert.equal(await writer.locator('#answer').inputValue(), '360');
  await viewer.locator('#ansform button').click();
  await same(viewer, writer);
  assert.match(await writer.locator('#app').innerText(), /ШАГ 2 ИЗ 3/i);
  await student.locator('#releaseControl').click();
  await teacher.waitForFunction(() => !document.querySelector('#trainerFrame').inert);
  await student.reload();
  viewer = await routeFrame(student);
  await same(writer, viewer);

  // Values are calculated independently of the trainer. A choice is its visible
  // index for fraction/text options or the visible number for numeric options.
  const solutions = [
    ['360','2','3,6'], ['180','3','0,18'], ['10','12'], ['100','33'], ['48','12'], ['4500','300'],
    ['100','25',0,'4000','40'], ['100','15',1,'1800','18'], ['100','14',0,'7000','500'],
    ['100','12',1,'3600','300'], ['200','30',0,'3000','15'], ['25','10',1,'1000','40'],
    [0,'12000','120','680'], ['10','150','300','450','750']
  ];
  for (const [task, answers] of solutions.entries()) {
    if (task === 2 || task === 3) {
      const divisorInHundredths = task === 2 ? 60 : 15;
      const question = await viewer.locator('.active h3').innerText();
      assert.match(question, /наименьший из предложенных множителей/i);
      const options = (await viewer.locator('[data-choice]').allTextContents()).map(Number);
      const integerDivisors = options.filter(factor => (divisorInHundredths * factor) % 100 === 0);
      assert.equal(integerDivisors.length, 2);
      assert.equal(Math.min(...integerDivisors), Number(answers[0]));
      await writer.getByRole('button', {name:String(Math.max(...integerDivisors)), exact:true}).click();
      await same(writer, viewer);
      assert.match(await viewer.locator('#feedback').innerText(), /Пока не получилось/);
    }
    for (const answer of task === 0 ? answers.slice(1) : answers) {
      if (typeof answer === 'number') {
        await writer.locator('[data-choice]').nth(answer).click();
      } else if (await writer.locator('#answer').count()) {
        await writer.locator('#answer').fill(answer);
        await writer.locator('#ansform button').click();
      } else {
        await writer.getByRole('button', {name:answer, exact:true}).click();
      }
      await same(writer, viewer);
      assert.equal(await viewer.locator('#feedback.error').count(), 0);
    }
    assert.equal(await viewer.locator('.donebox').count(), 1);
    await writer.locator('#advance').click();
    await same(writer, viewer);
  }
  assert.match(await viewer.locator('#app').innerText(), /14 из 14 заданий/);

  const invalidStateRejected = await viewer.evaluate(() => {
    const original = getBoardState();
    for (const change of [{task:99}, {step:99}, {draft:'1'.repeat(33)}, {percent:101}, {extra:1}]) {
      try { applyBoardState({...original, ...change}); return false; } catch {}
    }
    return JSON.stringify(original) === JSON.stringify(getBoardState());
  });
  assert(invalidStateRejected);
  assert.equal(await teacher.evaluate(key => localStorage.getItem(key), storageKey), privateProgress);
  assert.equal(await student.evaluate(key => localStorage.getItem(key), storageKey), null);

  const second = await contexts[0].newPage();
  assert.notEqual(await openRoom(second, null, site, backend), firstRoom);
  const fresh = await routeFrame(second);
  assert.equal(await fresh.locator('#pct-range').inputValue(), '14');
  assert.match(await viewer.locator('#app').innerText(), /14 из 14 заданий/);
  assert.deepEqual(pageErrors, []);
}

async function run() {
  assert(manifestPath && pickerPath, 'pass candidate registry and picker paths');
  const overrides = new Map([
    ['/trainers/board-compat.json', manifestPath], ['/trainers/board-picker-data.json', pickerPath]
  ]);
  const site = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://local');
      const target = overrides.get(url.pathname) ?? path.resolve(root, '.' + url.pathname);
      if (!target.startsWith(root + path.sep) && !overrides.has(url.pathname)) throw new Error();
      const contents = await fs.readFile(target);
      res.setHeader('content-type', types[path.extname(target)] ?? 'application/octet-stream');
      res.end(req.method === 'HEAD' ? undefined : contents);
    } catch {
      res.writeHead(404).end();
    }
  });
  let browser, backend;
  try {
    const origin = 'http://127.0.0.1:' + await listen(site);
    backend = await startBackend();
    browser = await chromium.launch({
      headless:true, ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {})
    });
    await testLesson(origin, backend.origin, browser);
    console.log('PERCENT_ROUTE_BOARD_OK: 14 tasks, separate personal progress, paired room, control transfer, reload and room isolation');
  } finally {
    if (browser) await browser.close();
    if (backend) backend.child.kill();
    await new Promise(resolve => site.close(resolve));
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
