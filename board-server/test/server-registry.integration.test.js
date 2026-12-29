'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { io: createSocketClient } = require('socket.io-client');

const serverDir = path.resolve(__dirname, '..');
const manifestPath = path.resolve(serverDir, '../trainers/board-compat.json');
const {expectedMirrors, expectedDigest} = require('../../tools/fixtures/board-registry-expectations.cjs');
const committedManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function waitForHealth(baseUrl, child, output) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`server exited early (${child.exitCode}): ${output.stderr}`);
    }
    try {
      const response = await fetch(`${baseUrl}/health`, { cache: 'no-store' });
      if (response.ok) return;
    } catch (_error) {
      // The process may still be binding its port.
    }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error(`server startup timed out: ${output.stderr}`);
}

async function startServer(registryPath, runtimeServerDir = serverDir) {
  const port = await freePort();
  const output = { stdout: '', stderr: '' };
  const env = {
    ...process.env,
    HOST: '127.0.0.1',
    PORT: String(port)
  };
  delete env.TRAINER_REGISTRY_PATH;
  delete env.PROGRESS_STORE_PATH;
  delete env.PROGRESS_PERSISTENCE_CONFIRMED;
  if (registryPath) env.TRAINER_REGISTRY_PATH = registryPath;
  if (runtimeServerDir !== serverDir) {
    env.NODE_PATH = [path.join(serverDir, 'node_modules'), env.NODE_PATH]
      .filter(Boolean)
      .join(path.delimiter);
  }
  const child = spawn(process.execPath, ['index.js'], {
    cwd: runtimeServerDir,
    env,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  child.stdout.on('data', chunk => { output.stdout += chunk; });
  child.stderr.on('data', chunk => { output.stderr += chunk; });
  const baseUrl = `http://127.0.0.1:${port}`;
  await waitForHealth(baseUrl, child, output);
  return {
    baseUrl,
    output,
    async stop() {
      if (child.exitCode !== null) return;
      child.kill();
      await Promise.race([
        new Promise(resolve => child.once('exit', resolve)),
        new Promise(resolve => setTimeout(resolve, 2000))
      ]);
      if (child.exitCode === null) child.kill('SIGKILL');
    }
  };
}

async function temporaryFile(content, callback) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mathexam-server-registry-'));
  const file = path.join(directory, 'board-compat.json');
  fs.writeFileSync(file, content, 'utf8');
  try {
    return await callback(file);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

function waitForSocketEvent(socket, event, predicate = () => true, timeoutMs = 2500) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, listener);
      reject(new Error(`timed out waiting for ${event}`));
    }, timeoutMs);
    function listener(payload) {
      if (!predicate(payload)) return;
      clearTimeout(timer);
      socket.off(event, listener);
      resolve(payload);
    }
    socket.on(event, listener);
  });
}

function expectNoSocketEvent(socket, event, action, timeoutMs = 250) {
  return new Promise((resolve, reject) => {
    const listener = payload => {
      clearTimeout(timer);
      socket.off(event, listener);
      reject(new Error(`unexpected ${event}: ${JSON.stringify(payload)}`));
    };
    const timer = setTimeout(() => {
      socket.off(event, listener);
      resolve();
    }, timeoutMs);
    socket.on(event, listener);
    action();
  });
}

async function connectParticipant(baseUrl, room, role) {
  const token = role === 'teacher' ? room.teacherToken : room.studentToken;
  const socket = createSocketClient(baseUrl, {
    autoConnect: false,
    forceNew: true,
    reconnection: false,
    transports: ['websocket', 'polling']
  });
  const connected = waitForSocketEvent(socket, 'connect');
  socket.connect();
  await connected;
  const roomState = waitForSocketEvent(socket, 'room:state');
  socket.emit('room:join', { roomId: room.roomId, role, token, proto: 2 });
  return { socket, token, state: await roomState };
}

async function createRoom(baseUrl) {
  const response = await fetch(`${baseUrl}/api/rooms`, { method: 'POST' });
  assert.equal(response.status, 201);
  return response.json();
}

function authPayload(room, participant, extra = {}) {
  return { roomId: room.roomId, token: participant.token, ...extra };
}

const probe = socket => socket.timeout(6500).emitWithAck('room:probe');

async function probeFixture(t) {
  const server = await startServer();
  const sockets = [];
  t.after(async () => {
    for (const socket of sockets) socket.disconnect();
    await server.stop();
  });
  const room = await createRoom(server.baseUrl);
  async function join(role, target = room) {
    const { socket } = await connectParticipant(server.baseUrl, target, role);
    sockets.push(socket);
    return socket;
  }
  return { room, baseUrl: server.baseUrl, join };
}

test('room probe reaches only joined tabs of the opposite role and leaves the sheet and turn intact', async t => {
  const { baseUrl, room, join } = await probeFixture(t);
  const teacher = await join('teacher');
  const duplicate = await join('teacher');
  const other = await join('student', await createRoom(baseUrl));
  const checkedTabs = [];
  duplicate.on('room:peer-check', ack => { checkedTabs.push('duplicate'); ack(false); });
  other.on('room:peer-check', ack => { checkedTabs.push('other'); ack(true); });
  const unjoined = createSocketClient(baseUrl, { forceNew: true, reconnection: false });
  t.after(() => unjoined.disconnect());
  await waitForSocketEvent(unjoined, 'connect');
  assert.deepEqual(await probe(unjoined), { status: 'unavailable' });
  assert.deepEqual(await unjoined.timeout(2500).emitWithAck('room:probe', {
    roomId: room.roomId, token: room.teacherToken
  }), { status: 'unavailable' });
  assert.deepEqual(await probe(teacher), { status: 'offline' });

  const student = await join('student');
  const another = await join('student');
  teacher.emit('board:stroke-end', {
    pageIndex: 0, stroke: { kind: 'path', points: [{ x: 1, y: 1 }, { x: 2, y: 2 }] }
  });
  teacher.emit('control:grant', {});
  const state = () => {
    const response = waitForSocketEvent(teacher, 'room:state');
    teacher.emit('room:state');
    return response;
  };
  const before = await state();
  assert.equal(before.state.pages[0].strokes.length, 1);
  assert.equal(before.state.control, before.state.participants.find(p => p.role === 'student').id);
  let requests = 0;
  student.on('room:peer-check', (...args) => {
    requests++;
    assert.equal(args.length, 1, 'the peer receives only an ack function');
    args[0](true);
  });
  another.on('room:peer-check', ack => ack(false));
  teacher.on('room:peer-check', ack => ack(true));
  assert.deepEqual(await teacher.timeout(2500).emitWithAck('room:probe', { role: 'teacher' }), { status: 'unavailable' });
  assert.deepEqual(await probe(teacher), { status: 'ok' });
  assert.deepEqual(await probe(duplicate), { status: 'busy' });
  assert.deepEqual(checkedTabs, []);
  const duplicateChecked = waitForSocketEvent(duplicate, 'room:peer-check');
  assert.deepEqual(await probe(student), { status: 'ok' });
  await duplicateChecked;
  assert.deepEqual(await state(), before);
  assert.equal(requests, 1);
  assert.deepEqual(checkedTabs, ['duplicate']);
});

