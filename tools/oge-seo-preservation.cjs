'use strict';

const {createHash} = require('node:crypto');
const {readFileSync} = require('node:fs');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const fixture = readFileSync(require.resolve('./fixtures/oge-seo-descriptions.json'));
if (sha(fixture) !== '3c3fc983cb814246d75f584fda70da1f114888905faa83cc10c0511b78c2143b') {
  throw new Error('Unreviewed OGE description receipts');
}
const {pages} = JSON.parse(fixture);

// Only historical comparisons may remove this exact insertion. Keep the
// original served page for navigation, resource and live content checks.
function restoreSeoDescription(file, source) {
  if (typeof source !== 'string') return source;
  source = require('./seo-preservation.cjs').beforeMetadata(file, source).toString('utf8');
  if (!Object.hasOwn(pages, file)) return source;
  const {before, after, offset, length} = pages[file];
  const bytes = Buffer.from(source);
  if (sha(bytes) !== after || bytes.toString('utf8') !== source) return source;
  const end = offset + length;
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) ||
      offset < 0 || length <= 0 || end > bytes.length) return source;
  const head = bytes.subarray(0, offset);
  const tag = bytes.subarray(offset, end).toString('utf8');
  if (!/<\/title>\n?$/.test(head.toString('utf8')) ||
      !/^<meta name="description" content="[^"<>\r\n]+">\n?$/.test(tag)) return source;
  const prior = Buffer.concat([head, bytes.subarray(end)]);
  return sha(prior) === before ? prior.toString('utf8') : source;
}

module.exports = {restoreSeoDescription};
