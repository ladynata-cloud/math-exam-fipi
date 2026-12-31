'use strict';
// Independent calculations for the four off-slider challenges.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {beyond} = require('../../ege-profil/masterskaya/beyond.js');
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-10, a+' ≠ '+b);
const key=n=>beyond[n].key.replace(/\s+/g,'');

test('four distinct challenges with questions, solutions and follow-ups', () => {
  assert.deepEqual(Object.keys(beyond),['14','17','18','19']);
  assert.equal(new Set(Object.values(beyond).map(row=>row.code)).size,4);
  for(const row of Object.values(beyond)){
    assert.ok(Array.isArray(row.solution) && row.solution.length);
    for(const text of [row.code,row.title,row.question,row.key,...row.solution,row.ask,row.why])
      assert.ok(typeof text==='string' && text.trim().length>0);
  }
});

test('14 · shortest projection and greatest angle from the three face areas', () => {
  const [xy,xz,yz]=[180,144,80];
  const edges=[Math.sqrt(xy*xz/yz),Math.sqrt(xy*yz/xz),Math.sqrt(xz*yz/xy)];
  const [x,y,z]=edges;
  assert.deepEqual(edges,[18,10,8]);
  assert.deepEqual([x*y,x*z,y*z],[xy,xz,yz]);
  const projections={ABCD:x*x+y*y,'ABB₁A₁':x*x+z*z,'ADD₁A₁':y*y+z*z};
  const shortest=Math.min(...Object.values(projections));
  assert.deepEqual(Object.keys(projections).filter(k=>projections[k]===shortest),['ADD₁A₁']);
  const diagonal=x*x+y*y+z*z;
  assert.equal((diagonal-shortest)*122,9**2*diagonal);
  assert.match(key(14),/^ADD₁A₁.*9\/√122$/u);
});

test('17 · a longer upper base, including a translation beyond the bottom base', () => {
  const sub=([x,y],[u,v])=>[x-u,y-v];
  const det=([x,y],[u,v])=>x*v-y*u;
  const area=(a,b,c)=>Math.abs(det(sub(b,a),sub(c,a)))/2;
  const point=([x,y],[u,v],t)=>[x+t*u,y+t*v];
  const B=[0,0], C=[10,0];
  for(const start of [-16,-2.5,0,7]) for(const offset of [0,100]){
    const m=start+offset, M=[m,6], N=[m+15,6];
    const MC=sub(C,M), NB=sub(B,N);
    const t=det(sub(N,M),NB)/det(MC,NB);
    assert.ok(t>0 && t<1);
    const O=point(M,MC,t);
    near(det(sub(O,N),NB),0);
    const cut=(a,b)=>point(a,sub(b,a),(O[1]-a[1])/(b[1]-a[1]));
    const P=cut(M,B), Q=cut(N,C);
    near(O[0]-P[0],6); near(Q[0]-O[0],6); near(Q[0]-P[0],12);
    near(area(M,B,O),18); near(area(N,C,O),18);
    near(area(M,N,O),27); near(area(C,B,O),12);
    assert.ok(area(M,N,O)>area(C,B,O));
  }
  assert.equal(key(17),'PQ=12,S(MBO)=18,S(MNO)=27,S(CBO)=12');
});

test('18 · exact third root is missed by every half-unit slider position', () => {
  const roots=[-2,2].flatMap(v=>{
    const d=36-4*(4-v);
    return [(6-Math.sqrt(d))/2,(6+Math.sqrt(d))/2];
  }).sort((a,b)=>a-b);
  assert.equal(new Set(roots).size,4);
  for(const x of roots){
    assert.ok(x>0);
    near(Math.abs(x*x-6*x+4),2);
  }
  const counts=a=>[roots.filter(x=>x<a).length,roots.filter(x=>x<=a).length];
  // Counts are constant between consecutive roots, including the two outer gaps.
  const samples=[...roots, ...roots.map((r,i)=>(r+(roots[i-1]||0))/2),roots.at(-1)+1];
  assert.deepEqual(samples.filter(a=>{
    const [open,closed]=counts(a);
    return open!==closed && closed===3;
  }),[3+Math.sqrt(3)]);
  assert.deepEqual(counts(3+Math.sqrt(3)),[2,3]);
  assert.equal(key(18),'a=3+√3');
  assert.deepEqual(counts(4.73),[2,2]);
  for(let i=1;i<=19;i++)assert.equal(counts(i/2)[0],counts(i/2)[1]);
});

// Generate every permitted subset once, in increasing order, without using
// the residue-class decomposition or the laboratory's maximum formula.
function enumerate(n,d){
  let visited=0, best=[[]];
  const picked=[];
  function visit(start){
    visited++;
    if(picked.length>best[0].length)best=[picked.slice()];
    else if(picked.length && picked.length===best[0].length)best.push(picked.slice());
    for(let x=start;x<=n;x++){
      if(picked.includes(x-d))continue;
      picked.push(x);visit(x+1);picked.pop();
    }
  }
  visit(1);
  const mandatory=best[0].filter(x=>best.every(row=>row.includes(x)));
  return {visited,best,mandatory};
}

test('19 · enumerate all admissible subsets for n=25, d=7', () => {
  const {visited,best,mandatory}=enumerate(25,7);
  assert.equal(visited,512000);
  assert.equal(best.length,81);
  assert.ok(best.every(row=>row.length===14));
  assert.deepEqual(mandatory,[5,6,7,19,20,21]);
  assert.deepEqual(key(19).match(/\d+/g).map(Number),[best[0].length,...mandatory]);
  assert.match(beyond[19].why,/\b81\b/);
});

test('19 · common cards of small sets and disjoint maximum sets', () => {
  const valid=xs=>xs.every(x=>!xs.includes(x+3));
  const a=[1,3,5], b=[1,5,6];
  assert.ok(valid(a) && valid(b));
  for(const bad of [[1,2,5],[2,3,5]])assert.equal(valid(bad),false);
  assert.deepEqual(a.filter(x=>b.includes(x)),[1,5]);
  assert.deepEqual(enumerate(9,3).best,[[1,2,3,7,8,9]]);
  const {best,mandatory}=enumerate(6,1);
  for(const xs of [[1,3,5],[2,4,6]])assert.ok(best.some(row=>row.join()===xs.join()));
  assert.deepEqual(mandatory,[]);
});
