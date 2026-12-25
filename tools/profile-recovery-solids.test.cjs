'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {matches} = require('../ege-profil/rehearsal/practice.js');
const solids = require('../ege-profil/rehearsal/solid-transfer.js');
const events = require('../ege-profil/rehearsal/event-transfer.js');
const chance = require('../ege-profil/rehearsal/chance-transfer.js');
const numbers = text => Array.from(text.matchAll(/\d+(?:,\d+)?/g), m => Number(m[0].replace(',', '.')));

// Recreate the second misconception from quantities in the visible prompt.
// Each check also names the part of the reasoning that should be reconsidered.
const shapes = {
  soCubeVolume: [a => 6 * a * a, /гранях/],
  soCubeEdge: [v => v / 6, /число граней/],
  soCubeVolumeScale: [k => k, /длины ребра/],
  soCubeAreaScale: [k => k, /площади одной грани/],
  soCubeNew: [(k, v) => k * v, /одном направлении/],
  soSphereScale: [k => k * k * k - 1, /прибавка/],
  soCubeArea: [a => 5 * a * a, /пяти граней/],
  soPrismVolume: [(a, b, h) => a * h + b * h, /двух боковых граней/],
  soPrismSide: [(a, b, c, h) => a * h + b * h, /гипотенузы/],
  soPrismHeight: [(a, b, v) => v / (a + b + a + b), /периметр/],
  soPrismBase: [(mm, v) => mm * v / 10, /произведение/],
  soPyramidVolume: [(a, h) => a * a * h / 2, /половина/],
  soPyramidHeight: [(area, v) => v / (3 * area), /ещё раз/],
  soPyramidCompare: [v => v / 2, /половина/],
  soPyramidBase: [(v, h) => v * h, /умножении/],
  soCylinderVolume: [(r, h) => (r + r) * h, /боковая площадь/],
  soCylinderDiameter: [(d, h) => d * h, /боковой поверхности/],
  soConeVolume: [(r, h) => r * h, /радиуса на высоту/],
  soCylinderHeight: [(v, r) => v / (r + r), /длину окружности/],
  soCylinderRadius: [(v, h) => Math.sqrt(4 * v / h), /диаметром/],
  soCylinderSide: [(r, h) => h * r, /радиуса на высоту/],
  soCylinderArea: [(r, h) => r * (h + h + r), /один круг/],
  soConeSide: [(d, l) => d * l, /диаметра/],
  soConeArea: [(d, l) => d * (l + d) / 2, /два круглых основания/],
  soConeHeight: [(r, l) => l - r, /разность длин/],
  soConeSlant: [(r, h) => r + h, /сумма длин/],
  soSphereArea: [r => 4 * r * r * r / 3, /объём шара/],
  soSphereDiameter: [d => 4 * d * d, /диаметра вместо радиуса/],
  soSphereVolume: [r => 4 * r * r * r, /знаменатель/],
  soSphereRadius: [s => s, /квадратных сантиметрах/],
  soCut: [(a, b, h, cut) => cut === undefined ? a ** 3 - b * b : a * b * h - cut * cut, /площадь грани/],
  soTube: [(outer, inner, h) => outer * outer * h, /сплошного/],
  soJoin: [(h, k, r) => (r * r * h + r * r * k) / 3, /только верхней части/]
};

function assertTrap(q, expected, clue) {
  const {trap: [value, message]} = q.recovery;
  assert.equal(value, expected, q.prompt);
  assert.match(message, clue, q.prompt);
}

test('№3 · новая ошибка вычисляется из указанных размеров, в том числе при смене единиц', () => {
  assert.deepEqual(new Set(Object.keys(shapes)), new Set(Object.keys(solids)));
  for (const [key, [evaluate, clue]] of Object.entries(shapes)) {
    for (let i = 0; i < 3; i++) {
      const q = solids[key](i);
      const values = numbers(q.prompt);
      if (key === 'soPyramidHeight' && q.prompt.startsWith('Основание')) values[0] **= 2;
      assertTrap(q, evaluate(...values), clue);
    }
  }
});

test('№3 · одно число подходит и площади кольца без π, и неверному объёму', () => {
  const tube = solids.soTube(0);
  const [outer, inner, length] = numbers(tube.prompt);
  const ring = outer * outer - inner * inner;
  assert.equal(tube.steps[1][2], ring);
  assert.equal((outer - inner) ** 2 * length, ring);
  assert.equal(tube.mistake[0], ring);
  assert.match(tube.mistake[1], /площади кольца.*квадраты радиусов.*длину трубы/);
  assert(!numbers(tube.mistake[1]).includes(tube.answer));
  assert.match(tube.recovery.resume[1], /площадь кольца.*умножь.*длину трубы/);
  assertTrap(tube, outer * outer * length, /сплошного цилиндра.*Вычти объём отверстия/);
  for (const i of [1, 2]) assert.match(solids.soTube(i).mistake[1], /возвести в квадрат толщину/);
});

