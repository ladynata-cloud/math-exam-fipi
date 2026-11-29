'use strict';

// CI acceptance: three isolated browsers exercise the actual UI, bridge and
// durable group API. No private account, production lesson or synthetic pass.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { chromium } = require('playwright');
const graphSolutions = require('./spacemath/graph-solutions.browser.cjs');
const inkFaults = require('./group-board-ink.browser.cjs');
const storageFailure = require('./group-board-storage.browser.cjs');

const ROOT = path.resolve(__dirname, '..');
const ARTIFACTS = process.env.UNIFIED_BOARD_ARTIFACTS || fs.mkdtempSync(path.join(os.tmpdir(), 'mathexam-unified-board-'));
fs.mkdirSync(ARTIFACTS, { recursive: true });
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function poll(check, label, timeout = 20000) {
  const until = Date.now() + timeout;
  let last;
  while (Date.now() < until) {
    try { const result = await check(); if (result) return result; } catch (error) { last = error; }
    await delay(150);
  }
  throw new Error(`${label} timed out${last ? ': ' + last.message : ''}`);
}
async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}
async function staticServer() {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
  const server = http.createServer((req, res) => {
    let file;
    try { file = path.resolve(ROOT, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname)); }
    catch (_) { res.writeHead(400).end(); return; }
    if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  return { origin: 'http://127.0.0.1:' + server.address().port, close: () => new Promise(resolve => server.close(resolve)) };
}
async function backend(port, directory) {
  let stderr = '';
  const child = spawn(process.execPath, ['index.js'], {
    cwd: path.join(ROOT, 'board-server'),
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), GROUP_LESSON_STORE_DIR: directory },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  child.stdout.resume(); child.stderr.on('data', data => { stderr += data; });
  const origin = 'http://127.0.0.1:' + port;
  try {
    await poll(async () => {
      if (child.exitCode !== null) throw Error('Backend exited: ' + stderr);
      return (await fetch(origin + '/health')).ok;
    }, 'backend startup');
  } catch (error) { child.kill(); throw error; }
  return { origin, async stop() { if (child.exitCode !== null) return; child.kill(); await new Promise(resolve => child.once('exit', resolve)); } };
}
async function json(url, token) {
  const response = await fetch(url, { headers: token ? { Authorization: 'Bearer ' + token } : {} });
  const body = await response.json();
  assert.ok(response.ok, `API read ${response.status}: ${body.error || 'unknown'}`);
  return body;
}
async function mode(page, surface) {
  const button = page.locator(`#materialTabs [data-surface="${surface}"]`);
  if (await button.getAttribute('aria-pressed') === 'true') return;
  await button.click();
  await poll(async () => await button.getAttribute('aria-pressed') === 'true', 'material selected: ' + surface);
}
async function geometryFrame(page, host = '#geometryHost') {
  return poll(async () => {
    const locator = page.locator(`${host} .group-trainer-frame[data-trainer-id="spacemath"][data-status="ready"] iframe`);
    if (!await locator.count()) return null;
    const frame = await (await locator.elementHandle()).contentFrame();
    return frame && await frame.evaluate(() => !!window.SpaceMathApp) ? frame : null;
  }, 'geometry bridge ready');
}
const geometry = frame => frame.evaluate(() => window.SpaceMathApp.getState());
const selectGeometryObject = (frame, id) => frame.locator('#object-list [data-object="' + id + '"]').click();
const tableValues = frame => frame.locator('#function-table-output tbody tr > :nth-child(2)').allTextContents();
async function addPoint(frame, x, y) {
  await frame.locator('#point-x').fill(String(x));
  await frame.locator('#point-y').fill(String(y));
  await frame.locator('#add-point-form button[type="submit"]').click();
}
async function historyWaitsForGeometry(page, frame, lessonURL, rejectWrite = false) {
  let held = false, historyReads = 0, release;
  const gate = new Promise(resolve => { release = resolve; });
  const countHistory = request => {
    if (request.method() === 'GET' && request.url().startsWith(lessonURL + '/history?')) historyReads++;
  };
  const holdGeometry = async route => {
    const request = route.request();
    if (request.method() !== 'POST' || request.postDataJSON()?.type !== 'geometry') return route.continue();
    held = true; await gate;
    if (rejectWrite) return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'GROUP_GEOMETRY_STATE_INVALID' }), headers: { 'Access-Control-Allow-Origin': '*' } });
    return route.continue();
  };
  page.on('request', countHistory);
  await page.route(lessonURL + '/actions', holdGeometry);
  try {
    await frame.locator('#zoom-out').click();
    const latest = await geometry(frame);
    await poll(() => held, 'geometry save held before server acknowledgement');
    await page.locator('#historyButton').click();
    await poll(() => page.locator('#historyButton').isDisabled(), 'history waits for queued write');
    await delay(350);
    assert.equal(historyReads, 0, 'history GET must not overtake pending geometry POST');
    assert.equal(await page.locator('#historyPanel').isVisible(), false, 'unfinished save must not show incomplete history');
    release();
    if (rejectWrite) {
      await poll(async () => !await page.locator('#historyButton').isDisabled(), 'failed save exits history loading');
      assert.equal(historyReads, 0, 'rejected save must not fetch a misleading history snapshot');
      assert.equal(await page.locator('#historyPanel').isVisible(), false, 'failed save stays in live workspace');
      assert.equal(await page.locator('#errorNotice').isVisible(), true, 'save failure is visible');
      assert.match(await page.locator('#errorNotice').textContent(), /Построение не прошло проверку/);
    } else {
      await page.locator('#historyPanel').waitFor({ state: 'visible' });
      assert.ok(historyReads > 0, 'history is fetched after durable acknowledgement');
      const recorded = await geometryFrame(page);
      await poll(async () => JSON.stringify(await geometry(recorded)) === JSON.stringify(latest), 'history contains the latest acknowledged viewport');
      await page.locator('#historyExit').click();
      await page.locator('#historyPanel').waitFor({ state: 'hidden' });
    }
  } finally {
    release();
    await page.unroute(lessonURL + '/actions', holdGeometry);
    page.off('request', countHistory);
  }
}
async function draw(page) {
  await mode(page, 'board');
  // After a server restart the still-open teacher tab may be reconnecting.
  // Do not send a pointer gesture to a deliberately disabled editor.
  await poll(async () => !await page.locator('#penButton').isDisabled(), 'handwriting enabled after connection recovery');
  await page.locator('#penButton').click();
  const canvas = page.locator('#boardCanvas');
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  assert.ok(box && box.width > 120 && box.height > 120, 'usable handwriting canvas');
  await page.mouse.move(box.x + 30, box.y + 40); await page.mouse.down();
  await page.mouse.move(box.x + 105, box.y + 100, { steps: 8 }); await page.mouse.up();
}
// Observe actual canvas pixels while the server cannot yet acknowledge a stroke.
// The server and a second participant must continue to see only durable work.
async function pendingInkContinuity(page, lessonURL, readWork) {
  await mode(page, 'board');
  const before = (await readWork()).strokes;
  let held = false, release;
  const gate = new Promise(resolve => { release = resolve; });
  const holdStroke = async route => {
    if (route.request().method() !== 'POST' || route.request().postDataJSON()?.type !== 'stroke') return route.continue();
    held = true; await gate; return route.continue();
  };
  const inkAt = () => page.locator('#boardCanvas').evaluate(canvas => {
    const x = Math.round(canvas.width * .6), y = Math.round(canvas.height * .5);
    const pixels = canvas.getContext('2d').getImageData(x - 4, y - 4, 9, 9).data;
    return Array.from(pixels).some((value, index) => index % 4 === 3 && value > 0);
  });
  await page.route(lessonURL + '/actions', holdStroke);
  try {
    const canvas = page.locator('#boardCanvas');
    await canvas.scrollIntoViewIfNeeded();
    const box = await canvas.boundingBox();
    assert.equal(await inkAt(), false, 'test area starts empty');
    await page.mouse.move(box.x + box.width * .55, box.y + box.height * .45); await page.mouse.down();
    await page.mouse.move(box.x + box.width * .65, box.y + box.height * .55, { steps: 8 }); await page.mouse.up();
    await poll(() => held, 'handwriting POST held before acknowledgement');
    assert.equal(await page.locator('#undoButton').isDisabled(), true, 'undo waits for pending ink instead of targeting another server stroke');
    await mode(page, 'geometry'); await mode(page, 'board');
    assert.equal(await inkAt(), true, 'pending stroke survives material switch');
    await page.setViewportSize({ width: 1024, height: 900 });
    await poll(inkAt, 'pending stroke survives canvas resize');
    await page.setViewportSize({ width: 1280, height: 900 });
    await poll(inkAt, 'pending stroke survives return to desktop size');
    assert.deepEqual((await readWork()).strokes, before, 'unacknowledged preview is not durable server work');
    await page.locator('#eraserButton').click();
    const resized = await canvas.boundingBox();
    await page.mouse.click(resized.x + resized.width * .6, resized.y + resized.height * .5);
    await mode(page, 'geometry'); await mode(page, 'board');
    assert.equal(await inkAt(), false, 'queued erasure stays erased across material switch');
    release();
    await poll(async () => /Все изменения сохранены/.test(await page.locator('#connectionStatus').textContent()), 'pending stroke and erasure acknowledged');
    assert.deepEqual((await readWork()).strokes, before, 'queued stroke and erasure leave original durable strokes intact');
    assert.equal(await inkAt(), false, 'acknowledgements do not resurrect erased preview');
    console.log('PASS delayed handwriting, material switch, resize, pending erasure and safe undo');
  } finally {
    release();
    await page.unroute(lessonURL + '/actions', holdStroke);
    await page.locator('#penButton').click();
  }
}
async function queueRoleIsolation(page, site, api, created, readWork) {
  const actionURL=api.origin+'/api/group-lessons/'+created.id+'/actions';
  const first=created.invites[0];
  const link=token=>site.origin+'/trainers/group-board.html#'+new URLSearchParams({lesson:created.id,token,server:api.origin});
  const failStroke=route=>route.request().method()==='POST'&&route.request().postDataJSON()?.type==='stroke'
    ?route.fulfill({status:503,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({error:'QA_OFFLINE'})}):route.continue();
  await page.locator('#roster button').first().click();
  await page.route(actionURL,failStroke);
  await draw(page);
  await poll(async()=>/Нет связи/.test(await page.locator('#connectionStatus').textContent()),'teacher stroke retained offline');
  page.once('dialog',dialog=>dialog.accept());
  await page.goto('about:blank');
  await page.unroute(actionURL,failStroke);
  let pupilPosts=0;
  const count=request=>{if(request.url()===actionURL&&request.method()==='POST')pupilPosts++;};
  page.on('request',count);
  await page.goto(link(first.studentToken));
  await page.locator('#focus').waitFor({state:'visible'});
  await delay(1300);
  assert.equal(pupilPosts,0,'teacher queue must not replay under pupil credentials');
  assert.equal((await readWork()).strokes.length,0,'foreign queue changes no durable work');
  page.off('request',count);
  const corruptKey='mathexam.group.outbox.v2.'+encodeURIComponent(JSON.stringify([api.origin,created.id,first.id]));
  const foreignEnvelope=JSON.stringify({version:2,principal:'other',outbox:[],rejected:[]});
  await page.evaluate(({key,value})=>sessionStorage.setItem(key,value),{key:corruptKey,value:foreignEnvelope});
  await page.reload();
  await poll(async()=>/Сохранение заблокировано/.test(await page.locator('#connectionStatus').textContent()),'mismatched queue visibly blocks saving');
  await mode(page,'board');
  assert.equal(await page.locator('#penButton').isDisabled(),true,'unrecoverable queue does not accept handwriting');
  assert.equal(await page.evaluate(key=>sessionStorage.getItem(key),corruptKey),foreignEnvelope,'unrecoverable envelope is not overwritten');
  await page.evaluate(key=>sessionStorage.removeItem(key),corruptKey);
  await page.goto('about:blank');
  await page.goto(link(created.teacherToken));
  await poll(async()=>(await readWork()).strokes.length===1,'returning teacher resumes original queue');
  assert.equal((await readWork()).strokes[0].author,'teacher','resumed stroke keeps original author');
  await page.locator('#roster button').first().click();
  await mode(page,'board');
  await poll(async()=>!await page.locator('#undoButton').isDisabled(),'teacher queue acknowledged');
  await page.locator('#undoButton').click();
  await poll(async()=>(await readWork()).strokes.length===0,'fixture ink removed by its original author');
  await page.locator('#backButton').click();
  console.log('PASS same-tab role change isolates queues and original teacher resumes safely');
}
async function negativeFrame(page) {
  return poll(async () => {
    const locator = page.locator('#trainerHost .group-trainer-frame[data-trainer-id="negative-numbers-line"][data-status="ready"] iframe');
    if (!await locator.count()) return null;
    return (await locator.elementHandle()).contentFrame();
  }, 'inserted trainer ready');
}
async function assertFits(page, width) {
  await page.setViewportSize({ width, height: 900 });
  await poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no horizontal overflow at ' + width);
  const selected = page.locator('#materialTabs [data-surface][aria-pressed="true"]');
  assert.equal(await selected.count(), 1, 'one accessible active material tab');
}

