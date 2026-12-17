'use strict';
const {test}=require('node:test');
require('../ege-profil/part-two/numbers-extensions.js');
require('../ege-profil/part-two/numbers-witness.js');

test('Bounds and constructions · O',()=>{
const tasks=globalThis.Profile19Extensions.filter(t=>t.id[0]==='O');
const assert=require('node:assert/strict');
function allocations(total,n,lo,hi,visit,a=[]){
 if(n===1){if(total>=lo&&total<=hi)visit([...a,total]);return;}
 for(let i=Math.max(lo,total-hi*(n-1));i<=Math.min(hi,total-lo*(n-1));i++)allocations(total-i,n-1,lo,hi,visit,[...a,i]);
}
function permutations(pool,n,visit,v=[]){
 if(!n){visit(v);return;}
 pool.forEach((x,i)=>permutations([...pool.slice(0,i),...pool.slice(i+1)],n-1,visit,[...v,x]));
}
const [groups,stones,panels,exchange,bill,circle]=tasks;
const total=v=>v.reduce((a,b)=>a+b,0);
function audit(t,generate,score){
 let best=t.dir==='max'?-Infinity:Infinity,n=0;
 generate(v=>{
  const got=score(v);
  if(got===t.answer)n++;
  best=t.dir==='max'?Math.max(best,got):Math.min(best,got);
  const msg=t.check(Object.freeze(v));
  assert.equal(typeof msg,'string');
  if((msg==='')!==(got===t.answer))assert.fail(t.id+' '+v+' '+got+' '+msg);
 });
 assert.equal(t.answer,best);
 assert.equal(t.check(t.witness),'');
 assert.ok(t.check(t.seed));
 assert.ok(n>1);
 return n;
}
let has45=false;
assert.equal(audit(groups,visit=>allocations(23,5,1,19,visit),v=>{
 let pairs=0;for(const x of v)for(let k=1;k<x;k++)pairs+=k;
 if(pairs===45)has45=true;return pairs;
}),10);
assert.ok(has45);
const weights=[3,7,9,13,17,19,21,23];
let count53=0;
assert.equal(audit(stones,visit=>permutations(weights,3,visit),v=>{
 const L=total(v),R=total(weights.filter(x=>!v.includes(x)));
 assert.notEqual(L,R);
 if(L===53)count53++;
 return L*R;
}),18);
assert.equal(count53/6,3);
let has350=false;
assert.equal(audit(panels,visit=>allocations(38,5,3,12,visit),v=>{
 const s=total(v.map(x=>x*x));if(s===350)has350=true;assert.ok(v.filter(x=>x>=11).length<3);return s;
}),30);
let minD=Infinity;
audit(exchange,visit=>permutations([1,2,3,4,5,6,7],7,v=>{if(v.every((x,i)=>x!==i+1))visit(v)}),v=>{
 const D=total(v.map((x,i)=>(x-i-1)**2)),S=total(v.map((x,i)=>x*(i+1)));
 assert.ok(v.some((x,i)=>Math.abs(x-i-1)>1));
 assert.equal(2*S+D,280);
 minD=Math.min(minD,D);return S;
});
assert.equal(minD,10);
let has500=false;
assert.equal(audit(bill,visit=>allocations(30,3,1,28,visit),([x,y,z])=>{
 const cost=x*x+2*y*y+3*z*z;
 if(cost===500&&y===10)has500=true;
 assert.equal(cost-492,(x-16)*(x-17)+(y-8)*(2*y-17)+3*(z-5)*(z-6));
 return cost;
}),2);
assert.ok(has500);
let has205=false;
audit(circle,visit=>allocations(30,5,1,26,visit),v=>{
 const [x,y,z,u,w]=v,S=x*y+y*z+z*u+u*w+w*x;
 if(u===1&&w===1&&S===205)has205=true;
 const i=v.indexOf(Math.max(...v));
 const [a,b,c,d,e]=v.map((_,k)=>v[(i+k+4)%5]-1);
 assert.equal(S,55+(a+c+d)*(b+e)-c*e-d*(b-c));
 assert.ok((a+c+d)*(b+e)<=156);
 return S;
});
assert.ok(has205);
const h={tiles:x=>x.join(','),bars:x=>x.join(','),note:String,table:(_,a)=>a.join(' ')};
for(const t of tasks){
 const v=t.witness;
 for(const arr of [[],[...v,1],v.slice(1),[0,...v.slice(1)],[1e6,...v.slice(1)],[-1,...v.slice(1)],Array(40).fill(1000000)]){
  assert.ok(t.check(arr));
  assert.doesNotMatch(t.view(arr,h),/NaN|Infinity|undefined/);
 }
 for(const arr of [t.seed,t.witness])assert.doesNotMatch(t.view(arr,h),/NaN|Infinity|undefined/);
}
assert.ok(exchange.check([1,2,3,4,5,6,7]));
assert.ok(stones.check([17,19,19]));
assert.ok(stones.check([11,21,23]));
assert.ok(panels.check([13,11,8,3,3]));
});

