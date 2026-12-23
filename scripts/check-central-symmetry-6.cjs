'use strict';
// Run from the repository root with node scripts/check-central-symmetry-6.cjs.
const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm");
const els={},local={};
function el(id){
 return els[id]||(els[id]={id,insertAdjacentHTML(){},style:{},setAttribute(){},addEventListener(evt,f){this[evt]=f},append(){},showModal(){this.open=true},close(){this.open=false}});
}
const context={console,assert,window:{innerWidth:1000,addEventListener(){}},document:{getElementById:el,querySelector:el},localStorage:{getItem:k=>local[k],setItem:(k,v)=>local[k]=v}};
const page=fs.readFileSync("trainers/central-symmetry-6.html","utf8");
assert.match(page,/connect-src 'none'/);
// Only the two static site navigation scripts may accompany this trainer.
const includes=Array.from(page.matchAll(/<script[^>]*\bsrc="([^"]+)"/g),m=>m[1]);
assert.deepEqual(includes,[
  '/assets/assistant/navigator-data.js?v=20261105-site1',
  '/assets/assistant/navigator-widget.js?v=20261105-site1'
]);
assert.doesNotMatch(page, /<iframe|WebSocket|XMLHttpRequest|sendBeacon|postMessage|\bfetch\s*\(|amvera|board-sync/i);
const code=page.split('<script>')[1].split('</script>')[0];
const tests=`
const ctrl=id=>$("controls").click({target:{closest:()=>({id})}});
let statistics={flows:0,actions:0,errors:0,back:0,hints:0},problems=new Set();
let orig=render;render=function(){
 statistics.actions++;orig();
 let count = curr().i+(curr().phase!=='point'?1:0);
 assert.equal(($("mat").innerHTML.match(/′<[/]text>/g)||[]).length,count,"No unearned points");
 assert.equal(($("track").innerHTML.match(/pill ok/g)||[]).length,count,"No unearned ticks");
 for(let id of ["mat","question","instruction","message","track","controls"]){
   let html=$(id).innerHTML||$(id).textContent||'';
   if(/undefined|NaN|Infinity|0 клеток/.test(html)) problems.add([id,state.v,state.t,html.slice(0,200)].join(' '));
 }
}
const compare=[[ [13,10] ],[[4,5],[12,1]],[[5,9],[2,2]],[[13,6],[11,10],[5,8]],[[14,6],[11,9],[9,8],[10,2]],[[13,11],[8,9],[3,10],[5,7],[11,7]]];
for(let type of ['standard','errors','direct','hints']){
for(let v=0;v<=1;v++){
for(let mode=0;mode<=1;mode++){
 state={v,t:0,mode,all:Array.from({length:12},fresh)};
 for(let t=0;t<6;t++){
  start(t);
  let [o,ps]=(v?extra:base)[t],expected=ps.map(([x,y])=>[o[0]*2-x,o[1]*2-y]);
  if(!v)assert.deepEqual(expected,compare[t]);
  for(let each of expected){assert(each[0]>0 && each[0]<16 && each[1]>0 && each[1]<12); assert(!ps.some(p=>same(each,p)))}
  let s=curr();
  for(let i=0;i<ps.length;i++){
   let z=expected[i];assert.equal(s.i,i);assert.equal(s.phase,'point');
   let [x,y]=z;
   const bad=(pt)=>{
     let before=[s.phase,s.i,s.turn,s.joined,s.errors+1]; selectPoint(pt); statistics.errors++; assert.equal(!!feedback,true); assert.deepEqual([s.phase,s.i,s.turn,s.joined,s.errors],before);
   };
   if(type==='errors')for(let j of [o,ps[i],[x-1,y],[x,y+1],[16,12],[0,0]]){if(!same(j,info().target)&&!same(j,z))bad(j)}
   if(type==='errors'){ctrl('hint');statistics.hints++;assert(feedback);assert.equal(tip,1)}
   if(type==='hints'){ctrl("hint");ctrl("hint");ctrl("hint");statistics.hints+=2;assert.equal(tip,0)}
   if(!mode&&type!=='direct'&&x!==o[0]&&y!==o[1]){
    let mid=[x,o[1]];assert.deepEqual(info().target,mid);
    selectPoint(mid);assert(s.turn);
    if(type==='errors'){
     ctrl('back');statistics.back++;assert(!s.turn);selectPoint(mid);assert(s.turn);bad(mid); bad(o);bad([x-1,y]);bad([x,y-1])
    }
    if(type==='errors'){ctrl('hint');statistics.hints++;assert(feedback);assert.equal(tip,1)}
   if(type==='hints'){ctrl("hint");ctrl("hint");statistics.hints+=2}
   }
   selectPoint(z);assert(!s.turn);
   if(i+1<ps.length){assert.equal(s.phase,'pair');ctrl('nextPoint');}
  }
  if(t>1){
   assert.equal(s.phase,'join');
   let clicks=t===2?expected:expected.concat([expected[0]]);
   for(let j=0;j<clicks.length;j++){
    assert.equal(s.joined,j);
    if(type==='errors'){
     let lastBend=[expected.at(-1)[0],o[1]];
     if(!same(lastBend,clicks[j])){
       let previous=s.errors;selectPoint(lastBend);statistics.errors++;
       assert.equal(s.errors,previous+1);assert(!s.turn);assert(feedback);
     }
     let errs=s.errors;selectPoint(o);statistics.errors++;assert.equal(s.errors,errs+1);assert.equal(s.joined,j);
     if(j){ctrl('back');statistics.back++;assert.equal(s.joined,j-1);selectPoint(clicks[j-1]);assert.equal(s.joined,j)}
    }
    if(type==='hints'){ctrl('hint');statistics.hints++;assert.equal(tip,1)}
    selectPoint(clicks[j]);
   }
  }
  assert.equal(s.phase,'done');
  ctrl('lines');ctrl('lines');
  assert.equal(s.solo,!!mode);
  if(type!=='errors')assert.equal(s.errors,0);
  statistics.flows++;
 }
 report();
 assert.equal(group().every(s=>s.phase==='done'),true);
}
}
}
for(let n=0;n<4;n++)example(n);
assert.equal(statistics.flows,96);
assert.equal(problems.size,0);
console.log("CENTRAL_SYMMETRY_6_OK",statistics);
`
vm.runInNewContext(code+tests,context);
