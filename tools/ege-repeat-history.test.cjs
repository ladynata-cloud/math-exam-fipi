'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, 'books/ege/repeat/history.js'), 'utf8'), context);
assert.deepEqual(Object.keys(context), ['MERepeatHistory']);

const read = (level, storage) => JSON.parse(JSON.stringify(context.MERepeatHistory(level, storage)));
function history(level, saved) {
  return read(level, {getItem: key => JSON.stringify(saved[key] ?? null)});
}
const expected = (n, source, help = true, independent = false) => ({n, help, independent, source});
const course = 'Уроки курса', book = 'Практика в книге', first = 'Первый шаг самостоятельно';
const pathKey = 'mathexam.ege-baza.path.v1', startKey = 'mathexam.profileStart2027.v1';
const part = id => 'mathExam.profile.partTwo.v1.' + id;
const practice = (level, n, bank = 1) => 'mathExam:book:practice:' + bank + ':' + level + ':' + n;
const lesson = () => ({seed: 11, stage: 3, step: 0, help: false, attempted: false,
  independent: 0, guided: 0, draft: '', note: '', checks: []});
const base = lessons => ({version: 1, serial: 12, lessons, runs: [], seen: {}, active: null});
const unlocked = () => ({...lesson(), independent: 1, checks: [{seed: 10, correct: true, independent: true}]});
const start = (id, task) => ({version: 1, sessions: {}, seen: {[task]: 1},
  records: {[id]: {guided: [], independent: [task], attempts: 1}}});
const task = taskId => ({version: 1, taskId, drafts: {steps: [], final: [], proof: 'личная запись'},
  attempts: [], hints: [], solvedSteps: [], proofChecks: [], completed: false, independent: false,
  solution: false, helped: false, solutionSteps: 0, attemptCount: 0, wrong: 0, updatedAt: 0});
const answer = {kind: 'final', helped: false, correct: true, answers: ['1'], id: '1', at: 1710000000000};
const passed = taskId => ({...task(taskId), attempts: [answer], attemptCount: 1, completed: true, independent: true});

test('only explicit reads, no cross-level reads or drafts in the result', () => {
  const keys = [], prohibited = [];
  const probe = new Proxy({getItem(key) {
    keys.push(key);
    if (key === startKey) throw Error('denied');
    if (key === part('p2-18-altitude-1')) return '{broken';
    return key === part('p2-18-altitude-4') ? JSON.stringify(passed('p2-18-altitude-4')) : null;
  }}, {
    get(obj, k) { if (k !== 'getItem') prohibited.push(k); return obj[k]; },
    set() {prohibited.push('set'); return false;},
    ownKeys() {prohibited.push('scan'); return [];},
    deleteProperty() {prohibited.push('delete'); return false;}
  });
  assert.deepEqual(read('invalid', probe), []);
  assert.deepEqual(keys, []);
  assert.deepEqual(read('profile', probe), [expected(17, 'Вторая часть', false, true)]);
  assert.equal(keys.length, new Set(keys).size);
  assert.ok(keys.every(k => !/baza|:base:|\.last|classroom/.test(k)));
  keys.length = 0;
  assert.deepEqual(read('base', probe), []);
  assert.ok(keys.every(k => !/profile|mx\.|\.separate|managed/.test(k)));
  assert.deepEqual(prohibited, []);
  assert.deepEqual(read('base', null), []);
  assert.deepEqual(read('profile', {get getItem(){throw Error('blocked');}}), []);
  for (const junk of ['null', 'true', '[]', '42', '{}', '{"version":2,"help":true,"results":"s"}']) {
    assert.deepEqual(read('profile', {getItem: () => junk}), []);
    assert.deepEqual(read('base', {getItem: () => junk}), []);
  }
});

test('books retain assisted and new work separately across banks, paper checks and early repeats', () => {
  const blank = {step: 0, correct: false, hints: false, retry: false, shown: false,
    due: 0, record: ['', '', ''], input: '42', paper: ''};
  const yes = 'без подсказки', no = 'после исправления';
  const intro = {...blank, correct: true, record: [yes, '', '']};
  const fresh = {...intro, step: 1, record: [yes, yes, '']};
  const check = {...fresh, due: 100, paper: 'yes', record: [yes, yes + ' · запись сверена', '']};
  const repeat = {...check, step: 2, paper: '', early: true, record: [no, no + ' · запись сверена', '']};
  assert.deepEqual(history('base', {
    [practice('base', 1)]: blank, [practice('base', 2)]: intro,
    [practice('base', 3)]: {...blank, retry: true}, [practice('base', 3, 2)]: fresh,
    [practice('base', 6)]: repeat,
    [practice('base', 7)]: {...repeat, prior: true, early: false, record: [no, no + ' · запись сверена', yes + ' · знакомая задача']},
    [practice('base', 8)]: {...repeat, early: false, record: [no, no + ' · запись сверена', yes]},
    [practice('base', 9)]: {...fresh, record: [yes, yes + ' <script>', '']},
    [practice('base', 21, 2)]: {...blank, hints: true},
    [practice('base', 22)]: check
  }), [expected(3, book, true, true), expected(6, book), expected(7, book), expected(8, book, true, true), expected(21, book)]);
  assert.deepEqual(history('profile', {
    [practice('profile', 12, 2)]: fresh, [practice('profile', 13)]: fresh,
    [practice('profile', 14)]: {...fresh, paper: 'no', due: 100, record: [yes, yes + ' · доработать запись', '']},
    [practice('profile', 19, 2)]: check
  }), [expected(12, book, false, true), expected(14, book), expected(19, book, false, true)]);
});

