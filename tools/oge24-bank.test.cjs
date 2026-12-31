'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const {restoreLitresBank,restoreHistoricalBytes}=require('./oge-book-corrections.cjs');
const manifest=require('../docs/tasks/OGE_BASICS_CONTEXTUAL_ROUTES.json');
const bank=require('../trainers/oge-basics/learning-bank.js');
const file='trainers/oge-basics/learning-bank.js';
// Restore the nine later copies before mutating the original route 24 parser.
const live=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const src=restoreLitresBank(live);
const digest=s=>createHash('sha256').update(restoreHistoricalBytes(file,s)).digest('hex');
test('only the exact numeric parser restores the original book bank digest',()=>{
  assert.equal(digest(src),manifest.unchangedContent[file]);
  assert.equal(src.split('function stepNumber(raw)').length,2);
  assert.throws(()=>restoreLitresBank(live.replace('function stepNumber(raw)','function obsolete(raw)')));
  assert.throws(()=>digest(src.replace('value!==null&&value===stepNumber(expected)','true')));
  assert.throws(()=>digest(src.replace('function stepNumber(raw)','function obsolete(raw)')));
  assert.notEqual(digest(src+'\n'),manifest.unchangedContent[file]);
});
test('zero must be explicit and exact across 100 division examples',()=>{
  for(let seed=1;seed<=100;seed++){
    const {answerEqual,task}=bank['multiplication-division/division-append-zeros'](seed);
    for(const invalid of ['','  ','()','0x0','0e0','0 0','0,','0.000000000001'])
      assert.equal(answerEqual(invalid,0),false);
    for(const valid of ['0','00','0,0','0.00','+0,0','-0','−0.00'])assert.equal(answerEqual(valid,0),true);
    assert.equal(answerEqual('−1',0),false);
    assert.equal(answerEqual('−1','-1'),true);
    assert.equal(answerEqual('-.2',0),false);
    assert.equal(answerEqual('0,00.0',0),false);
    assert.equal(answerEqual(task.expected,task.expected),true);
    assert.equal(answerEqual(task.expected.replace(',','.'),task.expected),true);
    assert.equal(answerEqual(task.expected+'1',task.expected),false);
  }
});
