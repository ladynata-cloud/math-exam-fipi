const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');
const { loadTrainerRegistry, TRAINER_PATH_LIMITS } = require('./trainer-registry');
const { ProgressStoreError, loadProgressStore } = require('./progress-store');
const { createGroupLessonsRouter } = require('./group-lessons');
const { createLearningApi } = require('./learning-api');
const learningContracts = require('./learning-contracts');
const { createTeachingRouter } = require('./learning-teaching');
const { createLearningRunsRouter } = require('./learning-runs');
const { applyBootstrapEnvironment } = require('./learning-admin');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const SERVER_STARTED_AT = new Date().toISOString();
const DEFAULT_ORIGINS = [
  'http://localhost',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'https://mathexam.space'
];
const allowedOrigins = (process.env.CORS_ALLOWED_ORIGINS || DEFAULT_ORIGINS.join(','))
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);
const DEFAULT_ROOM_TTL_MS = 6 * 60 * 60 * 1000;
const DEFAULT_ROOM_CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
const ROOM_TTL_MS = parsePositiveInteger(process.env.ROOM_TTL_MS, DEFAULT_ROOM_TTL_MS);
const ROOM_CLEANUP_INTERVAL_MS = parsePositiveInteger(
  process.env.ROOM_CLEANUP_INTERVAL_MS,
  DEFAULT_ROOM_CLEANUP_INTERVAL_MS
);
const AUTHOR_ROLES = new Set(['teacher', 'student', 'bot']);
const PAGE_BACKGROUNDS = new Set(['grid', 'lined', 'blank']);
const trainerRegistry = loadTrainerRegistry();
const progressPersistenceConfirmed = process.env.PROGRESS_PERSISTENCE_CONFIRMED === '1';
const progressStore = loadProgressStore({
  filePath: process.env.PROGRESS_STORE_PATH,
  persistenceConfirmed: progressPersistenceConfirmed,
  isTrainerAllowed: trainerId => trainerRegistry.loaded && trainerRegistry.allowsProgress(trainerId)
});
const PROGRESS_CREATE_WINDOW_MS = 60 * 60 * 1000;
const PROGRESS_CREATE_LIMIT = parsePositiveInteger(process.env.PROGRESS_CREATE_LIMIT, 20);

