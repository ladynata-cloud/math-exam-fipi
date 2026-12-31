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

test('Written checks cover every full-solution lesson and graph lab, preserving progress and task data', () => {
  const {window, mount} = fixture();
  const before = JSON.stringify(bank);
  const traps = new Set();
  let count = 0;
  let proofs = 0;
  for (const l of bank.lessons) {
    for (const t of l.tasks) {
      const panel = mount(l, t);
      const expected = full.has(l.id) || l.tasks.some(p => p.plot) || !!t.assessAllSteps;
      assert.equal(!!panel, expected, t.id);
      if (!expected) continue;
      count++;
      const inputs = [...panel.querySelectorAll('input[type=checkbox]')];
      assert.equal(inputs.length, 3, t.id);
      assert.equal(new Set(inputs.map(i => i.labels[0].textContent)).size, 3, t.id);
      assert.ok(inputs.every(i => i.labels[0].textContent.trim() && !i.checked), t.id);
      assert.doesNotMatch(panel.textContent, /undefined|NaN|\[object Object\]/, t.id);
      assert.equal(panel.querySelector('[data-action],[data-answer],form,button:not([type=button])'), null, t.id);
      const check = panel.querySelector('[data-written-action=check]');
      const model = panel.querySelector('.written-solution');
      const review = panel.querySelector('.written-review');
      const feedback = panel.querySelector('.written-feedback');
      assert.ok(model.hidden && !model.open && review.hidden, t.id);
      inputs.forEach(i => i.click());
      check.click();
      assert.ok(model.hidden && !model.open && review.hidden, t.id);
      const trap = panel.querySelector('input[aria-invalid=true]');
      traps.add(inputs.indexOf(trap));
      assert.equal(trap.value, 'trap', t.id);
      assert.equal(window.document.activeElement, trap, t.id);
      assert.ok(feedback.textContent.includes(panel.querySelector('input[value=reason]').labels[0].textContent), t.id);
      trap.click();
      check.click();
      assert.ok(!model.hidden && model.open && !review.hidden, t.id);
      assert.match(feedback.textContent, /Ловушка найдена/, t.id);
      assert.match(model.textContent, /Пример разбора/, t.id);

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
      rows.find(r => r !== wrong[0]).click();
      assert.ok(fix.hidden, t.id);
      wrong[0].click();
      assert.ok(!fix.hidden, t.id);
      assert.equal(fix.textContent, t.steps[rows.indexOf(wrong[0])].solution, t.id);

      const proof = review.querySelector('.written-proof');
      assert.equal(!!proof, !!t.assessAllSteps, t.id);
      if (!proof) continue;
      proofs++;
      const line = id => proof.querySelector('[data-line="' + id + '"]');
      line(1).click();
      assert.match(proof.querySelector('[role=status]').textContent, /позже/, t.id);
      line('trap').click();
      assert.match(proof.querySelector('[role=status]').textContent, /противоречие/, t.id);
      assert.equal(proof.querySelectorAll('li').length, 0);
      t.steps.forEach((_, i) => line(i).click());
      assert.deepEqual([...proof.querySelectorAll('li')].map(li => li.textContent), t.steps.map(p => p.solution));
      const again = proof.querySelector('[data-written-action=again]');
      assert.ok(!again.hidden);
      again.click();
      assert.equal(proof.querySelectorAll('li').length, 0);
      assert.ok(!line(0).hidden && !line('trap').hidden);
    }
  }
  assert.equal(full.size, 40);
  assert.equal(count, 246);
  assert.equal(proofs, 14);
  assert.equal(traps.size, 3);
  assert.equal(window.localStorage.length, 0);
  assert.equal(JSON.stringify(bank), before);
  window.close();
});

test('Gaps permit comparison, a false claim blocks it even after a retry, and wording is not used as an answer key', () => {
  const {window, mount} = fixture();
  const lesson = bank.lessons.find(l => l.id === 'g5-units');
  const task = lesson.tasks.find(t => t.id === 'g5-units-5');
  const panel = mount(lesson, task);
  const check = panel.querySelector('[data-written-action=check]');
  const model = panel.querySelector('.written-solution');
  const feedback = panel.querySelector('.written-feedback');
  const trap = panel.querySelector('input[value=trap]');
  const valid = panel.querySelector('input[value=setup]');
  assert.match(valid.labels[0].textContent, /сантиметрах/);
  check.click();
  assert.match(feedback.textContent, /пропущенные/);
  assert.ok(model.open && !model.hidden);
  valid.click();
  assert.ok(model.hidden);
  check.click();
  assert.match(feedback.textContent, /пропущенные/);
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
