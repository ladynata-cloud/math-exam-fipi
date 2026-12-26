'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bank=require('../ege-profil/rehearsal/geometry.js');

// Read the givens back from the pupil's prompt, independently of generator data.
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} ≠ ${b}`);
const dist=([x,y],[u,v])=>Math.hypot(u-x,v-y);
const angle=(a,o,b)=>{
  const u=dist(a,o),v=dist(b,o);
  return Math.acos((u*u+v*v-dist(a,b)**2)/(2*u*v))*180/Math.PI;
};
const points=(svg,tag)=>[...svg.matchAll(new RegExp('<'+tag+' points="([^"]+)"','g'))]
  .map(row=>row[1].split(' ').map(p=>p.split(',').map(Number)));
const ungrid=([x,y])=>[(x-153)/24,(95-y)/24];
const checks={
  '1'([ab,p,q],[h,k,a],{lines}){
    close(a/ab,Math.sin(Math.atan(p/q)));
    close(h*k,ab);
    close(a*k**-1,p);
    const [A,C,B]=lines[0];
    close(angle(A,C,B),90);
    close(dist(B,C)/dist(A,C),p/q,.0001);
  },
  '2'([ax,ay,bx,by,cx,cy,dx,dy,m],[u,v,a],{lines,heads}){
    assert.deepEqual(lines.slice(-2).map(p=>ungrid(p[0])),[[ax,ay],[cx,cy]]);
    assert.deepEqual(heads.slice(-2).map(p=>ungrid(p[0])),[[bx,by],[dx,dy]]);
    close(ax+u,bx);
    close(cx+v,dx);
    close(a,(m*bx-dx)-(m*ax-cx));
    assert.notEqual(a,m*(bx+ax)-(dx+cx),'endpoint sums');
    assert.notEqual(a,m*bx-dx,'only terminal points');
    assert.notEqual(a,u+v,'AB + CD');
    assert.notEqual(a,m*(by-ay)-(dy-cy),'wrong axis');
    assert.notEqual(a,m*Math.hypot(u,by-ay)-Math.hypot(v,dy-cy),'lengths');
  },
  '3'([V,H,h],[k,part,a],{figure}){
    // Recover the base radius from capacity in cubic centimetres.
    const r=Math.sqrt(3000*V/(Math.PI*H))*h/H;
    close(a,Math.PI*r*r*h/3000);
    close(Math.cbrt(part),k);
    close(a/V,part);
    const [,waterY,rx]=figure.match(/<ellipse cx="145" cy="([.\d]+)" rx="([.\d]+)" ry="[.\d]+" fill="#91d9d4"/);
    close((163-waterY)/124,h/H);
    close(rx/102,h/H);
  },
  '14'([ab,bh,sa],[q,h,a]){
    close(Math.hypot(h,bh),ab);
    close(q,h*h);
    // The dihedral angle has sine SA/SH.
    close(Math.sin(Math.atan(a)),sa/Math.hypot(h,sa));
  },
  '17'([ab,ac,bc],[k,a],{lines}){
    close(a*ac,(bc-a)*ab);
    close(a/bc,k);
    const [A,B,C]=lines[0],D=lines[1][1];
    close(dist(A,B)/dist(A,C),ab/ac,.0001);
    close(angle(B,A,D),angle(D,A,C),.01);
    close(dist(B,D)/dist(B,C),k,.0001);
  },
  section([u,v,h],[d,a]){
    close(a*a,(u*h)**2+(v*h)**2);
    close(a/h,d);
  },
  space(g,[y,sq,a]){
    const A=g.slice(0,3),B=g.slice(3,6),C=g.slice(6,9);
    const d2=(p,q)=>p.reduce((s,n,i)=>s+(n-q[i])**2,0);
    close(2*y,B[1]+C[1]);
    // Apollonius's theorem for a median, independent of midpoint coordinates.
    close(4*sq,2*d2(A,B)+2*d2(A,C)-d2(B,C));
    close(a*a,sq);
  },
  circle([small],[big,a],{lines}){
    const [A,C,B]=lines[0];
    close(big+small,360);
    close(angle(A,C,B),a,.01);
    close(a+small/2,180);
  },
  similar([ad,db,total],[k,s,a],{lines}){
    close(a,total*db*(2*ad+db)/(ad+db)**2);
    close(s+a,total);
    close(k*(ad+db),ad);
    const [A,B,C]=lines[0],[D,E]=lines[1];
    close(dist(A,D)/dist(A,B),k,.0001);
    close(dist(A,E)/dist(A,C),k,.0001);
  },
  angle([given,outer],[inner,a],{lines}){
    const [A,B,D]=lines[0],C=lines[1][1];
    close(angle(B,A,C),given,.01);
    close(angle(A,C,D),outer,.01);
    close(angle(A,B,C),a,.01);
    close(a+given+inner,180);
  },
  dot([x,y,u,v],[p,q,a],{heads}){
    assert.deepEqual(heads.slice(-2).map(h=>ungrid(h[0])),[[x,y],[u,v]]);
    close(p,x*u);
    close(q,y*v);
    close(2*a,x*x+y*y+u*u+v*v-(x-u)**2-(y-v)**2);
    assert.notEqual(a,x*v+y*u,'cross products');
    assert.notEqual(a,Math.hypot(x,y)*Math.hypot(u,v),'product of lengths');
  },
  projection([ma,mb,ha],[h2,b2,a]){
    close(ma*ma,h2+ha*ha);
    close(mb*mb,h2+b2);
    close((a-ha)*(a+ha),(mb-ma)*(mb+ma));
    assert.ok(a>0);
  }
};

assert.deepEqual(Object.keys(bank).sort(),Object.keys(checks).sort());
test('№2 · старые черновики сохраняют координаты, шаги и итог',()=>{
  const first=bank['2'](2,true), second=bank.dot(1,true);
  assert.match(first.prompt,/A\(−2; 2\), B\(2; 1\), C\(−4; −1\), D\(−2; −2\)/);
  assert.match(second.prompt,/A\(−4; 2\) и B\(−2; −2\)/);
  assert.deepEqual(first.steps.map(s=>s[2]),[4,2,6]);
  assert.deepEqual(second.steps.map(s=>s[2]),[8,-4,4]);
  assert.deepEqual(bank.dot(1).steps.map(s=>s[2]),[8,-4,4]);
  for(const [key,changed] of [['2',2],['dot',1]])for(const i of [0,1,2]){
    const old=bank[key](i,true), current=bank[key](i);
    assert.equal(current.answer,old.answer);
    if(i===changed)assert.notEqual(current.figure,old.figure);
    else assert.deepEqual(current,old);
  }
});
for(const [key,verify] of Object.entries(checks)){
  test(`profile geometry ${key} · three independent attempts`,()=>{
    const tasks=[0,1,2].map(bank[key]);
    for(const field of ['answer','prompt']) assert.equal(new Set(tasks.map(t=>t[field])).size,3);
    for(const t of tasks){
      assert.equal(t.methods.length,3);
      assert.ok(t.steps.length>=2);
      assert.ok(Number.isFinite(t.answer));
      assert.notEqual(t.answer,t.mistake[0]);
      assert.equal(t.steps.at(-1)[2],t.answer);
      assert.match(t.figure,/^<svg .*role="img" aria-label="[^"]+" viewBox="0 0 312 190".*<\/svg>$/);
      assert.doesNotMatch(JSON.stringify(t),/NaN|undefined|Infinity/);
      const squares={'1':1,'3':1,'14':2,section:2,projection:2};
      assert.equal((t.figure.match(/data-right-angle="true"/g)||[]).length, squares[key]||0);
      const nums=t.prompt.replaceAll('−','-').match(/-?\d+/g).map(Number);
      verify(nums,t.steps.map(s=>s[2]),{
        figure:t.figure,lines:points(t.figure,'polyline'),heads:points(t.figure,'polygon')
      });
    }
  });
}
