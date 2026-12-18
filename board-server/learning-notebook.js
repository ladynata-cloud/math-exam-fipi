'use strict';

const express = require('express');
const catalog = require('../learning/catalog');
const { ID, canonical, json, parse } = require('./learning-store');
const { exactKeys, requireValue, safeName, token, tokenHash } = require('./learning-auth');
const MAX_INK_BYTES = 1024 * 1024;
const PRESENCE_MS = 6000;

function initialize(store) {
  if (!store.available) return;
  store.db.exec(`
    CREATE TABLE IF NOT EXISTS learning_notebook_pages (
      id TEXT PRIMARY KEY, learner_id TEXT NOT NULL REFERENCES accounts(id),
      title TEXT NOT NULL, material_id TEXT, material_json TEXT, created_at INTEGER NOT NULL,
      strokes_json TEXT NOT NULL DEFAULT '[]', revision INTEGER NOT NULL DEFAULT 0,
      UNIQUE(learner_id,id)
    );
    CREATE INDEX IF NOT EXISTS notebook_pages_learner ON learning_notebook_pages(learner_id,created_at);
    CREATE TABLE IF NOT EXISTS learning_notebooks (
      learner_id TEXT PRIMARY KEY REFERENCES accounts(id), active_page_id TEXT NOT NULL,
      writer TEXT NOT NULL CHECK(writer IN ('student','teacher')), turn INTEGER NOT NULL,
      FOREIGN KEY(learner_id,active_page_id) REFERENCES learning_notebook_pages(learner_id,id)
    );
    CREATE TABLE IF NOT EXISTS learning_notebook_ops (
      actor_id TEXT NOT NULL REFERENCES accounts(id), op_id TEXT NOT NULL,
      learner_id TEXT NOT NULL REFERENCES accounts(id), fingerprint TEXT NOT NULL,
      PRIMARY KEY(actor_id,op_id)
    );
  `);
}

function pageDTO(row) {
  return { id: row.id, title: row.title, materialId: row.material_id, createdAt: row.created_at, revision: row.revision };
}

