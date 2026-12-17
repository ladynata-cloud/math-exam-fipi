'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const course = require('../stereo-course/sections/data/course.json');
const read = file => fs.readFileSync(require.resolve('../stereo-course/sections/assets/' + file), 'utf8');
const engine = read('app.js').split('/* Pure data and exact-coordinate activities.')[0];

function open(t, lessons, board = false) {
  const dom = new JSDOM('<body' + (board ? ' data-sections-board="true"' : '') + '><div id="sections-app"></div></body>', {
    url: 'https://example.test' + (board ? '/trainers/sections-from-zero.html' : '/stereo-course/sections/') + '#' + lessons[0].id,
    runScripts: 'outside-only', pretendToBeVisual: true
  });
  const w = dom.window, errors = [];
  t.after(() => { w.SECTIONS_BOARD_SESSION?.destroy(); w.close(); assert.deepEqual(errors, []); });
  w.addEventListener('error', e => errors.push(e.error));
  w.TextEncoder = TextEncoder;
  w.scrollTo = w.HTMLElement.prototype.scrollIntoView = () => {};
  w.SVGElement.prototype.getBBox = function () { return { x: 0, y: -16, width: this.textContent.length * 12, height: 20 }; };
  w.COURSE = w.JSON.parse(JSON.stringify(board ? course : { ...course, lessons, learningPath: [] }));
  if (board) {
    w.MathExamBoard = { register() { return { destroy() {} }; } };
    w.eval(read('board-session.js'));
  }
  w.eval(engine);
  const find = css => w.document.querySelector(css);
  const click = css => { const el = find(css); assert(el && !el.disabled, css); el.click(); };
  const state = () => {
    if (board) {
      const frame = w.__sectionsBoard.getState();
      assert(w.__sectionsBoard.validateState(frame), frame.lessonId + ' invalid board state');
      return frame.work;
    }
    const { current, tasks } = w.SECTIONS_APP.getState();
    return tasks[current];
  };
  return { w, state, find, click };
}

const card = id => course.lessons.find(item => item.id === id);
const tick = () => new Promise(resolve => setTimeout(resolve, 20));
const plane = id => '[data-plane-choice="' + id + '"]';

for (const mode of ['interactive', 'practice']) {
  test(mode + ' asks for two common points and does not treat faces as pair choices', async t => {
    const cases = [['ii-self-9', 'B₁ и D'], ['ii-self-7', 'O и T'], ['ii-self-8', 'P и Q']];
    const { w, state, find, click } = open(t, cases.map(([id]) => card(id)), mode === 'interactive');
    for (const [id, correct] of cases) {
      const { steps } = card(id);
      w.SECTIONS_APP.selectLesson(id);
      click('[data-action="start-' + mode + '"]');
      for (const [i, step] of steps.entries()) {
        const last = i === steps.length - 1;
        if (last) {
          const prompt = find('[data-current-step]');
          assert.match(prompt.querySelector('h3').textContent, /две точки.*обеих плоскостях/);
          assert(!prompt.textContent.includes(step.action));
          assert(prompt.querySelector('.plane-choice.point-pair-choice'));
          assert(!find('.model-svg [data-pick-plane]'));
          const choices = [...prompt.querySelectorAll('[data-plane-choice]')];
          assert.equal(choices.length, 3);
          assert.equal(find(plane(step.plane)).textContent, correct);
          for (const wrong of choices.filter(el => el.textContent !== correct)) {
            click(plane(wrong.dataset.planeChoice));
            assert.equal(state().revealed, i);
            assert.match(find('.step-panel .feedback.retry').textContent, /нет точки/);
            assert(!find('.model-svg [data-kind="section"]'));
          }
          click('.step-hint summary'); await tick();
          assert.equal(state().helpUsed, true);
          assert(!find('.step-hint').textContent.includes(step.action));
        } else {
          assert.match(find('[data-current-step] h3').textContent, /грани/);
          if (!i) {
            click(plane(steps.at(-1).plane));
            assert.match(find('.step-panel .feedback.retry').textContent, /действительно.*гран/);
            assert.equal(state().revealed, 0);
          }
        }
        click(plane(step.plane));
        if (mode === 'practice') {
          if (last) assert.match(find('.plane-tag').textContent, /обеих плоскостях/);
          click('[data-action="construct"]');
          if (!last) click('[data-action="next-step"]');
        }
        assert.equal(state().revealed, i + 1);
      }
      assert.match(find('.step-panel').textContent, /прямая .*часть внутри тела/);
    }
  });

  test(mode + ' gives a unique constraint for a line belonging to multiple planes', t => {
    const { find, click } = open(t, [card('auth-core-19')]);
    click('[data-action="start-' + mode + '"]');
    click(plane('ABCD'));
    if (mode === 'practice') { click('[data-action="construct"]'); click('[data-action="next-step"]'); }
    assert.match(find('[data-current-step] h3').textContent, /прямую SO и точку B/);
    click(plane('SAC'));
    assert.match(find('.feedback.retry').textContent, /нет точки B/);
    click(plane('SBD'));
    if (mode === 'practice') click('[data-action="construct"]');
    assert(find('.model-svg [data-segment="S-O"]'));
  });
}

