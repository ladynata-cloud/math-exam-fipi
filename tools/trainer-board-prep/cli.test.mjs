import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { main } from './cli.mjs';

const manifest = JSON.parse(readFileSync(new URL('../../trainers/board-compat.json', import.meta.url), 'utf8'));
const pilot = 'trainers/proportions-percent-route-6.html';
const cli = fileURLToPath(new URL('cli.mjs', import.meta.url));

test('audit covers every non-mirror entry and identifies the mismatched legacy bridge', () => {
  const raw = main(['audit']);
  assert.equal(raw, main(['audit']));
  const {entries, total, counts} = JSON.parse(raw);
  assert.equal(total, manifest.trainers.length);
  assert.equal(counts['board-mirror'], manifest.trainers.filter(row => row.supportsBoardMirror).length);
  assert.deepEqual(entries.map(row => row.trainerId),
    manifest.trainers.filter(row => !row.supportsBoardMirror).map(row => row.trainerId));
  const negative = entries.find(row => row.trainerId === 'negative-numbers');
  assert.equal(negative.reason, 'bridge-id-mismatch');
  assert.equal(negative.literalBridgeId, 'negative-numbers-line');
  assert.equal(entries.find(row => row.trainerId === 'oge-basics-map').reason, 'navigation-page');
});

test('plan creates exact links but cannot grant a capability before verification', () => {
  const result = JSON.parse(main(['plan', pilot]));
  assert.equal(result.status, 'acceptance-test-required');
  assert.equal(result.entry, undefined);
  assert.equal(new URL(result.links.learner).pathname, '/' + pilot);
  assert.equal(new URL(result.links.teacherBoard).searchParams.get('trainer'), '/' + pilot);
  assert.deepEqual(result, JSON.parse(main(['plan', result.links.learner])));
  assert.deepEqual(result, JSON.parse(main(['plan', 'proportions-percent-route-6'])));
  assert.throws(() => main(['plan', pilot, '--patch']), /Usage/);
});

test('unverified adapters and noncanonical addresses fail closed', () => {
  assert.throws(() => main(['plan', 'negative-numbers', '--verify', '--patch']), /No acceptance test/);
  for (const input of [
    'https://other.invalid/' + pilot,
    'trainers/../' + pilot,
    'trainers/%70roportions-percent-route-6.html',
    pilot + '#answer', 'trainers/trainer-board.html'
  ]) {
    assert.throws(() => main(['plan', input]), /Pass a registered ID/);
  }
  assert.equal(JSON.parse(main(['plan', 'negative-numbers'])).entry.supportsBoardMirror, false);
});

test('workshop retains the existing link in a separate window without a picker entry', () => {
  const player = 'https://mathexam-praktika.ladynata3000.chatgpt.site/';
  for (const suffix of ['?z=000000000000000000000001', '#1.eA']) {
    const link = player + suffix;
    const run = spawnSync(process.execPath, [cli, 'workshop-link'], {input:link + '\n', encoding:'utf8'});
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(JSON.parse(run.stdout).links, {learner:link, teacherBoard:null});
  }
  const rejected = spawnSync(process.execPath, [cli, 'workshop-link'], {
    input:'https://other.invalid/?z=000000000000000000000001', encoding:'utf8'
  });
  assert.equal(rejected.status, 1);
  assert.equal(rejected.stdout, '');
});
