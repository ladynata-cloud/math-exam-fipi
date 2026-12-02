'use strict';
const assert = require('node:assert/strict');
const {config,section,visibleCubeSegment,v,edges,parse,eq}=require('../trainers/discovery-workshop.js');
let checks=0;
function verify(value, message){assert.ok(value,message);checks++;}
for (const [id, cfg] of Object.entries(config)) {
 for (const c of cfg.cases) {
  const steps=cfg.steps(c);
  verify(steps.length>=3 && steps.every(s=>Number.isFinite(s.a)&&s.q&&s.h&&s.why), id+' finite guided steps '+c);
  if(id==='percent') verify(steps[1].a+steps[3].a===c[0], 'discount and payment sum to original price');
  if(id==='graph') verify(steps[3].a===2*c[0]+c[1], 'linear substitution');
  if(id==='pythagoras') verify(c[0]**2+c[1]**2===c[2]**2,'right triangle');
  if(id==='probability') verify(Math.abs(steps[2].a+steps[3].a-1)<1e-9,'complement');
  if(id==='derivative') verify(steps[3].a===2*c[0],'derivative of x²');
  if(id==='section') verify([3,6].includes(section(c[0]).length),'cube section count');
 }
}
for(let t=.05;t<3;t+=.05) verify(section(t).every(p=>p.every(x=>x>=-1e-8&&x<=1+1e-8)&&Math.abs(p.reduce((x,y)=>x+y,0)-t)<1e-7),'section coordinates satisfy cube and plane');
const hexagon=section(1.5);
verify(hexagon.length===6 && new Set(hexagon.map(p=>p.join(','))).size===6 &&
 hexagon.every(p=>[...p].sort().join(',')==='0,0.5,1'),'central section has six distinct edge midpoints');
for(let i=0;i<hexagon.length;i++){
 const a=hexagon[i],b=hexagon[(i+1)%hexagon.length];
 verify(a.some((x,j)=>(x===0||x===1)&&b[j]===x),'consecutive points share a cube face');
 verify(Math.abs(Math.hypot(...a.map((x,j)=>x-b[j]))-Math.SQRT1_2)<1e-8,'equal consecutive edge lengths');
}
verify(hexagon.filter((p,i)=>visibleCubeSegment(p,hexagon[(i+1)%6])).length===3,'three near and three hidden section sides');
const hidden=edges.filter(([i,j])=>!visibleCubeSegment(v[i],v[j]));
verify(hidden.length===3 && hidden.every(([i,j])=>i===0||j===0),'three hidden cube edges meet at the far corner');
verify(parse('3/5')===.6 && parse('−1,5')===-1.5 && Number.isNaN(parse('1/0')) && Number.isNaN(parse('')),'number parsing');
console.log(checks+' checks passed');