function parsePositiveInteger(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function isLocalDevOrigin(origin) {
  try {
    const url = new URL(origin);
    return url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
  } catch (_error) {
    return false;
  }
}

function corsOrigin(origin, callback) {
  if (!origin || allowedOrigins.includes(origin) || isLocalDevOrigin(origin)) {
    callback(null, true);
    return;
  }
  callback(new Error(`Origin ${origin} is not allowed`));
}

const app = express();
app.disable('x-powered-by');
const learningPublicOrigin = process.env.LEARNING_PUBLIC_ORIGIN || 'https://mathexam-board-ladynata.amvera.io';
const learningTrainerOrigin = process.env.LEARNING_TRAINER_ORIGIN || 'https://mathexam.space';
const localLearning = process.env.NODE_ENV !== 'production' && process.env.LEARNING_LOCAL_DEV === '1';
for (const origin of [learningPublicOrigin, learningTrainerOrigin]) {
  const url = new URL(origin);
  if (url.origin !== origin || (url.protocol !== 'https:' && !(localLearning && url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))) throw new Error('Invalid learning origin');
}
if (learningPublicOrigin === learningTrainerOrigin) throw new Error('The account cabinet and trainers require separate origins');
const learning = createLearningApi({ contracts: learningContracts, publicOrigin: learningPublicOrigin, secureCookies: !localLearning });
const bootstrapResult = applyBootstrapEnvironment(learning.store);
// Closed operator log: fixed diagnostic enum only, never login/token/hash.
console.info('[learning-bootstrap]', bootstrapResult.status);
const learningRuns = createLearningRunsRouter(learning);
const teaching = createTeachingRouter(learning);
// Account routes precede legacy CORS. Cabinet cookies never participate in the
// public site's anonymous board API; all account mutations verify exact Origin.
app.use('/api/learning', express.json({ limit: '5mb' }));
app.get('/api/learning/status', (_req, res) => res.set('Cache-Control', 'no-store').json({ ...learning.store.status(), trainerOrigin: learningTrainerOrigin }));
app.use('/api/learning', learning.router, learningRuns.router, teaching);
app.use('/api/learning', (_req, res) => res.status(404).json({ ok: false, error: 'LEARNING_NOT_FOUND' }));
const learningHeaders = (_req, res, next) => {
  res.set({
    'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Content-Security-Policy': `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' ${learningTrainerOrigin}; connect-src 'self'; frame-src ${learningTrainerOrigin}; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`
  }); next();
};
app.use('/learning', learningHeaders, express.static(path.join(__dirname, '../learning'), { dotfiles: 'deny', index: 'index.html', fallthrough: false }));
// Only these reviewed renderers enter the native cabinet. Public trainers and
// arbitrary textbook files are not mounted on the authenticated origin.
for (const file of ['math-text.js', 'planar-viewer.js']) {
  app.get('/geometry-course/textbook/assets/' + file, learningHeaders, (_req, res) =>
    res.sendFile(path.join(__dirname, '../geometry-course/textbook/assets', file)));
}
for (const file of ['textbook-source-labels.js', 'textbook-support.js', 'textbook-support.css']) {
  app.get('/courses/vilenkin-6-part-1/' + file, learningHeaders, (_req, res) =>
    res.sendFile(path.join(__dirname, '../courses/vilenkin-6-part-1', file)));
}
for (const file of ['data.js', 'practice.js', 'equation-practice.js', 'grade7-algebra.js', 'grade7-geometry.js', 'grade7-geometry-core.js', 'grade7-geometry-core-models.js', 'grade7-geometry-practice.js', 'grade7-geometry-rebuild-base.js', 'grade7-geometry-rebuild-foundations.js', 'grade7-geometry-rebuild-triangles.js', 'grade7-geometry-rebuild-relations.js', 'grade7-geometry-rebuild-workbook.js', 'grade7-foundations.js', 'pre7-arithmetic.js', 'pre7-applications.js', 'practice-view.js']) {
  app.get('/ege-baza/path/' + file, learningHeaders, (_req, res) => res.sendFile(path.join(__dirname, '../ege-baza/path', file)));
}
process.once('exit', () => learning.close());
app.use(express.json({ limit: '2mb' }));
app.use(cors({ origin: corsOrigin }));
const groupLessons = createGroupLessonsRouter();
app.use('/api/group-lessons', groupLessons.router);
process.once('exit', () => groupLessons.store.close());

const rooms = new Map();
const progressCreateAttempts = new Map();

function nowIso() {
  return new Date().toISOString();
}

function touchRoom(room, timestamp = nowIso()) {
  if (room) room.lastActivityAt = timestamp;
}

function hasOnlineParticipants(room) {
  return (room?.participants || []).some(participant => Number(participant?.onlineCount || 0) > 0);
}

function cleanupRooms(now = Date.now()) {
  let removed = 0;
  for (const [roomId, room] of rooms) {
    const lastActivity = Date.parse(room.lastActivityAt || room.createdAt || '') || 0;
    if (now - lastActivity > ROOM_TTL_MS && !hasOnlineParticipants(room)) {
      rooms.delete(roomId);
      removed += 1;
    }
  }
  return removed;
}

function makeId(size = 12) {
  return crypto.randomBytes(size).toString('base64url');
}

function bearerCode(req) {
  const header = req.get('authorization');
  if (typeof header !== 'string') return '';
  const match = /^Bearer ([A-Za-z0-9_-]{32,256})$/.exec(header);
  return match ? match[1] : '';
}

function progressNoStore(_req, res, next) {
  res.set('Cache-Control', 'no-store');
  res.set('Pragma', 'no-cache');
  next();
}

function allowProgressWorkspaceCreation(req, res, next) {
  const address = req.socket?.remoteAddress || 'unknown';
  const timestamp = Date.now();
  const current = progressCreateAttempts.get(address);
  const record = !current || timestamp - current.startedAt >= PROGRESS_CREATE_WINDOW_MS
    ? { startedAt: timestamp, count: 0 }
    : current;
  record.count += 1;
  progressCreateAttempts.set(address, record);
  if (record.count > PROGRESS_CREATE_LIMIT) {
    res.status(429).json({ ok: false, error: 'PROGRESS_CREATE_RATE_LIMITED' });
    return;
  }
  next();
}

function progressHandler(handler) {
  return (req, res) => {
    try {
      handler(req, res);
    } catch (error) {
      const known = error instanceof ProgressStoreError;
      res.status(known ? error.status : 500).json({
        ok: false,
        error: known ? error.code : 'PROGRESS_INTERNAL_ERROR'
      });
    }
  };
}

function normalizePageId(value) {
  return isValidObjectId(value) ? value : makeId(6);
}

function normalizeBoardBg(value) {
  return PAGE_BACKGROUNDS.has(value) ? value : 'grid';
}

function blankPage() {
  return { id: makeId(6), bg: 'grid', strokes: [] };
}

function safePageFromPayload(page = {}) {
  if (!page || typeof page !== 'object') page = {};
  return {
    id: normalizePageId(page.id),
    bg: normalizeBoardBg(page.bg),
    strokes: []
  };
}

function createParticipant(role, joinedAt) {
  const isTeacher = role === 'teacher';
  return {
    id: makeId(10),
    role,
    name: isTeacher ? 'Учитель' : 'Ученик',
    color: isTeacher ? '#172033' : '#ea580c',
    caps: {
      moderate: isTeacher,
      structure: isTeacher,
      draw: true,
      controlTrainer: true,
      view: true
    },
    connected: false,
    onlineCount: 0,
    lastSeen: null,
    joinedAt
  };
}

function createRoom() {
  const roomId = makeId(9);
  const createdAt = nowIso();
  const participants = [
    createParticipant('teacher', createdAt),
    createParticipant('student', createdAt)
  ];
  const teacher = participants.find(participant => participant.role === 'teacher');
  const room = {
    roomId,
    teacherToken: makeId(18),
    studentToken: makeId(18),
    createdAt,
    lastActivityAt: createdAt,
    initialized: false,
    stateVersion: 0,
    control: teacher.id,
    controlVersion: 0,
    redoStacks: {},
    currentPage: 0,
    pages: [blankPage()],
    trainerUrl: 'negative-numbers-line.html',
    latestTrainerState: null,
    participants
  };
  rooms.set(roomId, room);
  return room;
}

function publicParticipants(room) {
  return (room.participants || []).map(participant => ({
    id: participant.id,
    role: participant.role,
    name: participant.name,
    color: participant.color,
    caps: { ...participant.caps },
    connected: participant.connected,
    onlineCount: participant.onlineCount,
    lastSeen: participant.lastSeen,
    joinedAt: participant.joinedAt
  }));
}

function publicState(room) {
  return {
    roomId: room.roomId,
    createdAt: room.createdAt,
    stateVersion: Number(room.stateVersion || 0),
    control: room.control,
    controlVersion: Number(room.controlVersion || 0),
    currentPage: room.currentPage,
    pages: room.pages,
    trainerUrl: room.trainerUrl,
    latestTrainerState: room.latestTrainerState,
    participants: publicParticipants(room)
  };
}

function participantsState(room) {
  return { participants: publicParticipants(room) };
}

function findParticipant(room, role) {
  return (room.participants || []).find(participant => participant.role === role) || null;
}

function findParticipantById(room, participantId) {
  if (typeof participantId !== 'string') return null;
  return (room.participants || []).find(participant => participant.id === participantId) || null;
}

function findParticipantByIdAndRole(room, authorId, authorRole) {
  if (typeof authorId !== 'string' || !AUTHOR_ROLES.has(authorRole)) return null;
  return (room.participants || []).find(participant => (
    participant.id === authorId && participant.role === authorRole
  )) || null;
}

function roomOwner(room) {
  return findParticipant(room, 'teacher') || (room.participants || [])[0] || {
    id: 'room-owner',
    role: 'teacher',
    name: 'Учитель',
    color: '#172033',
    caps: {
      moderate: true,
      structure: true,
      draw: true,
      controlTrainer: true,
      view: true
    }
  };
}

function socketParticipant(room, socket) {
  return (room.participants || []).find(participant => participant.id === socket.data.participantId)
    || findParticipant(room, socket.data.role)
    || roomOwner(room);
}

function publicYou(participant, role) {
  if (!participant) return null;
  return {
    participantId: participant.id,
    role: participant.role || role,
    name: participant.name,
    color: participant.color,
    caps: { ...(participant.caps || {}) }
  };
}

function canWrite(room, participant) {
  return Boolean(room && participant && room.control === participant.id);
}

function setRoomControl(room, participant) {
  if (!room || !participant || room.control === participant.id) return false;
  room.control = participant.id;
  room.controlVersion = Number(room.controlVersion || 0) + 1;
  touchRoom(room);
  return true;
}

function controlState(room) {
  return {
    control: room.control,
    controlVersion: Number(room.controlVersion || 0)
  };
}

function isValidObjectId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{6,64}$/.test(value);
}

