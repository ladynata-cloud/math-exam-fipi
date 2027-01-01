'use strict';
const {restoreSeoDescription} = require('./oge-seo-preservation.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {restoreBookSchool} = require('./oge-school-preservation.cjs');
const {entries, assets, restoreVideoModels} = require('./oge-video-models-preservation.cjs');
const {hash, label, summaryHtml, pins, receipt} = require('./oge-video-models-book-context.cjs');
const {pages} = require('../scripts/oge-book-edition/online-school.json');
const read = file => readFileSync(path.resolve(__dirname, '..', file));

// The full pages at 5b9904c7bb31689214e1b8c2afb2ad4e97bdd886, before
// removing download controls or model includes. Keep the original native
// pins independent of the reversible website changes.
const previous = {
  15: '489e1e06c9f63ad8c8af42e6a790b0377c282605629e0693110a3cdaec4df9e7',
  23: 'd3a308d46699d9308290730ea423960c2372732bdf08569b40d2451326a24db3'
};
const published = {
  15: '4636db1252f4c5b7cdd9e17ca4504e2841002c007e344d338cc684517827e8a4',
  23: '8b213941d04b310935c641e950e7553fe525c2c35c83d0eb892bf769a69f6236'
};

for (const task of [15, 23]) {
  const file = entries[task];
  test(file + ': only a complete school revision can restore the preceding page', () => {
    const raw = Buffer.from(restoreSeoDescription(file, read(file).toString('utf8')));
    const current = raw.toString('utf8');
    const prior = restoreBookSchool(file, current);
    const nativeHash = source => hash(restoreVideoModels(file, source));
    const native = pins.pages[file].sha256;
    assert.equal(hash(raw), published[task]);
    assert.equal(pages[file].after, published[task]);
    assert.notEqual(current, prior);
    assert.equal(hash(prior), previous[task]);
    assert.equal(restoreBookSchool(file, prior), prior);
    assert.equal(restoreBookSchool(entries[task === 15 ? 23 : 15], current), current);
    assert.equal(nativeHash(current), native);
    assert.equal(nativeHash(prior), native);

    function reject(change) {
      assert.notEqual(change, current);
      assert.equal(restoreBookSchool(file, change), change);
      assert.notEqual(nativeHash(change), native);
    }
    reject(current + '\n');
    for (const {offset, length, original} of pages[file].changes) {
      const fragment = raw.subarray(offset, offset + length);
      const edited = replacement => Buffer.concat([
        raw.subarray(0, offset), replacement, raw.subarray(offset + length)
      ]).toString('utf8');
      reject(edited(Buffer.concat([fragment, fragment])));
      reject(edited(Buffer.concat([Buffer.from('!'), fragment.subarray(1)])));
      const partial = edited(Buffer.from(original));
      // The sole task 23 change, completely undone, is the prior revision.
      if (pages[file].changes.length > 1) reject(partial);
      else assert.equal(partial, prior);
    }
    if (task === 15) {
      const helper = '<script defer src="oge-task15-model.js"></script>\n';
      const shorter = current.replace(helper, '');
      assert.notEqual(shorter, current);
      assert.equal(nativeHash(shorter), native);
      reject(shorter + '\n');
      assert.throws(() => restoreVideoModels(file, current.replace(helper, helper.repeat(2))));
    }
  });
}

test('task 23: Python verifies the served bytes separately from the historical comparison', () => {
  const file = entries[23];
  const raw = read(file).toString('utf8');
  const visible = 'Условие. ' + label + ' Ответ.';
  const input = {
    file, raw, id: pins.pages[file].bookId, prefix: '', visible,
    dom: {count: 1, tag: 'DETAILS', id: 'oge-video-models', closed: true,
      summaryCount: 1, summaryHtml, visibleText: label},
    assetHashes: Object.fromEntries(assets.map(name => ['/' + name, hash(read(name))]))
  };
  assert.throws(() => receipt({...input, raw: raw + '\n'}));
  const context = {...receipt(input), closedSvg: []};
  assert.equal(context.sourceSha256, hash(raw));
  assert.equal(context.nativeSha256, pins.pages[file].sha256);
  const nav = '← Все темы ОГЭ Главная';
  const record = {
    id: input.id, prefix: '', route: context.route, finalPath: context.route,
    initialVisibleText: visible, unfilteredInitialVisibleText: nav + ' ' + visible,
    publicWayfinding: {kind: 'oge-return-v1', visibleText: nav},
    videoModelContext: context, visibleSvgLabels: [],
    resources: Object.fromEntries(Object.entries({...context.assets, [context.route]: hash(raw)})
      .map(([name, sha256]) => [name, {status: 200, sha256}]))
  };
  execFileSync('python3', ['-B', '-c', `
import json, pathlib, sys
from unittest.mock import patch
from oge_video_models_book_context import ROOT, sha, restore_book_school, verified_context
record, previous = json.load(sys.stdin)
for file, digest in previous.items():
    raw = (ROOT / file).read_bytes()
    assert sha(restore_book_school(file, raw)) == digest
    assert restore_book_school('other.html', raw) == raw
    assert restore_book_school(file, raw + b'!') == raw + b'!'
assert verified_context(record) == ('Условие. Ответ.', [])
route = record['route']
page = ROOT / route[1:]
read = pathlib.Path.read_bytes
changed = read(page) + b'!'
record['resources'][route]['sha256'] = record['videoModelContext']['sourceSha256'] = sha(changed)
with patch.object(pathlib.Path, 'read_bytes', lambda p: changed if p == page else read(p)):
    assert verified_context(record) is None
`], {cwd: __dirname, input: JSON.stringify([record, {[entries[15]]: previous[15], [file]: previous[23]}])});
});
