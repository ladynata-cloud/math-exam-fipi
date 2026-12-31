import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clusters, tasks, linearNine, quadraticThirteen, criteria} from '../likbez/oge-content.js';
import {drills} from '../likbez/oge-drills.js';

const read = path => readFileSync(new URL('..' + path, import.meta.url), 'utf8');
const format = x => typeof x === 'number' ? String(+x.toFixed(8)).replace('.', ',') : x;
function check(steps, expected) {
  assert.deepEqual(steps.map(step => step.answer), expected.map(format));
  for (const {prompt, hint, choices, answer, trap, relatedTraps = []} of steps) {
    assert.ok(prompt && hint && hint !== prompt, prompt);
    if (choices) {
      assert.equal(new Set(choices).size, choices.length, prompt);
      assert.ok(choices[Number(answer)-1], prompt);
    }
    for (const id of [trap, ...relatedTraps].filter(Boolean)) assert.ok(drills[id], id);
  }
}

test('All 24 gate answers, including the shared geometry check', () => {
  const {a,b,c,d,e,f,g} = clusters;
  check(a.gate, [2.4*.05, 12.18/6, 800*.85, Math.ceil(24.2/3)]);
  check(b.gate, ['1/12', Math.max(-1.38,-1.4), (-3)**2-2*(-5), 5-2-(-4)]);
  check(c.gate, [(12-4)/2, 2, (23-32)/1.8, 5*3+1]);
  check(d.gate, [(-3)**2-4*2*(-5), '1/3', '0;7', 8/(2*(-2))]);
  check(e.gate, [24/60, 12+9*3, 12/4-12/6, 15*.12]);
  check(f.gate, [(180-53)/2, (7+15)*9/2, 3*4/(5-3), Math.sqrt(25**2-24**2)]);
  assert.equal(g.gate, f.gate);
  for (const {gate} of Object.values(clusters)) {
    for (const {answer, trap, feedback} of gate) {
      assert.ok(trap && Object.keys(feedback).length);
      assert.ok(!Object.hasOwn(feedback, answer), trap);
    }
  }
});

test('Seven modules cover all 25 lessons and 54 skills with criteria and practice', () => {
  const course = read('/trainers/oge-course/index.html');
  const numbers = Array.from({length:25}, (_,i) => i+1);
  const taught = new Set(Object.values(clusters).flatMap(c => c.numbers));
  assert.equal(Object.keys(clusters).length, 7);
  assert.deepEqual(taught, new Set(numbers));
  const skills = new Set();
  for (const task of [...numbers.map(n => tasks[n]), linearNine, quadraticThirteen]) {
    assert.ok(task.title && task.prompt && task.steps.length >= 2 && task.steps.length <= 3);
    assert.ok(course.includes(task.url.slice('/trainers/'.length)), task.url);
    assert.doesNotMatch(read(task.url), /http-equiv=["']?refresh/i);
    assert.equal(task.steps[0].trap, undefined);
    for (const {trap} of task.steps) if (trap) assert.ok(task.traps.includes(trap), trap);
    for (const id of task.traps) {
      assert.ok(task.criteria[id], id);
      skills.add(id);
    }
  }
  assert.equal(skills.size, 54);
  assert.deepEqual(skills, new Set(Object.keys(criteria)));
  assert.deepEqual(skills, new Set(Object.keys(drills)));
});

test('Step answers and one-based method choices for all KIM examples', () => {
  const discriminant = (-7)**2-4*2*(-4);
  const x0 = -6/2;
  const velocity = (-5+Math.sqrt(5**2+4*15*5/(15/60)))/2;
  const product = 14**2-151;
  const answers = {
    1: [2, 9*2**2, Math.ceil(36/5)],
    2: [3, 215*.65],
    3: [1, 2418/6],
    4: [2, 24000*.85+900],
    5: [3, 21/15, 21/15*60],
    6: [2, '1/2', (5/6-1/3)/(2/5)],
    7: [1, Math.floor(Math.sqrt(53)), 3],
    8: [2, (-4)**2-4**2, Math.sqrt(9*16)],
    9: [3, discriminant, (7+Math.sqrt(discriminant))/4],
    10: [1, 3/25, 1-3/25],
    11: [2, x0, x0**2+6*x0+5],
    12: [3, 1.8e3, 1.8e3/6**2],
    13: [1, 2, 3],
    14: [3, 8-1, 32-3*7],
    15: [2, 180-64, (180-64)/4],
    16: [1, 3, 75/2],
    17: [2, (13+21)/2, 17*8],
    18: [3, 7-1, (7-1)*(9-1)/2],
    19: [1, 13],
    20: [2, 2, '3;4'],
    21: [1, 15/60, velocity],
    22: [3, 2+3],
    23: [2, 4*6, 4*6/(10-4)],
    24: [2, 1, 3],
    25: [1, Math.cos(2*Math.PI/3), (14+Math.sqrt(14**2-4*product))/2]
  };
  for (const [n, task] of Object.entries(tasks)) check(task.steps, answers[n]);
  check(linearNine.steps, [1, 5*4+3, 4*(5-3)+3]);
  check(quadraticThirteen.steps, [2, 1, 3]);
  assert.equal(quadraticThirteen.steps[2].choices[2], '[0; 3]');
  assert.equal(tasks[13].steps[2].choices[2], '(−∞; −4]');
});