function isValidIsoDate(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function normalizeObjectMeta(room, object, author, options = {}) {
  if (!object || typeof object !== 'object') return object;
  const fallbackAuthor = author && AUTHOR_ROLES.has(author.role) ? author : roomOwner(room);
  const existingAuthor = options.preserveExistingAuthor
    ? findParticipantByIdAndRole(room, object.authorId, object.authorRole)
    : null;
  const resolvedAuthor = existingAuthor || fallbackAuthor;
  object.objectId = isValidObjectId(object.objectId) ? object.objectId : makeId(9);
  object.authorId = resolvedAuthor.id;
  object.authorRole = AUTHOR_ROLES.has(resolvedAuthor.role) ? resolvedAuthor.role : 'teacher';
  if (existingAuthor && typeof object.layerId === 'string' && object.layerId.length > 0 && object.layerId.length <= 80) {
    object.layerId = object.layerId;
  } else {
    object.layerId = `participant:${object.authorId}`;
  }
  object.createdAt = options.preserveCreatedAt && isValidIsoDate(object.createdAt) ? object.createdAt : nowIso();
  return object;
}

function markParticipantConnected(room, role, socket) {
  const participant = findParticipant(room, role);
  if (!participant) return;
  const now = nowIso();
  if (socket.data.participantId === participant.id) {
    participant.connected = participant.onlineCount > 0;
    participant.lastSeen = now;
    touchRoom(room, now);
    return;
  }
  participant.connected = true;
  participant.onlineCount += 1;
  participant.lastSeen = now;
  socket.data.participantId = participant.id;
  touchRoom(room, now);
}

function markParticipantDisconnected(socket) {
  const room = rooms.get(socket.data.roomId);
  if (!room || !socket.data.participantId) return null;
  const participant = (room.participants || []).find(item => item.id === socket.data.participantId);
  if (!participant) return null;
  const now = nowIso();
  participant.onlineCount = Math.max(0, participant.onlineCount - 1);
  participant.connected = participant.onlineCount > 0;
  participant.lastSeen = now;
  touchRoom(room, now);
  return room;
}

function normalizeTrainerUrl(value) {
  if (
    typeof value !== 'string'
    || !value
    || value.length > TRAINER_PATH_LIMITS.maxUrlLength
  ) {
    return '';
  }
  return value.trim();
}

const TRAINER_STATE_MAX_BYTES = 64 * 1024;
const TRAINER_STATE_MAX_DEPTH = 8;
const TRAINER_STATE_MAX_ARRAY_LENGTH = 2000;
const TRAINER_STATE_VERSION_KEYS = new Set([
  'protocolVersion',
  'trainerVersion',
  'stateSchemaVersion'
]);
function trainerIdFromUrl(value) {
  return trainerRegistry.getByTrainerUrl(normalizeTrainerUrl(value))?.trainerId || null;
}

function validateTrainerState(state, { allowLegacyHtml = false } = {}) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) return false;
  const seen = new Set();

  function visit(value, depth) {
    if (depth > TRAINER_STATE_MAX_DEPTH) return false;
    if (value === null) return true;
    const type = typeof value;
    if (type === 'string') {
      return allowLegacyHtml || !/<\/?[a-z][^>]*>/i.test(value);
    }
    if (type === 'number') return Number.isFinite(value);
    if (type === 'boolean') return true;
    if (type !== 'object' || seen.has(value)) return false;
    seen.add(value);
    if (Array.isArray(value)) {
      if (value.length > TRAINER_STATE_MAX_ARRAY_LENGTH) return false;
      for (const entry of value) {
        if (!visit(entry, depth + 1)) return false;
      }
      seen.delete(value);
      return true;
    }
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return false;
    for (const [key, entry] of Object.entries(value)) {
      if (key === '__proto__' || key === 'prototype' || key === 'constructor') return false;
      if (depth === 1 && TRAINER_STATE_VERSION_KEYS.has(key)) return false;
      if (!allowLegacyHtml && /html$/i.test(key)) return false;
      if (!visit(entry, depth + 1)) return false;
    }
    seen.delete(value);
    return true;
  }

  if (!visit(state, 1)) return false;
  try {
    return Buffer.byteLength(JSON.stringify(state), 'utf8') <= TRAINER_STATE_MAX_BYTES;
  } catch {
    return false;
  }
}

