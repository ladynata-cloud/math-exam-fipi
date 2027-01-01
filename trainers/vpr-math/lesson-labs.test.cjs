'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const data = require('./data.js');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');

function lab(t) {
  const { window: w } = new JSDOM('', { runScripts: 'outside-only' });
  t.after(() => w.close());
  w.VPR_DATA = data;
  w.eval(read('learning-progress.js'));
  w.eval(read('lesson-labs.js'));
  const find = selector => w.document.querySelector(selector);
  const all = selector => Array.from(w.document.querySelectorAll(selector));
  const store = {
    learning: w.VPRLearningProgress.empty(), achievements: {}, attempts: {}, errorHistory: {}, diagnostics: {}
  };
  function open(id, route = id.split('-')[0]) {
    w.document.body.innerHTML = w.VPRLessonLabs.render(id, route, store);
    return find('[data-lesson-lab]')?.dataset.lessonLab;
  }
  function move(n) {
    const range = find('[data-lab-range]');
    if (range) {
      range.value = n;
      range.dispatchEvent(new w.Event('input', { bubbles: true }));
      assert.equal(range.valueAsNumber, n);
      assert.equal(range.getAttribute('aria-valuetext'), find('label b').textContent);
    } else {
      find(`[data-lab-value="${n}"]`).click();
      assert.equal(find('[aria-pressed=true]').dataset.labValue, String(n));
    }
    assert.doesNotMatch(find('.ll-figure').innerHTML, /NaN|undefined|Infinity/);
    return find('.ll-result').textContent;
  }
  return { w, store, open, find, all, move };
}

test('Lesson experiments use valid routes, never write attempts, reset locally and transfer to another task', t => {
  const { w, store, open, find, all, move } = lab(t);
  const topics = new Set(), models = new Set(), routes = new Set();
  for (const lesson of data.lessons) for (const route of lesson.routes) {
    const current = lesson.tasks[4].id;
    store.learning.resume[route] = { task: current };
    const before = JSON.stringify(store);
    const key = open(lesson.id, route);
    if (!key) continue;
    topics.add(lesson.id);
    models.add(key);
    routes.add(route);
    assert.equal(w.VPRLessonLabs.render(lesson.id, 'other', store), '');
    const range = find('[data-lab-range]');
    const start = find('.ll-figure').innerHTML;
    const control = range || find('[data-lab-value]');
    assert.ok(find('svg').getAttribute('aria-label'));
    assert.ok(control.getAttribute('aria-label') || control.parentNode.getAttribute('aria-label'));
    assert.equal(find('.ll-result').textContent, '');
    assert.ok(move(range ? Number(range.max) : all('[data-lab-value]').at(-1).dataset.labValue));
    assert.notEqual(find('.ll-figure').innerHTML, start);
    find('[data-lab-reset]').click();
    assert.equal(w.document.activeElement, control);
    assert.equal(find('.ll-figure').innerHTML, start);
    assert.equal(find('.ll-result').textContent, '');
    const params = new URLSearchParams(find('[data-lab-solo]').hash.slice(1));
    assert.equal(params.get('route'), route);
    assert.equal(params.get('lesson'), lesson.id);
    assert.equal(params.get('mode'), 'solo');
    assert.notEqual(params.get('task'), current);
    assert.ok(lesson.tasks.some(task => task.id === params.get('task')));
    assert.equal(JSON.stringify(store), before);
  }
  assert.equal(models.size, 14);
  assert.equal(topics.size, 38);
  assert.deepEqual(routes, new Set(data.routes.map(r => r.id)));
});

test('A used exercise becomes a repeat, never a new transfer. No model on a shared board', t => {
  const { w, open, store, find } = lab(t);
  const id = 'g8u-probability-cases';
  open(id);
  assert.match(find('[data-lab-solo]').hash, /task=g8u-probability-cases-3&/);
  for (const task of data.lessons.find(lesson => lesson.id === id).tasks) store.learning.exposed[task.id] = Date.now();
  open(id);
  assert.match(find('[data-lab-solo]').textContent, /Повторить/);
  w.VPRBoardMode = true;
  assert.equal(open(id), undefined);
});

test('Splitting the ribbon preserves two fifths. Each larger boat adds exactly one seat', t => {
  const { open, move, all } = lab(t);
  open('g5-fractions');
  for (let k = 1; k <= 4; k++) {
    assert.match(move(k), /24 см/);
    const bottom = all('svg g')[1];
    assert.equal(bottom.querySelectorAll('rect').length, 5 * k);
    assert.equal(bottom.querySelectorAll('.pine').length, 2 * k);
  }
  open('g5-logic');
  for (let n = 0; n <= 8; n++) {
    assert.equal(move(n).includes('Все поместились'), n === 5);
    assert.equal(all('svg circle').length, 16 + n);
  }
});

test('Reflections, opposites, first common multiple and combined flow agree with their diagrams', t => {
  const { open, move, all, find } = lab(t);
  open('g6-geometry');
  for (const [axis, image] of [['x', '(-4; -2)'], ['y', '(4; 2)'], ['origin', '(4; -2)']]) {
    assert.ok(move(axis).includes(image));
    assert.equal(all('.corner').length, Number(axis !== 'origin'));
  }
  open('g6-coordinates');
  for (let x = -5; x <= 5; x++) {
    move(x);
    const [a, b] = all('svg circle').map(c => Number(c.getAttribute('cx')));
    assert.equal((a + b) / 2, 154);
    assert.equal(Math.abs(a - b), 48 * Math.abs(x));
  }
  open('g6-divisibility');
  for (const [n, lcm] of [[3, 12], [5, 20], [7, 28], [10, 20]]) {
    assert.ok(move(n).includes('— ' + lcm + '.'));
    assert.equal(all('svg .point').length, 2);
    assert.equal(find('.point').getAttribute('cx'), String(14 + 10 * lcm));
  }
  open('g6-motion');
  for (const rate of [1, 2, 6, 8, 11]) {
    move(rate);
    assert.equal((all('svg rect.pine').length - 1) * (rate + 4), 60);
  }
});

