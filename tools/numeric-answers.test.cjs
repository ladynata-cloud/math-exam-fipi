'use strict';

const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {after, test} = require('node:test');
const {JSDOM, VirtualConsole} = require('jsdom');
const algebra = require('../ege-baza/algebra/math.js');
const exam = require('../ege-baza/path/data.js');
require('../ege-baza/path/practice.js');
const vilenkin = require('../courses/vilenkin-6-part-1/textbook-math.js');
const shestakov = require('../stereo-course/shestakov-yaschenko-10-11/assets/engine.js');
const course = require('../stereo-course/shestakov-yaschenko-10-11/data/course.json');

const plainAnswers = [
  {target: '1/2', lesson: 'sy-4-5-a1-b', cases: [
    ['1/2', true], ['2/4', true], [' 1 / 2 ', true], ['1\u00a0/\u202f2', true],
    ['0.50', true], ['0,50000', true], ['+0,5', true], ['−1/-2', true, {vilenkin: false}],
    ['.5', true, {vilenkin: false, shestakov: false}],
    [',5', true, {vilenkin: false, shestakov: false}],
    ['1/2.0', false, {shestakov: true}],
    ['0,5001', false], ['0,5000000000000001', false], ['1/3', false],
    ['1/0', false], ['0/0', false], ['1//2', false], ['1 0/2', false],
    ['0, 5', false], ['0,,5', false], ['5e-1', false], ['50%', false],
    ['(1/2)', false], ['1/2;0', false], ['0.5 м', false], ['NaN', false],
    ['Infinity', false], ['', false], ['   ', false]
  ]},
  {target: '3/2', lesson: 'sy-1-3-a3-a', cases: [
    ['3/2', true], ['6/4', true], ['+1,5000', true],
    ['1 1/2', true, {shestakov: false}],
    ['+1\u00a02 / 4', true, {shestakov: false}],
    ['0 3/2', false, {vilenkin: true}],
    ['−1 1/2', false], ['1 1/0', false], ['1 1', false], ['1+1/2', false]
  ]}
];

const shestakovFormats = [
  ['sy-2-1-b1-a', '7,20', true], ['sy-2-1-b1-a', '36/5', false],
  ['sy-1-4-b10-b', '−2/4', true], ['sy-1-4-b10-b', '−0,5', false],
  ['sy-4-3-b4-b', '1 : 14', true], ['sy-4-3-b4-b', '1/14', true],
  ['sy-4-3-b4-b', '2/28', false],
  ['sy-6-3-c2-b', '−6; 2; −2', true], ['sy-6-3-c2-b', '-6/1;2;-2', false],
  ['sy-2-4-a7-b', '(2/5)a+b', true], ['sy-2-4-a7-b', '2/5', false]
];

const selectedLessons = new Set([...plainAnswers.map(group => group.lesson),
  ...shestakovFormats.map(([lesson]) => lesson), 'sy-1-1-a10-a']);
const shestakovDom = new JSDOM('<main id="course"></main>', {url: 'https://course.test/'});
const courseApp = shestakov.createApp(shestakovDom.window.document.querySelector('#course'), {
  catalog: {...course.catalog, entries: course.catalog.entries.filter(lesson => selectedLessons.has(lesson.id))},
  lessons: course.lessons.filter(lesson => selectedLessons.has(lesson.id)),
  // Answer submission uses the course engine. Canvas rendering is covered by the course browser tests.
  math: {appendText: (node, value) => node.append(value)},
  sceneViewer: {mount: () => ({destroy() {}})}
});
after(() => { courseApp.destroy(); shestakovDom.window.close(); });

function submitShestakov(lesson, input) {
  const {document, Event} = shestakovDom.window;
  assert(courseApp.open(lesson), `Missing Shestakov exercise ${lesson}`);
  const field = document.querySelector('#final-answer');
  field.value = input;
  field.dispatchEvent(new Event('input', {bubbles: true}));
  document.querySelector('[data-final-form]').requestSubmit();
  return document.querySelector('[data-final-feedback]').textContent;
}

function shestakovAccepts(lesson, input) {
  const feedback = submitShestakov(lesson, input);
  if (feedback.startsWith('Ответ совпал с проверенным')) return true;
  assert.equal(feedback, course.lessons.find(item => item.id === lesson).answer.feedback);
  return false;
}

const courses = {
  algebra: (input, target) => algebra.equal(algebra.parse(input), algebra.parse(target)),
  vilenkin: (input, target) => vilenkin.check(input, target).ok,
  shestakov: (input, _target, lesson) => shestakovAccepts(lesson, input)
};

for (const [name, accepts] of Object.entries(courses)) {
  for (const {target, lesson, cases} of plainAnswers) {
    for (const [input, expected, exceptions] of cases) {
      test(`${name} ${JSON.stringify(input)} for ${target}`, () => {
        assert.equal(accepts(input, target, lesson), exceptions?.[name] ?? expected);
      });
    }
  }
}