test('legacy arithmetic stays in the worked solution until the learner explicitly opens it', async t => {
  const numeric = step => /[0-9√]/.test(step.action);
  const lessons = course.lessons.filter(l => l.result.numeric && l.steps.some(numeric));
  assert.equal(lessons.length, 19);
  const { w, find, click, state } = open(t, lessons);
  let count = 0;
  for (const lesson of lessons) {
    w.SECTIONS_APP.selectLesson(lesson.id);
    const confirm = lesson.id === 'prep-14-a';
    click(confirm ? '[data-action="start-practice"]' : '[data-action="start-interactive"]');
    for (const [i, step] of lesson.steps.entries()) {
      if (numeric(step)) {
        count++;
        const prompt = find('[data-current-step]');
        assert.match(prompt.querySelector('h3').textContent, /В какой плоскости лежат/);
        assert.doesNotMatch(prompt.textContent.replace(/^\d+\. /, ''), /[0-9√]/, lesson.id + ' step ' + (i + 1));
      }
      click(plane(step.plane));
      if (confirm) {
        if (numeric(step)) assert.doesNotMatch(find('.step-card').textContent, /[=√]/);
        click('[data-action="construct"]');
        if (i < lesson.steps.length - 1) click('[data-action="next-step"]');
      }
      assert.equal(state().revealed, i + 1, lesson.id);
      if (numeric(step)) assert.doesNotMatch(find('[data-history-step="' + (i+1) + '"]').textContent.replace(/^\d+\. /, ''), /[0-9√]/);
    }
    click('[data-action="go-to-answer"]');
    assert.equal(w.document.activeElement.id, 'numeric-answer');
    assert(!find('.result-details').open);
    assert.equal(find('.result-details li').parentElement.children.length, lesson.steps.filter(numeric).length);
    assert.equal(state().helpUsed, false);
    const intermediate = {
      'prep-09': ['6', /длина стороны основания/],
      'prep-14-b': ['4/3', /один из катетов/],
      'iii-self-11': ['1,5', /проекции SP на SD/]
    }[lesson.id];
    if (intermediate) {
      const input = find('#numeric-answer');
      input.value = intermediate[0];
      input.dispatchEvent(new w.Event('input'));
      click('[data-action="check-numeric-answer"]');
      assert.match(find('.answer-form .feedback').textContent, intermediate[1]);
      assert.equal(state().correctAnswer, false);
      assert.equal(state().helpUsed, false);
      input.value = '151';
      input.dispatchEvent(new w.Event('input'));
      click('[data-action="check-numeric-answer"]');
      assert.doesNotMatch(find('.answer-form .feedback').textContent, intermediate[1]);
    }
    if (confirm) {
      assert.doesNotMatch(find('.answer-format').textContent, /4\/3|1,33/);
      click('.result-details summary'); await tick();
      assert.equal(state().helpUsed, true);
      assert.equal(state().resultSeen, true);
    }
  }
  assert.equal(count, 41);
});
