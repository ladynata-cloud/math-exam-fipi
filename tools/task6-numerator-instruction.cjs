'use strict';

const assert = require('node:assert/strict');

const {createHash}=require('node:crypto');
const guidance=require('./fixtures/task6-guidance-inverse.json');

// Only the exact changed lines of #6 may be reverted before applying the older
// byte-for-byte checks. The independent multiplication trainer shares the
// numerator instruction, but has no #6 guide or progress adapter.
function restoreTask6Guidance(source) {
  for(const {first,lines,sha256,before} of guidance) {
    const start=source.indexOf(first);
    assert.ok(start>=0&&source.lastIndexOf(first)===start,'One task 6 guide fragment '+first);
    let end=start;
    for(let i=0;i<lines;i++){
      end=source.indexOf('\n',end)+1;
      assert.ok(end>0,'Missing task 6 fragment end');
    }
    assert.equal(createHash('sha256').update(source.slice(start,end)).digest('hex'),sha256,'Exact task 6 guide fragment '+first);
    source=source.slice(0,start)+before+source.slice(end);
  }
  return source;
}

const stepStart = "calculate([an, 1n], '*', [bn, 1n], 'Умножь числители.', "
  + "fraction(binaryHtml([an, 1n], '*', [bn, 1n]), binaryHtml([ad, 1n], '*', [bd, 1n])), ";
const reviewedStep = stepStart + '{\n'
  + "        answerLabel: 'Числитель', note: 'Введи только числитель.'\n"
  + '      });';
const historicalStep = stepStart + "{ answerLabel: 'Числитель' });";

// Recover the earlier teaching snapshot for byte-preservation checks.
function restoreFractionMultiplicationStep(source) {
  assert.equal(source.split(reviewedStep).length, 2, 'One exact multiplication-step instruction');
  if(source.includes('function trackGuide('))source=restoreTask6Guidance(source);
  return source.replace(reviewedStep, historicalStep);
}

module.exports = { restoreFractionMultiplicationStep, restoreTask6Guidance };
