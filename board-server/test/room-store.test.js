'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { RoomStore } = require('../room-store');

function fixture(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mathexam-room-store-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}
function room() {
  return { roomId: 'room001ABCDE', teacherToken: 't'.repeat(24), studentToken: 's'.repeat(24),
    participants: [{ id: 'teacher001', role: 'teacher', connected: true, onlineCount: 2 },
      { id: 'student001', role: 'student', connected: true, onlineCount: 1 }],
    control: 'teacher001', controlVersion: 0, initialized: false, stateVersion: 0, currentPage: 0,
    pages: [{ id: 'page001', pageEpoch: 0, strokes: [] }], inkReceipts: {},
    redoStacks: {}, trainerUrl: 'negative-numbers-line.html', createdAt: '2026-11-19T00:00:00.000Z' };
}

test('unconfigured store explicitly reports memory-only compatibility', () => {
  const store = new RoomStore({ directory: '' });
  assert.deepEqual(store.capability(), { version: 1, durable: false });
  assert.equal(store.reason, 'ROOM_DURABILITY_UNAVAILABLE');
  store.save(room());
  assert.equal(store.rooms.size, 0);
});

test('private atomic snapshot restores tokens/receipts but never live socket presence', t => {
  const directory = fixture(t), store = new RoomStore({ directory });
  t.after(() => store.close());
  const original = { ...room(), initialized: true, stateVersion: 1 };
  original.inkReceipts['teacher001:operation001'] = { fingerprint: 'a'.repeat(64), pageId: 'page001', pageEpoch: 0,
    stroke: { objectId: 'object001', kind: 'path', points: [{ x: 3, y: 5 }] } };
  store.save(original);
  assert.equal(fs.statSync(path.join(directory, 'room001ABCDE.json')).mode & 0o777, 0o600);
  assert.equal(original.participants[0].onlineCount, 2, 'serializing does not mutate active presence');
  store.close();
  const reopened = new RoomStore({ directory });
  t.after(() => reopened.close());
  assert.equal(reopened.available, true);
  const restored = reopened.rooms.get(original.roomId);
  assert.equal(restored.teacherToken, original.teacherToken);
  assert.deepEqual(restored.inkReceipts, original.inkReceipts);
  assert.deepEqual(restored.participants.map(p => [p.connected, p.onlineCount]), [[false, 0], [false, 0]]);
});

test('failed pre-rename persistence keeps prior confirmed snapshot and fails closed', t => {
  const directory = fixture(t);
  let fail = false;
  const io = { ...fs, renameSync(...args) { if (fail) throw Error('synthetic disk error'); return fs.renameSync(...args); } };
  const store = new RoomStore({ directory, io });
  t.after(() => store.close());
  const original = room(); store.save(original);
  const confirmed = fs.readFileSync(path.join(directory, original.roomId + '.json'), 'utf8');
  fail = true;
  const changed = { ...structuredClone(original), initialized: true, stateVersion: 1 };
  changed.pages[0].strokes.push({ objectId: 'later-stroke' });
  assert.throws(() => store.save(changed), { code: 'ROOM_STORAGE_WRITE_FAILED' });
  assert.deepEqual(store.capability(), { version: 1, durable: false });
  assert.equal(fs.readFileSync(path.join(directory, original.roomId + '.json'), 'utf8'), confirmed);
  fail = false;
  assert.throws(() => store.save(changed), { code: 'ROOM_STORAGE_WRITE_FAILED' }, 'must restart and reconcile uncertain writes');
  store.close();
  const reopened = new RoomStore({ directory }); t.after(() => reopened.close());
  assert.equal(reopened.rooms.get(original.roomId).stateVersion, 0);
});

test('directory sync failure never reports durable success; restart retains a complete snapshot', t => {
  const directory = fixture(t);
  let fail = false;
  const io = { ...fs, fsyncSync(fd) {
    if (fail && fs.fstatSync(fd).isDirectory()) throw Error('synthetic directory sync failure');
    return fs.fsyncSync(fd);
  } };
  const store = new RoomStore({ directory, io }); t.after(() => store.close());
  const original = room(); store.save(original); fail = true;
  const changed = { ...structuredClone(original), initialized: true, stateVersion: 1 };
  assert.throws(() => store.save(changed), { code: 'ROOM_STORAGE_WRITE_FAILED' });
  assert.equal(store.capability().durable, false);
  store.close();
  const reopened = new RoomStore({ directory }); t.after(() => reopened.close());
  assert.equal(reopened.available, true);
  assert.equal(reopened.rooms.get(original.roomId).stateVersion, 1);
});

