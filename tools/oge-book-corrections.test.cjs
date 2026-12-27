'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const {litresBankEdits, restoreLitresBank, corrections, fractionMeaningCorrections, restoreHistoricalBytes} = require('./oge-book-corrections.cjs');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const sha = text => createHash('sha256').update(text).digest('hex');
const negativeFile = 'trainers/oge-basics/negative-number-line.html';
const percentFile = 'trainers/oge-basics/percentages/percent-change.html';
const bankFile = 'trainers/oge-basics/learning-bank.js';
const bank = require('../trainers/oge-basics/learning-bank.js');
const functionSource = (file, name) => {
  const matches = [...read(file).matchAll(new RegExp('function ' + name + '\\(\\)\\{[\\s\\S]*?\\n\\}', 'g'))];
  assert.equal(matches.length, 1, file + ': one complete ' + name + ' function');
  return matches[0][0];
};
function evaluate(source, name, random, extras = {}) {
  const math = Object.create(Math); math.random = random;
  return vm.runInNewContext(source + ';' + name + '()', {Math:math, ...extras}, {timeout:1000});
}
function seeded(seed) {
  let n = seed >>> 0;
  return () => {n = (Math.imul(1664525, n) + 1013904223) >>> 0; return n / 4294967296;};
}
function assertComparison(task) {
  assert.equal(task.kind, 'choice');
  const values = task.options.map(option => Number(option.html));
  assert(values.every(Number.isInteger));
  assert.equal(new Set(values).size, 2, 'a greater-number question must offer two different numbers');
  assert.equal(Number(task.options.find(option => option.id === task.answer).html), Math.max(...values));
  assert.match(task.prompt, /Какое число больше/);
}

test('negative comparison has distinct choices for every input pair and the reported seed 21', () => {
  const source = functionSource(negativeFile, 'makePracticeTask');
  const seed21 = evaluate(source, 'makePracticeTask', seeded(21));
  assertComparison(seed21);
  assert.equal(Number(seed21.options[0].html), -6, 'same first number as the reproduced UI failure');
  for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) {
    const replacement = a === 9 ? -9 : a + 1;
    const stream = [0, (a + 9 + .1) / 19, (b + 9 + .1) / 19, (replacement + 9 + .1) / 19];
    const task = evaluate(source, 'makePracticeTask', () => {
      assert(stream.length, 'comparison must terminate after a different number is drawn');
      return stream.shift();
    });
    assertComparison(task);
    assert.equal(Number(task.options[0].html), a);
    assert.equal(Number(task.options[1].html), a === b ? replacement : b);
  }
  let comparisons = 0;
  for (let seed = 0; seed < 1000; seed++) {
    const task = bank['negative-number-line']((seed * 2654435761) >>> 0).task;
    if (task.skill === 'compare') {assertComparison(task); comparisons++;}
  }
  assert(comparisons > 100, 'the generated remediation bank also exercises comparisons');
});

test('every listed percentage increase/decrease has a true worked equation', () => {
  const source = functionSource(percentFile, 'taskMeaning');
  const percentages = [110,115,120,125,140,150,160,180,90,85,80,75,60,45];
  for (const p of percentages) for (const back of [false,true]) {
    const task = evaluate(source, 'taskMeaning', () => back ? .25 : .75,
      {pick: () => p, r2: n => Math.round(n * 100) / 100});
    const plain = task.solution.replace(/<[^>]*>/g, '');
    assert.equal(task.answer, back ? p : Math.abs(p - 100));
    if (!back) {
      const m = plain.match(/Разница (\d+) − (\d+) = (\d+)%/);
      assert(m, plain);
      assert.equal(Number(m[1]) - Number(m[2]), Number(m[3]), plain);
      assert.equal(Number(m[3]), Math.abs(p - 100));
    } else {
      const m = plain.match(/100% ([+−]) (\d+)% = (\d+)%/);
      assert(m, plain);
      assert.equal(100 + (m[1] === '+' ? 1 : -1) * Number(m[2]), p, plain);
    }
  }
});

