'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'https://board-fixture.invalid';
const SERVER = 'https://transport-fixture.invalid';
const TRAINER = 'negative-numbers-line';
const TRAINER_URL = 'negative-numbers-line.html?seed=fixture-seed';
const REGISTRY = {
  schemaVersion: 1, digest: `sha256:${'a'.repeat(64)}`,
  trainers: [{ trainerId: TRAINER, file: 'trainers/negative-numbers-line.html',
    version: '1.0.0', stateSchemaVersion: 1, bridgeProtocolVersion: 1, allowLegacyHtml: false }]
};
const TERMINAL_ERRORS = ['Комната не найдена', 'Нет доступа к комнате', 'Нет участника комнаты'];
const tick = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const copy = value => JSON.parse(JSON.stringify(value));

// Execute the complete production page and its real scripts. Only browser
// rendering, HTTP, Socket.IO and the child frame's wire protocol are fixtures;
// no parent room/bridge handler is copied or replaced here.
async function createBoardFixture({ role = 'student', sourceOverride, trainer = TRAINER,
  trainerUrl = TRAINER_URL, registry = REGISTRY, querySuffix = '', inviteToken = 'fixture-token', savedSheet, previous } = {}) {
  const errors = [], sockets = [], requests = [], registryRequests = [], timers = new Map();
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => errors.push(error.message));
  const tokenQuery = inviteToken === null ? '' : `&token=${encodeURIComponent(inviteToken)}`;
  const query = role === 'teacher' ? '' : `?role=${role === 'student' ? 'student' : 'teacher'}&room=fixture-room${tokenQuery}&server=${encodeURIComponent(SERVER)}`;
  const html = sourceOverride ?? fs.readFileSync(path.join(ROOT, 'trainers/trainer-board.html'), 'utf8');
  const suffix = querySuffix ? `${query ? '&' : '?'}${querySuffix}` : '';
  const dom = new JSDOM(html, { url: previous?.href || `${ORIGIN}/trainers/trainer-board.html${query}${suffix}`, runScripts: 'outside-only', virtualConsole });
  const w = dom.window, context = dom.getInternalVMContext();
  const evaluate = source => new vm.Script(source).runInContext(context);
  const inRealm = value => w.JSON.parse(JSON.stringify(value));
  let timerId = 0, holdRegistry = false, roomNumber = 0;
  w.setTimeout = (callback, delay) => { const id = ++timerId; timers.set(id, { callback, delay }); return id; };
  w.clearTimeout = id => timers.delete(id);
  w.requestAnimationFrame = () => ++timerId;
  w.cancelAnimationFrame = () => {};
  w.matchMedia = media => ({ media, matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.HTMLDialogElement.prototype.close = function () { this.open = false; };
  w.HTMLCanvasElement.prototype.getContext = function () {
    return new Proxy({ canvas: this, measureText: value => ({ width: String(value).length * 8 }) }, {
      get(target, key) { return key in target ? target[key] : () => {}; }
    });
  };
  w.addEventListener('error', event => errors.push(event.error?.stack || event.message));
  w.localStorage.setItem('mathexam.trainerBoard.serverUrl', SERVER);
  w.localStorage.setItem('mathexam.trainerBoard.v1', JSON.stringify({
    current: 0, trainerUrl, trainerHidden: false,
    pages: [{ id: 'fixture-page', bg: 'blank', strokes: [], redo: [] }]
  }));
  if (role === 'restored') w.sessionStorage.setItem(
    'mathexam.trainerBoard.v1.' + JSON.stringify([SERVER, 'fixture-room']),
    savedSheet || w.localStorage.getItem('mathexam.trainerBoard.v1')
  );
  if (role === 'restored') w.sessionStorage.setItem('mathexam.trainerBoard.teacherRoomSession.v1', JSON.stringify({
    role: 'teacher', roomId: 'fixture-room', teacherToken: 'fixture-teacher-token',
    studentToken: 'fixture-student-token', server: SERVER
  }));

  if (previous) {
    w.localStorage.clear(); w.sessionStorage.clear();
    for(const [key,value] of Object.entries(previous.localStorage)) w.localStorage.setItem(key,value);
    for(const [key,value] of Object.entries(previous.sessionStorage)) w.sessionStorage.setItem(key,value);
    w.history.replaceState(previous.history, '', previous.href);
  }
  class FixtureEvents {
    constructor() { this.listeners = new Map(); }
    on(name, fn) { if (!this.listeners.has(name)) this.listeners.set(name, new Set()); this.listeners.get(name).add(fn); return this; }
    off(name, fn) { if (fn) this.listeners.get(name)?.delete(fn); else this.listeners.delete(name); return this; }
    removeAllListeners() { this.listeners.clear(); return this; }
    deliver(name, payload) { for (const fn of [...(this.listeners.get(name) || [])]) fn(payload === undefined ? undefined : inRealm(payload)); }
  }
  class FakeSocket extends FixtureEvents {
    constructor() {
      super();
      this.io = new FixtureEvents();
      this.sent = [];
      this.disconnected = false;
      this.connected = false;
    }
    emit(name, payload) { this.sent.push({ name, payload: payload === undefined ? undefined : copy(payload) }); return this; }
    deliver(name, payload) {
      if (name === 'connect') this.connected = true;
      if (name === 'disconnect') this.connected = false;
      super.deliver(name, payload);
    }
    disconnect() { this.disconnected = true; this.deliver('disconnect'); return this; }
  }
  w.io = (server, options) => {
    const socket = new FakeSocket();
    socket.server = server;
    socket.options = copy(options);
    sockets.push(socket);
    return socket;
  };
  const response = (data, url) => ({ ok: true, status: 200, url, headers: { get: () => null }, json: async () => inRealm(data) });
  w.fetch = async (input, options = {}) => {
    const url = new URL(String(input), w.location.href); requests.push({ url: url.href, method: options.method || 'GET' });
    if (url.origin === SERVER && url.pathname === '/api/trainer-registry') {
      if (!holdRegistry) return response(registry, url.href);
      return new Promise(resolve => registryRequests.push(data => resolve(response(data || registry, url.href))));
    }
    if (url.origin === SERVER && url.pathname === '/api/rooms' && options.method === 'POST') {
      return response({ roomId: `fixture-new-${++roomNumber}`, teacherToken: 'fixture-teacher-token', studentToken: 'fixture-student-token', state: { participants: [], control: '', controlVersion: 0 } }, url.href);
    }
    if (url.origin === ORIGIN && options.method === 'HEAD') return response({}, url.href);
    if (url.origin === ORIGIN && url.pathname.endsWith('/board-compat.json')) return response({ trainers: [] }, url.href);
    if (url.origin === ORIGIN && url.pathname.endsWith('/board-picker-data.json')) return response({ entries: [] }, url.href);
    errors.push(`Unexpected fetch: ${options.method || 'GET'} ${url.href}`);
    throw new Error('Unexpected fixture fetch');
  };

  const frame = w.document.getElementById('trainerFrame');
  const nativeGetAttribute = frame.getAttribute.bind(frame);
  const child = { instanceId: 'fixture-instance-0', version: '1.0.0', hydrated: false, draft: { answer: 'initial' }, messages: [], navigations: [], fragmentNavigations: [], reloads: [] };
  let frameUrl = 'about:blank';
  function childLocation(value) {
    const location = new URL(value, w.location.href);
    location.reload = () => { child.reloads.push(location.href); loadChildDocument(location.href); };
    return location;
  }
  function loadChildDocument(value) {
    child.navigations.push(value);
    child.instanceId = `fixture-instance-${child.navigations.length}`;
    child.hydrated = false; child.draft = { answer: 'initial' };
    frameWindow.location = childLocation(value);
  }
  const frameWindow = {
    location: childLocation(`${ORIGIN}/trainers/negative-numbers-line.html`), addEventListener() {},
    postMessage(message, origin) {
      child.messages.push(copy(message));
      assert.equal(origin, ORIGIN);
      if (message.bridgeInstanceId !== child.instanceId) return;
      if (message.type === 'mathexam:hydrate' && !child.hydrated) {
        if (message.mode === 'state') child.draft = copy(message.state);
        child.hydrated = true;
      } else if (message.type === 'mathexam:apply-trainer-state' && child.hydrated) child.draft = copy(message.state);
      else if (message.type === 'mathexam:request-trainer-state' && child.hydrated) Promise.resolve().then(() => sendFrame('mathexam:trainer-state', { state: child.draft }));
    }
  };
  Object.defineProperty(frame, 'contentWindow', { configurable: true, get: () => frameWindow });
  frame.getAttribute = name => name === 'src' ? frameUrl : nativeGetAttribute(name);
  Object.defineProperty(frame, 'src', {
    get: () => new URL(frameUrl, w.location.href).href,
    set(value) {
      frameUrl = String(value);
      const target = new URL(frameUrl, w.location.href), current = frameWindow.location;
      // HTML fragment navigation keeps the existing document and bridge,
      // even when the src attribute is assigned the identical fragment URL.
      if (target.href.includes('#') && target.origin === current.origin && target.username === current.username && target.password === current.password && target.pathname === current.pathname && target.search === current.search) {
        child.fragmentNavigations.push(target.href);
        frameWindow.location = childLocation(target.href);
      } else loadChildDocument(frameUrl);
    }
  });
  function sendFrame(type, extra = {}) {
    w.dispatchEvent(new w.MessageEvent('message', { source: frameWindow, origin: ORIGIN, data: inRealm({
      type, protocolVersion: 1, trainerId: trainer, trainerVersion: child.version,
      stateSchemaVersion: 1, bridgeInstanceId: child.instanceId, ...extra
    }) }));
  }

  for (const script of w.document.querySelectorAll('script')) {
    const src = script.getAttribute('src');
    const pathname = src ? new URL(src, ORIGIN + '/trainers/trainer-board.html').pathname : '';
    const filename = src ? path.resolve(ROOT, '.' + pathname) : 'trainer-board.inline.js';
    if (src) assert(filename.startsWith(ROOT + path.sep), 'fixture script remains inside the repository');
    new vm.Script(src ? fs.readFileSync(filename, 'utf8') : script.textContent, { filename }).runInContext(context);
  }
  await tick();
  assert.deepEqual(errors, [], 'the actual board page boots without runtime/network errors');

  const fixture = {
    w, dom, evaluate, errors, sockets, requests, registryRequests, timers, frame, child, sendFrame,
    snapshot: () => JSON.parse(evaluate('JSON.stringify(publicSnapshot())')),
    status: () => w.document.getElementById('mirrorStatus').dataset.mirrorStatus,
    socket: () => sockets.at(-1),
    holdRegistry(value = true) { holdRegistry = value; },
    async completeRegistry(data) { assert.ok(registryRequests.length, 'a registry request is pending'); registryRequests.shift()(data); await tick(); },
    async clickCreateRoom(carryWork = false) { w.document.getElementById(carryWork ? 'continueRoom' : 'createRoom').click(); await tick(); return fixture.socket(); },
    accept(socket = fixture.socket(), { empty = false, inkDelivery } = {}) {
      const participantRole = role === 'student' ? 'student' : 'teacher';
      const participantId = `fixture-${participantRole}`;
      const roomState = { control: participantId, controlVersion: 4, participants: [{ id: participantId, role: participantRole, connected: true }] };
      if (inkDelivery) roomState.inkDelivery = inkDelivery;
      if (!empty) Object.assign(roomState, fixture.snapshot(), { trainerUrl });
      socket.deliver('room:state', { state: roomState, you: { participantId, role: participantRole } });
    },
    async connect() {
      const socket = role === 'teacher' ? await fixture.clickCreateRoom() : fixture.socket();
      assert.ok(socket, 'Socket.IO was created by the real page');
      socket.deliver('connect'); fixture.accept(socket);
      frame.onload(); sendFrame('mathexam:trainer-ready'); await tick();
      assert.equal(evaluate('!!bridgeSession?.hydrated'), true, 'real bridge handshake completes');
      assert.equal(fixture.status(), 'connected');
      return socket;
    },
    close() { dom.window.close(); assert.deepEqual(errors, [], 'no unexpected runtime or network errors'); }
  };
  return fixture;
}

const SECTIONS_WRAPPER = '/trainers/sections-from-zero.html';
const SECTIONS_REGISTRY = {
  ...REGISTRY,
  trainers: [{ ...REGISTRY.trainers[0], trainerId: 'sections-from-zero', file: SECTIONS_WRAPPER.slice(1) }]
};

for (const [label, inviteToken] of [['missing', null], ['empty', ''], ['whitespace', ' \t\n ']]) {
  test(`incomplete student invitation with ${label} token explains recovery and stays read-only`, async () => {
    const f = await createBoardFixture({ inviteToken });
    try {
      const doc = f.w.document;
      const hint = doc.getElementById('guestRoomHint');
      const status = doc.getElementById('shareStatus');
      const retry = doc.getElementById('guestRoomRetry');
      function checkExplanation() {
        assert.match(hint.textContent, /ссылка.*неполн/i);
        assert.match(hint.textContent, /учител.*целиком/i);
        assert.match(status.textContent, /ссылка.*неполн/i);
        assert.ok(status.classList.contains('bad'));
        assert.equal(retry.hidden, true, 'retrying the same incomplete link cannot repair it');
        assert.ok(doc.body.classList.contains('awaiting-room'), 'unrelated trainer remains hidden');
        assert.equal(f.w.getComputedStyle(doc.getElementById('guestEntry')).display, 'grid');
        assert.equal(f.w.getComputedStyle(f.frame).visibility, 'hidden');
        assert.ok(doc.body.classList.contains('student-mode'));
        assert.equal(f.evaluate('canWrite()'), false);
        assert.equal(f.frame.inert, true);
        assert.equal(f.frame.tabIndex, -1);
        assert.equal(doc.getElementById('controlToggle').disabled, true);
        assert.equal(doc.getElementById('releaseControl').disabled, true);
        assert.equal(f.sockets.length, 0, 'no socket or room join for the incomplete invitation');
        assert.equal(f.requests.some(row => row.method !== 'GET' && row.method !== 'HEAD'), false, 'no new room or other mutation');
      }
      checkExplanation();
      const before = f.snapshot();
      // Exercise the real listeners too: an old/replayed connection action
      // must not replace the explanation with an indefinite waiting message.
      retry.click();
      doc.getElementById('connectRoom').click();
      await tick();
      checkExplanation();
      assert.deepEqual(f.snapshot(), before);
    } finally { f.close(); }
  });
}

test('complete student invitation retains its token and waits for room authority', async () => {
  const inviteToken = 'fixture-CaseSensitive_token';
  const f = await createBoardFixture({ inviteToken });
  try {
    const socket = f.socket();
    assert.ok(socket, 'the normal invitation starts its transport');
    assert.equal(f.evaluate('canWrite()'), false);
    assert.equal(f.frame.inert, true);
    socket.deliver('connect');
    const joins = socket.sent.filter(row => row.name === 'room:join');
    assert.equal(joins.length, 1);
    assert.deepEqual(joins[0].payload, { roomId: 'fixture-room', role: 'student', token: inviteToken, proto: 2 });
    assert.equal(f.evaluate('canWrite()'), false, 'transport connection alone grants no writing');
    f.accept(socket);
    assert.equal(f.w.document.body.classList.contains('awaiting-room'), false);
    assert.equal(f.w.document.getElementById('shareStatus').textContent, 'подключено');
    assert.equal(f.evaluate('canWrite()'), true, 'only the accepted room state grants its fixture pupil the turn');
  } finally { f.close(); }
});

test('the invited pupil can retry the same room without seeing an unrelated exercise', async () => {
  const f = await createBoardFixture({role:'student'});
  try {
    const doc = f.w.document;
    const first = f.socket();
    const retry = doc.getElementById('guestRoomRetry');
    assert.ok(doc.body.classList.contains('awaiting-room'));
    assert.equal(retry.hidden, true);
    assert.deepEqual(first.options.transports, ['polling', 'websocket']);
    assert.equal(first.options.tryAllTransports, true);
    first.deliver('connect_error');
    assert.equal(retry.hidden, false);
    retry.click();
    await tick();
    const next = f.socket();
    assert.notEqual(next, first);
    assert.equal(first.disconnected, true);
    const shareStatus = doc.getElementById('shareStatus');
    next.io.deliver('reconnect_attempt', 1);
    assert.equal(shareStatus.textContent, 'переподключение');
    next.deliver('connect');
    f.accept(next);
    assert.equal(first.io.listeners.get('reconnect_attempt')?.size, 0);
    first.io.deliver('reconnect_attempt', 2);
    assert.equal(shareStatus.textContent, 'подключено', 'replaced Manager cannot overwrite the new room status');
    assert.equal(doc.body.classList.contains('awaiting-room'), false);
    assert.equal(doc.getElementById('shareStatus').textContent, 'подключено');
  } finally { f.close(); }
});

test('the public board loads its pinned Socket.IO client from its own site and can retry a failed download', async () => {
  const f = await createBoardFixture({role:'teacher'});
  try {
    delete f.w.io;
    const load = () => f.evaluate('loadSocketClient(DEFAULT_SERVER)');
    let loading = load();
    const filename = 'vendor/socket.io-4.8.4.min.js';
    const localClient = () => f.w.document.querySelector('script[src="' + filename + '"]');
    assert.equal(new URL(localClient().src).origin, ORIGIN);
    localClient().onerror();
    await assert.rejects(loading, /Socket.IO client unavailable/);
    assert.equal(localClient(), null);
    loading = load();
    new vm.Script(fs.readFileSync(path.join(ROOT, 'trainers', filename), 'utf8')).runInContext(f.dom.getInternalVMContext());
    localClient().onload();
    await loading;
    assert.equal(typeof f.w.io, 'function');
  } finally { f.close(); }
});

test('an article demonstration starts on a fresh sheet and keeps the regular board intact', async () => {
  const trainerUrl = SECTIONS_WRAPPER + '#starter-18';
  const f = await createBoardFixture({
    role: 'teacher', trainer: 'sections-from-zero', trainerUrl, registry: SECTIONS_REGISTRY,
    querySuffix: new URLSearchParams({ trainer: trainerUrl, demo: '1' }).toString()
  });
  try {
    const key = 'mathexam.trainerBoard.v1';
    const regular = f.w.localStorage.getItem(key);
    assert.equal(JSON.parse(regular).pages[0].id, 'fixture-page');
    assert.notEqual(f.snapshot().pages[0].id, 'fixture-page');
    assert.equal(f.snapshot().trainerUrl, trainerUrl);
    f.frame.onload();
    f.sendFrame('mathexam:trainer-ready');
    f.timers.get(f.evaluate('bridgeHydrationTimer')).callback();
    assert.equal(f.status(), 'bridge-timeout', 'the handshake diagnostic remains available');
    const status = f.w.document.getElementById('mirrorStatus');
    assert.equal(status.textContent, 'Для работы вдвоём откройте «Участники»');
    assert.equal(status.classList.contains('bad'), false);
    f.w.document.getElementById('addSheet').click();
    f.w.dispatchEvent(new f.w.Event('beforeunload'));
    assert.equal(JSON.parse(f.w.sessionStorage.getItem(key)).pages.length, 2);
    assert.equal(f.w.localStorage.getItem(key), regular);
    await f.connect();
    assert.equal(f.w.localStorage.getItem(key), regular);
  } finally { f.close(); }
});

test('restored sections room retains its selected card and hydrates when child ready precedes room state', async () => {
  const trainerUrl = SECTIONS_WRAPPER + '?seed=fixture-room#starter-18';
  const querySuffix = new URLSearchParams({ trainer: SECTIONS_WRAPPER, layout: 'trainer', note: 'keep + &' }) + '#host-review';
  const f = await createBoardFixture({ role: 'restored', trainer: 'sections-from-zero', trainerUrl,
    registry: SECTIONS_REGISTRY, querySuffix });
  try {
    // A reloaded course can announce readiness before Socket.IO accepts the
    // teacher. The authoritative room retains the non-first card and pupil's turn.
    f.frame.onload(); f.sendFrame('mathexam:trainer-ready'); await tick();
    assert.equal(f.evaluate('!!readyCandidate'), true);
    const instanceId = f.child.instanceId, loads = f.child.navigations.length;
    const socket = f.socket(); socket.deliver('connect');
    socket.deliver('room:state', { state: { ...f.snapshot(), trainerUrl,
      control: 'fixture-student', controlVersion: 5,
      participants: [{ id: 'fixture-teacher', role: 'teacher', connected: true },
        { id: 'fixture-student', role: 'student', connected: true }] },
      you: { participantId: 'fixture-teacher', role: 'teacher' } });
    await tick();
    assert.equal(f.status(), 'connected', 'room restoration must retain the announced bridge');
    assert.equal(f.evaluate('shared.connected && roomStateReceived && bridgeSession.hydrated'), true);
    assert.equal(f.child.hydrated, true);
    assert.equal(f.child.instanceId, instanceId);
    assert.equal(f.child.navigations.length, loads, 'room acceptance does not replace the course document');
    assert.equal(loads, 1, 'the obsolete launch query never reopens the first card');
    assert.deepEqual(f.child.fragmentNavigations, [], 'room restoration does not invalidate a same-document bridge');
    assert.equal(f.frame.getAttribute('src'), trainerUrl);
    assert.equal(f.frame.contentWindow.location.hash, '#starter-18');
    assert.equal(f.evaluate('shared.control'), 'fixture-student');
    assert.equal(f.evaluate('canWrite()'), false, 'restoring the teacher never takes the pupil turn');
    const url = new URL(f.w.location.href);
    assert.deepEqual([...url.searchParams].sort(), [['layout', 'trainer'], ['note', 'keep + &'],
      ['role', 'teacher'], ['room', 'fixture-room'], ['server', SERVER]].sort());
    assert.equal(url.hash, '#host-review');
    const session = JSON.parse(f.w.sessionStorage.getItem('mathexam.trainerBoard.teacherRoomSession.v1'));
    assert.equal(session.teacherToken, 'fixture-teacher-token');
    assert.equal(session.studentToken, 'fixture-student-token');
    assert(!JSON.stringify({ ...f.w.localStorage }).includes('fixture-teacher-token'));
    assert(!JSON.stringify({ ...f.w.localStorage }).includes('fixture-student-token'));
  } finally { f.close(); }
});

test('no-room trainer query still selects the requested course and becomes a clean teacher room URL', async () => {
  const selection = SECTIONS_WRAPPER + '#starter-18';
  const querySuffix = new URLSearchParams({ trainer: selection, layout: 'trainer', note: 'keep + &' }) + '#host-review';
  const f = await createBoardFixture({ role: 'teacher', trainer: 'sections-from-zero', registry: SECTIONS_REGISTRY, querySuffix });
  try {
    assert.equal(new URL(f.w.location.href).searchParams.get('trainer'), selection);
    assert.equal(f.frame.getAttribute('src'), selection, 'the initial direct link still opens its selected course card');
    assert.equal(f.w.sessionStorage.getItem('mathexam.trainerBoard.teacherRoomSession.v1'), null);
    await f.clickCreateRoom();
    const url = new URL(f.w.location.href);
    assert.deepEqual([...url.searchParams].sort(), [['layout', 'trainer'], ['note', 'keep + &'],
      ['role', 'teacher'], ['room', 'fixture-new-1'], ['server', SERVER]].sort());
    assert.equal(url.hash, '#host-review');
    assert.equal(f.frame.getAttribute('src'), SECTIONS_WRAPPER + '?seed=fixture-new-1#starter-18');
    const session = JSON.parse(f.w.sessionStorage.getItem('mathexam.trainerBoard.teacherRoomSession.v1'));
    assert.equal(session.roomId, 'fixture-new-1');
    assert.equal(session.teacherToken, 'fixture-teacher-token');
    assert.equal(session.studentToken, 'fixture-student-token');
    assert(!JSON.stringify({ ...f.w.localStorage }).includes('fixture-teacher-token'));
    assert(!JSON.stringify({ ...f.w.localStorage }).includes('fixture-student-token'));
  } finally { f.close(); }
});

test('late room acceptance reloads an expired fragment document and hydrates a fresh bridge', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    f.evaluate("openTrainer('negative-numbers-line.html?seed=fixture-seed#selected-task')");
    const socket = await f.clickCreateRoom();
    f.frame.onload(); f.sendFrame('mathexam:trainer-ready');
    const before = f.child.instanceId, loads = f.child.navigations.length;
    const deadline = f.timers.get(f.evaluate('bridgeHydrationTimer'));
    assert.ok(deadline, 'The production bridge deadline is armed'); deadline.callback();
    assert.equal(f.status(), 'bridge-timeout');
    socket.deliver('connect'); f.accept(socket, { empty: true });
    assert.notEqual(f.child.instanceId, before, 'Recovery must create a new document, not a same-document fragment navigation');
    assert.equal(f.child.navigations.length, loads + 1);
    assert.equal(f.frame.contentWindow.location.hash, '#selected-task');
    assert.equal(f.frame.contentWindow.location.search, '?seed=fixture-seed');
    assert.equal(f.evaluate('!!bridgeSession?.hydrated'), false, 'The new instance still requires the normal handshake');
    f.frame.onload(); f.sendFrame('mathexam:trainer-ready'); await tick();
    assert.equal(f.status(), 'connected');
    assert.equal(f.child.hydrated, true);
    assert.equal(f.child.navigations.length, loads + 1, 'Acceptance and ready do not loop the reload');
  } finally { f.close(); }
});

