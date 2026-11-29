'use strict';

const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const ids = ['place-value', 'decimal-ops', 'fraction-meaning', 'fraction-add', 'ratio', 'proportion'];
const map = require('../learning/preparation-map.js');
const sources = ['grades-56-content.js', 'route56-corridor.js', 'grades-56-engine.js', 'grades-56.js']
  .map(name => ({ name, body: readFileSync(path.join(root, 'foundations', name), 'utf8') }));

function session(storage = new Map()) {
  const sandbox = {
    LearningPreparation: map,
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: key => storage.delete(key)
    },
    addEventListener() {}, dispatchEvent() {},
    CustomEvent: class { constructor(type) { this.type = type; } }
  };
  sandbox.window = sandbox;
  const context = vm.createContext(sandbox);
  for (const {name, body} of sources) vm.runInContext(body, context, {filename:name});
  return { course: context.MathExamFoundation56, lessons: context.MathExamFoundation56Content };
}

// The browser-facing course controller, freshly initialized in every test, is
// the grading boundary. Tests send pupil input without invoking the grader.
for (const id of ids) {
  test(id + ': a corrected probe or a worked example cannot grant independent credit', () => {
    const { course, lessons } = session();
    const lesson = lessons.find(item => item.id === id);
    course.act('choose', id);
    for (const value of ['', ' ', '3/0', 'NaN', '1+1']) {
      course.act('answer', value);
      assert.notEqual(course.view().statuses[id], 'independent');
    }
    if (course.view().stage === 'probe') {
      if (course.view().canNext) course.act('next');
      else course.act('skipProbe');
    }
    assert.equal(course.view().stage, 'worked');
    if (id === 'fraction-add') {
      const step = course.view().scaffold.step;
      course.act('micro', '5');
      assert.equal(course.view().scaffold.step, step, 'an incorrect denominator leaves the model at the same step');
      for (const value of ['6','3','2']) course.act('micro', value);
      assert.equal(course.view().scaffold.done, true);
    }
    course.act('next');
    if (course.view().corridor) course.act('bounds', id === 'decimal-ops' ? {low:'3',high:'4'} : {low:'-100000',high:'100000'});
    course.act('hint');
    course.act('answer', lesson.practice.answer);
    assert.equal(course.view().canNext, true);
    course.act('next');
    if (id === 'decimal-ops') {
      assert.equal(course.view().stage, 'carry');
      for (const value of ['3', '5']) {
        course.act('warmExchange');
        course.act('warmRemainder', value);
      }
    }
    assert.equal(course.view().stage, 'transfer');
    const variant = course.view().transferIndex;
    course.act('answer', Object.keys(lesson.transfer[variant].wrong)[0]);
    assert.equal(course.view().canNext, false);
    course.act('answer', lesson.transfer[variant].answer);
    if (course.view().stage !== 'done') course.act('next');
    assert.equal(course.view().statuses[id], 'supported', 'correction counts as supported evidence');
    course.act('retry');
    assert.notEqual(course.view().transferIndex, variant, 'a second independent attempt uses a fresh prompt');
    course.act('answer', lesson.transfer[course.view().transferIndex].answer);
    if (course.view().stage !== 'done') course.act('next');
    assert.equal(course.view().statuses[id], 'independent', 'the new unassisted solution earns independent evidence');
  });
}

