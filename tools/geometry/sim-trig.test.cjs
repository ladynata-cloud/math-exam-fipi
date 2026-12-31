'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const window={};
runInNewContext(readFileSync(require.resolve('../../geometry-course/assets/sim-trig.js'),'utf8'),{window});
const {74:ratios,75:special}=window.SimTrig;

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`);
const distance=([x,y],[u,v])=>Math.hypot(u-x,v-y);
const number=s=>Number(s.replace(',','.'));
const labels=svg=>[...svg.matchAll(/<text [^>]+>([^<]+)<\/text>/g)].map(m=>m[1]);
const vertices=svg=>Object.fromEntries([...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" data-point="(.)"/g)]
  .map(([,x,y,id])=>[id,[Number(x),Number(y)]]));
function expr(value) {
  const [a,b]=value.split('√');
  return b?number(a||'1')*Math.sqrt(number(b)):number(a);
}

// Read the printed length nearest each midpoint. The drawings and the
// fractions must be correct independently of the accessible description.
function sideLabels(svg,names,unit) {
  const points=vertices(svg), colors={};
  const values=[...svg.matchAll(/<text x="([^"]+)" y="([^"]+)" fill="([^"]+)" [^>]*>([\d,√]+)<\/text>/g)]
    .map(([,x,y,color,t])=>({point:[Number(x),Number(y)],color,length:expr(t)}));
  for(const name of names) {
    const a=points[name[0]],b=points[name[1]];
    const center=a.map((v,i)=>(v+b[i])/2);
    const [label]=values.sort((u,v)=>distance(u.point,center)-distance(v.point,center));
    near(label.length,distance(a,b)/unit);
    colors[name]=label.color;
  }
  return colors;
}

// Measure the visible arc. Its endpoints must lie on the two selected rays.
function sector(svg,vertex,first,second) {
  const [,start,r,t,end]=svg.match(/<path d="M([\d.,]+)A([\d.]+),([\d.]+) 0 0,1 ([\d.,]+)"/);
  const [p,q]=[start,end].map(s=>s.split(',').map(Number));
  near(Number(r),Number(t));
  for(const [point,side] of [[p,first],[q,second]]) {
    near(distance(point,vertex),Number(r));
    near(distance(point,side)+Number(r),distance(vertex,side));
  }
  return 2*Math.asin(distance(p,q)/(2*Number(r)));
}

// Each marker has two interior sides, not a filled rectangle. Its open ends
// belong to the actual horizontal and vertical rays including the old trace.
function squares(svg,expected) {
  const marks=[...svg.matchAll(/<path data-right-angle="([^"]+)" d="M([^l]+)l0,([^l]+)l([^,]+),0" fill="none"/g)];
  assert.deepEqual(marks.map(m=>m[1]).sort(),Object.keys(expected).sort());
  for(const [,id,point,vertical,horizontal] of marks) {
    const [v,hRay,vRay]=expected[id];
    const [x,y]=point.split(',').map(Number);
    const dx=Number(horizontal),dy=Number(vertical);
    near(Math.abs(dx),Math.abs(dy));assert.ok(Math.abs(dx)>0);
    near(distance([x+dx,y],v),0);
    near(distance([x,y],hRay)+Math.abs(dx),distance(v,hRay));
    near(distance([x+dx,y+dy],vRay)+Math.abs(dy),distance(v,vRay));
  }
}

function validate(experience,controls) {
  const frame=experience.render(Object.freeze(controls));
  assert.match(frame.svg,/^<svg .*role="img" aria-label="[^"]+"/);
  assert.doesNotMatch(frame.svg,/NaN|Infinity|undefined|<script/);
  assert.ok(frame.readout.length>0&&frame.readout.length<=65);
  assert.ok(frame.note.length>0&&frame.note.length<=140);
  return frame;
}

test('74 · five true scales, two viewpoints, three fractions per viewpoint',()=>{
  const original=vertices(ratios.render(ratios.start).svg);
  for(let scale=0;scale<5;scale++)for(let vertex=0;vertex<2;vertex++)for(let ratio=0;ratio<3;ratio++) {
    const {svg,readout,note}=validate(ratios,{scale,vertex,ratio});
    const k=1+scale/4, letter=vertex?'B':'A';
    const {A,B,C}=vertices(svg);
    const sides={AC:distance(A,C)/10,BC:distance(B,C)/10,AB:distance(A,B)/10};
    near(sides.AC,15*k);near(sides.BC,8*k);near(sides.AB,17*k);
    const colors=sideLabels(svg,Object.keys(sides),10);
    const marks={C:[C,A,B]};
    if(scale)marks['C₀']=[original.C,A,original.B];
    squares(svg,marks);
    const angle=vertex?sector(svg,B,C,A):sector(svg,A,B,C);
    const measured=[Math.sin(angle),Math.cos(angle),Math.tan(angle)];
    const all=Array.from(readout.matchAll(/(sin|cos|tg)\s([AB])\s=\s(\d+)\/(\d+)/g));
    assert.equal(all.length,3);
    for(const [i,[,fn,v,a,b]] of all.entries()) {
      assert.equal(fn,['sin','cos','tg'][i]);
      assert.equal(v,letter);
      near(Number(a)/Number(b),measured[i]);
    }
    const [opposite,adjacent]=vertex?['AC','BC']:['BC','AC'];
    assert.equal(colors[opposite],'#ffcb6b');assert.equal(colors[adjacent],'#76f1cc');
    const [n,d]=[[opposite,'AB'],[adjacent,'AB'],[opposite,adjacent]][ratio];
    const [fn,top,bottom,equal,num,den]=labels(svg).slice(-6);
    assert.deepEqual([fn,top,bottom,equal],[all[ratio][1]+' '+letter+' =',n,d,'=']);
    near(number(num),sides[n]);near(number(den),sides[d]);
    near(number(num)/number(den),measured[ratio]);
    assert.ok(note.includes(n+' на '+d));
    assert.ok(note.includes(opposite+' противолежащий, '+adjacent+' прилежащий'));
  }
  const start=validate(ratios,ratios.start),after=validate(ratios,ratios.after);
  assert.equal(start.readout,after.readout);
  assert.match(after.svg,/sin A = BC\/AB = 16\/34/);
  assert.equal(ratios.choices[ratios.correct],'Не изменится');
});

test('75 · no premature answer, the altitude bisects both angle and base, the diagonal bisects a square',()=>{
  for(let angle=0;angle<4;angle++) {
    const {svg}=validate(special,{angle});
    const {A,B,C,D}=vertices(svg);
    const divide=angle===3;
    near(distance(A,D),204);near(distance(B,D),204);
    near(distance(A,B),divide?204*Math.SQRT2:204);
    if(!angle) {
      assert.equal(C,undefined);
      sideLabels(svg,['AD','BD','AB'],102);
      near(sector(svg,B,D,A),Math.PI/3);
      squares(svg,{});
      assert.equal((svg.match(/>\?<\/text>/g)||[]).length,3);
      assert.doesNotMatch(svg,/1\/2|√3/);
      continue;
    }
    near(distance(A,C),divide?204:102);
    near(distance(B,C),divide?204:102*Math.sqrt(3));
    if(!divide)near(distance(C,D),102);
    const colors=sideLabels(svg,divide?['AC','BC','AB']:['AC','BC','AB','CD','BD'],102);
    assert.equal(colors[angle===1?'AC':'BC'],'#ffcb6b');
    assert.equal(colors[angle===1?'BC':'AC'],'#76f1cc');
    squares(svg,divide?{A:[A,C,D],B:[B,D,C],C:[C,A,B],D:[D,B,A]}:{C:[C,A,B]});
    const a=angle===1?sector(svg,B,C,A):sector(svg,A,B,C);
    const degrees=[0,30,60,45][angle];
    near(a*180/Math.PI,degrees);
    const trig=[Math.sin(a),Math.cos(a),Math.tan(a)];
    const texts=labels(svg);
    const heading=(angle===1?'∠ABC':'∠BAC')+' = '+degrees+'°';
    assert.ok(texts.includes(heading));
    const table=texts.slice(texts.indexOf(heading)+1);
    for(const [i,fn] of ['sin','cos','tg'].entries()) {
      assert.equal(table.shift(),fn+' '+degrees+'°');
      assert.equal(table.shift(),'=');
      const num=expr(table.shift()),den=table.length&&!table[0].includes('°')?expr(table.shift()):1;
      near(num/den,trig[i]);
    }
    assert.equal(table.length,0);
  }
  const after=validate(special,special.after);
  assert.match(after.svg,/sin 30° = 1\/2/);
  assert.equal(special.choices[special.correct],'1/2');
});
