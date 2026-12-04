'use strict';

const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const test = require('node:test');
const {JSDOM} = require('jsdom');

const trainer = '/trainers/percent-proportion-word-problems-6.html';
const url = 'https://mathexam.space' + trainer;
const legacyKey = 'mathexam-word-percent-proportion-6-v1';
const currentKey = 'mathexam-word-percent-proportion-6-assembly-v1';
const read = path => readFileSync(join(__dirname, '..', path), 'utf8');

function open(stored = {}) {
  const audio = [];
  const dom = new JSDOM(read(trainer.slice(1)), {
    url,
    runScripts: 'dangerously',
    beforeParse(window) {
      window.HTMLElement.prototype.scrollIntoView = () => {};
      window.SpeechSynthesisUtterance = class {
        constructor(text) { this.text = text; }
      };
      window.speechSynthesis = {
        cancel() {},
        getVoices: () => [{ lang: 'ru-RU' }],
        speak: utterance => audio.push(utterance)
      };
      for (const [key, value] of Object.entries(stored)) {
        window.localStorage.setItem(key, JSON.stringify(value));
      }
    }
  });
  const $ = selector => dom.window.document.querySelector(selector);
  const $$ = selector => Array.from(dom.window.document.querySelectorAll(selector));
  return {
    dom, audio, $, $$,
    enter(selector, value) { $(selector).value = value; },
    submit() { $('#form [type=submit]').click(); },
    enterTerms(values) { values.forEach((value, i) => { $('#term-' + i).value = value; }); }
  };
}

test('the homepage and three exam courses point to the same canonical trainer', () => {
  const entrances = [
    ['index.html', '#procenty a'],
    ['trainers/oge-course/index.html', '[data-oge-foundation=percent] a'],
    ['ege-baza/index.html', 'nav a'],
    ['ege-baza/percent/index.html', 'main a'],
    ['ege-profil/index.html', '#profile-2027 a']
  ];
  for (const [path, selector] of entrances) {
    const {window} = new JSDOM(read(path));
    assert.ok(Array.from(window.document.querySelectorAll(selector)).some(a => a.getAttribute('href') === trainer), path);
    window.close();
  }
  const page = open();
  assert.equal(page.$('link[rel=canonical]').href, url);
  page.dom.window.close();
});

test('assemble the ratios and products, with a directed hint and normalized equation', () => {
  const page = open();
  const { $, $$, enter, enterTerms, submit } = page;
  assert.equal($$('nav [data-task]').length, 16);
  enter('#value', '240');
  submit();
  enter('#value', '25');
  submit();
  assert.deepEqual($$('input[id^=term-]').map(input => input.value), ['', '', '', '']);
  assert.equal($('.result-panel'), null);
  enterTerms([100, 25, 'x', 240]);
  submit();
  assert.match($('#feedback').textContent, /x — количество части/);
  enterTerms(['Х', 240, '25,0', 100]);
  submit();
  $('[data-term="0"]').click();
  $('[data-term="3"]').click();
  submit();
  assert.equal(page.audio[0].lang, 'ru-RU');
  assert.match($('.fraction-progress .red').textContent, /x/);
  $('#continue').click();
  enter('#left-product', '25 * 240');
  enter('#right-product', '100х');
  submit();
  assert.match($('.result-panel .math').textContent, /^100 · x=.*$/);
  enter('#value', '6000');
  submit();
  enter('#value', '60');
  submit();
  assert.match($('#answer').textContent, /60 книг/);
  $('[data-task="13"]').click();
  assert.match($('#prompt').textContent, /Составь пропорцию/);
  assert.equal($('#card table'), null);
  page.dom.window.close();
});

test('restore previous tables and ratio work, then save the new proportion separately', () => {
  const steps = Array(13).fill(0);
  steps[0] = 5;
  steps[1] = 1;
  steps[11] = 5;
  const old = { task: 0, steps, audio: false };
  const page = open({ [legacyKey]: old });
  const { $, dom, enterTerms, submit } = page;
  assert.match($('#prompt').textContent, /Составь пропорцию/);
  assert.match($('[data-task="11"]').className, /done/);
  enterTerms([100, 25, 240, 'x']);
  submit();
  const current = JSON.parse(dom.window.localStorage.getItem(currentKey));
  assert.deepEqual(current.steps.slice(0, 2), [3, 1]);
  assert.deepEqual(current.proportions[0], [100, 25, 240, 'x']);
  assert.equal(current.audio, false);
  assert.deepEqual(JSON.parse(dom.window.localStorage.getItem(legacyKey)), old);
  const reloaded = open({ [legacyKey]: old, [currentKey]: current });
  assert.match(reloaded.$('#prompt').textContent, /крайних/);
  assert.equal(reloaded.$('[data-term="3"]').textContent, 'x');
  reloaded.dom.window.close();
  dom.window.close();
});

test('diagnose a part mistaken for a whole without clearing the draft or giving the answer', () => {
  const { $, dom, enter, enterTerms, submit } = open();
  $('[data-task="14"]').click();
  enterTerms([100, 60, 42, 'x']);
  submit();
  assert.match($('#feedback').textContent, /42 л с 60%/);
  $('#help').click();
  assert.match($('#hint').textContent, /42 л — это 60%/);
  assert.equal($('#term-2').value, '42');
  assert.equal($('#hint table'), null);

  enterTerms([100, 60, 'х', 42]);
  submit();
  $('[data-term="0"]').click();
  $('[data-term="3"]').click();
  submit();
  $('#continue').click();
  enter('#left-product', '60х');
  enter('#right-product', '100*42');
  submit();
  enter('#value', '4200');
  submit();
  assert.match($('.result-panel .equation').textContent, /60 · x = 4200/);
  assert.equal($('.result-panel .frac'), null);
  enter('#value', '25,2');
  submit();
  assert.match($('#feedback').textContent, /Целое больше 42 л/);
  assert.doesNotMatch($('#feedback').textContent, /70/);
  assert.equal($('#value').value, '25,2');
  enter('#value', '70');
  submit();
  assert.match($('#answer').textContent, /70 л/);
  assert.ok($('.result-panel .frac'));
  dom.window.close();
});

test('reopening the help keeps a revealed table and the partial answer', () => {
  const { $, dom, enter } = open();
  $('[data-task="7"]').click();
  enter('#term-0', '100');
  $('#help').click();
  $('#hint-table').click();
  assert.equal($('#hint table').getAttribute('aria-label'), 'Данные задачи');
  $('#help').click();
  assert.ok($('#hint table'));
  assert.equal($('#term-0').value, '100');
  dom.window.close();
});
