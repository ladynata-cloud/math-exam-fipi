// Read-only receipt generator. Pass the original checkout, optionally with a
// second checkout for the pending branch. Review stdout against the recorded
// seo-navigator-bindings.json. Never rebind an unreviewed lesson or script.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { enrich } from './sync-seo-metadata.mjs';

const [source, projection] = process.argv.slice(2);
assert(source, 'Usage: node tools/seo-bindings.mjs ORIGINAL_CHECKOUT [PENDING_CHECKOUT]');
const read = (dir, file) => readFileSync(join(dir, file), 'utf8');
const digest = (text) => createHash('sha256').update(text).digest('hex');
const rollout = (dir) => JSON.parse(read(dir, 'assets/assistant/page-rollout.json')).addedPages;
const original = rollout(source);
const pending = projection ? rollout(projection) : original;
const changes = {};
const listed = new Set(Array.from(read('.', 'sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g),
  match => new URL(match[1]).pathname));
for (const [file, row] of Object.entries(original)) {
  const projected = pending[file]?.afterSha256 !== row.afterSha256;
  const before = read(projected ? projection : source, file);
  assert.equal(digest(before), pending[file].afterSha256, file);
  const url = '/' + file.replace(/(^|\/)index\.html$/, '$1');
  if (!listed.has(url)) continue;
  const { html, edits } = enrich(url, before);
  assert.equal(read('.', file), projected ? read(source, file) : html, file);
  if (before === html) continue;
  const undo = [];
  let offset = 0;
  for (const { start, end, text } of edits.reverse()) {
    undo.push([start + offset, text.length, before.slice(start, end)]);
    offset += text.length - (end - start);
  }
  changes[file] = [digest(html), undo];
}
const entries = Object.entries(changes).map(([k, v]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(v));
console.log('{\n' + entries.join(',\n') + '\n}');
