'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const express = require('express');
const { LearningStore } = require('../../learning-store');
const { createLearningApi } = require('../../learning-api');
const { createTeachingRouter } = require('../../learning-teaching');
const { FamilyAccess } = require('../../learning-family');
const { tokenHash } = require('../../learning-auth');
const contracts = require('../../learning-contracts');
const ROOT = path.resolve(__dirname, '../../..');
const HASH = 'scrypt1:' + '01'.repeat(16) + ':' + '02'.repeat(32);

const listen = (app, port = 0, host = '127.0.0.1') => new Promise((resolve, reject) => {
  const server = app.listen(port, host, () => resolve(server));
  server.once('error', reject);
});
async function close(server) {
  if (!server) return;
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
async function notebookFixture() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mathexam-notebook-'));
  const options = { filePath: path.join(directory, 'learning.sqlite'), contracts };
  let store = new LearningStore(options), server, origin, port = 0;
  assert(store.available);
  const teacher = store.activate(store.bootstrap({ login: 'teacher_notebook', name: 'Проверочный преподаватель' }).invitationToken, HASH);
  const [pupil, peer] = [1, 2].map(n => {
    const { student } = store.createStudent(teacher.account, { login: 'pupil_notebook_' + n, name: 'Ученик ' + n }, HASH);
    return store.createSession(student.id);
  });
  const family = new FamilyAccess(store);
  const invitation = family.write(teacher.sessionToken, pupil.account.id, { expectedVersion: 0, name: 'Проверочный родитель' });
  const parent = family.activate(invitation.invitationToken, HASH, family.invitation(invitation.invitationToken).row, () => {});
  const trainer = express();
  trainer.use(express.static(ROOT));
  const trainerServer = await listen(trainer, 0, '::');
  const trainerOrigin = 'http://localhost:' + trainerServer.address().port;
  async function start() {
    const app = express();
    app.use(express.json({ limit: '200kb' }));
    server = await listen(app, port);
    port = server.address().port;
    origin = 'http://127.0.0.1:' + port;
    const api = createLearningApi({ store, publicOrigin: origin, secureCookies: false });
    app.get('/api/learning/status', (_req, res) => res.json({ ...store.status(), trainerOrigin }));
    app.use('/api/learning', api.router, createTeachingRouter(api));
    app.use(express.static(ROOT));
  }
  await start();
  return {
    origin, trainerOrigin, teacher, pupil, peer, parent,
    get store() { return store; },
    async restart() {
      await close(server);
      store.close();
      store = new LearningStore(options);
      assert(store.available);
      await start();
    },
    async request(session, url, body, overrides = {}) {
      const headers = session ? {
        cookie: 'mathexam_learning_local=' + session.sessionToken,
        'X-Learning-Account': session.account.id,
        'X-CSRF-Token': tokenHash('learning-csrf:' + session.sessionToken)
      } : {};
      const response = await fetch(origin + '/api/learning' + url, {
        method: body === undefined ? 'GET' : 'POST',
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        headers: { ...headers, origin, connection: 'close', 'content-type': 'application/json', ...overrides }
      });
      return { status: response.status, body: await response.json() };
    },
    async close() {
      await close(server);
      await close(trainerServer);
      store.close();
      fs.rmSync(directory, { recursive: true, force: true });
    }
  };
}

module.exports = { notebookFixture };
