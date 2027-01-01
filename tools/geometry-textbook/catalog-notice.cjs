'use strict';
// The classroom projection carries the exact hash of its personal counterpart.
// Restore the reviewed pair only for historical comparisons and offline export.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const notice = require('./catalog-notice.json');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const personal = 'geometry-course/textbook/assets/engine.js';
const board = 'geometry-course/textbook/assets/grade7-board-engine.js';

module.exports = function reviewedCatalogEngine(file, bytes) {
  assert(file === personal || file === board, 'Unexpected catalog source');
  const binding = notice.files[file];
  assert.equal(hash(bytes), binding.afterSHA256, 'Unexpected live catalog bytes: ' + file);
  let source = bytes.toString('utf8');
  function revert(after, before) {
    assert.equal(source.split(after).length, 2, 'Expected a unique catalog edit: ' + file);
    source = source.replace(after, () => before);
  }
  for (const edit of [...notice.changes].reverse()) revert(edit.after, edit.before);
  if (file === board) {
    const stamp = notice.files[personal];
    revert('// Reviewed source SHA-256: ' + stamp.afterSHA256,
           '// Reviewed source SHA-256: ' + stamp.beforeSHA256);
  }
  assert.equal(hash(source), binding.beforeSHA256, 'Unreviewed catalog edit: ' + file);
  return Buffer.from(source);
};
