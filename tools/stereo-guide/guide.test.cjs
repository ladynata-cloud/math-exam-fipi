'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');
const guide = path.join(root, 'stereo-course/guide');
const paths = require(path.join(guide, 'paths.js'));
const practice = require(path.join(guide, 'practice.js'));
const viewer = require('../../stereo-course/assets/task-scene-viewer.js');
const program = require('../../learning/course-program.js');
const blocks = ['lines', 'space', 'solids'].map(name => require(path.join(guide, name + '.js')));
const units = Object.assign({}, ...blocks);
const topics = Object.keys(paths.names);
const origin = 'https://mathexam.space';

test('All courses share 15 topics and 60 distinct questions with targeted feedback', () => {
  assert.equal(topics.length, 15);
  assert.deepEqual(blocks.flatMap(Object.keys).sort(), [...topics].sort());
  assert.deepEqual(Object.keys(paths.examples).sort(), [...topics].sort());
  assert.deepEqual(paths.routes.all[1], topics);
  for (const [, order] of Object.values(paths.routes)) {
    assert.equal(new Set(order).size, order.length);
    for (const key of order) assert.ok(paths.isTopic(key), key);
  }
  const questions = new Set();
  const counts = { number: 0, string: 0 };
  for (const [key, {items}] of Object.entries(units)) {
    assert.equal(items.length, 4, key);
    for (const item of items) {
      const ask = item.ask.trim().replace(/\s+/g, ' ');
      assert.ok(ask && item.hint.trim() && item.steps.length >= 2 && item.steps.every(s => s.trim()), key);
      assert.ok(!questions.has(ask), ask);
      questions.add(ask);
      counts[typeof item.answer]++;
      assert.equal(practice.assess(item, String(item.answer)), 'correct', ask);
      assert.ok(item.errors.length >= 2, ask);
      item.errors.forEach(([answer, feedback], i) => {
        assert.equal(practice.assess(item, String(answer)), String(i), ask);
        assert.ok(feedback.trim(), ask);
      });
    }
  }
  assert.equal(questions.size, 60);
  assert.deepEqual(counts, {number: 43, string: 17});
});

test('Answers use the correct projection, similarity power and scalar product', () => {
  assert.equal(units.sections.items[2].answer, 63 / 3 ** 2);
  assert.equal(units.distances.items[2].answer, Math.sqrt(17 ** 2 - 8 ** 2));
  assert.equal(units.vectors.items[3].answer, -3 * 3 + 4 * 4 + 5 * 5);
  assert.equal(units.cone.items[2].answer, 10 * Math.hypot(16, 12) / 2);
  assert.equal(units.sphere.items[0].answer, 'HA');
  assert.equal(units.sphere.items[3].answer, Math.sqrt(13 ** 2 - (10 / 2) ** 2));
  assert.equal(units.volume.items[3].answer, 256 * (1 - (6 / 12) ** 3));
  assert.equal(units.area.items[3].answer, 100 + 4 * 10 * Math.hypot(5, 12) / 2);
});

test('Both views preserve all 366 specified right angles on perpendicular rays', () => {
  let total = 0;
  for (const [key, unit] of Object.entries(units)) {
    unit.items.forEach(({scene}, index) => {
      const prepared = viewer.prepare(scene);
      for (const view of ['neutral', 'help']) {
        const tag = key + '/' + (index + 1) + ' ' + view;
        const declared = [...(scene.rightAngles || []), ...(scene.views[view].rightAngles || [])];
        const marks = prepared.views[view].rightAngles;
        assert.deepEqual(marks.map(m => m.names), declared, tag);
        for (const {first, second, names} of marks) {
          const dot = first.direction.reduce((sum, n, i) => sum + n * second.direction[i], 0);
          assert.ok(first.length > 0 && second.length > 0 && Math.abs(dot) < 1e-7, tag + ' ' + names.join(''));
          total++;
        }
      }
    });
  }
  assert.equal(total, 366);
});

test('177 unique course addresses resolve on disk and retain search and fragment', () => {
  const seen = new Set();
  for (const [key, groups] of Object.entries(paths.examples)) {
    for (const [caption, href, action] of Object.values(groups).flat()) {
      assert.ok(caption.trim() && action.trim(), href);
      const url = new URL(href, origin);
      assert.equal(url.origin, origin);
      const normalized = paths.locationKey(url);
      assert.equal(normalized, href);
      assert.ok(!seen.has(normalized), href);
      seen.add(normalized);
      assert.equal(paths.known.get(normalized), key, href);
      const file = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
      assert.ok(fs.statSync(path.join(root, decodeURIComponent(file))).isFile(), href);
      assert.equal(paths.locationKey(new URL(file + url.search + url.hash, origin)), normalized);
    }
  }
  assert.equal(seen.size, 177);
  assert.equal(paths.known.size, seen.size);
});

test('Pupil program entries lead to the same books, sections, literacy and basic exam', () => {
  for (const id of ['atanasyan10-11', 'merzlyak-10-base', 'sections-from-zero', 'stereo-literacy-atanasyan', 'ege-base-11-13']) {
    const entry = paths.locationKey(new URL(program.get(id).publicPath, origin));
    const matches = [...paths.known.keys()].filter(key => key === entry || key.startsWith(entry + '#'));
    assert.ok(matches.length, id + ' ' + entry);
  }
});

