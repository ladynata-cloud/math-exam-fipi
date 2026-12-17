'use strict';
// The fixed-book builder and engine snapshots use the same reviewed changes.
// Only the exact fragments in their original inline script can be reversed.
const assert = require('node:assert/strict');
const pages = require('../scripts/oge-book-edition/number-input.json');
function restoreNumberInput(page, text, index) {
  for (const {script, current, original} of pages[page].changes) {
    if (index !== undefined && index !== script) continue;
    assert.equal(text.split(current).length, 2, page+' exact reviewed input fragment '+current.slice(0, 42));
    text = text.replace(current, () => original);
  }
  return text;
}
module.exports = {restoreNumberInput};
