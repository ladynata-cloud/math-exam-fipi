'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../ege-profil/rehearsal/event-transfer.js');
const numbers = text => text.match(/\d+(?:,\d+)?/g).map(s => Number(s.replace(',', '.')));
const rounded = value => Math.round(value * 10000) / 10000;
function check(q, steps, mistake) {
  assert.deepEqual(q.steps.map(s => s[2]), steps.map(rounded), q.prompt);
  assert.equal(q.answer, rounded(steps.at(-1)));
  assert.equal(q.mistake[0], rounded(mistake));
  assert.ok(q.answer >= 0 && q.answer <= 1);
  assert.equal(new Set(q.methods.map(([text]) => text)).size, 3);
}
test('№4 · дополнение и строгие границы в напечатанном условии', () => {
  for (let i=0; i<3; i++) {
    const rest = bank.evRest(i), other = bank.evOther(i), range = bank.evRange(i);
    const [total, first] = numbers(rest.prompt);
    check(rest, [total-first, 1-first/total], first/total);
    const [p] = numbers(other.prompt);
    check(other, [100*p, 1-p], p);
    const [a, below, b, above, left, right] = numbers(range.prompt);
    assert.deepEqual([left,right], [a,b-1]);
    assert.ok(above > below && above <= 1 && below >= 0);
    check(range, [1-above, above-below], above);
  }
});
test('№5 · независимые исходы, включая перебор шестнадцати последовательностей', () => {
  for (let i=0; i<3; i++) {
    const both = bank.evBoth(i), any = bank.evAny(i), order = bank.evOrder(i);
    const [p,q] = numbers(both.prompt);
    check(both, [100*p,p*q], p+q);
    const [a,b] = numbers(any.prompt);
    check(any, [1-a,(1-a)*(1-b),a+b-a*b],a*b);
    const [success] = numbers(order.prompt);
    const desired = order.prompt.match(/«([^»]+)»/)[1];
    let exact = 0, anyTwo = 0, sum = 0;
    for (let mask=0; mask<16; mask++) {
      const events = Array.from({length:4}, (_,j) => mask & (1<<j) ? 'успех' : 'сбой');
      const probability = events.reduce((x,event) => x*(event==='успех'?success:1-success),1);
      if (events.join(', ')===desired) exact += probability;
      if (events.filter(x => x==='успех').length===2) anyTwo += probability;
      sum += probability;
    }
    assert.equal(rounded(sum),1);
    assert.ok(exact>0);
    check(order, [1-success,success*(1-success),exact],anyTwo);
  }
});