function normalizeTrainerState(room, payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const hasTrainerId = Object.prototype.hasOwnProperty.call(payload, 'trainerId');
  const hasCompatibleTrainerId = Object.prototype.hasOwnProperty.call(payload, 'trainer');
  if (hasTrainerId && typeof payload.trainerId !== 'string') return null;
  if (hasCompatibleTrainerId && typeof payload.trainer !== 'string') return null;
  const trainerId = hasTrainerId ? payload.trainerId.trim() : '';
  const compatibleTrainerId = hasCompatibleTrainerId ? payload.trainer.trim() : '';
  if (hasTrainerId && hasCompatibleTrainerId && trainerId !== compatibleTrainerId) return null;
  const canonicalTrainerId = hasTrainerId ? trainerId : compatibleTrainerId;
  const trainerMeta = trainerRegistry.getById(canonicalTrainerId);
  if (!trainerMeta) return null;
  if (trainerIdFromUrl(room?.trainerUrl) !== canonicalTrainerId) return null;
  const metadataKeys = ['protocolVersion', 'trainerVersion', 'stateSchemaVersion'];
  const hasProtocolMetadata = [...metadataKeys, 'bridgeInstanceId'].some(key => (
    Object.prototype.hasOwnProperty.call(payload, key)
  ));
  if (hasProtocolMetadata) {
    if (!metadataKeys.every(key => Object.prototype.hasOwnProperty.call(payload, key))) return null;
    if (payload.protocolVersion !== trainerMeta.bridgeProtocolVersion) return null;
    if (payload.trainerVersion !== trainerMeta.version) return null;
    if (payload.stateSchemaVersion !== trainerMeta.stateSchemaVersion) return null;
  } else if (!trainerMeta.allowLegacyHtml) return null;
  if (!validateTrainerState(payload.state, {
    allowLegacyHtml: !hasProtocolMetadata && trainerMeta.allowLegacyHtml
  })) return null;
  const normalized = {
    trainerId: canonicalTrainerId,
    trainer: canonicalTrainerId,
    state: payload.state,
    updatedAt: new Date().toISOString()
  };
  if (hasProtocolMetadata) {
    normalized.protocolVersion = trainerMeta.bridgeProtocolVersion;
    normalized.trainerVersion = trainerMeta.version;
    normalized.stateSchemaVersion = trainerMeta.stateSchemaVersion;
  }
  return normalized;
}

function normalizeSnapshot(room, snapshot) {
  if (!snapshot || !Array.isArray(snapshot.pages) || snapshot.pages.length === 0) return null;
  const owner = roomOwner(room);
  return {
    currentPage: Math.max(0, Math.min(Number(snapshot.currentPage || 0), snapshot.pages.length - 1)),
    pages: snapshot.pages.map((page, index) => ({
      id: normalizePageId(page.id || `page-${index + 1}`),
      bg: normalizeBoardBg(page.bg),
      strokes: Array.isArray(page.strokes)
        ? page.strokes.map(stroke => normalizeObjectMeta(room, { ...stroke }, owner, {
          preserveCreatedAt: true,
          preserveExistingAuthor: true
        }))
        : []
    })),
    trainerUrl: normalizeTrainerUrl(snapshot.trainerUrl) || 'negative-numbers-line.html'
  };
}

function applySnapshot(room, snapshot) {
  const next = normalizeSnapshot(room, snapshot);
  if (!next) return false;
  room.currentPage = next.currentPage;
  room.pages = next.pages;
  room.trainerUrl = next.trainerUrl;
  room.redoStacks = {};
  return true;
}

function pageRef(room, pageIndex) {
  const index = Number(pageIndex);
  if (!Number.isInteger(index) || index < 0 || index >= room.pages.length) return null;
  return { pageIndex: index, page: room.pages[index] };
}

function insertionIndex(room, pageIndex) {
  const index = Number(pageIndex);
  if (!Number.isInteger(index) || index < 0 || index > room.pages.length) return room.pages.length;
  return index;
}

function emitBoardError(socket, message = 'Некорректное состояние доски') {
  socket.emit('room:error', { message });
}

function markBoardStateChanged(room) {
  room.initialized = true;
  room.stateVersion = Number(room.stateVersion || 0) + 1;
  touchRoom(room);
}

function redoStack(room, participantId) {
  room.redoStacks = room.redoStacks || {};
  if (!Array.isArray(room.redoStacks[participantId])) room.redoStacks[participantId] = [];
  return room.redoStacks[participantId];
}

function clearRedoForAuthorPage(room, authorId, pageId) {
  const stack = redoStack(room, authorId);
  room.redoStacks[authorId] = stack.filter(entry => entry.pageId !== pageId);
}

