'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const test = require('node:test');
const {lessons} = require('./content/full_data.json');

const lessonIds = [
  'g5-fractions',
  'g5-parts',
  'g5-units',
  'g5-word',
  'g6-fractions',
  'g6-percent'
];

const selected = lessons.filter(lesson => lessonIds.includes(lesson.id));

test('grade 5–6 feedback scope keeps the reviewed 36-task bank', () => {
  assert.deepEqual(selected.map(lesson => lesson.id), lessonIds);
  assert.equal(selected.reduce((total, lesson) => total + lesson.tasks.length, 0), 36);

  const answerProjection = selected.map(lesson => ({
    id: lesson.id,
    tasks: lesson.tasks.map(task => ({
      id: task.id,
      answers: task.steps.map(step => step.answer)
    }))
  }));
  const digest = crypto.createHash('sha256')
    .update(JSON.stringify(answerProjection))
    .digest('hex');

  assert.equal(digest, 'e2fb12d514407ac1a8bc34f546d57cdee6c12d603b538ed91ae692b9dca81c6c');
});

test('every selected task has an actionable misconception hint', () => {
  const action = /(слож|выч|умнож|дел|запиш|сравн|перевед|преобраз|замен|прибав|добав|возьм|вычисл|найд|сократ|продолж)/i;
  const misconception = /(если|нельзя|не |только|а не|а спраш|но |без |лишь|неверн|промежуточ|вместо)/i;

  for (const lesson of selected) {
    assert.match(lesson.theory.at(-1), /самопроверка/i, lesson.id);
    for (const task of lesson.tasks) {
      assert.ok(task.steps.some(step => action.test(step.hint) && misconception.test(step.hint)), task.id);
    }
  }
});

test('high-risk misconceptions remain explicit in the published hints', () => {
  const hints = Object.fromEntries(selected.flatMap(lesson => lesson.tasks.map(task => [
    task.id,
    task.steps.map(step => step.hint).join(' ')
  ])));

  assert.match(hints['g5-fractions-2'], /7\/18.*знаменател/i);
  assert.match(hints['g5-parts-5'], /не бери треть от первоначальных 84/i);
  assert.match(hints['g5-units-1'], /3045.*3 м = 300 см/i);
  assert.match(hints['g5-word-2'], /37.*только вторая корзина/i);
  assert.match(hints['g6-fractions-5'], /7\/12.*лишь результат в скобках/i);
  assert.match(hints['g6-percent-5'], /не бери вторые 20% от первоначальных 1000/i);
});
