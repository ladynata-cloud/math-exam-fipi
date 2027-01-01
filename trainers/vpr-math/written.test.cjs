'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const bank = require('./data.js');
const coverage = require('./content/coverage.json');
const core = require('./core.js');
const full = new Set(coverage.routes.flatMap(route => route.slots
  .filter(slot => slot.official_requires_full_solution || slot.assessment.includes('full_written'))
  .flatMap(slot => slot.lesson_ids)));

function fixture() {
  const dom = new JSDOM('<main></main>', {runScripts: 'outside-only', url: 'https://example.org/'});
  const {window} = dom;
  window.VPRCore = core;
  window.eval(fs.readFileSync(path.join(__dirname, 'written.js'), 'utf8'));
  const host = window.document.querySelector('main');
  function mount(lesson, task) {
    host.innerHTML = window.VPRWritten.render(lesson, task, '<ol><li>Пример разбора</li></ol>');
    return host.querySelector('.written-check');
  }
  return {window, mount};
}

const find = (panel, selector) => panel.querySelector(selector);
const action = (panel, name) => find(panel, '[data-written-action="' + name + '"]');
const line = (panel, name) => find(panel, '[data-line="' + name + '"]');
const order = panel => [...panel.querySelectorAll('[data-line]')].map(b => b.dataset.line);
const selected = panel => [...panel.querySelectorAll('.written-proof li')].map(li => li.dataset.step);
const tick = (panel, name) => find(panel, 'input[value="' + name + '"]').click();
const choose = (panel, ...ids) => ids.forEach(id => line(panel, id).click());
const chainLessons = new Set(['g8-similarity', 'g8-circle']);