test('single writer lock refuses second process owner without deleting first lock', t => {
  const directory = fixture(t), first = new RoomStore({ directory });
  t.after(() => first.close());
  const second = new RoomStore({ directory }); t.after(() => second.close());
  assert.equal(first.available, true); assert.equal(second.available, false);
  assert.equal(JSON.parse(fs.readFileSync(path.join(directory, '.room-store.lock'))).id, first.lock.id);
  first.save(room());
});

for (const operation of ['writeFileSync', 'fsyncSync', 'closeSync']) {
  test('a failed lock ' + operation + ' permits recovery after the disk is repaired', t => {
    const directory = fixture(t), first = new RoomStore({ directory });
    const original = { ...room(), initialized: true, stateVersion: 1 };
    original.pages[0].strokes.push({ objectId: 'object001', kind: 'text', text: 'x = 4' });
    first.save(original); first.close();
    const filename = path.join(directory, original.roomId + '.json');
    const confirmed = fs.readFileSync(filename);
    const lockPath = path.join(directory, '.room-store.lock');
    const claimPath = path.join(directory, '.room-store.claim');
    let cleanupGuarded = false;
    const io = {
      ...fs,
      [operation](fd) {
        if (operation === 'closeSync') fs.closeSync(fd);
        throw Object.assign(Error('synthetic lock failure'), { code: 'ENOSPC' });
      },
      unlinkSync(file) {
        if (file === lockPath) cleanupGuarded = fs.existsSync(claimPath);
        return fs.unlinkSync(file);
      }
    };
    const failed = new RoomStore({ directory, io }); t.after(() => failed.close());
    assert.equal(failed.available, false);
    assert.equal(cleanupGuarded, true);
    assert.equal(fs.existsSync(lockPath), false);
    assert.equal(fs.existsSync(claimPath), false);
    assert.deepEqual(fs.readFileSync(filename), confirmed);
    const recovered = new RoomStore({ directory }); t.after(() => recovered.close());
    assert.equal(recovered.available, true);
    assert.deepEqual(recovered.rooms.get(original.roomId).pages, original.pages);
  });
}

test('a pre-existing unrecognizable lock is preserved for manual recovery', t => {
  const directory = fixture(t), lockPath = path.join(directory, '.room-store.lock');
  fs.writeFileSync(lockPath, '{partial');
  const store = new RoomStore({ directory }); t.after(() => store.close());
  assert.equal(store.available, false);
  assert.equal(fs.readFileSync(lockPath, 'utf8'), '{partial');
});

test('a closed store cannot overwrite or remove the next owner’s confirmed work', t => {
  const directory = fixture(t), old = new RoomStore({ directory });
  const original = room();
  old.save(original); old.close();
  const current = new RoomStore({ directory }); t.after(() => current.close());
  const updated = current.rooms.get(original.roomId);
  updated.initialized = true; updated.stateVersion = 1;
  updated.pages[0].strokes.push({ objectId: 'object002', kind: 'text', text: 'x = 5' });
  current.save(updated);
  old.close();
  assert.equal(old.capability().durable, false);
  assert.throws(() => old.save(original), { code: 'ROOM_STORAGE_UNAVAILABLE' });
  assert.throws(() => old.remove(original.roomId), { code: 'ROOM_STORAGE_UNAVAILABLE' });
  assert.equal(JSON.parse(fs.readFileSync(path.join(directory, '.room-store.lock'))).id, current.lock.id);
  current.close();
  const reopened = new RoomStore({ directory }); t.after(() => reopened.close());
  assert.deepEqual(reopened.rooms.get(original.roomId).pages, updated.pages);
});

test('stale lock reclamation serializes contenders before unlinking or replacing the owner', t => {
  const directory = fixture(t);
  const lockPath = path.join(directory, '.room-store.lock');
  fs.writeFileSync(lockPath, JSON.stringify({ pid: 99999999, id: 'stale' }));
  let competitor;
  const io = { ...fs, unlinkSync(file) {
    if (file === lockPath && !competitor) competitor = new RoomStore({ directory });
    return fs.unlinkSync(file);
  } };
  const owner = new RoomStore({ directory, io }); t.after(() => owner.close());
  assert.equal(owner.available, true);
  assert.equal(competitor.available, false, 'contender cannot race the stale owner check');
  assert.equal(JSON.parse(fs.readFileSync(lockPath)).id, owner.lock.id);
});