for (const liveFragment of ['#selected-task', '#newer-live-task']) {
  test('manual retry refreshes the fragment document and preserves its live selection ' + liveFragment, async () => {
    const f = await createBoardFixture({ role: 'teacher' });
    try {
      await f.connect();
      f.evaluate("openTrainer('negative-numbers-line.html?seed=fixture-seed#selected-task')");
      f.frame.onload(); f.sendFrame('mathexam:trainer-ready'); await tick();
      f.frame.contentWindow.location.hash = liveFragment;
      const before = f.child.instanceId, loads = f.child.navigations.length;
      const expected = f.frame.contentWindow.location.href;
      f.w.document.getElementById('retryOpenedTrainer').click(); await tick();
      assert.notEqual(f.child.instanceId, before, 'The real retry button creates a fresh document');
      assert.equal(f.child.navigations.length, loads + 1);
      assert.equal(f.frame.contentWindow.location.href, expected, 'Current origin, query, seed and selected fragment survive');
      assert.equal(f.evaluate('!!bridgeSession?.hydrated'), false);
      f.frame.onload(); f.sendFrame('mathexam:trainer-ready'); await tick();
      assert.equal(f.status(), 'connected');
      assert.equal(f.child.hydrated, true);
    } finally { f.close(); }
  });
}

test('forced navigation still opens a different resource, query or origin normally', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    for (const target of [
      'negative-numbers-line.html?seed=new-seed#selected-task',
      'linear-inequalities-stepwise.html?seed=new-seed#selected-task',
      'https://other-fixture.invalid/trainers/linear-inequalities-stepwise.html?seed=new-seed#selected-task'
    ]) {
      const loads = f.child.navigations.length;
      f.evaluate(`setTrainerFrameSrc(${JSON.stringify(target)},{force:true})`);
      assert.equal(f.frame.getAttribute('src'), target);
      assert.equal(f.frame.contentWindow.location.href, new URL(target, f.w.location.href).href);
      assert.equal(f.child.navigations.length, loads + 1, 'The destination changes instead of reloading the old document');
    }
  } finally { f.close(); }
});

test('manual reload cannot refresh an inaccessible, missing, blank, foreign or credential-bearing document', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  const target = 'negative-numbers-line.html?seed=fixture-seed#selected-task';
  try {
    const childWindow = f.frame.contentWindow;
    for (const live of [null, 'inaccessible', 'about:blank',
      'https://other-fixture.invalid/trainers/' + target,
      'https://name:password@board-fixture.invalid/trainers/' + target]) {
      if (live === null || live === 'inaccessible') Object.defineProperty(f.frame, 'contentWindow', {
        configurable: true, get() { if (live === 'inaccessible') throw Error('Fixture cross-origin access denied'); return null; }
      });
      else childWindow.location = new URL(live);
      const reloads = f.child.reloads.length;
      f.evaluate(`setTrainerFrameSrc(${JSON.stringify(target)},{force:true})`);
      Object.defineProperty(f.frame, 'contentWindow', { configurable: true, get: () => childWindow });
      assert.equal(f.child.reloads.length, reloads, 'An untrusted current document is never reloaded');
      assert.equal(f.frame.getAttribute('src'), target, 'Normal navigation uses the approved target instead');
      assert.equal(childWindow.location.href, new URL(target, f.w.location.href).href);
    }
  } finally { f.close(); }
});