test('Bounds and constructions · P',()=>{
const tasks=globalThis.Profile19Extensions.filter(t=>t.id[0]==='P');
const assert=require('node:assert/strict');

const [p1,p2,p3,p4,p5,p6]=tasks.filter(t=>/^P[1-6]$/.test(t.id)).sort((a,b)=>a.id.localeCompare(b.id));
const seqP=(n,k=1)=>Array.from({length:n},(_,i)=>i+k);
const helperP=Object.fromEntries(['table','tiles','note','grid','bars','row'].map(k=>[k,(...x)=>JSON.stringify(x)]));
for(const p of [p1,p2,p3,p4,p5,p6]){
 assert.equal(p.check(Object.freeze([...p.witness])),'');
 assert.equal(p.check(Object.freeze([...p.witness].reverse())),'');
 for(const a of [p.seed,[],[-1],Array(40).fill(1000000),p.witness.map(x=>-x),p.witness.slice(1)]){
  assert.ok(p.check(Object.freeze([...a])),p.id+' '+a);
  assert.doesNotMatch(p.view(Object.freeze([...a]),helperP),/undefined|NaN|Infinity/);
 }
 assert.equal(p.parts.length,2);
 for(const q of p.parts.concat(p.steps))assert.ok(q.length===4&&(Number.isInteger(q[1])||['да','нет'].includes(q[1])));
}
function subsetsP(first,last,maxSize,take,current=[]){
 take(current);
 if(maxSize===0)return;
 for(let j=first;j<=last;j++)subsetsP(j+1,last,maxSize-1,take,current.concat(j));
}
// P1. Compute coverage as bit sets of plant species.
const masks=seqP(21).map(d=>[[1,4],[2,5],[4,6],[5,7],[6,11],[7,10],[8,12],[10,13],[11,14],[13,16],[15,19],[17,20],[19,21]].reduce((r,[x,y],j)=>d>=x&&d<=y?r|(1<<j):r,0));
assert.deepEqual(seqP(21).filter(d=>(masks[d-1]&7)===7),[p1.parts[0][1]]);
assert.equal(masks.some(m=>((m|masks[2])&63)===63),false);
let minTrips=22,tours=0;
subsetsP(1,21,5,a=>{
 const ok=a.reduce((r,d)=>r|masks[d-1],0)===8191;
 if(ok){minTrips=Math.min(minTrips,a.length);tours++}
 if(ok||a.length===5)assert.equal(p1.check(a)==='',ok);
});
assert.equal(minTrips,p1.answer);assert.ok(tours>1);
// P2. Enumerate all antichains by adding larger numbers only.
const anti=a=>!a.some(x=>a.some(y=>x<y&&y%x===0));
assert.equal(seqP(22).filter(x=>!anti([3,x])).length,p2.parts[0][1]);
subsetsP(0,5,3,a=>{if(a.length===3)assert.ok(!anti(a.map(i=>[3,5,6,10,12,20][i])))});
let maxA=0;
function addA(v,i){
 maxA=Math.max(maxA,v.length);
 assert.equal(p2.check(v)==='',v.length===p2.answer);
 for(let x=i;x<=22;x++)if(!v.some(y=>x%y===0))addA([...v,x],x+1);
}
addA([],1);assert.equal(maxA,p2.answer);
assert.ok(p2.check([1,2,3,4,5,6,7,8,9,10,11]));
// P3. At each extension, forbid every existing pair sum including doubles.
let maxS=0,maxS49=0;
const free=a=>!a.some(x=>a.some(y=>a.includes(x+y)));
assert.equal(seqP(19).filter(x=>![5,7].includes(x)&&!free([5,7,x])).length,p3.parts[0][1]);
function addS(v,i,forbidden){
 maxS=Math.max(maxS,v.length);
 if(i<=10&&v.includes(4)&&v.includes(9))maxS49=Math.max(maxS49,v.length);
 assert.equal(p3.check(v)==='',v.length===p3.answer);
 for(let x=i;x<=19;x++)if(!(forbidden&(1<<x))){
  let mask=forbidden;
  for(const y of [...v,x])if(x+y<=19)mask|=1<<(x+y);
  addS([...v,x],x+1,mask);
 }
}
addS([],1,0);assert.equal(maxS,p3.answer);assert.equal(maxS49,4);
assert.ok(p3.check([1,2,3,4,5,6,7,8,9,10]));
// P4. Exhaust every ruler through 11 cm, independently keeping a set of distances.
const ds=a=>a.flatMap((x,i)=>a.slice(i+1).map(y=>y-x));
assert.equal(new Set(ds([0,1,4,6])).size,6);
assert.equal(ds([0,1,4,9,11]).filter(x=>x%2===0).length,p4.parts[1][1]);
let minR=12,marks=0;
subsetsP(1,11,4,a=>{
 if(a.length!==4)return;
 const v=[0,...a],ok=new Set(ds(v)).size===10;
 if(ok){minR=Math.min(minR,Math.max(...v));marks++}
 assert.equal(p4.check(v)==='',ok&&a[3]===11);
});
assert.equal(minR,p4.answer);assert.ok(marks>1);
assert.ok(p4.check([0,2,8,18,22]));
// P5. Look for an occupied midpoint between two different numbers.
const noAP=v=>!v.some(a=>v.some(b=>a<b&&v.includes((a+b)/2)));
let best8=0,best14=0;
subsetsP(1,14,14,v=>{
 const ok=noAP(v);
 if(ok){
  if(v.length===3&&v.every(x=>x<=4))assert.ok(v.includes(1)&&v.includes(4));
  if(v.every(x=>x<=8))best8=Math.max(best8,v.length);
  best14=Math.max(best14,v.length);
 }
 assert.equal(p5.check(v)==='',ok&&v.length===p5.answer);
});
assert.equal(best8,4);assert.equal(best14,p5.answer);
// P6. Exhaust all subset sums after each loss, not the greedy checker.
function guarantee(v){
 return Math.min(...v.map((_,i)=>{
  let sums=[0];
  v.forEach((x,j)=>{if(j!==i)sums.push(...sums.map(y=>y+x))});
  let n=1;while(sums.includes(n))n++;return n-1;
 }));
}
assert.ok(guarantee(p6.seed)<5);
const limits=[1,1];
while(limits.length<8)limits.push(1+limits.slice(0,-1).reduce((a,b)=>a+b));
assert.deepEqual(limits,[1,1,2,3,5,8,13,21]);
assert.equal(limits.slice(0,7).reduce((a,b)=>a+b),p6.answer);
for(const final of [...seqP(14,11),1000000]){
 const v=[...limits.slice(0,7),final],n=guarantee(v);
 assert.equal(p6.check(v)==='',n===p6.answer);
 assert.equal(n===33,final>=13&&final<=21);
}
for(let i=0;i<8;i++)for(let y=1;y<=24;y++){
 const v=[...p6.witness];v[i]=y;assert.equal(p6.check(v)==='',guarantee(v)===p6.answer);
}
});