test('orphan acquisition guard fails closed without removing unknown ownership evidence', t => {
  const directory = fixture(t), guard = path.join(directory, '.room-store.claim');
  fs.mkdirSync(guard);
  const store = new RoomStore({ directory }); t.after(() => store.close());
  assert.equal(store.available, false); assert.equal(fs.existsSync(guard), true);
});

test('malformed receipts and ambiguous pages are rejected on load instead of crashing an ink retry', t => {
  const invalid = [
    value => { value.inkReceipts = { 'teacher001:operation001': null }; },
    value => { value.inkReceipts = { 'teacher001:operation001': { fingerprint: 'a'.repeat(64), pageId: 'page001', pageEpoch: 0 } }; },
    value => { value.pages[0].strokes = [null]; },
    value => { value.pages.push(structuredClone(value.pages[0])); }
  ];
  for (const mutate of invalid) {
    const directory = fixture(t), value = { ...room(), initialized: true, stateVersion: 1 }; mutate(value);
    const serialized = JSON.stringify({ schemaVersion: 1, room: value });
    const file = path.join(directory, value.roomId + '.json'); fs.writeFileSync(file, serialized);
    const store = new RoomStore({ directory }); t.after(() => store.close());
    assert.equal(store.available, false); assert.equal(store.rooms.size, 0);
    assert.equal(fs.readFileSync(file, 'utf8'), serialized);
  }
});

test('an unseeded room survives a restart and its first completed stroke protects the board from reseeding', t => {
  const directory = fixture(t), first = new RoomStore({ directory });
  const original = room();
  first.save(original); first.close();
  const second = new RoomStore({ directory }); t.after(() => second.close());
  const restored = second.rooms.get(original.roomId);
  assert.equal(restored.initialized, false);
  restored.pages[0].strokes.push({ objectId: 'object001', kind: 'text', text: 'x = 6' });
  assert.throws(() => second.save(restored), { code: 'ROOM_PAYLOAD_INVALID' });
  restored.initialized = true; restored.stateVersion = 1;
  second.save(restored); second.close();
  const third = new RoomStore({ directory }); t.after(() => third.close());
  const written = third.rooms.get(original.roomId);
  assert.equal(written.initialized, true);
  assert.deepEqual(written.pages, restored.pages);
});

test('damaged initialization flags cannot turn restored work into an empty room accepting a new seed', t => {
  const invalid = [
    value => { delete value.initialized; value.stateVersion = 1; },
    value => { value.initialized = 'false'; },
    value => { value.stateVersion = 1; },
    value => { value.pages[0].strokes.push({ objectId: 'object001', kind: 'text', text: 'x = 6' }); },
    value => { value.pages[0].pageEpoch = 1; },
    value => { value.pages.push({ id: 'page002', pageEpoch: 0, strokes: [] }); },
    value => { value.inkReceipts['teacher001:operation001'] = {
      fingerprint: 'a'.repeat(64), pageId: 'page001', pageEpoch: 0, stroke: { objectId: 'object001' }
    }; }
  ];
  for (const mutate of invalid) {
    const directory = fixture(t), value = room();
    mutate(value);
    const original = JSON.stringify({ schemaVersion: 1, idle: false, room: value });
    const filename = path.join(directory, value.roomId + '.json');
    fs.writeFileSync(filename, original);
    const restored = new RoomStore({ directory }); t.after(() => restored.close());
    assert.equal(restored.available, false);
    assert.equal(restored.rooms.size, 0);
    assert.equal(fs.readFileSync(filename, 'utf8'), original);
  }
});

test('corrupt persisted room fails closed and is preserved byte for byte', t => {
  const directory = fixture(t), file = path.join(directory, 'room001ABCDE.json');
  fs.writeFileSync(file, '{invalid data\n');
  const store = new RoomStore({ directory }); t.after(() => store.close());
  assert.equal(store.available, false); assert.equal(store.rooms.size, 0);
  assert.throws(() => store.save(room()), { code: 'ROOM_STORAGE_UNAVAILABLE' });
  assert.equal(fs.readFileSync(file, 'utf8'), '{invalid data\n');
});

test('room bounds reject a new write without disabling existing readable data', t => {
  const directory = fixture(t), store = new RoomStore({ directory, limits: { rooms: 1 } });
  t.after(() => store.close());
  store.save(room()); const second = room(); second.roomId = 'room002ABCDE';
  assert.throws(() => store.save(second), { code: 'ROOM_STORAGE_LIMIT' });
  assert.equal(store.available, true);
  assert.equal(fs.existsSync(path.join(directory, second.roomId + '.json')), false);
});

