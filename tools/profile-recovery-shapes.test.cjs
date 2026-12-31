'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {matches, read} = require('../ege-profil/rehearsal/practice.js');
const bank = {
  ...require('../ege-profil/rehearsal/plane-transfer.js'),
  ...require('../ege-profil/rehearsal/triangle-transfer.js'),
  ...require('../ege-profil/rehearsal/first-transfer.js'),
  ...require('../ege-profil/rehearsal/box-transfer.js')
};

function reduced(value) {
  const [a, b] = read(value).map(Number);
  let x = a, y = b;
  while (y) [x, y] = [y, x % y];
  return [a / x, b / x];
}

function outsideRoot(n) {
  let k = Math.floor(Math.sqrt(n));
  while (n % (k * k)) k--;
  return k;
}

// Reconstruct the second wrong result using only numbers in the visible prompt.
// A pair [n,d] denotes an exact fraction. Check the misconception and the
// mathematical object named for each intermediate result, in step order.
const cases = {
  plSum: [a => 180 - a, /B и C/, /A и B/],
  plEqual: [a => [a, 2], /половина угла A/, /при основании BC/],
  plExterior: [out => [out, 2], /половина внешнего угла/, /внутренний угол ACB/],
  plRatio: [(a, b, c) => [180 * b, a + b + c], /угле B.*180° на три равные части/, /число долей/, /одной доли/],
  plBisect: [(a, b) => a + b, /сумма углов A и B/, /BAD.*ADC/],
  plParallel: [(b, a) => a + b, /A и ADE/, /угол ABC/],
  plSide: [(a, d, b) => b + (d - a), /разность DE и AB/, /BC.*EF/],
  plInside: [(ad, ab, bc) => [bc * (ab - ad), ab], /долю DB/, /AD.*AB.*DE.*BC/],
  plPerimeter: [(p, a, d) => p - a + d, /заменить только AB/, /отношение длин.*периметр/],
  plArea: [(a, d, s) => [s * a ** 2, d ** 2], /квадрат отношения AB к DE/, /длин.*квадрат/, /отношение площадей/],
  plAreaSide: [(s, large) => Math.sqrt(large), /сторона квадрата/, /площадей.*корень/, /увеличения сторон/],
  plSplit: [(ad, db) => db, /длина DB/, /сторона AB/, /стороны AC/],
  plRectangle: [(w, h) => w + h, /AB и BC/, /квадрат длины AC/],
  plHeight: [(a, b, leg) => leg, /боковой стороны AD/, /длина AH/],
  plRhombus: [(ac, bd) => [ac + bd, 2], /A через O к B/, /отрезок AO/, /длина BO/],
  plMidline: [(m, b) => 2 * (m - b), /разность оснований/, /сумма оснований/],
  plParallelogram: [s => 4 * s, /четыре треугольника/, /площадь.*ABC.*CDA/],
  plTrapezoid: [(a, b, leg) => [leg * (a + b), 2], /боковую сторону AD/, /длина AH/, /высота DH/],
  plInscribed: [ad => [ad, 2], /половина дуги AD/, /дуги ADB/],
  plCentral: [a => 2 * a, /мера дуги AD/, /вписанный угол ACB/],
  plDiameter: [d => [d, 2], /радиус/, /квадрат длины хорды BC/],
  plTangent: [(d, r) => d + r, /сумма длин OP и OT/, /квадрат длины PT/],
  plMajor: [minor => 180 - minor, /половины оборота/, /большей дуги/],
  plTangents: [(m, c, n, b) => [m * (c + b), n - m], /первого слагаемого/, /значение x/],

  gHyp: [(a, b) => a + b, /длина пути/, /квадрат длины/],
  gLeg: [(a, c) => c - a, /разность длин/, /квадрат длины/],
  gPerimeter: [(a, c) => a + c, /сумма длин/, /квадрат длины/, /контур.*периметр/],
  gCos: [(a, r) => a * reduced(r)[1], /за одну долю/, /одной доли.*cos/],
  gSin: [(a, r) => a * reduced(r)[0], /за одну долю/, /одной доли.*sin/],
  gTan: [(a, r) => a * reduced(r)[0], /за одну долю/, /одной доли.*tg/],

  gArea: [(a, h) => [a * h, 4], /пополам и BC, и AH/, /удвоенная площадь/],
  gAltitude: [(s, a) => [a, 2], /половина основания/, /произведение.*BC.*AH/],
  gParallelogram: [(a, b, h) => b * h, /произведение AD и DH/, /длина основания AB/],
  gHeight: [a => a, /длина AB/, /площадь.*AD · BK/],
  gShare: [(p, q, s) => [s, 2], /половина площади/, /число долей/, /площадь одной доли/],
  sDiagonal: [(a, b, h) => a + b + h, /по рёбрам/, /квадрат диагонали AC /, /квадрат длины AC₁/],
  rAbs: [a => a ** 2 - a, /a² − a/, /значение корня/],
  rProduct: [(a, b) => outsideRoot(a) * outsideRoot(b), /вынесенных из-под корней/, /произведение под общим корнем/],
  rRatio: [(a, b) => Math.sqrt(a * b), /произведение двух корней/, /частное под общим корнем/],

  sVolume: [(a, b, h) => a + b + h, /сумме трёх рёбер/, /площадь основания/],
  sHeight: [(a, b, v) => [v, b], /только на ширину/, /площадь основания/],
  sSurface: [(a, b) => 6 * a * b, /шести копий/, /площадь верхней/, /площадь передней/, /площадь одной боковой/]
};

test('№1, 3, 7 · вторая ошибка выводится из условия и не совпадает с верными шагами или первой ошибкой', () => {
  assert.deepEqual(Object.keys(cases).sort(), Object.keys(bank).sort());
  for (const [key, [evaluate, clue]] of Object.entries(cases)) {
    for (let i = 0; i < 3; i++) {
      const q = bank[key](i);
      const values = q.prompt.match(/−?\d+(?:[,/]\d+)?/g).map(s => /[,/]/.test(s) ? s : Number(s.replace('−', '-')));
      const result = evaluate(...values);
      const [n, d] = Array.isArray(result) ? result : [result, 1];
      const [trap, feedback] = q.recovery.trap;
      assert.equal(trap, n / d, q.prompt);
      if (key === 'plRatio') assert.equal(trap, 180 / 3, q.prompt);
      assert.match(feedback, clue, q.prompt);
      const fraction = (n * 2) + '/' + (d * 2);
      assert.ok(matches(fraction, trap), q.prompt);
      for (const value of [q.answer, q.mistake[0], ...q.steps.map(step => step[2])]) {
        assert.ok(!matches(fraction, value), q.prompt);
      }
    }
  }
});

test('№1, 3, 7 · продолжение соответствует промежуточной величине и не показывает итоговое число', () => {
  for (const [key, [, , ...clues]] of Object.entries(cases)) {
    for (let i = 0; i < 3; i++) {
      const q = bank[key](i);
      const {trap, resume} = q.recovery;
      assert.equal(resume.length, q.steps.length - 1, q.prompt);
      assert.equal(resume.length, clues.length, q.prompt);
      clues.forEach((clue, j) => assert.match(resume[j], clue, q.prompt));
      for (const line of [trap[1], ...resume]) {
        assert.doesNotMatch(line, /undefined|NaN|Infinity/, q.prompt);
        for (const literal of line.match(/\d+(?:[,/]\d+)?/g) || []) {
          assert.ok(!matches(literal, q.answer), q.prompt + ' ' + line);
        }
      }
    }
  }
});