test('Bounds and constructions · G',()=>{
const tasks=globalThis.Profile19Extensions.filter(t=>t.id[0]==='G');
const assert=require('node:assert/strict');
const [hall,stations,domino,cup,roads,assignment]=tasks;
const helper={note:s=>String(s)};
for(const q of tasks){
 assert.equal(q.check(Object.freeze([...q.witness])),'');
 assert.ok(q.check(q.seed));
 for(const arr of [[],[0],[1,1,1,1],Array(40).fill(1000000),Array(40).fill(-1000000),q.witness.map((n,i)=>i===1?0:n),q.witness.map((n,i)=>i===0?-1000000:n),q.witness.map((n,i)=>i===0?1000000:n)]){
  Object.freeze(arr);
  assert.ok(q.check(arr),q.id+' accepts '+arr);
  assert.doesNotMatch(q.view(arr,helper),/NaN|undefined|Infinity/);
 }
 assert.doesNotMatch(q.view(q.witness,helper),/NaN|undefined|Infinity/);
}
const rangeG=(n,k=0)=>Array.from({length:n},(_,i)=>i+k);
const sizeG=n=>n.toString(2).split('1').length-1;
// Every six-seat row is a six-bit mask. Adjacent rows conflict if their masks
// overlap with zero shift or with one seat of horizontal shift.
{
 const rows=rangeG(64).filter(m=>!(m&(m<<1)));
 let best=new Map([[0,0]]);
 for(let r=1;r<=5;r++){
  const next=new Map();
  for(const [prev,b] of best)for(const m of rows)if(!(m&(prev|prev<<1|prev>>1)))next.set(m,Math.max(next.get(m)||0,b+sizeG(m)));
  best=next;
  if(r===2)assert.equal(Math.max(...best.values()),hall.parts[1][1]);
 }
 assert.equal(Math.max(...best.values()),hall.answer);
 assert.equal(hall.check([2,4,6,14,16,18,26,28,30]),'');
 assert.doesNotMatch(hall.check([6,7,30]),/соседние/);
 assert.ok(hall.check([1,8,12,16,20,22,25,27,30]));
}
{
 const cost=[15,16,17,27,37,47,48],all=[];
 for(let m=0;m<256;m++){
  const picked=rangeG(8,1).filter(x=>m&(1<<(x-1)));
  const ok=cost.every(e=>picked.includes(e%10)||picked.includes(Math.floor(e/10)));
  if(ok)all.push(picked);
  assert.equal(!stations.check(picked),ok&&picked.length===stations.answer);
 }
 assert.equal(Math.min(...all.map(x=>x.length)),stations.answer);
 assert.equal(all.filter(x=>x.length===stations.answer).length,2);
 assert.equal(cost.filter(x=>x%10===7).length,stations.parts[0][1]);
 assert.ok(stations.check([1,7]));
}
// Search all tilings by selecting the earliest free cell and either leaving it
// alone or matching it to a currently free cell to the right/below.
{
 function most(dir){
  const cache=new Map();
  function f(m){
   if(!m)return 0;
   if(cache.has(m))return cache.get(m);
   const p=m&-m,i=31-Math.clz32(p);
   let b=f(m^p);
   if(dir!=='v'&&i%5!==4&&(m&p<<1))b=Math.max(b,1+f(m^p^p<<1));
   if(dir!=='h'&&(m&p<<5))b=Math.max(b,1+f(m^p^p<<5));
   cache.set(m,b);return b;
  }
  return f((1<<25)-1-(1<<5)-(1<<7));
 }
 assert.equal(most('h'),domino.parts[0][1]);
 assert.equal(most('v'),8);
 assert.equal(most('both'),domino.answer);
 assert.equal(domino.check([2,4,-10,12,-14,-11,17,-20,21,23]),'');
 for(const e of [5,0,6,8,25,-25,2])assert.ok(domino.check([...domino.witness.slice(0,9),e]));
}
{
 const games=[],triples=[];
 for(let i=1;i<=6;i++)for(let j=i+1;j<=6;j++){
  games.push([i,j]);
  for(let k=j+1;k<=6;k++)triples.push([i,j,k]);
 }
 assert.equal(triples.length,cup.steps[0][1]);
 let max=0,allThree=false;
 for(let m=0;m<32768;m++){
  const gamesPlayed=[],w=Array(7).fill(0);
  for(let slot=0;slot<15;slot++){
   const [a,b]=games[slot],winner=(m>>slot)&1?b:a;
   w[winner]|=1<<(a+b-winner);
   gamesPlayed.push(9*winner+a+b);
  }
  if(w.slice(1).every(x=>sizeG(x)>=3))allThree=true;
  const count=triples.filter(([i,j,k])=>{
   const set=(1<<i)|(1<<j)|(1<<k);
   return sizeG(w[i]&set)===1&&sizeG(w[j]&set)===1;
  }).length;
  max=Math.max(max,count);
  if(m%241===0||count===cup.answer)assert.equal(!cup.check(gamesPlayed),count===cup.answer);
 }
 assert.equal(max,cup.answer);
 assert.ok(!allThree);
 assert.ok(cup.check([21,...cup.witness.slice(0,14)]));
}
{
 // Enumerate all triangle-free graphs, adding each new edge only if its
 // endpoints have no common neighbor yet.
 const edges=[];
 for(let i=1;i<=7;i++)for(let j=i+1;j<=7;j++)edges.push([i,j]);
 let best=0,bestWithFive=0,regular=false,reached=0;
 const nb=Array(8).fill(0),d=Array(8).fill(0),codes=[];
 function search(from){
  const n=codes.length;
  best=Math.max(best,n);
  if(d[1]===5)bestWithFive=Math.max(bestWithFive,n);
  if(d[1]===3&&d.slice(1).every(k=>k===3))regular=true;
  if(n===roads.answer){
   reached++;assert.equal(roads.check(codes),'');
  }
  for(let t=from;t<edges.length;t++){
   const [i,j]=edges[t];
   if(nb[i]&nb[j])continue;
   nb[i]|=1<<j;nb[j]|=1<<i;d[i]++;d[j]++;codes.push(10*j+i);
   search(t+1);
   nb[i]^=1<<j;nb[j]^=1<<i;d[i]--;d[j]--;codes.pop();
  }
 }
 search(0);
 assert.equal(best,roads.answer);
 assert.equal(bestWithFive,roads.parts[1][1]);
 assert.ok(!regular);
 assert.equal(reached,35);
 assert.ok(roads.check([12,...roads.witness.slice(1)]));
 assert.ok(roads.check([41,...roads.witness.slice(0,11)]));
}
{
 const tickets=[[5,6,9,10],[4,5,7,7],[3,6,7,8],[4,7,9,9]],valid=[];
 for(let m=0;m<256;m++){
  const p=rangeG(4).map(i=>1+((m>>(2*i))&3)),ok=new Set(p).size===4;
  const cost=p.reduce((s,j,i)=>s+tickets[i][j-1],0);
  if(ok)valid.push(cost);
  assert.equal(!assignment.check(p),ok&&cost===assignment.answer);
 }
 assert.equal(valid.length,24);
 assert.equal(Math.min(...valid),assignment.answer);
 assert.ok(valid.includes(25)&&!valid.includes(16));
}
});