function assertDisconnected(f, role) {
  assert.equal(f.evaluate('shared.connected'), false, 'terminal error must clear connected');
  assert.equal(f.evaluate('roomStateReceived'), false);
  assert.equal(f.evaluate('shared.socket'), null);
  for (const key of ['roomId', 'token', 'studentToken', 'studentLink', 'control']) assert.equal(f.evaluate(`shared.${key}`), '', key);
  assert.equal(f.evaluate('shared.controlVersion'), 0);
  assert.equal(f.evaluate('shared.me'), null);
  assert.equal(f.evaluate('shared.participants.length'), 0);
  for (const name of ['bridgeSession', 'readyCandidate', 'pendingTrainerState', 'latestTrainerState', 'bridgeHydrationTimer', 'legacyTrainerTimer']) assert.equal(f.evaluate(name), null, name);
  assert.equal(f.status(), 'room-unavailable');
  assert.equal(f.evaluate('canWrite()'), role !== 'student', 'teacher keeps local work; pupil stays locked');
  assert.equal(f.frame.inert, role === 'student');
  assert.equal(f.frame.tabIndex, role === 'student' ? -1 : 0);
  assert.equal(f.w.document.getElementById('controlToggle').disabled, true);
  assert.equal(f.w.document.getElementById('releaseControl').disabled, true);
}

for (const role of ['student', 'teacher', 'restored']) for (const message of TERMINAL_ERRORS) {
  test(`terminal room error ${message}: ${role} retains work and clears live authority`, async () => {
    const f = await createBoardFixture({ role });
    try {
      const socket = await f.connect();
      f.evaluate("state.pages[0].strokes.push({kind:'text',x:12,y:20,text:'fixture work',size:16,color:'#111'});pendingTrainerState={state:{answer:'queued'}};latestTrainerState={state:{answer:'stale'}};bridgeHydrationTimer=setTimeout(()=>{},10000);legacyTrainerTimer=setTimeout(()=>{},250)");
      f.child.draft = { answer: 'retained local draft' };
      const before = f.snapshot(), draft = copy(f.child.draft), navigationCount = f.child.navigations.length;
      socket.deliver('room:error', { message });
      assertDisconnected(f, role);
      assert.deepEqual(f.snapshot(), before);
      assert.deepEqual(f.child.draft, draft);
      assert.equal(f.child.navigations.length, navigationCount, 'terminal error does not reload the iframe');
      assert.equal(socket.disconnected, true);
      assert.equal(socket.listeners.size, 0, 'old socket listeners are detached');
      if (role !== 'student') {
        assert.equal(f.w.sessionStorage.getItem('mathexam.trainerBoard.teacherRoomSession.v1'), null);
        assert.equal(new URL(f.w.location.href).searchParams.has('room'), false);
      }
    } finally { f.close(); }
  });
}

for (const message of ['Нет прав на передачу хода', 'Некорректное состояние доски']) test(`recoverable denial keeps the room, control and hydrated frame: ${message}`, async () => {
  const f = await createBoardFixture();
  try {
    const socket = await f.connect(), before = f.snapshot(), instanceId = f.child.instanceId;
    socket.deliver('room:error', { message });
    assert.equal(f.evaluate('shared.connected && roomStateReceived && bridgeSession.hydrated'), true);
    assert.equal(f.evaluate('canWrite()'), true);
    assert.equal(f.frame.inert, false);
    assert.equal(socket.disconnected, false);
    assert.equal(f.status(), 'connected');
    assert.equal(f.child.instanceId, instanceId);
    assert.deepEqual(f.snapshot(), before);
  } finally { f.close(); }
});

test('late socket, ready and registry events cannot unlock a pupil after a terminal error', async () => {
  const f = await createBoardFixture();
  try {
    const oldSocket = await f.connect(), before = f.snapshot();
    f.holdRegistry();
    f.evaluate('loadTrainerRegistry({force:true})');
    const outgoing = oldSocket.sent.length;
    oldSocket.deliver('room:error', { message: TERMINAL_ERRORS[0] });
    for (const [name, payload] of [
      ['connect'], ['reconnect_attempt'],
      ['room:state', { state: { ...before, control: 'fixture-student', controlVersion: 99 }, you: { participantId: 'fixture-student', role: 'student' } }],
      ['control:changed', { control: 'fixture-student', controlVersion: 99 }],
      ['participants:state', { participants: [{ id: 'fixture-student', role: 'student' }] }],
      ['board:trainer-url-change', { trainerUrl: 'negative-numbers.html' }],
      ['board:trainer-state-change', { trainerId: TRAINER, state: { answer: 'late room state' } }],
      ['board:snapshot', { state: { ...before, pages: [{ id: 'late-page', bg: 'blank', strokes: [] }] } }]
    ]) oldSocket.deliver(name, payload);
    f.sendFrame('mathexam:trainer-ready');
    f.sendFrame('mathexam:trainer-state', { state: { answer: 'late iframe state' } });
    await f.completeRegistry();
    assertDisconnected(f, 'student');
    assert.deepEqual(f.snapshot(), before);
    assert.equal(oldSocket.sent.length, outgoing, 'late callbacks cannot publish through the rejected socket');
    assert.equal(f.evaluate("typeof pausedTrainerBridge !== 'undefined' && !!pausedTrainerBridge?.hydrated"), true, 'matching ready preserves only paused frame metadata');
  } finally { f.close(); }
});

for (const order of ['registry-first', 'room-first']) test(`new teacher room preserves current iframe draft after ${order} acceptance`, async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const oldSocket = await f.connect();
    f.child.draft = { answer: 'old published work' };
    f.sendFrame('mathexam:trainer-state', { state: f.child.draft });
    f.holdRegistry(); f.evaluate('loadTrainerRegistry({force:true})');
    oldSocket.deliver('room:error', { message: TERMINAL_ERRORS[1] });
    const before = f.snapshot(), instanceId = f.child.instanceId, navigationCount = f.child.navigations.length;
    const hydrationCount = f.child.messages.filter(item => item.type === 'mathexam:hydrate').length;
    f.child.draft = { answer: 'current local work after rejection' };
    f.sendFrame('mathexam:trainer-ready'); // A delayed announcement from the same hydrated document.
    const socket = await f.clickCreateRoom(true);
    assert.notEqual(socket, oldSocket);
    socket.deliver('connect');
    assert.equal(f.evaluate('bridgeSession'), null);
    if (order === 'registry-first') {
      await f.completeRegistry();
      assert.equal(f.evaluate('roomStateReceived'), false);
      assert.notEqual(f.status(), 'connected');
      assert.equal(f.evaluate('bridgeSession'), null);
      f.accept(socket, { empty: true });
    } else {
      f.accept(socket, { empty: true });
      assert.equal(f.evaluate('bridgeSession'), null);
      assert.notEqual(f.status(), 'connected');
      await f.completeRegistry();
    }
    await tick();
    assert.equal(f.evaluate('bridgeSession?.hydrated'), true);
    assert.equal(f.status(), 'connected');
    assert.equal(f.child.instanceId, instanceId);
    assert.equal(f.child.navigations.length, navigationCount, 'matching live frame does not reload');
    assert.equal(f.child.messages.filter(item => item.type === 'mathexam:hydrate').length, hydrationCount, 'already hydrated frame is not hydrated again');
    assert.deepEqual(f.snapshot(), before);
    const publications = socket.sent.filter(item => item.name === 'board:trainer-state-change');
    assert.equal(publications.length, 1, 'new accepted room requests one fresh frame snapshot');
    assert.deepEqual(publications[0].payload.state, { answer: 'current local work after rejection' });
    assert.equal(publications[0].payload.roomId, 'fixture-new-2');
    assert.equal(JSON.stringify(socket.sent).includes('old published work'), false, 'discarded cached trainer state never reaches the new room');
    oldSocket.deliver('room:error', { message: TERMINAL_ERRORS[0] });
    assert.equal(f.evaluate('shared.connected'), true, 'late rejection from old socket cannot terminate the new room');
  } finally { f.close(); }
});

function denyLocalStorage(w) {
  Object.defineProperty(w, 'localStorage', { configurable: true,
    get() { throw new w.DOMException('Blocked by browser settings', 'SecurityError'); }
  });
}

for (const [role, writer] of [['student', 'student'], ['restored', 'returning teacher']]) {
  test(`a temporary room lets the ${writer} write when the browser denies localStorage`, async () => {
    const f = await createBoardFixture({ role });
    try {
      const socket = f.socket(), status = f.w.document.getElementById('inkSaveStatus');
      denyLocalStorage(f.w);
      for (const inkDelivery of [undefined, { version: 1, durable: false }]) {
        socket.deliver('connect');
        assert.equal(f.evaluate('canWrite()'), false);
        f.accept(socket, { inkDelivery });
        assert.equal(f.evaluate('roomReady() && canWrite() && deliveryAllowsHistory()'), true);
        assert.match(status.textContent, /Временная комната/);
        assert.notEqual(status.dataset.delivery, 'saved');
        f.evaluate("openText({ x: 15, y: 20 }); editor.value = '3 + 4'; finishText()");
        assert.equal(socket.sent.at(-1).name, 'board:text-add');
        assert.equal(socket.sent.at(-1).payload.stroke.text, '3 + 4');
        socket.deliver('disconnect');
        assert.equal(f.evaluate('canWrite()'), false);
        await tick();
      }
      assert.equal(socket.sent.filter(event => event.name === 'board:text-add').length, 2);
      assert.equal(socket.sent.some(event => event.name === 'board:ink-commit'), false);
    } finally { f.close(); }
  });
}

test('a temporary room cannot bypass durable storage failure after capability changes', async () => {
  const f = await createBoardFixture();
  try {
    const socket = f.socket();
    denyLocalStorage(f.w);
    socket.deliver('connect');
    f.accept(socket);
    assert.equal(f.evaluate('canWrite()'), true);
    for (const durable of [true, false, true]) {
      f.accept(socket, { inkDelivery: { version: 1, durable } });
      assert.equal(f.evaluate('roomReady()'), true);
      assert.equal(f.evaluate('canWrite()'), false);
      assert.equal(f.evaluate('deliveryAllowsHistory()'), false);
      assert.equal(f.w.document.getElementById('inkSaveStatus').dataset.delivery, 'blocked');
    }
  } finally { f.close(); }
});

for (const damaged of [false, true]) {
  test(`a temporary server preserves ${damaged ? 'damaged' : 'pending'} local ink from an earlier session`, async () => {
    const f = await createBoardFixture();
    try {
      const socket = f.socket(), storage = f.w.localStorage;
      const outbox = new f.w.BoardDelivery.Outbox({ storage, id: () => 'pending-ink-01',
        scope: { server: SERVER, roomId: 'fixture-room', participantId: 'fixture-student' } });
      const record = outbox.enqueue({ pageId: 'fixture-page', pageEpoch: 0, controlVersion: 4,
        eventName: 'board:text-add', stroke: { objectId: 'text-01', kind: 'text', text: '6 + 7' } });
      const key = outbox.key(record.opId);
      outbox.close();
      if (damaged) storage.setItem(key, '{broken');
      const before = storage.getItem(key);
      socket.deliver('connect');
      f.accept(socket, { inkDelivery: { version: 1, durable: false } });
      assert.equal(f.evaluate('canWrite()'), false);
      assert.equal(f.w.document.getElementById('downloadPendingInk').hidden, false);
      denyLocalStorage(f.w);
      f.accept(socket);
      assert.equal(f.evaluate('canWrite()'), false);
      assert.equal(f.evaluate('deliveryAllowsHistory()'), false);
      if (!damaged) assert.equal(f.evaluate('inkOutbox.pending()[0].stroke.text'), '6 + 7');
      assert.equal(storage.getItem(key), before);
      assert.equal(socket.sent.some(event => ['board:ink-commit', 'board:text-add'].includes(event.name)), false);
    } finally { f.close(); }
  });
}

test('interrupted teacher text has one identity in local recovery, the outbox and the restored room', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const socket = await f.connect();
    const you = { participantId: 'fixture-teacher', role: 'teacher' };
    const state = { ...f.snapshot(), control: you.participantId, controlVersion: 4,
      participants: [{ id: you.participantId, role: you.role }], inkDelivery: { version: 1, durable: true } };
    socket.deliver('room:state', { state, you });
    f.evaluate("openText({ x: 20, y: 25 }); editor.value = 'Учебная пометка'");
    socket.deliver('disconnect');
    const backup = f.evaluate('recovery.pending.snapshot.pages[0].strokes.at(-1).objectId');
    const pending = JSON.parse(f.evaluate('JSON.stringify(inkOutbox.pending()[0].stroke)'));
    assert.equal(backup, pending.objectId);
    state.pages[0].strokes.push(pending);
    socket.deliver('connect');
    socket.deliver('room:state', { state, you });
    await tick();
    assert.equal(f.evaluate('recovery.copies.some(c => c.snapshot.pages.some(p => p.strokes.some(s => s.text === "Учебная пометка")))'), false);
    assert.equal(f.evaluate('strokesWithPendingInk(page()).filter(s => s.text === "Учебная пометка").length'), 1);
    f.evaluate("openText({ x: 20, y: 25 }); editor.value = 'Учебная пометка'");
    assert.notEqual(f.evaluate('currentTextStroke().objectId'), pending.objectId);
  } finally { f.close(); }
});

