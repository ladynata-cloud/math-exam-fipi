'use strict';

// Two independent lessons with the real client, server, drawing tools and SDK.
// Drop one application event or stall an established WebSocket on loopback.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createRequire } = require('node:module');
const net = require('node:net');
const path = require('node:path');
const { test, before, after } = require('node:test');
const { setTimeout: wait } = require('node:timers/promises');
const { isDeepStrictEqual } = require('node:util');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const backend = path.join(root, 'board-server');
const express = createRequire(path.join(backend, 'package.json'))('express');
const host = '127.0.0.1';
const origin = port => 'http://' + host + ':' + port;
let browser, site, server, boardPort, siteOrigin;

before(async () => {
  const app = express();
  for (const folder of ['trainers', 'learning', 'assets']) {
    app.use('/' + folder, express.static(path.join(root, folder)));
  }
  app.get('/favicon.ico', (_req, res) => res.sendStatus(204));
  site = app.listen(0, host);
  await once(site, 'listening');
  siteOrigin = origin(site.address().port);
  const port = net.createServer().listen(0, host);
  await once(port, 'listening');
  boardPort = port.address().port;
  await new Promise(resolve => port.close(resolve));
  server = spawn(process.execPath, ['index.js'], {
    cwd: backend, stdio: 'ignore',
    env: { HOST: host, PORT: String(boardPort), NODE_ENV: 'test', CORS_ALLOWED_ORIGINS: siteOrigin }
  });
  const deadline = Date.now() + 15000;
  while (true) {
    assert(server.exitCode === null && Date.now() < deadline, 'local board server must be ready');
    const health = await fetch(origin(boardPort) + '/health', { signal: AbortSignal.timeout(1000) }).catch(() => null);
    if (health?.ok) break;
    await wait(100);
  }
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || process.env.BROWSER_EXECUTABLE_PATH,
    headless: true, args: ['--no-sandbox']
  });
});

after(async () => {
  await browser?.close();
  server?.kill('SIGTERM');
  site?.close();
});

async function lesson(t, teacherServer = origin(boardPort)) {
  const errors = [];
  let creations = 0;
  async function tab(allowedServer) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    t.after(() => page.context().close());
    const context = page.context();
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (![siteOrigin, allowedServer].includes(url.origin) && !['data:', 'blob:'].includes(url.protocol)) {
        errors.push('unexpected network request');
        return route.abort();
      }
      if (url.pathname === '/api/rooms' && route.request().method() === 'POST') creations++;
      return route.continue();
    });
    await context.routeWebSocket(url => url.origin !== allowedServer.replace(/^http/, 'ws'), ws => {
      errors.push('unexpected WebSocket');
      return ws.close();
    });
    page.on('pageerror', error => errors.push(error.name));
    page.on('response', response => { if (response.status() >= 400) errors.push('HTTP ' + response.status()); });
    page.setDefaultTimeout(15000);
    return page;
  }
  const teacher = await tab(teacherServer), pupil = await tab(origin(boardPort));
  const ready = page => page.waitForFunction(() => typeof roomReady === 'function' && roomReady() &&
    document.querySelector('#mirrorStatus')?.dataset.mirrorStatus === 'connected');
  await teacher.goto(siteOrigin + '/trainers/trainer-board.html?server=' + encodeURIComponent(teacherServer));
  await teacher.locator('#openShare').click();
  await teacher.locator('#createRoom').click();
  await ready(teacher);
  const invitation = new URL(await teacher.locator('#studentLink').inputValue());
  await teacher.locator('#sharePanel [data-close-panel]').click();
  // The pupil bypasses the teacher's relay.
  assert(invitation.origin === siteOrigin);
  invitation.searchParams.set('server', origin(boardPort));
  await pupil.goto(invitation.href);
  await ready(pupil);
  await teacher.waitForFunction(() => shared.participants.every(p => p.connected));
  await teacher.locator('#trainerFrame').evaluate(frame => {
    const child = frame.contentWindow, { task } = child.getBoardTrainerState();
    child.clickPoint(task.a);
    child.clickPoint(task.res);
  });
  await teacher.frameLocator('#trainerFrame').locator('#ans').fill('31');
  await pupil.waitForFunction(() => document.querySelector('#trainerFrame').contentDocument.querySelector('#ans').value === '31');
  for (const page of [teacher, pupil]) {
    await page.evaluate(() => {
      const stats = window.__transport = { checks: 0, refreshes: 0, sentData: false };
      shared.socket.onAnyOutgoing((name, ...args) => {
        if (name === 'room:check') {
          stats.checks++;
          if (args.some(arg => typeof arg !== 'function')) stats.sentData = true;
        }
        if (name === 'room:state') stats.refreshes++;
      });
    });
  }
  return { teacher, pupil, async verify() {
    assert.equal(creations, 1, 'no extra room was created');
    assert.deepEqual(errors, []);
    for (const page of [teacher, pupil]) {
      assert(await page.evaluate(() => {
        const history = document.querySelector('#connectionHistory').textContent;
        return !window.__transport.sentData && ![shared.roomId, shared.token, shared.studentToken]
          .some(value => value && history.includes(value));
      }), 'health checks carry no data and connection history contains no room credentials');
    }
  } };
}

