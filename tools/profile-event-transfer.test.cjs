'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../ege-profil/rehearsal/event-transfer.js');
const {feedback} = require('../ege-profil/rehearsal/practice.js');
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
    assert.match(range.prompt, /N принимает только целые значения/);
    assert.deepEqual([left,right], [a,b-1]);
    assert.ok(above > below && above <= 1 && below >= 0);
    check(range, [1-above, above-below], above);
  }
});
test('№5 · при равных шансах подсказка различает события без подстановки ответа', () => {
  const order = bank.evOrder(1), any = bank.evAny(2);
  for (const step of [-1, 2]) {
    const cue = feedback(order, '1/4', step);
    assert.ok(cue.help);
    assert.match(cue.message, /успех, сбой.*два успеха/);
    assert.doesNotMatch(cue.message, /0[.,]0625|1\/16/);
    assert.equal(feedback(order, '1/16', step), null);
    const other = feedback(any, '7/20', step);
    assert.ok(other.help);
    assert.match(other.message, /оба ростка.*только второй.*только первый/);
    assert.doesNotMatch(other.message, /0[.,]85|17\/20/);
    assert.equal(feedback(any, '17/20', step), null);
  }
  assert.match(feedback(any, '1/2', 1).message, /шансы.*равны/);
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