test('ЕГЭ база · signed mixed numbers and exact decimal bounds', () => {
  assert.deepEqual(algebra.parse('−1  1 / 2'), {n: -3, d: 2});
  assert.deepEqual(algebra.parse('-0 1/2'), {n: -1, d: 2});
  assert.deepEqual(algebra.parse('12345678.900000'), {n: 123456789, d: 10});
  for (const input of ['0,50001', '1 3/2', '1 2/2', '1/0', '1 / 2 / 3', '1 / - 2', '0.' + '0'.repeat(31)]) {
    assert.equal(algebra.parse(input), null, input);
  }
  assert.equal(vilenkin.check('−1 1 / 2', '-3/2').ok, true);
});

test('ЕГЭ база · real practice fields allow whitespace and trailing zeros, including the reduced form rule', () => {
  const html = path.resolve(__dirname, '../ege-baza/algebra/index.html');
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => errors.push(error.message));
  const dom = new JSDOM(readFileSync(html, 'utf8'), {url: 'https://course.test/#base', runScripts: 'outside-only', virtualConsole});
  const {window} = dom;
  const find = selector => window.document.querySelector(selector);
  const click = selector => find(selector).click();
  function answer(input) {
    const field = find('#practiceInputField');
    field.value = input;
    field.dispatchEvent(new window.Event('input', {bubbles: true}));
    click('#practiceCheck');
    return find('#practiceFeedback').textContent;
  }
  try {
    for (const script of window.document.querySelectorAll('script[src]')) {
      const src = script.getAttribute('src');
      if (!src.startsWith('/')) window.eval(readFileSync(new URL(src, pathToFileURL(html)), 'utf8'));
    }
    click('[data-skill="fractions"]');
    assert.match(answer(' 5 / 6 '), /^Верно/);
    click('[data-skill="decimals"]');
    assert.match(answer('3,05000'), /^Верно/);
    click('[data-skill="divisibility"]');
    const reduction = window.AlgebraData.foundation.divisibility.tasks.findIndex(task => task.reduced);
    assert(reduction >= 0, 'missing practice task requiring reduction');
    for (let i = 0; i < reduction; i++) click('#practiceNext');
    assert.match(answer('1 / 0'), /допустимый ответ/);
    for (const input of ['18 / 24', '0,75000', '-6/-8']) {
      assert.match(answer(input), /Значение верное/, input);
      assert.equal(find('#practiceCheck').disabled, false);
    }
    assert.match(answer('3 / 4'), /^Верно/);
    assert.equal(find('#practiceCheck').disabled, true);
    assert.deepEqual(errors, []);
  } finally {
    window.close();
  }
});

test('ЕГЭ база · exam practice selections keep the digit string format', () => {
  const match = exam.task('practice-units-match', 0);
  const multi = exam.task('practice-logic-order', 0);
  assert.equal(exam.correct(match, '1234'), true);
  assert.equal(exam.correct(multi, '41'), true);
  for (const input of ['1234,0', '2468/2', '1 2 3 4', '4321']) assert.equal(exam.correct(match, input), false, input);
  for (const input of ['14.0', '28/2', '1 4', '114']) assert.equal(exam.correct(multi, input), false, input);
});

test('Виленкин · declared formats still matter', () => {
  for (const [type, target, good, wrongForm] of [
    ['integer', '2', '2', '2,0'],
    ['decimal', '0.5', '0,50', '1/2'],
    ['fraction', '1/2', '2 / 4', '0,5'],
    ['reduced-fraction', '1/2', '1 / 2', '2 / 4'],
    ['improper-fraction', '3/2', '3 / 2', '1 1/2'],
    ['mixed', '3/2', '1 2 / 4', '3/2'],
    ['reduced-mixed', '3/2', '1 1/2', '1 2/4']
  ]) {
    assert.deepEqual(vilenkin.check(good, target, type), {ok: true, format: true}, type);
    assert.equal(vilenkin.check(wrongForm, target).ok, true, `${type}: same value`);
    assert.deepEqual(vilenkin.check(wrongForm, target, type), {ok: false, format: false}, type);
  }
  assert.equal(vilenkin.check('2/6; 3/6', '2/6; 3/6', 'fixed-denominator-pair').ok, true);
  assert.equal(vilenkin.check('1/3; 1/2', '2/6; 3/6', 'fixed-denominator-pair').ok, false);
  assert.equal(vilenkin.check('3/6; 2/6', '2/6; 3/6', 'fixed-denominator-pair').ok, false);
});

test('Шестаков–Ященко · written forms, authored equivalents and manual proof', () => {
  for (const [lesson, input, expected] of shestakovFormats) {
    assert.equal(shestakovAccepts(lesson, input), expected, `${lesson}: ${input}`);
  }
  assert.match(submitShestakov('sy-1-1-a10-a', '3/2'), /нужно обсудить с учителем/);
});
