'use strict';
const assert=require('node:assert/strict');
const {stages,stock,classify}=require('../soviet-math/ten-exchange.js');
const {make,check}=require('../soviet-math/course.js');
const expected=[
  ['place-value',27,5,32,3,2],
  ['add-twenty',9,8,17,1,7],
  ['add-two-digit-mental',34,9,43,4,3],
  ['column-add',25,6,31,3,1]
];
assert.deepEqual(Object.keys(stages),expected.map(row=>row[0]));
let checks=0;
for(const [id,a,b,total,tens,units] of expected){
  const stage=stages[id];assert.equal(stage.a,a);assert.equal(stage.b,b);
  const start=stock(stage,false), packed=stock(stage,true);
  assert.deepEqual(packed,{tens,units});assert.equal(10*start.tens+start.units,total);
  assert.equal(10*packed.tens+packed.units,total);assert.equal(packed.tens-start.tens,1);
  assert.equal(start.units-packed.units,10);
  assert(make(id,0).steps.length>0);assert(make(id,1).steps.length>0);
  for(let mask=0;mask<2**start.units;mask++){
    const chosen=[];for(let i=0;i<start.units;i++)if(mask & (1<<i))chosen.push(i);
    const actual=classify(stage,chosen);
    const remaining=start.units-chosen.length;
    if(actual==='packed'){assert.equal(remaining,units);assert.equal(10*(start.tens+1)+remaining,total);}
    assert.equal(actual,chosen.length===10?'packed':chosen.length<10?'few':'many');checks++;
  }
  for(const bad of [[-1],[start.units],[0,0],null,[NaN],[1.5]])assert.equal(classify(stage,bad),'invalid');
}
for(const value of ['55','55,0','110/2'])assert(check(value,{answer:'55'}));
for(const value of ['45','55x','1/0',''])assert(!check(value,{answer:'55'}));
console.log('PASS '+checks+' distinct physical selections, four real routes, invariant and exact transfer.');
