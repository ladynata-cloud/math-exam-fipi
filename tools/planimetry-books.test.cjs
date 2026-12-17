'use strict';
// node tools/planimetry-books.test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
let lessons = 0, answerChecks = 0, logicQuestions = new Set();

for (const author of ['merzlyak', 'pogorelov']) {
  const dir = path.join(__dirname, '..', 'geometry-' + author);
  const { units } = JSON.parse(fs.readFileSync(path.join(dir, 'data/course.json'), 'utf8'));
  const ctx = {};
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const name of ['tasks', 'extra-tasks', 'store']) {
    const filename = path.join(dir, 'assets', name + '.js');
    vm.runInContext(fs.readFileSync(filename, 'utf8'), ctx, {filename});
  }
  const {GeoTasks: T, GeoStore: S} = ctx;
  const logicUnits = units.filter(u => u.calc === 'logic');
  assert.equal(logicUnits.length, author === 'merzlyak' ? 3 : 5);
  for (const u of units) {
    lessons++;
    const start = T.initialSeed(u.id, 1), answers = new Set();
    for (let offset = 0; offset < 140; offset++) {
      const t = T.task(u.calc, start + offset);
      answers.add(JSON.stringify(t.answer));
      assert.ok(t.question && t.steps.length >= 1, u.id);
      [t, ...t.steps].forEach((item, i) => {
        const step = i ? i - 1 : null;
        for (const value of [item.answer, ...(item.accepted || [])]) {
          assert.equal(T.checkTask(t, T.format(value), step).status, 'correct', u.id + ' ' + item.question);
          answerChecks++;
        }
        if (typeof item.answer === 'number') {
          for (const invalid of ['3/', '1/0', 'sqrt(-1)', '(', '1;2']) {
            assert.equal(T.checkTask(t, invalid, step).status, 'format', u.id + ' ' + invalid);
          }
        }
      });
    }
    if (['logic','movement','dot','parallel','similarity-signs'].includes(u.calc)) {
      assert.ok(answers.size >= 2, u.id + ' must require inspecting the data');
    }
    if (u.calc !== 'logic') continue;
    const old = T.task('logic', 1, true);
    assert.match(old.question, /каждый квадрат/);
    const seen = [T.fingerprint(old)];
    let last = start - 1;
    for (let n = 0; n < 4; n++) {
      const fresh = S.findFreshTask(seed => T.task('logic', seed), T.fingerprint, seen, last);
      assert.ok(fresh, u.id);
      const {task: t, seed, key} = fresh;
      assert.ok(!logicQuestions.has(t.question));
      logicQuestions.add(t.question);
      assert.notEqual(t.steps[0].question, t.question);
      assert.equal(t.steps.at(-1).answer, t.answer);
      assert.equal(T.checkTask(t, t.answer === 'да' ? 'нет' : 'да').status, 'wrong');
      assert.equal(T.practiceAdvice('logic', t, t.answer === 'да' ? 'нет' : 'да').code, 'condition');
      last = seed;
      seen.push(key);
    }
    assert.equal(S.findFreshTask(seed => T.task('logic', seed), T.fingerprint, seen, last), null);
  }

  const legacy = S.clean({stage:3, draft:'черновик', checked:true, independent:5});
  assert.equal(legacy.guidedDraft, 'черновик');
  assert.equal(S.recordAnswer(legacy, true), 'legacy');
  assert.equal(legacy.independent, 5);
  const s = S.clean({practiceEdition:2, attemptSchema:2, draft:'8', guidedDraft:'4'});
  assert.equal(S.recordAnswer(s, false), 'wrong');
  assert.equal(s.assisted, false);
  assert.equal(S.recordAnswer(s, true), 'corrected');
  assert.equal(S.recordAnswer(s, true), 'corrected');
  assert.equal(s.selfCorrected, 1);
  const helped = S.clean({...s, solved:false, assisted:false, helpRevealed:1});
  assert.equal(helped.assisted, true);
  assert.equal(S.recordAnswer(helped, true), 'helped');
  assert.equal(helped.independent, 0);
  const t = T.task('area-triangle', 2);
  assert.equal(T.practiceAdvice('area-triangle', t, String(2*t.answer)).code, 'triangle-area-half');
  assert.equal(T.practiceAdvice('area-triangle', t, String(t.answer)), null);
  const trig = T.task(author === 'merzlyak' ? 'trig' : 'acute-sine', 0);
  const code = value => T.practiceAdvice(author === 'merzlyak' ? 'trig' : 'acute-sine', trig, String(value)).code;
  assert.equal(code(1/trig.answer), 'inverted-ratio');
  assert.equal(code(trig.steps[0].answer), 'length-vs-ratio');
  assert.equal(code(Math.sqrt(1-trig.answer**2)), 'other-leg');
}
assert.equal(lessons, 172);
assert.equal(logicQuestions.size, 32);
console.log('PLANIMETRY_BOOKS_OK', {lessons, answerChecks, distinctLogicQuestions: logicQuestions.size});