test('Written checks cover every full-solution lesson, graph lab and explicit proof', () => {
  const {window, mount} = fixture();
  const before = JSON.stringify(bank);
  const events = [];
  window.document.addEventListener('vpr-written-reviewed', e => events.push({...e.detail}));
  const traps = new Set();
  let count = 0;
  let proofs = 0;
  const covered = new Set();
  for (const l of bank.lessons) {
    for (const t of l.tasks) {
      const panel = mount(l, t);
      const expected = full.has(l.id) || l.tasks.some(p => p.plot) || !!t.assessAllSteps;
      assert.equal(!!panel, expected, t.id);
      if (!expected) continue;
      count++;
      covered.add(t.id);
      const inputs = [...panel.querySelectorAll('input[type=checkbox]')];
      assert.equal(inputs.length, 3, t.id);
      assert.equal(new Set(inputs.map(i => i.labels[0].textContent)).size, 3, t.id);
      assert.ok(inputs.every(i => i.labels[0].textContent.trim() && !i.checked), t.id);
      assert.doesNotMatch(panel.textContent, /undefined|NaN|\[object Object\]|Пример разбора/, t.id);
      assert.equal(panel.querySelector('[data-action],[data-answer],form,button:not([type=button])'), null, t.id);
      const check = action(panel, 'check');
      const model = panel.querySelector('.written-solution');
      const review = panel.querySelector('.written-review');
      const feedback = panel.querySelector('.written-feedback');
      assert.ok(model.hidden && !model.open && review.hidden, t.id);
      assert.equal(panel.querySelector('.written-peer'), null);
      check.click();
      assert.ok(model.hidden && !model.open && review.hidden, t.id);
      assert.equal(action(panel, 'compare').hidden, false);
      assert.match(feedback.textContent, /0 из 2/, t.id);
      inputs.forEach(i => i.click());
      check.click();
      assert.ok(model.hidden && !model.open && review.hidden && action(panel, 'compare').hidden, t.id);
      const trap = panel.querySelector('input[aria-invalid=true]');
      traps.add(inputs.indexOf(trap));
      assert.equal(trap.value, 'trap', t.id);
      assert.equal(window.document.activeElement, trap, t.id);
      assert.ok(feedback.textContent.includes(panel.querySelector('input[value=reason]').labels[0].textContent), t.id);
      trap.click();

      const proof = panel.querySelector('.written-proof');
      assert.equal(!!proof, !!t.assessAllSteps || chainLessons.has(l.id), t.id);
      if (proof) {
        proofs++;
        assert.ok(proof.compareDocumentPosition(model) & window.Node.DOCUMENT_POSITION_FOLLOWING);
        assert.deepEqual(order(panel).sort(), ['0', '1', '2', 'trap']);
        const oldOrder = order(panel);
        choose(panel, 'trap', 2, 1);
        assert.deepEqual(selected(panel), ['trap', '2', '1']);
        assert.equal(feedback.textContent, '');
        assert.doesNotMatch(proof.querySelector('[role=status]').textContent, /ошиб|противоречие|верно/i);
        assert.equal(panel.querySelector('[data-result], [aria-invalid=true]'), null, t.id);
        check.click();
        assert.ok(model.hidden && !model.open && review.hidden, t.id);
        assert.ok(action(panel, 'compare').hidden);
        assert.match(feedback.textContent, /Проверь шаг 1\./);
        assert.notDeepEqual(order(panel), oldOrder);
        assert.deepEqual(selected(panel), []);

        choose(panel, 2, 0, 1);
        assert.equal(feedback.textContent, '');
        check.click();
        assert.match(feedback.textContent, /Проверь шаг 1\./);
        assert.ok(model.hidden && !model.open && review.hidden, t.id);
        choose(panel, 0, 1);
        action(panel, 'undo').click();
        assert.deepEqual(selected(panel), ['0']);
        check.click();
        assert.ok(model.hidden && !action(panel, 'compare').hidden);
        assert.match(feedback.textContent, /пропущен шаг/);
        action(panel, 'again').click();
        assert.deepEqual(selected(panel), []);
        assert.ok(!line(panel, 0).hidden && !line(panel, 'trap').hidden);
        choose(panel, 0, 1, 2);
        assert.ok(model.hidden && !model.open && review.hidden, t.id);
        assert.equal(action(panel, 'compare').hidden, true);
      }
      tick(panel, 'reason');
      check.click();
      assert.match(feedback.textContent, /1 из 2/);
      assert.doesNotMatch(feedback.textContent, /undefined|NaN|\[object Object\]/);
      assert.ok(feedback.textContent.includes(panel.querySelector('input[value=reason]').labels[0].textContent), t.id);
      assert.equal(panel.dataset.verdict, 'partial');
      tick(panel, 'reason');
      check.click();
      assert.ok(!model.hidden && model.open && !review.hidden, t.id);
      assert.match(feedback.textContent, /Ловушка найдена/, t.id);
      assert.match(feedback.textContent, /2 из 2/, t.id);
      assert.doesNotMatch(feedback.textContent, /балл|оценка/);
      assert.match(model.textContent, /Пример разбора/, t.id);
      assert.doesNotMatch(panel.textContent, /undefined|NaN|\[object Object\]/, t.id);

      const rows = [...review.querySelectorAll('[data-written-action=peer]')];
      assert.equal(rows.length, t.steps.length, t.id);
      const wrong = rows.filter((row, i) => {
        const step = t.steps[i];
        const display = row.querySelector('strong').textContent;
        const answer = step.options ? step.options.indexOf(display) : display;
        const judged = core.judge(step.answer, answer);
        assert.ok(judged.valid, t.id + ' ' + display);
        assert.equal(String(!judged.correct), row.dataset.wrong, t.id + ' ' + display);
        return !judged.correct;
      });
      assert.equal(wrong.length, 1, t.id);
      const fix = review.querySelector('.written-fix');
      const confirm = action(panel, 'confirm-peer');
      assert.ok(confirm.disabled);
      rows.find(r => r !== wrong[0]).click();
      assert.ok(fix.hidden && !confirm.disabled, t.id);
      confirm.click();
      assert.ok(fix.hidden && confirm.disabled, t.id);
      wrong[0].click();
      assert.ok(fix.hidden && !confirm.disabled, t.id);
      assert.equal(events.length, count - 1);
      confirm.click();
      assert.ok(!fix.hidden, t.id);
      assert.equal(fix.textContent, t.steps[rows.indexOf(wrong[0])].solution, t.id);
      assert.deepEqual(events.at(-1), {taskId: t.id, complete:true});
      confirm.click();
      assert.equal(events.length, count, t.id);
    }
  }
  const slots = coverage.routes.flatMap(r => r.slots.filter(s => s.official_requires_full_solution));
  assert.equal(slots.length, 37);
  for (const slot of slots) for (const id of slot.evidence_task_ids) assert.ok(covered.has(id), id);
  assert.equal(full.size, 40);
  assert.equal(count, 246);
  assert.equal(proofs, 26);
  assert.equal(traps.size, 3);
  assert.equal(window.localStorage.length, 0);
  assert.equal(JSON.stringify(bank), before);
  window.close();
});

