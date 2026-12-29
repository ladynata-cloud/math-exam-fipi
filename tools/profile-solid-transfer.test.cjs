'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../ege-profil/rehearsal/solid-transfer.js');
const lessons = require('../ege-profil/start/stereo-data.js');
const {matches} = require('../ege-profil/rehearsal/practice.js');

// Each check starts from numbers the pupil actually sees, independently of
// the generator parameters. The final value in each array models the mistake.
const checks = {
  soCubeVolume: a => [a * a, a * a * a, a * a],
  soCubeEdge: v => {
    const a = Math.round(Math.cbrt(v));
    assert.equal(a ** 3, v);
    return [3, a, v / 3];
  },
  soCubeVolumeScale: k => [3, k * k * k, k * k],
  soCubeArea: a => [a * a, 6 * a * a, 4 * a * a],
  soCubeAreaScale: k => [2, k * k, k * k * k],
  soCubeNew: (k, v) => [3, k ** 3, v * k ** 3, k ** 3],
  soPrismVolume: (a, b, h) => [a * b / 2, a * b * h / 2, a * b * h],
  soPrismHeight: (a, b, v) => [a * b, v / a / b, v / a],
  soPrismBase: (mm, v) => [mm / 10, 10 * v / mm, v / mm],
  soPrismSide: (a, b, c, h) => {
    assert.equal(Math.hypot(a, b), c);
    const lateral = a * h + b * h + c * h;
    return [a + b + c, lateral, lateral + a * b];
  },
  soPyramidVolume: (a, h) => [a ** 2, a ** 2 * h, a ** 2 * h / 3, a ** 2 * h],
  soPyramidHeight: (a, v) => [a ** 2, 3 * v, 3 * v / a ** 2, v / a ** 2],
  soPyramidCompare: v => [3, v / 3, v],
  soPyramidBase: (v, h) => [3 * v, 3 * v / h, v / h],
  soCylinderVolume: (r, h) => [r ** 2, h * r ** 2, r * h],
  soCylinderSide: (r, h) => [2 * r, 2 * r * h, 2 * r * (h + r)],
  soCylinderArea: (r, h) => [2 * r, 2 * r * h, 2 * r ** 2, 2 * r * (h + r), 2 * r * h],
  soCylinderDiameter: (d, h) => [d / 2, d ** 2 / 4, d ** 2 * h / 4, d ** 2 * h],
  soCylinderHeight: (v, r) => [r ** 2, v / r ** 2, v / r],
  soCylinderRadius: (v, h) => [v / h, Math.sqrt(v / h), v / h],
  soConeVolume: (r, h) => [r ** 2, h * r ** 2, h * r ** 2 / 3, h * r ** 2],
  soConeHeight: (r, l) => [l * l - r * r, Math.sqrt(l * l - r * r), l * l - r * r],
  soConeSide: (d, l) => [d / 2, d * l / 2, d * (2 * l + d) / 4],
  soConeSlant: (r, h) => [r * r + h * h, Math.hypot(r, h), r * r + h * h],
  soConeArea: (d, l) => [d / 2, d * l / 2, d * d / 4, d * (d + 2 * l) / 4, d * l / 2],
  soSphereArea: r => [r * r, (2 * r) ** 2, r * r],
  soSphereVolume: r => [r ** 3, 4 * r * r * r / 3, 4 * r * r],
  soSphereRadius: s => [s / 4, Math.sqrt(s) / 2, Math.sqrt(s)],
  soSphereDiameter: d => [d / 2, d * d / 4, d * d, d * d / 4],
  soSphereScale: k => [3, k ** 3, k ** 2],
  soCut: (a, b, h, cut) => {
    if (cut === undefined) {
      cut = b;
      b = h = a;
    }
    assert(cut < Math.min(a, b, h));
    return [a * b * h, cut ** 3, a * b * h - cut ** 3, (a - cut) * (b - cut) * (h - cut)];
  },
  soTube: (outer, inner, h) => {
    assert(outer > inner);
    const area = (outer + inner) * (outer - inner);
    return [outer ** 2, area, h * area, h * (outer - inner) ** 2];
  },
  soJoin: (h, k, r) => [h * r * r, k * r * r / 3, (h + k / 3) * r * r, (h + k) * r * r]
};

