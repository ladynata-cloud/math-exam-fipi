'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bank=require('../ege-profil/rehearsal/box-transfer.js');
const {matches}=require('../ege-profil/rehearsal/practice.js');
const source=require('../ege-profil/start/stereo-data.js').find(l=>l.id==='stereo-box');
const kinds={sVolume:'box-volume',sSurface:'box-surface',sHeight:'box-height'};
const pts=s=>s.split(' ').map(p=>p.split(',').map(Number));
const near=(x,y)=>assert(Math.abs(x-y)<0.004,`${x} ≠ ${y}`);
const vector=([x,y],[u,v])=>[u-x,v-y];
const distance=(p,q)=>Math.hypot(...vector(p,q));
function square([p,q,r],o,u,v,du,dv){
  near(distance(o,p)+distance(p,u),distance(o,u));
  near(distance(o,r)+distance(r,v),distance(o,v));
  const [dx,dy]=vector(o,p);
  near(q[0],r[0]+dx);
  near(q[1],r[1]+dy);
  near(distance(o,p)/distance(o,u)*du,distance(o,r)/distance(o,v)*dv);
  assert(Math.min(distance(o,p),distance(o,r))>9);
}
function drawing(svg,a,b,h,key) {
  const height=key==='sHeight',surface=key==='sSurface';
  const alt=svg.match(/role="img" aria-label="([^"]+)"/)[1];
  assert.deepEqual(alt.match(/\d+/g).map(Number),height?[a,b]:[a,b,h]);
  const [, ,w,H]=svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  const lines=Array.from(svg.matchAll(/<polyline points="([^"]+)"[^>]*stroke-dasharray="([^"]+)"/g));
  assert.deepEqual(lines.map(m=>m[2]),['4 4','4 4','none','none','none','none','none']);
  const [[base,D,back],[hidden,top],[A,B,C,W,T,U,V,F],[end,right],[bottom,left],frontMark,baseMark]=lines.map(m=>pts(m[1]));
  assert.deepEqual([base,back,hidden,top,F,end,right,bottom,left],[A,C,D,T,B,V,W,A,U]);
  const k=distance(A,B)/a,dir=Math.sign(B[0]-A[0]);
  assert.equal(A[1],B[1]);
  assert.equal(U[0],A[0]);
  near(A[1]-U[1],k*h);
  // Recover every hidden and visible corner from the three physical lengths.
  for(const [p,x,y,z] of [[A,0,0,0],[B,a,0,0],[C,a,b,0],[D,0,b,0],[U,0,0,h],[V,a,0,h],[W,a,b,h],[T,0,b,h]]) {
    near(p[0],A[0]+dir*k*(x+.62*y));
    near(p[1],A[1]-k*(z+.36*y));
    assert(p[0]>25 && p[0]<w-25 && p[1]>15 && p[1]<H-24);
  }
  square(frontMark,U,V,A,a,h);
  square(baseMark,B,A,C,a,b);
  const faces=Array.from(svg.matchAll(/<polygon points="([^"]+)"/g),m=>pts(m[1]));
  assert.deepEqual(faces,surface?[[A,B,V,U],[B,C,W,V],[U,V,W,T]]:[[A,B,C,D]]);
  const labels=Array.from(svg.matchAll(/<text x="([^"]+)" y="([^"]+)"[^>]*>([^<]+)<\/text>/g),m=>[+m[1],+m[2],m[3]]);
  assert.deepEqual(labels.map(p=>p[2]),[String(a),String(b),height?'?':String(h)]);
  assert(labels[0][1]>A[1] && labels[1][1]>C[1] && dir*(labels[2][0]-A[0])<0);
  for(const [x,y] of labels)assert(x>12 && x<w-12 && y>15 && y<H-7);
}

for(const [key,kind] of Object.entries(kinds))test('№3 · '+key+' · текст, расчёт, проекция и разбор ошибок',()=>{
  const original=source.tasks.filter(t=>t.meta.kind===kind);
  assert.equal(original.length,key==='sSurface'?2:1);
  const tasks=[0,1,2].map(n=>bank[key](n));
  for(const field of ['answer','figure','prompt'])assert.equal(new Set(tasks.map(q=>q[field])).size,3);
  for(const q of tasks) {
    const [a,b,n]=q.prompt.match(/\d+/g).map(Number);
    const h=key==='sHeight'?n/a/b:n;
    assert(Number.isInteger(h)&&h>0);
    drawing(q.figure,a,b,h,key);
    const base=a*b,side=b*h,front=a*h;
    const total=2*base+(a+b)*2*h;
    const [steps,wrong,unit]={
      sSurface:[[base,front,side,total],total/2,'см²'],
      sVolume:[[base,a*side],base,'см³'],
      sHeight:[[base,h],side,'см']
    }[key];
    assert.equal(q.unit,unit);
    assert.deepEqual(q.steps.map(s=>s[2]),steps);
    assert.equal(q.answer,steps.at(-1));
    assert(!original.some(t=>t.answer===q.answer));
    assert.equal(q.mistake[0],wrong);
    assert(!matches(wrong,q.answer));
    for(const x of steps)assert(matches(String(x),x));
    assert.equal(q.methods.length,3);
    assert.equal(new Set(q.methods.map(m=>m[0])).size,3);
    for(const t of [q.title,q.prompt,q.solution,q.mistake[1],...q.methods.flat(),...q.steps.flatMap(([p,h,,w])=>[p,h,w])]){
      assert(typeof t==='string' && t.trim().length);
      assert.doesNotMatch(t,/undefined|NaN|Infinity/);
    }
    assert(q.solution.includes(q.answer+' '+unit));
  }
});