test('Bounds and constructions · H',()=>{
const tasks=globalThis.Profile19Extensions.filter(t=>t.id[0]==='H');
const assert=require('node:assert/strict');
const [h1,h2,h3,h4,h5,h6]=tasks;
for(const t of tasks){
 assert.equal(t.check(Object.freeze(t.witness)),'',t.id);
 assert.notEqual(t.check(Object.freeze(t.seed)),'',t.id);
 for(const arr of [[],[0],[1e6,-1e6],Array(40).fill(1),[1,-1e6,2,1e6,3]]){
  assert.ok(t.check(Object.freeze(arr)),t.id);
  const draw=(...xs)=>JSON.stringify(xs);
  const html=t.view(arr,{note:draw,bars:draw,tiles:draw,table:draw});
  assert.ok(html&&!/NaN|Infinity|undefined/.test(html),t.id);
 }
}
function shortest(start,goal,next,max=12){
 let states=[start];
 const seen=new Set([String(start)]);
 for(let d=0;d<=max;d++){
  if(states.some(goal))return d;
  const future=[];
  for(const a of states)for(const b of next(a)){
   if(seen.has(String(b)))continue;
   seen.add(String(b));future.push(b);
  }
  states=future;
 }
 return Infinity;
}
function swaps(a){
 const result=[];
 for(let i=0;i<4;i++){const b=a.slice();b[i]=a[i+1];b[i+1]=a[i];result.push(b)}
 return result;
}
const cars=[4,2,5,1,3];
assert.equal(shortest(cars,v=>v[0]===1,swaps),3);
assert.equal(shortest(cars,v=>v[0]===1&&v[4]===5,swaps),4);
assert.equal(shortest(cars,v=>v.join('')==='12345',swaps),h1.answer);
assert.equal(h1.check([1,3,2,1,4,3]),'');
assert.ok(h1.check([1,1,2,3,4,3]));
const boxes=[6,1,0,8,0],even=a=>a.every(x=>x===3);
const transfers=ok=>a=>{
 const result=[];
 for(let i=0;i<5;i++)if(a[i])for(let j=0;j<5;j++)if(i!==j&&ok(i,j)){
  const b=a.slice();b[i]--;b[j]++;result.push(b);
 }
 return result;
};
assert.equal(shortest(boxes,even,transfers((i,j)=>j===i+1),50),Infinity);
assert.equal(shortest(boxes,even,transfers(()=>true)),h2.parts[1][1]);
assert.equal(shortest(boxes,even,transfers((i,j)=>Math.abs(i-j)===1)),h2.answer);
assert.equal(h2.check([4,4,4,-3,-3,2,1,1,1]),'');
assert.ok(h2.check([3,3,3,3,3,3,3,3,3]));
const additions=a=>{
 const s=new Set();
 for(const x of a)for(const y of a)if(x+y>a[a.length-1])s.add(x+y);
 return [...s].map(x=>a.concat(x));
};
assert.equal(shortest([1],a=>a.includes(12),additions,4),4);
assert.equal(Math.max(...[[1]].flatMap(additions).flatMap(additions).flatMap(additions).map(a=>a[3]).filter(x=>x%2)),h3.parts[1][1]);
assert.equal(shortest([1],a=>a.includes(15),additions,5),h3.answer);
assert.equal(h3.check([2,4,5,10,15]),'');
assert.ok(h3.check([2,3,6,9,14]));
let pairMax=0,pairFixed=0,pairSum=0,accepted=0;
function allPairs(rest,seq=[]){
 if(!rest.length){
  let least=100;
  for(let mask=0;mask<32;mask++){
   let total=0;
   for(let j=0;j<5;j++)total+=seq[2*j+((mask>>j)&1)];
   least=Math.min(total,least);
  }
  if(seq[1]===10)pairFixed=Math.max(pairFixed,least);
  if(seq.every((x,i)=>i%2||x+seq[i+1]===11))pairSum=least;
  pairMax=Math.max(pairMax,least);
  const success=h4.check(seq)==='';
  assert.equal(success,least===h4.answer);if(success)accepted++;
  return;
 }
 for(let i=1;i<rest.length;i++)allPairs(rest.filter((x,j)=>j!==i&&j!==0),seq.concat(rest[0],rest[i]));
}
allPairs([1,2,3,4,5,6,7,8,9,10]);
assert.deepEqual([pairSum,pairFixed,pairMax,accepted],[15,21,h4.answer,1]);
assert.equal(h4.check([10,9,8,7,6,5,4,3,2,1]),'');
assert.ok(h4.check([1,2,3,4,5,6,7,8,9,9]));
const tick=([a,b])=>[[a+1,b],[a,b+1],[a*2,b*2]];
assert.equal(shortest([0,0],([a,b])=>a===4&&b===4,tick,4),4);
assert.equal(shortest([0,0],([a,b])=>a===13&&b===10,tick,8),h5.answer);
for(let x=0;x<4;x++)for(let y=0;y<4;y++)assert.notEqual(2**x+2**y,7);
assert.equal(h5.check([2,1,3,1,3,2,3,1]),'');
assert.ok(h5.check([1,2,3,1,2,3,3,1]));
let minPrice=Infinity,optimal=0;
function enumerate(a,sum,seq){
 if(a.length===1){
  minPrice=Math.min(minPrice,sum);
  assert.equal(h6.check(seq)==='',sum===h6.answer);
  if(sum===h6.answer)optimal++;
  return;
 }
 for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){
  const price=a[i]+a[j];
  enumerate(a.filter((x,k)=>k!==i&&k!==j).concat(price),sum+price,seq.concat(a[i],a[j]));
 }
}
enumerate([2,3,5,7,9],0,[]);
assert.equal(minPrice,h6.answer);
assert.ok(optimal>1);
assert.equal(h6.check([7,9,2,3,5,5,16,10]),'');
assert.ok(h6.check([2,2,5,5,7,9,10,16]));
});

test('Bounds and constructions · N',()=>{
const tasks=globalThis.Profile19Extensions.filter(t=>t.id[0]==='N');
const assert=require('node:assert/strict');

const nBank=tasks.filter(t=>/^N[1-6]$/.test(t.id));
assert.equal(nBank.length,6);
for(const t of nBank){
 assert.equal(t.check(Object.freeze([...t.witness])),'',t.id);
 assert.notEqual(t.check(Object.freeze([...t.seed])),'',t.id);
 assert.ok(t.check([]));
 assert.ok(t.check(new Array(40).fill(1000000)));
 assert.ok(t.check(t.witness.map(x=>-x)));
 assert.equal(t.parts.length,2);
 for(const q of [...t.parts,...t.steps])assert.ok(q.length===4&&(Number.isInteger(q[1])||['да','нет'].includes(q[1])));
 const h={};
 for (const k of ['table','note','tiles','frac','row'])h[k]=(...a)=>JSON.stringify(a);
 for (const v of [[],[0],[1],[2,1],[0,2],[5,11,0],[-1000000,1000000],[1000000],[1000000,1000000],[1000000,1000000,1000000],new Array(40).fill(-1),t.witness,t.seed]){
  const live=t.view(Object.freeze([...v]),h);
  assert.ok(live&&!/NaN|undefined|Infinity/.test(live),t.id+' model '+v);
 }
}
const [score,divisors,triplet,ratio,squares,fractions]=nBank;
const natural=Array.from({length:400},(_,i)=>i+1);
const series=n=>natural.filter(d=>d<=n&&d%4===0).length+natural.filter(d=>d<=n&&d%7===0).length;
assert.equal(series(23),score.parts[0][1]);
assert.ok(!natural.some(n=>series(n)===10));
const firstWin=natural.find(n=>series(n)>=70);
assert.equal(score.answer,firstWin);
for(const n of natural){
 const a=natural.filter(d=>d<=n&&d%4===0).length,b=natural.filter(d=>d<=n&&d%7===0).length;
 assert.equal(!score.check([n,a,b]),n===firstWin);
 assert.ok(score.check([n]));
 for(const delta of [-1,1]){
  assert.ok(score.check([n,a+delta,b]));
  assert.ok(score.check([n,a,b+delta]));
  assert.ok(score.check([n,a+delta,b-delta]));
 }
}

function divtest(x,y,g){
 if(x%g!==0||y%g!==0)return false;
 for(let d=g+1;d<=Math.min(x,y);d++)if(x%d===0&&y%d===0)return false;
 return true;
}
let minSum=Infinity;
for(let x=1;x<=300;x++){
 for(let y=1;y<=300-x;y++){
  if(!divtest(x,y,6))continue;
  for(let z=1;z<=300-x-y;z++){
   if(!divtest(y,z,10)||!divtest(z,x,14))continue;
   const s=x+y+z;
   assert.notEqual(x,63);
   assert.notEqual(s%3,0);
   if(s%8===0)minSum=Math.min(s,minSum);
   assert.equal(!divisors.check([x,y,z]),s===divisors.answer&&s%8===0);
  }
 }
}
assert.equal(divisors.answer,minSum);
assert.ok(divisors.check([42,60,70]));
assert.ok(divisors.check([30,84,70]));
assert.ok(divisors.check([168,60,140]));

const prod3=n=>BigInt(n-1)*BigInt(n)*BigInt(n+1);
const legal3=n=>n>=2&&prod3(n)%800n===0n;
assert.notEqual(prod3(6)%8n,0n);
assert.ok(natural.every(n=>n%2===0||prod3(n)%8n===0n));
assert.ok(legal3(175));
const firstTriplet=natural.find(legal3);
assert.equal(firstTriplet,triplet.answer);
for(const n of [...natural,999999,1000000]){
 assert.equal(!triplet.check([n-1,n,n+1]),n===firstTriplet);
 assert.ok(triplet.check([n]));
 assert.ok(triplet.check([n-1,n,n+2]));
 assert.ok(triplet.check([n-2,n,n+1]));
 assert.ok(triplet.check([n+1,n,n-1]));
}

let minQ=Infinity;
const legit=(p,q)=>p%2===1&&q%2===1&&3/7<p/q&&p/q<7/16;
assert.ok(legit(23,53));
assert.ok(!natural.some(p=>legit(p,35)));
for(let q=1;q<=120;q++)for(let p=1;p<=q;p++){
 const ok=legit(p,q);
 if(ok)minQ=Math.min(minQ,q);
 assert.equal(!ratio.check([p,q]),ok&&q===ratio.answer);
}
assert.equal(ratio.answer,minQ);
assert.ok(ratio.check([10,23]));
assert.ok(ratio.check([3,7]));
assert.ok(ratio.check([7,16]));

let area=0;
for(let x=1;x<=100;x++)for(let y=1;y<=100;y++){
 const s=x*x+y*y,ok=s<=10000&&s%21===0;
 if(ok){
  area=Math.max(area,s);
  assert.equal(x%21,0);
  assert.equal(y%21,0);
 }
 assert.equal(!squares.check([x,y]),ok&&s===squares.answer);
}
assert.equal(squares.answer,area);
assert.equal(21**2+42**2,2205);
assert.ok(!squares.check([...squares.witness].reverse()));

let bestN=0,countN=0;
for(let b=1;b<2048;b++){
 const v=Array.from({length:11},(_,i)=>i+2).filter(d=>b&(1<<(d-2)));
 const den=v.reduce((x,y)=>x*y,1);
 const ok=v.reduce((s,d)=>s+den/d,0)===den;
 if(ok){
  if(v.length>bestN){bestN=v.length;countN=0}
  if(v.length===bestN)countN++;
  assert.ok(v.every(d=>[2,3,4,6,12].includes(d)));
 }
 assert.equal(!fractions.check(v),ok&&v.length===fractions.answer);
}
assert.equal(bestN,fractions.answer);
assert.equal(countN,1);
assert.ok(!fractions.check([12,6,2,4]));
assert.ok(fractions.check([4,4,4,4]));
assert.ok(fractions.check([2,4,6,12,1000000]));
});

