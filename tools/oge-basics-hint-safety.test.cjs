'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const { test } = require('node:test');
const { JSDOM } = require('jsdom');
const bank = require('../trainers/oge-basics/learning-bank');
const api = require('../trainers/oge-basics/learning-contracts');
const tricks = 'multiplication-division/multiplication-tricks';
const area = 'units-area';

function numbers(text) {
  return (text.replace(/(\d)[ \u00a0\u202f](?=\d{3}\b)/g, '$1')
    .match(/\d+(?:[.,]\d+)?/g) || []).map(s => Number(s.replace(',', '.')));
}

test('both practice hints leave the last operation to the learner in every generated problem', () => {
  const counts = {};
  for (const id of [tricks, area]) {
    const seen = new Set();
    for (let seed = 1; seed <= 2500; seed++) {
      const t = bank[id](seed).task;
      if (seen.has(t.prompt)) continue;
      seen.add(t.prompt);
      counts[t.skill] = (counts[t.skill] || 0) + 1;
      const [a,b] = numbers(t.prompt);
      const answer = id === tricks ? a*b : t.skill === 'area' ? a*b/100 :
        t.skill === 'm2cm2' ? a*10000 : a/10000;
      assert.equal(t.answer, answer, t.prompt);
      for (const hint of [t.hint1,t.hint2]) {
        assert(hint.trim());
        assert(!numbers(hint).includes(answer), t.prompt + ' → ' + hint);
      }
      assert(numbers(t.solution).includes(answer), t.solution);
    }
  }
  assert.deepEqual(counts, {trick4:12,trick5:12,trick6:12,trick7:12,trick8:12,trick9:12,m2cm2:30,cm2m2:20,area:72});
});

// Complete taskSpec digests captured with the previous generated bank on d35868c.
const previous = [
  [tricks,38,1,{hint2:'6 → 12 → 24 → 48.'},'c532dd651380e8d3fa3c7fe8ac36ce626f43c05f3c53d02d0b808413c76d47d1'],
  [tricks,42,1,{hint2:'6 → 12 → 24.'},'e606aa87df2be6b79316c952fa8a3b8e3880232314fa7b94f7503efa13d61fc9'],
  [area,152,1,{hint1:'1 м² = 10 000 см².',hint2:'Умножьте на 10 000.'},'c14fc6b0a21ab8cc88e7eab5923fa0b30b29c0c3d2a0be004e6d7db2779135af'],
  [area,152,2,{hint1:'1 м² = 10 000 см².',hint2:'Умножьте на 10 000.'},'35819798721b9cf505af2c8ac3f6c6a3f20e9c233c2b753b45048f32bf61f35e'],
  [area,1200,1,{hint2:'250 см = 2,5 м.'},'4bb65ea9ecfcbefccd63ea63fdbdb95e3b4b96931df3458d67be6b12ffe4cfae'],
  [area,1200,2,{hint2:'250 см = 2,5 м.'},'7468a70baab4bf58c960925ce909ed5183729a53ef00434225a21f1c8c7ccb20']
];

test('saved attempts render current hints and reject mixed or altered envelopes', t => {
  const dom = new JSDOM('<main id="learning-remediation-root"></main>', {runScripts:'outside-only'});
  t.after(() => dom.window.close());
  const { window } = dom;
  let bridge;
  window.MathExamRemediationManaged = true;
  window.MathExamRemediation = api;
  window.MathExamLearning = {register(value) { bridge = value; }};
  window.LearningScaffolds = require('../trainers/oge-basics/learning-scaffolds');
  for (const file of ['basics-help.js','learning-managed.js']) {
    window.eval(fs.readFileSync(require.resolve('../trainers/oge-basics/' + file),'utf8'));
  }
  const $ = selector => window.document.querySelector(selector);
  for (const [id,seed,generatorVersion,hints,hash] of previous) {
    const current = api.create(id,seed,{generatorVersion});
    const safe = bank[id](seed).task;
    Object.assign(current.taskSpec,{trainerId:'oge-basics',id});
    current.state.answer = '17';
    const old = structuredClone(current);
    Object.assign(old.taskSpec.task,hints);
    const saved = JSON.stringify(old.taskSpec);
    assert.equal(createHash('sha256').update(saved).digest('hex'),hash);
    if (id === area && generatorVersion === 1) assert.equal(JSON.stringify(current.taskSpec),saved);
    for (const attempt of [current,old]) {
      bridge.applyState(attempt);
      assert.equal($('#lm-answer').value,'17');
      if ($('.bh-panel').hidden) $('.bh-toggle').click();
      $('#lm-hint').click();
      const shown = $('.lm-feedback.hint').textContent;
      assert(shown.includes(safe.hint2),shown);
      assert(!numbers(shown).includes(current.taskSpec.task.answer),shown);
      assert.equal(bridge.getState().answer,'17');
      assert.equal(bridge.getState().hint,2);
    }
    assert.equal(JSON.stringify(old.taskSpec),saved);
    for (const mutate of [
      s => { s.task.hint1 += '!'; }, s => { s.task.hint2 += '!'; },
      s => { s.task.answer++; }, s => { s.task.prompt += '!'; },
      s => { s.task.solution += '!'; }, s => { s.lessons[0].title += '!'; },
      s => { s.id = 'other'; }, s => { s.task.extra = true; },
      ...(hints.hint1 ? [s => { s.task.hint1 = safe.hint1; }] : [])
    ]) {
      const changed = structuredClone(old);
      mutate(changed.taskSpec);
      assert.throws(() => bridge.applyState(changed),/Условие отличается/);
    }
  }
});