test('№3, 5 · совпадение величин и выбор из конверта после сокращения дроби', () => {
  const box = solids.soCubeArea(1);
  const [edge] = numbers(box.prompt);
  assertTrap(box, edge ** 3, /пяти граней в см².*объём коробки в см³/);
  for (const scale of [solids.soSphereScale(0), solids.soCubeNew(0)]) {
    assert.equal(numbers(scale.prompt)[0], scale.steps[0][2]);
    assert.match(scale.recovery.resume[0], /множитель роста.*совпадает с показателем/);
  }
  const draw = chance.pDraw(1);
  const [value, message] = draw.recovery.trap;
  for (const equivalent of ['5/7', '10/14', '15/21']) assert(matches(equivalent, value));
  assert.deepEqual(numbers(message), numbers(draw.prompt).reverse());
  assert.match(message, /Уменьши оба количества/);
});

test('№4–5 · неверное событие, проценты и число множителей в серии', () => {
  const round = x => Math.round(x * 10000) / 10000;
  for (let i = 0; i < 3; i++) {
    const rest = events.evRest(i), other = events.evOther(i), range = events.evRange(i);
    const both = events.evBoth(i), any = events.evAny(i), order = events.evOrder(i);
    const [total, known] = numbers(rest.prompt);
    assert.notEqual(known, total / 2);
    assertTrap(rest, 1 / 2, /равных размерах/);
    assertTrap(other, round(100 * (1 - numbers(other.prompt)[0])), /процент/);
    const [a, below, b, above] = numbers(range.prompt);
    assertTrap(range, round(below + above), /сумма/);
    assert.deepEqual(numbers(range.recovery.trap[1]), [a, b]);
    const [p, q] = numbers(both.prompt);
    assertTrap(both, round(p + q - p * q), /хотя бы одного/);
    const [u, v] = numbers(any.prompt);
    assertTrap(any, round(u + v), /дважды/);
    assert(u + v > 1);
    const [ok] = numbers(order.prompt);
    const sequence = order.prompt.match(/«([^»]+)»/)[1];
    assert(order.recovery.trap[1].includes(sequence));
    const missing = sequence.split(', ');
    missing.splice(missing.indexOf('сбой'), 1);
    assertTrap(order, round(missing.reduce((x, y) => x * (y === 'сбой' ? 1 - ok : ok), 1)), /одного сбоя/);
  }
});

test('№4–5 · знаменатель в заданной группе, неполное условие и неверные веса', () => {
  const book = chance.pCount(0), lotto = chance.pCount(1), hall = chance.pCount(2);
  const [hard, soft] = numbers(book.prompt), [start, end, digit] = numbers(lotto.prompt);
  const [front, big, rear, small] = numbers(hall.prompt);
  assertTrap(book, hard / soft, /между собой/);
  const tickets = Array.from({length: end - start + 1}, (_, i) => i + start);
  assertTrap(lotto, tickets.filter(n => n % 10 === digit).length / tickets.length, /нулём/);
  assertTrap(hall, front * big / (front * big + rear * small), /переднюю/);
  for (let i = 0; i < 3; i++) {
    const exact = chance.pExact(i), given = chance.pGiven(i), draw = chance.pDraw(i), total = chance.pTotal(i);
    const [n, success] = numbers(exact.prompt);
    const space = 10 ** n;
    let positive = 0;
    for (let code = 0; code < space; code++) {
      if (Array.from(String(code).padStart(n, '0')).some(d => Number(d) < success * 10)) positive++;
    }
    assertTrap(exact, positive / space, /хотя бы одного/);
    const [all, group, marked] = numbers(given.prompt);
    assertTrap(given, [group / all, marked / group, marked / all][i], [/школьник/, /художественных/, /кассовые/][i]);
    const [before, target] = numbers(draw.prompt);
    assertTrap(draw, target / before, [/отложили/, /полного конверта/, /первой жеребьёвкой/][i]);
    const [, first, second] = numbers(total.prompt);
    assertTrap(total, Math.round(100 * (first + second)) / 100, /сумма/);
  }
});

test('№3–5 · новые ошибки и продолжения различимы, числовой ответ не напечатан в подсказке', () => {
  let count = 0, partials = 0;
  for (const make of Object.values({...solids, ...events, ...chance})) {
    for (let i = 0; i < 3; i++) {
      const q = make(i);
      const {trap: [value, message], resume} = q.recovery;
      let denominator = 1;
      while (denominator <= 10000 && Math.round(value * denominator) / denominator !== value) denominator++;
      assert(denominator <= 10000, q.prompt);
      const equivalent = (2 * Math.round(value * denominator)) + '/' + (2 * denominator);
      assert(matches(equivalent, value), q.prompt);
      for (const other of [q.mistake[0], ...q.steps.map(step => step[2])]) {
        assert(!matches(equivalent, other), q.prompt);
      }
      assert.equal(resume.length, q.steps.length - 1);
      assert.equal(new Set([message, ...resume]).size, q.steps.length);
      for (const text of [message, ...resume]) {
        assert.doesNotMatch(text, /NaN|undefined|Infinity|Пока не совпало|промежуточный результат/i);
        assert(!numbers(text).includes(q.answer), q.prompt);
      }
      count++;
      partials += resume.length;
    }
  }
  assert.deepEqual([count, partials], [132, 192]);
});
