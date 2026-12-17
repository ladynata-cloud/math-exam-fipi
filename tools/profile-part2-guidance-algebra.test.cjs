'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const lessons = require('../ege-profil/part-two/content-algebra.js');
const state = require('../ege-profil/part-two/state.js');
const checker = require('../ege-profil/start/checks.js');
const {forTask} = require('../ege-profil/part-two/equation-fields.js');

const guided = lessons.flatMap(l => l.tasks.filter(task => task.steps.length));
const family = kind => guided.filter(t => t.meta.kind === kind);

test('The 72 guided conditions have short, distinct plain-text help for each actual final field', () => {
  assert.equal(guided.length, 72);
  let count = 0;
  for (const task of guided) {
    assert.equal(task.finalHints.length, task.final.length, task.id);
    assert.equal(new Set(task.finalHints).size, task.final.length, task.id);
    for (const [i, field] of task.final.entries()) {
      const hint = task.finalHints[i];
      assert.equal(typeof hint, 'string');
      assert.ok(hint.length > 20 && hint.length <= 150, task.id);
      assert.doesNotMatch(hint, /<\/?[a-z]|undefined|NaN|ответ\s*[:=]|введите|\b[abc]\b|\$\{/iu, task.id);
      count++;
      for (const value of field.answers) {
        assert.ok(state.recognize(field, String(value), checker).recognized, task.id);
        assert.ok(state.matches(field.answers, String(value), checker), task.id);
      }
    }
  }
  assert.equal(count, 164);
});

test('Guided algebra asks for signs and counts without stating those results', () => {
  for (const t of family('exponential-equation')) {
    const step = t.steps[0];
    assert.doesNotMatch(step.prompt + step.hint, />\s*0|положительн/i);
    assert.match(step.prompt, /знак сравнения и число/);
    assert.ok(state.matches(step.answers, 't > 0', checker));
    assert.ok(!state.matches(step.answers, 't >= 0', checker));
  }
  for (const t of family('trig-factor')) {
    assert.doesNotMatch(t.prompt + t.proof.criteria.join(' ') + t.steps[3].hint, /пять|5 корней/);
    assert.match(t.finalHints[0], /левый конец/);
    assert.match(t.finalHints[4], /правый конец/);
    assert.match(t.finalHints[2], /нуль синуса/);
    assert.match(t.finalHints[1], /верхней/);
    assert.match(t.finalHints[3], /нижней/);
  }
  for (const t of family('variable-log-inequality')) {
    assert.doesNotMatch(t.prompt, /Итог|открытый интервал|нет решений|луч/);
    assert.match(t.finalHints.at(-1), t.meta.result === 'empty' ? /каждом из двух/ : /основани/);
  }
  for (const t of family('radical-inequality')) {
    const [small, big] = t.steps.slice(1, 3).map(step => step.answers[0]);
    const sum = t.steps[2].hint.match(/равна ([-−]?\d+)\./);
    assert.ok(sum, t.id);
    assert.equal(checker.number(sum[1]), small + big);
    assert.ok(t.finalHints[0].includes(t.meta.strict ? '«<»' : '«≤»'));
    assert.equal(t.steps[3].answers[0], t.meta.strict ? 'нет' : 'да');
  }
});

test('Independent equation and interval inputs keep their separate prompt and marking contract', () => {
  for (const l of lessons) {
    for (const t of l.tasks.slice(3)) {
      if (l.exam === 14) {
        const independent = forTask(l, t, 'independent', true);
        assert.doesNotMatch(independent.prompt, /все пять|коэффициент|количество корней/i);
        assert.ok(independent.fields.length > 0);
        if (!t.steps.length) assert.equal(t.hints.length, 2);
      } else if (t.independentFinal) {
        const open = t.independentFinal;
        assert.doesNotMatch(open.prompt, /после сокращения|удалить|ответ в виде/);
        assert.ok(state.openAnswer(open, open.answers[0]).correct);
      }
    }
  }
});
