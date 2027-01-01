'use strict';
const {restoreSeoDescription} = require('./oge-seo-preservation.cjs');
const {createHash} = require('node:crypto');
const {pages, assets} = require('../scripts/oge-book-edition/online-school.json');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

// The offsets refer to bytes in the full, unmodified public page. Invert
// disjoint ranges from the end so earlier offsets cannot move. Never return
// a partial reconstruction to the independent historical checks.
function restoreBookSchool(file, source) {
  source = restoreSeoDescription(file, source);
  const records = file.endsWith('.js') ? assets : pages;
  if (!Object.hasOwn(records, file)) return source;
  const {before, after, changes} = records[file];
  if (sha(source) !== after || !Array.isArray(changes) || !changes.length) return source;
  let bytes = Buffer.from(source);
  let limit = bytes.length;
  for (const {offset, length, sha256, original} of changes) {
    if (!Number.isSafeInteger(offset) || offset < 0 ||
        !Number.isSafeInteger(length) || length < 0 || length > limit - offset ||
        typeof original !== 'string' ||
        sha(bytes.subarray(offset, offset + length)) !== sha256) return source;
    bytes = Buffer.concat([bytes.subarray(0, offset), Buffer.from(original), bytes.subarray(offset + length)]);
    limit = offset;
  }
  return sha(bytes) === before ? bytes.toString('utf8') : source;
}

module.exports = {restoreBookSchool};
