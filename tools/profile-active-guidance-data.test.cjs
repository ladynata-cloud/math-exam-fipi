'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const exam = require('../ege-profil/exam-map.js');
const lessons = [...require('../ege-profil/start/probability-data.js'), ...require('../ege-profil/start/functions-data.js')];
const core = exam.entries.filter(e => [4, 5, 8, 11, 12].includes(e.number)).flatMap(e => e.lessonIds);
const tasks = core.flatMap(id => lessons.find(l => l.id === id).tasks);
function ofKind(kind) {
  const found = tasks.filter(t => t.meta.kind === kind);
  assert(found.length, 'Expected tasks for ' + kind);
  return found;
}
const fmt = x => String(x).replace('-', '−').replace('.', ',');

test('Core probability and graph prompts have short, distinct help for every step', () => {
  assert(tasks.length >= 90);
  for (const t of tasks) {
    const hints = t.steps.map(step => step.hint);
    assert.equal(new Set(hints).size, hints.length, t.id);
    for (const hint of hints) {
      assert(hint.trim().length > 12 && hint.length <= 155, t.id);
      assert.doesNotMatch(hint, /undefined|NaN|Infinity|\$\{|Ответ:|Так же для второго|Она уже дана/u, t.id);
    }
  }
});

test('Counting, conditional probability and exact hit count use the right sample space', () => {
  for (const { steps, id } of ofKind('classical')) {
    assert.match(steps[0].hint, /красные.*синие/u, id);
    assert.match(steps[1].hint, /«красных»/u, id);
    assert.match(steps[2].hint, /красных.*всех жетонов/u, id);
  }
  for (const { steps, id } of ofKind('afterdraw')) {
    assert.match(steps[1].hint, /красный/u, id);
    assert.match(steps[2].hint, /оставшимся.*числителе.*шага 2.*знаменателе.*шага 1/u, id);
  }
  for (const { steps, meta: m, id } of ofKind('bernoulli')) {
    const guide = steps[2].hint;
    assert.doesNotMatch(guide, /[ПМ]{3,}|\d/u, id);
    assert.match(guide, m.hits === 1 ? /единственное попадание/u :
      m.trials - m.hits === 1 ? /единственный промах/u : /пары мест.*не повторялись/u, id);
  }
  for (const { steps, meta: m, id } of ofKind('full')) {
    assert(steps[1].hint.includes(fmt(m.rejectBad)), id);
    assert(steps[2].hint.includes(fmt(m.rejectGood)), id);
    assert.match(steps[3].hint, /Сложи.*2 и 3/u, id);
  }
});

test('The slope of f and the sign of f′ require different actions', () => {
  for (const { steps, id } of ofKind('graph-negative-count')) {
    assert.match(steps[0].hint, /наклон.*левее нуля.*вниз/u, id);
    assert.match(steps[1].hint, /x ≥ 0.*вниз.*горизонтальной/u, id);
    assert.doesNotMatch(steps.map(s => s.hint).join(' '), /выше оси|ниже оси/u, id);
  }
  for (const { steps, meta: m, id } of ofKind('derivative-sign')) {
    assert.match(steps[2].hint, m.target === 'minimum' ? /ниже оси x.*выше/u : /выше оси x.*ниже/u, id);
  }
  for (const { steps, id } of ofKind('derivative-touch')) {
    assert.match(steps[1].hint, /до касания и после/u, id);
    assert.doesNotMatch(steps[1].hint, /знак не меняет|нет|одинаковые знаки/u, id);
  }
});

test('The interval and function values drive the choice of extremum', () => {
  for (const { meta: m, steps, id } of ofKind('extreme-cubic')) {
    assert.doesNotMatch(steps[0].hint, /Корни:|±|внутри.*только/u, id);
    assert(steps[0].hint.includes('квадратом ' + fmt(m.a ** 2)), id);
    assert(steps[0].hint.includes('[' + fmt(m.left) + '; ' + fmt(m.right) + ']'), id);
    assert.match(steps.at(-1).hint, m.target === 'min' ? /левее/u : /правее/u, id);
  }
  for (const { meta: m, steps, id } of ofKind('extreme-quadratic')) {
    assert.equal(steps.at(-1).hint.includes('вершине'), m.left < m.h && m.h < m.right, id);
  }
});

test('A logarithm asks for an exponent and a negative exponent needs a reciprocal', () => {
  for (const { steps, id, meta: m } of ofKind('logarithm-value')) {
    assert(steps[2].hint.includes('умножай на ' + fmt(m.base)), id);
    assert(steps[2].hint.includes('получишь ' + fmt(m.target)), id);
  }
  for (const { steps, id, meta: m } of ofKind('exponential-value')) {
    assert.equal(steps[1].hint.includes('обратным'), m.target < 0, id);
  }
});
