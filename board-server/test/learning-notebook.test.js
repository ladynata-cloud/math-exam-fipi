'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { notebookFixture } = require('./helpers/notebook-fixture.cjs');
const action = (type, payload, context = {}) => ({ opId: randomUUID(), type, payload, ...context });
function ink(context) {
  const request = action('stroke', { points: [{ x: .04, y: .12 }, { x: .44, y: .66 }], color: '#174a73', width: 3 }, context);
  request.payload.id = request.opId;
  return request;
}

async function run(t) {
  const f = await notebookFixture();
  t.after(() => f.close());
  const path = '/notebooks/' + f.pupil.account.id;
  const read = async (session = f.teacher, query = '') => {
    const response = await f.request(session, path + query);
    assert.equal(response.status, 200, JSON.stringify(response.body));
    return response.body;
  };
  const write = (request, session = f.teacher, headers) => f.request(session, path + '/actions', request, headers);
  const first = async () => {
    assert.equal((await write(action('new-page', { title: 'Отношения' }))).status, 200);
    return read();
  };
  return { f, path, read, write, first };
}

test('each signed-in learner has a private notebook and matching teacher access', async t => {
  const { f, path, read, write, first } = await run(t);
  assert.deepEqual((await read(f.pupil)).pages, []);
  assert.equal((await read()).studentOnline, true);
  assert.equal((await f.request(null, path)).status, 401);
  assert.equal((await f.request(null, path, undefined, { cookie: 'mathexam_parent_local=' + f.parent.sessionToken })).status, 401);
  assert.equal((await f.request(f.peer, path)).status, 404);
  assert.equal((await write(action('new-page', { title: 'Закрытый лист' }), f.peer)).status, 404);
  assert.equal((await write(action('new-page', { title: 'Лист ученика' }), f.pupil)).status, 403);
  assert.equal((await write(action('new-page', { title: 'Сторонний запрос' }), f.teacher, { origin: 'https://other.invalid' })).status, 403);
  assert.equal((await write(action('new-page', { title: 'Чужой сеанс' }), f.teacher, { 'X-Learning-Account': f.peer.account.id })).status, 409);
  const book = await first();
  const peerPath = '/notebooks/' + f.peer.account.id;
  assert.equal((await f.request(f.teacher, peerPath + '/actions', action('new-page', { title: 'Лист другого ученика' }))).status, 200);
  assert.equal((await f.request(f.teacher, peerPath + '?page=' + book.page.id)).status, 404);
  assert.equal((await read(f.pupil)).page.title, 'Отношения');
  assert.equal((await f.request(f.peer, peerPath)).body.page.title, 'Лист другого ученика');
  assert.equal(f.store.row('SELECT COUNT(*) AS n FROM attempts').n, 0, 'notebook work never creates graded attempts');
});

test('acknowledged writes, roles, attachments and prior pages survive SQLite restart', async t => {
  const { f, read, write, first } = await run(t);
  let book = await first();
  const pageId = book.page.id;
  const teacherStroke = ink({ pageId, turn: book.turn });
  assert.equal((await write(teacherStroke, f.pupil)).body.error, 'NOTEBOOK_TURN_CHANGED');
  assert.deepEqual((await write(teacherStroke)).body, { opId: teacherStroke.opId, duplicate: false });
  assert.equal((await write(action('attach', { materialId: 'vilenkin6-textbook:v6-book-3-32' }, { pageId }))).status, 200);
  assert.equal((await write(action('attach', { materialId: 'https://other.invalid' }, { pageId }))).status, 400);
  book = await read();
  assert.deepEqual((await read(f.pupil)).page.material.taskSpec, book.page.material.taskSpec);
  const attachedSpec = book.page.material.taskSpec;
  const acknowledged = await read(f.pupil, '?seen=' + pageId + '&revision=' + book.page.revision + '&pagesTurn=' + book.turn);
  assert.equal(Object.hasOwn(acknowledged.page, 'strokes'), false);
  assert.equal(Object.hasOwn(acknowledged, 'pages'), false);
  assert.equal((await read()).studentHasPage, true);
  assert.equal((await write(action('turn', { writer: 'student' }, { pageId, turn: book.turn }))).status, 200);
  const studentTurn = (await read()).turn;
  const pupilStroke = ink({ pageId, turn: studentTurn });
  assert.equal((await write(pupilStroke, f.pupil)).status, 200);
  await f.restart();
  book = await read(f.pupil);
  assert.equal(book.activePageId, pageId);
  assert.equal(book.writer, 'student');
  assert.equal(book.page.materialId, 'vilenkin6-textbook:v6-book-3-32');
  assert.deepEqual(book.page.material.taskSpec, attachedSpec);
  assert.deepEqual(book.page.strokes.map(s => s.id), [teacherStroke.opId, pupilStroke.opId]);
  assert.equal((await write(teacherStroke)).body.duplicate, true);
  const erase = action('erase', { id: pupilStroke.opId }, { pageId, turn: studentTurn });
  assert.equal((await write(erase, f.pupil)).status, 200);
  assert.equal((await write(pupilStroke, f.pupil)).body.duplicate, true);
  assert.equal((await write({ ...pupilStroke, payload: { ...pupilStroke.payload, width: 4 } }, f.pupil)).body.error, 'LEARNING_OP_CONFLICT');
  assert.deepEqual((await read()).page.strokes.map(s => s.id), [teacherStroke.opId]);
  const newPage = action('new-page', { title: 'Следующий урок' });
  assert.equal((await write(newPage)).status, 200);
  assert.equal((await write(newPage)).body.duplicate, true);
  book = await read();
  assert.equal(book.pages.length, 2);
  assert.notEqual(book.activePageId, pageId);
  assert.equal(book.writer, 'teacher');
  assert.equal((await read(f.pupil, '?page=' + pageId)).page.strokes.length, 1);
  assert.equal((await write(ink({ pageId, turn: book.turn }))).body.error, 'NOTEBOOK_PAGE_CHANGED');
  assert.equal((await write(action('activate', {}, { pageId, turn: book.turn }))).status, 200);
  assert.equal((await read()).activePageId, pageId);
});