for (const reason of TERMINAL_ERRORS) {
  test(`an undelivered stroke can be kept locally after “${reason}” without blocking the next room`, async () => {
    const f = await createBoardFixture({ role: 'teacher' });
    try {
      const socket = await f.connect();
      const you = { participantId: 'fixture-teacher', role: 'teacher' };
      const state = { ...f.snapshot(), control: you.participantId, controlVersion: 4,
        participants: [{ id: you.participantId, role: you.role }], inkDelivery: { version: 1, durable: true } };
      socket.deliver('room:state', { state, you });
      const element = id => f.w.document.getElementById(id);
      const archive = element('archiveRejectedInk');
      f.evaluate("addStroke({ objectId: 'last-stroke', kind: 'text', text: 'Пометка учителя', x: 32, y: 48 })");
      await tick();
      const key = f.evaluate('inkOutbox.key(inkOutbox.pending()[0].opId)');
      const original = JSON.parse(f.w.localStorage.getItem(key));
      socket.deliver('disconnect');
      f.evaluate('updateInkDeliveryStatus()');
      assert.equal(archive.hidden, true, 'temporary disconnect must keep automatic re-delivery');
      archive.click();
      assert.equal(f.evaluate('inkOutbox.pending().length'), 1);
      assert.equal(f.evaluate('deliveryAllowsHistory()'), false);
      socket.deliver('connect');
      socket.deliver('room:error', { message: reason });
      await tick();
      assert.equal(f.evaluate('shared.roomId'), '');
      assert.equal(element('downloadPendingInk').hidden, false);
      assert.equal(element('retryPendingInk').hidden, true, 'no false retry action after losing the room');
      assert.equal(archive.hidden, false);
      assert.equal(f.evaluate('canWrite()'), false, 'require explicit archive first');
      assert.equal(f.evaluate('deliveryAllowsHistory()'), false);
      assert.equal(element('inkSaveStatus').dataset.delivery, 'blocked');
      archive.click();
      const saved = JSON.parse(f.w.localStorage.getItem(key));
      assert.deepEqual(saved, { ...original, status: 'archived' });
      assert.equal(f.evaluate('inkOutbox.export().records[0].stroke.text'), 'Пометка учителя');
      assert.equal(f.evaluate('canWrite() && deliveryAllowsHistory()'), true);
      assert.equal(f.frame.inert, false, 'the local trainer also becomes editable again');
      assert.equal(f.frame.tabIndex, 0);
      assert.equal(f.w.document.body.classList.contains('viewer'), false);
      assert.notEqual(element('inkSaveStatus').dataset.delivery, 'saved');
      assert.equal(element('inkRetentionNote').hidden, true);
      const next = await f.clickCreateRoom(true);
      assert.notEqual(next, socket);
      next.deliver('connect');
      next.deliver('room:state', { state: null, you, inkDelivery: { version: 1, durable: true } });
      await tick();
      assert.equal(f.evaluate('inkOutbox.active().length'), 0);
      assert.equal(JSON.stringify(next.sent).includes('Пометка учителя'), false);
      assert.deepEqual(JSON.parse(f.w.localStorage.getItem(key)), saved);
    } finally { f.close(); }
  });
}

test('a room creation response leaves a newly started text or pen stroke on the original sheet', async () => {
  for (const tool of ['text', 'pen']) {
    const f = await createBoardFixture({ role: 'teacher' });
    try {
      await f.connect();
      const initialRoom = f.evaluate('shared.roomId');
      const fetch = f.w.fetch;
      let release;
      f.w.fetch = async (url, options) => {
        if (String(url).endsWith('/api/rooms') && options?.method === 'POST') {
          await new Promise(resolve => { release = resolve; });
        }
        return fetch(url, options);
      };
      f.w.document.getElementById('createRoom').click();
      await tick();
      assert.equal(typeof release, 'function');
      if (tool === 'text') f.evaluate("openText({ x: 10, y: 25 }); editor.value = 'Неоконченная запись'");
      else f.evaluate("drawing = true; current = { objectId: 'pending-pen', points: [{ x: 10, y: 25 }] }");
      release();
      await tick();
      assert.equal(f.evaluate('shared.roomId'), initialRoom);
      if (tool === 'text') assert.equal(f.evaluate('currentTextStroke().text'), 'Неоконченная запись');
      else assert.equal(f.evaluate('drawing && current.objectId'), 'pending-pen');
    } finally { f.close(); }
  }
});

test('continuing a room waits for its board snapshot after an ink receipt, including a duplicate after erase', async () => {
  for (const erased of [false, true]) {
    const f = await createBoardFixture({ role: 'teacher' });
    try {
      const socket = await f.connect();
      const initialRoom = f.evaluate('shared.roomId');
      const you = { participantId: 'fixture-teacher', role: 'teacher' };
      const state = { ...f.snapshot(), control: you.participantId, controlVersion: 4,
        participants: [{ id: you.participantId, role: you.role }], inkDelivery: { version: 1, durable: true } };
      socket.deliver('room:state', { state, you });
      let stroke;
      socket.timeout = () => ({ emit(event, record, callback) {
        assert.equal(event, 'board:ink-commit');
        stroke = copy(record.stroke);
        callback(null, { ok: true, durable: true, duplicate: erased, roomId: record.roomId,
          opId: record.opId, pageId: record.pageId, pageEpoch: record.pageEpoch, stroke });
      } });
      f.evaluate("openText({ x: 20, y: 25 }); editor.value = 'Последняя надпись'; finishText()");
      await tick();
      assert.equal(f.evaluate('deliveryPending()'), false);
      assert.equal(await f.clickCreateRoom(true), socket, 'receipt alone cannot seed a new room');
      assert.equal(f.evaluate('shared.roomId'), initialRoom);
      if (!erased) state.pages[0].strokes.push(stroke);
      socket.deliver('room:state', { state, you });
      const next = await f.clickCreateRoom(true);
      assert.notEqual(next, socket);
      next.deliver('connect');
      next.deliver('room:state', { state: null, you, control: you.participantId, inkDelivery: { version: 1, durable: true } });
      const seed = next.sent.find(entry => entry.name === 'board:snapshot').payload.state;
      assert.equal(seed.pages[0].strokes.filter(value => value.objectId === stroke.objectId).length, erased ? 0 : 1);
    } finally { f.close(); }
  }
});

test('accepted uninitialized replacement room preserves the live teacher draft while awaiting the seed snapshot', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const oldSocket = await f.connect();
    oldSocket.deliver('room:error', { message: TERMINAL_ERRORS[1] });
    const instanceId = f.child.instanceId, navigationCount = f.child.navigations.length;
    const hydrationCount = f.child.messages.filter(item => item.type === 'mathexam:hydrate').length;
    f.child.draft = { answer: '59' };
    const socket = await f.clickCreateRoom(true);
    socket.deliver('connect');
    // This is the actual server envelope before a fresh room has accepted its
    // first board snapshot. Membership is accepted even though state is null.
    socket.deliver('room:state', { state: null, control: 'fixture-teacher', controlVersion: 1,
      you: { participantId: 'fixture-teacher', role: 'teacher' }, inkDelivery: { version: 1, durable: true } });
    await tick();
    assert.equal(f.child.instanceId, instanceId, 'uninitialized board storage never reloads the retained trainer document');
    assert.equal(f.child.navigations.length, navigationCount);
    assert.equal(f.child.messages.filter(item => item.type === 'mathexam:hydrate').length, hydrationCount);
    assert.deepEqual(f.child.draft, { answer: '59' });
    assert.notEqual(f.w.document.getElementById('inkSaveStatus').dataset.delivery, 'saved', 'seed remains unconfirmed');
    assert.equal(f.evaluate('roomReady()'), false, 'only the full sheet can unlock a newly joined writer');
    assert.equal(socket.sent.filter(item => item.name === 'board:trainer-state-change').length, 0,
      'do not publish the retained input before the replacement sheet is confirmed');
    socket.deliver('room:state', { state: { ...f.snapshot(), control: 'fixture-teacher', controlVersion: 1,
      inkDelivery: { version: 1, durable: true } }, you: { participantId: 'fixture-teacher', role: 'teacher' } });
    await tick();
    const publications = socket.sent.filter(item => item.name === 'board:trainer-state-change');
    assert.ok(publications.length > 0, 'accepted writer sends the current retained trainer state');
    assert.ok(publications.every(item => item.payload.roomId === 'fixture-new-2' && item.payload.state.answer === '59'));
    assert.equal(f.child.instanceId, instanceId);
    assert.deepEqual(f.child.draft, { answer: '59' });
    assert.equal(f.w.document.getElementById('inkSaveStatus').dataset.delivery, 'saved');
  } finally { f.close(); }
});

for (const mismatch of ['url', 'generation', 'version']) test(`paused frame metadata cannot resume after ${mismatch} mismatch`, async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const oldSocket = await f.connect();
    oldSocket.deliver('room:error', { message: TERMINAL_ERRORS[0] });
    const oldInstance = f.child.instanceId, oldNavigationCount = f.child.navigations.length;
    if (mismatch === 'url') f.evaluate("state.trainerUrl='negative-numbers.html?seed=fixture-seed'");
    if (mismatch === 'generation') f.evaluate('frameGeneration++');
    if (mismatch === 'version') {
      f.holdRegistry(); f.evaluate('loadTrainerRegistry({force:true})');
      const changed = copy(REGISTRY); changed.trainers[0].version = '2.0.0';
      await f.completeRegistry(changed);
    }
    const socket = await f.clickCreateRoom(true); socket.deliver('connect'); f.accept(socket, { empty: true });
    await tick();
    assert.equal(f.evaluate('!!bridgeSession?.hydrated'), false);
    assert.equal(f.evaluate("typeof pausedTrainerBridge !== 'undefined' && pausedTrainerBridge === null"), true);
    assert.notEqual(f.status(), 'connected');
    assert.equal(socket.sent.filter(item => item.name === 'board:trainer-state-change').length, 0);
    if (mismatch === 'url') {
      assert.equal(f.child.instanceId, oldInstance, 'unsupported URL cannot reuse a different registered trainer');
      assert.equal(f.status(), 'unsupported-trainer', 'accepted new room must not retain the old room-unavailable status');
    }
    else assert.equal(f.child.navigations.length, oldNavigationCount + 1, 'registered trainer gets a fresh controlled handshake');
  } finally { f.close(); }
});

test('a new iframe instance ready before onload cannot inherit paused hydration in a new room', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const oldSocket = await f.connect();
    oldSocket.deliver('room:error', { message: TERMINAL_ERRORS[0] });
    const navigationCount = f.child.navigations.length;
    // A self-reload retains the WindowProxy/path and sends ready before onload.
    f.child.instanceId = 'fixture-self-reloaded-instance'; f.child.hydrated = false;
    f.child.draft = { answer: 'fresh document, never hydrated' };
    f.sendFrame('mathexam:trainer-ready');
    assert.equal(f.evaluate("typeof pausedTrainerBridge !== 'undefined' && pausedTrainerBridge === null"), true);
    const socket = await f.clickCreateRoom(true); socket.deliver('connect'); f.accept(socket, { empty: true });
    assert.equal(f.evaluate('!!bridgeSession?.hydrated'), false);
    assert.equal(f.child.navigations.length, navigationCount + 1, 'new room reloads instead of restoring stale document metadata');
    assert.equal(socket.sent.filter(item => item.name === 'board:trainer-state-change').length, 0);
    f.frame.onload();
    f.sendFrame('mathexam:trainer-ready');
    await tick();
    assert.equal(f.evaluate('bridgeSession?.hydrated'), true);
    assert.equal(f.status(), 'connected');
    const publications = socket.sent.filter(item => item.name === 'board:trainer-state-change');
    assert.equal(publications.length, 1);
    assert.deepEqual(publications[0].payload.state, { answer: 'initial' });
  } finally { f.close(); }
});

test('checking another server and failing to create a room there leave the active room and its retry on the original server', async () => {
  const f = await createBoardFixture({role: 'teacher'});
  try {
    const active = await f.connect(), roomId = f.evaluate('shared.roomId');
    const other = 'https://next-room.invalid', prospectiveRequests = [];
    const fetch = f.w.fetch;
    let finishCreation;
    f.w.fetch = (input, options) => {
      const url = new URL(input, ORIGIN);
      if (url.origin !== other) return fetch(input, options);
      prospectiveRequests.push([url.pathname, options?.method || 'GET']);
      if (url.pathname === '/health') return Promise.resolve({ok: true, json: async () => ({ok: true})});
      if (url.pathname === '/api/rooms') return new Promise(resolve => {finishCreation = resolve;});
      throw new Error('Unexpected prospective request ' + url);
    };
    f.w.document.getElementById('serverUrl').value = other;
    await f.w.document.getElementById('checkServer').onclick();
    const pending = f.w.document.getElementById('createRoom').onclick();
    await tick();
    assert.deepEqual(prospectiveRequests, [['/health', 'GET'], ['/api/rooms', 'POST']]);
    assert.equal(f.evaluate('shared.server'), SERVER);
    assert.equal(f.evaluate('trainerRegistry.server'), SERVER);
    assert.equal(f.status(), 'connected');
    active.deliver('participants:state', {participants: [{id: 'still-here', role: 'student', connected: true}]});
    assert.equal(f.evaluate('shared.participants[0].id'), 'still-here', 'the active socket still receives messages while B is pending');
    finishCreation({ok: false});
    await pending;
    assert.equal(f.evaluate('shared.roomId'), roomId);
    assert.equal(f.evaluate('roomReady()'), true);
    assert.equal(f.w.localStorage.getItem('mathexam.trainerBoard.serverUrl'), SERVER);
    assert.equal(new URL(f.w.document.getElementById('studentLink').value).searchParams.get('server'), SERVER);

    active.deliver('disconnect');
    assert.equal(f.evaluate('canWrite()'), false, 'A still freezes the board on transport loss');
    await f.w.document.getElementById('connectRoom').onclick();
    const retry = f.socket();
    assert.notEqual(retry, active);
    assert.equal(retry.server, SERVER);
    retry.deliver('connect');
    assert.equal(retry.sent.find(item => item.name === 'room:join').payload.roomId, roomId);
    f.accept(retry);
    assert.equal(f.evaluate('canWrite()'), true);
  } finally { f.close(); }
});

test('a cross-server room switch requires the destination registry and ignores outstanding responses from the old room', async () => {
  const f = await createBoardFixture({role: 'teacher'});
  try {
    const previous = await f.connect(), oldRoomId = f.evaluate('shared.roomId');
    const other = 'https://next-room.invalid', requests = [];
    const protectedEntry = {...REGISTRY.trainers[0], trainerId: 'peterson6-complete', file: 'trainers/peterson6-complete.html'};
    const fetch = f.w.fetch;
    let destinationTrainers = [];
    f.w.fetch = (input, options) => {
      const url = new URL(input, ORIGIN);
      if (url.origin !== other) return fetch(input, options);
      requests.push(url.pathname);
      const data = url.pathname === '/api/trainer-registry' ? {...REGISTRY, trainers: destinationTrainers}
        : {roomId: 'destination-room', teacherToken: 'next-teacher', studentToken: 'next-student'};
      return Promise.resolve({ok: true, json: async () => f.w.JSON.parse(JSON.stringify(data))});
    };
    f.w.document.getElementById('serverUrl').value = other;
    f.evaluate("state.trainerUrl='/trainers/peterson6-complete.html'");
    await f.w.document.getElementById('continueRoom').onclick();
    assert.deepEqual(requests, ['/api/trainer-registry'], 'an unsupported protected trainer blocks the room POST');
    assert.equal(f.evaluate('shared.roomId'), oldRoomId);
    assert.equal(f.evaluate('trainerRegistry.server'), SERVER);
    assert.equal(f.evaluate('roomReady()'), true);

    f.holdRegistry();
    const pendingOldRegistry = f.evaluate('loadTrainerRegistry({force:true})');
    destinationTrainers = [protectedEntry];
    await f.w.document.getElementById('continueRoom').onclick();
    assert.deepEqual(requests, ['/api/trainer-registry', '/api/trainer-registry', '/api/rooms']);
    const next = f.socket();
    assert.equal(previous.disconnected, true);
    assert.equal(next.server, other);
    next.deliver('connect');
    assert.equal(next.sent.find(item => item.name === 'room:join').payload.token, 'next-teacher');
    await f.completeRegistry();
    await pendingOldRegistry;
    assert.equal(f.evaluate('trainerRegistry.server'), other);
    assert.equal(f.evaluate("trainerRegistry.byId.has('peterson6-complete')"), true);
    assert.equal(f.evaluate('shared.roomId'), 'destination-room');
    assert.equal(new URL(f.w.document.getElementById('studentLink').value).searchParams.get('server'), other);
  } finally { f.close(); }
});

