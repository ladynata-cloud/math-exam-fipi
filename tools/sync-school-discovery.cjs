'use strict';

// Check that the optional workshop has a complete static model and the homepage links to it.
const { readFileSync } = require('node:fs');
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
  const target = readFileSync(path.join(root, 'index.html'), 'utf8');
  locate(source, 'school-discovery/index.html');
  if (target.includes(start) || target.includes(end) || target.includes('id="toggle-strips"')) {
    throw new Error('The fraction exercise belongs in its own workshop, not on the homepage');
  }
  if (!target.includes('href="/school-discovery/"')) throw new Error('Homepage must link to the workshop');
  console.log('SCHOOL_DISCOVERY_MODEL_OK');
}

try { sync(); } catch (error) { console.error(error.message); process.exitCode = 1; }
