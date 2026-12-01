'use strict';

const assert = require('node:assert/strict');
const { check } = require('./check.js');
const [guided, independent, reverse, leading] = require('./practice-split-middle.json');

for (const [task, equivalent, expanded, wrong] of [
  [guided, '(x+1)(2x+3)', '2x^2+5x+3', '(2x-3)(x+1)'],
  [independent, '(x+2)(3x+4)', '3x^2+10x+8', '(3x+4)(x-2)']
]) {
  assert(check(equivalent, task));
  assert(!check(expanded, task));
  assert(!check(wrong, task));
  for (const part of task.steps) assert(check(part.answer, part));
}
assert(check('3;2', guided.steps[1]));
assert(check('6;4', independent.steps[0]));
assert(check('3;10;-8', reverse));
assert(!check('(3x-2)(x+4)', reverse));
assert(!check('3;-8;10', reverse));
assert(!check('3;10;8', reverse));
for (const equivalent of ['-2(x-3)(x+1/2)', '(3-x)(2x+1)', '(-2x-1)(x-3)']) {
  assert(check(equivalent, leading));
}
for (const error of ['(x-3)(x+1/2)', '2(x-3)(x+1/2)', '-2x^2+5x+3']) {
  assert(!check(error, leading));
}
for (const part of leading.steps) assert(check(part.answer, part));
assert(check('-1,5', leading.steps[1]));
for (let x = -10; x <= 10; x++) {
  assert(-2 * (x - 3) * (x + 0.5) === -2 * x * x + 5 * x + 3);
}
console.log('Passed factor order, required factored form, signed coefficients and step responses.');
