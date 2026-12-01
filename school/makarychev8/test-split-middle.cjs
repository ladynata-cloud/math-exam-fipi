'use strict';

const assert = require('node:assert/strict');
const { check } = require('./check.js');
const [guided, independent, reverse] = require('./practice-split-middle.json');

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
console.log('Passed factor order, required factored form, signed coefficients and step responses.');
