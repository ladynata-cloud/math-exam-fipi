'use strict';
const assert = require('node:assert/strict');

// The archive may declare sibling pages, but its trainer, content and runtime
// must remain byte-for-byte identical to the separate HTML.
function assertPackageParity(single, zipped, entry) {
  if (!entry.packagePages?.length) return assert.deepEqual(zipped, single);
  const routes = { [entry.sourceHtml]: entry.slug + '.html' };
  for (const page of entry.packagePages) routes[page.sourceHtml] = page.file;
  const marker = '<script id="trainer-package-pages" type="application/json">' +
    JSON.stringify(routes) + '</script>\n';
  const text = zipped.toString('utf8');
  assert.equal(text.split(marker).length, 2, 'Exactly one local route table with every manifest page');
  assert.deepEqual(Buffer.from(text.replace(marker, '')), single);
}

module.exports = { assertPackageParity };