test('room probe times out on legacy tabs and accepts only a literal true confirmation', async t => {
  const { join } = await probeFixture(t);
  const teacher = await join('teacher');
  const student = await join('student');
  teacher.on('room:peer-check', ack => ack({ ready: true }));
  assert.deepEqual(await probe(student), { status: 'timeout' });
  const pending = probe(teacher);
  assert.deepEqual(await probe(teacher), { status: 'busy' });
  assert.deepEqual(await pending, { status: 'timeout' });
});

test('room probe drops delayed acknowledgements after either socket changes rooms', async t => {
  const { baseUrl, join } = await probeFixture(t);
  const teacher = await join('teacher');
  const student = await join('student');
  const second = await createRoom(baseUrl);
  const firstCheck = waitForSocketEvent(student, 'room:peer-check');
  const reverseCheck = waitForSocketEvent(teacher, 'room:peer-check');
  const first = probe(teacher), reverse = probe(student);
  const [studentAck, teacherAck] = await Promise.all([firstCheck, reverseCheck]);
  const joined = waitForSocketEvent(student, 'room:state');
  student.emit('room:join', { roomId: second.roomId, role: 'student', token: second.studentToken, proto: 2 });
  await joined;
  studentAck(true);
  teacherAck(true);
  assert.deepEqual(await first, { status: 'timeout' });
  assert.deepEqual(await reverse, { status: 'unavailable' });
});

async function readRoom(socket) {
  const response = waitForSocketEvent(socket, 'room:state');
  socket.emit('room:state');
  return (await response).state;
}

function rejoin(socket, room, role) {
  const response = waitForSocketEvent(socket, 'room:state');
  const token = role === 'teacher' ? room.teacherToken : room.studentToken;
  socket.emit('room:join', { roomId: room.roomId, role, token, proto: 2 });
  return response;
}

test('the room check returns sheet metadata only, bound to the current session', async t => {
  const { room, baseUrl, join } = await probeFixture(t);
  const teacher = await join('teacher');
  const pupil = await join('student');
  const check = socket => socket.timeout(3000).emitWithAck('room:check');
  const outside = createSocketClient(baseUrl, { reconnection: false });
  t.after(() => outside.disconnect());
  assert.equal(await check(outside), null);
  const { boardSync } = await rejoin(pupil, room, 'student');
  assert.equal(boardSync, 1);
  const empty = await check(pupil);
  const stroke = { objectId: 'teacher-mark', kind: 'text', text: 'private work' };
  teacher.emit('board:text-add', { pageIndex: 0, stroke });
  const before = await readRoom(teacher);
  const expected = { currentPage: 0, control: before.control, controlVersion: before.controlVersion,
    pages: [[before.pages[0].id, 'grid', 1, stroke.objectId]] };
  assert.deepEqual(await check(pupil), expected);
  assert.deepEqual(await check(teacher), expected);
  assert.deepEqual(await readRoom(teacher), before, 'checking changes neither the sheet nor the turn');
  teacher.emit('board:stroke-undo', { pageIndex: 0 });
  assert.deepEqual(await check(teacher), empty);
  const other = await createRoom(baseUrl);
  await rejoin(pupil, other, 'student');
  assert.equal((await check(pupil)).pages[0][0], other.state.pages[0].id);
});

test('only a successful room switch releases the old turn, presence and event stream', async t => {
  const { baseUrl, room, join } = await probeFixture(t);
  const other = await createRoom(baseUrl);
  const teacher = await join('teacher');
  const student = await join('student');
  const teacherB = await join('teacher', other);
  const grant = waitForSocketEvent(student, 'control:changed');
  teacher.emit('control:grant', {});
  const firstTurn = await grant;
  const repeated = await rejoin(student, room, 'student');
  assert.equal(repeated.control, firstTurn.control);
  assert.equal(repeated.controlVersion, firstTurn.controlVersion);
  assert.equal(repeated.state.participants.find(p => p.role === 'student').onlineCount, 1);

  const rejected = waitForSocketEvent(student, 'room:error');
  student.emit('room:join', { roomId: other.roomId, role: 'student', token: 'invalid' });
  await rejected;
  const retained = await readRoom(student);
  assert.equal(retained.roomId, room.roomId);
  assert.equal(retained.control, firstTurn.control);
  const received = waitForSocketEvent(student, 'board:bg-change');
  teacher.emit('board:bg-change', { pageIndex: 0, bg: 'lined' });
  await received;
  assert.equal((await readRoom(teacher)).control, firstTurn.control);

  const notices = [];
  teacher.on('participants:state', data => notices.push(data.participants.find(p => p.role === 'student').onlineCount));
  teacher.on('control:changed', data => notices.push(data.control));
  await rejoin(student, other, 'student');
  const oldRoom = await readRoom(teacher);
  const oldStudent = oldRoom.participants.find(p => p.role === 'student');
  assert.equal(oldStudent.onlineCount, 0);
  assert.equal(oldStudent.connected, false);
  assert.equal(oldRoom.control, room.state.control);
  assert.equal(oldRoom.controlVersion, firstTurn.controlVersion + 1);
  assert.deepEqual(notices, [0, room.state.control]);
  assert.deepEqual(await probe(teacher), { status: 'offline' });
  // Observe both rooms in a known order, without sleeping for a missing event.
  const updates = [];
  student.on('board:bg-change', data => updates.push(data.bg));
  teacher.emit('board:bg-change', { pageIndex: 0, bg: 'blank' });
  assert.equal((await readRoom(teacher)).pages[0].bg, 'blank');
  const newUpdate = waitForSocketEvent(student, 'board:bg-change', data => data.bg === 'lined');
  teacherB.emit('board:bg-change', { pageIndex: 0, bg: 'lined' });
  await newUpdate;
  assert.deepEqual(updates, ['lined']);
});

test('role changes count each tab once and return the turn only after the last student leaves', async t => {
  const { room, join } = await probeFixture(t);
  const teacher = await join('teacher');
  const first = await join('student');
  const second = await join('student');
  const grant = waitForSocketEvent(first, 'control:changed');
  teacher.emit('control:grant', {});
  const studentTurn = await grant;
  const counts = state => Object.fromEntries(state.participants.map(p => [p.role, p.onlineCount]));
  await rejoin(first, room, 'teacher');
  const stillOnline = await readRoom(teacher);
  assert.deepEqual(counts(stillOnline), { teacher: 2, student: 1 });
  assert.equal(stillOnline.control, studentTurn.control);
  await rejoin(second, room, 'teacher');
  const left = await readRoom(teacher);
  assert.deepEqual(counts(left), { teacher: 3, student: 0 });
  assert.equal(left.control, room.state.control);
  assert.equal(left.controlVersion, studentTurn.controlVersion + 1);
  const changed = waitForSocketEvent(teacher, 'participants:state');
  first.disconnect();
  assert.deepEqual(counts(await changed), { teacher: 2, student: 0 });
});