test('restart checks the full storage budget before loading any room or changing its file', t => {
  const directory = fixture(t);
  const records = [room(), { ...room(), roomId: 'room002ABCDE' }].map(value => {
    const file = path.join(directory, value.roomId + '.json');
    const contents = JSON.stringify({ schemaVersion: 1, room: value });
    fs.writeFileSync(file, contents);
    return { file, contents };
  });

  for (const limits of [{ rooms: 1 }, { totalBytes: Buffer.byteLength(records[0].contents) }]) {
    let snapshotsRead = 0;
    const io = { ...fs, readFileSync(file, ...args) {
      if (records.some(record => record.file === file)) snapshotsRead++;
      return fs.readFileSync(file, ...args);
    } };
    const store = new RoomStore({ directory, io, limits });
    t.after(() => store.close());
    assert.equal(store.available, false);
    assert.equal(store.rooms.size, 0);
    assert.equal(snapshotsRead, 0, 'check snapshot counts and sizes before allocating room objects');
    for (const record of records) assert.equal(fs.readFileSync(record.file, 'utf8'), record.contents);
  }
});

test('durably expired rooms do not reappear after restart', t => {
  const directory = fixture(t), store = new RoomStore({ directory }); t.after(() => store.close());
  store.save(room()); store.remove(room().roomId); store.close();
  const reopened = new RoomStore({ directory }); t.after(() => reopened.close());
  assert.equal(reopened.available, true); assert.equal(reopened.rooms.size, 0);
});

test('restarts preserve idle deadlines and grant a crashed reader only one window to rejoin', t => {
  const directory = fixture(t), ttl = 6 * 60 * 60 * 1000;
  const start = Date.parse('2026-11-20T10:00:00Z');
  t.mock.timers.enable({ apis: ['Date'], now: start });
  let store = new RoomStore({ directory });
  t.after(() => store.close());
  const idle = room();
  idle.lastActivityAt = new Date(start).toISOString();
  for (const p of idle.participants) { p.connected = false; p.onlineCount = 0; }
  const reader = { ...room(), roomId: 'room002ABCDE', initialized: true, stateVersion: 1 };
  reader.lastActivityAt = new Date(start - 2 * ttl).toISOString();
  reader.pages[0].strokes.push({ objectId: 'object001', kind: 'text', text: 'x = 3' });
  for (const value of [idle, reader]) { store.rooms.set(value.roomId, value); store.save(value); }
  assert.equal(store.expireInactive(ttl), 0, 'a connected reader can be idle longer than the TTL');
  function restart(at) {
    store.close();
    t.mock.timers.setTime(at);
    store = new RoomStore({ directory });
    assert.equal(store.available, true);
    return store.expireInactive(ttl);
  }
  assert.equal(restart(start + ttl / 2), 0);
  const restored = store.rooms.get(reader.roomId);
  assert.equal(restored.pages[0].strokes[0].text, 'x = 3');
  assert.ok(restored.participants.every(p => !p.connected && !p.onlineCount));
  assert.equal(restart(start + ttl + 1), 1);
  assert.equal(store.rooms.has(idle.roomId), false, 'restart did not renew the disconnected room');
  assert.equal(store.rooms.has(reader.roomId), true);
  assert.equal(restart(start + 1.5 * ttl + 1), 1, 'second restart did not renew the recovery window');
  assert.equal(restart(start + 2 * ttl), 0);
  assert.equal(store.rooms.size, 0);
});

test('a legacy snapshot with unknown presence receives a single recovery window', t => {
  const directory = fixture(t), original = room(), ttl = 60_000;
  const file = path.join(directory, original.roomId + '.json');
  for (const p of original.participants) { p.connected = false; p.onlineCount = 0; }
  fs.writeFileSync(file, JSON.stringify({ schemaVersion: 1, room: original }));
  // The old snapshot can already fill its entire quota before migration.
  const limits = { roomBytes: fs.statSync(file).size, totalBytes: fs.statSync(file).size };
  const first = new RoomStore({ directory, limits });
  t.after(() => first.close());
  assert.equal(first.available, true);
  assert.equal(first.expireInactive(ttl), 0);
  const recoveredAt = Date.parse(first.rooms.get(original.roomId).lastActivityAt);
  first.close();
  const second = new RoomStore({ directory, limits });
  t.after(() => second.close());
  assert.equal(second.expireInactive(ttl, recoveredAt + ttl + 1), 1);
  assert.equal(fs.existsSync(file), false);
});
