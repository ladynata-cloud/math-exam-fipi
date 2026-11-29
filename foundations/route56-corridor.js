/* Exact numerical input shared by the lesson grader and its estimate interval. */
(function (root) {
  'use strict';

  function parseRational(raw) {
    if (typeof raw !== 'string' || raw.length > 96) return null;
    const input = raw.trim().replace(/−/g, '-');
    const fraction = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(input);
    if (fraction) {
      const num = BigInt(fraction[1]), den = BigInt(fraction[2]);
      if (den === 0n) return null;
      return den < 0n ? {num: -num, den: -den} : {num, den};
    }
    const decimal = /^([+-]?\d+)(?:[.,](\d+))?$/.exec(input);
    if (!decimal) return null;
    const places = decimal[2] || '';
    return {num: BigInt(decimal[1] + places), den: 10n ** BigInt(places.length)};
  }

  function compareRationals(a, b) {
    const difference = a.num * b.den - b.num * a.den;
    if (difference < 0n) return -1;
    if (difference > 0n) return 1;
    return 0;
  }

  function evaluate(low, high, submitted) {
    if ([low, high].some(value => typeof value === 'string' && !value.trim())) {
      return {bounds: 'empty', position: null};
    }
    const left = parseRational(low), right = parseRational(high);
    if (!left || !right) return {bounds: 'invalid', position: null};
    const order = compareRationals(left, right);
    if (order === 0) return {bounds: 'equal', position: null};
    if (order > 0) return {bounds: 'reversed', position: null};

    const answer = parseRational(submitted);
    if (!answer) return {bounds: 'valid', position: null};
    if (compareRationals(answer, left) < 0) return {bounds: 'valid', position: 'below'};
    if (compareRationals(answer, right) > 0) return {bounds: 'valid', position: 'above'};
    return {bounds: 'valid', position: 'inside'};
  }

  // Only a positive non-integer above one lies strictly between consecutive natural numbers.
  function naturalEstimate(low, high, target) {
    const answer = parseRational(target);
    if (!answer || answer.num <= answer.den || answer.num % answer.den === 0n) return null;
    const interval = evaluate(low, high, target);
    if (interval.bounds !== 'valid') return interval.bounds;
    const left = parseRational(low), right = parseRational(high);
    if (left.num < left.den || left.num % left.den || right.num % right.den) return 'natural';
    if (right.num / right.den - left.num / left.den !== 1n) return 'neighbours';
    return interval.position === 'above' ? 'too-low' : interval.position === 'below' ? 'too-high' : 'valid';
  }

  const api = { parseRational, compareRationals, evaluate, naturalEstimate };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MathExamFoundation56Corridor = api;
})(typeof window === 'undefined' ? globalThis : window);
