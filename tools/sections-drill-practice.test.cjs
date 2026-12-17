'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const course = require('../stereo-course/sections/data/course.json');
const source = fs.readFileSync(require.resolve('../stereo-course/sections/assets/app.js'), 'utf8');

function practice(t) {
  const dom = new JSDOM('<div id="sections-app"></div>', {
    url: 'https://example.test/stereo-course/sections/', runScripts: 'outside-only', pretendToBeVisual: true
  });
  const w = dom.window, errors = [];
  t.after(() => { w.close(); assert.deepEqual(errors, []); });
  w.addEventListener('error', e => errors.push(e.error));
  w.TextEncoder = TextEncoder;
  w.scrollTo = w.HTMLElement.prototype.scrollIntoView = w.SVGElement.prototype.scrollIntoView = () => {};
  w.SVGElement.prototype.getBBox = function () {
    return { x: 0, y: -16, width: Math.max(12, this.textContent.length * 12), height: 20 };
  };
  w.localStorage.setItem('mathexam.sections.master.activities.v1', JSON.stringify({ view: 'practice' }));
  w.COURSE = w.JSON.parse(JSON.stringify({ ...course, lessons: course.lessons.slice(0, 1), learningPath: [], modules: [] }));
  w.eval(source);
  const find = selector => w.document.querySelector('.drill-card ' + selector);
  const click = selector => { const n = find(selector); assert(n && !n.disabled, selector); n.click(); };
  const action = name => click('[data-action="' + name + '"]');
  const choose = i => click('[data-drill-option="' + i + '"]');
  const input = value => {
    const n = find('input');
    n.value = String(value); n.dispatchEvent(new w.Event('input', { bubbles: true }));
  };
  const attempt = topic => w.SECTIONS_MASTER.getState().practice.topics[topic];
  return { w, find, action, choose, input, attempt, open: w.SECTIONS_MASTER.openPractice, make: w.SECTION_ACTIVITIES.makeDrill };
}

test('all 12 practice topics distinguish guesses, retries and assistance without exposing later work', t => {
  const { find, action, choose, input, attempt, open, make } = practice(t);
  const counts = { incidence: 6, trace: 4, projection: 4, proof: 6, strategy: 4, topology: 5, ratio: 3, similarity: 3, area: 4, angles: 5, coordinates: 10, fluency: 3 };
  for (const [topic, count] of Object.entries(counts)) {
    open(topic);
    for (let i = 0; i < count; i++) {
      if (i) action('next-drill');
      const q = make(topic, i);
      assert.equal(attempt(topic).index, i);
      assert.equal(find('.drill-solution,.step-note,[data-section-polygon],.model-segment'), null);
      const art = find('.drill-sketch');
      if (art) {
        assert(art.getAttribute('aria-label').length > 10);
        assert.doesNotMatch(art.outerHTML, /NaN|undefined|Infinity/);
      }
      if (q.kind === 'choice') {
        const replies = new Set();
        for (let j = 0; j < q.options.length; j++) {
          if (j === q.answer) continue;
          choose(j);
          const feedback = find('.feedback.retry p').textContent;
          assert(!feedback.includes(q.options[q.answer]), q.id + ' should invite a retry');
          assert.equal(find('.model-segment,[data-section-polygon]'), null);
          if (q.scene) {
            assert.equal(find('[data-active-plane]').dataset.activePlane, q.scene.model.faces.find(f => f.label === q.options[j]).id);
            assert.match(feedback, /нет точки [MN]/);
          }
          replies.add(feedback);
        }
        assert.equal(replies.size, 2, q.id);
      } else {
        if (topic !== 'fluency' || i !== 1) assert(art, q.id + ' needs a drawing');
        const squares = topic === 'similarity' || topic === 'area' && i === 1 ? 2 :
          topic === 'angles' || topic === 'area' && [0, 3].includes(i) || topic === 'fluency' && !i ? 1 : 0;
        assert.equal(art?.querySelectorAll('.drill-right').length || 0, squares, q.id);
        input(q.answer + 2); action('check-drill-answer');
        assert.match(find('.feedback.retry').textContent, /Пока не совпало/);
      }
      assert.equal(attempt(topic).hint, 0);
      assert.equal(attempt(topic).correct, false);
      action('drill-hint');
      assert.equal(find('.drill-solution'), null);
      assert(find('.step-note').textContent.length > 25, q.id);
      assert.equal(attempt(topic).hint, 1);
      if (q.kind === 'number') {
        assert.equal(find('#drill-answer').value, String(q.answer + 2));
        input(q.answer); action('check-drill-answer');
      } else choose(q.answer);
      assert.equal(attempt(topic).firstCorrect, 'assisted');
      if (topic === 'topology' && !i) assert.equal(find('[data-section-polygon]').dataset.sectionPolygon, 'M-N-P-Q');
      if (topic === 'strategy' && !i) assert(find('.model-segment'));
      action('drill-solution');
      assert(find('.drill-solution li'));
      assert.doesNotMatch(find('.drill-task').textContent, /NaN|undefined|Infinity/);
    }
  }
});

test('real distractors and numerical near misses identify the quantity actually found', t => {
  const { find, action, choose, input, attempt, open, make } = practice(t);
  open('trace');
  const q = make('trace', 0);
  choose(q.options.findIndex(o => o.includes('обязательно')));
  assert.match(find('.feedback').textContent, /между его концами/);
  choose(q.options.findIndex(o => o.includes('не принадлежит')));
  assert.match(find('.feedback').textContent, /всю прямую/);
  choose(q.answer);
  assert.equal(attempt('trace').firstCorrect, 'corrected');
  const check = (value, message) => {
    input(value); action('check-drill-answer');
    assert.match(find('.feedback.retry').textContent, message);
  };
  open('ratio');
  check('8', /длина MB/); check('2', /одной части/); check('1\/3', /доля AM/);
  input('8/2'); action('check-drill-answer');
  assert.equal(attempt('ratio').firstCorrect, 'corrected');
  open('angles');
  assert.equal(find('.drill-angle'), null);
  check('1', /тангенс/);
  action('drill-hint'); assert(find('.drill-angle'));
  open('area');
  const g = make('area', 0).givens;
  check(g.a * g.b, /площадь прямоугольника/);
  open('coordinates');
  assert(!find('.drill-sketch').textContent.includes('X'));
  input('-1/2'); action('check-drill-answer');
  assert.equal(attempt('coordinates').firstCorrect, 'first');
  assert(find('.drill-sketch').textContent.includes('X'));
  input('0');
  assert(!find('.drill-sketch').textContent.includes('X'));
});
