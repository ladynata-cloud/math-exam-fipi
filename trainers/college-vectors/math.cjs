'use strict';
// Run with node trainers/college-vectors/math.cjs. No browser or application imports.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const source = html.match(/\(function makeBank\(\)\s*\{[\s\S]*?\}\)\(\)/);
const grader = html.match(/function readValue\([\s\S]*?(?=const practiceCount\b)/);
assert(source && grader, 'Cannot find the shipped task bank or grader');
const run = code => vm.runInNewContext(code, {}, { timeout: 2000 });
const bank = run(source[0]);
const matches = run(grader[0] + '\nmatches');

// Compute independently from the coordinates in each question. Use polarization
// for the dot product, Gram's identity for area, and Sarrus for signed volume.
const sum = xs => xs.reduce((s, x) => s + x, 0);
const squares = xs => xs.map(x => x ** 2);
const norm2 = xs => sum(squares(xs));
const products = (a, b) => a.map((x, i) => x * b[i]);
const det = ([x, y, z], [u, v, w], [p, q, r]) =>
  x*v*r + y*w*p + z*u*q - z*v*p - y*u*r - x*w*q;
const basis = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const normal = (a, b) => basis.map(e => det(a, b, e));
const area2 = (a, b) => norm2(a) * norm2(b) - sum(products(a, b)) ** 2;
const area = (a, b) => Math.sqrt(area2(a, b));
const volume = (a, b, c) => Math.abs(det(a, b, c));
const coordinates = question => Array.from(question.replaceAll('−', '-')
  .matchAll(/\((-?\d+;\s*-?\d+;\s*-?\d+)\)/g), m => m[1].split(';').map(Number));

function generated(id, question) {
  const [a, b, c] = coordinates(question);
  const n = norm2(a);
  if (id === 3) return [[squares(a), n, Math.sqrt(n)], Math.sqrt(n)];
  const m = norm2(b);
  const plus = a.map((x, i) => x + b[i]);
  const minus = a.map((x, i) => x - b[i]);
  const dot = (norm2(plus) - norm2(minus)) / 4;
  const cross = normal(a, b);
  switch (id) {
    case 0: {
      const ab = minus.map(x => -x);
      return [ab, ab];
    }
    case 1: return [[plus, minus], [...plus, ...minus]];
    case 2: {
      const [, k, l] = question.replaceAll('−', '-').match(/(-?\d+)a\s*-\s*\(?(-?\d+)\)?b/);
      const result = a.map((x, i) => k*x - l*b[i]);
      return [[a.map(x => k*x), b.map(y => l*y), result], result];
    }
    case 4: return [[products(a, b), dot], dot];
    case 5: {
      assert(n > 0 && m > 0, 'Angle requires nonzero vectors');
      const angle = Math.round(Math.atan2(area(a, b), dot) * 1800 / Math.PI) / 10;
      return [[products(a, b), dot, [n, m], n*m, angle], angle];
    }
    case 6: return [[...cross, cross], cross];
    case 7: return [[...cross, products(cross, c), det(a, b, c)], det(a, b, c)];
    case 8: {
      const s = area(a, b), v = volume(a, b, c);
      return [[...cross, area2(a, b), s, products(cross, c), det(a, b, c), v], [s, v]];
    }
    default: assert.fail('Unknown exercise type');
  }
}

// Independently worked keys. Each row is one applied problem in the menu.
// Scalars are single-field steps. An array groups the fields of a single step.
const applied = [
  [ // Coordinates
    [[2, -2, 2], [-5, 6, 0]],
    [[3, -1, 3], [4, 1, 7]],
    [[4, 0, 4], [4, -4, 4]],
    [[0, 0, -9], [4, -1, -2]],
    [[21, 19, 4], [3, -6, 0]],
    [[1, -3, 1], [4, 1, -1], [3, 4, -2]]
  ],
  [ // Sums and differences
    [[5, 3, -1], [-5, -3, 1]],
    [[-2, 2, 3], [-7, 5, 1]],
    [[-1, 3, 4], [-5, 5, -2]],
    [[-1, -2, 1], [3, -5, 3]],
    [[2, 6, 0], [3, -5, 0]],
    [[2, 4, 10], [1, 2, 5], [5, -4, 3]]
  ],
  [ // Multiplication by a scalar
    [[6, -3, 3], [-2, 4, 0], [4, 1, 3]],
    [[9, -6, -3], [3, -2, -1], [1, -1, 4]],
    [-3, -12],
    [-1/4, [-2, 3/2, -1/2], [6, -9/2, 3/2]],
    [[8, -6, -2], [4, -3, -1]],
    [4, 3, 5]
  ],
  [ // Length
    [11, 7, 4], [25, 144, 12], [[9, 12], 3],
    [[4, 2, -4], 6, 6.6],
    [[-2, 2, 4], 2*Math.sqrt(6), 4*Math.sqrt(6)],
    [10, [-3/5, 0, 4/5], [-3/2, 0, 2]]
  ],
  [ // Dot product
    [[20, -2, -6], 12], [8, 8],
    [[-2, 0, 0], [-2, 3, 0], 4],
    [-50, 5, -10], [34, 46, Math.sqrt(46)],
    [[7, 5], 7/5, [7/5, 14/5, 0]]
  ],
  [ // Angles
    [16, [32, 32], 60], [[-1, 0, 0], -1, 135],
    [[6, 8, 0], 10, 26.6], [-18, 18, -1, 180],
    [-1, -1/2, 120], [[-4, 2, 9], 160.5, 19.5]
  ],
  [ // Cross product and normals
    [[2, 1, 0], [0, 1, 2], [2, -4, 2], [1, -2, 1]],
    [[1/5, 3/10, 0], [-3, 2], [-3, 2, 0]],
    [0, [-1, 6], 6], [6, [6, 0, 0], [-6, 0, 0]],
    [-6, 3, [-4, 3, 5]], [[0, -3, 4], 5, [0, -3/5, 4/5]]
  ],
  [ // Signed triple product
    [[0, -2, 2], [2, -4], 2], [7, 21, -7],
    [[0, -2, 4], 12, [5, 0, 3], 12],
    [[4, -2, 1], [-8, -2, 1], -9],
    [[-2, -1, 2], 0, [2, 1]], [[2, -4, 2], [2, -6], -3]
  ],
  [ // Areas, surfaces, volumes and heights
    [[0, 4, 3], [0, -9, 12], 15/2],
    [[0, 0, 12], 60, 60/6],
    [[0, -8, 6], 10, 35/10],
    [[0, 0, 12], 12, 6],
    [[1, 0, 1, 0, 1, 1], [-1, -1, 1], Math.sqrt(3), Math.sqrt(3)/2],
    [[0, 0, 6], 6, -24, 24, 4],
    [[6, 10, 15], 2*(6 + 10 + 15), 30],
    [[0, 0, 6], [0, -12, 9], [8, 0, 0], [6, 15, 8], 2*(6 + 15 + 8)],
    [[0, 0, 6], 3, -30, 3*5/3],
    [[0, -16, 12], 10, 3*20/10],
    [[-3, 0, 6], 3*Math.sqrt(5), 0, 0],
    [[0, 0, 12], 12, 7/2, [-7/2, 7/2]],
    [[0, 0, 6], 24, 12, 4],
    [[0, 0, 20], 120, 90],
    [[1, -1, 1], Math.sqrt(3)/2, 5, 5/6]
  ]
];

let fieldsChecked = 0, practiceSteps = 0;
function checkFields(fields, values, label) {
  const expected = Array.isArray(values) ? values : [values];
  assert.equal(fields.length, expected.length, label);
  fields.forEach((f, i) => {
    const location = label + ', ' + f.label;
    assert(Number.isFinite(f.value) && Math.abs(f.value - expected[i]) < 1e-10,
      location + ': ' + f.value + ' != ' + expected[i]);
    assert(matches(f.display, f), location + ' rejects ' + f.display);
    if (/°|градусы/.test(f.label)) assert(matches(f.display + '°', f), location + ' rejects degrees');
    assert(!matches('', f) && !matches(String(expected[i] + 1), f), location + ' accepts a wrong value');
    ++fieldsChecked;
  });
}

assert.equal(bank.length, 9);
// This same rule appears in the live lesson and in the printable sheet.
// Preserve the numerator/denominator boundary when reading stacked fractions.
const rule = bank[8].rule.replace(/<\/span>\s*<span>/g, '/')
  .replace(/<\/div>/g, ';').replace(/<[^>]*>|\s/g, '');
for (const formula of [
  'ПараллелограммS=|a×b|', 'ТреугольникS=|a×b|/2',
  'ПараллелепипедV=|(a×b)·c|', 'ТетраэдрV=|(a×b)·c|/6',
  'Высотапараллелепипедаh=V/Sосн', 'Высотатетраэдраh=3V/Sосн',
  'Sполн=2(|a×b|+|a×c|+|b×c|)'
]) assert(rule.includes(formula + ';'), 'Missing or incorrect formula: ' + formula);

bank.forEach(({ practice, exam, homework, title }, id) => {
  assert.equal(practice.length, id === 8 ? 18 : 9, title);
  assert.equal(homework.length, 2, title);
  const tasks = [...practice, exam, ...homework];
  assert.equal(new Set(tasks.map(task => task.question)).size, tasks.length, title + ': duplicate exercise');
  tasks.forEach((task, i) => {
    const label = title + ' / ' + (task.title || i + 1);
    const [steps, final] = i < 3 || i >= practice.length
      ? generated(id, task.question) : [applied[id][i - 3]];
    assert.equal(task.steps.length, steps.length, label);
    if (i < practice.length) practiceSteps += steps.length;
    task.steps.forEach((step, j) => {
      const point = label + ' / ' + (j + 1);
      checkFields(step.fields, steps[j], point);
      for (const [wrong, message] of step.errors || []) {
        assert(message.trim() && !matches(String(wrong), step.fields[0]), point + ': invalid hint');
      }
    });
    if (final !== undefined) checkFields(task.final, final, label + ' / final');
  });
});

const geometry = bank[8].practice;
const last = i => geometry[i].steps.at(-1).fields[0];
assert(matches('15/2', last(3)) && matches('7,5', last(3)) && matches('35/10', last(5)));
assert(matches('√3/2', last(7)) && matches('sqrt(3)/2', last(7)) && matches('5/6', last(17)));
for (const invalid of ['6°', '1 5', 'sqrt(5', '1/0']) {
  for (const value of [6, 15, Math.sqrt(5), 0]) {
    assert(!matches(invalid, { value, kind: 'exact' }), 'Accepted ' + invalid);
  }
}
console.log('COLLEGE_VECTORS_MATH_OK', { practiceSteps, fieldsChecked });