test('Grading keeps the earliest evidence separate from correction, help, reveal and retry', () => {
  const {assess, grade, retry} = practice;
  const item = units.distances.items[2];
  const time = 1000;
  assert.equal(assess(item, '30 / 2'), 'correct');
  assert.equal(assess(item, '15,0'), 'correct');
  assert.equal(assess(item, '15/0'), 'format');
  const original = grade(grade({}, 'format'), 'correct', time);
  assert.equal(original.evidence, 'first');
  assert.equal(grade(grade({}, 'other'), 'correct').evidence, 'fixed');
  assert.equal(grade({help: true}, 'correct').evidence, 'help');
  const shown = grade({}, 'reveal', time);
  assert.equal(shown.evidence, 'shown');
  assert.equal(grade(shown, 'correct').outcome, 'shown');
  const again = grade(retry(shown), 'correct', time + 50);
  assert.equal(again.outcome, 'repeat');
  assert.equal(again.evidence, 'shown');
  assert.equal(again.at, time);
});

test('The fourth exercise counts as delayed only if opened at least 24 hours after the third', () => {
  const {grade, summary} = practice;
  const at = Date.UTC(2026, 0, 1, 13);
  const due = at + 24 * 60 * 60 * 1000;
  const rows = [grade({}, 'correct', at), grade({}, 'correct', at), grade({}, 'correct', at), {}];
  assert.equal(summary(rows, due - 1).due, false);
  assert.equal(summary(rows, due).due, true);
  assert.equal(summary(rows, due).next, 3);
  rows[3] = grade({opened: due - 1}, 'correct', due + 1);
  assert.ok(!summary(rows, due + 1).later);
  rows[3] = grade({opened: due}, 'correct', due + 1);
  const result = summary(rows, due + 1);
  assert.equal(result.later, 'first');
  assert.equal(result.due, false);
  assert.equal(result.first, 4);
});

test('Storage persists separate exercises and falls back to memory if writes fail', () => {
  const records = new Map();
  const localStorage = {
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value)
  };
  // Load the browser branch without touching global storage on the test host.
  const window = {localStorage};
  vm.runInNewContext(fs.readFileSync(path.join(guide, 'practice.js'), 'utf8'), {window});
  const saved = window.StereoPractice.memory();
  saved.put('angles/2', {note:'A'});
  saved.put('vectors/2', {note:'B'});
  const resumed = window.StereoPractice.memory();
  assert.equal(resumed.get('angles/2').note, 'A');
  assert.equal(resumed.get('vectors/2').note, 'B');
  localStorage.setItem = () => { throw new Error('quota'); };
  resumed.put('angles/2', {note:'C'});
  assert.equal(resumed.isLocal(), false);
  assert.equal(resumed.get('angles/2').note, 'C');
  assert.equal(saved.get('angles/2').note, 'A');
});

test('Return links recall only the exact selected topic, step and target course', () => {
  const records = new Map();
  const window = {sessionStorage: {
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value)
  }};
  vm.runInNewContext(fs.readFileSync(path.join(guide, 'paths.js'), 'utf8'), {window, URL});
  const {remember, fromGuide, sessions} = window.StereoPaths;
  for (const [href, topic] of paths.known) {
    const page = new URL(href, origin).pathname;
    records.clear();
    remember(topic, 2, href);
    const saved = fromGuide(page);
    assert.equal(saved?.url, href);
    assert.equal(saved.topic, topic);
    assert.equal(saved.step, 2);
    assert.equal(fromGuide('/unrelated/'), undefined);
  }
  const href = paths.examples.angles.books[0][1];
  const page = new URL(href, origin).pathname;
  for (const bad of ['{', JSON.stringify({topic:'angles', step:4, url:href}),
    JSON.stringify({topic:'cone', step:2, url:href})]) {
    records.set(sessions, bad);
    assert.equal(fromGuide(page), undefined);
  }
});

test('Navigator distinguishes a topic, a specific book and an exercise number', () => {
  const nav = require('../../assets/assistant/navigator-data.js');
  const answers = new Map([
    ['стереометрия', paths.home],
    ['угол между прямой и плоскостью', paths.home + '#angles'],
    ['расстояние между скрещивающимися прямыми', paths.home + '#distances'],
    ['скрещивающиеся прямые', paths.home + '#reading'],
    ['проверить себя по сечениям', paths.home + '#sections'],
    ['сечения с нуля', '/stereo-course/sections/'],
    ['Мерзляк Поляков 10', '/stereo-course/merzlyak-10-advanced/'],
    ['Мерзляк 11 Поляков', '/stereo-course/merzlyak-11-advanced/'],
    ['Мерзляк Полонский 11', '/stereo-course/merzlyak-11-base/'],
    ['Мерзляк геометрия 10 базовый', '/stereo-course/merzlyak-10-base/'],
    ['Погорелов 10', '/stereo-course/pogorelov-10-11/'],
    ['Атанасян 11', '/stereo-course/textbook/'],
    ['стереометрия в колледже', '/trainers/college-stereometry/']
  ]);
  const first = text => nav.respond({text, pathname: '/'}).links[0]?.url;
  answers.forEach((expected, prompt) => assert.equal(first(prompt), expected, prompt));
  assert.notEqual(first('Мерзляк Поляков № 10'), first('Мерзляк Поляков 10'));
});