test('base experiments exclude opening, drafts, repeated conditions and unsupported modes', () => {
  const key = 'mathexam.ege-baza.experiments.v1.';
  const a = {guided: true, repeated: false, slider: 2, draft: '3', current: 0, misses: 0};
  const b = {...a, guided: false, current: 1, draft: ''};
  const source = 'Наглядные опыты';
  assert.deepEqual(history('base', {
    [key+'1.0']: a, [key+'1.1']: {...b, repeated: true}, [key+'1.2']: {...b, current: 0, draft: '1'},
    [key+'2.1']: b, [key+'3.2']: {...b, misses: 1}, [key+'5.1']: {...b, misses: '1'},
    [key+'6.0']: {...a, current: 4}, [key+'6.1']: b, [key+'6.2']: b,
    [key+'7.2']: a, [key+'11.1']: {...b, current: 2}, [key+'15.0']: b,
    [key+'20.3']: b, [key+'21.2']: b
  }), [expected(3, source), expected(6, source, true, true), expected(7, source), expected(21, source, false, true)]);
});

test('path uses submitted work, recognizes packed №21, skips bare QR help and familiar runs', () => {
  const s = base({
    round: {...lesson(), help: true, draft: '5'},
    data: {...lesson(), help: true, taskFirst: {version: 1, seed: 11, mistakes: 1, stepFeedback: ''}},
    box: {...unlocked(), help: true, attempted: true},
    'practice-change': {...lesson(), checks: [{seed: 10, correct: true, independent: false}]},
    'practice-sets': {...unlocked(), independent: '2'}, unknown: unlocked()
  });
  s.task21Practice = {'practice-vase-order': unlocked(), round: unlocked()};
  const ids = ['round', 'units', 'data', 'formulas', 'probability', 'choice', ...Array(15).fill('')];
  const run = {i: 5, kind: 'diagnostic', assisted: false, interrupted: true, start: 1, finished: 2, seed: 10, ids,
    answers: ids.map((id, i) => ({id, seed: 10 + i, previouslySeen: i === 2, correct: i !== 1, value: i === 3 ? '' : '12', skipped: i === 4}))};
  s.runs.push(run);
  s.active = {...run, kind: 'exam'};
  assert.deepEqual(history('base', {[pathKey]: s}), [expected(1, 'Диагностика', false, true), expected(2, 'Диагностика'),
    expected(3, course), expected(11, course, true, true), expected(21, course, false, true)]);
  assert.deepEqual(history('base', {[pathKey]: {...s, version: 2}}), []);
});

test('start separates familiar repeats, opening a guide, explicit hints and mistakes', () => {
  const id = 'geo-angles', t = 'geo-angles-sum', s = start(id, t);
  const guided = {taskId: t, started: '2026-01-01', wrong: false, assisted: true, done: false, familiar: false,
    registered: false, step: 0, answers: [], submissions: {taskId: t, started: '2026-01-01', version: 1, help: 'none'}};
  const get = () => history('profile', {[startKey]: s});
  s.sessions[id + ':guided'] = guided;
  assert.deepEqual(get(), []); // introductory task is ineligible for independent credit
  guided.submissions.help = 'support';
  assert.deepEqual(get(), [expected(1, course)]);
  s.sessions = {};
  s.records[id] = {independent: [], guided: [], attempts: 1, recovered: ['geo-angles-ratio']};
  s.seen['geo-angles-ratio'] = 2;
  assert.deepEqual(get(), []);
  s.records[id].mistakes = [t];
  s.records[id].independent = ['geo-angles-parallel'];
  s.seen['geo-angles-parallel'] = 1;
  assert.deepEqual(get(), [expected(1, course, true, true)]);
  assert.deepEqual(history('profile', {'mathexam.profileStart2027.extreme.v1': {results: 'sh', help: false}}),
    [expected(12, 'Практикум по экстремумам', true, true)]);
});

test('first step reads both methods and whole attempts, never a draft or blank error', () => {
  const p = {pos: 0, value: '', error: false, hint: false, shown: false, help: false,
    correct: false, done: false, attempts: 0, proof: 'черновик', paper: false, marks: [false, false]};
  const a = {mode: 0, seen: true, slice: false, paths: [p, p], whole: p};
  const b = {...a, mode: 'whole', seen: false, whole: {...p, value: '5', done: true}};
  const key = 'mx.firstPractice.1.';
  assert.deepEqual(history('profile', {
    [key+'13/0']: a, [key+'13/1']: a, [key+'14/1']: {...b, whole: {...p, error: true}},
    [key+'15/1']: {...b, whole: {...b.whole, proof: ''}}, [key+'16/1']: {...b, whole: {...b.whole, attempts: 1}},
    [key+'17/0']: {...a, paths: [{...p, help: true, hint: true}, p]}, [key+'17/1']: b,
    [key+'18/0']: {...a, mode: 1, paths: [p, {...p, help: true, shown: true}]},
    [key+'19/1']: {...b, whole: {...b.whole, proof: '', paper: true}}
  }), [expected(13, first), expected(16, first), expected(17, first, true, true), expected(18, first), expected(19, first, false, true)]);
});

