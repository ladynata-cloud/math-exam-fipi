'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const data = require('./data.js');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const scripts = Array.from(html.matchAll(/<script src="\.\/([\w.-]+\.js)\?/g),
  m => fs.readFileSync(path.join(__dirname, m[1]), 'utf8'));

function open(t, query) {
  const { window: w } = new JSDOM(html, {
    url: 'https://mathexam.space/trainers/vpr-math/index.html?' + query,
    runScripts: 'outside-only'
  });
  t.after(() => w.close());
  w.scrollTo = w.HTMLElement.prototype.scrollIntoView = () => {};
  for (const script of scripts) w.eval(script);
  const find = selector => w.document.querySelector(selector);
  const range = find('[data-discover-range]');
  function move(value) {
    range.value = String(value);
    range.dispatchEvent(new w.Event('input', { bubbles: true }));
    return find('.vd-insight').textContent;
  }
  return { w, find, range, move };
}

test('All seven courses open an independent task on the same route without awarding demo credit', async t => {
  for (const route of data.routes) {
    const { w, find, range, move } = open(t, 'route=' + route.id);
    const lesson = w.VPRDiscover.lesson(route.grade);
    assert.ok(route.lessonIds.includes(lesson));
    const initial = w.VPRApp.snapshot();
    const original = find('.vd-figure').innerHTML;
    assert.equal(find('.vd-insight').textContent, '');
    assert.ok(move(range.max));
    assert.notEqual(find('.vd-figure').innerHTML, original);
    find('[data-discover-reset]').click();
    assert.equal(find('.vd-figure').innerHTML, original);
    assert.equal(find('.vd-insight').textContent, '');
    assert.equal(w.document.activeElement, range);
    assert.deepEqual(w.VPRApp.snapshot(), initial);

    const navigated = new Promise(resolve => w.addEventListener('hashchange', resolve, { once: true }));
    find('[data-discover-solo]').click();
    await navigated;
    const view = w.VPRApp.getView();
    assert.equal(view.route, route.id);
    assert.equal(view.lesson, lesson);
    assert.equal(view.mode, 'solo');
    assert.equal(view.task, data.lessons.find(l => l.id === lesson).tasks.find(p => p.level === 'exam').id);
    assert.equal(find('[data-discover]'), null);
    assert.equal(w.VPRApp.stats(route.id).done, 0);
  }
});

test('No demonstration in a room. An open guided problem cannot be offered as its own transfer', t => {
  const board = open(t, 'route=g7u&board=1');
  assert.equal(board.find('[data-discover]'), null);
  const { w, find, move } = open(t, 'route=g7u&lesson=g7-data&task=g7-data-5&mode=learn');
  find('.vpr-lesson-lab summary').click();
  const answer = find('[data-answer]');
  answer.value = '37';
  answer.dispatchEvent(new w.Event('input', { bubbles: true }));
  const before = w.VPRApp.snapshot();
  move(19);
  assert.equal(find('[data-answer]').value, '37');
  assert.deepEqual(w.VPRApp.snapshot(), before);
  assert.match(find('[data-discover-solo]').hash, /task=g7-data-6&mode=solo/);
  const seen = w.VPRApp.snapshot();
  for (const task of w.VPRApp.routeLessons('g7u').find(l => l.id === 'g7-data').tasks) {
    seen.learning.exposed[task.id] = Date.now();
  }
  const repeat = w.VPRDiscover.render(7, 'g7u', seen);
  assert.match(repeat, /Повторить задачу/);
  assert.match(repeat, /task=g7-data-6/);
});

test('Doubling three dimensions multiplies volume by eight', t => {
  const { find, move } = open(t, 'route=g5');
  assert.match(move(6), /216 кубиков вместо 27/);
  assert.match(find('.vd-figure').textContent, /6 × 6 × 6 = 216/);
  assert.equal(find('.vd-figure').querySelectorAll('.vd-split').length, 3);
});

test('Successive equal changes use the new price at each step', t => {
  const { find, move } = open(t, 'route=g6');
  for (let percent = 0; percent <= 50; percent += 5) {
    move(percent);
    const amounts = [...find('.vd-figure').querySelectorAll('.vd-white')].map(n => parseInt(n.textContent, 10));
    assert.deepEqual(amounts, [400, 400 - 4 * percent, 400 - percent ** 2 / 25]);
  }
});

test('One large value changes the mean and leaves the third number alone', t => {
  const { find, move } = open(t, 'route=g7');
  for (const n of [14, 19, 24, 29]) {
    move(n);
    assert.match(find('.vd-figure').textContent, new RegExp('Среднее ' + ((36 + n) / 5) + 'Медиана 10'));
  }
});

test('Rearranging the same four triangles preserves both the outer and uncovered areas', t => {
  const { find, move, range } = open(t, 'route=g8u');
  const fold = find('[data-discover-fold]');
  for (let a = 2; a <= 5; a++) {
    const b = 7 - a;
    assert.ok(move(a).includes(`${a}² + ${b}² = ${49 - 2 * a * b}`));
    const original = find('.vd-figure').innerHTML;
    assert.equal(find('.vd-figure').querySelectorAll('.vd-corner').length, 8);
    fold.click();
    assert.equal(find('.vd-figure').querySelectorAll('.vd-large').length, 2);
    assert.equal(range.valueAsNumber, a);
    fold.click();
    assert.equal(find('.vd-figure').innerHTML, original);
  }
});

test('Circle and sine graph track the same ordinate, even as labels change', t => {
  const { find, range, move } = open(t, 'route=g10');
  for (let angle = 0; angle <= 360; angle += 45) {
    move(angle);
    const [point, graph] = find('.vd-figure').querySelectorAll('.vd-dot');
    assert.equal(point.getAttribute('cy'), graph.getAttribute('cy'));
    const height = (84 - Number(point.getAttribute('cy'))) / 50;
    assert.ok(Math.abs(height - Math.sin(angle * Math.PI / 180)) < 1e-10);
  }
  move(90);
  find('.vd-panel label span').textContent = 'Сравним высоту точки на единичной окружности с высотой волны';
  assert.equal(range.valueAsNumber, 90);
  assert.match(move(135), /sin 135° = sin 45°/);
  assert.equal(range.getAttribute('aria-valuetext'), '135°');
});
