'use strict';
// Offline: node scripts/check-angles-7.cjs [number of variants, default 100]
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const html = readFileSync(join(__dirname, '../trainers/angles-7.html'), 'utf8');
const script = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
  .map(match => match[1]).find(code => code.includes('function angleDrawing('));
assert(script, 'Missing inline trainer');
new vm.Script(script, { filename: 'angles-7.html' });
const start = script.indexOf('function angleDrawing(');
const end = script.indexOf('const storageKey', start);
assert(end > start, 'Cannot isolate the drawing and exercise generator');
const { angleDrawing, angleTopics, angleLesson } = vm.runInNewContext(
  script.slice(start, end) + '\n;({angleDrawing, angleTopics, angleLesson})'
);
const variants = Number(process.argv[2] || 100);
assert(Number.isSafeInteger(variants) && variants > 0);
const scenes = new Set();
let tasks = 0, steps = 0, drawings = 0;

// Each given angle determines a difference between line directions. Recover
// the missing difference using only marked angles and explicit parallel arrows.
// U/V = upper/lower line, L/R = left/right transversal. Never infer from looks.
const lines = { A: 'UL', B: 'VL', C: 'UR', D: 'VR' };
const sector = (id, n) => id[1] % 2 ? 180 - n : n;
function solve(scene, ref) {
  const diff = {};
  function bind([a, b], n) {
    if ((a + b) in diff) assert(diff[a + b] === n, `${ref} contradictory givens`);
    diff[a + b] = n;
    diff[b + a] = n === 0 ? 0 : -n;
  }
  if (scene.parallel) bind('UV', 0);
  for (const [id, label] of Object.entries(scene.marks)) {
    if (label !== 'x') bind(lines[id[0]], sector(id, parseInt(label, 10)));
  }
  for (const k of 'UVLR') for (const a of 'UVLR') for (const b of 'UVLR') {
    if ((a + k) in diff && (k + b) in diff) bind(a + b, diff[a + k] + diff[k + b]);
  }
  return diff;
}

const pairNames = {
  'Вертикальные': 'vertical', 'Смежные': 'adjacent', 'Соответственные': 'corresponding',
  'Накрест лежащие': 'alternate', 'Односторонние': 'same',
  'Равны соответственные': 'corresponding', 'Равны накрест лежащие': 'alternate',
  'Сумма односторонних 180°': 'same'
};
function classify(ids) {
  const [a, b] = [...ids].sort();
  if (!a || !b || a === b) return null;
  if (a[0] === b[0]) return Math.abs(a[1] - b[1]) === 2 ? 'vertical' : 'adjacent';
  if (!['AB', 'CD'].includes(a[0] + b[0])) return null;
  if (a[1] === b[1]) return 'corresponding';
  if (a[1] >= 2 && b[1] < 2) return a[1] - b[1] === 2 ? 'alternate' : 'same';
  return null;
}

function verify(t, s, i, v) {
  const ref = [t, s, i, v].join('.');
  const lesson = angleLesson(t, s, i, v);
  const { scene, given, conclusion } = lesson;
  const { left, right, tilt, marks, answer } = scene;
  const ids = Object.keys(marks);
  const vertices = { cross: 'A', pair: 'AB', double: 'ABCD' }[scene.kind];
  const valid = id => /^[A-D][0-3]$/.test(id) && vertices.includes(id[0]);
  const angles = { A: left, B: left - tilt, C: right, D: right - tilt };
  const measure = id => sector(id, angles[id[0]]);
  assert(vertices && given && conclusion && lesson.steps.length && ids.every(valid), ref);
  for (const vertex of vertices) assert(angles[vertex] > 0 && angles[vertex] < 180, ref);
  for (const id of ids) if (marks[id] !== 'x') assert.equal(marks[id], measure(id) + '°', `${ref} ${id}`);
  const diff = solve(scene, ref);
  const targets = ids.filter(id => marks[id] === 'x');
  assert(targets.length <= 1, ref);
  if (targets.length) {
    const id = targets[0], value = diff[lines[id[0]]];
    assert.equal(answer, value === undefined ? null : sector(id, value), `${ref} solvability`);
    if (answer === null) assert.equal(lesson.steps[0].answer, 'Данных недостаточно', ref);
    else {
      assert.equal(answer, measure(id), ref);
      assert.equal(lesson.steps.at(-1).answer, answer + '°', ref);
    }
  } else {
    assert.equal(diff.UV, tilt, `${ref} parallelism`);
    assert.equal(lesson.steps.at(-1).answer, tilt ? 'Прямые не параллельны' : 'Прямые параллельны', ref);
  }
  if (t === 5 && s === 3) assert(lesson.steps.length === 1 && !lesson.steps[0].options, `${ref} exam`);
  if (v === 0) scenes.add(JSON.stringify(scene));
  if (v < 2) assert.deepEqual(lesson, angleLesson(t, s, i, v), `${ref} must survive reload`);
  tasks++;
  for (const step of lesson.steps) {
    steps++;
    const { ask, hint, explain, highlight, options, answer: key } = step;
    const where = `${ref} ${ask}`;
    assert([ask, hint, explain, key].every(x => typeof x === 'string' && x.trim()), where);
    assert(highlight.length && highlight.every(valid), where);
    if (options) {
      assert(options.length >= 2 && options.length <= 4 && options.includes(key), where);
      assert.equal(new Set(options.map(x => x.trim().toLowerCase())).size, options.length, where);
    } else assert.match(key, /^\d+°$/, where);
    if (pairNames[key]) assert.equal(classify(highlight), pairNames[key], where);
    if (options?.includes('Углы равны')) {
      const [a, b] = highlight.map(measure);
      // In particular, equal angles of 45° also add up to 90°.
      const correct = options.filter(x => x === 'Углы равны' ? a === b : x === `В сумме ${a + b}°`);
      assert(correct.length === 1 && correct[0] === key, where);
    }
    for (const [, a, op, b, result] of explain.matchAll(/(\d+)° ([+−]) (\d+)° = (\d+)°/g)) {
      assert.equal(op === '+' ? +a + +b : a - b, +result, where);
    }
    for (const [, a, b, c, d] of explain.matchAll(/360° − \((\d+)° \+ (\d+)° \+ (\d+)°\) = (\d+)°/g)) {
      assert.equal(+a + +b + +c + +d, 360, where);
    }
    if (v < 2) {
      const svg = angleDrawing(scene, highlight, false);
      assert(!/NaN|undefined|Infinity/.test(svg) && svg.includes('aria-label='), where);
      for (const id of highlight) assert(svg.includes(`data-sector="${id}"`), where);
      for (const id of ids) {
        assert.match(svg, new RegExp(`data-angle-label="${id}"[^>]*>${marks[id]}</text>`), where);
        if (marks[id] === '90°') assert.match(svg, new RegExp(`data-sector="${id}" d="M[^"A]+L`), where);
      }
      drawings++;
    }
  }
}

assert.equal(angleTopics.length, 6);
for (const [t, topic] of angleTopics.entries()) {
  assert.equal(topic.series.length, 4);
  for (let s = 0; s < 4; s++) for (let i = 0; i < 5; i++) {
    for (let v = 0; v < variants; v++) verify(t, s, i, v);
  }
}
assert.equal(scenes.size, 120, 'Repeated baseline diagrams');
assert.deepEqual([0, 1, 2].map(i => angleLesson(5, 0, i).scene.answer), [80, 95, 85]);
console.log('ANGLES_7_OK', { variants, tasks, steps, drawings, baseline: scenes.size });