test('opening a trainer after rejection rearms recovery for ready before room acceptance and onload', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const oldSocket = await f.connect();
    oldSocket.deliver('room:error', { message: TERMINAL_ERRORS[0] });
    // Keep the seed so createRoom cannot mask the race with its own URL reload.
    f.evaluate("openTrainer('negative-numbers-line.html?fresh=1&seed=fixture-seed')");
    const navigationCount = f.child.navigations.length;
    assert.equal(f.evaluate('frameLoaded'), false);
    assert.equal(f.evaluate('bridgeReloadNeeded'), false);
    assert.equal(f.evaluate('pausedTrainerBridge'), null);
    f.sendFrame('mathexam:trainer-ready');
    assert.equal(f.evaluate('bridgeReloadNeeded'), true, 'rejected-room ready must rearm recovery after setTrainerFrameSrc cleared it');
    assert.equal(f.evaluate('bridgeSession'), null);
    const socket = await f.clickCreateRoom(true); socket.deliver('connect'); f.accept(socket, { empty: true });
    assert.equal(f.child.navigations.length, navigationCount);
    assert.equal(f.evaluate('!!bridgeSession?.hydrated'), false);
    assert.equal(socket.sent.filter(item => item.name === 'board:trainer-state-change').length, 0);
    f.frame.onload();
    assert.equal(f.child.navigations.length, navigationCount + 1, 'one controlled reload follows acceptance and onload');
    f.frame.onload(); f.sendFrame('mathexam:trainer-ready'); await tick();
    assert.equal(f.evaluate('bridgeSession?.hydrated'), true);
    assert.equal(f.status(), 'connected');
    assert.equal(f.child.navigations.length, navigationCount + 1, 'recovery does not loop');
    assert.equal(socket.sent.filter(item => item.name === 'board:trainer-state-change').length, 1);
  } finally { f.close(); }
});

for (const order of ['registry-first', 'room-first']) test(`ordinary reconnect waits for accepted room state: ${order}`, async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const socket = await f.connect(), instanceId = f.child.instanceId, navigationCount = f.child.navigations.length;
    const initialPublications = socket.sent.filter(item => item.name === 'board:trainer-state-change').length;
    f.holdRegistry(); socket.deliver('disconnect'); socket.deliver('connect');
    assert.equal(f.evaluate('roomStateReceived'), false);
    assert.equal(f.evaluate('bridgeSession?.hydrated'), true, 'ordinary transport loss keeps the same hydrated frame');
    assert.notEqual(f.status(), 'connected');
    if (order === 'registry-first') {
      await f.completeRegistry();
      assert.equal(f.evaluate('roomStateReceived'), false);
      assert.notEqual(f.status(), 'connected', 'registry completion alone cannot show connected');
      f.accept(socket, { empty: true });
    } else {
      f.accept(socket, { empty: true });
      assert.notEqual(f.status(), 'connected', 'room acceptance still waits for registry');
      await f.completeRegistry();
    }
    await tick();
    assert.equal(f.status(), 'connected');
    assert.equal(f.child.instanceId, instanceId);
    assert.equal(f.child.navigations.length, navigationCount);
    const publications = socket.sent.filter(item => item.name === 'board:trainer-state-change');
    assert.equal(publications.length, initialPublications + (order === 'room-first' ? 1 : 0), 'status transition itself never publishes; registry reconciliation may request current state');
    if (order === 'registry-first') {
      const draft = copy(f.child.draft);
      socket.deliver('room:state', { state: { latestTrainerState: {
        trainerId: TRAINER, protocolVersion: 1, trainerVersion: '1.0.0', stateSchemaVersion: 1,
        state: { answer: '<b>invalid bridge payload</b>' }
      } } });
      assert.equal(f.status(), 'state-invalid', 'connection status refresh cannot overwrite subsequent validation failure');
      assert.deepEqual(f.child.draft, draft, 'invalid incoming state never reaches the child');
      assert.equal(socket.sent.filter(item => item.name === 'board:trainer-state-change').length, publications.length);
    }
  } finally { f.close(); }
});

test('teacher freezes mutations during transport loss and preserves an unconfirmed copy on rejoin', async () => {
  const f=await createBoardFixture({role:'teacher'});
  try {
    const socket=await f.connect(), accepted=f.snapshot();
    f.evaluate("state.pages[0].strokes.push({objectId:'unconfirmed-object',kind:'text',x:12,y:20,text:'local work',size:5,color:'#111'})");
    socket.deliver('disconnect');
    assert.equal(f.evaluate('canWrite()'),false);
    assert.equal(f.frame.inert,true);
    assert.match(f.w.document.getElementById('roomNoticeText').textContent,/Ученик не получает/);
    assert.equal(f.w.document.getElementById('addSheet').disabled,true);
    assert.equal(f.evaluate("openTrainer('negative-numbers.html')"),false);
    const count=socket.sent.length;
    f.evaluate("emitWriter('board:text-add',{stroke:{text:'blocked'}})");
    assert.equal(socket.sent.length,count);
    socket.deliver('connect');
    assert.equal(f.evaluate('canWrite()'),false,'transport alone is not room acceptance');
    assert.notEqual(f.w.document.getElementById('shareStatus').textContent,'подключено');
    socket.deliver('room:state',{state:{...accepted,control:'fixture-teacher',controlVersion:4,participants:[{id:'fixture-teacher',role:'teacher',connected:true}]},you:{participantId:'fixture-teacher',role:'teacher'}});
    await tick();
    assert.equal(f.evaluate('canWrite()'),true);
    assert.deepEqual(f.snapshot(),accepted,'authoritative room is not overwritten');
    assert.equal(f.evaluate('recovery.copies.length'),1);
    assert.equal(f.evaluate('recovery.copies[0].snapshot.pages[0].strokes[0].objectId'),'unconfirmed-object');
    assert.equal(f.w.document.getElementById('roomRecovery').hidden,false);
    assert.equal(f.w.document.getElementById('roomNotice').hidden,true);
    const stored=JSON.parse(f.w.sessionStorage.getItem('mathexam.trainerBoard.recovery.v1'));
    assert.equal(stored.copies.length,1);
    assert(!JSON.stringify(stored).includes('fixture-teacher-token'));
  } finally { f.close(); }
});

test('a fast reload saves a teacher draft without sending it or modifying the live sheet', async () => {
  const f = await createBoardFixture({ role: 'restored' });
  let savedSheet, original;
  try {
    const socket = await f.connect();
    original = f.snapshot();
    const count = socket.sent.length;
    f.evaluate("openText({x:10,y:20});editor.value='unfinished answer'");
    f.w.dispatchEvent(new f.w.Event('pagehide'));
    assert.deepEqual(f.snapshot(), original);
    assert.equal(socket.sent.length, count);
    savedSheet = f.w.sessionStorage.getItem(f.evaluate('sheetKey()'));
    assert.equal(JSON.parse(savedSheet).pages[0].strokes[0].text, 'unfinished answer');
    assert(!savedSheet.includes('fixture-teacher-token'));
  } finally { f.close(); }
  const g = await createBoardFixture({ role: 'restored', savedSheet });
  try {
    const socket = g.socket();
    socket.deliver('connect');
    socket.deliver('room:state', { state: { ...original, control: 'fixture-teacher', controlVersion: 4 },
      you: { role: 'teacher', participantId: 'fixture-teacher' } });
    assert.deepEqual(g.snapshot(), original);
    assert.equal(g.evaluate('recovery.copies.length'), 1);
    assert.equal(g.evaluate('selectedRecovery().snapshot.pages[0].strokes[0].text'), 'unfinished answer');
    assert(!socket.sent.some(item => item.name.startsWith('board:')));
  } finally { g.close(); }
});

test('undo stays locked through a full read when the page acknowledgement races the timeout', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const socket = await f.connect(), original = f.snapshot();
    f.evaluate("addStroke({...newObjectMeta(),kind:'text',text:'one',x:10,y:20});undo()");
    const timer = f.timers.get(f.evaluate('historyTimer'));
    timer.callback();
    assert.equal(socket.sent.at(-1).name, 'room:state');
    socket.deliver('board:page-state', { pageIndex: 0, page: original.pages[0] });
    assert.equal(f.w.document.getElementById('clear').disabled, true);
    f.evaluate("openTrainer('negative-numbers.html')");
    const changed = f.snapshot().trainerUrl;
    assert.notEqual(changed, original.trainerUrl);
    socket.deliver('room:state', { state: { ...original, control: 'fixture-teacher', controlVersion: 4 } });
    assert.equal(f.snapshot().trainerUrl, changed, 'a history read cannot undo a newer assignment');
    assert.equal(f.w.document.getElementById('clear').disabled, false);
    assert.equal(f.w.document.getElementById('redo').disabled, false);
    f.evaluate('redo()');
    f.timers.get(f.evaluate('historyTimer')).callback();
    socket.deliver('room:state', { state: original });
    assert.equal(f.w.document.getElementById('redo').disabled, true, 'an unavailable redo cannot lock the next edit');
  } finally { f.close(); }
});

function startSheetCheck(f, socket, state) {
  Object.defineProperty(f.w.document, 'hidden', { configurable: true, value: false });
  let acknowledge;
  socket.timeout = () => ({ emit(name, callback) { assert.equal(name, 'room:check'); acknowledge = callback; } });
  socket.deliver('room:state', { boardSync: 1, state });
  f.timers.get(socket.boardCheckTimer).callback();
  return acknowledge;
}

test('an old check cannot erase work in progress or reconnect a newer room', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const socket = await f.connect();
    const original = { ...f.snapshot(), control: 'fixture-teacher', controlVersion: 4 };
    const reply = startSheetCheck(f, socket, original);
    f.evaluate("addStroke({...newObjectMeta(),kind:'text',text:'new',x:10,y:20})");
    reply(null, { currentPage: 0, pages: [], controlVersion: 4 });
    assert.equal(f.evaluate('roomReady()'), true);
    assert.equal(f.snapshot().pages[0].strokes.length, 1);
    assert(!socket.sent.some(item => item.name === 'room:state'));
    const late = startSheetCheck(f, socket, { ...original, ...f.snapshot() });
    const other = await f.clickCreateRoom();
    other.deliver('connect'); f.accept(other);
    late(new Error('timeout'));
    await tick();
    assert.equal(f.socket(), other);
    assert.equal(f.evaluate('roomReady()'), true);
    assert.equal(f.sockets.length, 2);
  } finally { f.close(); }
});

test('a repair preserves the only saved room draft when the separate recovery key is full', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const socket = await f.connect();
    const original = { ...f.snapshot(), control: 'fixture-teacher', controlVersion: 4 };
    f.evaluate("addStroke({...newObjectMeta(),kind:'text',text:'unconfirmed',x:10,y:20})");
    const reply = startSheetCheck(f, socket, { ...original, ...f.snapshot() });
    const write = f.w.Storage.prototype.setItem;
    f.w.Storage.prototype.setItem = function (key, value) {
      if (key === f.evaluate('RECOVERY_KEY')) throw new f.w.DOMException('full', 'QuotaExceededError');
      return write.call(this, key, value);
    };
    reply(null, { ...original, pages: [[original.pages[0].id, 'grid', 0, null]] });
    assert.equal(f.evaluate('roomReady()'), false);
    socket.deliver('room:state', { boardSync: 1, state: original });
    assert.equal(f.evaluate('roomReady()'), true);
    assert.equal(f.snapshot().pages[0].strokes.length, 0);
    f.w.dispatchEvent(new f.w.Event('pagehide'));
    assert.equal(f.evaluate('recoveryStorageFailed'), true);
    assert(f.w.sessionStorage.getItem(f.evaluate('sheetKey()')).includes('unconfirmed'));
  } finally { f.close(); }
});

test('explicit continuation retains local writing after a terminal error', async () => {
  const f=await createBoardFixture({role:'teacher'});
  try {
    const old=await f.connect();
    old.deliver('room:error',{message:'Комната не найдена'});
    assert.equal(f.evaluate('canWrite()'),true);
    assert.match(f.w.document.getElementById('roomNoticeText').textContent,/Создайте новую комнату/);
    f.evaluate("addStroke({objectId:'new-local',kind:'text',x:1,y:2,text:'saved',color:'#111',size:5})");
    const snapshot=f.snapshot(), next=await f.clickCreateRoom(true);
    next.deliver('connect');
    assert.equal(f.evaluate('canWrite()'),false,'a new socket cannot write before room acceptance');
    assert.equal(next.sent.some(x=>x.name==='board:snapshot'),false);
    // The real server represents a newly created, uninitialized teacher room
    // as state:null with the controller and participant in the envelope.
    next.deliver('room:state',{role:'teacher',state:null,control:'fixture-teacher',controlVersion:1,you:{participantId:'fixture-teacher',role:'teacher'}});
    assert.deepEqual(next.sent.find(x=>x.name==='board:snapshot').payload.state,snapshot);
    assert.equal(f.evaluate('canWrite()'),false,'membership alone cannot open the sheet for editing');
    assert.ok(f.timers.has(next.boardJoinTimer));
    next.deliver('room:state',{role:'teacher',state:null,you:{participantId:'fixture-teacher',role:'teacher'}});
    next.deliver('room:state',{state:{pages:[]}});
    assert.equal(next.sent.filter(x=>x.name==='board:snapshot').length,1);
    assert.equal(f.evaluate('roomReady()'),false);
    next.deliver('room:state',{state:{...snapshot,control:'fixture-teacher',controlVersion:1}});
    assert.equal(f.evaluate('canWrite()'),true);
    assert.equal(next.boardJoinTimer,null);
    assert.equal(f.w.document.getElementById('roomNotice').hidden,true);
  } finally { f.close(); }
});