async function draw(page, y) {
  const canvas = await page.locator('#canvas').boundingBox();
  const before = await page.evaluate(() => publicSnapshot().pages[0].strokes.length);
  await page.mouse.move(canvas.x + 110, canvas.y + y);
  await page.mouse.down();
  await page.mouse.move(canvas.x + 220, canvas.y + y + 25, { steps: 6 });
  await page.mouse.up();
  const ids = await strokeIds(page);
  assert.equal(ids.length, before + 1, 'real pointer input produced a stroke');
  return ids.at(-1);
}

const strokeIds = page => page.evaluate(() => publicSnapshot().pages[0].strokes.map(item => item.objectId));
const snapshot = page => page.evaluate(() => {
  const board = structuredClone(publicSnapshot());
  // Timestamps are assigned by the server. Keep all other stroke fields.
  for (const sheet of board.pages) for (const stroke of sheet.strokes) delete stroke.createdAt;
  return { board, control: shared.control, version: shared.controlVersion, room: shared.roomId };
});
async function checkBoth(teacher, pupil, expected) {
  for (const page of [teacher, pupil]) {
    assert(isDeepStrictEqual(await snapshot(page), expected), 'both boards have the intended pages, ink, room and turn');
    assert.equal(await page.evaluate(() => canWrite()), page === teacher);
    assert.equal(await page.frameLocator('#trainerFrame').locator('#ans').inputValue(), '31');
  }
}

test('one missing stroke is repaired in order on the same connection without resetting the trainer', async t => {
  const { teacher, pupil, verify } = await lesson(t);
  // Start just after a healthy check so both marks arrive in the next interval.
  await pupil.waitForFunction(() => window.__transport.checks > 0);
  const initial = await snapshot(teacher);
  await pupil.evaluate(() => {
    const socket = shared.socket, deliver = socket.emitEvent.bind(socket), stats = window.__transport;
    stats.initial = socket.id;
    stats.document = document.querySelector('#trainerFrame').contentDocument;
    stats.applied = 0;
    stats.document.defaultView.addEventListener('message', event => {
      if (event.data?.type === 'mathexam:apply-trainer-state') stats.applied++;
    });
    socket.emitEvent = event => {
      if (event[0] !== 'board:stroke-end') return deliver(event);
      socket.emitEvent = deliver;
      stats.dropped = event[1].stroke.objectId;
    };
  });
  const first = await draw(teacher, 100), second = await draw(teacher, 185);
  await pupil.waitForFunction(id => publicSnapshot().pages[0].strokes.some(s => s.objectId === id), second);
  assert.equal(await pupil.evaluate(() => window.__transport.dropped), first);
  assert.deepEqual(await strokeIds(pupil), [second], 'the first completed stroke was missing');
  const start = Date.now();
  await pupil.waitForFunction(() => window.__transport.refreshes > 0 && publicSnapshot().pages[0].strokes.length === 2);
  t.diagnostic('Time from observed gap to ordered sheet: ' + (Date.now() - start) + ' ms');
  assert.deepEqual(await strokeIds(pupil), [first, second], 'repair fills the gap without replaying the second stroke');
  await checkBoth(teacher, pupil, { ...initial, board: (await snapshot(teacher)).board });
  assert(await pupil.evaluate(() => {
    const stats = window.__transport;
    return shared.socket.id === stats.initial && stats.document === document.querySelector('#trainerFrame').contentDocument &&
      !stats.applied && stats.refreshes === 1;
  }), 'one sheet refresh, no reconnect or trainer reload/reapplication');
  await verify();
});

