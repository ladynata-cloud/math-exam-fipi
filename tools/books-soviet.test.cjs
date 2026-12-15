'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const C = require('../soviet-math/course.js');
const support = require('../soviet-math/practice-support.js');

test('all 60 oral questions and follow-ups have genuine destination lessons', () => {
  const topics = C.topics.map(t => t.id);
  const lessons = new Set(['arithmetic', 'written', 'algebra', 'connections', 'fractions', 'decimals']
    .flatMap(file => require('../trainers/oge-basics/multiplication-division/arzhenikov-course-' + file + '.js').lessons.map(l => l.id)));
  assert.equal(topics.length, 60);
  assert.deepEqual(Object.keys(support.discussions).sort(), topics.sort());
  const questions = new Set();
  for (const id of topics) {
    const [next, question] = support.discussions[id];
    assert.match(question, /\?$/);
    assert(lessons.has(next), next);
    questions.add(question);
  }
  assert.equal(questions.size, 60);
});

test('current-step help is defined for every authored condition and for long division', () => {
  for (const topic of C.topics) {
    for (let n = 0; n < (C.make(topic.id, 0).division ? 200 : 12); n++) {
      const plan = C.make(topic.id, n);
      for (const [i, s] of plan.steps.entries()) {
        const at = topic.id + '/' + n + '/' + i;
        for (const v of [support.cue(plan, i), support.mistake(plan, i, '9999')]) {
          assert(v && v.length < 250, at);
          assert.doesNotMatch(v, /undefined|NaN|Infinity|\[object/, at);
        }
        assert(!C.check('???', s) && support.entryIssue(s, '???'), at);
      }
    }
  }
});

test('valid mathematical attempts, specific mistakes and unparseable drafts are distinct', () => {
  const sample = (id, i, value, expected) => {
    const plan = C.make(id, 1);
    const step = plan.steps[i];
    assert(!C.check(value, step));
    assert.equal(support.entryIssue(step, value), '');
    assert.match(support.mistake(plan, i, value), expected);
  };
  sample('percent-whole', 1, '2,7', /15% от 18/);
  sample('percent-part', 1, '1,2', /один процент/);
  sample('number-from-fraction', 1, '16', /восстановить целое/);
  sample('column-subtract', 0, '4', /поменять единицы/);
  sample('percent-part', 0, '18', /ответ на весь/);
  sample('percent-part', 1, '1800', /произведение с прошлого шага.*1800 на 100/);
  sample('percent-whole', 1, '18', /книг со сказками.*1800 на 15/);
  sample('percent-ratio', 1, '0,15', /доля.*умножь на 100/);
  sample('column-add', 0, '5', /до переноса/);
  sample('column-multiply', 1, '6', /без переноса.*2/);
  sample('divide-two', 0, '1', /останется 16.*большую/);
  sample('divide-two', 0, '3', /36.*28.*меньшую/);
  sample('divide-zero', 2, '1', /больше 1/);
  sample('fraction-add', 1, '3/6', /Значение верное.*сократи/);
  sample('fraction-add', 1, '5/0', /ноль/);
  sample('fraction-equivalent', 1, '3/5', /знаменателем 15/);
  sample('fraction-to-mixed', 1, '2 7/5', /меньше единицы/);
  sample('fraction-to-mixed', 1, '17/5', /смешанная/);
  sample('fraction-meaning', 2, '3/1', /перевёрнута/);
  sample('fraction-of-number', 1, '12', /одна доля/);
  sample('measure-time', 1, '145', /60 минут/);
  sample('decimal-multiply', 1, '360', /без запятой/);
  const natural = C.make('divide-decimal-natural', 1);
  assert.match(support.entryIssue(natural.steps[2], '4'), /запятую/);
  assert.match(support.entryIssue(natural.steps[0], '22'), /одну цифру/);
  assert.match(support.entryIssue(C.make('fraction-add', 1).steps[1], '3/'), /оба числа/);
});

test('single-unit conversions teach how to count before revealing the answer', () => {
  for (const [id, wrong, method, answer, variants] of [
    ['measure-time', '100', /12 .*5 минут/, /60/, [1, 7]],
    ['measure-length', '10', /10 дециметров.*10 сантиметров/, /100/, [3]]
  ]) {
    const checked = [];
    for (let n = 0; n < 12; n++) {
      const plan = C.make(id, n);
      if (plan.visual.major !== 1) continue;
      checked.push(n);
      const hint = support.cue(plan, 0);
      assert.match(hint, method);
      assert.doesNotMatch(hint, answer);
      assert.equal(support.mistake(plan, 0, wrong), hint);
      assert.doesNotMatch(support.mistake(plan, 0, plan.answer), answer);
      assert.match(support.cue(plan, 1), /прибавь/);
    }
    assert.deepEqual(checked, variants);
  }
});