function normalizeInk(input, actor) {
  exactKeys(input, ['id', 'points', 'color', 'width'], ['id', 'points', 'color', 'width']);
  requireValue(typeof input.id === 'string' && ID.test(input.id) && typeof input.color === 'string' && /^#[0-9a-f]{6}$/i.test(input.color) && Number.isFinite(input.width) && input.width >= .5 && input.width <= 12);
  requireValue(Array.isArray(input.points) && input.points.length >= 1 && input.points.length <= 500);
  const points = input.points.map(point => {
    exactKeys(point, ['x', 'y'], ['x', 'y']);
    requireValue([point.x, point.y].every(value => Number.isFinite(value) && value >= 0 && value <= 1));
    return { x: Math.round(point.x * 10000) / 10000, y: Math.round(point.y * 10000) / 10000 };
  });
  return { id: input.id, points, color: input.color, width: input.width, author: actor };
}

function createNotebookRouter({ store, handler, authMiddleware, mutationMiddleware }) {
  const router = express.Router();
  let ready = false;
  try { if (store.available) { initialize(store); ready = true; } }
  catch (_error) { console.warn('[learning-notebook] storage initialization failed'); }
  const studentViews = new Map();
  const notebook = learner => store.row('SELECT * FROM learning_notebooks WHERE learner_id=?', learner);
  const lookupPage = (learner, page) => store.row('SELECT * FROM learning_notebook_pages WHERE learner_id=? AND id=?', learner, page);
  const getPage = (learner, page) => {
    requireValue(typeof page === 'string' && ID.test(page));
    const row = lookupPage(learner, page);
    requireValue(row, 'LEARNING_NOT_FOUND', 404);
    return row;
  };
  const access = (auth, learner) => {
    requireValue(ready, 'NOTEBOOK_STORAGE_UNAVAILABLE', 503);
    requireValue(ID.test(learner), 'LEARNING_NOT_FOUND', 404);
    if (auth.role === 'teacher') return store.ownsStudent(auth, learner);
    requireValue(auth.role === 'student' && auth.id === learner, 'LEARNING_NOT_FOUND', 404);
    return auth;
  };

  router.get('/notebooks/:learner', authMiddleware, handler((req, res) => {
    const auth = req.learningAuth, learner = req.params.learner;
    const student = access(auth, learner);
    exactKeys(req.query, ['page', 'seen', 'revision', 'pagesTurn']);
    const book = notebook(learner), pageId = req.query.page || book?.active_page_id;
    const page = pageId ? getPage(learner, pageId) : null;
    const seen = req.query.seen, revision = Number(req.query.revision);
    requireValue((seen === undefined && req.query.revision === undefined) ||
      (typeof seen === 'string' && ID.test(seen) && typeof req.query.revision === 'string' && /^\d+$/.test(req.query.revision) && Number.isSafeInteger(revision)));
    const currentSnapshot = Boolean(page && page.id === seen && page.revision === revision);
    if (auth.role === 'student') {
      studentViews.set(learner, { at: store.clock(), pageId: currentSnapshot ? page.id : null, revision: currentSnapshot ? revision : null });
    }
    const visit = studentViews.get(learner);
    const presence = Boolean(visit && store.clock() - visit.at < PRESENCE_MS);
    const active = Boolean(page && page.id === book?.active_page_id);
    const sendPages = typeof req.query.pagesTurn !== 'string' || req.query.pagesTurn !== String(book?.turn ?? 0);
    const pages = sendPages ? store.rows('SELECT id,title,material_id,created_at,revision FROM learning_notebook_pages WHERE learner_id=? ORDER BY created_at DESC,rowid DESC', learner) : null;
    res.json({ learnerId: learner, name: student.name, activePageId: book?.active_page_id || null,
      turn: book?.turn ?? 0, writer: book?.writer || 'teacher', ...(pages ? { pages: pages.map(pageDTO) } : {}),
      page: page ? { ...pageDTO(page), ...(currentSnapshot ? {} : { strokes: parse(page.strokes_json), material: page.material_json ? parse(page.material_json) : null }) } : null,
      studentOnline: presence, studentHasPage: Boolean(active && presence && visit.pageId === page.id && visit.revision === page.revision) });
  }));

  function apply(auth, learner, body) {
    const { type, payload, pageId, turn } = body;
    const book = notebook(learner);
    if (type === 'new-page') {
      store.teacher(auth);
      requireValue(pageId === undefined && turn === undefined);
      exactKeys(payload, ['title'], ['title']);
      const title = safeName(payload.title, 100), id = token(18);
      requireValue(store.row('SELECT COUNT(*) AS count FROM learning_notebook_pages WHERE learner_id=?', learner).count < 500,
        'NOTEBOOK_PAGE_LIMIT', 507);
      store.run('INSERT INTO learning_notebook_pages (id,learner_id,title,created_at) VALUES (?,?,?,?)', id, learner, title, store.clock());
      store.run(`INSERT INTO learning_notebooks (learner_id,active_page_id,writer,turn) VALUES (?,?,'teacher',1)
        ON CONFLICT(learner_id) DO UPDATE SET active_page_id=excluded.active_page_id,writer='teacher',turn=turn+1`, learner, id);
      return;
    }
    const page = getPage(learner, pageId);
    if (type === 'attach') {
      store.teacher(auth);
      requireValue(turn === undefined);
      exactKeys(payload, ['materialId'], ['materialId']);
      const item = typeof payload.materialId === 'string' ? catalog.get(payload.materialId) : null;
      requireValue(payload.materialId === null || item?.url, 'NOTEBOOK_MATERIAL_INVALID');
      const material = item ? store.contracts.create(item.trainerId, item.contentId) : null;
      store.run('UPDATE learning_notebook_pages SET material_id=?,material_json=?,revision=revision+1 WHERE id=?', payload.materialId,
        material ? json(material) : null, page.id);
      return;
    }
    requireValue(book && Number.isSafeInteger(turn) && book.turn === turn, 'NOTEBOOK_TURN_CHANGED', 409);
    if (type === 'activate') {
      store.teacher(auth);
      exactKeys(payload, []);
      store.run("UPDATE learning_notebooks SET active_page_id=?,writer='teacher',turn=turn+1 WHERE learner_id=?", page.id, learner);
      return;
    }
    requireValue(book.active_page_id === page.id, 'NOTEBOOK_PAGE_CHANGED', 409);
    if (type === 'turn') {
      store.teacher(auth);
      exactKeys(payload, ['writer'], ['writer']);
      requireValue(['teacher', 'student'].includes(payload.writer));
      store.run('UPDATE learning_notebooks SET writer=?,turn=turn+1 WHERE learner_id=?', payload.writer, learner);
      return;
    }
    requireValue(['stroke', 'erase'].includes(type));
    requireValue(book.writer === auth.role, 'NOTEBOOK_TURN_CHANGED', 409);
    let strokes = parse(page.strokes_json);
    if (type === 'stroke') {
      const stroke = normalizeInk(payload, auth.id);
      requireValue(stroke.id === body.opId && !strokes.some(previous => previous.id === stroke.id));
      strokes.push(stroke);
    } else {
      exactKeys(payload, ['id'], ['id']);
      requireValue(typeof payload.id === 'string' && ID.test(payload.id));
      const stroke = strokes.find(item => item.id === payload.id);
      if (!stroke) return;
      requireValue(stroke.author === auth.id, 'LEARNING_FORBIDDEN', 403);
      strokes = strokes.filter(item => item.id !== stroke.id);
    }
    const next = json(strokes);
    requireValue(strokes.length <= 3000 && Buffer.byteLength(next) <= MAX_INK_BYTES, 'NOTEBOOK_INK_LIMIT', 507);
    store.run('UPDATE learning_notebook_pages SET strokes_json=?,revision=revision+1 WHERE id=?', next, page.id);
  }

  router.post('/notebooks/:learner/actions', authMiddleware, mutationMiddleware, handler((req, res) => {
    const auth = req.learningAuth, learner = req.params.learner, body = req.body;
    access(auth, learner);
    exactKeys(body, ['opId', 'type', 'pageId', 'turn', 'payload'], ['opId', 'type', 'payload']);
    requireValue(typeof body.opId === 'string' && ID.test(body.opId) && Buffer.byteLength(json(body)) <= 48 * 1024);
    const fingerprint = tokenHash(canonical({ learner, ...body }));
    const duplicate = store.transaction(() => {
      const receipt = store.row('SELECT learner_id,fingerprint FROM learning_notebook_ops WHERE actor_id=? AND op_id=?', auth.id, body.opId);
      if (receipt) {
        requireValue(receipt.learner_id === learner && receipt.fingerprint === fingerprint, 'LEARNING_OP_CONFLICT', 409);
        return true;
      }
      apply(auth, learner, body);
      store.run('INSERT INTO learning_notebook_ops VALUES (?,?,?,?)', auth.id, body.opId, learner, fingerprint);
      return false;
    });
    res.json({ opId: body.opId, duplicate });
  }));
  return router;
}

module.exports = { createNotebookRouter };