const kinds = {
  'cube-volume': 'soCubeVolume', 'cube-edge': 'soCubeEdge', 'cube-surface': 'soCubeArea',
  'surface-scale': 'soCubeAreaScale', 'scaled-volume': 'soCubeNew',
  'triangular-prism-volume': 'soPrismVolume', 'prism-height': 'soPrismHeight',
  'prism-area': 'soPrismBase', 'prism-lateral': 'soPrismSide',
  'square-pyramid-volume': 'soPyramidVolume', 'square-pyramid-height': 'soPyramidHeight',
  'pyramid-from-prism': 'soPyramidCompare', 'pyramid-height': 'soPyramidHeight', 'pyramid-area': 'soPyramidBase',
  'cylinder-volume-coefficient': 'soCylinderVolume', 'cylinder-lateral-coefficient': 'soCylinderSide',
  'cylinder-surface-coefficient': 'soCylinderArea', 'cylinder-diameter-volume': 'soCylinderDiameter',
  'cylinder-height': 'soCylinderHeight', 'cylinder-radius': 'soCylinderRadius',
  'cone-volume-coefficient': 'soConeVolume', 'cone-height-from-slant': 'soConeHeight',
  'cone-lateral-coefficient': 'soConeSide', 'cone-slant': 'soConeSlant', 'cone-surface-coefficient': 'soConeArea',
  'sphere-area-coefficient': 'soSphereArea', 'sphere-volume-coefficient': 'soSphereVolume',
  'sphere-radius-from-area': 'soSphereRadius', 'sphere-diameter-area': 'soSphereDiameter',
  'box-minus-cube': 'soCut', 'tube-coefficient': 'soTube', 'cylinder-plus-cone': 'soJoin'
};

test('№3 · у конуса одно основание, а ошибочные способы расчёта объёма дают другие числа', () => {
  for (const i of [0, 1, 2]) {
    const q = bank.soConeVolume(i);
    const [r, h] = q.prompt.match(/\d+/g).map(Number);
    // At r = 6 the wrong 2rh has the same value as r²h/3.
    assert.match(q.methods[1][0], /r²h без деления/);
    assert.match(q.methods[2][0], /радиус на высоту/);
    for (const value of [r * r * h, r * h]) assert.notEqual(q.answer, value);
    assert.match(bank.soConeSide(i).methods[1][0], /основание$/);
    assert.match(bank.soCylinderSide(i).methods[1][0], /оба основания$/);
    assert.match(bank.soConeArea(i).steps[2][3], /S основания /);
  }
});

test('№3 · одно число может получиться двумя способами у трубы и куба', () => {
  const tube = bank.soTube(0);
  const [outer, inner, length] = tube.prompt.match(/\d+/g).map(Number);
  assert.equal((outer - inner) ** 2 * length, outer ** 2 - inner ** 2);
  assert.equal(tube.mistake[0], tube.steps[1][2]);
  assert.match(tube.mistake[1], /площади кольца.*квадраты радиусов.*длину трубы/);
  assert(tube.mistake[1].includes(length + ' см'));
  assert.doesNotMatch(tube.mistake[1], /ты возвёл/i);
  assert(!tube.mistake[1].includes(String(tube.answer)));
  const cube = bank.soCubeArea(0);
  const edge = Number(cube.prompt.match(/\d+/)[0]);
  assert.equal(cube.mistake[0], edge ** 3);
  assert.equal(cube.mistake[0], 4 * edge ** 2);
  assert.match(cube.mistake[1], /объём.*площадь четырёх.*всех граней/);
});

test('№3 · для каждого из 42 условий все три результата отличаются от исходного', () => {
  const keys = new Set();
  const prompts = new Set();
  let count = 0;
  for (const lesson of lessons.filter(l => l.id !== 'stereo-box')) {
    for (const task of lesson.tasks) {
      const kind = task.meta.kind;
      const key = kind === 'volume-scale' ? (lesson.id === 'stereo-cube' ? 'soCubeVolumeScale' : 'soSphereScale') : kinds[kind];
      assert(bank[key], task.id);
      const cards = [0, 1, 2].map(bank[key]);
      assert.equal(new Set(cards.map(q => q.answer)).size, 3);
      for (const q of cards) {
        prompts.add(q.prompt);
        assert.notEqual(q.answer, task.answer, task.id);
      }
      keys.add(key);
      count++;
    }
  }
  assert.equal(count, 42);
  assert.equal(prompts.size, 99);
  assert.deepEqual(keys, new Set(Object.keys(bank)));
  assert.deepEqual(keys, new Set(Object.keys(checks)));
});