function clearRedoForPage(room, pageId) {
  room.redoStacks = room.redoStacks || {};
  Object.keys(room.redoStacks).forEach(authorId => {
    room.redoStacks[authorId] = (room.redoStacks[authorId] || []).filter(entry => entry.pageId !== pageId);
  });
}

function normalizeLiveBoardObject(room, payload, participant) {
  if (!payload || typeof payload !== 'object') return null;
  ['stroke', 'text', 'object'].forEach(key => {
    normalizeObjectMeta(room, payload[key], participant, {
      preserveCreatedAt: false,
      preserveExistingAuthor: false
    });
  });
  return payload.stroke || payload.text || payload.object || null;
}

function persistBoardObject(room, payload, participant) {
  const target = pageRef(room, payload?.pageIndex);
  if (!target) return null;
  const object = normalizeLiveBoardObject(room, payload, participant);
  if (!object) return null;
  target.page.strokes.push(object);
  clearRedoForAuthorPage(room, participant.id, target.page.id);
  markBoardStateChanged(room);
  // Relay the drawing only. Older clients also send private fields in
  // the event envelope. Preserve their stroke/text/object spelling.
  const key = payload.stroke ? 'stroke' : payload.text ? 'text' : 'object';
  return { pageIndex: target.pageIndex, [key]: object };
}

function emitLegacySnapshot(socket, room) {
  socket.to(room.roomId).emit('board:snapshot', { state: publicState(room) });
}

function findLastAuthoredStrokeIndex(page, authorId) {
  for (let index = page.strokes.length - 1; index >= 0; index -= 1) {
    if (page.strokes[index]?.authorId === authorId) return index;
  }
  return -1;
}

function authenticate(roomId, role, token) {
  const room = rooms.get(roomId);
  if (!room) return { error: 'Комната не найдена' };
  if (role === 'teacher' && token === room.teacherToken) return { room, role };
  if (role === 'student' && token === room.studentToken) return { room, role };
  return { error: 'Нет доступа к комнате' };
}

function requireTeacherAccess(socket, payload = {}) {
  const roomId = payload.roomId || socket.data.roomId;
  const token = payload.token || socket.data.token;
  const auth = authenticate(roomId, 'teacher', token);
  if (auth.error) {
    socket.emit('room:error', { message: auth.error });
    return null;
  }
  return auth.room;
}

function requireAuthenticatedParticipant(socket, payload = {}) {
  const roomId = payload.roomId || socket.data.roomId;
  const token = payload.token || socket.data.token;
  const role = socket.data.role;
  const auth = authenticate(roomId, role, token);
  if (auth.error) {
    socket.emit('room:error', { message: auth.error });
    return null;
  }
  const participant = findParticipantById(auth.room, socket.data.participantId);
  if (!participant) {
    socket.emit('room:error', { message: 'Нет участника комнаты' });
    return null;
  }
  // A delayed command can reach the server after a revoke AND a new
  // grant to the same person. It belongs only to the original turn.
  // Clients predating the field still use the existing role/owner check.
  if (payload.controlVersion !== undefined && payload.controlVersion !== auth.room.controlVersion) return null;
  return { room: auth.room, participant };
}

function requireWriter(socket, payload = {}) {
  const access = requireAuthenticatedParticipant(socket, payload);
  if (!access) return null;
  if (!canWrite(access.room, access.participant)) return null;
  return access.room;
}

function requireStructure(socket, payload = {}) {
  return requireTeacherAccess(socket, payload);
}

function returnControlToTeacher(room) {
  const teacher = findParticipant(room, 'teacher');
  return teacher && setRoomControl(room, teacher);
}

function emitControlChanged(room) {
  io.to(room.roomId).emit('control:changed', controlState(room));
}

app.get('/health', (_req, res) => {
  cleanupRooms();
  res.json({
    ok: true,
    rooms: rooms.size,
    serverStartedAt: SERVER_STARTED_AT,
    roomTtlMs: ROOM_TTL_MS,
    roomCleanupIntervalMs: ROOM_CLEANUP_INTERVAL_MS,
    features: { roomTtlCleanup: true, progressWorkspaces: true, boardSync: 1 },
    registryLoaded: trainerRegistry.loaded,
    registrySchemaVersion: trainerRegistry.schemaVersion,
    registryDigest: trainerRegistry.digest,
    registrySource: trainerRegistry.source,
    registryEntryCount: trainerRegistry.entries.length,
    registryError: trainerRegistry.error,
    progressStoreReady: progressStore.ready,
    progressStoreError: progressStore.error,
    progressPersistenceConfirmed,
    progressAuthorizedTrainerCount: trainerRegistry.progressEntries.length,
    progressRegistryDigest: trainerRegistry.progressDigest
  });
});

app.get('/api/trainer-registry', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.status(trainerRegistry.loaded ? 200 : 503).json(trainerRegistry.publicPayload);
});

app.post(
  '/api/progress/workspaces',
  progressNoStore,
  allowProgressWorkspaceCreation,
  progressHandler((req, res) => {
    if (
      !req.body
      || typeof req.body !== 'object'
      || Array.isArray(req.body)
      || Object.keys(req.body).length !== 0
    ) {
      throw new ProgressStoreError('PROGRESS_WORKSPACE_REQUEST_INVALID');
    }
    const workspace = progressStore.createWorkspace();
    res.status(201).json({ ok: true, ...workspace });
  })
);

