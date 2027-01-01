'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const window = {};
for (const name of ['quick-lessons.js', 'quick-labs.js']) {
  const file = path.join(__dirname, '..', 'ege-baza', name);
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), { window }, { filename: name });
}
const { BaseQuickLessons: lessons, BaseQuickLab: render } = window;

// Independent reference cases. In particular, swapping duplicate traps and
// answers, or reordering the answer buttons, must break this contract.
const expected = {
  budget: [1, '6', Math.floor(340 / 45), Math.ceil(94 / 30), Math.floor(480 / 55)],
  signs: [4, '31', 25 + 12, 9 - 6, 49 + 9],
  tickets: [5, '0,72', 28 / 40, 13 / 50, 11 / 20],
  tangent: [7, '0,7', -6 / 8, 6 / 4, -2 / 5],
  height: [9, '6', 6 * 5 / 2, 7 * 3 / 2, 5 * 4 / 2],
  water: [11, '12', 72 / 4, 9 * 9, 81 / 9],
  midpoint: [12, '9', 52 / 4, 7 * 3, 24 * 4 / 3],
  cone: [13, '15', 5 * 13, 8 * 10, 12 * 20],
  decimal: [14, '41,8', 2.7 + 480 / 6, 0.9 + 180 / 4, 3.6 + 240 / 8],
  percent: [15, '160', 2400 * 100 / 80, 920 * 100 / 115, 34800 * 100 / 87],
  log: [16, '30', 8 * 7, 9 * 5, 7 * 4],
  root: [17, '5', 6, 7, 8],
  axis: [18, '1/a', '2431', '4123', '2413'],
  speed: [20, '15', 72 / 5, 45 / 3, 120 / 6],
  cuts: [21, '11', 7 + 5 + 1, 7 + 6 - 2 + 1, (14 - 6) + 1]
};

function validText(value) {
  assert.equal(typeof value, 'string');
  assert.ok(value.trim());
  assert.doesNotMatch(value, /NaN|undefined|Infinity|\[object Object\]|\$\{/);
}

test('every exam position has a stable, unique lesson and four distinct bets', () => {
  assert.deepEqual(Array.from(lessons, l => l.id), Object.keys(expected));
  for (const lesson of lessons) {
    const { number, id, question, title, options, correct, explain, lab } = lesson;
    [title, question, explain, lab.label, ...options].forEach(validText);
    assert.equal(number, expected[id][0]);
    assert.equal(options.length, 4);
    assert.equal(new Set(options).size, 4);
    assert.equal(options[correct], expected[id][1]);
    assert.equal(lab.starts.length, 4);
    assert.ok(lab.max > lab.min && lab.step > 0);
    for (const start of [lab.value, ...lab.starts]) {
      assert.ok(start >= lab.min && start <= lab.max);
      const ticks = (start - lab.min) / lab.step;
      assert.ok(Math.abs(ticks - Math.round(ticks)) < 1e-8);
    }
  }
});

for (const { id, variants } of lessons) {
  test(`${id} — practice answers, error signatures and reverse checks`, () => {
    assert.deepEqual(Array.from(variants, v => v.answer), expected[id].slice(2));
    assert.equal(new Set(variants.map(v => v.question)).size, variants.length);
    for (const v of variants) {
      [v.question, v.hint, v.solution].forEach(validText);
      assert.ok(Number.isFinite(Number(v.answer)));
      assert.ok(Object.keys(v.traps).length >= 2);
      for (const [key, response] of Object.entries(v.traps)) {
        assert.equal(String(Number(key)), key);
        assert.notEqual(Number(key), Number(v.answer));
        validText(response);
      }
      for (const x of [0, 1, 10, 100, -1, -0.25, 1234, 98765.4321]) {
        validText(v.reverseCheck(x));
      }
      assert.notEqual(v.reverseCheck(10), v.reverseCheck(100));
    }
  });
}

test('extraneous roots satisfy the squared equation only', () => {
  const variants = lessons.find(l => l.id === 'root').variants;
  for (const [i, [a, b, extra]] of [[4, 12, -2], [3, 28, -4], [5, 24, -3]].entries()) {
    const { answer, traps, reverseCheck } = variants[i];
    assert.equal(Math.sqrt(a * answer + b), answer);
    assert.equal(Math.sqrt(a * extra + b), -extra);
    assert.ok(traps[extra]);
    assert.match(reverseCheck(-100), /под корнем/i);
  }
});

test('all three orderings hold across their intervals and catch inversions', () => {
  const variants = lessons.find(l => l.id === 'axis').variants;
  for (let k = 1; k < 100; k++) {
    const t = k / 100;
    for (const [i, numbers] of [
      [t * t, -1 / t, -(t ** 3), -t],
      [t * t, t, 1 / t, t ** 3],
      [-t, -((1 / t) ** 3), 1 / (t * t), -1 / t]
    ].entries()) {
      const code = numbers.map((_, index) => index + 1)
        .sort((a, b) => numbers[a - 1] - numbers[b - 1]).join('');
      assert.equal(variants[i].answer, code);
      assert.match(variants[i].reverseCheck(code.split('').reverse().join('')), /пару/);
      assert.match(variants[i].reverseCheck(1111), /одному разу/);
    }
  }
});

test('all slider positions render without invalid geometry or external references', () => {
  for (const { id, lab } of lessons) {
    let previous = '';
    const steps = Math.round((lab.max - lab.min) / lab.step);
    for (let k = 0; k <= steps; k++) {
      const html = render(id, lab.min + lab.step * k, 0);
      validText(html);
      assert.match(html, /^<svg .*viewBox="0 0 320 140".*role="img" aria-label="[^"]+"/);
      assert.match(html, /<\/svg><p>.+<\/p>$/);
      assert.doesNotMatch(html, /(?:width|height|r)="-|<script|href=|onload=/i);
      const drawing = html.slice(html.indexOf('>') + 1, html.indexOf('</svg>'));
      assert.notEqual(drawing, previous);
      previous = drawing;
    }
    for (const [i, start] of lab.starts.entries()) validText(render(id, start, i));
    assert.equal(render(id, -1e9), render(id, lab.min));
    assert.equal(render(id, 1e9), render(id, lab.max));
    assert.equal(render(id, '"><script>'), render(id, lab.value));
  }
  assert.equal(render('__proto__', 1), '');
  assert.equal(render('<script>', 1), '');
});

test('critical teaching states remain visible', () => {
  assert.match(render('budget', 7), /Не хватает 5/);
  assert.match(render('budget', 6), /Останется 35/);
  assert.match(render('percent', 150), /187,5 л/);
  assert.match(render('percent', 160), /точно у отметки/);
  assert.match(render('midpoint', 100), /rotate\(180\)/);
  assert.match(render('tangent', 0.7), /подъём на 7/);
  assert.match(render('water', 12), /Объёмы совпали/);
  assert.match(render('root', -3), /Равенство невозможно/);
  assert.match(render('root', 5), /равны 5/);
  assert.match(render('cuts', 10), /1 \+ 10 = 11/);
});
