'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const lesson = require('../../equations/linear-pilot/group-balance-core');

test('distribution and roots match an independent integer oracle', () => {
  const expected = [[2, 5, 1, 3], [3, 4, 4, 2], [2, 7, 2, 4]];
  assert.equal(lesson.tasks.length, expected.length);
  for (const [i, [count, amount, add, root]] of expected.entries()) {
    const task = lesson.tasks[i];
    assert.equal(task.root, root);
    for (let x = -10; x <= 10; x++) {
      const grouped = Array(count).fill(amount - x).reduce((a, b) => a + b);
      assert.equal(task.left(x), grouped);
      assert.equal(task.right(x), x + add);
      assert.equal(grouped === x + add, x === root);
    }
    for (const text of [task.expanded, '-' + count + 'х + ' + (count * amount),
      (count * amount) + ' - ' + count + ' * x']) assert.equal(lesson.checkExpansion(task, text), 'correct');
    assert.equal(lesson.checkExpansion(task, count * amount + '−x'), 'single');
    assert.equal(lesson.checkExpansion(task, count * amount + '+' + count + 'x'), 'sign');
    for (const bad of ['', '−', '12−3xx', '12−3x/0', task.equation]) {
      assert.notEqual(lesson.checkExpansion(task, bad), 'correct');
    }
  }
});

test('a root must use the entire numeric entry', () => {
  for (const input of ['2', ' 2 ', '+2', '2,00']) assert.equal(lesson.integer(input), 2);
  for (const input of ['', ' ', '2x', '2.7', '2e2', '2/3', 'Infinity']) assert.equal(lesson.integer(input), null);
});
