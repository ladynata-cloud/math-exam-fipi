'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../ege-profil/rehearsal/first-transfer.js');
const {matches} = require('../ege-profil/rehearsal/practice.js');
const original = ['geometry','stereo','equations'].flatMap(
  file => require('../ege-profil/start/'+file+'-data.js').flatMap(l=>l.tasks)
);
const skill = {
  gArea:'triangle-area', gHeight:'other-height', gShare:'area-part',
  gAltitude:'triangle-height',gParallelogram:'parallelogram-area',
  sDiagonal:'box-diagonal', rAbs:'square', rProduct:'product', rRatio:'quotient'
};
const numbers = s=>s.replaceAll('−','-').match(/-?\d+(?:[.,]\d+)?/g).map(x=>Number(x.replace(',','.')));
const points = s=>s.split(' ').map(p=>p.split(',').map(Number));
const dist = ([x,y],[u,v])=>Math.hypot(x-u,y-v);
const near = (x,y)=>assert(Math.abs(x-y)<1e-6,`${x} ≠ ${y}`);
function on(A,H,B) {
  near(dist(A,H)+dist(H,B),dist(A,B));
  assert(dist(A,H)>0 && dist(H,B)>0);
}
function marker([p,q,r],o,u,v,du=dist(o,u),dv=dist(o,v)) {
  // A corner belongs to the two rays. For a projection recover its physical
  // arm lengths from fractions of the drawn reference segments.
  on(o,p,u);
  on(o,r,v);
  near(q[0],p[0]+r[0]-o[0]);
  near(q[1],p[1]+r[1]-o[1]);
  near(dist(o,p)*du/dist(o,u),dist(o,r)*dv/dist(o,v));
  assert(Math.min(dist(o,p),dist(o,r))>4);
}
function drawing(svg,expected) {
  assert.match(svg,/role="img" aria-label="[^"]+"/);
  const [, ,w,h] = numbers(/viewBox="([^"]+)"/.exec(svg)[1]);
  const lines = [...svg.matchAll(/<polyline points="([^"]+)"/g)].map(m=>points(m[1]));
  for (const [x,y] of lines.flat()) assert(x>=0 && x<=w && y>=0 && y<=h);
  const positions = [];
  const letters = [...svg.matchAll(/<text x="([^"]+)" y="([^"]+)"[^>]*>([^<]+)<\/text>/g)].map(([,x,y,t])=>{
    assert(+x>0 && +x<w && +y>=12 && +y<h);
    // Prevent a vertex name from being drawn on top of a length label.
    for (const [pos,label] of positions) assert.ok(dist(pos,[+x,+y])>10, label+' overlaps '+t);
    positions.push([[+x,+y],t]);
    return t;
  });
  for (const value of expected) assert.ok(letters.includes(String(value)), 'Missing label '+value);
  return lines;
}
const checks = {
  gArea([a,h],q) {
    assert.match(q.prompt,/вне/);
    const [[A,B,C],extension,[top,H],mark] = drawing(q.figure,['A','B','C','H',a,h]);
    assert.deepEqual(extension,[H,B]);
    assert.deepEqual(A,top);
    on(H,B,C);
    marker(mark,H,B,A);
    const scale = dist(B,C)/a;
    near(dist(A,H)/scale,h);
    near(dist(A,B),Math.hypot(dist(H,B),dist(H,A)));
    // Subtract the exterior triangle ABH from ACH.
    const S = (dist(H,C)-dist(H,B))*h/(2*scale);
    return [[2*S,S],2*S,'см²'];
  },
  gAltitude([S,a],q) {
    const [[A,B,C],[top,H],mark] = drawing(q.figure,['A','B','C','H','?',a]);
    assert.deepEqual(top,A); on(B,H,C); marker(mark,H,C,A);
    const h = dist(A,H)*a/dist(B,C);
    near(a*h/2,S);
    return [[a*h,h],h/2,'см'];
  },
  gParallelogram([a,b,h],q) {
    const [[A,B,C,D],[top,H],mark] = drawing(q.figure,['A','B','C','D','H',a,b,h]);
    assert.deepEqual(top,D); on(A,H,B); marker(mark,H,B,D);
    const k=dist(A,B)/a;
    near(dist(A,D)/k,b); near(dist(B,C)/k,b); near(dist(C,D)/k,a);
    near(dist(D,H)/k,h);
    return [[a,dist(B,A)*dist(D,H)/k**2],a*b,'см²'];
  },
  gHeight([a,b,h],q) {
    assert.ok(a>b && b>h && h>0);
    const [[A,B,C,D],[top,H],markH,[start,K],markK] = drawing(q.figure,['A','B','C','D','H','K','?',a,b,h]);
    assert.deepEqual(top,D);
    assert.deepEqual(start,B);
    on(A,H,B);
    on(A,K,D);
    marker(markH,H,B,D);
    marker(markK,K,D,B);
    const scale = dist(A,B)/a;
    near(dist(A,D)/scale,b);
    near(dist(B,C)/scale,b);
    near(dist(C,D)/scale,a);
    near(dist(D,H)/scale,h);
    near(dist(D,K)**2 + dist(K,B)**2,dist(D,B)**2);
    near(dist(D,H)**2 + dist(H,B)**2,dist(D,B)**2);
    const height = a*Math.sin(Math.asin(h/b));
    near(dist(B,K)/scale,height);
    return [[height*b,height],h,'см'];
  },
  gShare([p,r,area],q) {
    assert.match(q.prompt,/площадь ADC/i);
    const [[A,B,C],[top,D]] = drawing(q.figure,['A','B','C','D',`BD ∶ DC = ${p} ∶ ${r}`]);
    assert.deepEqual(top,A);
    on(B,D,C);
    near(dist(B,D)/dist(D,C),p/r);
    const shaded = points(/<polygon points="([^"]+)"/.exec(q.figure)[1]);
    assert.deepEqual(shaded,[A,D,C]);
    const part = area*dist(D,C)/dist(B,C);
    return [[p+r,part/r,part],area-part,''];
  },
  sDiagonal([a,b,c],q) {
    const lines = drawing(q.figure,['A','B','C','C₁',a,b,c]);
    const [A,B,C,W] = lines[0];
    assert.deepEqual(lines.at(-4),[A,C]);
    assert.deepEqual(lines.at(-3),[A,W]);
    const d = Math.hypot(a,b), D = Math.hypot(a,b,c);
    marker(lines.at(-2),B,A,C,a,b);
    marker(lines.at(-1),C,A,W,d,c);
    return [[d*d,D*D,D],d,'см'];
  },
  rAbs([a],q) {
    assert.match(q.prompt,/√\(a²\) − a/);
    assert.ok(a<0);
    return [[Math.sqrt(a*a),-2*a],a-a,''];
  },
  rProduct([a,b],q) {
    assert.match(q.prompt,/ · √/);
    assert.ok(a>0 && b>0);
    const x = Math.sqrt(a)*Math.sqrt(b);
    return [[x*x,x],x*x,''];
  },
  rRatio([a,b],q) {
    assert.match(q.prompt,/ : √/);
    assert.ok(a>0 && b>0);
    const x = Math.sqrt(a)/Math.sqrt(b);
    return [[x*x,x],x*x,''];
  }
};
for (const [key,model] of Object.entries(checks)) {
  test(`№1, 3, 7 · ${key}: математика условия, шаги и типичная ошибка`,()=>{
    const tasks = [0,1,2].map(n=>bank[key](n));
    assert.equal(new Set(tasks.map(q=>q.prompt)).size,3);
    assert.equal(new Set(tasks.map(q=>q.answer)).size,3);
    const related = original.filter(t=>(t.meta?.operation||t.meta?.kind)===skill[key]);
    assert.ok(related.length>0);
    for (const q of tasks) {
      const [expected,mistake,unit] = model(numbers(q.prompt),q);
      assert.equal(q.unit,unit);
      assert.equal(q.answer,q.steps.at(-1)[2]);
      assert.equal(q.steps.length,expected.length);
      assert.ok(!related.some(t=>Math.abs(t.answer-q.answer)<1e-8));
      near(q.answer,expected.at(-1));
      near(q.mistake[0],mistake);
      assert.ok(!matches(String(q.mistake[0]),q.answer));
      assert.ok(matches(String(q.mistake[0]),q.mistake[0]));
      assert.equal(q.methods.length,3);
      assert.equal(new Set(q.methods.map(([label])=>label)).size,3);
      const texts = [q.title,q.prompt,q.solution,q.mistake[1],...q.methods.flat()];
      q.steps.forEach(([prompt,hint,x,why],i)=>{
        near(x,expected[i]);
        assert.ok(matches(String(x).replace('.',','),x));
        texts.push(prompt,hint,why);
      });
      for (const t of texts) {
        assert.ok(typeof t==='string' && t.trim().length>0);
        assert.doesNotMatch(t,/undefined|NaN|Infinity|\d[.,]\d{8,}/);
      }
    }
  });
}