test('teacher sees student offline without confusing it with teacher transport failure', async () => {
  const f=await createBoardFixture({role:'teacher'});
  try {
    const socket=await f.connect();
    socket.deliver('participants:state',{participants:[{id:'fixture-teacher',role:'teacher',connected:true},{id:'fixture-student',role:'student',connected:false}]});
    assert.match(f.w.document.getElementById('roomNoticeText').textContent,/Ученик не в сети/);
    assert.equal(f.evaluate('canWrite()'),true,'teacher is still connected to the room');
    socket.deliver('participants:state',{participants:[{id:'fixture-teacher',role:'teacher',connected:true},{id:'fixture-student',role:'student',connected:true}]});
    assert.equal(f.w.document.getElementById('roomNotice').hidden,true);
  } finally { f.close(); }
});

test('opening a recovery copy is explicit and does not overwrite the shared room', async () => {
  const f=await createBoardFixture({role:'teacher'});
  try {
    const socket=await f.connect(), accepted=f.snapshot();
    f.evaluate("state.pages[0].strokes.push({objectId:'local-only',kind:'text',x:12,y:20,text:'saved',size:5,color:'#111'})");
    socket.deliver('disconnect');socket.deliver('connect');
    socket.deliver('room:state',{state:{...accepted,control:'fixture-teacher',controlVersion:4,participants:[{id:'fixture-teacher',role:'teacher',connected:true}]},you:{participantId:'fixture-teacher',role:'teacher'}});
    await tick();
    const sent=socket.sent.length;
    f.w.confirm=()=>false;f.w.document.getElementById('roomRecoveryRestore').click();
    assert.equal(f.evaluate('shared.connected'),true);
    assert.deepEqual(f.snapshot(),accepted);
    f.w.confirm=()=>true;f.w.document.getElementById('roomRecoveryRestore').click();
    assert.equal(f.evaluate('shared.connected'),false);
    assert.equal(f.evaluate('shared.roomId'),'');
    assert.equal(f.evaluate('canWrite()'),true);
    assert.equal(f.snapshot().pages[0].strokes[0].objectId,'local-only');
    assert.equal(socket.sent.length,sent,'no snapshot or mutation is sent to the previous room');
  } finally { f.close(); }
});

test('normal local teacher mode states pupil cannot see work without a disruptive warning row', async () => {
  const f=await createBoardFixture({role:'teacher'});
  try {
    assert.equal(f.evaluate('canWrite()'),true);
    assert.match(f.w.document.getElementById('shareStatus').textContent,/Локально — ученик не видит/);
    assert.equal(f.w.document.getElementById('roomNotice').hidden,true);
    assert.equal(f.w.document.getElementById('openShare').hidden,false);
  } finally { f.close(); }
});

test('a queued callback from the old socket cannot unlock or reject the replacement room', async () => {
  const f=await createBoardFixture({role:'teacher'});
  try {
    const old=await f.connect(), before=f.snapshot();
    const delayedState=[...old.listeners.get('room:state')][0],delayedError=[...old.listeners.get('room:error')][0],delayedDisconnect=[...old.listeners.get('disconnect')][0];
    await f.evaluate('connectRoom()');
    const replacement=f.socket();
    assert.notEqual(replacement,old);
    replacement.deliver('connect');
    assert.equal(f.evaluate('canWrite()'),false);
    delayedState({state:{...before,control:'fixture-teacher',controlVersion:99},you:{participantId:'fixture-teacher',role:'teacher'}});
    delayedError({message:'Комната не найдена'});
    assert.equal(f.evaluate('canWrite()'),false);
    assert.equal(f.evaluate('shared.socket')===replacement,true);
    f.accept(replacement);
    assert.equal(f.evaluate('canWrite()'),true);
    delayedDisconnect();
    assert.equal(f.evaluate('canWrite()'),true);
    assert.deepEqual(f.snapshot(),before);
  } finally { f.close(); }
});

test('late empty initial room snapshot requests fresh current trainer state without reloading the frame', async () => {
  const f=await createBoardFixture({role:'teacher'});
  try {
    const socket=await f.connect(),before=f.snapshot(),instance=f.child.instanceId;
    const publications=()=>socket.sent.filter(x=>x.name==='board:trainer-state-change');
    assert.equal(publications().length,1);
    f.child.draft={answer:'latest live work'};
    // The first room:state response was generated before the initial SDK state
    // reached the server. It can therefore explicitly carry null.
    socket.deliver('room:state',{state:{...before,latestTrainerState:null,control:'fixture-teacher',controlVersion:4},you:{participantId:'fixture-teacher',role:'teacher'}});
    await tick();
    assert.equal(publications().length,2);
    assert.deepEqual(publications().at(-1).payload.state,{answer:'latest live work'});
    assert.deepEqual(copy(f.evaluate('latestTrainerState.state')),{answer:'latest live work'});
    assert.equal(f.child.instanceId,instance);
    assert.equal(f.status(),'connected');
  } finally { f.close(); }
});

test('empty authoritative snapshot does not let a read-only pupil republish state', async () => {
  const f=await createBoardFixture({role:'student'});
  try {
    const socket=await f.connect(),before=f.snapshot();
    socket.deliver('room:state',{state:{...before,latestTrainerState:null,control:'fixture-teacher',controlVersion:5},you:{participantId:'fixture-student',role:'student'}});
    await tick();
    assert.equal(f.evaluate('canWrite()'),false);
    assert.equal(socket.sent.filter(x=>x.name==='board:trainer-state-change').length,1);
    // The single earlier publication belongs to fixture setup, before the
    // authoritative control change. The viewer never sends a second one.
  } finally { f.close(); }
});

for (const role of ['teacher', 'student']) {
  test('a sheet refresh leaves the ' + role + ' trainer draft intact only during the same turn', async () => {
    const f = await createBoardFixture({ role });
    try {
      const socket = await f.connect();
      const you = { participantId: 'fixture-' + role, role };
      const state = { ...f.snapshot(), control: you.participantId, controlVersion: 4,
        roomId: f.evaluate('shared.roomId'), latestTrainerState: null, inkDelivery: { version: 1, durable: true } };
      socket.deliver('room:state', { state, you });
      await tick();
      const published = copy(f.evaluate('latestTrainerState'));
      assert.ok(published?.state);
      const old = { ...published, state: { answer: 'older snapshot' } };
      f.child.draft = { answer: 'still typing' };
      state.pages[0].bg = 'lined';
      socket.deliver('room:state', { boardRefresh: true, you, state: { ...state, latestTrainerState: old } });
      await tick();
      assert.equal(f.snapshot().pages[0].bg, 'lined');
      assert.deepEqual(f.child.draft, { answer: 'still typing' });
      assert.deepEqual(copy(f.evaluate('latestTrainerState')), published);
      socket.deliver('room:state', { boardRefresh: true, you, state: { ...state,
        control: 'other-participant', controlVersion: 5, latestTrainerState: old } });
      await tick();
      assert.equal(f.evaluate('canWrite()'), false);
      assert.deepEqual(f.child.draft, old.state, 'a former writer follows the current controller');
    } finally { f.close(); }
  });
}

test('a late sheet response cannot undo a new trainer selection', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const socket = await f.connect();
    const you = { participantId: 'fixture-teacher', role: 'teacher' };
    const state = { ...f.snapshot(), control: you.participantId, controlVersion: 4,
      roomId: f.evaluate('shared.roomId'), latestTrainerState: copy(f.evaluate('latestTrainerState')),
      inkDelivery: { version: 1, durable: true } };
    socket.deliver('room:state', { state, you });
    assert.equal(f.evaluate("openTrainer('/trainers/praktika.html?task=school-symbolic-01-method')"), true);
    const selected = f.snapshot().trainerUrl;
    assert.notEqual(selected, state.trainerUrl);
    socket.deliver('room:state', { boardRefresh: true, you, state });
    assert.equal(f.snapshot().trainerUrl, selected);
    assert.equal(f.evaluate('latestTrainerState'), null);
    assert.equal(f.evaluate('canWrite()'), true);
  } finally { f.close(); }
});

test('the client uses the joined socket for drawing and keeps the room credential out of relayed events', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const socket = await f.connect();
    assert.ok(f.evaluate('shared.token'));
    for (const name of ['board:stroke-start', 'board:stroke-points', 'board:stroke-end', 'board:text-add']) {
      f.evaluate("emitWriter('" + name + "', { pageIndex: 0 })");
      const sent = socket.sent.at(-1);
      assert.equal(sent.name, name);
      assert.deepEqual(Object.keys(sent.payload).sort(), ['controlVersion', 'pageIndex']);
      assert.equal(sent.payload.controlVersion, f.evaluate('shared.controlVersion'));
      assert.equal(Object.hasOwn(sent.payload,'token'), false);
      assert.equal(Object.hasOwn(sent.payload,'roomId'), false);
    }
  } finally { f.close(); }
});

test('an existing nonempty authoritative snapshot is not replaced by a new publication', async () => {
  const f=await createBoardFixture({role:'teacher'});
  try {
    const socket=await f.connect(),before=f.snapshot();
    const count=socket.sent.filter(x=>x.name==='board:trainer-state-change').length;
    const latest={trainerId:TRAINER,trainer:TRAINER,protocolVersion:1,trainerVersion:'1.0.0',stateSchemaVersion:1,state:{answer:'server accepted work'}};
    socket.deliver('room:state',{state:{...before,latestTrainerState:latest,control:'fixture-teacher',controlVersion:4},you:{participantId:'fixture-teacher',role:'teacher'}});
    await tick();
    assert.equal(socket.sent.filter(x=>x.name==='board:trainer-state-change').length,count);
    assert.deepEqual(copy(f.evaluate('latestTrainerState.state')),latest.state);
    assert.deepEqual(f.child.draft,latest.state);
  } finally { f.close(); }
});


test('a viewer sees the teacher offline and discards only the unconfirmed remote preview', async () => {
  const f=await createBoardFixture({role:'student'});
  try {
    const socket=await f.connect(), before=f.snapshot();
    const teacher={id:'fixture-teacher',role:'teacher',connected:true,onlineCount:1};
    const student={id:'fixture-student',role:'student',connected:true,onlineCount:1};
    socket.deliver('room:state',{state:{...before,control:teacher.id,controlVersion:5,participants:[teacher,student]},you:{participantId:student.id,role:'student'}});
    assert.equal(f.evaluate('canWrite()'),false);
    socket.deliver('board:stroke-start',{pageIndex:before.currentPage,stroke:{objectId:'interrupted-remote',kind:'path',tool:'pen',points:[{x:10,y:10},{x:20,y:20}],color:'#111',size:5}});
    assert.equal(f.evaluate('current?.objectId'),'interrupted-remote');
    socket.deliver('participants:state',{participants:[{...teacher,connected:false,onlineCount:0},student]});
    assert.equal(f.evaluate('current'),null,'only transient remote ink disappears');
    assert.deepEqual(f.snapshot(),before,'accepted objects and pages remain unchanged');
    assert.match(f.w.document.getElementById('roomNoticeText').textContent,/Учитель не в сети/);
    assert.equal(f.evaluate('canWrite()'),false);
    socket.deliver('participants:state',{participants:[teacher,student]});
    assert.equal(f.w.document.getElementById('roomNotice').hidden,true);
    assert.deepEqual(f.snapshot(),before);
  } finally { f.close(); }
});

test('another connected writer socket does not discard preview, and an offline teacher is not a pupil transport failure', async () => {
  const f=await createBoardFixture({role:'student'});
  try {
    const socket=await f.connect(), before=f.snapshot();
    const teacher={id:'fixture-teacher',role:'teacher',connected:true,onlineCount:1};
    const student={id:'fixture-student',role:'student',connected:true,onlineCount:1};
    socket.deliver('room:state',{state:{...before,control:teacher.id,controlVersion:5,participants:[teacher,student]},you:{participantId:student.id,role:'student'}});
    socket.deliver('board:stroke-start',{pageIndex:before.currentPage,stroke:{objectId:'valid-remote',kind:'path',tool:'pen',points:[{x:10,y:10}],color:'#111',size:5}});
    socket.deliver('participants:state',{participants:[{...teacher,connected:false,onlineCount:1},student]});
    assert.equal(f.evaluate('current?.objectId'),'valid-remote');
    assert.equal(f.w.document.getElementById('roomNotice').hidden,true);
    socket.deliver('control:changed',{control:student.id,controlVersion:6});
    assert.equal(f.evaluate('canWrite()'),true);
    socket.deliver('participants:state',{participants:[{...teacher,connected:false,onlineCount:0},student]});
    assert.equal(f.evaluate('canWrite()'),true,'pupil still has authenticated room and permission');
    assert.match(f.w.document.getElementById('roomNoticeText').textContent,/ваши записи будут доступны учителю/);
  } finally { f.close(); }
});

module.exports = { createBoardFixture };

test('fresh room ignores the legacy draft, previous room ink and an unrelated room snapshot', async () => {
  const f = await createBoardFixture({role:'teacher'});
  try {
    f.evaluate("state.pages[0].strokes.push({kind:'text',text:'old-local'})");
    const a = await f.connect();
    assert.ok(!JSON.stringify(f.snapshot()).includes('old-local'));
    f.evaluate("state.pages[0].strokes.push({kind:'text',text:'only-A'})");
    const oldState = f.snapshot(), oldRoom = f.evaluate('shared.roomId');
    const b = await f.clickCreateRoom();
    b.deliver('connect');
    b.deliver('room:state', {state: {...oldState, roomId:oldRoom}});
    assert.equal(f.evaluate('roomStateReceived'), false);
    b.deliver('room:state', {role:'teacher',state:null,you:{participantId:'fixture-teacher',role:'teacher'}});
    const sent = b.sent.find(m=>m.name==='board:snapshot');
    assert.deepEqual(sent.payload.state.pages.map(p=>p.strokes), [[]]);
    a.deliver('room:state', {state:oldState});
    assert.deepEqual(f.snapshot().pages.map(p=>p.strokes), [[]]);
    assert.ok(f.w.localStorage.getItem('mathexam.trainerBoard.v1').includes('old-local'));
    assert.ok(f.w.sessionStorage.getItem('mathexam.trainerBoard.v1.' + JSON.stringify([SERVER,oldRoom])).includes('only-A'));
  } finally { f.close(); }
});