test('all six lessons expose actual public practice destinations', () => {
  const { course, lessons } = session();
  assert.deepEqual(Array.from(lessons, item => item.id), ids);
  for (const lesson of lessons) {
    course.act('choose', lesson.id);
    const links = course.view().practiceLinks;
    assert(links.length >= 2, lesson.id);
    assert.equal(new Set(links.map(link => link.href)).size, links.length);
    for (const link of links) {
      const url = new URL(link.href, 'https://mathexam.space/');
      assert.equal(url.origin, 'https://mathexam.space');
      assert(!url.pathname.startsWith('/learning/'), 'a public activity opens without a pupil account');
      const local = path.join(root, decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
      assert(existsSync(local), lesson.id + ': ' + link.href);
    }
  }
});

// Checked from each visible problem, in diagnostic/practice/transfer order.
// Integer ratios avoid importing the product parser or its expected answers.
const independentAnswers = {
  'place-value': [[4, 1], [5, 1], [12 * 100 + 63, 100], [7 * 1000 + 80, 1000]],
  'decimal-ops': [[150 + 24, 100], [320 + 15, 100], [580 + 142, 100], [436 + 205, 100], [785 + 136, 100], [276 + 358, 100]],
  'fraction-meaning': [[4, 2], [6 * 2, 3], [10 * 2, 5], [12 * 3, 4]],
  'fraction-add': [[3 + 2, 6], [2 + 1, 6], [4 + 3, 10], [1 + 2, 8]],
  ratio: [[15, 1 + 2], [24 * 5, 3 + 5], [100 * 4, 4 + 1], [60 * 2, 2 + 1]],
  proportion: [[80, 2], [160 * 7, 4], [60 * 5, 3], [210 * 4, 120]]
};

function ratio(input) {
  const literal = String(input).trim().replace(',', '.');
  if (/^[+-]?\d+\/[1-9]\d*$/.test(literal)) return literal.split('/').map(BigInt);
  assert.match(literal, /^[+-]?\d+(\.\d+)?$/, 'a single numerical answer is required: ' + input);
  const [whole, decimal = ''] = literal.split('.');
  return [BigInt(whole + decimal), 10n ** BigInt(decimal.length)];
}
const equal = ([a, b], [c, d]) => BigInt(a) * BigInt(d) === BigInt(b) * BigInt(c);

for (const [id, expected] of Object.entries(independentAnswers)) {
  test(id + ': every scored answer and named misconception agrees with independent arithmetic', () => {
    const { lessons } = session(), lesson = lessons.find(item => item.id === id);
    const items = [lesson.probe, lesson.practice, ...lesson.transfer];
    assert.equal(new Set(items.map(item => item.prompt)).size, expected.length, 'each prompt is a distinct task');
    for (const [index, question] of items.entries()) {
      assert(equal(ratio(question.answer), expected[index]), question.prompt);
      assert(question.hint.trim(), question.prompt + ': general hint');
      const feedback = Object.entries(question.wrong);
      assert(feedback.length, question.prompt + ': misconception feedback');
      for (const [wrong, hint] of feedback) {
        assert(!equal(ratio(wrong), expected[index]), question.prompt + ': wrong-answer key ' + wrong);
        assert(hint.trim(), question.prompt + ': feedback for ' + wrong);
      }
    }
  });
}

test('the diagnostic accepts decimal-comma and equivalent-fraction forms without rounding a near miss', () => {
  for (const [input, correct] of [['4',true], ['4,00',true], ['8/2',true], ['4.0000001',false],
    ['4/0',false], ['3 + 1',false], ['Infinity',false], ['',false]]) {
    const { course } = session();
    course.act('choose', 'place-value');
    course.act('answer', input);
    const state = course.view();
    assert.equal(state.feedback?.kind === 'correct', correct, input || '(empty)');
    assert.notEqual(state.statuses['place-value'], 'independent', 'the diagnostic only chooses the teaching path');
  }
});

test('an unreadable previous save starts a usable diagnostic and preserves unrelated keys', () => {
  const storage = new Map([['mathExamFoundations.grade56.v1','{"broken":'], ['mathExamFoundations.visits.v1','older visits']]);
  const { course } = session(storage);
  assert.equal(course.view().stage, 'probe');
  course.act('answer', '4');
  assert.equal(course.view().feedback.kind, 'correct');
  assert.equal(storage.get('mathExamFoundations.visits.v1'), 'older visits');
});

test('repeating the two used transfer tasks cannot turn supported evidence into independent evidence', () => {
  const storage = new Map();
  const {course, lessons} = session(storage);
  const lesson = lessons[0];
  course.act('answer', lesson.probe.answer);
  course.act('next');
  for (let variant = 0; variant < 2; variant++) {
    assert.equal(course.view().transferIndex, variant);
    course.act('hint');
    course.act('answer', lesson.transfer[variant].answer);
    course.act('next');
    assert.equal(course.view().statuses[lesson.id], 'supported');
    course.act('retry');
  }
  const restored = session(storage).course;
  restored.act('retry');
  restored.act('answer', lesson.transfer[1].answer);
  assert.equal(restored.view().stage, 'done');
  assert.equal(restored.view().statuses[lesson.id], 'supported');
});


test('typing in a stale tab preserves a later completed lesson and its independent result', () => {
  const storage = new Map(), first = session(storage), stale = session(storage);
  first.course.act('answer', '4');
  first.course.act('next');
  first.course.act('answer', '12,63');
  first.course.act('next');
  assert.equal(first.course.view().stage, 'done');
  stale.course.act('draft', '3');
  const restored = session(storage).course.view();
  assert.equal(restored.stage, 'done');
  assert.equal(restored.statuses['place-value'], 'independent');
});
