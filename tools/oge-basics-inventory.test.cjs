'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const {restoreLitresEdits} = require('./oge-litres-preservation.cjs');
const {restorePublicNavigator, snippet} = require('./public-navigator-preservation.cjs');
const bookEdits = require('./fixtures/oge-litres-native-edits.json');
const {restoreBookSchool} = require('./oge-school-preservation.cjs');
const {restoreHistoricalBytes, restoreSchoolBank, restorePercentFeedback} = require('./oge-book-corrections.cjs');
const root = path.resolve(__dirname, '..');
// Captured before the presentation migration; changing the UI must not silently
// remove a course destination or replace its mathematical/checking engines.
const baseline = JSON.parse(fs.readFileSync(path.join(root,
  'docs/tasks/OGE_BASICS_CONTEXTUAL_ROUTES.json'), 'utf8'));

test('All 70 original course destinations remain available', () => {
  assert.equal(baseline.version, 1);
  assert.equal(baseline.routes.length, 70);
  assert.equal(new Set(baseline.routes).size, 70);
  for (const route of baseline.routes) {
    assert.match(route, /^trainers\/oge-basics\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.html$/);
    const source = fs.readFileSync(path.join(root, route), 'utf8');
    assert.match(source, /<html[\s>]/i, route + ' still has its HTML document');
    assert.match(source, /<title>[^<]+<\/title>/i, route + ' has an identifiable page');
  }
});

const bank = 'trainers/oge-basics/learning-bank.js';
const generator = 'tools/learning-remediation-bank.cjs';
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

function priorPage(file, source) {
  const rule = bookEdits[file];
  const reviewed = restoreBookSchool(file, source);
  assert.equal(sha256(reviewed), rule.afterSha256, file + ': exact live Litres page');
  // Both receipts apply to the FULL live page. Stripping navigation first
  // would make the subsequent byte offsets and SHA-256 incorrect.
  assert.equal(source.split(snippet).length, 2, file + ': single live navigator');
  const reviewedHead = require('./seo-preservation.cjs').beforeMetadata(file, source).toString('utf8');
  assert.equal(restorePublicNavigator(file, source).toString('utf8'), reviewedHead.replace(snippet, ''), file);
  const prior = restoreLitresEdits(file, reviewed);
  assert.equal(sha256(prior), rule.beforeSha256, file + ': exact pre-Litres page');
  assert.equal(prior.split(snippet).length, 2, file + ': single historical navigator');
  return prior;
}

// Regenerate, rather than filtering JavaScript or replacing the previous
// engine pins. The regular generator is only allowed to write in scratch.
function priorBank(live) {
  assert.equal(sha256(restoreSchoolBank(restorePercentFeedback(bank,live))), 'd93f751bcaa2fd1c21bcb240c2301b4f1a75f1f60327b533fb37c57f174b1846', 'exact live bank');
  execFileSync(process.execPath, [path.join(root, generator), '--check'], {cwd: root});
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'oge-litres-bank-'));
  try {
    for (const file of [generator, 'tools/fixtures/diagnostic-percent-v1.txt']) {
      const target = path.join(temp, file);
      fs.mkdirSync(path.dirname(target), {recursive: true});
      fs.copyFileSync(path.join(root, file), target);
    }
    for (const file of baseline.routes) {
      assert.match(file, /^trainers\/oge-basics\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.html$/);
      const html = fs.readFileSync(path.join(root, file), 'utf8');
      const target = path.join(temp, file);
      fs.mkdirSync(path.dirname(target), {recursive: true});
      fs.writeFileSync(target, Object.hasOwn(bookEdits, file) ? priorPage(file, html) : restoreBookSchool(file, html));
    }
    execFileSync(process.execPath, [generator], {cwd: temp});
    const prior = fs.readFileSync(path.join(temp, bank));
    // Git blob of the generated bank at f6c03dcdffb04e9ddb7baaf49997b67b8bf07332.
    assert.equal(crypto.createHash('sha1').update('blob ' + prior.length + '\0').update(prior).digest('hex'),
      'c263c789c3b705bde8008472ac04d4b3f32bfa07', 'recover the preceding bank byte for byte');
    return prior.toString('utf8');
  } finally {
    fs.rmSync(temp, {recursive: true, force: true});
  }
}

test('Litres source receipts cover every changed page and reject extra edits to pages and bank', () => {
  const assets = Object.keys(bookEdits).filter(file => !file.endsWith('.html'));
  assert.deepEqual(assets.sort(), [
    "trainers/oge-1-5-trainers/practical-variant-buildings.js",
    "trainers/oge-1-5-trainers/practical-variant-everyday.js",
    "trainers/oge-1-5-trainers/practical-variant.js"
  ]);
  for (const file of assets) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    assert.equal(sha256(source), bookEdits[file].afterSha256);
    assert.ok(!source.includes(snippet));
    const prior = restoreLitresEdits(file, source);
    assert.equal(sha256(prior), bookEdits[file].beforeSha256);
    assert.notEqual(prior, source);
    assert.equal(restoreLitresEdits(file, source + '!'), source + '!');
  }
  const pages = Object.keys(bookEdits).filter(file => file.endsWith('.html'));
  assert.equal(pages.length, 38);
  for (const file of pages) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    priorPage(file, source);
    assert.throws(() => priorPage(file, source + '\n'), /exact live Litres page/);
    assert.throws(() => priorPage(file, source.replace(snippet, '')), /exact live Litres page/);
  }
  const live = fs.readFileSync(path.join(root, bank), 'utf8');
  assert.throws(() => priorBank(live + '\n'), /exact live bank/);
  const changed = live.replace('function stepNumber(raw){', 'function stepNumber(raw){return 0;');
  assert.notEqual(changed, live);
  assert.throws(() => priorBank(changed), /exact live bank/);
});

test('Task banks and engines preserve historical bytes except the exact book-audit and fraction corrections', () => {
  assert.equal(Object.keys(baseline.unchangedContent).length, 6);
  for (const [file, expected] of Object.entries(baseline.unchangedContent)) {
    assert.match(file, /^trainers\/oge-basics\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.js$/);
    assert.match(expected, /^[a-f0-9]{64}$/);
    const live = fs.readFileSync(path.join(root, file), 'utf8');
    const historical = restoreHistoricalBytes(file, file === bank ? priorBank(live) : live);
    const actual = crypto.createHash('sha256').update(historical).digest('hex');
    assert.equal(actual, expected, file + ': preserve all bytes beyond the explicitly enumerated and independently tested mathematical corrections');
  }
});
