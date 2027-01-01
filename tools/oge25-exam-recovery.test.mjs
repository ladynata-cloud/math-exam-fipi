import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import test from 'node:test';
import {loadTrainer,readTrainer} from './oge-geometry-contract.lib.mjs';

const require=createRequire(import.meta.url);
const {restoreSeoDescription} = require('./oge-seo-preservation.cjs');
const {restoreIndependentLesson}=require('./oge-independent-preservation.cjs');
const rules=require('./fixtures/oge25-exam-recovery.json');
const file='trainers/oge-task25-geometry.html';
const current=restoreSeoDescription(file,readTrainer(file));
const original=restoreIndependentLesson(file,current);
const sha=data=>createHash('sha256').update(data).digest('hex');

test('OGE 25: exact original lesson and script, no unrelated edits or partial patches',()=>{
  assert.deepEqual(Object.keys(rules),[file]);
  const rule=rules[file];
  assert.equal(sha(current),rule.afterSha256);
  assert.equal(sha(original),rule.beforeSha256);
  // Git blob in 41203135. This check also runs in shallow CI checkouts.
  const blob=createHash('sha1').update('blob '+Buffer.byteLength(original)+'\0').update(original).digest('hex');
  assert.equal(blob,'f255d2a61c02b68a6ac9c25f531ce8544cbc8d3b');
  assert.equal(restoreIndependentLesson('unrelated.html',current),current);
  assert.equal(restoreIndependentLesson(file,original),original);
  for(const {before,after} of rule.scripts[0].fragments){
    for(const altered of [before,after+after,'!'+after.slice(1)]){
      const edited=current.replace(after,()=>altered);
      assert.notEqual(edited,current);
      assert.notEqual(sha(restoreIndependentLesson(file,edited)),rule.beforeSha256);
    }
  }
  for(const marker of ['<title>','function finalAnswerEq(a,b){']){
    const edited=current.replace(marker,marker+' ');
    assert.notEqual(edited,current);
    assert.notEqual(sha(restoreIndependentLesson(file,edited)),rule.beforeSha256);
  }
});

test('OGE 25: exam selection, numerical answers and order remain unchanged',()=>{
  const sample=html=>loadTrainer(file,{html,seed:1701}).run(`
    JSON.stringify(Array.from({length:100},()=>buildExam().map(q=>[q.id,q.p,q.b.ans])))
  `);
  assert.equal(sample(current),sample(original));
});

test('OGE 25: every exam variant has different worked and practice examples',()=>{
  const trainer=loadTrainer(file);
  const report=JSON.parse(trainer.run(`JSON.stringify(TYPES.flatMap(T=>T.pool.map(p=>{
    const b=T.build(p);
    exS={list:[{id:T.id,p,b}]};
    const live=practicePool(T);
    const other=TYPES.find(t=>t!==T);
    const otherCount=practicePool(other).length;
    exS=null;
    return {
      id:T.id,p,available:live.length,unrelated:otherCount===other.pool.length,
      restored:practicePool(T)===T.pool,
      collision:live.some(next=>T.cond(next)===T.cond(p) ||
        T.build(next).ans.every((a,i)=>a.v.toFixed(2)===b.ans[i].v.toFixed(2)))
    };
  })))`));
  assert.equal(report.length,162);
  for(const row of report){
    assert.ok(row.available>0 && !row.collision && row.unrelated && row.restored,JSON.stringify(row));
  }
});
