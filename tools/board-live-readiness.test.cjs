'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { expectedMirrors, expectedDigest } = require('./fixtures/board-registry-expectations.cjs');
const { checkBoard } = require('./board-live-readiness.cjs');

const site = 'https://mathexam.space';
const server = 'https://mathexam-board-ladynata.msk1.amvera.tech';
const endpoints = {
  page: site + '/trainers/trainer-board.html',
  manifest: site + '/trainers/board-compat.json',
  health: server + '/health',
  registry: server + '/api/trainer-registry'
};
const source = name => readFileSync(join(__dirname, '..', 'trainers', name), 'utf8');
const page = source('trainer-board.html');
const manifest = JSON.parse(source('board-compat.json'));
const mirrors = expectedMirrors(manifest);
const digest = expectedDigest(manifest);
const marker = 'PRIVATE_RESPONSE_CANARY';

function fixture(t) {
  const data = {
    page, manifest: structuredClone(manifest),
    health: { ok: true, registryLoaded: true, registryEntryCount: mirrors.length, registryDigest: digest,
      inkDelivery: { version: 1, durable: true }, roomStoreError: null },
    registry: { schemaVersion: manifest.schemaVersion, digest, trainers: structuredClone(mirrors) }
  };
  const calls = [], overrides = {};
  const external = t.mock.method(globalThis, 'fetch', async () => { throw Error('Unexpected network call'); });
  const logs = ['log', 'warn', 'info', 'error', 'debug'].map(key => t.mock.method(console, key, () => {}));
  t.after(() => {
    assert.equal(external.mock.callCount(), 0);
    for (const log of logs) assert.equal(log.mock.callCount(), 0, 'library must not print server responses');
    for (const request of calls) {
      assert.ok(Object.values(endpoints).includes(request.url), 'only public readiness URLs');
      assert.equal(request.method, 'GET');
      assert.equal(request.body, null);
      assert.equal(request.redirect, 'error');
      assert.equal(request.credentials, 'omit');
      assert.equal(request.cache, 'no-store');
      assert.equal(request.headers.has('authorization'), false);
      assert.equal(request.headers.has('cookie'), false);
      if (new URL(request.url).origin === server) assert.equal(request.headers.get('origin'), site);
    }
  });
  let parallel;
  async function fetchImpl(input, init) {
    const request = new Request(input, init);
    calls.push(request);
    await Promise.resolve();
    parallel ??= calls.length;
    const key = Object.keys(endpoints).find(name => endpoints[name] === request.url);
    if (!key) throw Error('Unexpected URL');
    const headers = new Headers({ 'content-type': key === 'page' ? 'text/html; charset=utf-8' : 'application/json' });
    if (new URL(request.url).origin === server) headers.set('Access-Control-Allow-Origin', site);
    if (overrides[key]) return overrides[key](headers);
    return new Response(key === 'page' ? data.page : JSON.stringify(data[key]), { headers });
  }
  return {
    data, overrides,
    async success(durable, requireDurable = false) {
      const result = await checkBoard({ fetchImpl, requireDurable });
      assert.deepEqual(result, { mirrors: mirrors.length, durable });
      assert.equal(parallel, 4, 'all requests must start before the first response');
      assert.deepEqual(calls.map(request => request.url).sort(), Object.values(endpoints).sort());
    },
    async failure(requireDurable = false, reason = null) {
      await assert.rejects(checkBoard({ fetchImpl, requireDurable }), error => {
        assert.ok(error instanceof Error);
        if (reason) assert.match(error.message, reason);
        assert.ok(!String(error).includes(marker), 'error must not echo a response body');
        return true;
      });
    }
  };
}

test('durable board passes strict checks using only four concurrent public GETs', async t => {
  await fixture(t).success(true, true);
});

for (const strict of [false, true]) {
  test('unconfigured storage ' + (strict ? 'fails strict checks' : 'reports temporary status'), async t => {
    const f = fixture(t);
    f.data.health.inkDelivery.durable = false;
    f.data.health.roomStoreError = 'ROOM_DURABILITY_UNAVAILABLE';
    if (strict) await f.failure(true);
    else await f.success(false);
  });

  test('legacy temporary server ' + (strict ? 'fails strict checks' : 'reports temporary status'), async t => {
    const f = fixture(t);
    delete f.data.health.inkDelivery;
    delete f.data.health.roomStoreError;
    if (strict) await f.failure(true);
    else await f.success(false);
  });
}

for (const id of ['canvas', 'openShare', 'createRoom', 'studentLink']) {
  test('missing board control ' + id + ' fails', async t => {
    const f = fixture(t);
    f.data.page = page.replace('id="' + id + '"', 'id="removed-' + id + '"');
    await f.failure();
  });
}