test('Bounds and constructions · C',()=>{
const tasks=globalThis.Profile19Extensions.filter(t=>t.id[0]==='C');
const assert=require('node:assert/strict');

const cTasks=tasks.filter(t=>/^C[1-6]$/.test(t.id));
assert.equal(cTasks.length,6);
const [c1,c2,c3,c4,c5,c6]=cTasks;
const digits=n=>Array.from(String(n),Number);
const sumdigits=n=>digits(n).reduce((s,t)=>s+t,0);
const helpers=Object.fromEntries(['note','bars','tiles','table'].map(key=>[key,(...args)=>JSON.stringify(args)]));
for(const t of cTasks){
 assert.equal(t.check(Object.freeze(t.witness.slice())),'',t.id);
 assert.notEqual(t.check(Object.freeze(t.seed.slice())),'',t.id);
 for(const a of [[],[1e6],[-1e6],Array(5).fill(-1e6),Array(40).fill(1),[...t.witness,0],t.seed,t.witness]){
  Object.freeze(a);
  assert.doesNotMatch(t.view(a,helpers),/NaN|undefined|Infinity/);
  if(a!==t.witness)assert.ok(t.check(a));
 }
}
let small1=Infinity,small2=Infinity,start12=false,end6=false,plus9=false;
for(let n=10000;n<=99999;n++){
 const a=digits(n);
 if(new Set(a).size!==5)continue;
 if(a.every((x,j)=>!j||x>a[j-1])&&sumdigits(n)===25){
  if(n%2===0)small1=Math.min(small1,n);
  if(n%10===6)end6=true;
  if(n>=12000&&n<13000)start12=true;
 }
 const diff=sumdigits(n-46)-sumdigits(n);
 if(diff===17)small2=Math.min(small2,n);
 if(diff===9)plus9=true;
}
assert.equal(small1,c1.answer);
assert.equal(small2,c2.answer);
assert.equal(start12,true);
assert.equal(end6,false);
assert.equal(plus9,false);
assert.equal(sumdigits(54321-46)-sumdigits(54321),c2.parts[0][1]);
assert.equal(Number(c1.witness.join('')),small1);
assert.equal(Number(c2.witness.join('')),small2);
let shifted=[];
for(let scale=10;scale<=100000;scale*=10){
 for(let a=scale;a<10*scale;a++){
  if(a%10*scale+Math.floor(a/10)===4*a)shifted.push(a);
 }
}
assert.deepEqual(shifted,[102564,128205,153846,179487,205128,230769]);
assert.equal(shifted[0],c3.answer);
assert.equal(Number(c3.witness.join('')),shifted[0]);
assert.deepEqual([1,2,3,4,5,6].map(n=>10**n%13),[10,9,12,3,4,1]);

// Enumerate all choices of 2- and 3-symbol calls and all still free 4-symbol words.
const codes=n=>n===0?['']:codes(n-1).flatMap(s=>[s+'1',s+'2']);
let most=0,common=false,full=0;
for(const a of codes(2)){
 const prefixes=codes(3).filter(s=>!s.startsWith(a));
 for(let b=0;b<2**prefixes.length;b++){
  const m=prefixes.filter((s,j)=>b>>j&1);if(m.length<3)continue;
  const left=codes(4).filter(s=>![a,...m].some(p=>s.startsWith(p)));
  const v=[a,...m,...left].map(Number);
  most=Math.max(most,v.length);common||=m.length===5&&left.length>=3;
  if(v.length===10){full++;assert.equal(c4.check(v),'');assert.equal(c4.check(v.slice().reverse()),'');}
  else assert.ok(c4.check(v));
 }
}
assert.equal(most,c4.answer);
assert.equal(common,false);
assert.equal(full,80);
assert.ok(c4.check([11,111,112,212,221]));
assert.ok(c4.check([11,211,212,222,221,221]));

// Extend every walk until every possible directed edge has been tried.
let ringMax=0,rings=[];
function walk(start,x,used,seq){
 for(let y=1;y<=4;y++){
  const key=x*10+y;
  if(y===x||key===12||key===13||used.has(key))continue;
  if(y===start){
   ringMax=Math.max(ringMax,seq.length);
   if(seq.length===8)rings.push(seq);
  }
  walk(start,y,new Set([...used,key]),[...seq,y]);
 }
}
for(let s=1;s<=4;s++)walk(s,s,new Set(),[s]);
assert.equal(ringMax,c5.answer);
assert.ok(rings.length>0);
for(const r of rings)assert.equal(c5.check(r),'');
assert.ok(rings.some(r=>r.join('')===c5.witness.join('')));
assert.ok(rings.some(r=>r.join('')==='42343241'));

// Bit masks as integers. Enumerate all cliques of the graph of admissible distances.
const bits=n=>n===0?0:1+bits(n&(n-1));
const tuples=n=>Number(n.toString(2));
let maxSize=0,optimal=0;
function search(signals,next){
 maxSize=Math.max(maxSize,signals.length);
 if(signals.length===4){optimal++;assert.equal(c6.check(signals.map(tuples)),'');}
 for(let i=next;i<32;i++)if(signals.every(x=>bits(x^i)>=3))search([...signals,i],i+1);
}
search([],0);
assert.equal(maxSize,c6.answer);
assert.ok(optimal>0);
assert.ok(c6.check([0,11100,10011,11111]));
assert.ok(c6.check([0,11100,10011,20000]));
assert.ok(c6.check([0,11100,10011,111111]));
});

