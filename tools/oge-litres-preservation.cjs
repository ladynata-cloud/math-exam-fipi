'use strict';
const {restoreSeoDescription} = require('./oge-seo-preservation.cjs');

// Invert just the recorded Litres corrections on the exact full UTF-8 page.
// A different route, partial update, duplicate or one extra byte must pass
// through unchanged to the existing independent source and engine pins.
const {createHash} = require('node:crypto');
const pages = require('./fixtures/oge-litres-native-edits.json');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function restoreLitresEdits(file, source) {
  if (typeof source !== 'string') return source;
  source = require('./seo-preservation.cjs').beforeMetadata(file,source).toString('utf8');
  if (!Object.hasOwn(pages, file)) return source;
  source = restoreSeoDescription(file, source);
  const rule = pages[file], bytes = Buffer.from(source, 'utf8');
  if (sha256(bytes) !== rule.afterSha256 || bytes.toString('utf8') !== source) return source;

  // Offsets refer to the new bytes, not JavaScript's UTF-16 code units.
  const parts = [];
  let start = 0;
  for (const {offset, before, after} of rule.changes) {
    if (!Number.isSafeInteger(offset) || offset < start || offset > bytes.length) return source;
    const fragment = Buffer.from(after, 'utf8');
    const end = offset + fragment.length;
    if (!bytes.subarray(offset, end).equals(fragment)) return source;
    parts.push(bytes.subarray(start, offset), Buffer.from(before, 'utf8'));
    start = end;
  }
  parts.push(bytes.subarray(start));
  const prior = Buffer.concat(parts);
  return sha256(prior) === rule.beforeSha256 ? prior.toString('utf8') : source;
}

module.exports = {restoreLitresEdits};
