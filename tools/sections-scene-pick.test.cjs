'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const course = require('../stereo-course/sections/data/course.json');
const source = fs.readFileSync(require.resolve('../stereo-course/sections/assets/app.js'), 'utf8');
const end = source.indexOf('/* Pure data and exact-coordinate activities. No network, eval or dependencies. */');
assert(end > 0);

function fixture(t) {
  const lesson = structuredClone(course.lessons.find(item => item.id === 'ii-example-2'));
  lesson.model.planes.push({ id: 'alternate', vertices: ['A1', 'B1', 'C1'], label: '(A₁B₁C₁)' });
  const dom = new JSDOM('<div id="sections-app"></div><div class="workbench" id="fixture"><div class="model-frame"></div><div class="plane-choice"></div></div>', {
    url: 'https://example.test/stereo-course/sections/#ii-example-2', runScripts: 'outside-only', pretendToBeVisual: true
  });
  const w = dom.window, answers = [], cameras = [];
  t.after(() => w.close());
  w.TextEncoder = TextEncoder;
  w.scrollTo = w.HTMLElement.prototype.scrollIntoView = w.SVGElement.prototype.setPointerCapture = () => {};
  w.SVGElement.prototype.getBBox = function () { return { x: 0, y: -16, width: this.textContent.length * 12, height: 20 }; };
  w.COURSE = w.JSON.parse(JSON.stringify({ ...course, lessons: [lesson], modules: [], learningPath: [] }));
  w.eval(source.slice(0, end));
  const root = w.document.querySelector('#fixture'), choices = root.querySelector('.plane-choice');
  const scene = w.SECTIONS_APP.createScene(root.querySelector('.model-frame'), lesson, camera => cameras.push(camera));
  const svg = scene.svg;
  const show = (type, options, viewCount = 0) => {
    choices.replaceChildren();
    for (const id of options) {
      const button = w.document.createElement('button');
      button.dataset[type + 'Choice'] = id;
      button.addEventListener('click', () => answers.push(id));
      choices.append(button);
    }
    scene.update({ viewCount, planeView: false, planeId: null, camera: { yaw: -.65, pitch: .46 }, showHelpers: true });
  };
  const fire = (type, target = svg, x = 20) => {
    assert(target, 'choice available on scene');
    target.dispatchEvent(new w.MouseEvent(type, { bubbles: true, clientX: x, clientY: 10, button: 0 }));
  };
  return { scene, svg, show, fire, answers, cameras, choices };
}

test('only visible face options select their existing buttons, including equivalent planes', t => {
  const { scene, svg, show, fire, answers, cameras, choices } = fixture(t);
  show('plane', ['AA1B1B', 'CC1D1D', 'alternate']);
  const faces = () => [...svg.querySelectorAll('[data-pick-plane]')].map(n => n.dataset.pickPlane).sort();
  assert.deepEqual(faces(), ['A1B1C1D1', 'AA1B1B']);
  assert.equal(svg.querySelectorAll('circle[data-given]').length, 3);
  assert(Number(svg.querySelector('[data-point="M"]').getAttribute('r')) > Number(svg.querySelector('[data-point="A"]').getAttribute('r')));
  const top = () => svg.querySelector('[data-pick-plane="A1B1C1D1"]');
  fire('pointerdown', top()); fire('pointerup', svg, 22); fire('lostpointercapture');
  assert.deepEqual(answers, ['alternate']);
  assert.equal(cameras.length, 0);
  fire('pointerdown', top()); fire('pointercancel'); fire('pointerup');
  fire('pointerdown', top()); fire('pointermove', svg, 50); fire('pointermove'); fire('pointerup');
  assert.equal(cameras.length, 1);
  fire('pointerdown', top()); choices.lastChild.disabled = true; fire('pointerup');
  assert.deepEqual(answers, ['alternate']);
  scene.turn(Math.PI, 0);
  assert.deepEqual(faces(), ['CC1D1D']);
  fire('pointerdown', svg.querySelector('[data-pick-plane]')); fire('pointerup');
  assert.deepEqual(answers, ['alternate', 'CC1D1D']);
});

test('line targets include only drawn segments and offered edges in either direction', t => {
  const { scene, svg, show, fire, answers } = fixture(t);
  const lines = () => [...svg.querySelectorAll('[data-pick-line]')].map(n => n.dataset.pickLine).sort();
  show('line', ['AB', 'KM', 'KN', 'NQ'], 2);
  assert.deepEqual(lines(), ['AB', 'KM', 'KN']);
  assert.equal(svg.querySelector('[data-point="Q"]'), null);
  fire('pointerdown', svg.querySelector('[data-pick-line="KM"]')); fire('pointerup');
  show('line', ['AD', 'DC', 'BC'], 3);
  assert.deepEqual(lines(), ['AD', 'BC', 'DC']);
  fire('pointerdown', svg.querySelector('[data-pick-line="AD"]')); fire('pointerup');
  assert.deepEqual(answers, ['KM', 'AD']);
  scene.update({ ...scene.current, planeView: true, planeId: 'ABCD' });
  assert.deepEqual(lines(), []);
});
