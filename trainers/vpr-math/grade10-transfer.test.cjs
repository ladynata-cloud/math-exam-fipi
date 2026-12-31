'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const {lessons, routes} = require('./content/full_data.json');

const ids = routes.find(route => route.id === 'g10').lessonIds;
const selected = lessons.filter(lesson => ids.includes(lesson.id));

test('grade 10 transfer block keeps all 102 reviewed answers and IDs', () => {
  assert.equal(ids.length, 17);
  assert.deepEqual(selected.map(lesson => lesson.id), ids);
  assert.equal(selected.reduce((total, lesson) => total + lesson.tasks.length, 0), 102);
  const projection = selected.map(lesson => ({
    id: lesson.id,
    tasks: lesson.tasks.map(task => ({id: task.id, answers: task.steps.map(step => step.answer)}))
  }));
  const digest = crypto.createHash('sha256').update(JSON.stringify(projection)).digest('hex');
  assert.equal(digest, '3e155b2fcb70c6662fcacd12e04ef268bceab041bcec4650e65669b5fd1a533f');
});

test('every grade 10 lesson tells the learner how to transfer the method', () => {
  for (const lesson of selected) {
    assert.match(lesson.theory.at(-1), /перенос на новое условие/i, lesson.id);
    assert.match(lesson.theory.at(-1), /(сначала|начни|отметь|определи|проверь|назови)/i, lesson.id);
  }
});

test('high-risk paired hints require recalculation on the current data', () => {
  const hints = Object.fromEntries(selected.flatMap(lesson => lesson.tasks.map(task => [
    task.id,
    task.steps.map(step => step.hint).join(' ')
  ])));
  assert.match(hints['g10-percent-5'], /два множителя.*нов/i);
  assert.match(hints['g10-powers-5'], /модул.*−7/i);
  assert.match(hints['g10-trig-values-6'], /−120.*240/i);
  assert.match(hints['g10-rational-inequalities-5'], /до сокращения.*−3/i);
  assert.match(hints['g10-graphs-build-5'], /вершин.*−2/i);
  assert.match(hints['g10-stereometry-5'], /половин.*12/i);
  assert.match(hints['g10-conditional-4'], /без возвращения.*5.*9/i);
  assert.match(hints['g10-probability-series-6'], /один порядок.*промах/i);
});

test('the published UI keeps the fresh-condition and return-to-review controls', () => {
  const app = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
  assert.match(app, /Решить похожую задачу самому/);
  assert.match(app, /← К разбору задания /);
  assert.match(app, /'learn','btn secondary','return'/);
});
