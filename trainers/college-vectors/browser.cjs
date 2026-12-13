'use strict';
// Use the shipped board host, SDK and local Socket.IO service in isolated browser contexts.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { setTimeout: pause } = require('node:timers/promises');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../..');
const trainer = '/trainers/college-vectors/index.html';
const storageKey = 'mathexam-college-vectors-v1';
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json' };
const site = http.createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.resolve(root, '.' + pathname);
    if (!file.startsWith(root + path.sep) || !types[path.extname(file)]) return res.writeHead(404).end();
    res.setHeader('Content-Type', types[path.extname(file)]);
    res.end(fs.readFileSync(file));
  } catch { res.writeHead(404).end(); }
});
const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
let child, browser;
async function startServer() {
  const probe = http.createServer();
  const port = await listen(probe);
  await new Promise(resolve => probe.close(resolve));
  const env = { ...process.env, HOST: '127.0.0.1', PORT: String(port) };
  delete env.TRAINER_REGISTRY_PATH;
  delete env.PROGRESS_STORE_PATH;
  delete env.PROGRESS_PERSISTENCE_CONFIRMED;
  child = spawn(process.execPath, ['index.js'], { cwd: path.join(root, 'board-server'), env, stdio: ['ignore', 'ignore', 'inherit'] });
  const backend = 'http://127.0.0.1:' + port;
  for (let i = 0; i < 150 && child.exitCode === null; ++i) {
    try { if ((await fetch(backend + '/health')).ok) return backend; } catch { /* starting */ }
    await pause(50);
  }
  assert.fail('Local board backend did not start');
}

async function frame(page) {
  await page.waitForFunction(() => document.querySelector('#mirrorStatus')?.dataset.mirrorStatus === 'connected');
  const f = page.frames().find(item => item.url().includes('/college-vectors/'));
  assert(f, 'Board should load the vectors trainer');
  await f.waitForFunction(() => typeof getBoardTrainerState === 'function');
  return f;
}
const state = f => f.evaluate(() => getBoardTrainerState());
const visible = f => f.evaluate(() => {
  const el = id => document.getElementById(id);
  return {
    texts: ['progress', 'lesson', 'work', 'quizSummary'].map(id => el(id).hidden ? null : el(id).innerText),
    variant: el('variantWrap').hidden ? null : el('variant').value,
    details: [...document.querySelectorAll('#lesson details, #answerDetails')].map(d => d.open),
    fields: el('work').hidden ? [] : [...el('fields').querySelectorAll('input')].map(i => [i.value, i.className, i.readOnly]),
    check: el('work').hidden ? null : el('check').disabled
  };
});
async function same(writer, viewer) {
  const expected = await state(writer);
  await viewer.waitForFunction(value => JSON.stringify(getBoardTrainerState()) === JSON.stringify(value), expected);
  assert.deepEqual(await visible(viewer), await visible(writer));
}
async function action(writer, viewer, run) {
  const before = JSON.stringify(await state(writer));
  await run();
  await writer.waitForFunction(old => JSON.stringify(getBoardTrainerState()) !== old, before);
  await same(writer, viewer);
}

