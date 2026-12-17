'use strict';
const assert = require('node:assert/strict');
const M = require('../school/math');
const five = require('../school/vilenkin5-math');
const six = require('../school/vilenkin6-math');
const models = require('../school/vilenkin6-models');
const number = x => typeof x === 'object' ? x.n / x.d : Number(x);
function noConflict(task) {
  for (const item of [task, ...task.steps]) {
    for (const error of item.errors || []) {
      assert.notEqual(number(error.value), number(item.answer), item.prompt);
    }
  }
}

const variants = 120;
for (const key of ['division-column','remainder-pack','area-grid','area-cut','area-units','solid-surface','volume-layers','angle-measure','project-room','formula-perimeter']) {
  const id = 'v5f-' + key;
  for (let seed = 0; seed < variants; seed++) {
    const t = five.generate(id, seed, M, null, { byId: { [id]: {} } });
    noConflict(t);
    if (key === 'remainder-pack') {
      assert.ok(t.errors.some(e => number(e.value) === t.data.quot && e.text.includes(String(t.data.quot * t.data.divisor))));
    }
    if (key === 'area-units') {
      assert.ok(t.errors.some(e => e.text.includes('1 ' + t.data.unit.slice(0,-1) + ' ')));
    }
  }
}

// The exploratory model must begin with the same givens as the exercise.
// A model for the inverse problem should not pre-fill the required value.
for (const key of ['meaning','convert','common','part','small','whole','ratio','discount','increase','reverse','chain']) {
  for (let seed = 0; seed < variants; seed++) {
    const t = six.generate('v6f-percent-' + key, seed, M);
    noConflict(t);
    const fields = models.spec(t.model);
    const inputs = Object.fromEntries(fields.map(f => [f.key, f.value]));
    assert.equal(models.investigate(t.model, inputs).target, number(t.answer), t.prompt);
    if (key === 'part') assert.match(models.investigate(t.model, inputs).caption, /Если доля больше 100 %/);
    if (key === 'small' && number(t.data.percent) < 1) assert.match(t.steps[1].inputPrompt, /умножить/);
    if (key === 'reverse' || key === 'whole') {
      assert.deepEqual(inputs, { known: number(key === 'reverse' ? t.data.after : t.data.part) });
    }
    if (key === 'ratio') assert.deepEqual(inputs, { part: number(t.data.part) });
    if (key === 'convert' && t.data.direction) assert.deepEqual(inputs, { fraction: number(t.data.percent) / 100 });
    if (key === 'chain') {
      const result = models.investigate(t.model, { total: 1000, rise: 20, drop: 20 });
      assert.equal(result.target, 960);
      const baseError = (t.data.total * t.data.p2) / 100;
      assert.ok(t.steps[1].errors.some(e => number(e.value) === baseError));
    }
  }
}
console.log('PASS Vilenkin 5–6 feedback and matching model inputs for ' + (21 * variants) + ' tasks');