test('terminal rejection preserves a private reloadable draft with no room authority', async () => {
  const f = await createBoardFixture({role:'teacher'});
  try {
    const socket = await f.connect();
    const legacy = f.w.localStorage.getItem('mathexam.trainerBoard.v1');
    f.w.history.replaceState({lessonLayout:'wide'}, '', f.w.location.href);
    f.evaluate("state.pages[0].strokes.push({kind:'text',text:'room B only'})");
    const roomKey = f.evaluate('sheetKey()');
    socket.deliver('room:error', {message:'Комната не найдена'});
    assert.equal(f.w.history.state.lessonLayout, 'wide');
    assert.notEqual(f.evaluate('sheetKey()'), roomKey);
    assert.ok(f.w.sessionStorage.getItem(roomKey).includes('room B only'));
    assert.ok(f.w.sessionStorage.getItem(f.evaluate('sheetKey()')).includes('room B only'));
    assert.ok(!JSON.stringify(f.w.history.state).includes('fixture-teacher-token'));
    assert.equal(f.w.localStorage.getItem('mathexam.trainerBoard.v1'), legacy);
  } finally { f.close(); }
});

test('a failed private draft write leaves the selected backup and live room intact', async () => {
  const f = await createBoardFixture({role:'teacher'});
  try {
    await f.connect();
    f.evaluate("state.pages[0].strokes.push({kind:'text',text:'only B'})");
    f.evaluate("recovery.copies.push({roomId:'A',at:'fixture',snapshot:{pages:[{id:'only-A',strokes:[]}]}});refreshRoomNotice()");
    f.w.confirm=()=>true;
    const setItem=f.w.Storage.prototype.setItem;
    f.w.Storage.prototype.setItem=function(k,v){
      if(k.includes('.draft.'))throw new f.w.DOMException('Quota exceeded','QuotaExceededError');
      return setItem.call(this,k,v);
    };
    const roomKey=f.evaluate('sheetKey()');
    f.w.document.getElementById('roomRecoveryRestore').click();
    assert.equal(f.evaluate('roomReady()'),true);
    assert.equal(f.evaluate('sheetKey()'),roomKey);
    assert.equal(f.snapshot().pages[0].strokes[0].text,'only B');
    assert.ok(f.w.sessionStorage.getItem(roomKey).includes('only B'));
    assert.equal(f.evaluate('selectedRecovery().snapshot.pages[0].id'),'only-A');
    assert.ok(f.w.document.getElementById('roomRecoveryText').textContent.includes('сохранить'));
  } finally { f.close(); }
});


test('terminal rejection still detaches and warns when private storage is full', async () => {
  const f = await createBoardFixture({role:'teacher'});
  try {
    const socket = await f.connect();
    const roomKey = f.evaluate('sheetKey()');
    const legacy = f.w.localStorage.getItem('mathexam.trainerBoard.v1');
    const setItem = f.w.Storage.prototype.setItem;
    f.w.Storage.prototype.setItem = function(key,value) {
      if(key.includes('.draft.'))throw new f.w.DOMException('Full','QuotaExceededError');
      return setItem.call(this,key,value);
    };
    f.evaluate("state.pages[0].strokes.push({kind:'text',text:'private B'})");
    socket.deliver('room:error',{message:'Нет доступа к комнате'});
    assert.equal(f.evaluate('shared.socket'),null);
    assert.equal(f.evaluate('shared.roomId'), '');
    assert.notEqual(f.evaluate('sheetKey()'),roomKey);
    assert.equal(f.evaluate('canWrite()'),true);
    assert.ok(f.w.sessionStorage.getItem(roomKey).includes('private B'));
    assert.ok(f.w.document.getElementById('roomRecoveryText').textContent.includes('Не закрывайте вкладку'));
    assert.equal(f.w.localStorage.getItem('mathexam.trainerBoard.v1'),legacy);
  } finally { f.close(); }
});

test('a teacher link without its tab session retains new local writing privately before a clean start', async () => {
  const f = await createBoardFixture({role:'missing'});
  try {
    const legacy = f.w.localStorage.getItem('mathexam.trainerBoard.v1');
    assert.equal(f.evaluate('missingTeacherRoomSession && canWrite() && !shared.roomId'),true);
    f.evaluate("state.pages[0].strokes.push({kind:'text',text:'local only'})");
    assert.equal(f.evaluate('persistLocalBoard()'),true);
    const key=f.evaluate('sheetKey()');
    assert.ok(f.w.history.state.mathexamDraftId);
    assert.equal(new URL(f.w.location.href).searchParams.has('room'),false);
    assert.ok(f.w.sessionStorage.getItem(key).includes('local only'));
    await f.clickCreateRoom();
    assert.equal(f.evaluate('recovery.copies.at(-1).snapshot.pages[0].strokes[0].text'),'local only');
    assert.deepEqual(f.snapshot().pages.map(p=>p.strokes),[[]]);
    assert.ok(f.w.sessionStorage.getItem(key).includes('local only'));
    assert.equal(f.w.localStorage.getItem('mathexam.trainerBoard.v1'),legacy);
  } finally { f.close(); }
});


test('the two historical documents still accept bare snapshots, while their SDK replacements hydrate after delayed ready', async () => {
  for (const trainer of ['negative-numbers-line','linear-inequalities-stepwise']) {
    const trainerUrl = trainer + '.html';
    const registry = { ...REGISTRY, trainers: [{...REGISTRY.trainers[0], trainerId:trainer, file:'trainers/'+trainerUrl, allowLegacyHtml:true}] };
    for (const sdk of [false,true]) {
      const f = await createBoardFixture({trainer,trainerUrl,registry});
      try {
        if (sdk) f.frame.contentWindow.MathExamBoard = {PROTOCOL_VERSION:1, register() {}};
        const socket = f.socket();
        socket.deliver('connect');
        f.accept(socket);
        await tick();
        f.frame.onload();
        const type = name => f.child.messages.filter(m => m.type === 'mathexam:'+name);
        f.evaluate('requestTrainerState()');
        assert.equal(type('request-trainer-state').some(m => !m.bridgeInstanceId),!sdk);
        socket.deliver('control:changed',{control:'fixture-teacher',controlVersion:5});
        assert.equal(f.evaluate('canWrite()'),false);
        const state = {instrHtml:'<strong>Решите пример</strong>',value:'8'};
        socket.deliver('board:trainer-state-change',{trainerId:trainer, trainer, state});
        assert.equal(type('apply-trainer-state').some(m => !m.bridgeInstanceId),!sdk);
        if (sdk) {
          f.sendFrame('mathexam:trainer-ready');
          await tick();
          assert.equal(type('hydrate').length,1,JSON.stringify({trainer,sdk,status:f.status(),session:f.evaluate('bridgeSession?.hydrated'),candidate:f.evaluate('!!readyCandidate')}));
          const hydrate = type('hydrate')[0];
          assert.equal(hydrate.mode,'state');
          assert.equal(hydrate.state.instructionText,'Решите пример');
          assert.equal(hydrate.state.value,'8');
          assert.ok(!Object.hasOwn(hydrate.state,'instrHtml'));
          assert.equal(hydrate.bridgeInstanceId,f.child.instanceId);
        } else assert.deepEqual(type('apply-trainer-state').at(-1).state,state);
      } finally { f.dom.window.close(); }
    }
  }
});

for (const [mode, legacyResult] of [
  ['modern', null], ['denied', true], ['denied', false], ['absent', 'throws'], ['absent', 'missing']
]) {
  test(`invitation copy gives an actionable result (${mode}, ${legacyResult})`, async () => {
    const f = await createBoardFixture({ role: 'teacher' });
    try {
      const { document, navigator } = f.w;
      const input = document.getElementById('studentLink');
      const button = document.getElementById('copyStudentLink');
      assert.equal(button.disabled, true);
      await f.connect();
      assert.equal(button.disabled, false);
      const invite = input.value, writes = [], legacy = [];
      if (mode !== 'absent') Object.defineProperty(navigator, 'clipboard', { value: {
        async writeText(value) {
          writes.push(value);
          if (mode === 'denied') throw new Error('Clipboard unavailable');
        }
      }});
      if (legacyResult !== 'missing') document.execCommand = command => {
        legacy.push([command, input.value.slice(input.selectionStart, input.selectionEnd)]);
        if (legacyResult === 'throws') throw new Error('Legacy clipboard unavailable');
        return legacyResult;
      };
      button.click(); await tick();
      assert.deepEqual(writes, mode === 'absent' ? [] : [invite]);
      assert.deepEqual(legacy, mode === 'modern' || legacyResult === 'missing' ? [] : [['copy', invite]]);
      const feedback = document.getElementById('studentLinkFeedback');
      if (mode === 'modern' || legacyResult === true) assert.equal(feedback.textContent, 'Ссылка скопирована.');
      else {
        assert.equal(document.activeElement, input);
        assert.equal(input.value.slice(input.selectionStart, input.selectionEnd), invite);
        assert.match(feedback.textContent, /Скопируйте её вручную/);
      }
      await f.clickCreateRoom();
      assert.notEqual(input.value, invite);
      assert.equal(feedback.textContent, '');
      assert.deepEqual(f.errors, []);
    } finally { f.close(); }
  });
}

test('late clipboard denial after a room change leaves the new invitation alone', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    await f.connect();
    let rejectWrite;
    Object.defineProperty(f.w.navigator, 'clipboard', { value: { writeText() {
      return new Promise((_, reject) => { rejectWrite = reject; });
    } } });
    const { document } = f.w;
    document.getElementById('copyStudentLink').click();
    await f.clickCreateRoom();
    let copies = 0;
    document.execCommand = () => { copies++; return true; };
    rejectWrite(new Error('Previous invitation')); await tick();
    assert.equal(copies, 0);
    assert.equal(document.getElementById('studentLinkFeedback').textContent, '');
    assert.deepEqual(f.errors, []);
  } finally { f.close(); }
});

test('a restored teacher can copy the existing invitation before creating another room', async () => {
  const f = await createBoardFixture({ role: 'restored' });
  try {
    const input = f.w.document.getElementById('studentLink');
    assert.equal(new URL(input.value).searchParams.get('room'), 'fixture-room');
    assert.equal(f.w.document.getElementById('copyStudentLink').disabled, false);
  } finally { f.close(); }
});

test('a missing room acknowledgement retries once, then offers manual retry and rejects stale events', async () => {
  const f = await createBoardFixture();
  try {
    const old = f.socket();
    old.deliver('connect');
    const first = f.timers.get(old.boardJoinTimer);
    old.deliver('room:state', { state: null });
    assert.equal(f.evaluate('roomReady()'), false);
    assert.equal(first.delay, 12000);
    first.callback();
    await tick();
    const live = f.socket();
    assert.notEqual(live, old);
    assert.equal(old.disconnected, true);
    live.deliver('connect');
    assert.deepEqual(live.sent[0], old.sent[0]);
    assert.equal(live.sent[0].name, 'room:join');
    f.accept(old);
    assert.equal(f.evaluate('canWrite()'), false);
    live.deliver('room:error', { message: 'temporary' });
    assert.equal(f.w.document.getElementById('guestRoomRetry').hidden, false);
    const second = f.timers.get(live.boardJoinTimer);
    second.callback();
    await tick();
    assert.equal(f.sockets.length, 2);
    assert.match(f.w.document.getElementById('guestRoomHint').textContent, /не подтвердил/);
    assert.equal(f.evaluate('canWrite()'), false);
    f.accept(live);
    second.callback();
    first.callback();
    await tick();
    assert.equal(f.evaluate('roomReady()'), true);
    assert.equal(f.sockets.length, 2);
    assert.equal(f.requests.filter(r => r.method === 'POST').length, 0);
  } finally { f.close(); }
});

test('a stalled client download can be retried without abandoning the room', async () => {
  const f = await createBoardFixture();
  try {
    await f.connect();
    delete f.w.io;
    const existing = new Set(f.timers.keys());
    const retry = f.evaluate('connectRoom()');
    const script = f.w.document.querySelector('script[src$="/socket.io/socket.io.js"]');
    assert.ok(script);
    const deadline = [...f.timers].find(([key,t]) => !existing.has(key) && t.delay === 12000)?.[1];
    assert.ok(deadline);
    deadline.callback();
    await retry;
    assert.equal(script.isConnected, false);
    assert.equal(f.evaluate('shared.loadingClient'), null);
    assert.equal(f.evaluate('shared.roomId'), 'fixture-room');
    assert.equal(f.evaluate('canWrite()'), false);
    assert.equal(f.w.document.getElementById('roomNoticeAction').hidden, false);
  } finally { f.close(); }
});

for (const action of ['checkServer', 'createRoom']) test(action + ' bounds stalled HTTP responses and leaves the active sheet untouched', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const socket = await f.connect();
    const before = f.snapshot(), invite = f.w.document.getElementById('studentLink').value;
    let count = 0;
    f.w.fetch = async (_url, options) => {
      count++;
      return { ok: true, json: () => new Promise((resolve, reject) =>
        options.signal.addEventListener('abort', () => reject(new Error('timeout')))) };
    };
    const task = f.w.document.getElementById(action).onclick();
    await tick();
    const deadline = [...f.timers.values()].find(t => t.delay === 15000);
    assert.ok(deadline);
    deadline.callback();
    await task;
    assert.equal(count, 1, 'no automatic creation retry');
    assert.equal(f.evaluate('creatingRoom'), false);
    assert.equal(f.evaluate('roomReady()'), true);
    assert.equal(socket.disconnected, false);
    assert.equal(f.w.document.getElementById('studentLink').value, invite);
    assert.deepEqual(f.snapshot(), before);
    assert.equal(f.w.document.getElementById('roomActionFeedback').hidden, false);
  } finally { f.close(); }
});

test('failed storage on a non-empty local sheet never discards work or creates an unused room', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    f.evaluate("page().strokes.push({kind:'text',text:'my draft'})");
    const before = f.snapshot();
    f.w.Storage.prototype.setItem = () => { throw new Error('full'); };
    await f.clickCreateRoom();
    assert.deepEqual(f.snapshot(), before);
    assert.equal(f.sockets.length, 0);
    assert.equal(f.requests.filter(r => r.method === 'POST').length, 0);
    assert.match(f.w.document.getElementById('roomActionFeedback').textContent, /PNG/);
  } finally { f.close(); }
});