test('a forced turn change reconciles the old writer once before new strokes arrive', async t => {
  const { join } = await probeFixture(t);
  const teacher = await join('teacher'), pupil = await join('student');
  const given = waitForSocketEvent(pupil, 'control:changed');
  teacher.emit('control:grant', {});
  await given;
  const ink = { pageIndex: 0, stroke: { kind: 'path', points: [{ x: 20, y: 10 }] } };
  const written = waitForSocketEvent(teacher, 'board:stroke-end');
  pupil.emit('board:stroke-end', ink);
  const accepted = (await written).stroke;
  const order = [];
  for (const name of ['control:changed', 'board:page-state', 'board:stroke-end']) {
    pupil.on(name, () => order.push(name));
  }
  const sync = waitForSocketEvent(pupil, 'board:page-state');
  const next = waitForSocketEvent(pupil, 'board:stroke-end');
  teacher.emit('control:revoke', {});
  teacher.emit('control:revoke', {});
  teacher.emit('board:stroke-end', ink);
  assert.deepEqual((await sync).page.strokes, [accepted]);
  const after = (await next).stroke;
  pupil.emit('board:clear-page', { pageIndex: 0 });
  assert.deepEqual((await readRoom(pupil)).pages[0].strokes, [accepted, after]);
  assert.deepEqual(order, ['control:changed', 'board:page-state', 'board:stroke-end']);
});

test('commands from an earlier turn cannot change the page or surrender a newly granted turn', async t => {
  const { join } = await probeFixture(t);
  const teacher = await join('teacher'), student = await join('student');
  const first = waitForSocketEvent(student, 'control:changed');
  teacher.emit('control:grant', {});
  const previous = await first;
  const ink = { pageIndex: 0, stroke: { kind: 'text', text: 'lesson' } };
  const written = waitForSocketEvent(teacher, 'board:text-add');
  student.emit('board:text-add', { ...ink, controlVersion: previous.controlVersion });
  await written;
  const current = waitForSocketEvent(student, 'control:changed', item => item.controlVersion === previous.controlVersion + 2);
  teacher.emit('control:revoke', {});
  teacher.emit('board:text-add', ink);
  teacher.emit('control:grant', {});
  const granted = await current;
  const expected = await readRoom(student);
  assert.equal(expected.pages[0].strokes.length, 2);
  for (const name of ['board:text-add', 'board:stroke-undo', 'board:clear-page', 'control:release']) {
    student.emit(name, { ...ink, controlVersion: previous.controlVersion });
    assert.deepEqual(await readRoom(student), expected);
  }
  student.emit('control:release', { controlVersion: granted.controlVersion });
  assert.notEqual((await readRoom(student)).control, granted.control);
});

test('drawing events relay only the drawing fields, including legacy text and object forms', async t => {
  const { room, join } = await probeFixture(t);
  const teacher = await join('teacher');
  const student = await join('student');
  const points = [{ x: 1, y: 2 }, { x: 3, y: 4 }];
  async function draw(event, data) {
    const response = waitForSocketEvent(student, event);
    teacher.emit(event, {
      roomId: room.roomId, token: room.teacherToken, internal: 'private', pageIndex: 0, ...data
    });
    const delivered = await response;
    assert.deepEqual(Object.keys(delivered).sort(), ['pageIndex', ...Object.keys(data)].sort());
    assert.equal(delivered.pageIndex, 0);
    return delivered;
  }
  const path = { kind: 'path', points };
  const start = await draw('board:stroke-start', { stroke: path });
  assert.equal(start.stroke.authorId, room.state.control);
  assert.deepEqual(start.stroke.points, points);
  for (const update of [{ kind: 'path', points }, { kind: 'line', end: points[1] }]) {
    assert.deepEqual(await draw('board:stroke-points', update), { pageIndex: 0, ...update });
  }
  const end = await draw('board:stroke-end', { stroke: path });
  assert.deepEqual(end.stroke.points, points);
  const objects = [end.stroke];
  for (const key of ['stroke', 'text', 'object']) {
    const delivered = await draw('board:text-add', { [key]: { kind: 'text', text: key } });
    assert.equal(delivered[key].authorId, room.state.control);
    assert.equal(delivered[key].text, key);
    objects.push(delivered[key]);
  }
  assert.deepEqual((await readRoom(student)).pages[0].strokes, objects);
});

function bridgeState(room, participant, trainerId, state, extra = {}) {
  return authPayload(room, participant, {
    trainerId,
    trainer: trainerId,
    protocolVersion: 1,
    trainerVersion: '1.0.0',
    stateSchemaVersion: 1,
    state,
    ...extra
  });
}

test('valid registry endpoint, health, CORS, and room API are compatible', async t => {
  const server = await startServer();
  t.after(() => server.stop());

  const endpoint = await fetch(`${server.baseUrl}/api/trainer-registry`, {
    headers: { Origin: 'https://mathexam.space' },
    cache: 'no-store'
  });
  assert.equal(endpoint.status, 200);
  assert.match(endpoint.headers.get('cache-control') || '', /no-store/i);
  assert.equal(endpoint.headers.get('access-control-allow-origin'), 'https://mathexam.space');
  const registry = await endpoint.json();
  assert.equal(registry.schemaVersion, 1);
  assert.match(registry.digest, /^sha256:[0-9a-f]{64}$/);
  assert.deepEqual(registry.trainers, expectedMirrors(committedManifest));
  assert.equal(registry.digest, expectedDigest(committedManifest));

  const localhostCors = await fetch(`${server.baseUrl}/api/trainer-registry`, {
    headers: { Origin: 'http://localhost:5173' },
    cache: 'no-store'
  });
  assert.equal(localhostCors.status, 200);
  assert.equal(localhostCors.headers.get('access-control-allow-origin'), 'http://localhost:5173');

  const healthResponse = await fetch(`${server.baseUrl}/health`, { cache: 'no-store' });
  assert.equal(healthResponse.status, 200);
  const health = await healthResponse.json();
  assert.equal(health.ok, true);
  assert.equal(typeof health.rooms, 'number');
  assert.equal(typeof health.serverStartedAt, 'string');
  assert.equal(typeof health.roomTtlMs, 'number');
  assert.equal(typeof health.roomCleanupIntervalMs, 'number');
  assert.equal(health.features.roomTtlCleanup, true);
  assert.equal(health.features.boardSync, 1);
  assert.equal(health.registryLoaded, true);
  assert.equal(health.registrySchemaVersion, 1);
  assert.equal(health.registryDigest, registry.digest);
  assert.equal(health.registrySource, 'bundled-default');
  assert.equal(health.registryEntryCount, expectedMirrors(committedManifest).length);
  assert.equal(health.registryError, null);

  const roomResponse = await fetch(`${server.baseUrl}/api/rooms`, { method: 'POST' });
  assert.equal(roomResponse.status, 201);
  const room = await roomResponse.json();
  assert.equal(typeof room.roomId, 'string');
  assert.equal(typeof room.teacherToken, 'string');
  assert.equal(typeof room.studentToken, 'string');
  assert.equal(typeof room.state, 'object');

  const serializedRegistry = JSON.stringify(registry);
  for (const forbidden of ['teacherToken', 'studentToken', 'roomId', 'stack', manifestPath]) {
    assert.equal(serializedRegistry.includes(forbidden), false);
  }
  // These siblings exist in a full checkout (the Render layout). Their 404s
  // prove the cabinet's shared renderer routes remain an explicit allowlist.
  for (const file of ['engine.js', 'board-adapter.js', 'style.css']) {
    const asset = '/geometry-course/textbook/assets/' + file;
    fs.accessSync(path.join(serverDir, '..', asset));
    assert.equal((await fetch(server.baseUrl + asset)).status, 404, asset);
  }
  assert.equal(server.output.stderr.includes('Trainer registry parity check failed'), false);
});

