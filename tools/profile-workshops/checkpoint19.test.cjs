'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {getLesson} = require('../../assets/profile-workshops/catalog.js');

async function step(method) {
  return (await getLesson(19,method)).lesson.independent.calculation;
}

test('№19 — distinct forbidden pairs and the unpaired cards', async () => {
  const pairs = [], seen = new Set();
  for(let a=1; a<=25; a++) for(let b=a+1; b<=25; b++) {
    if(a+b !== 28) continue;
    assert.ok(!seen.has(a) && !seen.has(b));
    seen.add(a).add(b);
    pairs.push([a,b]);
  }
  assert.deepEqual(Array.from({length:25},(_,i)=>i+1).filter(x=>!seen.has(x)),[1,2,14]);
  assert.equal((await step('')).answer,String(pairs.length));
});

test('№19 — first ticket with both required remainders', async () => {
  const tickets = Array.from({length:500},(_,i)=>i+1).filter(n=>n%8===5 && n%12===9);
  assert.equal((await step('remainders')).answer,String(tickets[0]));
  assert.equal(tickets[1]-tickets[0],24);
});

test('№19 — sum of final two digits is constant over all admissible numbers', async () => {
  const sums = new Set();
  for(let n=1000;n<10000;n++){
    const digits = [...String(n)].map(Number);
    if (!digits[3] || new Set(digits).size !== 4 || digits.reduce((a,b)=>a+b)!==17) continue;
    if (n-Number([...digits].reverse().join(''))===1908) sums.add(digits[2]+digits[3]);
  }
  assert.deepEqual([...sums].map(String),[(await step('digits')).answer]);
});

test('№19 — replacing any of the 34 boxes changes total capacity by eight', async () => {
  const left = Array.from({length:35},(_,big)=>616-(34-big)*14-big*22);
  assert.equal((await step('boxes')).answer,String(left[0]));
  assert.ok(left.slice(1).every((n,i)=>left[i]-n===8));
  assert.ok(!left.includes(0));
});

test('№19 — reserve both outer records and count only the newly created ones', async () => {
  const rest = Array.from({length:2026},(_,i)=>i+1).slice(1,-1);
  let ones=0;
  while(rest.length) {
    assert.equal(rest.pop()-rest.pop(),1);
    ones++;
  }
  assert.equal((await step('invariant')).answer,String(ones));
  assert.equal(ones%2,0);
});