test('generated remediation bank remains byte-for-byte reproducible from trainer sources', () => {
  const result = execFileSync(process.execPath, ['tools/learning-remediation-bank.cjs', '--check'],
    {cwd:root, encoding:'utf8'});
  assert.match(result, /35 source trainers/);
});

test('all 23 Litres generator changes are bound to their own definition', () => {
  const live = read(bankFile);
  let count = 0;
  for (const {marker, changes} of litresBankEdits()) {
    const start = live.indexOf(marker);
    assert(start >= 0);
    for (const {before, after} of changes) {
      const offset = live.indexOf(after, start);
      assert(offset > start && offset < live.indexOf('\ndefinitions[', start + marker.length));
      for (const replacement of [before, after + after, after + '/* extra change */']) {
        const mutated = live.slice(0, offset) + replacement + live.slice(offset + after.length);
        assert.throws(() => restoreLitresBank(mutated), {name:'AssertionError'});
      }
      count++;
    }
  }
  assert.equal(count, 23);
  assert.throws(() => restoreLitresBank(live + '\n'), /reviewed live bank/);
  assert.throws(() => restoreLitresBank(restoreLitresBank(live)), {name:'AssertionError'});
});

test('preservation normalization rejects rollback, duplicates and any unrelated bank change', () => {
  const baseline = JSON.parse(read('docs/tasks/OGE_BASICS_CONTEXTUAL_ROUTES.json'));
  const source = restoreLitresBank(read(bankFile)), expected = baseline.unchangedContent[bankFile];
  const preserved = value => assert.equal(sha(restoreHistoricalBytes(bankFile, value)), expected);
  preserved(source);
  for (const {before, after} of [...Object.values(corrections), ...fractionMeaningCorrections]) {
    assert.throws(() => preserved(source.replace(after, before)), {name:'AssertionError'});
    assert.throws(() => preserved(source.replace(after, after + after)), {name:'AssertionError'});
    assert.throws(() => preserved(source.replace(after, after + '/* extra change */')), {name:'AssertionError'});
  }
  for (const mutated of [
    source.replace('data-area-rows', 'data-missing'),
    source.replace('data-area-grid', 'data-area-grid data-area-grid')
  ]) assert.throws(() => preserved(mutated), {name:'AssertionError'});
  assert.throws(() => preserved(source + '\n// unrelated edit\n'), {name:'AssertionError'});
  for (const [file, expectedSha] of Object.entries(baseline.unchangedContent)) {
    if (file === bankFile) continue;
    const input = read(file);
    const check = value => assert.equal(sha(restoreHistoricalBytes(file, value)), expectedSha, file);
    check(input);
    if (file.endsWith('/learning-contracts.js')) {
      for (const mutated of [
        input.replace("||contentId==='units-area'", ''),
        input.replace('const lesson=lessons[1];', 'const lesson=lessons[0];'),
        input + '\n// unrelated change\n'
      ]) assert.throws(() => check(mutated), {name:'AssertionError'});
    }
  }
});

test('order of operations keeps exact numeric input in the classroom and rejects malformed values', () => {
  for (let i=1;i<=240;i++) {
    const {task,answerEqual} = bank['order-of-operations'](i);
    const n = task.answer;
    assert(Number.isInteger(n));
    for (const v of [String(n),n+',00',(n*3)+' / 3']) assert(answerEqual(v,n),String(v));
    for (const v of ['0/0','1/0',n+'.0000000001','0 '+n,'',n+'abc']) assert(!answerEqual(v,n),String(v));
  }
  const {original,current} = require('../scripts/oge-book-edition/number-input.json')['trainers/oge-basics/order-of-operations.html'].changes[0];
  const source=read(bankFile);
  for (const value of [original,current+current,current.replace('BigInt','Number')])
    assert.throws(()=>restoreHistoricalBytes(bankFile,source.replace(current,()=>value)),{name:'AssertionError'});
});