async function run() {
  const origin = 'http://127.0.0.1:' + await listen(site);
  const backend = await startServer();
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
  const teacher = await browser.newPage(), pupil = await browser.newPage();
  const errors = [];
  for (const page of [teacher, pupil]) {
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => d.accept());
    await page.goto(origin + trainer);
    assert.equal(await page.locator('#topics button').count(), 9);
    assert.equal(await page.locator('#variant option').count(), 9);
    assert.equal(await page.locator('#homework li').count(), 18);
  }
  // Complete variant Б privately, А later in the shared room. Keep the two marks separate.
  await teacher.selectOption('#variant', '1');
  for (const value of ['-4', '2', '5']) {
    await teacher.fill('#ans0', value);
    await teacher.click('#check');
    await teacher.click('#nextStep');
  }
  await teacher.reload();
  assert.match(await teacher.innerText('#progress'), /^1 из 90/);
  const personal = page => page.evaluate(key => localStorage.getItem(key), storageKey);
  const original = await personal(teacher);
  const url = new URL(await teacher.locator('a[href*="trainer-board.html"]').first().getAttribute('href'), teacher.url());
  assert.equal(url.pathname, '/trainers/trainer-board.html');
  assert.equal(url.searchParams.get('trainer'), trainer);
  url.searchParams.set('server', backend);
  await teacher.goto(url.href);
  const normal = await teacher.evaluate(href => BoardPicker.normalize(href), origin + '/trainers/college-vectors/');
  assert.equal(normal, trainer);
  await teacher.click('#chooseTrainer');
  await teacher.fill('#pickerSearch', 'Векторы в пространстве');
  const entry = teacher.locator('.picker-item').filter({ hasText: 'Векторы в пространстве · колледж' });
  await entry.waitFor();
  assert.equal(await entry.count(), 1);
  await teacher.click('#manualTrainerEntry summary');
  await teacher.fill('#trainerUrl', origin + '/trainers/college-vectors/');
  await teacher.click('#openTrainer');
  await teacher.waitForFunction(file => document.getElementById('trainerFrame').src.endsWith(file), trainer);
  const setup = teacher.frameLocator('#trainerFrame');
  await setup.locator('#ans0').fill('17');
  // Preparing a task before the room exists is normal even after the SDK deadline.
  await teacher.waitForFunction(() => document.getElementById('mirrorStatus').dataset.mirrorStatus === 'bridge-timeout',
    null, {timeout: 25000});
  assert.match(await setup.locator('#storageNote').innerText(), /Личный прогресс/);
  assert.equal(await setup.locator('#ans0').inputValue(), '17');
  await teacher.click('#openShare');
  await teacher.click('#continueRoom');
  await teacher.waitForFunction(() => document.querySelector('#studentLink').value.includes('room='));
  const invitation = await teacher.inputValue('#studentLink');
  await teacher.keyboard.press('Escape');
  const a = await frame(teacher);
  assert.match(await a.innerText('#progress'), /^0 из 90/);
  await a.waitForFunction(() => document.querySelector('#ans0').value === '17');
  await a.fill('#ans0', '9');
  await a.click('#check');
  await a.click('#hintBtn');
  await pupil.goto(invitation);
  let b = await frame(pupil);
  await same(a, b);
  assert(await pupil.locator('#trainerFrame').evaluate(f => f.inert));
  assert(await b.locator('#hintText').evaluate(e => e.getBoundingClientRect().top < innerHeight && e.getBoundingClientRect().bottom > 0));
  assert.match(await b.innerText('#feedback'), /Проверь/);
  assert.match(await b.innerText('#hintText'), /1 − 1/);
  await action(a, b, () => a.click('#reveal'));
  assert.match(await b.innerText('#hintText'), /1 − 1 = 0/);
  await action(a, b, () => a.fill('#ans0', '0'));
  await action(a, b, () => a.click('#check'));
  assert.match(await b.innerText('#feedback'), /Верно/);
  await action(a, b, () => a.click('#nextStep'));
  assert.match(await b.innerText('#stepCount'), /Шаг 2/);
  await action(a, b, () => a.click('#lesson summary'));
  await action(a, b, () => a.click('#answerDetails summary'));
  await pupil.reload();
  b = await frame(pupil);
  await same(a, b);
  // Exercise both handoffs in the same event loop as a pending keystroke.
  const sendAndPass = (f, value, id) => f.evaluate(([v, button]) => {
    const input = document.querySelector('#ans0');
    input.value = v;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    parent.document.getElementById(button).click();
  }, [value, id]);
  await sendAndPass(a, '-4', 'boardControlToggle');
  await pupil.waitForFunction(() => canWrite());
  await same(a, b);
  assert.equal(await b.inputValue('#ans0'), '-4');
  await sendAndPass(b, '-5', 'releaseControl');
  await teacher.waitForFunction(() => canWrite());
  await same(b, a);
  assert.equal(await a.inputValue('#ans0'), '-5');
  await teacher.click('#boardControlToggle');
  await pupil.waitForFunction(() => canWrite());
  for (const value of ['-3', '2']) {
    await action(b, a, () => b.fill('#ans0', value));
    await action(b, a, () => b.click('#check'));
    await action(b, a, () => b.click('#nextStep'));
  }
  assert.match(await a.innerText('#progress'), /^1 из 90/);
  await action(b, a, () => b.locator('#topics button').nth(3).click());
  await action(b, a, () => b.selectOption('#variant', '5'));
  assert.equal(await a.inputValue('#variant'), '5');
  await action(b, a, () => b.fill('#ans0', '−1,5'));
  const before = await state(a);
  assert.equal(await b.evaluate(() => applyBoardTrainerState({ ...getBoardTrainerState(), topic: 99 })), false);
  assert.deepEqual(await state(b), before);
  await teacher.click('#boardControlToggle');
  await teacher.waitForFunction(() => canWrite());
  // The last new task crosses the same bridge as the original exercises.
  await action(a,b,()=>a.locator('#topics button').nth(8).click());
  assert.equal(await b.locator('#variant option').count(),18);
  await action(a,b,()=>a.selectOption('#variant','17'));
  await action(a,b,()=>a.click('#practiceNow'));
  for(const [i,n] of ['1','-1','1'].entries()) await a.fill('#ans'+i,n);
  await action(a,b,()=>a.click('#check'));
  await action(a,b,()=>a.click('#nextStep'));
  assert.match(await b.innerText('#known'),/a × b = \(1; −1; 1\)/);
  await action(a,b,()=>a.fill('#ans0','√3'));
  await action(a,b,()=>a.click('#check'));
  assert.match(await b.innerText('#feedback'),/Раздели площадь на 2/);
  for(const n of ['√3/2','5','5/6']){
    await action(a,b,()=>a.fill('#ans0',n));
    await action(a,b,()=>a.click('#check'));
    assert(await b.isVisible('#nextStep'));
    if(n!=='5/6')await action(a,b,()=>a.click('#nextStep'));
  }
  assert.match(await b.innerText('#progress'),/^2 из 90/);
  await action(a, b, () => a.click('#examMode'));
  assert.equal(await b.isVisible('#hintBtn'), false);
  // One deliberate mistake. Check multi-field answers, radicals, decimals and the full review.
  for (const line of ['9 4 1', '6 -2 -2 2 -4 2', '-17 4 5', '√14', '5', '114,9', '-6 -5 8', '-17', '√74 18']) {
    const answers = line.split(' ');
    assert.equal(await a.locator('#fields input').count(), answers.length);
    for (const [i, value] of answers.entries()) await a.fill('#ans' + i, value);
    await action(a, b, () => a.click('#check'));
    await action(a, b, () => a.click('#nextStep'));
  }
  assert.equal(await b.innerText('#score'), '8 из 9');
  assert.equal(await b.locator('#review article').count(), 9);
  await action(a, b, () => a.click('#retry'));
  assert.match(await b.innerText('#practiceTitle'), /1\/9/);
  await action(a, b, () => a.click('#learnMode'));
  await action(a,b,()=>a.click('a[href="#printable"]'));
  assert(await b.locator('#printable h2').evaluate(el=>el.getBoundingClientRect().top < innerHeight && el.getBoundingClientRect().bottom > 0));
  // A completed exam leaves no hidden review anchors in a new learner's lesson.
  await a.locator('#answers li').last().evaluate(el => {
    window.dispatchEvent(new Event('wheel'));
    el.scrollIntoView({block:'end'});
  });
  await a.waitForFunction(() => getBoardTrainerState().view > 45);
  await same(a,b);
  await pupil.setViewportSize({width:390,height:830});
  await pupil.reload();
  b=await frame(pupil);
  await same(a,b);
  assert(await b.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1));
  await action(a,b,()=>a.fill('#ans0','3'));
  assert(await b.locator('#fields').evaluate(e => e.getBoundingClientRect().top < innerHeight && e.getBoundingClientRect().bottom > 0));
  assert.equal(await personal(teacher), original);
  assert.equal(await personal(pupil), null);
  assert.deepEqual(errors, []);
  console.log('COLLEGE_VECTORS_BOARD_OK');
}
run().catch(e => { console.error(e); process.exitCode = 1; }).finally(async () => {
  if (browser) await browser.close();
  if (child) child.kill();
  site.close();
});
