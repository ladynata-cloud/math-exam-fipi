'use strict';

const { isDeepStrictEqual } = require('node:util');
const { expectedMirrors, expectedDigest } = require('./fixtures/board-registry-expectations.cjs');

const SITE = 'https://mathexam.space';
const SERVER = 'https://mathexam-board-ladynata.msk1.amvera.tech';
const paths = {
  page: SITE + '/trainers/trainer-board.html',
  catalog: SITE + '/trainers/board-compat.json',
  health: SERVER + '/health',
  registry: SERVER + '/api/trainer-registry'
};

async function read(name, fetchImpl) {
  const crossOrigin = name === 'health' || name === 'registry';
  let response;
  try {
    response = await fetchImpl(paths[name], {
      method: 'GET', redirect: 'error', credentials: 'omit', cache: 'no-store',
      signal: AbortSignal.timeout(15000), headers: crossOrigin ? { Origin: SITE } : {}
    });
  } catch {
    throw new Error(name + ' недоступен, превышено время ожидания или получено перенаправление');
  }
  if (response.status !== 200 || response.redirected) throw new Error(name + ' HTTP ' + response.status);
  if (crossOrigin && response.headers.get('access-control-allow-origin') !== SITE) {
    throw new Error(name + ' не подтверждает доступ для сайта MathExam');
  }
  try {
    return name === 'page' ? await response.text() : await response.json();
  } catch {
    throw new Error(name + ' вернул нечитаемый ответ');
  }
}

// The two responses are external input. Only use names from this checkout
// for the short diagnostic, never print URLs, payloads or unknown identifiers.
function catalogSummary(mirrors, registry) {
  const rows = registry?.trainers;
  if (!Array.isArray(rows)) return 'Сервер не вернул список';
  const site = new Map(mirrors.map(row => [row.trainerId, row]));
  const server = new Map(rows.map(row => [row?.trainerId, row]));
  const summary = ['На сайте ' + mirrors.length + ', на сервере ' + rows.length];
  const known = expectedMirrors(require('../trainers/board-compat.json'));
  const onlySite = [], onlyServer = [], changed = [];
  for (const { trainerId: id } of known) {
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) continue;
    if (site.has(id) && !server.has(id)) onlySite.push(id);
    else if (!site.has(id) && server.has(id)) onlyServer.push(id);
    else if (!isDeepStrictEqual(site.get(id), server.get(id))) changed.push(id);
  }
  for (const [label, ids] of [['Только на сайте', onlySite], ['Только на сервере', onlyServer], ['Различаются', changed]]) {
    if (ids.length) summary.push(label + ' — ' + ids.slice(0, 4).join(', ') + (ids.length > 4 ? '…' : ''));
  }
  return summary.join('. ');
}

async function checkBoard({ fetchImpl = fetch, requireDurable = false } = {}) {
  const [page, catalog, health, registry] = await Promise.all(
    ['page', 'catalog', 'health', 'registry'].map(name => read(name, fetchImpl))
  );
  for (const id of ['canvas', 'openShare', 'createRoom', 'studentLink']) {
    if (!page.includes('id="' + id + '"') && !page.includes("id='" + id + "'")) throw new Error('На странице доски отсутствует ' + id);
  }
  const selected = page.match(/\bconst\s+DEFAULT_SERVER\s*=\s*(['"])([^'"]+)\1\s*;/);
  if (selected?.[2] !== SERVER) throw new Error('Страница настроена на другой адрес сервера');
  if (health?.ok !== true || health.registryLoaded !== true) throw new Error('Сервер или каталог не готовы');
  if (catalog?.schemaVersion !== 1 || !Array.isArray(catalog.trainers)
      || catalog.trainers.some(t => !t || typeof t.trainerId !== 'string')) {
    throw new Error('Неизвестный формат опубликованного каталога');
  }
  const mirrors = expectedMirrors(catalog);
  const digest = expectedDigest(catalog);
  if (!mirrors.length || new Set(mirrors.map(t => t.trainerId)).size !== mirrors.length
      || registry?.schemaVersion !== catalog.schemaVersion || registry.digest !== digest
      || health.registryDigest !== digest || health.registryEntryCount !== mirrors.length
      || !isDeepStrictEqual(registry.trainers, mirrors)) {
    throw new Error('Каталоги зеркальных тренажёров сайта и сервера расходятся. ' + catalogSummary(mirrors, registry));
  }
  const capability = health.inkDelivery;
  const durable = capability?.version === 1 && capability.durable === true && health.roomStoreError === null;
  const temporary = (!Object.hasOwn(health, 'inkDelivery') && health.roomStoreError == null)
    || (capability?.version === 1 && capability.durable === false
      && health.roomStoreError === 'ROOM_DURABILITY_UNAVAILABLE');
  if (!durable && !temporary) throw new Error('Ошибка хранилища комнат или неизвестный режим сохранения');
  if (requireDurable && !durable) throw new Error('Сервер не подтвердил постоянное сохранение комнат');
  return { mirrors: mirrors.length, durable };
}

if (require.main === module) {
  const requireDurable = process.argv.includes('--require-durable') || process.env.BOARD_REQUIRE_DURABLE === 'true';
  checkBoard({ requireDurable }).then(result => {
    if (!result.durable) console.log('::warning::Сервер работает с временными комнатами.');
    console.log('BOARD_LIVE_READINESS_OK', JSON.stringify(result));
  }).catch(error => {
    console.error('BOARD_LIVE_READINESS_FAILED', error.message);
    process.exitCode = 1;
  });
}
module.exports = { checkBoard };
