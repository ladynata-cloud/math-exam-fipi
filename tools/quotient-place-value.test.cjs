'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const base = path.join(__dirname, '../trainers/oge-basics');
const bank = require(path.join(base, 'learning-bank.js'));
const source = file => fs.readFileSync(path.join(base, file), 'utf8');
const lessonPage = 'multiplication-division/long-division-zero-in-quotient';
const loader = new vm.Script(source('learning-loader.js'));
const scaffold = {};
vm.runInNewContext(source('learning-scaffolds.js'), scaffold);

async function standalone(id, config, fixedBook = false) {
  const location = new URL('https://mathexam.space/trainers/oge-basics/' + id + '.html');
  let ready;
  const document = {
    readyState: 'loading',
    currentScript: {src: new URL('/trainers/oge-basics/learning-loader.js', location).href},
    addEventListener(name, fn) { if (name === 'DOMContentLoaded') ready = fn; },
    createElement() { return {}; },
    head: {append() {}}
  };
  const window = {MathExamBookEdition: fixedBook};
  loader.runInNewContext({window, document, URL, URLSearchParams, location});
  assert.equal(window.MathExamRemediationManaged, false);
  window.__trainerDebug = {CONFIG:config};
  ready();
  await new Promise(resolve => setImmediate(resolve));
  return config.lessons.zero;
}

test('the standalone 201 example teaches place value without changing its question or any other row', async () => {
  const config = JSON.parse(source(lessonPage + '.html').match(/const CONFIG = (.+);\r?\n/)[1]);
  const old = structuredClone(config.lessons.zero);
  const rows = await standalone(lessonPage, config);
  assert.equal(rows.length, old.length);
  assert.match(rows[1][2], /две сотни/);
  assert.doesNotMatch(rows[1][2], /10 раз/);
  assert.match(rows[1][3], /место десятков/);
  assert.deepEqual(rows[1].slice(4), old[1].slice(4));
  assert.equal(rows[1][4].options[rows[1][4].answer], 'Получится 21');
  assert.deepEqual(rows.filter((_,i) => i !== 1), old.filter((_,i) => i !== 1));
});

for (const slug of ['zero-in-quotient', 'mixed-checkpoint', 'from-simple-to-decimals']) {
  const contentId = 'multiplication-division/long-division-' + slug;
  test('same corrected display for saved and standalone attempts in ' + slug, async () => {
    const config = bank[contentId](1).config;
    const lessons = config.lessons.zero.map(([title, short, lead, html, question]) =>
      Object.freeze({title, short, lead, html, question:Object.freeze(question)}));
    const spec = Object.freeze({contentId, lessons:Object.freeze(lessons)});
    const original = JSON.stringify(spec);
    const display = scaffold.LearningScaffolds.lesson(spec, 1);
    const rows = await standalone(contentId, structuredClone(config));
    assert.equal(display.lead, rows[1][2]);
    assert.equal(display.html, rows[1][3]);
    assert.equal(display.question, lessons[1].question);
    assert.equal(JSON.stringify(spec), original);
    assert.equal(scaffold.LearningScaffolds.lesson(spec, 0), null);
    assert.equal(scaffold.LearningScaffolds.lesson({...spec, contentId:'elsewhere'}, 1), null);
    const revised = [{...lessons[1], lead:'Уточнённое условие'}];
    assert.equal(scaffold.LearningScaffolds.lesson({contentId, lessons:revised}, 0), null);
  });
}
test('fixed books and other trainers keep their own copies', async () => {
  const config = bank[lessonPage](1).config;
  assert.deepEqual(await standalone(lessonPage, structuredClone(config), true), config.lessons.zero);
  assert.deepEqual(await standalone('other', structuredClone(config)), config.lessons.zero);
});