app.get(
  '/api/progress/workspaces/:workspaceId/assignments',
  progressNoStore,
  progressHandler((req, res) => {
    const workspace = progressStore.listAssignments(
      req.params.workspaceId,
      bearerCode(req)
    );
    res.json({ ok: true, ...workspace });
  })
);

app.post(
  '/api/progress/workspaces/:workspaceId/assignments',
  progressNoStore,
  progressHandler((req, res) => {
    const assignment = progressStore.createAssignment(
      req.params.workspaceId,
      bearerCode(req),
      req.body
    );
    res.status(201).json({ ok: true, ...assignment });
  })
);

app.get(
  '/api/progress/assignments/:assignmentId',
  progressNoStore,
  progressHandler((req, res) => {
    const assignment = progressStore.getAssignment(
      req.params.assignmentId,
      bearerCode(req)
    );
    res.json({ ok: true, ...assignment });
  })
);

app.put(
  '/api/progress/assignments/:assignmentId',
  progressNoStore,
  progressHandler((req, res) => {
    const assignment = progressStore.updateAssignment(
      req.params.assignmentId,
      bearerCode(req),
      req.body
    );
    res.json({ ok: true, ...assignment });
  })
);

app.post('/api/rooms', (_req, res) => {
  const room = createRoom();
  res.status(201).json({
    roomId: room.roomId,
    teacherToken: room.teacherToken,
    studentToken: room.studentToken,
    state: publicState(room)
  });
});

const httpServer = app.listen(PORT, HOST, () => {
  console.log(`Mathexam board server listening on ${HOST}:${PORT}`);
});

const io = new Server(httpServer, {
  cors: {
    origin: corsOrigin,
    methods: ['GET', 'POST']
  },
  maxHttpBufferSize: 2e6
});

// An optional round trip between the two roles. Neither the room nor the
// target comes from the request. A tab can rejoin while an ack is in flight.
const PEER_CHECK_MS = 4000;
const nextProbeAt = new WeakMap();
function probeRoom(socket, reply) {
  const { roomId, role, roomJoin } = socket.data;
  const room = rooms.get(roomId);
  function member(tab, expectedRole, join) {
    if (!room || !tab?.connected || tab.data.roomJoin !== join ||
        tab.data.roomId !== roomId || tab.data.role !== expectedRole ||
        !tab.rooms.has(roomId) || authenticate(roomId, expectedRole, tab.data.token).room !== room) return null;
    return findParticipantByIdAndRole(room, tab.data.participantId, expectedRole);
  }
  const sender = member(socket, role, roomJoin);
  if (!sender) return reply({ status: 'unavailable' });
  const now = Date.now();
  if (now < (nextProbeAt.get(sender) || 0)) return reply({ status: 'busy' });
  const opposite = role === 'teacher' ? 'student' : 'teacher';
  const peers = [];
  for (const id of socket.nsp.adapter.rooms.get(roomId) || []) {
    const tab = socket.nsp.sockets.get(id);
    if (member(tab, opposite, tab?.data.roomJoin)) peers.push(tab);
  }
  if (!peers.length) return reply({ status: 'offline' });
  // One fan-out per role per timeout, shared across duplicate tabs.
  nextProbeAt.set(sender, now + PEER_CHECK_MS);
  let remaining = peers.length;
  for (const tab of peers) {
    const join = tab.data.roomJoin;
    tab.timeout(PEER_CHECK_MS).emit('room:peer-check', (error, ready) => {
      if (!remaining) return;
      const confirmed = !error && ready === true && member(tab, opposite, join);
      remaining--;
      if (!confirmed && remaining > 0) return;
      remaining = 0;
      if (!member(socket, role, roomJoin)) return reply({ status: 'unavailable' });
      reply({ status: confirmed ? 'ok' : 'timeout' });
    });
  }
}

function releaseBoardParticipant(socket) {
  const room = markParticipantDisconnected(socket);
  if (!room) return;
  const participant = findParticipantById(room, socket.data.participantId);
  socket.data.participantId = null;
  io.to(room.roomId).emit('participants:state', participantsState(room));
  if (
    participant
    && room.control === participant.id
    && Number(participant.onlineCount || 0) === 0
    && !participant.caps?.moderate
    && returnControlToTeacher(room)
  ) {
    emitControlChanged(room);
  }
}

