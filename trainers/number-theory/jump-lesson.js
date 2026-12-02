// J3, Fable 5.1 (chatcmpl-cc0359593209f247993bb40a).
// The two pairs, divisibility branches and feedback come from the commissioned validator.
// The integration distinguishes zero and neither, and accepts exact equivalent notation.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./math.js'));
  else root.NumberTheoryJumpLesson = factory(root.NumberTheoryMath);
})(typeof window === 'object' ? window : globalThis, function (math) {
  'use strict';
  const study = Object.freeze({ a:12, b:18, answer:36 });
  const transfer = Object.freeze({ a:5, b:8, answer:40 });
  const feedback = Object.freeze({
    emptyInput: 'Введи предполагаемый знаменатель.',
    format: 'Запиши число или точную дробь с ненулевым знаменателем.',
    zeroSelected: 'Ноль — общая стартовая отметка. Ищи первую общую отметку после нуля.',
    notPositive: 'НОК должен быть положительным числом.',
    hasDecimal: 'Искомый знаменатель — целое число.',
    neitherDivisible: 'Это число не делится без остатка ни на первое, ни на второе. Проверь оба деления.',
    onlyFirstDivisible: 'Это число делится только на первое, но не на второе. Проверь деление на второй знаменатель.',
    onlySecondDivisible: 'Это число делится только на второе, но не на первое. Проверь деление на первый знаменатель.',
    notMinimal: 'Есть меньшее число, которое делится на оба. Ищи ближайшую к нулю общую остановку.',
    correct: 'Правильно! Это наименьшее общее кратное.'
  });
  function validate(a,b,raw) {
    const value = String(raw ?? '').trim();
    if (!value) return 'emptyInput';
    const match = /^([+-]?)(\d+)(?:[,.](\d+)|\/(\d+))?$/.exec(value);
    if (!match || value.length > 50) return 'format';
    const num = BigInt(match[2] + (match[3] || '')) * (match[1] === '-' ? -1n : 1n);
    const den = match[4] ? BigInt(match[4]) : 10n ** BigInt((match[3] || '').length);
    if (!den) return 'format';
    if (!num) return 'zeroSelected';
    if (num < 0n) return 'notPositive';
    if (num % den !== 0n) return 'hasDecimal';
    const chosen = num / den;
    const first = chosen % BigInt(a) === 0n;
    const second = chosen % BigInt(b) === 0n;
    if (!first && !second) return 'neitherDivisible';
    if (!first) return 'onlySecondDivisible';
    if (!second) return 'onlyFirstDivisible';
    return chosen === BigInt(math.lcm(a,b)) ? 'correct' : 'notMinimal';
  }
  return Object.freeze({study, transfer, feedback, validate});
});
