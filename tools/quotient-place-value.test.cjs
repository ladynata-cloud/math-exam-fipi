'use strict';
// Requires jsdom 26.1.0 from the learning-quality workflow.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const base = path.join(__dirname, '../trainers/oge-basics');
const source = file => fs.readFileSync(path.join(base, file), 'utf8');
const lessonPage = 'multiplication-division/long-division-zero-in-quotient';
const tick = () => new Promise(resolve => setImmediate(resolve));
const original = 'Без нуля цифры частного сдвинутся и число станет в 10 раз меньше.';
const prompt = 'Что произойдёт, если в 201 пропустить 0?';

async function mount(t, id, managed = false, book = false) {
  const url = 'https://mathexam.space/trainers/oge-basics/' + id + '.html' + (managed ? '?learning=1' : '');
  const dom = new JSDOM(source(lessonPage + '.html'), {url, runScripts:'outside-only'});
  t.after(() => dom.window.close());
  const w = dom.window, d = w.document;
  w.scrollTo = () => {};
  w.MathExamBookEdition = book;
  // Load the local public renderer and the real teaching scripts. Replace
  // only the connection to the teacher's board with a test registration.
  let adapter;
  const append = d.head.append.bind(d.head);
  d.head.append = element => {
    if (element.tagName !== 'SCRIPT') return append(element);
    const file = new URL(element.src).pathname;
    if (file === '/trainers/learning-bridge.js') w.MathExamLearning = {register(value) {adapter = value;}};
    else w.eval(source('../..' + file));
    element.onload?.();
  };
  w.eval(source('learning-loader.js'));
  for (const script of d.scripts) if (script.type !== 'application/ld+json' && !script.src) w.eval(script.textContent);
  await tick();
  assert.equal(w.MathExamRemediationManaged, managed);
  return {w, d, adapter};
}

function corrected(lead, example) {
  assert.match(lead.textContent, /две сотни/);
  assert.doesNotMatch(lead.textContent, /10 раз/);
  assert.match(example.textContent, /место десятков/);
  assert.doesNotMatch(example.textContent, /\b21\b/);
}

test('ordinary lesson corrects only the visible 201 example and still accepts 21', async t => {
  const {w, d} = await mount(t, lessonPage);
  const originalRows = JSON.stringify(w.__trainerDebug.CONFIG.lessons.zero);
  d.querySelector('[data-route="learn"]').click();
  d.getElementById('lessonNext').click();
  await tick();
  corrected(d.getElementById('lessonLead'), d.getElementById('lessonContent'));
  const choices = d.querySelectorAll('#lessonQuestion button');
  assert.equal(choices[1].textContent, 'Получится 21');
  choices[0].click();
  assert(choices[0].classList.contains('wrong'));
  choices[1].click();
  assert(choices[1].classList.contains('correct'));
  d.getElementById('lessonNext').click();
  await tick();
  assert.doesNotMatch(d.getElementById('lessonLead').textContent, /две сотни/);
  d.getElementById('lessonPrev').click();
  await tick();
  corrected(d.getElementById('lessonLead'), d.getElementById('lessonContent'));
  assert.equal(JSON.stringify(w.__trainerDebug.CONFIG.lessons.zero), originalRows);
});

for (const [slug, seed] of [['zero-in-quotient', 1], ['mixed-checkpoint', 2], ['from-simple-to-decimals', 359]]) {
  const id = 'multiplication-division/long-division-' + slug;
  test('saved work and read-only view keep the original answer IDs in ' + slug, async t => {
    const {w, d, adapter} = await mount(t, id, true);
    const saved = w.MathExamRemediation.create(id, seed);
    Object.assign(saved.taskSpec, {trainerId: 'oge-basics', id});
    const index = saved.taskSpec.lessons.findIndex(lesson => lesson.question?.prompt === prompt);
    assert(index >= 0);
    saved.state.view = 'learn';
    saved.state.lessonIndex = index;
    const before = JSON.stringify(saved);
    for (const readOnly of [false, true]) {
      adapter.applyState({...saved, readOnly});
      await tick();
      corrected(d.querySelector('.lm-card > h2 + p'), d.querySelector('.lm-lesson'));
      const right = d.querySelector('[data-choice="1"]');
      assert.equal(right.textContent, 'Получится 21');
      assert.equal(right.disabled, readOnly);
      if (!readOnly) {
        right.click();
        d.getElementById('lm-check').click();
        await tick();
        assert.equal(adapter.getState().lessonChecked[index], true);
        corrected(d.querySelector('.lm-card > h2 + p'), d.querySelector('.lm-lesson'));
      }
      assert.equal(JSON.stringify(saved), before);
    }
  });
}

test('fixed books and unrelated URLs retain their own lesson copy', async t => {
  for (const [id, fixedBook] of [[lessonPage,true], ['other',false]]) {
    const {d} = await mount(t, id, false, fixedBook);
    d.querySelector('[data-route="learn"]').click();
    d.getElementById('lessonNext').click();
    await tick();
    assert.equal(d.getElementById('lessonLead').textContent, original);
  }
});
