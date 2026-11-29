'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { parseRational, compareRationals, evaluate, naturalEstimate } = require('../foundations/route56-corridor.js');

test('integer, fraction and decimal forms represent the same exact value', () => {
  for (const [input, numerator, denominator] of [
    ['9', 9, 1], ['-3', -3, 1], ['0', 0, 1], ['0,50', 1, 2],
    ['−0.03', -3, 100], ['1 / -4', -1, 4], ['-2/-4', 1, 2], [' +002,75 ', 11, 4]
  ]) {
    const result = parseRational(input);
    assert(result, input);
    assert.equal(result.num * BigInt(denominator), BigInt(numerator) * result.den, input);
    assert(result.den > 0n);
  }
});

test('partial, ambiguous and nonnumeric input cannot become an answer or a bound', () => {
  for (const input of [null, undefined, 1, false, {}, ' ', '/', '/2', '2/', '2/ ', '2/0', '0/-0', '4,', '1/2/3',
    '1/2.5', '1,2.3', '1 2', '1+2', '1e3', '0x10', 'Infinity', 'NaN', '6'.repeat(97)]) {
    assert.equal(parseRational(input), null, String(input));
  }
});

test('bounds report blank, invalid, equal or reversed before considering an answer', () => {
  for (const [a, b, bounds] of [['', '2', 'empty'], ['0', ' ', 'empty'], ['2/', '3', 'invalid'],
    ['0', '0,0', 'equal'], ['2/4', '0,50', 'equal'], ['-1/3','-0,5','reversed']]) {
    assert.deepEqual(evaluate(a,b,'9'), {bounds, position:null});
  }
  assert.deepEqual(evaluate('0','2','3/'), {bounds:'valid', position:null});
});

test('endpoints count as inside and arbitrarily close values stay distinct', () => {
  for (const [a, b, value, position] of [
    ['1/3','1/2','2/6','inside'], ['1/3','1/2','0,50','inside'],
    ['1/3','1/2','0,333333333333333333333333333333','below'],
    ['1/3','1/2','0,500000000000000000000000000001','above'],
    ['-2','-1','-1,5','inside'],
    ['9007199254740992','9007199254740993','9007199254740994','above']
  ]) assert.deepEqual(evaluate(a,b,value), {bounds:'valid', position}, value);
  assert.equal(compareRationals(parseRational('1/3'), parseRational('2/6')), 0);
});

test('fraction comparison agrees with all small signed integer cross products', () => {
  for (let a = -6; a <= 6; a++) for (let b = 1; b <= 5; b++) {
    for (let c = -6; c <= 6; c++) for (let d = 1; d <= 5; d++) {
      assert.equal(compareRationals(parseRational(a + '/' + b), parseRational(c + '/' + d)), Math.sign(a*d-c*b));
    }
  }
});


test('consecutive natural estimates are specific to a non-integral target above one', () => {
  for (const [lo,hi,verdict] of [['3','4','valid'],['2','3','too-low'],['4','5','too-high'],['3','5','neighbours'],['0','1','natural'],['3,1','4','natural'],['4','3','reversed'],['3','3','equal'],['','4','empty']]) {
    assert.equal(naturalEstimate(lo,hi,'3,35'),verdict);
  }
  for (const target of ['-2,5','0','1/2','1','3','4/2']) assert.equal(naturalEstimate('0','1',target),null);
  assert.equal(evaluate('0','1','1/2').position,'inside');
  assert.equal(evaluate('-1','0','0').position,'inside');
});
