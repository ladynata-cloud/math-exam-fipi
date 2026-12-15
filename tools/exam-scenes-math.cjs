// Offline check of the project's own scene module, no DOM or third-party pages.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const source=path.resolve(__dirname,'../assets/learning/stuck-scenes.js');
const ctx={window:{}};
vm.runInNewContext(fs.readFileSync(source,'utf8').replace('window.MathExamScene={mount,status};','window.lessons=lessons;'),ctx);
let count=0;
function verify(id,stage,d,want,r={}){
  const actual=ctx.window.lessons[id].check(stage,d,r);
  assert.equal(!!actual.good,want,JSON.stringify({id,stage,d,r,want,actual}));
  count++;
}
for(let stage=0;stage<3;stage++){
  for(let x=1;x<=100;x++)for(let y=1;y<=(stage===1?1:100);y++)for(let fix=1;fix<=3;fix++){
    const counter=[Number.isInteger(x*y/6)&&!Number.isInteger(x/6)&&!Number.isInteger(y/6),
      x%6===0&&x%12!==0,x%2===1&&y%2===1][stage];
    verify('witness',stage,{x,y,fix:String(fix)},counter&&fix===[2,3,1][stage]);
  }
  for(let x=-8;x<=24;x++)for(let y=-5;y<=30;y++){
    const xy=[[3,10],[6,20],[10,9]][stage];
    verify('scale',stage,{x,y},x===xy[0]&&y===xy[1]);
    const t=x/y;
    verify('fraction',stage,{x,y},Math.abs([0.6*t+0.5-2,4*t/7-2/3-2,2*t/3-1][stage])<1e-9);
    if(stage===0)for(let k=1;k<=4;k++)verify('rhombus',stage,{x,y},x===2&&y===k**2+1&&x!==y,{k});
    if(stage===1)verify('rhombus',stage,{x,y},x>=1&&x<=9&&x!==3&&y===x*x+9);
    if(stage===2)verify('rhombus',stage,{x,y},x>0&&x*x+9===y&&y===13);
  }
}
const zero=x=>Math.abs(x)<1e-8;
// Direct evaluation at multiples of π/6. Completeness follows by factoring
// (1−sin x)(1+2 sin x) and cos x(2 sin x−√3).
const angles=(lo,hi,fn)=>Array.from({length:hi-lo+1},(_,j)=>j+lo).filter(n=>zero(fn(n*Math.PI/6)));
const first=angles(6,15,x=>Math.cos(2*x)+Math.sin(x)),last=angles(-6,3,x=>Math.sin(2*x)-Math.sqrt(3)*Math.cos(x));
assert.deepEqual(first,[7,11,15]);assert.deepEqual(last,[-3,2,3]);
for(let x=-8;x<=20;x++){
  for(let y=1;y<13;y++)verify('denominator',0,{x,y},first.some(n=>n*y===6*x&&zero(Math.cos(n*Math.PI/6))));
  verify('denominator',1,{x},first.filter(n=>!zero(2*Math.sin(n*Math.PI/6)+x)).join(',')==='15');
  verify('denominator',2,{x},last.filter(n=>!zero(2*Math.cos(n*Math.PI/6)+x)).join(',')==='-3,3');
}
const roots=(q,b)=>b<0?0:new Set([q-b,q+b].filter(x=>x>=0).flatMap(x=>[-Math.sqrt(x),Math.sqrt(x)])).size;
for(let x=-9;x<=19;x++){
  verify('param',0,{x},x===roots(4,4));
  verify('param',2,{x},roots(9,x+4)===3);
}
const ns=[-1,0,.5,1,2].map(a=>a>1?0:new Set([1+Math.sqrt(1-a),1-Math.sqrt(1-a)].filter(x=>x>=0).flatMap(x=>[-x,x])).size);
for(let j=0;j<5;j++)for(let x=0;x<=5;x++){
  verify('param',1,Object.fromEntries(ns.map((n,k)=>['x'+k,j===k?x:n])),ns[j]===x);
}
console.log('Verified',count,'input combinations including all bounded counterexample pairs and correction choices.');