function checkTriangle(figure, a, b) {
  const points = tag => figure.match(new RegExp('<' + tag + ' [^>]*points="([^"]+)"'))[1]
    .split(' ').map(p => p.split(',').map(Number));
  const [[x0, top], [x, y], [right, y0]] = points('polygon');
  assert.equal(x0, x);
  assert.equal(y0, y);
  assert(right > x && top < y);
  assert(Math.abs((right - x) / (y - top) - a / b) < 1e-8);
  assert.match(figure, /data-right-angle="true"/);
  const [[u, v], [s, t], [p, q]] = points('polyline');
  assert.equal(u, x);
  assert.equal(v, t);
  assert.equal(s, p);
  assert.equal(q, y);
  assert.equal(y - v, p - x);
  assert(v > top && v < y && p > x && p < right);
}

function checkFigure(key, q, values) {
  const [a, b] = values;
  if (!q.figure) {
    assert(!['soPrismSide', 'soPrismVolume', 'soConeSlant', 'soConeHeight', 'soConeVolume', 'soTube'].includes(key));
    return;
  }
  const svg = q.figure;
  assert.match(svg, /role="img" aria-label="[^"]+"/);
  assert.doesNotMatch(svg, /undefined|NaN|Infinity|<script/);
  if (svg.includes('<polygon')) {
    const h = key === 'soConeHeight' ? q.answer : b;
    checkTriangle(svg, a, h);
    const labels = Array.from(svg.matchAll(/<text [^>]*>([^<]+)<\/text>/g), m => m[1]);
    if (key === 'soConeHeight') assert.deepEqual(labels, [`r = ${a}`, 'h = ?', `l = ${b}`]);
    else if (key === 'soConeSlant') assert.deepEqual(labels, [`r = ${a}`, `h = ${b}`, 'l = ?']);
    else if (key === 'soConeVolume') assert.deepEqual(labels, [`r = ${a}`, `h = ${b}`]);
    else assert.deepEqual(labels, values.slice(0, key === 'soPrismVolume' ? 2 : 3).map(String));
  } else {
    const isDiameter = /Диаметр/.test(q.prompt);
    assert(svg.includes(isDiameter ? 'M75 96H225' : 'M150 96H225'));
    if (key === 'soTube') {
      const radii = Array.from(svg.matchAll(/<circle [^>]* r="([^"]+)"/g), m => Number(m[1]));
      assert(Math.abs(radii[1] / radii[0] - b / a) < 1e-8);
      assert(svg.includes(`>R = ${a}</text>`) && svg.includes(`>r = ${b}</text>`));
    } else {
      const measurement = key === 'soCylinderHeight' ? b : a;
      assert(svg.includes(`>${isDiameter ? 'd' : 'r'} = ${measurement}</text>`));
    }
  }
}

for (const [key, calculate] of Object.entries(checks)) {
  test(`№3 · ${key} · числовые данные, решение, диагностика и чертёж`, () => {
    for (const i of [0, 1, 2]) {
      const q = bank[key](i);
      const values = q.prompt.match(/\d+/g).map(Number);
      const [a, v] = values;
      const expected = key === 'soPyramidHeight' && q.prompt.startsWith('Площадь') ?
        [3 * v, 3 * v / a, v / a] : calculate(...values);
      assert.equal(q.mistake[0], expected.pop(), q.prompt);
      assert.deepEqual(q.steps.map(step => step[2]), expected, q.prompt);
      assert.equal(q.answer, expected.at(-1), q.prompt);
      assert(!expected.slice(0, -1).includes(q.answer), q.prompt);
      assert.equal(q.methods.length, 3);
      assert.equal(new Set(q.methods.map(([choice]) => choice)).size, 3);
      assert(q.methods.every(([choice, why]) => choice && why));
      assert(q.mistake[1] && q.mistake[0] !== q.answer);
      assert.doesNotMatch(JSON.stringify(q), /undefined|NaN|Infinity/);
      for (const [question, hint, answer, working] of q.steps) {
        assert(question && hint && working.includes(String(answer)));
        assert(matches(String(answer), answer));
      }
      assert(q.solution.includes(q.steps.at(-1)[3]));
      checkFigure(key, q, values);
    }
  });
}
