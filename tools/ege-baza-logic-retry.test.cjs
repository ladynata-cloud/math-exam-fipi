'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const D=require('../ege-baza/path/data.js');
require('../ege-baza/path/practice.js');
const ids=['practice-logic-order','practice-logic-all'];
function allTrue(models) {
  return models[0].map((_,i)=>models.every(row=>row[i]));
}
function heights(polarity) {
  const models=[];
  for(let a=1;a<=4;a++)for(let b=1;b<=4;b++)for(let c=1;c<=4;c++)for(let d=1;d<=4;d++){
    if(!(a>b&&b>c&&d>c))continue;
    const aboveD=[a,b,c].filter(x=>x>d).length;
    models.push(polarity?[
      [b,c,d].filter(x=>x>a).length<=1,[a,b,d].every(x=>x>c),aboveD>=2,b!==d
    ]:[
      [b,c,d].filter(x=>x<a).length>=2,[a,b,d].every(x=>x>=c),aboveD<=1,b===d
    ]);
  }
  return allTrue(models);
}
function clubs({n,total,polarity}) {
  const models=[];
  for(let can=n;can<=total;can++){
    models.push(polarity?[can>=1,can>n,total-can<=total-n,can<=n+1]:[can>=n,can===n,can>=n,can>=n+2]);
  }
  return allTrue(models);
}
test('New statements agree with every allowed rank or class composition',()=>{
  for(const id of ids){
    const codes=new Set();
    for(let seed=0;seed<256;seed++){
      const task=D.replayTask(id,seed,2),p=task.params;
      const truth=id.endsWith('all')?clubs(p):heights(p.polarity);
      const keys=p.order.flatMap((k,i)=>truth[k]?[i+1]:[]).join('');
      assert.equal(task.answer,keys);
      assert.equal(new Set(task.choices).size,4);
      for(let i=0;i<4;i++)assert.equal(task.steps[i].a,Number(truth[p.order[i]]));
      assert(D.correct(task,[...keys].reverse().join('')));
      codes.add(keys);
    }
    assert.equal(codes.size,6);
  }
});
test('Replay unversioned saves verbatim. Retries change both quantifiers and key even after other lessons',()=>{
  for(const id of ids){
    assert(D.revisedFamily(id));
    for(const seed of [0,1,2,3,7,10,100,999999999,1000000000]){
      const old=D.replayTask(id,seed),all=id.endsWith('all');
      assert.deepEqual(old,D.replayTask(id,seed,1));
      const start=(seed+Number(!all))%4;
      assert.deepEqual(old.params.order,[0,1,2,3].map(n=>(start+n)%4));
      assert.equal(old.answer,(all?['13','24','13','24']:['14','34','23','12'])[seed%4]);
      assert(all?old.q.startsWith('Все '+(8+seed%17)+' участников'):old.q.includes(' выше, чем '));
      assert.equal(old.params.polarity,undefined);
      for(const previous of [old,D.task(id,seed)])for(const seen of [()=>false,()=>true]){
        const nextSeed=D.nextLogicSeed(previous,seed,seen);
        assert(nextSeed>=0&&nextSeed<=1000000000);
        const next=D.task(id,nextSeed);
        assert.notEqual(next.params.polarity,previous.params.polarity);
        assert.notEqual(next.answer,previous.answer);
        assert.notDeepEqual(next.choices.slice().sort(),previous.choices.slice().sort());
        assert(!D.correct(next,previous.answer));
      }
    }
  }
});