test('drawings accept only independent variants and the six actual topics', () => {
  const a = {pos: 0, done: false, draft: '', bad: false, tip: false, show: false, help: false, open: false,
    answer: false, attempts: 0, x: null, text: '', marks: [false, false]};
  const b = {...a, done: true, draft: '7'};
  const key = 'mx.visualSteps.2027.1.', source = 'Разбор с рисунком';
  assert.deepEqual(history('profile', {
    [key+'13/2']: {...a, bad: true}, [key+'14/2']: {...b, attempts: 1}, [key+'15/2']: b,
    [key+'16/2']: {...a, open: true, help: true}, [key+'17/5']: b, [key+'18/0']: a,
    [key+'19/1']: {...a, tip: true, help: true}, [key+'19/5']: b
  }), [expected(14, source), expected(15, source, false, true), expected(16, source), expected(19, source, true, true)]);
});

test('second part sees hints and actual checked answers, never awards an assisted correction', () => {
  const saved = {};
  function store(id, row) {saved[part(id)] = row;}
  const guided = 'p14-circle-selection-1', finance = 'h12-two-stage-balance-1';
  const geo = 'p2-18-altitude-4', params = 'param-positive-roots-4';
  store(guided, {...task(guided), helped: true});
  store('p2-15-projection-1', passed('p2-15-projection-1'));
  store('p16-cancelled-hole-4', passed('p16-cancelled-hole-5'));
  store(finance, {...task(finance), helped: true, hints: [0]});
  store(geo, {...passed(geo), wrong: 1, attemptCount: 2, attempts: [{...answer, correct: false}, answer]});
  store(params, passed(params));
  store('numbers-extremum-1', {...task('numbers-extremum-1'), attemptCount: 1, helped: true,
    attempts: [{...answer, kind: 'step-0', helped: true}]});
  const source = 'Вторая часть';
  assert.deepEqual(history('profile', saved), [expected(16, source), expected(17, source),
    expected(18, source, false, true), expected(19, source)]);
});

// Check all whitelisted IDs against the real lesson banks in a full checkout.
// A copied standalone trainer may omit the courses.
test('2027 mappings match base, start, finance and second-part banks', {
  skip: !fs.existsSync(path.join(root, 'ege-profil/exam-map.js'))
}, () => {
  function scripts(dir, names) {
    const ctx = vm.createContext({});
    for (const file of names.split(' ')) vm.runInContext(fs.readFileSync(path.join(root, dir, file + '.js'), 'utf8'), ctx);
    return ctx;
  }
  const {EgeBazaExamMap, PathData} = scripts('ege-baza/path', 'data practice equation-practice ../exam-map');
  const {ProfileExamMap, ProfileLessons} = scripts('ege-profil/start',
    '../exam-map geometry-data stereo-data algebra-data probability-data equations-data functions-data applied-data finance-data');
  const {ProfilePartTwoLessons, ProfileFinanceWrittenLessons} = scripts('ege-profil/part-two',
    'content-algebra content-geometry content-models content-finance');
  for (const {pos, items} of EgeBazaExamMap.catalog()) for (const {id} of items) {
    const data = PathData.practice.packTask21Progress(base({[id]: unlocked()}));
    assert.deepEqual(history('base', {[pathKey]: data}), [expected(pos, course, false, true)], id);
  }
  for (const {number, source, lessonIds} of ProfileExamMap.entries) {
    if (source !== 'start') continue;
    for (const id of lessonIds) {
      const l = ProfileLessons.find(lesson => lesson.id === id);
      assert.ok(l, id);
      for (const [i, t] of l.tasks.entries()) {
        const s = start(id, t.id);
        if (i < l.tasks.length - 3) s.records[id].guided = [t.id];
        const independent = i >= l.tasks.length - 3;
        assert.deepEqual(history('profile', {[startKey]: s}), [expected(number, course, !independent, independent)], t.id);
      }
    }
  }
  for (const lesson of [...ProfilePartTwoLessons, ...ProfileFinanceWrittenLessons]) {
    const n = ProfileFinanceWrittenLessons.includes(lesson) ? 16 : ProfileExamMap.forLesson(lesson.id)?.number;
    if (!n) continue;
    for (const [i, {id}] of lesson.tasks.entries()) {
      const row = i >= 3 ? passed(id) : {...task(id), helped: true, hints: [0]};
      assert.deepEqual(history('profile', {[part(id)]: row}), [expected(n, 'Вторая часть', i < 3, i >= 3)], id);
    }
  }
});