test('a silent connection is replaced before normal ping expiry and unsent ink stays private', async t => {
  const connections = new Map();
  let websocket;
  const relay = net.createServer(client => {
    const upstream = net.createConnection(boardPort, host);
    connections.set(client, upstream);
    // Isolate only the upgraded stream. Chromium can reuse a previous HTTP
    // connection for the new handshake, which should remain reachable.
    client.on('data', function upgraded(chunk) {
      const line = chunk.toString('ascii', 0, 160);
      if (line.startsWith('GET /socket.io/') && line.includes('transport=websocket')) {
        websocket = client;
        client.off('data', upgraded);
      }
    });
    client.on('error', () => client.destroy());
    upstream.on('error', () => upstream.destroy());
    client.once('close', () => { connections.delete(client); upstream.destroy(); });
    upstream.once('close', () => client.destroy());
    client.pipe(upstream).pipe(client);
  }).listen(0, host);
  await once(relay, 'listening');
  t.after(() => {
    relay.close();
    for (const client of connections.keys()) client.destroy();
  });
  const { teacher, pupil, verify } = await lesson(t, origin(relay.address().port));
  await teacher.waitForFunction(() => shared.socket.io.engine.transport.name === 'websocket');
  const committed = await draw(teacher, 95);
  await pupil.waitForFunction(() => publicSnapshot().pages[0].strokes.length === 1);
  const expected = await snapshot(teacher);
  await checkBoth(teacher, pupil, expected);
  const old = await teacher.evaluate(() => shared.socket.id);
  // Leave the established TCP connection open. No close or error notification
  // goes to either endpoint. Fresh sockets can reach the backend immediately.
  const start = Date.now();
  const stalled = connections.get(websocket);
  assert(stalled, 'teacher has an established WebSocket through the relay');
  websocket.unpipe(stalled);
  stalled.unpipe(websocket);
  const local = await draw(teacher, 175);
  assert.deepEqual(await strokeIds(pupil), [committed]);
  await teacher.waitForFunction(id => roomReady() && shared.socket.id !== id, old, { timeout: 20000 });
  const elapsed = Date.now() - start;
  t.diagnostic('Time from silent transport stall to authenticated rejoin: ' + elapsed + ' ms');
  assert(elapsed < 22000, 'rejoin precedes the normal Socket.IO heartbeat timeout');
  assert(await teacher.evaluate(() => window.__transport.checks > 0), 'a board check ran before rejoining');
  await teacher.locator('#roomRecoveryDownload').waitFor({ state: 'visible' });
  assert(await teacher.evaluate(id => {
    const raw = sessionStorage.getItem(RECOVERY_KEY);
    const data = JSON.parse(raw);
    return data?.copies.length === 1 && data.copies[0].snapshot.pages[0].strokes.at(-1).objectId === id &&
      !raw.includes(shared.token) && !raw.includes(shared.studentToken);
  }, local), 'the unconfirmed mark is recoverable in the teacher tab without credentials');
  await checkBoth(teacher, pupil, expected);
  const next = await draw(teacher, 235);
  await pupil.waitForFunction(id => publicSnapshot().pages[0].strokes.some(s => s.objectId === id), next);
  assert.deepEqual(await strokeIds(pupil), [committed, next], 'no private replay or duplicates after new writing');
  await checkBoth(teacher, pupil, await snapshot(teacher));
  await verify();
});