test('oversize UTF-8 continuation keeps the original invitation, work and control before any new POST', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const socket = await f.connect();
    f.evaluate("page().strokes.push({kind:'text',text:'я'.repeat(1000000)})");
    const invite = f.w.document.getElementById('studentLink').value;
    await f.clickCreateRoom(true);
    assert.equal(f.requests.filter(r => r.method === 'POST').length, 1);
    assert.equal(socket.disconnected, false);
    assert.equal(f.evaluate('canWrite()'), true);
    assert.equal(f.evaluate('page().strokes[0].text.length'), 1000000);
    assert.equal(f.w.document.getElementById('studentLink').value, invite);
    assert.match(f.w.document.getElementById('roomActionFeedback').textContent, /слишком много/);
  } finally { f.close(); }
});

test('late probe success is ignored after disconnect and history stays bounded and private', async () => {
  const f = await createBoardFixture();
  try {
    const socket = await f.connect(), doc = f.w.document;
    let ack;
    socket.timeout = () => ({ emit(event, callback) {
      assert.equal(event, 'room:probe');
      ack = callback;
    } });
    const button = doc.getElementById('checkPeer'), result = doc.getElementById('peerResult');
    for (let n = 0; n < 14; n++) {
      button.click();
      ack(new Error('secret message'), { status: 'ok' });
      assert.equal(result.dataset.status, 'unavailable');
    }
    button.click();
    assert.equal(button.disabled, true);
    socket.deliver('disconnect');
    ack(null, { status: 'ok' });
    assert.equal(result.textContent, '');
    assert.equal(button.disabled, true);
    const log = doc.getElementById('connectionHistory');
    assert.equal(log.children.length, 12);
    assert.doesNotMatch(log.textContent, /secret message|fixture-room|fixture-token|https:|fixture-page/);
  } finally { f.close(); }
});

test('denied history change preserves the active teacher, pupil invitation and current work together', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const active = await f.connect(), address = f.w.location.href;
    f.evaluate("page().strokes.push({kind:'text',text:'keep'})");
    const before = f.snapshot(), invite = f.w.document.getElementById('studentLink').value;
    f.w.history.replaceState = () => { throw new f.w.DOMException('Denied','SecurityError'); };
    await f.clickCreateRoom();
    assert.equal(f.w.location.href, address);
    assert.equal(f.w.document.getElementById('studentLink').value, invite);
    assert.equal(f.evaluate('shared.roomId'), new URL(invite).searchParams.get('room'));
    assert.equal(f.evaluate('roomReady()'), true);
    assert.equal(active.disconnected, false);
    assert.deepEqual(f.snapshot(), before);
    assert.match(f.w.document.getElementById('roomActionFeedback').textContent, /адрес/);
  } finally { f.close(); }
});

test('switching immediately after clearing the local sheet also clears the saved sheet', async () => {
  const f = await createBoardFixture({ role:'teacher' });
  try {
    f.w.confirm = () => true;
    f.evaluate("page().strokes.push({kind:'text',text:'remove this'});persistLocalBoard();clearPage()");
    await f.clickCreateRoom();
    assert.deepEqual(JSON.parse(f.w.localStorage.getItem('mathexam.trainerBoard.v1')).pages[0].strokes, []);
  } finally { f.close(); }
});


for (const event of ['timeout', 'manual', 'disconnect', 'expired']) {
  test('student keeps an interrupted draft in the original queue on ' + event, async () => {
    const f = await createBoardFixture({ role: 'student' });
    try {
      const socket = await f.connect();
      const you = { participantId: 'fixture-student', role: 'student' };
      const state = { ...f.snapshot(), roomId: f.evaluate('shared.roomId'), control: you.participantId,
        controlVersion: 4, participants: [{ id: you.participantId, role: you.role }], inkDelivery: { version: 1, durable: true } };
      socket.deliver('room:state', { state, you, boardSync: 1 });
      f.evaluate("openText({ x: 20, y: 25 }); editor.value = '7 × 6 = 42'");
      const original = f.evaluate('currentTextStroke().objectId');
      if (event === 'disconnect') socket.deliver('disconnect');
      if (event === 'manual') await f.evaluate('connectRoom()');
      if (event === 'expired') socket.deliver('room:error', { message: 'Комната не найдена' });
      if (event === 'timeout') {
        f.evaluate('Object.defineProperty(document, "hidden", { value: false })');
        socket.timeout = () => ({ emit(name, callback) {
          if (name === 'room:check') callback(new Error('timeout'));
        } });
        f.timers.get(socket.boardCheckTimer).callback();
      }
      await tick();
      assert.equal(f.evaluate('inkOutbox.pending().length'), 1);
      const record = copy(f.evaluate('inkOutbox.pending()[0]'));
      assert.equal(record.stroke.text, '7 × 6 = 42');
      assert.equal(record.stroke.objectId, original);
      assert.equal(record.controlVersion, 4);
      assert.equal(record.scope.roomId, state.roomId);
      assert.equal(record.scope.participantId, you.participantId);
      assert.deepEqual(JSON.parse(f.w.localStorage.getItem(f.evaluate('inkOutbox.key(inkOutbox.pending()[0].opId)'))), record);
      assert.equal(f.w.document.getElementById('downloadPendingInk').hidden, false);
    } finally { f.close(); }
  });
}

test('a delayed full sheet after a durable receipt cannot allow an unconfirmed clear', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const socket = await f.connect();
    const you = { participantId: 'fixture-teacher', role: 'teacher' };
    const state = { ...f.snapshot(), roomId: f.evaluate('shared.roomId'), control: you.participantId,
      controlVersion: 4, participants: [{ id: you.participantId, role: you.role }], inkDelivery: { version: 1, durable: true } };
    socket.deliver('room:state', { state, you, boardSync: 1 });
    let prompts = 0;
    f.w.confirm = () => { ++prompts; return false; };
    socket.timeout = () => ({ emit(name, payload, ack) {
      assert.equal(name, 'board:ink-commit');
      state.pages[0].strokes.push(copy(payload.stroke));
      ack(null, { ok: true, durable: true, duplicate: false, roomId: payload.roomId,
        opId: payload.opId, pageId: payload.pageId, pageEpoch: payload.pageEpoch, stroke: payload.stroke });
    } });
    f.evaluate("openText({ x: 20, y: 25 }); editor.value = '8 + 5 = 13'; finishText()");
    await tick();
    f.evaluate('render()');
    const clear = f.w.document.getElementById('clear');
    clear.click();
    f.evaluate('clearPage()');
    assert.equal(socket.sent.some(s => s.name === 'board:clear-page'), false);
    assert.equal(prompts, 0);
    socket.deliver('room:state', { state, you, boardSync: 1, boardRefresh: true });
    clear.click();
    assert.equal(prompts, 1, 'the user is prompted once the full sheet is visible');
    assert.equal(socket.sent.some(s => s.name === 'board:clear-page'), false);
  } finally { f.close(); }
});

for (const operation of ['ink', 'structure']) {
  test('a healthy connection recovers a lost sheet refresh after ' + operation, async () => {
    const f = await createBoardFixture({ role: 'teacher' });
    try {
      const socket = await f.connect();
      const you = { participantId: 'fixture-teacher', role: 'teacher' };
      const state = { ...f.snapshot(), roomId: f.evaluate('shared.roomId'), control: you.participantId,
        controlVersion: 4, participants: [{ id: you.participantId, role: you.role }], inkDelivery: { version: 1, durable: true } };
      socket.deliver('room:state', { state, you, boardSync: 1 });
      f.evaluate('Object.defineProperty(document, "hidden", { value: false })');
      socket.timeout = () => ({ emit(name, payload, ack) {
        if (name === 'room:check') {
          payload(null, { currentPage: 0, controlVersion: 4, control: state.control,
            pages: state.pages.map(p => [p.id, p.bg, p.strokes.length, p.strokes.at(-1)?.objectId || null]) });
          return;
        }
        assert.equal(name, 'board:ink-commit');
        state.pages[0].strokes.push(copy(payload.stroke));
        ack(null, { ok: true, durable: true, duplicate: false, roomId: payload.roomId,
          opId: payload.opId, pageId: payload.pageId, pageEpoch: payload.pageEpoch, stroke: payload.stroke });
      } });
      if (operation === 'ink') {
        f.evaluate("openText({x:20,y:25});editor.value='A';finishText()");
        await tick();
        f.evaluate("openText({x:20,y:65});editor.value='B';finishText()");
        await tick();
        assert.equal(state.pages[0].strokes.length, 1);
      } else {
        f.evaluate('clearPage()');
        state.pages[0].pageEpoch = 1;
        assert.equal(f.evaluate('canWrite()'), false);
      }
      const refreshes = () => socket.sent.filter(s => s.name === 'room:state' && s.payload?.boardRefresh === true).length;
      assert.equal(refreshes(), 1);
      // Deliberately omit the first sheet only. The connection itself still answers.
      f.timers.get(socket.boardCheckTimer).callback();
      await tick();
      assert.equal(refreshes(), 2, 'a fresh ordered sheet is requested even if room:check succeeded');
      socket.deliver('room:state', { state, you, boardSync: 1, boardRefresh: true });
      await tick();
      if (operation === 'ink') {
        assert.deepEqual(state.pages[0].strokes.map(s => s.text), ['A', 'B']);
        socket.deliver('room:state', { state, you, boardSync: 1, boardRefresh: true });
      }
      assert.equal(f.evaluate('canWrite() && !deliveryPending() && !inkStructurePending && inkSnapshotConfirmed'), true);
    } finally { f.close(); }
  });
}

test('missing a clear of an empty page is repaired even when visible counts still match', async () => {
  const f = await createBoardFixture({ role: 'student' });
  try {
    const socket = await f.connect();
    const state = { ...f.snapshot(), control: 'fixture-teacher', controlVersion: 4,
      inkDelivery: { version: 1, durable: true } };
    const digest = { currentPage: 0, controlVersion: 4, control: state.control,
      pages: state.pages.map(p => [p.id, p.bg, 0, null]) };
    startSheetCheck(f, socket, state)(null, digest);
    assert.equal(f.evaluate('roomReady()'), true, 'older server has no epochs');
    startSheetCheck(f, socket, state)(null, { ...digest, pageEpochs: [0] });
    assert.equal(f.evaluate('roomReady()'), true);
    startSheetCheck(f, socket, state)(null, { ...digest, pageEpochs: [1] });
    assert.equal(socket.sent.at(-1).name, 'room:state');
    assert.equal(f.evaluate('roomReady()'), false);
    state.pages[0].pageEpoch = 1;
    socket.deliver('room:state', { boardSync: 1, state });
    assert.equal(f.evaluate('page().pageEpoch'), 1);
    assert.equal(f.evaluate('roomReady()'), true);
  } finally { f.close(); }
});

for (const transition of ['disconnected', 'expired', 'archived', 'new-tab']) {
  test('access to the local queue on teacher reload after ' + transition, async () => {
    const f = await createBoardFixture({ role: 'teacher' });
    let reloaded;
    try {
      const socket = await f.connect();
      const you = { participantId: 'fixture-teacher', role: 'teacher' };
      const state = { ...f.snapshot(), roomId: f.evaluate('shared.roomId'), control: you.participantId,
        controlVersion: 4, participants: [{ id: you.participantId, role: you.role }], inkDelivery: { version: 1, durable: true } };
      socket.deliver('room:state', { state, you, boardSync: 1 });
      socket.timeout = () => ({ emit() {} }); // no server receipt
      f.evaluate("openText({ x: 20, y: 25 }); editor.value = '9 + 6 = 15'; finishText()");
      await tick();
      socket.deliver('disconnect');
      await tick();
      if (transition === 'expired' || transition === 'archived') {
        socket.deliver('connect');
        socket.deliver('room:error', { message: 'Комната не найдена' });
        await tick();
      }
      if (transition === 'archived') f.w.document.getElementById('archiveRejectedInk').click();
      f.w.dispatchEvent(new f.w.Event('pagehide'));
      const previous = { href: f.w.location.href, localStorage: { ...f.w.localStorage },
        sessionStorage: transition === 'new-tab' ? {} : { ...f.w.sessionStorage }, history: f.w.history.state };
      const key = f.evaluate('inkOutbox.key(inkOutbox.list()[0].opId)');
      reloaded = await createBoardFixture({ role: 'teacher', previous });
      assert.equal(reloaded.w.localStorage.getItem(key), previous.localStorage[key]);
      const button = reloaded.w.document.getElementById('downloadPendingInk');
      assert.equal(button.hidden, transition === 'new-tab', 'only the same room in the original tab may expose the export');
      if (transition !== 'new-tab') {
        const exported = copy(reloaded.evaluate('inkOutbox.export()'));
        assert.deepEqual(exported.records, [JSON.parse(previous.localStorage[key])]);
        assert.equal(JSON.stringify(exported).includes('fixture-teacher-token'), false);
        assert.equal(reloaded.evaluate('canWrite()'), transition === 'archived');
        assert.equal(reloaded.socket()?.sent.some(s => s.name === 'board:ink-commit') ?? false, false);
      }
    } finally { reloaded?.close(); f.close(); }
  });
}

test('missing both sheet replies causes one rejoin, with no second room or replay of a late timer', async () => {
  const f = await createBoardFixture({ role: 'teacher' });
  try {
    const socket = await f.connect();
    const you = { participantId: 'fixture-teacher', role: 'teacher' };
    const state = { ...f.snapshot(), roomId: f.evaluate('shared.roomId'), control: you.participantId,
      controlVersion: 4, inkDelivery: { version: 1, durable: true } };
    socket.deliver('room:state', { state, you, boardSync: 1 });
    Object.defineProperty(f.w.document, 'hidden', { value: false });
    socket.timeout = () => ({ emit(name, reply) {
      assert.equal(name, 'room:check');
      reply(null, { currentPage: 0, control: state.control, controlVersion: 4 });
    } });
    f.evaluate('clearPage()');
    assert.equal(f.evaluate('canWrite()'), false);
    f.timers.get(socket.boardCheckTimer).callback();
    const deadline = f.timers.get(socket.boardCheckTimer);
    assert.equal(deadline.delay, 12000);
    deadline.callback();
    await tick();
    const next = f.socket();
    assert.notEqual(next, socket);
    next.deliver('connect');
    assert.equal(next.sent.find(item => item.name === 'room:join').payload.roomId, state.roomId);
    next.deliver('room:state', { state, you, boardSync: 1 });
    deadline.callback();
    await tick();
    assert.equal(f.sockets.length, 2);
    assert.equal(f.evaluate('roomReady() && canWrite()'), true);
    assert.equal(f.requests.filter(r => r.method === 'POST').length, 1);
  } finally { f.close(); }
});