test('Equal sides preserve base angles, removed areas reassemble, union counts avoid duplicates', t => {
  const { open, move, all } = lab(t);
  open('g7u-geometry-proof');
  for (let n = 50; n <= 120; n += 10) {
    move(n);
    const [apex, left, right] = all('svg text').map(el => parseInt(el.textContent, 10));
    assert.equal(left, right);
    assert.equal(apex + left + right, 180);
    assert.equal(all('.corner').length, n === 90 ? 2 : 1);
  }
  open('g7u-polynomials');
  for (let n = 1; n <= 5; n++) {
    assert.ok(move(n).includes(`${8 - n} × ${8 + n} = ${64 - n ** 2}`));
    const area = rect => Number(rect.getAttribute('height')) * Number(rect.getAttribute('width'));
    const [a, b, c, d] = all('rect:not(.outline)').map(area);
    assert.equal(a + b, c + d);
    assert.equal(a + b, 121 * (64 - n * n));
  }
  open('g7u-counting');
  for (let both = 0; both <= 5; both++) {
    move(both);
    const [a, overlap, b] = all('.large').map(el => Number(el.textContent));
    assert.equal(a + overlap, 5);
    assert.equal(b + overlap, 6);
    assert.equal(12 - a - b - overlap, 1 + both);
  }
});

test('Squares, tangent, excluded point and drawing without replacement include exceptional cases', t => {
  const { open, move, all, find } = lab(t);
  open('g8-roots');
  for (let area = 9; area <= 25; area++) {
    move(area);
    const side = Number(find('svg rect').getAttribute('width')) / 19;
    assert.ok(Math.abs(side ** 2 - area) < 1e-10);
  }
  open('g8-quadratics');
  for (let m = 0; m <= 5; m++) {
    move(m);
    const points = all('.point');
    assert.equal(points.length, m === 0 ? 0 : m === 1 ? 1 : 2);
    for (const pt of points) {
      const x = (Number(pt.getAttribute('cx')) - 123) / 24;
      assert.ok(Math.abs((x - 1) ** 2 + 1 - m) < 1e-10);
    }
  }
  open('g8u-rational-equations');
  for (let m = -1; m <= 5; m++) {
    assert.equal(move(m).includes('Решений нет'), m === 2);
    assert.equal(all('.point').length, m === 2 ? 0 : 1);
    assert.equal(all('.empty').length, 1);
  }
  open('g8u-probability-cases');
  for (const [rule, total] of [['remove', 12], ['replace', 16]]) {
    move(rule);
    assert.equal(all('svg rect').length, total);
    assert.equal(all('svg .sun').length, 8);
  }
});

test('A cube slice deduplicates vertices and becomes a regular hexagon only at the midpoint', t => {
  const { open, move, all } = lab(t);
  open('g10-stereometry');
  for (let position = 1; position < 12; position++) {
    move(position);
    const expected = position > 4 && position < 8 ? 6 : 3;
    const [projected, face] = all('.slice').map(shape => shape.getAttribute('d').slice(1, -1).split('L'));
    assert.equal(new Set(projected).size, expected);
    assert.equal(face.length, expected);
    const lengths = face.map((p, i) => {
      const [x, y] = p.split(',');
      const [u, v] = face[(i + 1) % expected].split(',');
      return Math.hypot(x - u, y - v);
    });
    assert.equal(Math.max(...lengths) - Math.min(...lengths) < 1e-8, expected === 3 || position === 6);
  }
});

test('The live lesson preserves its draft and opens a fresh solo problem on the chosen track', async t => {
  const html = read('index.html');
  const scripts = Array.from(html.matchAll(/<script src="\.\/([\w.-]+\.js)\?/g), match => read(match[1]));
  function lesson(query) {
    const { window: w } = new JSDOM(html, {
      url: 'https://mathexam.space/trainers/vpr-math/index.html?route=g7u&lesson=g7-angles' + query,
      runScripts: 'outside-only'
    });
    t.after(() => w.close());
    w.scrollTo = w.HTMLElement.prototype.scrollIntoView = () => {};
    for (const script of scripts) w.eval(script);
    return w;
  }
  assert.equal(lesson('&board=1').document.querySelector('[data-lesson-lab]'), null);
  const w = lesson('&mode=learn&task=g7-angles-3');
  const find = selector => w.document.querySelector(selector);
  const answer = find('[data-answer]');
  answer.value = '47';
  answer.dispatchEvent(new w.Event('input', { bubbles: true }));
  const before = w.VPRApp.snapshot();
  find('.vpr-lesson-lab summary').click();
  find('.ll-panel h3').textContent = 'А если угол при вершине изменить?';
  const control = find('[data-lab-range]');
  control.value = '90';
  control.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.match(find('.ll-result').textContent, /45°/);
  assert.equal(find('[data-answer]').value, '47');
  assert.deepEqual(w.VPRApp.snapshot(), before);
  const navigated = new Promise(resolve => w.addEventListener('hashchange', resolve, { once: true }));
  find('[data-lab-solo]').click();
  await navigated;
  const view = w.VPRApp.getView();
  assert.equal(view.mode, 'solo');
  assert.equal(view.route, 'g7u');
  assert.equal(view.task, 'g7-angles-4');
  assert.equal(find('[data-lesson-lab]'), null);
  assert.equal(w.VPRApp.stats('g7u').done, 0);
});