async function connectionRecovery(page, lessonURL) {
  const outage = route => route.fulfill({ status: 503, contentType: 'application/json',
    body: JSON.stringify({ error: 'QA_SIMULATED_OFFLINE' }),
    headers: { 'Access-Control-Allow-Origin': '*' } });
  const endpoint = lessonURL + '?after=*';
  await page.route(endpoint, outage);
  try {
    await poll(async () => /Нет связи/.test(await page.locator('#connectionStatus').textContent()), 'disconnected status');
    await poll(async () => /Нет связи с сервером/.test(await page.locator('#errorNotice').textContent()), 'read outage does not claim a rejected edit');
  } finally { await page.unroute(endpoint, outage); }
  await poll(async () => /Все изменения сохранены/.test(await page.locator('#connectionStatus').textContent()), 'connection restored automatically');
  await poll(async () => !await page.locator('#errorNotice').isVisible(), 'temporary connection warning clears after recovery');
}

// The presenting teacher may move to another learner's material while one
// browser is offline. Both private workspaces must remain independently usable.
async function presentationRetarget({teacher, pupil, observer, read, work, first, second}) {
  const assignment = 'linear-inequalities-stepwise';
  await teacher.locator('#assignButton').click();
  await teacher.locator('#assignTarget').selectOption(second.id);
  await teacher.locator('#assignTrainer').selectOption(assignment);
  await teacher.locator('#assignSubmit').click();
  await teacher.locator('#assignDialog').waitFor({state:'hidden'});
  const beforeB = await poll(async () => {
    const ws = await work(second.id);
    return ws.trainerId === assignment && ws.trainerState && ws;
  }, 'B has its different trainer before presentation');
  const beforeA = await work(first.id);
  assert.notEqual(beforeA.trainerId, beforeB.trainerId);
  assert.notEqual(beforeA.assignmentId, beforeB.assignmentId);

  const presentationTab = page => page.locator('#sheetTabs [data-sheet="presentation"]');
  const privateTab = page => page.locator('#sheetTabs [data-sheet="mine"]');
  const selectedSurface = page => page.locator('#workspacePanels').getAttribute('data-surface');
  async function expectTrainer(page, workspace, readOnly) {
    const host = page.locator('#trainerHost .group-trainer-frame[data-trainer-id="' + workspace.trainerId + '"]');
    await poll(async () => await host.getAttribute('data-assignment-id') === workspace.assignmentId &&
      await host.getAttribute('data-status') === 'ready' &&
      await host.getAttribute('data-read-only') === String(readOnly), 'correct trainer instance and role');
    const actual = await (await host.locator('iframe').elementHandle()).contentFrame();
    await poll(async () => JSON.stringify(await actual.evaluate(() => window.getBoardTrainerState())) ===
      JSON.stringify(workspace.trainerState), 'rendered trainer matches the correct private task');
  }

  await mode(teacher, 'geometry');
  await teacher.locator('#presentButton').click();
  await poll(async () => { const p = (await read()).presentation; return p.target === first.id && p.surface === 'geometry'; }, 'teacher presents A');
  for (const page of [pupil, observer]) {
    await presentationTab(page).click();
    await poll(async () => await page.locator('body').getAttribute('data-view') === 'presentation' &&
      await selectedSurface(page) === 'geometry', 'viewer entered A presentation');
    const child = await geometryFrame(page);
    await poll(async () => await child.locator('#add-point-form button').isDisabled(), 'A presentation is read-only');
    assert.deepEqual(await geometry(child), beforeA.geometryState);
  }
  const context = pupil.context();
  await context.setOffline(true);
  try {
    await poll(async () => (await pupil.locator('#connectionStatus').textContent()).includes('Нет связи'), 'A loses contact while viewing A');
    await teacher.locator('#roster button').nth(1).click();
    await mode(teacher, 'trainer');
    await poll(async () => { const p = (await read()).presentation; return p.target === second.id && p.surface === 'trainer'; }, 'live presentation moved to B');
    await poll(async () => await selectedSurface(observer) === 'trainer', 'online observer follows B');
    await expectTrainer(observer, beforeB, true);
    assert.equal(await selectedSurface(pupil), 'geometry', 'disconnected pupil still sees the last known material');
  } finally { await context.setOffline(false); }
  await poll(async () => await selectedSurface(pupil) === 'trainer', 'reconnecting pupil follows B');
  await expectTrainer(pupil, beforeB, true);
  const resumed = (await read()).presentation;
  assert.equal(resumed.target, second.id, 'A rejoining cannot take the presentation back from B');
  assert.equal(resumed.surface, 'trainer');
  await teacher.locator('#presentButton').click();
  await poll(async () => !(await read()).presentation.target, 'new presentation ended');
  for (const [page, ws] of [[pupil,beforeA],[observer,beforeB]]) {
    await privateTab(page).click();
    await mode(page, 'trainer');
    await expectTrainer(page, ws, false);
  }
  assert.deepEqual(await work(first.id), beforeA, 'A retains handwriting, construction, and own completed trainer');
  assert.deepEqual(await work(second.id), beforeB, 'B retains an independent blank sheet, construction, and different trainer');
  console.log('PASS three-party presentation A geometry to B trainer during A outage, both private workspaces preserved');
}