io.on('connection', socket => {
  socket.on('room:create', callback => {
    const room = createRoom();
    callback?.({
      ok: true,
      roomId: room.roomId,
      teacherToken: room.teacherToken,
      studentToken: room.studentToken,
      state: publicState(room)
    });
  });

  socket.on('room:join', payload => {
    const role = payload?.role === 'student' ? 'student' : 'teacher';
    const auth = authenticate(payload?.roomId, role, payload?.token);
    if (auth.error) {
      socket.emit('room:error', { message: auth.error });
      return;
    }
    // A rejected join must leave the existing lesson intact. A successful
    // change must stop old broadcasts before notifying the remaining tabs.
    if (socket.data.roomId && (socket.data.roomId !== auth.room.roomId || socket.data.role !== role)) {
      socket.leave(socket.data.roomId);
      releaseBoardParticipant(socket);
    }
    socket.data.roomId = auth.room.roomId;
    socket.data.role = role;
    socket.data.token = payload.token;
    socket.data.roomJoin = (socket.data.roomJoin || 0) + 1;
    const proto = Number(payload?.proto);
    socket.data.proto = Number.isFinite(proto) && proto > 0 ? proto : 1;
    markParticipantConnected(auth.room, role, socket);
    const participant = findParticipant(auth.room, role);
    socket.join(auth.room.roomId);
    socket.emit('room:state', {
      boardSync: 1,
      role,
      state: role === 'student' || auth.room.initialized ? publicState(auth.room) : null,
      you: publicYou(participant, role),
      ...controlState(auth.room)
    });
    io.to(auth.room.roomId).emit('participants:state', participantsState(auth.room));
  });

  socket.on('room:probe', (...args) => {
    const reply = args.pop();
    if (typeof reply !== 'function') return;
    if (args.length) return reply({ status: 'unavailable' });
    probeRoom(socket, reply);
  });

  // Lightweight, read-only check for silent connections or missed events.
  // Only the authenticated socket selects the room. Cost and wire size
  // scale with sheets, independent of path length and embedded images.
  socket.on('room:check', reply => {
    if (typeof reply !== 'function') return;
    const { roomId, role, token, participantId } = socket.data;
    const { room } = authenticate(roomId, role, token);
    if (!room || !socket.rooms.has(roomId) || !findParticipantByIdAndRole(room, participantId, role)) {
      return reply(null);
    }
    reply({
      ...controlState(room),
      currentPage: room.currentPage,
      pages: room.pages.map(p => [p.id, p.bg, p.strokes.length, p.strokes.at(-1)?.objectId || null])
    });
  });

  socket.on('disconnect', () => releaseBoardParticipant(socket));

  socket.on('room:state', () => {
    const room = rooms.get(socket.data.roomId);
    if (room) {
      const role = socket.data.role;
      socket.emit('room:state', {
        boardSync: 1,
        role,
        state: publicState(room),
        you: publicYou(socketParticipant(room, socket), role),
        ...controlState(room)
      });
    }
  });

  socket.on('control:grant', payload => {
    const access = requireAuthenticatedParticipant(socket, payload);
    if (!access) return;
    if (!access.participant.caps?.moderate) {
      emitBoardError(socket, 'Нет прав на передачу хода');
      return;
    }
    const student = findParticipant(access.room, 'student');
    if (!student) {
      emitBoardError(socket, 'Ученик не найден');
      return;
    }
    if (setRoomControl(access.room, student)) emitControlChanged(access.room);
  });

  socket.on('control:revoke', payload => {
    const access = requireAuthenticatedParticipant(socket, payload);
    if (!access) return;
    if (!access.participant.caps?.moderate) {
      emitBoardError(socket, 'Нет прав на передачу хода');
      return;
    }
    const { room } = access;
    if (returnControlToTeacher(room)) {
      emitControlChanged(room);
      // The student may finish several local gestures before receiving the
      // revocation. Deliver a single authoritative page immediately after it,
      // before any new teacher strokes, without resetting the trainer.
      socket.to(room.roomId).emit('board:page-state', {
        pageIndex: room.currentPage,
        page: room.pages[room.currentPage],
        stateVersion: room.stateVersion
      });
    }
  });

  socket.on('control:release', payload => {
    const access = requireAuthenticatedParticipant(socket, payload);
    if (!access) return;
    if (
      access.participant.caps?.moderate
      || access.room.control !== access.participant.id
    ) {
      emitBoardError(socket, 'Нет прав на передачу хода');
      return;
    }
    if (returnControlToTeacher(access.room)) emitControlChanged(access.room);
  });

  socket.on('board:stroke-start', payload => {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return;
    const room = requireWriter(socket, payload);
    if (!room) return;
    normalizeObjectMeta(room, payload?.stroke, socketParticipant(room, socket), {
      preserveCreatedAt: false,
      preserveExistingAuthor: false
    });
    touchRoom(room);
    const { pageIndex, stroke } = payload;
    socket.to(room.roomId).emit('board:stroke-start', { pageIndex, stroke });
  });

  socket.on('board:stroke-points', payload => {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return;
    const room = requireWriter(socket, payload);
    if (!room) return;
    touchRoom(room);
    const { pageIndex, kind, points, end } = payload;
    socket.to(room.roomId).emit('board:stroke-points', { pageIndex, kind, points, end });
  });

  socket.on('board:stroke-end', payload => {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return;
    const room = requireWriter(socket, payload);
    if (!room) return;
    const nextPayload = persistBoardObject(room, payload, socketParticipant(room, socket));
    if (!nextPayload) {
      emitBoardError(socket);
      return;
    }
    socket.to(room.roomId).emit('board:stroke-end', nextPayload);
  });

  socket.on('board:text-add', payload => {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return;
    const room = requireWriter(socket, payload);
    if (!room) return;
    const nextPayload = persistBoardObject(room, payload, socketParticipant(room, socket));
    if (!nextPayload) {
      emitBoardError(socket);
      return;
    }
    socket.to(room.roomId).emit('board:text-add', nextPayload);
  });

  socket.on('board:clear-page', payload => {
    const room = requireWriter(socket, payload);
    if (!room) return;
    const target = pageRef(room, payload?.pageIndex);
    if (!target) {
      emitBoardError(socket);
      return;
    }
    target.page.strokes = [];
    clearRedoForPage(room, target.page.id);
    markBoardStateChanged(room);
    socket.to(room.roomId).emit('board:clear-page', { pageIndex: target.pageIndex, stateVersion: room.stateVersion });
  });

  socket.on('board:page-add', payload => {
    const room = requireStructure(socket, payload);
    if (!room) return;
    const page = safePageFromPayload(payload?.page);
    const pageIndex = insertionIndex(room, payload?.pageIndex);
    room.pages.splice(pageIndex, 0, page);
    room.currentPage = pageIndex;
    markBoardStateChanged(room);
    socket.to(room.roomId).emit('board:page-add', {
      pageIndex,
      currentPage: room.currentPage,
      page,
      stateVersion: room.stateVersion
    });
    emitLegacySnapshot(socket, room);
  });

  socket.on('board:page-delete', payload => {
    const room = requireStructure(socket, payload);
    if (!room) return;
    const target = pageRef(room, payload?.pageIndex);
    if (!target) {
      emitBoardError(socket);
      return;
    }
    const deletedPageId = target.page.id;
    const oldCurrentPage = room.currentPage;
    if (room.pages.length === 1) {
      // Keep the new blank sheet's identity consistent for history and
      // recovery. Legacy senders omit the ID and receive a generated one.
      const replacement = payload.replacementPageId;
      room.pages[0] = safePageFromPayload({ id: replacement === deletedPageId ? null : replacement });
      room.currentPage = 0;
    } else {
      room.pages.splice(target.pageIndex, 1);
      if (target.pageIndex < oldCurrentPage) {
        room.currentPage = oldCurrentPage - 1;
      } else if (target.pageIndex === oldCurrentPage) {
        room.currentPage = Math.min(oldCurrentPage, room.pages.length - 1);
      } else {
        room.currentPage = Math.min(oldCurrentPage, room.pages.length - 1);
      }
    }
    clearRedoForPage(room, deletedPageId);
    markBoardStateChanged(room);
    socket.to(room.roomId).emit('board:page-delete', {
      pageIndex: target.pageIndex,
      currentPage: room.currentPage,
      page: room.pages[room.currentPage],
      stateVersion: room.stateVersion
    });
    emitLegacySnapshot(socket, room);
  });

  socket.on('board:page-switch', payload => {
    const room = requireStructure(socket, payload);
    if (!room) return;
    const target = pageRef(room, payload?.pageIndex);
    if (!target) {
      emitBoardError(socket);
      return;
    }
    room.currentPage = target.pageIndex;
    markBoardStateChanged(room);
    socket.to(room.roomId).emit('board:page-switch', { pageIndex: target.pageIndex, stateVersion: room.stateVersion });
  });

  socket.on('board:bg-change', payload => {
    const room = requireStructure(socket, payload);
    if (!room) return;
    const target = pageRef(room, payload?.pageIndex);
    if (!target) {
      emitBoardError(socket);
      return;
    }
    target.page.bg = normalizeBoardBg(payload?.bg);
    markBoardStateChanged(room);
    socket.to(room.roomId).emit('board:bg-change', {
      pageIndex: target.pageIndex,
      bg: target.page.bg,
      stateVersion: room.stateVersion
    });
  });

  socket.on('board:stroke-undo', payload => {
    const room = requireWriter(socket, payload);
    if (!room) return;
    const participant = socketParticipant(room, socket);
    const target = pageRef(room, payload?.pageIndex);
    if (!target) {
      emitBoardError(socket);
      return;
    }
    const strokeIndex = findLastAuthoredStrokeIndex(target.page, participant.id);
    if (strokeIndex < 0) return;
    const [stroke] = target.page.strokes.splice(strokeIndex, 1);
    redoStack(room, participant.id).push({ pageId: target.page.id, stroke });
    markBoardStateChanged(room);
    io.to(room.roomId).emit('board:page-state', {
      pageIndex: target.pageIndex,
      page: target.page,
      stateVersion: room.stateVersion
    });
    emitLegacySnapshot(socket, room);
  });

  socket.on('board:stroke-redo', payload => {
    const room = requireWriter(socket, payload);
    if (!room) return;
    const participant = socketParticipant(room, socket);
    const stack = redoStack(room, participant.id);
    let entry = null;
    let pageIndex = -1;
    while (stack.length > 0) {
      const candidate = stack.pop();
      const candidatePageIndex = room.pages.findIndex(page => page.id === candidate.pageId);
      if (candidatePageIndex >= 0) {
        entry = candidate;
        pageIndex = candidatePageIndex;
        break;
      }
    }
    if (!entry) return;
    const page = room.pages[pageIndex];
    page.strokes.push(entry.stroke);
    markBoardStateChanged(room);
    io.to(room.roomId).emit('board:page-state', {
      pageIndex,
      page,
      stateVersion: room.stateVersion
    });
    emitLegacySnapshot(socket, room);
  });

  socket.on('board:trainer-url-change', payload => {
    const room = requireStructure(socket, payload);
    if (!room) return;
    const trainerUrl = normalizeTrainerUrl(payload?.trainerUrl);
    if (!trainerUrl) return;
    room.trainerUrl = trainerUrl;
    room.latestTrainerState = null;
    touchRoom(room);
    socket.to(room.roomId).emit('board:trainer-url-change', { trainerUrl });
  });

  socket.on('board:trainer-state-change', payload => {
    const room = requireWriter(socket, payload);
    if (!room) return;
    const latestTrainerState = normalizeTrainerState(room, payload);
    if (!latestTrainerState) return;
    room.latestTrainerState = latestTrainerState;
    touchRoom(room);
    socket.to(room.roomId).emit('board:trainer-state-change', latestTrainerState);
  });

  socket.on('board:snapshot', payload => {
    const room = requireStructure(socket, payload);
    if (!room) return;
    if (room.initialized && Number(socket.data.proto || 1) >= 2) return;
    if (applySnapshot(room, payload?.state)) {
      markBoardStateChanged(room);
      socket.to(room.roomId).emit('board:snapshot', { state: publicState(room) });
    }
  });
});

const cleanupTimer = setInterval(cleanupRooms, ROOM_CLEANUP_INTERVAL_MS);
cleanupTimer.unref?.();
