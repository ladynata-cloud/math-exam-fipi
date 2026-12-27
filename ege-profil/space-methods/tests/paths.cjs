'use strict';
// Extra methods use the lesson engine, but their own intermediate oracles.
const assert=require('node:assert/strict');
for(const f of ['math','bank-23','bank-24','bank-25','bank-26','bank-early','challenges','extra14','paths14'])require('../'+f+'.js');
const all=[...MEChallenges,...MEBank,...MEExtra14],paths=MEPaths14;
const s=Math.sqrt;
const expected={
 'm1/1':[3*4*6/6,12/5,Math.hypot(6,12/5),5*Math.hypot(6,12/5)/2,1/Math.hypot(1/3,1/4,1/6)],
 'm1/2':[[12/3,12/4,12/6],Math.hypot(4,3,2),12/s(29)],
 'm2/1':[(100+441-289)/42,s(100-36),0,-120/15,8/17],
 'm3/1':[6,2,4,Math.hypot(2,2,-2)],
 'm4/1':[16+4,20-48/4,4+4,6*8*s(3)/4],
 'm5/1':[1/3,2/9,2,216-216/9],
 'm6/1':[s(36-9),[3,-s(27),s(12)],s(48),s(27/48)],
 'm7/1':[6/s(2),[0,0,1],1,1/3],
 'b2601/1':[-2,1,s(36-9),s(27)*s(3),9*s(3)*9/3],
 'b2602/1':[s(64-16),s(48/3),8*8*s(3)/4*4/3],
 'b2406/0':[0,17*17,8**2/17**2,1/Math.hypot(1/8,1/15)],
 'b2406/1':[120/15,s(64+225),1/Math.hypot(1/8,1/15)],
 "b1901/1":[5.196152422706632, 46.76537180435969, 0.5, 31.176914536239792],
 "b1902/0":[4, 3, 4, 96],
 "b1903/1":[4.242640687119285, 0.3333333333333333, 0, 6.928203230275509, 18],
 "b1904/1":[60, -1, 6, 3.464101615137755],
 "b1905/1":[0.6666666666666665, 0.33333333333333337, 0.8386278693775346],
 "b1906/1":[0.75, 3, 5.656854249492381, 1.7320508075688772, 14.696938456699067],
 "b1907/1":[3, 0.49999999999999983, 7.542472332656506, 11, 41.48359782961078],
 "b1908/1":[0, 6, 24, 4, 0.242535625036333],
 "b2401/0":[0.5, 6, 24, 4.242640687119285],
 "b2402/1":[1.7320508075688772, 0.4, 3.6, 12.99038105676658, 15.588457268119896],
 "b2403/1":[1, 2, 6, -1, 0.6666666666666666, 6],
 "b2404/1":[2, 1.5, 0.75, 3],
 "b2405/0":[0, 119, 195, 0.6102564102564103],
 "b2301/1":[0.25, 1.25, 0.5, 9.797958971132713, 0.125, 8.573214099741124],
 "b2302/1":[1, 3.1622776601683795, 2, 0.16666666666666666, 3.6893239368631097],
 "b2303/1":[3, 2.5, 0.06666666666666658, 0.6123724356957945, 1.6329931618554525],
 "b2304/1":[0.6, 0.24, 0.4, 2.4, 3.6],
 "b2305/1":[0.5, 180, 39.230090491866065, 0.3333333333333333, 65.38348415311012],
 "b2306/1":[0.8571428571428571, 3.4285714285714284, 12],
 "b2501/1":[[3, 2, 1], [1, -3, 1], 0.6666666666666667, [-2, 0, 2], 3.3166247903554007, 9.949874371066203],
 "b2502/1":[22, [2, 1.7320508075688772, 0], 23, 3, 4.7169905660283025, 4.085033659592048],
 "b2503/1":[0.33333333333333337, [-1.5, 2.5, 2.7386127875258306], 3.708099243547832, 0.674199862463242],
 "b2504/1":[0.3333333333333333, [6, 0, 2], 10.392304845413264, 32.86335345030997],
 "b2505/1":[0.5, 0.5, [0.5, 0, 0.25], 0.24206145913796356, 4],
 "b2506/1":[[1, 1, 0], 4, 0.2962962962962961, 0.5],
 "x01/1":[[-3, 2.598076211353316, 0], 5.196152422706632, 0.4444444444444444, 7.3484692283495345, 0.816496580927726],
 "x02/1":[0.25, [0, 3.464101615137755, 0], [0, 1.7320508075688774, -9.797958971132712], 5.65685424949238, 0.1818181818181818, 0.9045340337332909],
 "x03/1":[0.6324555320336758, 2, 2.449489742783178],
 "x04/1":[6, 12, 1.7320508075688772, 3.4641016151377544],
 "x05/1":[276, 120, 396],
 "x06/1":[[0, 4, -3], [0, 3, 4], [3, 0, 4], 16, 0.64],
 "x07/1":[15, 3.75, 155, -0.36, 0.36],
 "x08/1":[12, 48, 12.36931687685298, 49.47726750741192, 2.910427500435996],
 "b2603/1":[[0, 12, -2], [12, 12, -6], [2, 1, 6], 36, 5.622255427989819],
 "b2604/1":[12.727922061357857, 4.242640687119286, 18, 18, 36],
 "b2604/2":[12, 6, 36],
 "b2605/1":[[-8, 8, 0], [-4, 12, 0], 25.298221281347036, 2158.7815493416138],
 "b2605/2":[0.5, 0.5, [4, 12, 0], 25.298221281347036, 2158.7815493416138],
};
const sub=(x,y)=>x.map((v,i)=>v-y[i]);
const dot=(a,b)=>a.reduce((r,x,i)=>r+x*b[i],0);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
let count=0,steps=0,values=0,angles=0;
for(const item of all){
 const branches=paths[item.id];
 assert(branches,item.id);
 assert.equal(Object.keys(branches).length,item.methods.length-1,item.id);
 for(const [index,path] of Object.entries(branches)){
  const key=item.id+'/'+index;
  const points={...item.scene.points,...path.scene?.points};
  const answers=[];
  assert(item.methods[index],key);
  assert(path.steps.length>=3,key);
  count++;
  for(const q of path.steps){
   steps++;
   assert(q.hint&&q.q&&q.why,key);
   if(q.options){
    assert(q.options.includes(q.a),key);
    assert.equal(new Set(q.options).size,q.options.length,key);
    assert(q.options.every(v=>v===q.a||q.errors[v]),key);
   }else if(q.type==='points'){
    assert(q.a.every(name=>points[name]),key);
   }else{
    answers.push(q.a);
    for(const a of [q.a].flat())assert(Number.isFinite(MEMath.read(a)),key);
    if(!Array.isArray(q.a))for(const e of Object.keys(q.errors||{}))assert(!MEMath.eq(q.a,e),key+' mistaken misconception '+e);
   }
   const m=q.mark||{};
   for(const kind of ['angles','arrows','segments','shade']){
    for(const name of (m[kind]||[]).flat())assert(points[name],key+' missing '+name);
   }
   for(const [a,b,c] of m.angles||[]){
    angles++;
    const u=sub(points[a],points[b]),v=sub(points[c],points[b]);
    assert(Math.abs(dot(u,v))/Math.hypot(...u)/Math.hypot(...v)<1e-8,key+' angle '+a+b+c);
   }
   if(m.shade?.length>=4){
    const [x,y,z,...rest]=m.shade.map(k=>points[k]),n=cross(sub(y,x),sub(z,x));
    for(const p of rest)assert(Math.abs(dot(sub(p,x),n))<1e-7,key+' non-planar '+m.shade);
   }
  }
  assert(MEMath.eq(path.steps.at(-1).a,item.final?.a??item.steps.at(-1).a),key+' wrong final');
  assert.equal(answers.length,expected[key]?.length,key);
  for(const [i,row] of answers.entries()){
   const ref=[expected[key][i]].flat();
   assert.equal([row].flat().length,ref.length,key);
   for(const [j,n] of [row].flat().entries()){
    assert(MEMath.eq(n,ref[j]),key+' '+i+' expected '+ref[j]+' got '+n);
    values++;
   }
  }
 }
}
assert.equal(count,50);
console.log({branches:count,steps,values,angles});
