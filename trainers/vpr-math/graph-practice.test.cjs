'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {lessons} = require('./data.js');
global.VPRCore = require('./core.js');
global.VPRPracticeData = require('./practice-data.js');
require('./practice.js');
const practice = global.VPRPractice;

// Exercise the public attach API with just the controls it binds. The browser
// journey additionally checks native keyboard operation and responsive layout.
function open(id, progress = {practice:{}, verified:{}}) {
  const task = lessons.flatMap(l => l.tasks).find(t => t.id === id);
  const previous = task.steps.at(-1).answer;
  const controls = {
    input: {focus() {}, select() {}}, form: {}, '#retry-message': {},
    '[data-reveal]': {}, h3: {focus() {}}
  };
  const host = {querySelector: selector => controls[selector]};
  practice.attach(host, {id, previous, progress, save() {}, format: text => text});
  return {
    html: host.innerHTML, controls, progress,
    submit(value) {
      controls.input.value = value;
      controls.input.oninput();
      controls.form.onsubmit({preventDefault() {}});
      return controls['#retry-message'].textContent;
    }
  };
}

const cases = [
  ['g5-data-1', ['Пн','Вт','Ср'], /понедельник и среду/, '30', '31', [
    ['45', /три дня/], ['33', /вторник/], ['26', /вторник/], ['7', /Сложи/]
  ]],
  ['g5-data-2', ['Хор','Оркестр','Театр'], /хоре.*оркестре/, '8', '11', [
    ['43', /вместе/], ['−11', /большего/], ['7', /театра/]
  ]],
  ['g6-data-1', ['1-й день','2-й день','3-й день'], /билетов.*последние два дня/, '52', '51', [
    ['74', /три дня/], ['60', /первые два/], ['23', /Сложи/]
  ]],
  ['g6-coordinates-4', null, /точки B.*x и y/, '3;-2', '−4;3', [
    ['3;-4', /Сначала.*x.*затем y/], ['4;3', /Проверь x/], ['-4;-3', /Проверь y/]
  ]]
];
for (const [id, labels, wording, oldAnswer, newAnswer, mistakes] of cases) {
  test(id + ' shows the new data graphically with an equivalent text alternative', () => {
    const {html} = open(id);
    const {prompt, answer} = practice.group(id);
    const question = html.match(/id="retry-question">([^<]+)<\/p>/)[1];
    assert.match(question, wording);
    assert.doesNotMatch(question, /\d/);
    assert.match(html, /aria-describedby="retry-data retry-message"/);
    const text = html.match(/<details><summary>Данные текстом<\/summary><p id="retry-data">([^<]+)<\/p><\/details>/)[1];
    assert.equal(text.replace('до точки B ', ''), prompt.slice(0, prompt.lastIndexOf('. ') + 1));
    assert.ok(html.includes('role="img" aria-label="' + text + '"'));
    assert.doesNotMatch(html, /retry-result/);

    if (labels) {
      const values = text.match(/\d+/g).map(Number);
      const bars = [...html.matchAll(/<rect [^>]*y="([^"]+)" [^>]*height="([^"]+)"/g)];
      const captions = [...html.matchAll(/<text [^>]*>([^<]+)<\/text>/g)].map(m => m[1]);
      assert.deepEqual(captions, labels.flatMap((label, i) => [String(values[i]), label]));
      assert.equal(bars.length, 3);
      for (const [i, [, y, h]] of bars.entries()) {
        assert.ok(Math.abs(+y + +h - 126) < 1e-9);
        assert.ok(Math.abs(h / values[i] - bars[0][2] / values[0]) < 1e-9);
      }
    } else {
      const [, cx, cy] = html.match(/<circle cx="(\d+)" cy="(\d+)"/);
      assert.match(html, /M17 130H231.*M144 183V3/);
      assert.match(html, /M120 10v168M144 10v168M168 10v168/);
      assert.match(html, /M24 106h192M24 130h192M24 154h192/);
      assert.deepEqual([(cx - 144) / 24, (130 - cy) / 24], answer);
    }
  });

  test(id + ' diagnoses likely errors, restores drafts and never verifies the full task', () => {
    const ui = open(id);
    assert.match(ui.submit(oldAnswer), /разобранной задаче/);
    assert.ok(ui.controls['[data-reveal]'].hidden);
    for (const [value, diagnosis] of mistakes) {
      assert.match(ui.submit(value), diagnosis);
      assert.equal(ui.progress.practice[id].correct, false);
    }
    const reopened = open(id, ui.progress);
    assert.equal(reopened.controls.input.value, mistakes.at(-1)[0]);
    assert.equal(reopened.controls['[data-reveal]'].hidden, false);
    reopened.submit(newAnswer);
    assert.equal(ui.progress.practice[id].correct, true);
    assert.deepEqual(ui.progress.verified, {});
    const done = open(id, ui.progress);
    assert.match(done.html, /retry-result/);
    assert.doesNotMatch(done.html, /<input/);

    const assisted = open(id);
    assisted.submit(oldAnswer);
    assisted.submit(oldAnswer);
    assisted.controls['[data-reveal]'].onclick();
    assert.equal(assisted.progress.practice[id].shown, true);
    assert.equal(assisted.progress.practice[id].correct, false);
    assert.deepEqual(assisted.progress.verified, {});
  });
}

test('unrelated and incompatible prompts stay usable without the drawing', () => {
  const plain = open('g6-fractions-1');
  assert.doesNotMatch(plain.html, /<svg|retry-data/);
  assert.ok(plain.html.includes(practice.group('g6-fractions-1').prompt));
  for (const [id] of cases) {
    const row = practice.group(id), original = row.prompt;
    try {
      row.prompt = 'Текстовое условие другой формы. Найди ответ.';
      const fallback = open(id);
      assert.doesNotMatch(fallback.html, /<svg|retry-data/);
      assert.ok(fallback.html.includes(row.prompt));
    } finally { row.prompt = original; }
  }
});