for (const [name, change] of [
  ['retired server in configuration despite correct example URL', d => {
    d.page = page.replace("const DEFAULT_SERVER='" + server + "'", "const DEFAULT_SERVER='https://wrong.invalid'");
    assert.ok(d.page.includes(server));
    assert.notEqual(d.page, page);
  }],
  ['different board server', d => { d.page = page.replaceAll(server, 'https://wrong.invalid'); }],
  ['server without a storage confirmation', d => { delete d.health.roomStoreError; }],
  ['broken temporary storage', d => {
    d.health.inkDelivery.durable = false;
    d.health.roomStoreError = 'ROOM_STORAGE_UNAVAILABLE';
  }],
  ['unhealthy server', d => { d.health.ok = false; }],
  ['registry unavailable', d => { d.health.registryLoaded = false; }],
  ['wrong mirror count', d => { d.health.registryEntryCount++; }],
  ['wrong registry schema', d => { d.registry.schemaVersion++; }],
  ['health disagrees with registry digest', d => { d.health.registryDigest = 'sha256:' + '0'.repeat(64); }],
  ['both endpoints advertise the same incorrect digest', d => {
    d.health.registryDigest = d.registry.digest = 'sha256:' + '0'.repeat(64);
  }],
  ['registry row changed while count and digests still match', d => { d.registry.trainers[0].version = '9.9.9'; }],
  ['duplicate registry entry instead of a supported trainer', d => { d.registry.trainers[1] = d.registry.trainers[0]; }],
  ['published manifest drift', d => {
    d.manifest.trainers.find(row => row.boardCompatibility === 'board-mirror').version = '9.9.9';
  }],
  ['storage write failure even while health is green', d => { d.health.roomStoreError = 'ROOM_STORAGE_WRITE_FAILED'; }]
]) {
  test(name + ' fails compatibility checks', async t => {
    const f = fixture(t);
    change(f.data);
    await f.failure();
  });
}

for (const capability of [{ version: 1, durable: false }, { version: 2, durable: true }]) {
  test('strict mode requires confirmed version 1 storage ' + JSON.stringify(capability), async t => {
    const f = fixture(t);
    f.data.health.inkDelivery = capability;
    await f.failure(true);
  });
}

for (const key of ['health', 'registry']) {
  test(key + ' rejects a foreign CORS origin', async t => {
    const f = fixture(t);
    f.overrides[key] = headers => {
      headers.set('Access-Control-Allow-Origin', 'https://wrong.invalid');
      return Response.json(f.data[key], { headers });
    };
    await f.failure();
  });
}

for (const key of Object.keys(endpoints)) {
  test(key + ' rejects HTTP errors without printing the response body', async t => {
    const f = fixture(t);
    f.overrides[key] = headers => new Response(marker, { status: 503, headers });
    await f.failure();
  });
}

test('a malformed response cannot leak into diagnostics', async t => {
  const f = fixture(t);
  f.overrides.registry = headers => new Response(marker, { headers });
  await f.failure();
});

test('a redirect to another host fails without following it', async t => {
  const f = fixture(t);
  f.overrides.page = () => Response.redirect('https://wrong.invalid/', 302);
  await f.failure();
});

test('network failures hide transport details', async t => {
  const f = fixture(t);
  f.overrides.health = () => { throw new Error(marker); };
  await f.failure();
});

test('a redirected 200 response with a valid page is not accepted', async t => {
  const f = fixture(t);
  f.overrides.page = headers => Object.defineProperty(new Response(page, { headers }), 'redirected', { value: true });
  await f.failure();
});

test('deployment lag identifies the missing public trainer, without dumping either response', async t => {
  const f = fixture(t);
  const old = structuredClone(manifest);
  old.trainers = old.trainers.filter(row => row.trainerId !== 'praktika');
  const previous = expectedMirrors(old);
  assert.equal(previous.length, mirrors.length - 1);
  f.data.registry = { schemaVersion: old.schemaVersion, trainers: previous, digest: expectedDigest(old) };
  f.data.health.registryDigest = f.data.registry.digest;
  f.data.health.registryEntryCount = previous.length;
  await f.failure(false, new RegExp('На сайте ' + mirrors.length + ', на сервере ' + previous.length + '.*praktika'));
});

test('same-size catalogues with a different version identify the changed trainer', async t => {
  const f = fixture(t);
  f.data.registry.trainers.find(row => row.trainerId === 'praktika').version = '9.9.9';
  await f.failure(false, /Различаются.*praktika/);
});

test('unrecognized response values are never used as diagnostic labels', async t => {
  const f = fixture(t);
  f.data.registry.trainers[0].trainerId = marker;
  f.data.manifest.trainers.find(row => row.boardCompatibility === 'board-mirror').trainerId = marker + 'x';
  await f.failure(false, /расходятся/);
});

test('null registry entries fail without a type error', async t => {
  const f = fixture(t);
  f.data.registry.trainers[0] = null;
  await f.failure(false, /расходятся/);
});
