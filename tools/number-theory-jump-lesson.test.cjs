'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const dir = path.resolve(process.argv[2] || path.join(__dirname,'..'));
const {validate,study,transfer} = require(path.join(dir,'trainers/number-theory/jump-lesson.js'));
assert.notDeepEqual([study.a,study.b],[transfer.a,transfer.b]);
let checked = 0;
for (const {a,b,answer} of [study,transfer]) {
  const crossings = [];
  for(let x=1;x<=a*b*2;x++) {
    const firstTrack = Array.from({length:Math.floor(x/a)},(_,i)=>(i+1)*a);
    const secondTrack = Array.from({length:Math.floor(x/b)},(_,i)=>(i+1)*b);
    const above=firstTrack.includes(x), below=secondTrack.includes(x);
    if (above && below) crossings.push(x);
    const expected = above && below ? (crossings.length===1 ? 'correct':'notMinimal') : above ? 'onlyFirstDivisible' : below ? 'onlySecondDivisible' : 'neitherDivisible';
    assert.equal(validate(a,b,x),expected);checked++;
  }
  assert.equal(crossings[0],answer);
  for (const v of [answer,String(answer)+',00',String(answer*3)+'/3']) assert.equal(validate(a,b,v),'correct');
  for (const [v,code] of [['0','zeroSelected'],['0/7','zeroSelected'],['1/0','format'],['40abc','format'],['','emptyInput'],['-2','notPositive'],['2.1','hasDecimal'],['1/2','hasDecimal']]) assert.equal(validate(a,b,v),code);
}
console.log('PASS '+checked+' independent landing-set comparisons across Fable’s two pairs; exact equivalents, zero, divisibility on each track, non-minimal, invalid and negative checked.');
