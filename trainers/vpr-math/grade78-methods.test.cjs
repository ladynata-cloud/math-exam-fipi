'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const test = require('node:test');
const {lessons} = require('./content/full_data.json');

const lessonIds = [
  'g7-linear-function', 'g7-angles', 'g7-area', 'g7-triangles',
  'g8-functions',
  'g8-pythagoras', 'g8-quadrilaterals', 'g8-similarity', 'g8-circle',
  'g7u-polynomials', 'g7u-geometry-proof', 'g8u-transform',
  'g8u-geometry-chain', 'g7-process-graphs'
];

const selected = lessons.filter(lesson => lessonIds.includes(lesson.id));

test('grade 7–8 method block keeps the reviewed 84-task answer bank', () => {
  assert.deepEqual(selected.map(lesson => lesson.id), lessonIds);
  assert.equal(selected.reduce((total, lesson) => total + lesson.tasks.length, 0), 84);
  const projection = selected.map(lesson => ({
    id: lesson.id,
    tasks: lesson.tasks.map(task => ({id: task.id, answers: task.steps.map(step => step.answer)}))
  }));
  const digest = crypto.createHash('sha256').update(JSON.stringify(projection)).digest('hex');
  assert.equal(digest, '1b51cefb4064c003838753298377a6a59c7d61edfd8316124858bd8c47a073f4');
});

test('every selected lesson teaches a first-method decision', () => {
  for (const lesson of selected) {
    assert.match(lesson.theory.at(-1), /выбор способа|чтение (?:графика|чертежа)|перед вычислением/i, lesson.id);
    assert.match(lesson.theory.at(-1), /(сначала|если|проверь|назови|отметь|для)/i, lesson.id);
  }
});

test('high-risk reading and method confusions remain explicit', () => {
  const hints = Object.fromEntries(selected.flatMap(lesson => lesson.tasks.map(task => [
    task.id,
    task.steps.map(step => step.hint).join(' ')
  ])));
  assert.match(hints['g7-process-graphs-5'], /не перемещение.*весь путь/i);
  assert.match(hints['g7-linear-function-5'], /первая координата.*x.*вторая.*y/i);
  assert.match(hints['g7-area-5'], /промежутк.*между линиями/i);
  assert.match(hints['g7-triangles-5'], /EF.*BC/i);
  assert.match(hints['g8-pythagoras-3'], /гипотенуза.*сам(?:ая|ой) длинн/i);
  assert.match(hints['g8-similarity-3'], /площади.*квадрат/i);
  assert.match(hints['g8-circle-5'], /половин.*хорд/i);
  assert.match(hints['g8u-geometry-chain-3'], /площади.*квадрат коэффициента/i);
});