test('Bounds and constructions · R',()=>{
const tasks=globalThis.Profile19Extensions.filter(t=>t.id[0]==='R');
const assert=require('node:assert/strict');

const rBank=tasks.filter(t=>/^R[1-6]$/.test(t.id));
assert.equal(rBank.length,6);
for(const t of rBank){
 assert.equal(t.dir,'counter');assert.equal(t.answer,'нет');
 assert.equal(t.check(Object.freeze([...t.witness])),'',t.id);
 assert.notEqual(t.check(Object.freeze([...t.seed])),'',t.id);
 assert.ok(t.check([]));
 assert.ok(t.check(new Array(40).fill(1000000)));
 assert.ok(t.check(t.witness.map(x=>-x)));
 assert.equal(t.parts.length,2);
 for(const q of [...t.parts,...t.steps])assert.ok(q.length===4&&(Number.isInteger(q[1])||['да','нет'].includes(q[1])));
 const h={};
 for (const k of ['table','note','tiles','frac','row','bars'])h[k]=(...a)=>JSON.stringify(a);
 for (const v of [[],[0],[1],[2,1],[0,2],[5,11,0],[-1000000,1000000],[1000000],[1000000,1000000],[1000000,1000000,1000000],new Array(40).fill(-1),t.witness,t.seed]){
  const live=t.view(Object.freeze([...v]),h);
  assert.ok(live&&!/NaN|undefined|Infinity/.test(live),t.id+' model '+v);
 }
}
const [product,coins,fracs,rows,poly,pseudo]=rBank;
for(let a=1;a<=31;a++)for(let b=1;b<=31;b++){
 assert.equal(!product.check([a,b]),a>1&&b>1&&a<=30&&b<=30&&a!==b&&a*b%12===0&&a%6!==0&&b%6!==0);
 assert.ok(a*b%5!==0||a%5===0||b%5===0);
 assert.ok(a*b%8!==0||a%4===0||b%4===0);
}
for(let n=1;n<=40;n++){
 let count=0,s=n;
 while(s){s-=s>=8?8:s>=5?5:1;count++}
 for(let c=0;c<=Math.floor(n/8);c++)for(let b=0;b<=Math.floor((n-8*c)/5);b++){
  const a=n-8*c-5*b;
  assert.equal(!coins.check([n,a,b,c]),a+b+c<count);
  assert.ok(coins.check([n,a+1,b,c]));
 }
}
assert.ok(coins.check([10,-1,1,1]));
const common=(a,b)=>{for(let k=Math.min(a,b);k>1;k--)if(a%k===0&&b%k===0)return true;return false};
for(let b=2;b<=30;b+=2)for(let d=2;d<=30;d+=2){
 let l=b;while(l%d!==0)l+=b;
 for(let a=1;a<b;a++)for(let c=1;c<d;c++){
  const value=a*(l/b)+c*(l/d),valid=b!==d&&!common(a,b)&&!common(c,d);
  assert.equal(!fracs.check([a,b,c,d]),valid&&!common(value,l));
  if(valid&&b%4&&d%4)assert.equal(value%2,0);
 }
}
assert.ok(fracs.check([1,1,3,4]));
assert.ok(fracs.check([1,4,3,3]));
const pairs=new Map();
for(let a=1;a<=18;a++)for(let b=a+1;b<=19;b++)for(let c=b+1;c<=20;c++){
 const key=[a+b+c,a*a+b*b+c*c].join();
 if(!pairs.has(key))pairs.set(key,[]);
 pairs.get(key).push([a,b,c]);
 assert.ok(rows.check([a,b,c,c,b,a]));
}
for(const sets of pairs.values())for(const one of sets)for(const two of sets){
 if(one===two)continue;
 assert.ok(one.every(x=>!two.includes(x)));
 assert.equal(rows.check([...one,...two]),'');
}
for(let k=0;k<=13;k++)assert.equal(rows.check(rows.witness.map(x=>x+k)),'');
assert.ok(rows.check([1,5,6,2,4,6]));
assert.ok(rows.check([1,1,6,1,1,6]));
assert.equal([3,5,7].reduce((s,x)=>s+(x-5)**2,0),rows.parts[1][1]);
const isComposite=n=>{for(let i=2;i<n;i++)if(n%i===0)return true;return false};
for(let n=1;n<=100;n++){
 const f=n*(n+1)+41;
 const counter=n%41!==0&&n%41!==40&&isComposite(f);
 assert.equal(!poly.check([n]),counter);
}
assert.equal(poly.check([49]),'');
assert.ok(poly.check([40]));
const passR=[];
for(let n=3;n<=700;n++){
 const ok=n%2===1&&isComposite(n)&&2n**BigInt(n-1)%BigInt(n)===1n;
 assert.equal(!pseudo.check([n]),ok);
 if(ok)passR.push(n);
}
assert.deepEqual(passR,[341,561,645]);
assert.equal(2**14%15,pseudo.parts[1][1]);
});

test('Bounds and constructions · S',()=>{
const tasks=globalThis.Profile19Extensions.filter(t=>t.id[0]==='S');
const assert=require('node:assert/strict');
const [s1,s2,s3,s4,s5,s6]=tasks;
const drawS=(...a)=>JSON.stringify(a);
const helpersS={bars:drawS,tiles:drawS,note:drawS,grid:drawS,table:drawS};
for(const t of tasks){
 assert.equal(t.dir,'construct');
 assert.equal(t.check(Object.freeze(t.witness)),'',t.id);
 assert.notEqual(t.check(Object.freeze(t.seed)),'',t.id);
 for(const a of [[],[1e6,-1e6],Array(40).fill(0),Array(t.witness.length).fill(-1e6),t.seed,t.witness]){
  if(a!==t.witness)assert.ok(t.check(Object.freeze(a)),t.id);
  const html=t.view(Object.freeze(a),helpersS);
  assert.ok(html&&!/NaN|Infinity|undefined/.test(html),t.id);
 }
}
function wordsS(n,values){let out=[[]];for(let i=0;i<n;i++)out=out.flatMap(a=>values.map(x=>a.concat(x)));return out}
let countS1=0;
for(const a of wordsS(5,[-1,0,1])){
 const left=65+a.reduce((s,n,i)=>n===-1?s+3**i:s,0);
 const right=a.reduce((s,n,i)=>n===1?s+3**i:s,0);
 assert.equal(s1.check(a)==='',left===right);
 if(left===right){countS1++;assert.equal(a.filter(x=>x===-1).length,s1.answer)}
 if(a[0]===1)assert.notEqual(left-65+14,right);
}
assert.equal(countS1,1);
let countS2=0;
for(const a of wordsS(3,[1,2,3,4,5,6,7])){
 let ok=new Set(a).size===3;
 for(let i=1;i<=7&&ok;i++)for(let j=i+1;j<=7&&ok;j++){
  const days=[0,1,2,3,4,5,6].filter(d=>a.includes((i+6-d)%7+1)&&a.includes((j+6-d)%7+1));
  ok=days.length===1;
 }
 assert.equal(s2.check(a)==='',ok);if(ok)countS2++;
}
assert.equal(countS2,84);
let countS3=0;
function magicS(prefix,remaining){
 if(!remaining.length){
  const [a,b,c,d,e,f,g,h,i]=prefix;
  const ok=[a+b+c,d+e+f,g+h+i,a+d+g,b+e+h,c+f+i,a+e+i,c+e+g].every(s=>s===15);
  assert.equal(s3.check(prefix)==='',ok);
  if(ok)countS3++;
  return;
 }
 for(const n of remaining){
  if((prefix.length===0||prefix.length===2)&&n!==8&&n!==6)continue;
  magicS(prefix.concat(n),remaining.filter(x=>x!==n));
 }
}
magicS([],[1,2,3,4,5,6,7,8,9]);
assert.equal(countS3,2);
let countS4=0;
for(let k=1;k<=10;k++)for(const a of wordsS(k,[1,2])){
 let x=1,y=1;
 for(const n of a){if(n===1)x=x+y;else y=x+y}
 assert.equal(s4.check(a)==='',x===47&&y===29);
 if(x===47&&y===29){countS4++;assert.equal(k,s4.answer)}
 assert.ok(x!==12||y!==18);
}
assert.equal(countS4,1);
let countS5=0;
for(const a of wordsS(6,[1,2,3])){
 const bins=[13,7,1];let valid=true;
 for(const n of a){
  for(let i=0;i<3;i++)if(i!==n-1){bins[i]--;bins[n-1]++;if(bins[i]<0)valid=false}
 }
 const ok=valid&&bins.every(n=>n===7);
 assert.equal(s5.check(a)==='',ok);
 if(ok){countS5++;assert.equal(a.filter(n=>n===3).length,s5.answer)}
}
assert.equal(countS5,14);
let countS6=0;
for(let m=0;m<65536;m++){
 let one=[],two=[];
 for(let i=0;i<16;i++)(m&(1<<i)?one:two).push(i+1);
 if(one.length!==8)continue;
 const eq=[1,2,3].every(p=>one.reduce((a,x)=>a+x**p,0)===two.reduce((a,x)=>a+x**p,0));
 assert.equal(s6.check(one)==='',eq);
 if(eq){
  countS6++;
  assert.deepEqual([1,2,3].map(p=>one.reduce((a,x)=>a+x**p,0)),[68,748,9248]);
 }
}
assert.ok(countS6>=2);
});