test('Gaps show the specific omission. An empty checklist needs an explicit opt-out and cannot earn a full review', () => {
  const {window, mount} = fixture();
  const lesson = bank.lessons.find(l => l.id === 'g5-units');
  const task = lesson.tasks.find(t => t.id === 'g5-units-5');
  const panel = mount(lesson, task);
  const check = action(panel, 'check');
  const model = panel.querySelector('.written-solution');
  const feedback = panel.querySelector('.written-feedback');
  const trap = panel.querySelector('input[value=trap]');
  const valid = panel.querySelector('input[value=setup]');
  const events = [];
  window.document.addEventListener('vpr-written-reviewed', e => events.push({...e.detail}));
  assert.match(valid.labels[0].textContent, /сантиметрах/);
  check.click();
  assert.match(feedback.textContent, /0 из 2/);
  assert.match(feedback.textContent, /сантиметрах/);
  assert.ok(!model.open && model.hidden);
  action(panel, 'compare').click();
  assert.ok(model.open && !model.hidden);
  find(panel, '[data-wrong=true]').click();
  action(panel, 'confirm-peer').click();
  assert.deepEqual(events, [{taskId:task.id, complete:false}]);
  valid.click();
  assert.ok(model.hidden);
  assert.equal(find(panel, '.written-peer'), null);
  check.click();
  assert.match(feedback.textContent, /1 из 2/);
  assert.match(feedback.textContent, /площадь записана в см²/);
  trap.click();
  check.click();
  assert.ok(model.hidden);
  trap.labels[0].querySelector('span').textContent = 'A long replacement label for this area calculation';
  trap.closest('fieldset').prepend(valid.labels[0]);
  check.click();
  assert.ok(model.hidden && trap.checked && valid.checked);
  assert.match(feedback.textContent, /противоречие/);
  trap.click();
  check.click();
  assert.ok(model.open && !model.hidden);
  assert.equal(window.VPRWritten.render(lesson, {id:'g6-logic-1'}, ''), '');
  window.close();
});

test('Proof dependencies allow independent observations in either order. A missing link cannot earn complete status', () => {
  const {window, mount} = fixture();
  const lesson = bank.lessons.find(l => l.id === 'g7u-integer-reasoning');
  const task = lesson.tasks.find(t => t.id === 'g7u-integer-reasoning-5');
  const events = [];
  window.document.addEventListener('vpr-written-reviewed', e => events.push({...e.detail}));
  for (const order of [[1, 0, 2], [0, 2]]) {
    const panel = mount(lesson, task);
    tick(panel, 'setup');
    tick(panel, 'reason');
    choose(panel, ...order);
    action(panel, 'check').click();
    if (order.length === 2) {
      assert.match(find(panel, '.written-feedback').textContent, /кратный 3/);
      assert.equal(find(panel, '.written-peer'), null);
      action(panel, 'compare').click();
    }
    find(panel, '[data-wrong=true]').click();
    action(panel, 'confirm-peer').click();
    assert.equal(events.at(-1).complete, order.length === 3);
  }
  window.close();
});
