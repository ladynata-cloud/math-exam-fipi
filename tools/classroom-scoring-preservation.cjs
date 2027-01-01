'use strict';
// Exact inverse of the two scoring fixes, for historical snapshot tests only.
// Validate every changed byte as well as the entire original engine. The live
// browser tests operate directly on the shipped lessons, without this helper.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fixes = require('./fixtures/classroom-scoring.json');
const hash = body => createHash('sha256').update(body).digest('hex');

module.exports = function previousEngine(file, body) {
  if (!Object.hasOwn(fixes, file)) return body;
  const {before,after,reverse} = fixes[file];
  assert.equal(hash(body), after, file + ' exact classroom engine');
  const lines = body.match(/[^\n]*\n|[^\n]+$/g);
  for (const [start,count,source] of [...reverse].reverse()) lines.splice(start,count,source);
  const old = lines.join('');
  assert.equal(hash(old), before, file + ' exact preceding engine');
  return old;
};