test('Original 50 extremum parts',()=>{
const rows=globalThis.Profile19Witness;
const assert=require('node:assert/strict');
// Independent specifications for the 50 vectors. Mutating a coordinate may
// still produce a valid witness, e.g. in C61, H22 and E72.
const add=v=>v.reduce((a,b)=>a+b,0);
const ascending=v=>v.slice().sort((x,y)=>x-y);
const range=(n,k=1)=>Array.from({length:n},(_,i)=>k+i);
const distinct=v=>new Set(v).size===v.length;
const digits=n=>Array.from(String(n),Number);
const all=(v,min,max)=>v.every(n=>n>=min&&n<=max);
function coprime(a,b){
 for(let d=2;d<=Math.min(a,b);d++)if(a%d===0&&b%d===0)return false;
 return true;
}
function subsets(v,n,ok,i=0,t=[]){
 if(!n)return ok(t);
 for(let j=i;j<=v.length-n;j++)if(!subsets(v,n-1,ok,j+1,[...t,v[j]]))return false;
 return true;
}
function allowsTriangle(v,s){
 return v.length===7&&all(v,1,s)&&distinct(v)&&add(v)===s&&
   subsets(v,3,t=>2*Math.max(...t)<add(t));
}
function twoCards(v,n){
 if(v.length!==n||!all(v,1,50)||!distinct(v))return false;
 let count=0;
 for(let i=0;i<n;i++){
  const neighbours=v.filter(y=>y!==v[i]&&Math.abs(v[i]-y)%7===0).length;
  if(n===21&&neighbours>=3)return false;
  count+=neighbours;
 }
 return n===21||count===60;
}
// Five teams with six wins account for 30 matches, exactly the ten games
// among these teams plus twenty cross games. A cyclic tournament realizes
// the five scores. Enumerate the six matches among the four remaining teams.
const records=new Set();
for(let mask=0;mask<64;mask++){
 const wins=[0,0,0,0];
 let bit=1;
 for(let i=0;i<4;i++)for(let j=0;j<i;j++,bit*=2)wins[mask&bit?i:j]++;
 records.add(ascending(wins).join());
}
function primeComposite(v,s){
 return v.length===5&&add(v)===s&&all(v,4,150)&&
  v.every(x=>range(Math.floor(Math.sqrt(x))-1,2).some(d=>x%d===0))&&
  subsets(v,2,([a,b])=>coprime(a,b));
}
function oldTen(v){
 return v.length===10&&all(v,10,99)&&distinct(v)&&add(v)===450&&
  add(v.filter(x=>x%10===0))===200;
}
function judges(v,s){
 return v.length===7&&all(v,1,10)&&add(v)===s&&Math.min(...v)+Math.max(...v)===s-38;
}
function exams(v,part){
 if(v.length!==20||!v.every(x=>/^[2345][2345]$/.test(String(x))))return false;
 const a=v.map(x=>Math.floor(x/10)),b=v.map(x=>x%10);
 return add(a)===72&&add(b)===80&&add(a.map((x,i)=>Math.abs(x-b[i])))===28&&
 (part===1?a.filter((x,i)=>x<b[i]).length===6:v.filter(x=>x===55).length===7);
}
const oracle={
 A12:v=>v.join()==='108,240',
 A32:v=>ascending(v).join()==='2,2,2,3,3,5',
 B52:v=>v.length===2&&all(v,1000,9999)&&add(v)===2598&&add(v.flatMap(digits))===42,
 B70:v=>v.length===7&&all(v,1,9)&&add(v)===39&&range(5,0).every(i=>v[i]+v[i+1]+v[i+2]<=15),
 B71:v=>v.join()==='9,1,5,9,1,5,9',
 C12:v=>v.join()==='20,22',
 C32:v=>v.join()==='23,13',
 C42:v=>v.join()==='2600,2520',
 C52:v=>v.join()==='24,21',
 C61:v=>v.length===1&&all(v,1,2026)&&v[0]%14===4,
 C71:v=>v.length===1&&[1980,1981].includes(v[0]),
 D11:v=>v.length===6&&Math.min(...v)>0&&add(v)===89&&ascending(v).every((x,i,a)=>!i||x>=a[i-1]+4),
 D12:v=>oracle.D11(v)&&Math.max(...v)===25,
 D21:v=>allowsTriangle(v,63),
 D22:v=>allowsTriangle(v,100)&&Math.max(...v)===20,
 D32:v=>v.join()==='18,32',
 D42:v=>ascending(v).join()===[...range(17).map(x=>2*x),54].join(),
 D52:v=>{
  if(v.length!==24||!all(v,1,4))return false;
  const bags=range(4).map(b=>range(24).filter(k=>v[k-1]===b));
  return bags.every(b=>add(b)===75)&&distinct(bags.map(b=>b.length));
 },
 D62:v=>ascending(v).join()==='2,3,3,3,3,3,3',
 D70:v=>v.length===12&&all(v,1,24)&&distinct(v)&&v.every(x=>!v.includes(25-x)&&(x===12||!v.includes(24-x))),
 E22:v=>{
  if(v.length!==6||!all(v,1,14))return false;
  let m=0;for(const x of v)m^=(1<<(x-1))|(1<<(x%14));
  return m===((1<<1)|(1<<4)|(1<<8)|(1<<13));
 },
 E42:v=>{
  if(v.length!==19)return false;
  const piles=[0,10,20];
  for(const code of v){
   if(![12,13,21,23,31,32].includes(code))return false;
   const a=Math.trunc(code/10)-1,b=code%10-1;
   if(piles[a]<=piles[b]+1)return false;
   piles[a]--;piles[b]++;
  }
  return piles.every(x=>x===10);
 },
 E72:v=>{
  if(!all(v,1,7)||!distinct(v))return false;
  const collapse=a=>a.reduce((x,y)=>x*y+x+y,0);
  return collapse(v)+collapse(range(7).filter(x=>!v.includes(x)))===400;
 },
 F11:v=>twoCards(v,21),F12:v=>twoCards(v,24),
 F22:v=>v.length===9&&v.filter(x=>x===6).length===5&&records.has(ascending(v.filter(x=>x!==6)).join()),
 F32:v=>{
  if(v.length!==10||add(v)!==22||!all(v,1,6))return false;
  const s=v.map(x=>'B'.repeat(x)+'R').join('');
  return [...s.matchAll(/(?=BBB)/g)].length===9;
 },
 F42:v=>{
  if(v.length!==8||v.some(x=>!/^[1-6]{3}$/.test(String(x))||!distinct(String(x))))return false;
  const sets=range(6).map(i=>range(8,0).filter(j=>String(v[j]).includes(String(i))));
  return sets.every(s=>s.length===4)&&subsets(sets,2,([x,y])=>x.filter(j=>y.includes(j)).length<=2);
 },
 F72:v=>{
  if(v.length!==7||!all(v,0,35)||add(v)!==35)return false;
  const [m,f,i,u,w,z,t]=v;
  return u+w+z+t<=18&&35-f-i-z===22&&35-m-i-w===20&&35-m-f-u===18&&Math.max(u+t,w+t,z+t)===11;
 },
 G12:v=>v.length===6&&distinct(v)&&Math.min(...v)>0&&add(v)===420&&
  Math.max(...v)/Math.min(...v)===2.5&&[3,4].every(n=>subsets(v,n,t=>add(t)%n===0)),
 G22:v=>{
  const k=v.indexOf(0);
  if(k<1||k>=v.length-1||v.length!==20||!distinct(v)||!all(v,0,210))return false;
  const left=v.slice(0,k),right=v.slice(k+1);
  return left.every(x=>x%3===0)&&right.every(x=>x%5===0)&&add(left)===add(right)&&add(v)<=420;
 },
 G32:v=>{
  if(v.length!==5||!distinct(v)||Math.min(...v)<1||add(v)!==76)return false;
  const [a,b,,d,e]=ascending(v);return a*b>=100&&d*e<=300;
 },
 G41:v=>primeComposite(v,208),G42:v=>primeComposite(v,710),
 G62:v=>v.length===5&&v[0]===27&&ascending(v.slice(1)).join()==='12,13,16,27',
 G72:v=>v.join()==='58,41',
 H12:v=>v.join()==='12,10,74',
 H22:v=>v.length===2&&v[0]===65&&[28,32].includes(v[1]),
 H32:v=>{
  if(v.length!==18||v.some(x=>!/^(0|[346]+)$/.test(String(x))||add(digits(x))>10))return false;
  return v.filter(x=>x===46||x===64).length===2&&v.join('').replace(/0/g,'').split('').sort().join('')==='3'.repeat(20)+'4'.repeat(12)+'6'.repeat(10);
 },
 H41:v=>oldTen(v)&&v.filter(x=>x%10===0).length===5,
 H42:v=>oldTen(v)&&Math.min(...v)===32,
 I12:v=>v.join()==='199,19',I21:v=>v.join()==='2,6,8,9,9',I41:v=>v.join()==='2999,29,11,2',
 J42:v=>v.length>0&&v[0]>0&&v.every(x=>/^-?1{1,3}$/.test(String(x)))&&
   v.join('').replace(/-/g,'').length===14&&v.filter(x=>x>0).length===6&&add(v)===101,
 K12:v=>v.join()==='49,31',
 K31:v=>judges(v,47),K32:v=>judges(v,50)&&new Set(v).size===6,
 K41:v=>exams(v,1),K42:v=>exams(v,2)
};
assert.deepEqual(Object.keys(rows).sort(),Object.keys(oracle).sort());
function compare(id,v){
 const wanted=oracle[id](v),msg=rows[id].check(Object.freeze([...v]));
 assert.equal(typeof msg,'string');
 if((msg==='')!==wanted)assert.fail(id+' '+JSON.stringify(v)+' expected '+wanted+' got '+msg);
}
for(const [id,t] of Object.entries(rows)){
 const v=t.witness.slice();
 assert.ok(oracle[id](v),id+' model');
 for(const bad of [NaN,Infinity,-Infinity,0.5,'1',null])assert.ok(t.check([bad,...v.slice(1)]),id+' must reject malformed entries');
 compare(id,v);compare(id,[...v].reverse());compare(id,[]);compare(id,[...v,1]);compare(id,Array(40).fill(0));
 for(let k=0;k<v.length;k++){
  compare(id,v.filter((_,i)=>i!==k));
  for(const x of [-1000000,-1,0,1,2,v[k]-1,v[k]+1,v[(k+1)%v.length],1000000]){
   const w=[...v];w[k]=x;compare(id,w);
  }
  for(let j=k+1;j<v.length;j++){
   const w=[...v];[w[k],w[j]]=[w[j],w[k]];compare(id,w);
   w[k]++;w[j]--;compare(id,w);
  }
 }
}
for(const n of range(2026)){compare('C61',[n]);compare('C71',[n])}
for(const mask of range(128,0))compare('E72',range(7).filter(i=>mask&(1<<(i-1))));
for(const n of range(100))compare('H22',[65,n]);
for(const i of range(9,0))for(const j of range(9,0))for(const k of range(9,0)){
 const v=[6,6,6,6,6,i,j,k,6-i-j-k];compare('F22',v);
}
for(const x of range(599,1000))compare('B52',[x,2598-x]);
for(const x of range(9))for(const y of range(9)){
 const v=[9,x,6-x,9,y,6-y,9];compare('B70',v);compare('B71',v);
}
for(const x of range(13,0))for(const a of range(26-2*x,0))for(const b of range(26-2*x-a,0)){
 const c=25-2*x-a-b;
 compare('F72',[22-a-b-x,20-a-c-x,18-b-c-x,a,b,c,x]);
}
for(const id of ['F42','H32','K41','K42']){
 const values=rows[id].witness.map(x=>Number(String(x).split('').reverse().join('')));
 compare(id,values);
}

assert.ok(rows.B70.check([9,3.5,2.5,9,3,3,9]));
assert.ok(rows.G72.check([NaN,41]));
for(const id of ['D11','D12'])compare(id,[25,21,17,13,9,4]);
compare('F22',[6,6,6,6,6,0,0,3,3]);
compare('F22',[6,6,6,6,6,2,1,1,2]);
compare('F11',range(21,30));
compare('F12',range(24,27));
compare('F42',rows.F42.witness.map(x=>Number(String(x).split('').reverse().join(''))));
compare('G22',[42,33,27,24,21,18,15,12,9,6,3,0,45,40,35,30,25,20,10,5]);
compare('H32',rows.H32.witness.map(x=>x===433?343:x));
compare('J42',[1,111,1,1,1,1,-1,-1,-1,-11,-1]);
});