test('invalid registry keeps health and room lifecycle alive', async () => {
  await temporaryFile('{ invalid json', async file => {
    const server = await startServer(file);
    try {
      const endpoint = await fetch(`${server.baseUrl}/api/trainer-registry`, { cache: 'no-store' });
      assert.equal(endpoint.status, 503);
      assert.match(endpoint.headers.get('cache-control') || '', /no-store/i);
      assert.deepEqual(await endpoint.json(), {
        schemaVersion: 1,
        digest: null,
        trainers: [],
        error: 'REGISTRY_JSON_INVALID'
      });

      const healthResponse = await fetch(`${server.baseUrl}/health`, { cache: 'no-store' });
      assert.equal(healthResponse.status, 200);
      const health = await healthResponse.json();
      assert.equal(health.ok, true);
      assert.equal(health.registryLoaded, false);
      assert.equal(health.registryEntryCount, 0);
      assert.equal(health.registryDigest, null);
      assert.equal(health.registryError, 'REGISTRY_JSON_INVALID');

      const roomResponse = await fetch(`${server.baseUrl}/api/rooms`, { method: 'POST' });
      assert.equal(roomResponse.status, 201);
      assert.equal(typeof (await roomResponse.json()).roomId, 'string');
    } finally {
      await server.stop();
    }
  });
});

