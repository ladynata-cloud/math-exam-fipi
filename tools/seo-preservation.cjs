'use strict';
// The independent navigator rollout is shared with the active rebuild. Check
// both complete file identities before handing a page to its historical gates.
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const original = require('../assets/assistant/page-rollout.json').addedPages;
const changes = require('./seo-navigator-bindings.json');
const hash = raw => createHash('sha256').update(raw).digest('hex');

// Replay reviewed drawing edits before the independent, head-only SEO step.
// Both whole documents are pinned. An extra changed byte fails the old gate.
const drawings = require('./wave3-drawing-bindings.json');
function beforeMetadata(file, input) {
  const drawing = drawings[file];
  if (drawing && hash(input) === drawing[0]) {
    input = Buffer.from(input);
    for (const [at,size,old] of [...drawing[2]].reverse()) {
      input=Buffer.concat([input.subarray(0,at),Buffer.from(old),input.subarray(at+size)]);
    }
    assert.equal(hash(input),drawing[1],file+' before drawing revision');
  }
  const binding = changes[file];
  if (!binding || hash(input) !== binding[0]) return input;
  let html = input.toString('utf8');
  for (const [at, size, previous] of [...binding[1]].reverse()) {
    const end = html.search(/<\/head\s*>|<body\b|<main\b|<noscript\b/i);
    assert(at >= 0 && at + size <= end, file + ' SEO head boundary');
    html = html.slice(0, at) + previous + html.slice(at + size);
  }
  assert.equal(hash(html), original[file].afterSha256, file + ' complete pre-SEO document');
  return Buffer.from(html);
}
module.exports = { beforeMetadata };
