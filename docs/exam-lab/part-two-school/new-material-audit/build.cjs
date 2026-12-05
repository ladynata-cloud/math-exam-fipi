'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { strip, unicode } = require('./math-text.cjs');
const repo = path.resolve(process.argv[2] || '.');
const out = path.resolve(process.argv[3] || 'corpus.json');
const base = path.join(repo, 'ege-profil/part-two');
const map = require(path.join(repo, 'ege-profil/exam-map.js'));
const items = [];
const hashes = {};
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
function source(file) {
  const bytes = fs.readFileSync(file);
  hashes[path.relative(repo, file)] = hash(bytes);
  return bytes.toString('utf8');
}
function figure(markup) {
  if (!markup) return null;
  const svg = JSDOM.fragment(markup).querySelector('svg');
  if (!svg) return strip(markup);
  const description = svg.getAttribute('aria-label') || svg.querySelector('title')?.textContent || '';
  const labels = [...new Set(Array.from(svg.querySelectorAll('title,desc,text'), node => unicode(node.textContent.trim())).filter(Boolean))];
  return [unicode(description), ...labels.filter(t => t !== unicode(description))].filter(Boolean).join('. ');
}
source(path.join(repo, 'ege-profil/exam-map.js'));
source(path.join(base, 'app.js'));
for (const family of ['algebra', 'geometry', 'models', 'finance']) {
  const file = path.join(base, 'content-' + family + '.js');
  source(file);
  for (const lesson of require(file)) {
    const number = family === 'finance' ? 16 : map.fromLegacyPartTwo(lesson.exam)?.number;
    if (!number) continue;
    const original = lesson.tasks[0];
    const task = {...original, ...globalThis.ProfileDihedralView?.(original.id)};
    const step = task.steps[0];
    const condition = task.entryCondition || task.independentFinal?.prompt || task.prompt;
    const publicInput = {condition: strip(condition), question: strip(step.prompt)};
    const visibleFigure = !task.diagramIsEntryHint && figure(task.diagram);
    if (visibleFigure) publicInput.figureDescription = visibleFigure;
    items.push({id: 'entry-' + lesson.id, number, kind: 'entry', public: publicInput,
      reference: {accepted: step.answers.map(v => String(strip(v))), explanation: strip(step.explanation)}});
  }
}
const scope = { window: {} };
vm.runInNewContext(source(path.join(base, 'transfer-practice-data.js')), scope);
for (const pair of scope.window.ProfilePartTwoTransferCards) {
  items.push({id: pair.id, number: pair.number, kind: 'pair', public: {condition: pair.question, change: pair.change},
    reference: {baseSolution: pair.baseSolution, changedSolution: pair.changedSolution, rubric: pair.rubric}});
}
// Import only the reviewed public fields. The supplement can appear later on
// the same research branch without changing any of the first 67 object IDs.
if (process.argv[4]) {
  const file = path.resolve(process.argv[4], 'ege-profil/part-two/models.js');
  hashes['ege-profil/part-two/models.js#argumentCheck'] = hash(fs.readFileSync(file));
  const { methodComparisons } = require(file);
  for (let number = 13; number <= 19; number++) {
    const item = methodComparisons[number].argumentCheck;
    assert.equal(item.records.length, 2);
    assert([0, 1].includes(item.correct));
    items.push({id: 'argument-check-' + number, number, kind: 'error-review',
      public: {condition: item.statement, records: item.records, question: item.probe},
      reference: {correctRecord: item.correct + 1, expected: item.expected, explanation: item.explanation}});
  }
}
items.sort((a,b) => a.number-b.number || a.kind.localeCompare(b.kind,'en') || a.id.localeCompare(b.id,'en'));
assert.equal(items.filter(c=>c.kind==='entry').length,39);
assert.equal(items.filter(c=>c.kind==='pair').length,28);
assert([0,7].includes(items.filter(c=>c.kind==='error-review').length));
assert.equal(new Set(items.map(c=>c.id)).size,items.length);
for (const item of items) {
  assert(item.number >= 13 && item.number <= 19 && /^[a-z0-9-]+$/.test(item.id));
  assert(item.public.condition.trim());
  assert.doesNotMatch(JSON.stringify(item), /https?:\/\/|[\w.+-]+@[\w.-]+\.[a-z]{2,}|sk-(?:proj-|[A-Za-z0-9]{16})|ghp_|Bearer |<\/?(?:svg|script|style|img|iframe)\b/i);
}
const data = {version:1, sourceCommit:cp.execFileSync('git',['-C',repo,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),sourceFiles:hashes,items};
fs.writeFileSync(out,JSON.stringify(data,null,2)+'\n');
console.log(JSON.stringify({entries:39,pairs:28,reviews:items.length-67,items:items.length,sha256:hash(fs.readFileSync(out))}));