test('Docker and Render-equivalent runtime layout resolves the bundled manifest', async () => {
  const rootDir = path.resolve(serverDir, '..');
  const dockerfile = fs.readFileSync(path.join(rootDir, 'Dockerfile'), 'utf8');
  assert.match(dockerfile, /WORKDIR \/app\/board-server/);
  assert.match(dockerfile, /COPY board-server\/ \.\//);
  assert.match(dockerfile, /COPY trainers\/board-compat\.json \/app\/trainers\/board-compat\.json/);
  assert.match(dockerfile, /COPY trainers\/spacemath\/model\.js \/app\/trainers\/spacemath\/model\.js/);
  assert.match(dockerfile, /COPY trainers\/spacemath\/expression\.js \/app\/trainers\/spacemath\/expression\.js/);
  assert.match(dockerfile, /FROM node:24\.21\.0-alpine/);
  assert.match(dockerfile, /RUN npm ci --omit=dev --include=optional/);
  for (const folder of ['learning', 'ege-baza/path', 'trainers/oge-basics', 'trainers/motion-grade6']) assert.ok(dockerfile.includes(`COPY ${folder}/ /app/${folder}/`));
  assert.match(dockerfile, /COPY courses\/vilenkin-6-part-1\/math\.js courses\/vilenkin-6-part-1\/learning-contracts\.js \/app\/courses\/vilenkin-6-part-1\//);
  assert.match(dockerfile, /COPY courses\/vilenkin-6-part-1\/data\/ \/app\/courses\/vilenkin-6-part-1\/data\//);
  assert.match(dockerfile, /COPY courses\/vilenkin-6-part-1\/textbook-math\.js courses\/vilenkin-6-part-1\/textbook-learning-contracts\.js \/app\/courses\/vilenkin-6-part-1\//);
  assert.match(dockerfile, /COPY courses\/vilenkin-6-part-1\/textbook-data\/ \/app\/courses\/vilenkin-6-part-1\/textbook-data\//);
  const vilenkinSupportAssets = ['textbook-source-labels.js', 'textbook-support.js', 'textbook-support.css'];
  assert.ok(dockerfile.includes(`COPY ${vilenkinSupportAssets.map(file => 'courses/vilenkin-6-part-1/' + file).join(' ')} /app/courses/vilenkin-6-part-1/`));
  const practiceAssets = ['assistant-service/package.json', 'assistant-service/public/practice-core.js'];
  for (const file of practiceAssets) assert.ok(dockerfile.includes(`COPY ${file} /app/${file}`));
  const textbookContract = 'geometry-course/textbook/learning-contracts.js';
  assert.ok(dockerfile.includes(`COPY ${textbookContract} /app/${textbookContract}`));
  const textbookAssets = ['math-text.js', 'planar-viewer.js'].map(file => 'geometry-course/textbook/assets/' + file);
  assert.ok(dockerfile.includes(`COPY ${textbookAssets.join(' ')} /app/geometry-course/textbook/assets/`));
  assert.match(dockerfile, /ENV PROGRESS_STORE_PATH=\/data\/progress\.json/);
  assert.match(dockerfile, /VOLUME \["\/data"\]/);

  const renderConfig = fs.readFileSync(path.join(rootDir, 'render.yaml'), 'utf8');
  assert.doesNotMatch(renderConfig, /^\s*rootDir:/m);
  assert.match(renderConfig, /npm --prefix board-server ci --include=optional/);
  assert.match(renderConfig, /key: NODE_VERSION\s+value: 24\.21\.0/);
  assert.match(renderConfig, /npm --prefix board-server start/);
  assert.match(renderConfig, /trainers\/board-compat\.json/);

  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mathexam-runtime-layout-'));
  const runtimeServerDir = path.join(directory, 'app', 'board-server');
  const runtimeTrainerDir = path.join(directory, 'app', 'trainers');
  fs.mkdirSync(runtimeServerDir, { recursive: true });
  fs.mkdirSync(runtimeTrainerDir, { recursive: true });
  // Docker copies runtime data files together with server code. In particular,
  // the cabinet assistant catalogue is JSON and must be present in this layout.
  for (const file of fs.readdirSync(serverDir).filter(name => /\.(?:js|json)$/.test(name))) {
    fs.copyFileSync(path.join(serverDir, file), path.join(runtimeServerDir, file));
  }
  fs.copyFileSync(manifestPath, path.join(runtimeTrainerDir, 'board-compat.json'));
  // The group store validates geometry on the server using the same canonical
  // model that Docker bundles. Keep this isolated runtime faithful to the image.
  fs.mkdirSync(path.join(runtimeTrainerDir, 'spacemath'), { recursive: true });
  fs.copyFileSync(path.join(rootDir, 'trainers/spacemath/model.js'), path.join(runtimeTrainerDir, 'spacemath/model.js'));
  fs.copyFileSync(path.join(rootDir, 'trainers/spacemath/expression.js'), path.join(runtimeTrainerDir, 'spacemath/expression.js'));
  const ogeAssets=['oge-task11-graphs-trainer.html','oge-task15-triangles.html','oge-task16-circle.html','oge-task17-quadrilaterals.html','oge-task18-grid.html','task19-visual-data.js','task19-board-session.js','task19-visual-models.js','task19-reference.js','task19-models-triangles.js','task19-models-circles.js','task19-models-lines-polygons.js'];
  for(const file of ogeAssets){assert(dockerfile.includes('trainers/'+file));fs.copyFileSync(path.join(rootDir,'trainers',file),path.join(runtimeTrainerDir,file));}
  for (const folder of ['learning', 'ege-baza/path', 'trainers/oge-basics', 'trainers/motion-grade6']) fs.cpSync(path.join(rootDir, folder), path.join(directory, 'app', folder), { recursive: true });
  for (const file of practiceAssets) { fs.mkdirSync(path.dirname(path.join(directory, 'app', file)), {recursive:true}); fs.copyFileSync(path.join(rootDir,file),path.join(directory,'app',file)); }
  const packagedPractice = await import(require('node:url').pathToFileURL(path.join(directory,'app/assistant-service/public/practice-core.js')));
  const descriptor = {skill:'fractions',level:2,seed:7};
  assert.equal(packagedPractice.gradePractice(descriptor,packagedPractice.generatePractice(descriptor).expected).status,'correct');
  const coursePath = 'courses/vilenkin-6-part-1';
  fs.mkdirSync(path.join(directory, 'app', coursePath), { recursive: true });
  for (const file of ['math.js', 'learning-contracts.js', 'textbook-math.js', 'textbook-learning-contracts.js', ...vilenkinSupportAssets]) fs.copyFileSync(path.join(rootDir, coursePath, file), path.join(directory, 'app', coursePath, file));
  for (const folder of ['data', 'textbook-data']) fs.cpSync(path.join(rootDir, coursePath, folder), path.join(directory, 'app', coursePath, folder), { recursive: true });
  fs.mkdirSync(path.dirname(path.join(directory, 'app', textbookContract)), { recursive: true });
  fs.copyFileSync(path.join(rootDir, textbookContract), path.join(directory, 'app', textbookContract));
  fs.mkdirSync(path.join(directory, 'app', 'geometry-course/textbook/assets'), { recursive: true });
  for (const file of textbookAssets) fs.copyFileSync(path.join(rootDir, file), path.join(directory, 'app', file));

  const server = await startServer(undefined, runtimeServerDir);
  try {
    const health = await (await fetch(`${server.baseUrl}/health`, { cache: 'no-store' })).json();
    assert.equal(health.registryLoaded, true);
    assert.equal(health.registrySource, 'bundled-default');
    assert.equal(health.registryEntryCount, expectedMirrors(committedManifest).length);
    const packagedRegistry = await (await fetch(`${server.baseUrl}/api/trainer-registry`, { cache: 'no-store' })).json();
    assert.deepEqual(packagedRegistry.trainers, expectedMirrors(committedManifest));
    assert.equal(packagedRegistry.digest, expectedDigest(committedManifest));
    assert.equal(health.registryDigest, packagedRegistry.digest);
    const cabinet = await fetch(`${server.baseUrl}/learning/`, { cache: 'no-store' });
    assert.equal(cabinet.status, 200);
    assert.match(cabinet.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    const cabinetHtml = await cabinet.text();
    assert.match(cabinetHtml, /Мой кабинет/);
    // Fetch the actual entry page dependencies, including versioned URLs, from
    // the container-equivalent server. A disk copy alone does not expose a URL.
    const assets = [...cabinetHtml.matchAll(/<(?:script\b[^>]*\bsrc|link\b[^>]*\bhref)="([^"]+)"/g)]
      .map(match => new URL(match[1], server.baseUrl + '/learning/'));
    assert.ok(assets.some(url => url.pathname.endsWith('/grade7-geometry-core-models.js')));
    for (const file of [...textbookAssets, ...['state.js', 'app.js', 'style.css'].map(file => 'learning/atanasyan-first-steps/' + file),
      'learning/ichenskaya-grade7-works/app.js']) {
      assert.ok(assets.some(url => url.pathname === '/' + file), file + ' must be loaded by the cabinet');
    }
    for (const url of assets) {
      assert.equal(url.origin, server.baseUrl);
      const response = await fetch(url);
      assert.equal(response.status, 200, url.pathname);
      assert.match(response.headers.get('cache-control') || '', /no-store/, url.pathname);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff', url.pathname);
      assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin', url.pathname);
      assert.match(response.headers.get('content-security-policy') || '', /script-src 'self'/, url.pathname);
      assert.match(response.headers.get('content-type') || '', url.pathname.endsWith('.js') ? /javascript/ : /text\/css/, url.pathname);
      const expected = fs.readFileSync(path.join(directory, 'app', url.pathname));
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), expected, url.pathname);
    }
    const coursePath = '/learning/atanasyan-first-steps/course.json';
    const courseResponse = await fetch(server.baseUrl + coursePath);
    assert.equal(courseResponse.status, 200, coursePath);
    assert.match(courseResponse.headers.get('content-type') || '', /application\/json/);
    assert.match(courseResponse.headers.get('cache-control') || '', /no-store/);
    assert.equal(courseResponse.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(courseResponse.headers.get('cross-origin-resource-policy'), 'same-origin');
    const courseBytes = Buffer.from(await courseResponse.arrayBuffer());
    assert.deepEqual(courseBytes, fs.readFileSync(path.join(rootDir, coursePath)));
    const course = JSON.parse(courseBytes);
    assert.equal(course.id, 'atanasyan-first-steps');
    assert.equal(course.lessons.length, 255);
    assert.ok(course.lessons.some(lesson => lesson.id === 'atanasyan-7-9-main-160-part-2'));
    for (const file of ['course.json', 'source-manifest.json']) {
      const asset = '/learning/ichenskaya-grade7-works/' + file;
      const response = await fetch(server.baseUrl + asset);
      assert.equal(response.status, 200, asset);
      assert.match(response.headers.get('content-type') || '', /application\/json/);
      assert.match(response.headers.get('cache-control') || '', /no-store/);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin');
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.deepEqual(bytes, fs.readFileSync(path.join(rootDir, asset)));
      const data = JSON.parse(bytes);
      if (file === 'course.json') {
        assert.equal(data.id, 'ichenskaya-grade7-works'); assert.equal(data.lessons.length, 110);
        assert.ok(data.lessons.every(lesson => lesson.status === 'reviewed'));
      } else { assert.equal(data.courseId, 'ichenskaya-grade7-works'); assert.equal(data.entries.length, 110); }
    }
    // Resolve in the copied image layout, not via repository-relative files.
    const copiedResolver = require(path.join(runtimeServerDir, 'assistant-course-context'));
    const companionContext = { courseId: 'ichenskaya-grade7-works', lessonId: 'ichenskaya-7-kr-06-v2-task-04', stepIndex: 0 };
    const companion = copiedResolver.resolveCourseContext(companionContext);
    assert.deepEqual(companion.courseContext, companionContext);
    assert.equal(companion.topic, 'ichenskaya-course-step'); assert(companion.stepCount > 0);
    // Keep the path allowlist: unrelated files and server sources stay private.
    for (const blocked of ['/ege-baza/path/managed-state.js', '/board-server/index.js',
      '/courses/vilenkin-6-part-1/textbook.html', '/courses/vilenkin-6-part-1/textbook-learning-contracts.js',
      '/geometry-course/textbook/learning-contracts.js',
      ...['engine.js', 'board-adapter.js', 'style.css'].map(file => '/geometry-course/textbook/assets/' + file)]) {
      assert.equal((await fetch(server.baseUrl + blocked)).status, 404, blocked);
    }
    for (const asset of ['/learning/catalog.js', '/learning/references.js', '/ege-baza/path/practice-view.js', ...['base', 'foundations', 'triangles', 'relations'].map(name => '/ege-baza/path/grade7-geometry-rebuild-' + name + '.js')]) assert.equal((await fetch(server.baseUrl + asset)).status, 200);
    for (const file of vilenkinSupportAssets) {
      const response = await fetch(server.baseUrl + '/courses/vilenkin-6-part-1/' + file);
      assert.equal(response.status, 200, file);
      assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin');
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), fs.readFileSync(path.join(rootDir, 'courses/vilenkin-6-part-1', file)));
    }
    const learningStatus = await (await fetch(`${server.baseUrl}/api/learning/status`)).json();
    const originalTrainers = new Set(['ege-path', 'oge-basics', 'motion-grade6']);
    assert.equal(learningStatus.trainers.filter(item => originalTrainers.has(item.trainerId) && !item.geometryRebuild).length, 250); // Includes the two new task-21 practice families.
    assert.deepEqual(learningStatus.trainers.filter(item => item.trainerId === 'vilenkin6-part1').map(item => item.contentId).sort(),
      Array.from({ length: 27 }, (_, id) => 'lesson-' + id).sort());
    assert.deepEqual(learningStatus.trainers.filter(item => item.trainerId === 'atanasyan-7-9').map(item => item.contentId),
      ['atanasyan-7-9-main-92-part-1']);
    for (const id of ['practice-mushroom-count', 'practice-vase-order']) {
      assert(learningStatus.trainers.some(item => item.trainerId === 'ege-path' && item.contentId === id), id);
    }
    const revisedTextbook = require('../../learning/vilenkin6-textbook-catalog');
    assert.deepEqual(learningStatus.trainers.filter(item => item.trainerId === 'vilenkin6-textbook').map(item => item.contentId).sort(), revisedTextbook.map(item => item.contentId).sort());
    assert.equal(learningStatus.trainers.filter(item => item.trainerId !== 'vilenkin6-textbook' && item.trainerId !== 'oge-public').length, 384);
    assert.deepEqual(learningStatus.trainers.filter(item=>item.trainerId==='oge-public').map(item=>item.contentId),['11','15','16','17','18','19']);
    assert.equal(learningStatus.trainers.length, 390 + revisedTextbook.length);
    for(const id of ['course-column-one-digit','course-column-two-digit','course-column-three-by-one','course-column-four-by-one','course-column-three-by-two','course-column-two-by-three','course-column-three-by-three','course-column-zeros','course-column-mixed']) assert(learningStatus.trainers.some(item=>item.contentId==='multiplication-division/'+id));
    assert.equal(learningStatus.trainers.filter(item => item.geometryRebuild).length, require('../../learning/catalog').items.filter(item => item.geometryRebuild).length);
    assert.equal(learningStatus.trainers.filter(item => item.grade6 && item.trainerId !== 'vilenkin6-textbook').length, 39); // 12 motion lessons + all 27 legacy Vilenkin modules.
    assert.equal(learningStatus.trainers.filter(item => item.grade6).length, 39 + revisedTextbook.length);
    assert.equal(learningStatus.trainers.filter(item => item.trainerId === 'ege-path' && item.grade7 && !item.geometryRebuild).length, 62);
    assert.equal(learningStatus.trainers.filter(item => item.grade7 && !item.geometryRebuild).length, 63); // Original route plus fixed Atanasyan 92a.
    assert.equal(learningStatus.available, false);
  } finally {
    await server.stop();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('runtime registry authorizes bridge state for reference trainers and the nested roads-grid mirror', async t => {
  const server = await startServer();
  t.after(() => server.stop());
  const room = await createRoom(server.baseUrl);
  const teacher = await connectParticipant(server.baseUrl, room, 'teacher');
  const student = await connectParticipant(server.baseUrl, room, 'student');
  t.after(() => teacher.socket.disconnect());
  t.after(() => student.socket.disconnect());
  const roomErrors = [];
  teacher.socket.on('room:error', error => roomErrors.push(error));
  student.socket.on('room:error', error => roomErrors.push(error));

  const negativeState = { taskIndex: 1, answer: 0 };
  const negativeReceived = waitForSocketEvent(student.socket, 'board:trainer-state-change');
  teacher.socket.emit(
    'board:trainer-state-change',
    bridgeState(room, teacher, 'negative-numbers-line', negativeState)
  );
  const normalizedNegative = await negativeReceived;
  assert.equal(normalizedNegative.trainerId, 'negative-numbers-line');
  assert.equal(normalizedNegative.trainer, 'negative-numbers-line');
  assert.deepEqual(normalizedNegative.state, negativeState);

  const legacyState = { instrHtml: '<strong>legacy</strong>', phase: 'answer' };
  const legacyReceived = waitForSocketEvent(student.socket, 'board:trainer-state-change');
  teacher.socket.emit('board:trainer-state-change', authPayload(room, teacher, {
    trainer: 'negative-numbers-line',
    state: legacyState
  }));
  assert.deepEqual((await legacyReceived).state, legacyState);

  await expectNoSocketEvent(student.socket, 'board:trainer-state-change', () => {
    teacher.socket.emit('board:trainer-state-change', authPayload(room, teacher, {
      trainerId: 'negative-numbers-line',
      trainer: 'negative-numbers-line',
      protocolVersion: 1,
      state: { partial: true }
    }));
  });
  await expectNoSocketEvent(student.socket, 'board:trainer-state-change', () => {
    teacher.socket.emit(
      'board:trainer-state-change',
      bridgeState(room, teacher, 'unknown-trainer', { invalid: true })
    );
  });
  for (const mismatch of [
    { trainerVersion: '2.0.0' },
    { stateSchemaVersion: 2 },
    { protocolVersion: 2 }
  ]) {
    await expectNoSocketEvent(student.socket, 'board:trainer-state-change', () => {
      teacher.socket.emit(
        'board:trainer-state-change',
        bridgeState(room, teacher, 'negative-numbers-line', { mismatch: true }, mismatch)
      );
    });
  }

  const urlChanged = waitForSocketEvent(student.socket, 'board:trainer-url-change');
  teacher.socket.emit('board:trainer-url-change', authPayload(room, teacher, {
    trainerUrl: '/trainers/linear-inequalities-stepwise.html?seed=registry-test#step'
  }));
  await urlChanged;
  await expectNoSocketEvent(student.socket, 'board:trainer-state-change', () => {
    teacher.socket.emit(
      'board:trainer-state-change',
      bridgeState(room, teacher, 'negative-numbers-line', { wrongFile: true })
    );
  });

  const linearState = { taskIndex: 2, step: 3, answerValue: '4' };
  const linearReceived = waitForSocketEvent(student.socket, 'board:trainer-state-change');
  teacher.socket.emit(
    'board:trainer-state-change',
    bridgeState(room, teacher, 'linear-inequalities-stepwise', linearState)
  );
  assert.deepEqual((await linearReceived).state, linearState);

  const duplicateParticipants = waitForSocketEvent(
    teacher.socket,
    'participants:state',
    payload => Array.isArray(payload?.participants)
  );
  teacher.socket.emit('room:join', {
    roomId: room.roomId,
    role: 'teacher',
    token: teacher.token,
    proto: 2
  });
  const duplicateState = await duplicateParticipants;
  assert.equal(
    duplicateState.participants.find(item => item.role === 'teacher').onlineCount,
    1
  );

  const lateStudent = await connectParticipant(server.baseUrl, room, 'student');
  t.after(() => lateStudent.socket.disconnect());
  assert.deepEqual(lateStudent.state.state.latestTrainerState.state, linearState);

  const studentControl = waitForSocketEvent(student.socket, 'control:changed');
  teacher.socket.emit('control:grant', authPayload(room, teacher));
  await studentControl;
  const studentState = { taskIndex: 2, step: 4, answerValue: '5' };
  const teacherReceived = waitForSocketEvent(teacher.socket, 'board:trainer-state-change');
  student.socket.emit(
    'board:trainer-state-change',
    bridgeState(room, student, 'linear-inequalities-stepwise', studentState)
  );
  assert.deepEqual((await teacherReceived).state, studentState);

  const teacherBg = waitForSocketEvent(student.socket, 'board:bg-change');
  teacher.socket.emit('board:bg-change', authPayload(room, teacher, {
    pageIndex: 0,
    bg: 'lined'
  }));
  assert.equal((await teacherBg).bg, 'lined');

  const started = waitForSocketEvent(teacher.socket, 'board:stroke-start');
  student.socket.emit('board:stroke-start', authPayload(room, student, {
    pageIndex: 0,
    stroke: { kind: 'path', points: [{ x: 10, y: 10 }] }
  }));
  await started;

  const teacherControl = waitForSocketEvent(student.socket, 'control:changed');
  teacher.socket.emit('control:revoke', authPayload(room, teacher));
  await teacherControl;
  await expectNoSocketEvent(teacher.socket, 'board:stroke-end', () => {
    student.socket.emit('board:stroke-end', authPayload(room, student, {
      pageIndex: 0,
      stroke: { kind: 'path', points: [{ x: 10, y: 10 }, { x: 20, y: 20 }] }
    }));
  });
  await expectNoSocketEvent(teacher.socket, 'board:trainer-state-change', () => {
    student.socket.emit(
      'board:trainer-state-change',
      bridgeState(room, student, 'linear-inequalities-stepwise', { revoked: true })
    );
  });

  const roadsUrlChanged = waitForSocketEvent(student.socket, 'board:trainer-url-change');
  teacher.socket.emit('board:trainer-url-change', authPayload(room, teacher, {
    trainerUrl: '/trainers/oge-1-5-trainers/practice-1-5-roads-grid.html'
  }));
  await roadsUrlChanged;
  const roadsState = { selection: { source: 'catalog' }, view: { taskIndex: 0 } };
  const roadsReceived = waitForSocketEvent(student.socket, 'board:trainer-state-change');
  teacher.socket.emit(
    'board:trainer-state-change',
    bridgeState(room, teacher, 'practice-1-5-roads-grid', roadsState)
  );
  assert.deepEqual((await roadsReceived).state, roadsState);
  assert.deepEqual(roomErrors, []);
});

test('empty registry rejects bridge and legacy mirror while room, canvas, and control stay live', async () => {
  await temporaryFile('{ invalid json', async file => {
    const server = await startServer(file);
    const sockets = [];
    try {
      const room = await createRoom(server.baseUrl);
      const teacher = await connectParticipant(server.baseUrl, room, 'teacher');
      const student = await connectParticipant(server.baseUrl, room, 'student');
      sockets.push(teacher.socket, student.socket);
      const roomErrors = [];
      teacher.socket.on('room:error', error => roomErrors.push(error));
      student.socket.on('room:error', error => roomErrors.push(error));

      await expectNoSocketEvent(student.socket, 'board:trainer-state-change', () => {
        teacher.socket.emit(
          'board:trainer-state-change',
          bridgeState(room, teacher, 'negative-numbers-line', { bridge: true })
        );
      });
      await expectNoSocketEvent(student.socket, 'board:trainer-state-change', () => {
        teacher.socket.emit('board:trainer-state-change', authPayload(room, teacher, {
          trainer: 'negative-numbers-line',
          state: { instrHtml: '<b>legacy</b>' }
        }));
      });

      const teacherStroke = waitForSocketEvent(student.socket, 'board:stroke-end');
      teacher.socket.emit('board:stroke-end', authPayload(room, teacher, {
        pageIndex: 0,
        stroke: { kind: 'path', points: [{ x: 1, y: 1 }, { x: 2, y: 2 }] }
      }));
      await teacherStroke;

      const studentControl = waitForSocketEvent(student.socket, 'control:changed');
      teacher.socket.emit('control:grant', authPayload(room, teacher));
      await studentControl;
      const studentStroke = waitForSocketEvent(teacher.socket, 'board:stroke-end');
      student.socket.emit('board:stroke-end', authPayload(room, student, {
        pageIndex: 0,
        stroke: { kind: 'path', points: [{ x: 3, y: 3 }, { x: 4, y: 4 }] }
      }));
      await studentStroke;

      const teacherControl = waitForSocketEvent(student.socket, 'control:changed');
      teacher.socket.emit('control:revoke', authPayload(room, teacher));
      await teacherControl;
      await expectNoSocketEvent(teacher.socket, 'board:stroke-end', () => {
        student.socket.emit('board:stroke-end', authPayload(room, student, {
          pageIndex: 0,
          stroke: { kind: 'path', points: [{ x: 5, y: 5 }, { x: 6, y: 6 }] }
        }));
      });
      assert.deepEqual(roomErrors, []);
    } finally {
      sockets.forEach(socket => socket.disconnect());
      await server.stop();
    }
  });
});

test('synthetic manifest entry is authorized without a core edit', async () => {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const synthetic = {
    ...manifest.trainers.find(entry => entry.trainerId === 'linear-inequalities-stepwise'),
    trainerId: 'synthetic-registry-trainer',
    file: 'trainers/synthetic/series/shared.html',
    title: 'Synthetic registry trainer',
    allowLegacyHtml: false
  };
  manifest.trainers.push(synthetic);
  await temporaryFile(JSON.stringify(manifest), async file => {
    const server = await startServer(file);
    const sockets = [];
    try {
      const room = await createRoom(server.baseUrl);
      const teacher = await connectParticipant(server.baseUrl, room, 'teacher');
      const student = await connectParticipant(server.baseUrl, room, 'student');
      sockets.push(teacher.socket, student.socket);
      await expectNoSocketEvent(student.socket, 'board:trainer-url-change', () => {
        teacher.socket.emit('board:trainer-url-change', authPayload(room, teacher, {
          trainerUrl: `/trainers/synthetic/series/shared.html?${'q'.repeat(2049)}`
        }));
      });
      const urlChanged = waitForSocketEvent(student.socket, 'board:trainer-url-change');
      teacher.socket.emit('board:trainer-url-change', authPayload(room, teacher, {
        trainerUrl: '/trainers/synthetic/series/shared.html?seed=room#state'
      }));
      await urlChanged;
      const received = waitForSocketEvent(student.socket, 'board:trainer-state-change');
      teacher.socket.emit(
        'board:trainer-state-change',
        bridgeState(room, teacher, synthetic.trainerId, { synthetic: true })
      );
      assert.deepEqual((await received).state, { synthetic: true });

      const collisionUrlChanged = waitForSocketEvent(student.socket, 'board:trainer-url-change');
      teacher.socket.emit('board:trainer-url-change', authPayload(room, teacher, {
        trainerUrl: '/trainers/other/shared.html'
      }));
      await collisionUrlChanged;
      await expectNoSocketEvent(student.socket, 'board:trainer-state-change', () => {
        teacher.socket.emit(
          'board:trainer-state-change',
          bridgeState(room, teacher, synthetic.trainerId, { basenameFallback: true })
        );
      });

      const caseUrlChanged = waitForSocketEvent(student.socket, 'board:trainer-url-change');
      teacher.socket.emit('board:trainer-url-change', authPayload(room, teacher, {
        trainerUrl: '/trainers/Synthetic/series/shared.html'
      }));
      await caseUrlChanged;
      await expectNoSocketEvent(student.socket, 'board:trainer-state-change', () => {
        teacher.socket.emit(
          'board:trainer-state-change',
          bridgeState(room, teacher, synthetic.trainerId, { caseMismatch: true })
        );
      });

      const restoredUrl = waitForSocketEvent(student.socket, 'board:trainer-url-change');
      teacher.socket.emit('board:trainer-url-change', authPayload(room, teacher, {
        trainerUrl: 'trainers/synthetic/series/shared.html'
      }));
      await restoredUrl;
      await expectNoSocketEvent(student.socket, 'board:trainer-state-change', () => {
        teacher.socket.emit('board:trainer-state-change', authPayload(room, teacher, {
          trainer: synthetic.trainerId,
          state: { legacy: true }
        }));
      });
    } finally {
      sockets.forEach(socket => socket.disconnect());
      await server.stop();
    }
  });
});

test('removing a manifest entry revokes bridge and legacy authorization', async () => {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.trainers = manifest.trainers.filter(
    entry => entry.trainerId !== 'linear-inequalities-stepwise'
  );
  await temporaryFile(JSON.stringify(manifest), async file => {
    const server = await startServer(file);
    const sockets = [];
    try {
      const room = await createRoom(server.baseUrl);
      const teacher = await connectParticipant(server.baseUrl, room, 'teacher');
      const student = await connectParticipant(server.baseUrl, room, 'student');
      sockets.push(teacher.socket, student.socket);
      const urlChanged = waitForSocketEvent(student.socket, 'board:trainer-url-change');
      teacher.socket.emit('board:trainer-url-change', authPayload(room, teacher, {
        trainerUrl: 'linear-inequalities-stepwise.html'
      }));
      await urlChanged;
      await expectNoSocketEvent(student.socket, 'board:trainer-state-change', () => {
        teacher.socket.emit(
          'board:trainer-state-change',
          bridgeState(room, teacher, 'linear-inequalities-stepwise', { removed: true })
        );
      });
      await expectNoSocketEvent(student.socket, 'board:trainer-state-change', () => {
        teacher.socket.emit('board:trainer-state-change', authPayload(room, teacher, {
          trainer: 'linear-inequalities-stepwise',
          state: { removedLegacy: true }
        }));
      });
    } finally {
      sockets.forEach(socket => socket.disconnect());
      await server.stop();
    }
  });
});

test('Peterson roll-out preserves a v1 room under either manifest and isolates the three-part course', async t => {
  const combined = JSON.parse(fs.readFileSync(manifestPath,'utf8'));
  for (const fullAvailable of [false,true]) {
    const manifest = structuredClone(combined);
    if (!fullAvailable) manifest.trainers = manifest.trainers.filter(row=>row.trainerId!=='peterson6-complete');
    await temporaryFile(JSON.stringify(manifest), async file => {
      const server = await startServer(file);
      const clients=[];
      try {
        const registry = await (await fetch(server.baseUrl+'/api/trainer-registry')).json();
        const legacy=registry.trainers.find(row=>row.trainerId==='peterson6');
        assert.equal(legacy.version,'1.1.0');
        assert.equal(registry.trainers.some(row=>row.trainerId==='peterson6-complete'),fullAvailable);
        const room=await createRoom(server.baseUrl);
        const teacher=await connectParticipant(server.baseUrl,room,'teacher');clients.push(teacher.socket);
        const student=await connectParticipant(server.baseUrl,room,'student');clients.push(student.socket);
        const change=waitForSocketEvent(student.socket,'board:trainer-url-change');
        teacher.socket.emit('board:trainer-url-change',authPayload(room,teacher,{trainerUrl:'/trainers/peterson6.html#lesson/p08/0'}));await change;
        const saved={route:'#lesson/p08/0',work:{tasks:{'p08-t01':{note:'Проверяем знаменатель',value:'5/12'}}}};
        const ack=waitForSocketEvent(student.socket,'board:trainer-state-change');
        teacher.socket.emit('board:trainer-state-change',bridgeState(room,teacher,'peterson6',saved,{trainerVersion:'1.1.0'}));
        assert.deepEqual((await ack).state,saved);
        await expectNoSocketEvent(student.socket,'board:trainer-state-change',()=>{
          teacher.socket.emit('board:trainer-state-change',bridgeState(room,teacher,'peterson6-complete',{route:'#lesson/p58/0'}));
        });
        const resume=waitForSocketEvent(teacher.socket,'room:state');teacher.socket.emit('room:state');
        assert.deepEqual((await resume).state.latestTrainerState.state,saved);
        if (fullAvailable) {
          const next=waitForSocketEvent(student.socket,'board:trainer-url-change');
          teacher.socket.emit('board:trainer-url-change',authPayload(room,teacher,{trainerUrl:'/trainers/peterson6-complete.html#lesson/p58/0'}));await next;
          const full=waitForSocketEvent(student.socket,'board:trainer-state-change');
          teacher.socket.emit('board:trainer-state-change',bridgeState(room,teacher,'peterson6-complete',{route:'#lesson/p58/0'}));
          assert.equal((await full).trainerId,'peterson6-complete');
        }
      } finally { for (const socket of clients) socket.disconnect();await server.stop(); }
    });
  }
});
