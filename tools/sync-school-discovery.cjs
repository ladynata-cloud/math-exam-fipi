'use strict';

// Keep the homepage's static, no-JavaScript model identical to the workshop.
const { readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const start = '<!-- school-discovery:model-start -->';
const end = '<!-- school-discovery:model-end -->';

function locate(html, name) {
  const first = html.indexOf(start), last = html.indexOf(end);
  if (first < 0 || last < first || html.indexOf(start, first + 1) !== -1 || html.indexOf(end, last + 1) !== -1) {
    throw new Error('Expected one ordered pair of model markers in ' + name);
  }
  const from = first + start.length;
  if (!html.slice(from, last).trim()) throw new Error('Empty model in ' + name);
  return { from, to: last };
}

function sync() {
  const [mode = '--check', ...extra] = process.argv.slice(2);
  if (!['--check', '--write'].includes(mode) || extra.length) throw new Error('Use --check or --write');
  const source = readFileSync(path.join(root, 'school-discovery/index.html'), 'utf8');
  const targetPath = path.join(root, 'index.html'), target = readFileSync(targetPath, 'utf8');
  const a = locate(source, 'school-discovery/index.html'), b = locate(target, 'index.html');
  const expected = target.slice(0, b.from) + source.slice(a.from, a.to) + target.slice(b.to);
  if (expected !== target) {
    if (mode === '--check') throw new Error('Homepage model differs. Run node tools/sync-school-discovery.cjs --write');
    writeFileSync(targetPath, expected);
  }
  console.log('SCHOOL_DISCOVERY_MODEL_OK');
}

try { sync(); } catch (error) { console.error(error.message); process.exitCode = 1; }
