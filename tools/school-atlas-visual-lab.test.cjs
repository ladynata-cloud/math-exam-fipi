'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {integer,createGrowthProblem,witness,growth} = require('../school-discovery/atlas/visual-lab/mechanics');
test('integer input, premise, conclusion and exact counterexamples in each published domain',()=>{
  for (const raw of ['',null,'0.5','3.1','2+2','1e0',NaN,Infinity,'9007199254740992']) assert.equal(integer(raw),null);
  assert.equal(integer(' −3 '),-3);
  for(const [i,w] of witness.entries()){
    const found=[];
    for(let x=w.min;x<=w.max;x++) if(w.checkAnswer(x).kind==='witness') found.push(x);
    assert.deepEqual(found,i?[1]:[-5,-3,-1,1,3]);
    assert.equal(w.checkAnswer(w.min-1).kind,'domain');
    assert.equal(w.checkAnswer(w.max+1).kind,'domain');
  }
  assert.equal(witness[0].checkAnswer('4').kind,'premise');
  assert.equal(witness[0].checkAnswer('7').kind,'supports');
  assert.equal(witness[1].checkAnswer('0.5').kind,'integer');
});
test('growth requires the entire difference column, then checks a forecast from the stated law',()=>{
  for(const [i,g] of growth.entries()){
    const diffs=i?[4,6,8]:[7,19,37];
    assert.equal(g.checkDifferences(diffs),true);
    for(const values of [[],diffs.slice(0,2),[...diffs,0],[...diffs.slice(0,2),''],[diffs[0],diffs[1],100]]) {
      assert.equal(g.checkDifferences(values),false);
    }
    assert.deepEqual(g.shown,i?[2,6,12,20]:[1,8,27,64]);
    assert.equal(g.checkPrediction(i?30:125),true);
    assert.equal(g.checkPrediction(''),false);
  }
  const decreasing=createGrowthProblem([3,2,1,0],'Каждый шаг вычитает единицу');
  assert.equal(decreasing.checkDifferences(['−1','-1']),true);
  assert.equal(decreasing.checkPrediction('0'),true);
});
