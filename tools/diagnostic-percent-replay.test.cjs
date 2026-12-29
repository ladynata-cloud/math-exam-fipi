'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const api = require('../trainers/oge-basics/learning-contracts.js');
const id = 'percentages/percent-of-number-and-whole';
const seeds = [...Array(128).keys(),12345,4294967295];

test('the previous 130 percent samples reproduce the original task and state bytes', () => {
  // Captured before regeneration from 60e6d0fba7070f8adb2ae918edd941f750c006d7.
  const hash = createHash('sha256');
  for (const seed of seeds) {
    const saved = api.create(id, seed, {generatorVersion:1});
    assert.equal(Object.hasOwn(saved.taskSpec,'generatorVersion'),false);
    assert.deepEqual(api.normalize(saved.taskSpec,saved.state), saved.state);
    hash.update(JSON.stringify(saved)+'\n');
  }
  assert.equal(hash.digest('hex'),'142be827e0a412384bd30e47657f50316d65ff521f2b805bac028e9eba1d6561');
});

test('new percent assignments use v2, including price rises, and accept their exact answers', () => {
  let rises=0;
  for (const seed of [...seeds, ...Array.from({length:250},(_,i)=>1234*(i+1))]) {
    const data = api.create(id,seed);
    assert.equal(data.taskSpec.generatorVersion,2);
    assert.deepEqual(data,api.create(id,seed,{generatorVersion:2}));
    const {taskSpec,state}=data;
    assert.deepEqual(api.normalize(taskSpec,state),state);
    assert.doesNotMatch(JSON.stringify(taskSpec), /[Цц]елое всегда больше/);
    const task = taskSpec.task;
    const valid = api.evaluate(taskSpec,{scope:'practice',step:0,answers:[],answer:String(task.answer)});
    assert.equal(valid.correct,true);
    if (task.prompt.includes('После повышения')) {
      const [x,y] = task.prompt.replace(/<[^>]*>/g,'').match(/\d+/g).map(Number);
      assert.equal(100*y/(100+x),task.answer);
      rises++;
    }
  }
  assert.ok(rises>0);
  for (const version of [0,3,'2',null,-1]) assert.throws(() => api.create(id,1,{generatorVersion:version}),/версия/);
  assert.throws(() => api.create('percentages/percent-change',1,{generatorVersion:2}),/версия/);
});
