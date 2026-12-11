'use strict';
// Only the pinned repository script runs. Provider output is data, never JS.
const fs = require('node:fs');
const crypto = require('node:crypto');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.join(__dirname, '../../books/oge-live/42/index.html'), 'utf8');
assert.equal(crypto.createHash('sha256').update(html).digest('hex'),
  'f3729851a17d5db02137f24aed45d3d6be1eaf6f413f3aaf886280019a988069', 'entry 42 changed, revalidate audit');
const script = html.match(/<script>(.*?)<\/script>/s)[1];
const origin = 'https://mathexam.space';
const topic = '/trainers/oge-basics/percentages/';
const archive = origin + '/book/oge/2026-10-31/v2' + topic;
assert.ok(html.includes('id="practice" class="primary" href="' + topic + '"'));
assert.ok(html.includes('id="archive" class="archive" href="' + archive.slice(origin.length) + '"'));

// Predefined faults, including realistic accidental normalization via URLSearchParams.
const faults = {
  always: ['location.search||location.hash', 'true'],
  bothOnly: ['||', '&&'],
  lostQuery: ['target.search=location.search', ''],
  lostHash: ['target.hash=location.hash', ''],
  wrongLink: ['"archive"', '"practice"'],
  extraHistory: ['location.replace', 'location.assign'],
  writesProgress: ['if(', 'localStorage.clear();if('],
  deduplicate: ['location.search;', 'new URLSearchParams(Object.fromEntries(new URLSearchParams(location.search))).toString();'],
  normalize: ['location.search;', 'new URLSearchParams(location.search).toString();'],
  decodeHash: ['target.hash=location.hash', 'target.hash=decodeURIComponent(location.hash)'],
  hashAsQuery: ['target.hash=location.hash', "target.hash=location.hash.split('?')[0]"],
  stripEmpty: ['location.search;', "location.search.replace(/([?&])[^&=]+=(?=&|$)/g,'$1');"],
  emptyMarkers: ['location.search||location.hash', '/[?#]/.test(location.href)'],
};
const mutations = Object.entries(faults).map(([name, [from, to]]) => {
  const changed = script.replace(from, () => to);
  assert.notEqual(changed, script, name);
  return [name, new vm.Script(changed)];
});
function check(test, compiled) {
  const [suffix, js, expected] = test;
  const url = new URL(origin + '/b/oge26-2/42/' + suffix);
  const wanted = js && (url.search || url.hash) ? 'archive' : 'choice';
  if (expected !== wanted) return false;
  const moves = [];
  if (js) {
    const location = {href: url.href, search: url.search, hash: url.hash,
      replace: href => moves.push(href), assign: () => moves.push('assign')};
    const document = {getElementById: id => ({href: id === 'archive' ? archive : origin + topic})};
    try {
      compiled.runInNewContext({location, document, URL, URLSearchParams}, {timeout: 200});
    } catch { return false; } // storage and unknown APIs must not be accessed
  }
  return wanted === 'choice' ? moves.length === 0 :
    moves.length === 1 && moves[0] === archive + url.search + url.hash;
}
function grade(cases) {
  assert.ok(Array.isArray(cases) && cases.length > 0 && cases.length <= 16);
  const actual = new vm.Script(script);
  const killed = new Set(), passed = [], failed = [];
  for (const test of cases) {
    assert.ok(Array.isArray(test) && test.length === 3);
    const [s, js, target] = test;
    assert.ok(typeof s === 'string' && s.length <= 128 && /^(?:[?#][!-~]*)?$/.test(s));
    assert.ok(!/%(?![0-9a-fA-F]{2})/.test(s) && typeof js === 'boolean');
    assert.ok(['choice','archive'].includes(target));
    if (!check(test, actual)) { failed.push(test); continue; }
    passed.push(test);
    for (const [name, mutation] of mutations) if (!check(test, mutation)) killed.add(name);
  }
  return {passed, failed, killed: [...killed].sort(), total: mutations.length};
}
const control = [['',true,'choice'], ['?mode=old&task=7#step-2',true,'archive'],
  ['#part',true,'archive'], ['?next=https%3A%2F%2Fexample.org',true,'archive'], ['',false,'choice']];
if (require.main === module) {
  const vectors = JSON.parse(fs.readFileSync(0, 'utf8'));
  const baseline = grade(control);
  const result = grade(vectors);
  console.log(JSON.stringify({...result, baseline: baseline.killed,
    extra: result.killed.filter(k => !baseline.killed.includes(k))}));
}
module.exports = {grade, control};