async function main() {
  const site = await staticServer();
  const port = await freePort();
  const store = fs.mkdtempSync(path.join(ARTIFACTS, 'store-'));
  let api, browser;
  const contexts = [], errors = [], requests = [];
  try {
    api = await backend(port, store);
    const executablePath = process.env.GROUP_BOARD_CHROMIUM || process.env.BROWSER_EXECUTABLE_PATH;
    browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
    async function pageFor() {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      contexts.push(context);
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', request => requests.push(request.url()));
      // No external editor/runtime is needed. Abort any unexpected outbound call
      // instead of contacting another service during a test.
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        return ['127.0.0.1', 'localhost'].includes(url.hostname) ? route.continue() : route.abort();
      });
      return page;
    }
    const teacher = await pageFor();
    await teacher.goto(site.origin + '/trainers/group-board.html');
    await teacher.locator('#lessonTitle').fill('Проверка единой доски');
    await teacher.locator('#studentNames').fill('Ученик А\nУченик Б');
    await teacher.locator('.connection-settings summary').click();
    await teacher.locator('#serverUrl').fill(api.origin); await teacher.locator('#serverUrl').press('Tab');
    const [response] = await Promise.all([
      teacher.waitForResponse(r => r.url() === api.origin + '/api/group-lessons' && r.request().method() === 'POST'),
      teacher.locator('#createButton').click()
    ]);
    assert.equal(response.status(), 201);
    const created = await response.json(), { id, teacherToken } = created;
    const lessonURL = api.origin + '/api/group-lessons/' + id;
    const read = () => json(lessonURL, teacherToken);
    const work = async seatId => (await read()).students.find(s => s.id === seatId).workspace;
    const [first, second] = created.invites;
    await teacher.locator('#app').waitFor({ state: 'visible' });
    if (await teacher.locator('#inviteDialog').isVisible()) await teacher.locator('#inviteDialog [data-close-dialog]').first().click();
    await queueRoleIsolation(teacher,site,api,created,()=>work(first.id));
    for (const [isTeacher, offline] of [[true, false], [false, false], [false, true]]) {
      const storagePage = await pageFor();
      await storageFailure({page:storagePage,origin:site.origin,server:api.origin,lesson:id,
        token:isTeacher?teacherToken:first.studentToken,seatId:first.id,teacher:isTeacher,offline,readWork:()=>work(first.id)});
      await storagePage.close();
    }
    for(const isTeacher of [true,false]) {
      const activeInkPage=await pageFor();
      await storageFailure.activeInk({page:activeInkPage,origin:site.origin,server:api.origin,lesson:id,
        token:isTeacher?teacherToken:first.studentToken,seatId:first.id,teacher:isTeacher,readWork:()=>work(first.id)});
      await activeInkPage.close();
    }
    const faultPage=await pageFor();
    await inkFaults({page:faultPage,origin:site.origin,server:api.origin,lesson:id,token:first.studentToken,seatId:first.id,readWork:()=>work(first.id)});
    await faultPage.close();
    const pupils = [];
    for (const invite of created.invites) {
      const page = await pageFor();
      await page.goto(`${site.origin}/trainers/group-board.html#lesson=${id}&token=${invite.studentToken}&server=${encodeURIComponent(api.origin)}`);
      await page.locator('#focus').waitFor({ state: 'visible' });
      assert.equal(new URL(page.url()).hash, '', 'invitation removed from address bar');
      pupils.push(page);
    }
    const [pupil, observer] = pupils;
    await draw(pupil);
    await poll(async () => (await work(first.id)).strokes.length === 1, 'pupil ink saved');
    await pendingInkContinuity(pupil, lessonURL, () => work(first.id));
    await mode(pupil, 'geometry');
    let pupilGeometry = await geometryFrame(pupil);
    const preciseX = 1.234567890123456;
    await addPoint(pupilGeometry, preciseX, 2.5);
    // Switch immediately: a debounced geometry update must survive this action.
    await mode(pupil, 'board');
    await poll(async () => (await work(first.id)).geometryState.objects.length === 1, 'geometry flushed before material switch');
    await mode(pupil, 'geometry'); pupilGeometry = await geometryFrame(pupil);
    await poll(async () => (await geometry(pupilGeometry)).objects[0]?.x === preciseX, 'precise point restores on return');
    await pupilGeometry.locator('#function-expression').fill('a*x^2+b');
    await pupilGeometry.locator('#add-function-form button').click();
    await poll(async () => (await work(first.id)).geometryState.objects.some(object => object.type === 'functionGraph'), 'pupil function saved');
    const graphState = await geometry(pupilGeometry);
    const graph = graphState.objects.find(object => object.type === 'functionGraph');
    const parameters = graphState.objects.filter(object => object.type === 'slider');
    assert.deepEqual(parameters.map(parameter => parameter.name), ['a', 'b'], 'formula creates exactly its required parameters');
    assert.deepEqual(graph.parents, parameters.map(parameter => parameter.id), 'graph retains live slider dependencies');
    const coefficient = parameters.find(parameter => parameter.name === 'a');
    const pupilSlider = pupilGeometry.locator('#slider-list input[data-slider="' + coefficient.id + '"]');
    await pupilSlider.focus(); await pupilSlider.press('End');
    await poll(async () => (await work(first.id)).geometryState.objects.find(object => object.id === coefficient.id)?.value === 5, 'visible parameter control updates shared graph');

    await selectGeometryObject(pupilGeometry, graph.id);
    await pupilGeometry.locator('#add-function-table').click();
    const table = await poll(async () => (await geometry(pupilGeometry)).objects.find(object => object.type === 'functionTable'), 'pupil creates graph table');
    await selectGeometryObject(pupilGeometry, table.id);
    await pupilGeometry.locator('#edit-table-start').fill('-1');
    await pupilGeometry.locator('#edit-table-end').fill('1');
    await pupilGeometry.locator('#edit-table-step').fill('1');
    await pupilGeometry.locator('#edit-object-form button[type="submit"]').click();
    await poll(async () => (await work(first.id)).geometryState.objects.find(object => object.id === table.id)?.end === 1, 'table interval saved');
    assert.deepEqual(await tableValues(pupilGeometry), ['6', '1', '6'], 'table uses the shared slider value');

    const pointOnTool = pupilGeometry.locator('[data-tool="pointOn"]');
    if (!await pointOnTool.isVisible()) await pupilGeometry.locator('.tool-group:has([data-tool="pointOn"]) > summary').click();
    await pointOnTool.click();
    await selectGeometryObject(pupilGeometry, graph.id);
    const attached = await poll(async () => (await geometry(pupilGeometry)).objects.find(object => object.type === 'pointOn'), 'pupil places a point on the graph');
    await pupilGeometry.locator('[data-tool="move"]').click();
    await selectGeometryObject(pupilGeometry, attached.id);
    await pupilGeometry.locator('#edit-parameter').fill('0.5');
    await pupilGeometry.locator('#edit-object-form button[type="submit"]').click();
    await poll(async () => (await work(first.id)).geometryState.objects.find(object => object.id === attached.id)?.parameter === .5, 'graph point parameter saved');
    const graphSolutionIds = await graphSolutions.prepare(pupilGeometry);
    const preparedGeometry = await geometry(pupilGeometry);
    await poll(async () => JSON.stringify((await work(first.id)).geometryState) === JSON.stringify(preparedGeometry), 'graph solution definitions saved');
    const firstGeometry = (await work(first.id)).geometryState;
    assert.equal((await work(second.id)).geometryState.objects.length, 0, 'other pupil construction remains independent');
    console.log('PASS independent handwriting, function parameters, shared table and graph point, and immediate tab switch');

    await teacher.locator('#roster button').first().click();
    await mode(teacher, 'geometry');
    let teacherGeometry = await geometryFrame(teacher);
    await poll(async () => JSON.stringify(await geometry(teacherGeometry)) === JSON.stringify(firstGeometry), 'teacher observes canonical geometry');
    assert.equal(await teacherGeometry.locator('#add-point-form button').isDisabled(), true, 'observation does not take control');
    assert.equal(await teacherGeometry.locator('#slider-list input[data-slider="' + coefficient.id + '"]').isDisabled(), true, 'teacher observes parameter without gaining write access');
    await selectGeometryObject(teacherGeometry, table.id);
    assert.deepEqual(await tableValues(teacherGeometry), ['6', '1', '6'], 'teacher observes the same table');
    assert.equal(await teacherGeometry.locator('#edit-table-end').isDisabled(), true, 'table interval is read only for the observer');
    await selectGeometryObject(teacherGeometry, attached.id);
    assert.equal(await teacherGeometry.locator('#edit-parameter').isDisabled(), true, 'graph point parameter is read only for the observer');
    assert.match(await teacherGeometry.locator('#selected-description').textContent(), /2[.,]25/, 'teacher sees the evaluated ordinate of the saved point');
    await teacher.locator('#geometryControlButton').click();
    await poll(async () => (await work(first.id)).geometryController === 'teacher', 'teacher takes geometry control');
    await poll(async () => await pupilGeometry.locator('#add-point-form button').isDisabled(), 'pupil geometry locked');
    assert.equal(await pupilSlider.isDisabled(), true, 'pupil parameter locked during teacher control');
    assert.equal(await pupilGeometry.locator('#function-expression').isDisabled(), true, 'pupil formula locked during teacher control');
    await addPoint(teacherGeometry, 4, -1);
    const expectedObjects = firstGeometry.objects.length + 1;
    await poll(async () => (await work(first.id)).geometryState.objects.length === expectedObjects, 'teacher geometry saved');
    await poll(async () => (await geometry(pupilGeometry)).objects.length === expectedObjects, 'teacher geometry reaches pupil');
    await graphSolutions.exercise(teacherGeometry, pupilGeometry, graphSolutionIds);
    const solvedGeometry = await geometry(teacherGeometry);
    await poll(async () => JSON.stringify((await work(first.id)).geometryState) === JSON.stringify(solvedGeometry), 'graph solutions acknowledged');
    const oldViewport = (await work(first.id)).geometryState.view.viewport;
    await teacherGeometry.locator('#zoom-in').click();
    await poll(async () => (await work(first.id)).geometryState.view.viewport.span === oldViewport.span * .8, 'teacher zoom saved in canonical viewport');
    const zoomed = await work(first.id);
    await poll(async () => JSON.stringify((await geometry(pupilGeometry)).view.viewport) === JSON.stringify(zoomed.geometryState.view.viewport), 'teacher viewport reaches pupil');
    await delay(500);
    assert.equal((await work(first.id)).geometryVersion, zoomed.geometryVersion, 'receiving viewport causes no feedback writes');
    await historyWaitsForGeometry(teacher, teacherGeometry, lessonURL);
    teacherGeometry = await geometryFrame(teacher);
    await teacher.locator('#geometryControlButton').click();
    await poll(async () => (await work(first.id)).geometryController === 'student', 'geometry control returned');
    await poll(async () => !await pupilGeometry.locator('#add-point-form button').isDisabled(), 'pupil geometry enabled after handoff');
    assert.equal(await pupilSlider.isDisabled(), false, 'parameter editing returns to pupil');
    console.log('PASS geometry and parameter observation, teacher takeover, shared viewport and return');

    const beforeFailedSave = await work(first.id);
    await historyWaitsForGeometry(pupil, pupilGeometry, lessonURL, true);
    assert.deepEqual(await work(first.id), beforeFailedSave, 'rejected geometry save changes no durable material');
    await pupil.locator('#recoverWorkButton').waitFor({ state: 'visible' });
    const [recoveryDownload] = await Promise.all([
      pupil.waitForEvent('download'), pupil.locator('#recoverWorkButton').click()
    ]);
    const recoveryFile = path.join(ARTIFACTS, 'pupil-rejected-geometry.json');
    await recoveryDownload.saveAs(recoveryFile);
    const recoveryText = fs.readFileSync(recoveryFile, 'utf8'), recovery = JSON.parse(recoveryText);
    assert.equal(recovery.format, 'mathexam-unsent-work');
    assert.deepEqual(recovery.unsent, []);
    assert.equal(recovery.rejected.length, 1, 'pupil recovers exactly their rejected edit');
    assert.equal(recovery.rejected[0].action.type, 'geometry');
    assert.equal(recovery.rejected[0].action.target, first.id);
    assert.equal(recovery.rejected[0].error, 'GROUP_GEOMETRY_STATE_INVALID');
    for (const token of [teacherToken, ...created.invites.map(invite => invite.studentToken)]) {
      assert.equal(recoveryText.includes(token), false, 'recovery file contains no lesson credentials');
    }
    console.log('PASS history acknowledges edits, rejection stays live, and pupil recovers the rejected work');

    const beforeInsert = await work(first.id);
    await teacher.locator('#assignButton').click();
    await teacher.locator('#assignTarget').selectOption(first.id);
    await teacher.locator('#assignTrainer').selectOption('negative-numbers-line');
    await teacher.locator('#assignSubmit').click();
    await teacher.locator('#assignDialog').waitFor({ state: 'hidden' });
    await poll(async () => (await work(first.id)).trainerId === 'negative-numbers-line', 'trainer inserted');
    const inserted = await work(first.id);
    assert.notEqual(inserted.assignmentId, beforeInsert.assignmentId, 'new trainer has a fresh assignment fence');
    assert.equal(inserted.geometryAssignmentId, beforeInsert.geometryAssignmentId, 'insertion preserves geometry generation');
    assert.equal(inserted.boardAssignmentId, beforeInsert.boardAssignmentId, 'insertion preserves handwriting generation');
    assert.deepEqual(inserted.strokes, beforeInsert.strokes, 'inserting trainer preserves handwriting');
    assert.deepEqual(inserted.geometryState, beforeInsert.geometryState, 'inserting trainer preserves construction');
    await mode(pupil, 'trainer');
    const trainer = await negativeFrame(pupil);
    const problem = await trainer.evaluate(() => window.getBoardTrainerState());
    await trainer.locator('#svg g.pt').nth(problem.task.a + 10).click();
    await trainer.locator('#svg g.pt').nth(problem.task.res + 10).click();
    await trainer.locator('#ans').fill(String(problem.task.res));
    await trainer.locator('#check').click();
    await poll(async () => (await work(first.id)).trainerState.phase === 'done', 'inserted trainer completed through UI');
    assert.match(await pupil.locator('#errorNotice').textContent(), /Построение не прошло проверку/, 'later successful trainer edit preserves rejected geometry warning');
    const allMaterials = await work(first.id);
    for (const surface of ['geometry', 'board', 'split', 'trainer']) await mode(pupil, surface);
    assert.deepEqual(await work(first.id), allMaterials, 'material switching changes no saved work');
    await pupil.reload();
    await pupil.locator('#focus').waitFor({ state: 'visible' });
    await mode(pupil, 'geometry'); pupilGeometry = await geometryFrame(pupil);
    await poll(async () => JSON.stringify(await geometry(pupilGeometry)) === JSON.stringify(allMaterials.geometryState), 'reload restores geometry');
    await graphSolutions.assertRestored(pupilGeometry, graphSolutionIds);
    await selectGeometryObject(pupilGeometry, table.id);
    assert.deepEqual(await tableValues(pupilGeometry), ['6', '1', '6'], 'restored table still uses the saved graph parameters');
    await mode(pupil, 'trainer');
    const restoredTrainer = await negativeFrame(pupil);
    assert.equal(await restoredTrainer.evaluate(() => window.getBoardTrainerState().phase), 'done');
    assert.deepEqual((await work(first.id)).strokes, allMaterials.strokes);
    console.log('PASS trainer insertion, all three materials and reload');

    await mode(teacher, 'geometry'); teacherGeometry = await geometryFrame(teacher);
    await teacher.locator('#presentButton').click();
    await poll(async () => { const p = (await read()).presentation; return p.target === first.id && p.surface === 'geometry'; }, 'teacher presents geometry surface');
    await observer.locator('#sheetTabs [data-sheet="presentation"]').click();
    const presentedGeometry = await geometryFrame(observer);
    await poll(async () => JSON.stringify(await geometry(presentedGeometry)) === JSON.stringify(allMaterials.geometryState), 'peer observes presented construction');
    assert.equal(await presentedGeometry.locator('#add-point-form button').isDisabled(), true, 'presented construction read only');
    assert.equal(await presentedGeometry.locator('#slider-list input[data-slider="' + coefficient.id + '"]').isDisabled(), true, 'presented graph parameters read only');
    const observerView = await json(lessonURL, second.studentToken);
    assert.equal(observerView.students.length, 1); assert.equal(observerView.students[0].id, second.id);
    assert.equal(observerView.invites, undefined);
    const denied = await fetch(lessonURL + '/actions', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + second.studentToken },
      body: JSON.stringify({ opId: randomUUID(), type: 'geometry', target: first.id, assignmentId: allMaterials.geometryAssignmentId,
        expectedVersion: allMaterials.geometryVersion, payload: { state: allMaterials.geometryState } })
    });
    assert.equal(denied.status, 403, 'observer cannot write presented peer construction');
    const stale = await fetch(lessonURL + '/actions', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + first.studentToken },
      body: JSON.stringify({ opId: randomUUID(), type: 'geometry', target: first.id, assignmentId: allMaterials.geometryAssignmentId,
        expectedVersion: allMaterials.geometryVersion - 1, payload: { state: allMaterials.geometryState } })
    });
    assert.equal(stale.status, 409, 'stale geometry version is rejected even for the current controller');
    assert.equal((await stale.json()).error, 'GROUP_STATE_CONFLICT', 'geometry version, rather than assignment generation, fences stale writes');
    assert.deepEqual(await work(first.id), allMaterials, 'denied and stale geometry writes do not alter state');
    assert.deepEqual((await work(second.id)).geometryState.objects, [], 'explanation never replaces observer personal construction');
    await teacher.locator('#presentButton').click();
    await poll(async () => (await read()).presentation.target === null, 'presentation explicitly stopped');
    console.log('PASS presented geometry, pupil isolation and denied peer mutation');

    await connectionRecovery(observer, lessonURL);
    assert.deepEqual(await work(first.id), allMaterials, 'read outage and recovery do not alter saved work');
    assert.equal(await pupil.locator('#recoverWorkButton').isVisible(), true, 'actual rejected edit remains recoverable after later successful writes');
    assert.match(await pupil.locator('#errorNotice').textContent(), /Построение не прошло проверку/, 'successful later writes do not erase the actual rejection warning');
    assert.equal(await pupil.locator('#connectionStatus').textContent(), 'Есть отклонённые действия', 'reload must not claim all work saved while rejected edits remain');
    console.log('PASS connection recovery distinguishes transient read failure from rejected work');

    await teacher.locator('#historyButton').click();
    await teacher.locator('#historyPanel').waitFor({ state: 'visible' });
    await mode(teacher, 'geometry');
    const historyGeometry = await geometryFrame(teacher);
    assert.equal(await historyGeometry.locator('#add-point-form button').isDisabled(), true, 'history geometry read only');
    await graphSolutions.assertRestored(historyGeometry, graphSolutionIds);
    assert.equal(await historyGeometry.locator('[data-tool="functionRoot"]').isDisabled(), true);
    assert.deepEqual(await work(first.id), allMaterials, 'history never mutates saved materials');
    await teacher.locator('#historyExit').click();

    await observer.locator('#sheetTabs [data-sheet="mine"]').click();
    for (const page of [teacher, pupil]) {
      await mode(page, 'geometry');
      for (const width of [320, 1280]) {
        await assertFits(page, width);
        const child = await geometryFrame(page);
        await poll(() => child.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'geometry frame fits at ' + width);
        const field = await child.locator('#geometry-board').boundingBox();
        assert.ok(field && field.width >= 240 && field.height >= 280, 'usable geometry at ' + width);
      }
    }
    await teacher.screenshot({ path: path.join(ARTIFACTS, 'unified-geometry-desktop.png'), fullPage: true });
    await pupil.setViewportSize({ width: 320, height: 900 });
    await pupil.screenshot({ path: path.join(ARTIFACTS, 'unified-geometry-mobile.png'), fullPage: true });
    console.log('PASS read-only history and 320/1280 layouts');

    await api.stop(); api = await backend(port, store);
    assert.deepEqual(await work(first.id), allMaterials, 'server restart restores all materials and version fences');
    await pupil.reload(); await pupil.locator('#focus').waitFor({ state: 'visible' });
    await mode(pupil, 'geometry');
    const afterRestart = await geometryFrame(pupil);
    assert.deepEqual(await geometry(afterRestart), allMaterials.geometryState);
    await graphSolutions.assertRestored(afterRestart, graphSolutionIds);
    await pupil.setViewportSize({ width: 1280, height: 900 });
    await mode(teacher, 'board'); await mode(pupil, 'board');
    await poll(async () => (await Promise.all([teacher, pupil].map(page => page.locator('#penButton').isDisabled()))).every(disabled => !disabled), 'both participants reconnect before concurrent handwriting');
    const beforeConcurrentInk = (await work(first.id)).strokes;
    const concurrentPosts = Promise.all([teacher, pupil].map(page => page.waitForRequest(request =>
      request.url() === lessonURL + '/actions' && request.method() === 'POST' && request.postDataJSON()?.type === 'stroke')));
    const [posts] = await Promise.all([concurrentPosts, draw(teacher), draw(pupil)]);
    assert.equal(new Set(posts.map(request => request.postDataJSON().opId)).size, 2, 'both pointer gestures enqueue distinct strokes');
    await poll(async () => (await work(first.id)).strokes.length === beforeConcurrentInk.length + 2, 'simultaneous teacher and pupil strokes both survive');
    const concurrentInk = (await work(first.id)).strokes;
    assert.equal(new Set(concurrentInk.slice(-2).map(stroke => stroke.author)).size, 2, 'concurrent ink retains separate authors');
    assert.deepEqual((await work(first.id)).geometryState, allMaterials.geometryState, 'concurrent ink preserves geometry');
    assert.deepEqual((await work(first.id)).trainerState, allMaterials.trainerState, 'concurrent ink preserves trainer');
    assert.equal((await work(second.id)).strokes.length, 0, 'concurrent ink never leaks into the other pupil workspace');
    console.log('PASS simultaneous teacher/pupil handwriting retains both authors and all other materials');
    await presentationRetarget({teacher, pupil, observer, read, work, first, second});
    for (const page of [teacher, ...pupils]) {
      for (const frame of page.frames().slice(1)) {
        const url = new URL(frame.url());
        assert.equal(url.searchParams.has('token'), false); assert.equal(url.hash, '');
        assert.ok(!created.invites.some(i => frame.url().includes(i.studentToken)) && !frame.url().includes(teacherToken), 'credentials never enter iframe URL');
      }
    }
    // Setup checks the configured default before the test fills its local API.
    // That capability-only probe was aborted above; it is not a runtime asset.
    const defaultProbe = 'https://mathexam-board-ladynata.msk1.amvera.tech/api/group-lessons/status';
    const outside = requests.filter(raw => raw !== defaultProbe && !['127.0.0.1', 'localhost'].includes(new URL(raw).hostname));
    assert.deepEqual(outside, [], 'no external editor or runtime requests');
    assert.deepEqual(errors, [], 'no page errors');
    console.log('PASS server restart, credential-free frames and local runtime assets');
    console.log('UNIFIED_BOARD_BROWSER_READY');
  } finally {
    for (const context of contexts) await context.close().catch(() => {});
    if (browser) await browser.close();
    if (api) await api.stop();
    await site.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
