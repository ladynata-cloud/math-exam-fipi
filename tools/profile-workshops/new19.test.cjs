'use strict';
// Recompute all five fresh №19 problems without using their hints or worked methods.
const assert = require('node:assert/strict');
const test = require('node:test');
const {problems} = require('../../assets/profile-workshops/problems/19.js');
const answer = method=>Number(problems.find(p=>p.method===method).answer);

test('No differences 3 or 6 — exact count by retaining the last six decisions',()=>{
  function count(n) {
    let row = new Map([[0,1]]);
    for(let k=1;k<=n;k++) {
      const next=new Map();
      const add=(key,ways)=>next.set(key,(next.get(key) || 0)+ways);
      for(const [state,ways] of row) {
        const size = state>>6, recent=state&63;
        const skip=(size<<6)|((recent<<1)&63);
        add(skip,ways);
        if(!(recent&36)) add(skip+65,ways); // bits 2 and 5 are at distances 3 and 6
      }
      row=next;
    }
    const max=Math.max(...Array.from(row.keys(),key=>key>>6));
    const ways=[...row].filter(([state])=>state>>6===max).reduce((s,[,cnt])=>s+cnt,0);
    return {max,ways};
  }
  assert.equal(count(99).max,33);
  assert.deepEqual(count(100),{max:34,ways:answer('')});
  const example = Array.from({length:100},(_,i)=>i+1).filter(n=>n%9>0 && n%9<=3);
  assert.equal(example.length,34);
  for(const n of example){
    assert.equal(example.includes(n+3),false);
    assert.equal(example.includes(n+6),false);
  }
});

test('Squares mod 24 — test every prefix of the original list, including zero sum',()=>{
  const hits=[], good=[];
  let sum=0;
  for(let n=1;n<=2026;n++){
    assert.equal(n*n%24===1,n%2===1 && n%3!==0);
    if(n*n%24===1 && n%7===3){hits.push(n);sum+=n;}
    if(sum && sum%7===0) good.push(n);
  }
  assert.equal(hits.length,96);
  assert.deepEqual([good[0],good.at(-1)],[143,1920]);
  assert.equal(good.length,answer('remainders'));
});

test('Cyclic digit moves — exhaust all distinct nonzero triples',()=>{
  const scores=new Map();
  for(let n=111;n<=999;n++){
    const s=String(n);
    if(s.includes('0') || new Set(s).size!==3) continue;
    const cycle=[n,Number(s.slice(1)+s[0]),Number(s[2]+s.slice(0,2))];
    assert.equal(cycle.every(x=>x%37===0),cycle.some(x=>x%37===0));
    if(cycle.reduce((a,b)=>a+b)===1998) {
      assert.equal(cycle.some(x=>x%37===0),false);
      scores.set(n,Math.max(...cycle)-Math.min(...cycle));
    }
  }
  const best=Math.min(...scores.values());
  assert.equal(best,answer('digits'));
  assert.deepEqual([...scores].filter(([,v])=>v===best).map(([n])=>n),[567,576,657,675,756,765]);
});

test('Two packings — enumerate each count and all positive splits, including both extreme choices',()=>{
  const packs=new Map();
  for(let k=10;k<100;k++) for(let x=1;x<k;x++){
    const n=8*x+17*(k-x);
    if(!packs.has(n))packs.set(n,new Set());
    packs.get(n).add(k);
  }
  const differences=[];
  for(const [n,set] of packs) for(const k of set) {
    const m=Number(String(k).split('').reverse().join(''));
    if(m>k && set.has(m)) differences.push([m-k,n,k,m]);
  }
  assert.ok(differences.some(([d,n,k,m])=>n===513 && k===36 && m===63 && d===27));
  const max=Math.max(...differences.map(([d])=>d));
  assert.equal(max,45);
  assert.deepEqual(differences.filter(([d])=>d===max).sort((a,b)=>b[1]-a[1])[0],[45,answer('boxes'),49,94]);
});

// Decide moves from the left. The only remaining triple that can affect position i starts at i.
// Its parity is forced. Choosing it twice cancels, and the order does not matter.
// A state records the two next flips still due from the previous moves.
test('Flipping three adjacent counters — count all reachable rows by the forced first move',()=>{
  const n=2026;
  function canMake(whites) {
    const row=new Uint8Array(n);
    for(let i=0;i<n;i++){
      const target=Number(!whites.includes(i+1));
      if(row[i]===target) continue;
      if(i+2>=n) return false;
      row[i]^=1; row[i+1]^=1; row[i+2]^=1;
    }
    return true;
  }
  assert.equal(canMake([]),false);
  assert.ok(canMake([1000]));
  for(const pair of [[2,3],[2024,2025],[2,2025],[3,2024]]) assert.ok(canMake(pair));
  let counts=new Array(12).fill(0);
  counts[0]=1;
  for(let i=0;i<n;i++){
    const next=new Array(12).fill(0);
    for(let j=0;j<counts.length;j++){
      const white=j>>2, flags=j&3;
      for(let w=0;w<=1 && white+w<=2;w++){
        const flip=(flags&1)^(1-w);
        if(flip && i+2>=n) continue;
        const future=(flags>>1)^(flip?3:0);
        next[(white+w)*4+future]+=counts[j];
      }
    }
    counts=next;
  }
  assert.equal(counts[0],0);
  assert.equal(counts[4],676);
  assert.equal(counts[8],answer('invariant'));
});
