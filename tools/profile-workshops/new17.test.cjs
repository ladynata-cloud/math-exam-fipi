'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {problems} = require('../../assets/profile-workshops/problems/17.js');
const {checkAnswer} = require('../../assets/profile-workshops/workshop.js');
const task = method => problems.find(p => p.method === method);
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-7, `${a} vs ${b}`);
const sub = (a,b) => [a[0]-b[0], a[1]-b[1]];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1];
const cross = (a,b) => a[0]*b[1]-a[1]*b[0];
const dist = (a,b) => Math.hypot(...sub(a,b));
const onLine = (a,b,t) => a.map((v,i) => v+t*(b[i]-v));
const area = (a,b,c) => Math.abs(cross(sub(b,a),sub(c,a)))/2;
const midpoint = (m,a,b) => near(dist(m,onLine(a,b,.5)),0);
const svg = method => task(method).diagram(true);

function answer(method, result) {
  const item = task(method);
  const [n,d=1] = item.answer.split('/').map(Number);
  near(n/d,result);
  assert.ok(checkAnswer(item,`${2*n}/${2*d}`)[0]);
  for (const [wrong,hint] of Object.entries(item.mistakes)) {
    assert.deepEqual(checkAnswer(item,wrong),[false,hint]);
  }
}

// Read actual SVG coordinates, including the unlabelled ends of extension lines.
function figure(source, expected) {
  const p = {}, rings = [], marks = [];
  const pair = s => s.split(',').map(Number);
  for (const [,k,x,y] of source.matchAll(/data-point="(.)" cx="([^"]+)" cy="([^"]+)"/g)) {
    p[k] = [+x,+y];
  }
  for (const [,x,y,r] of source.matchAll(/data-ring="" cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    rings.push({center:[+x,+y],r:+r});
  }
  for (const [,keys,path] of source.matchAll(/data-line="(\w+)" d="M([^"]+)"/g)) {
    path.split('L').map(pair).forEach((a,i) => {
      const k = keys[i];
      if (p[k]) near(dist(p[k],a),0);
      else p[k] = a;
    });
  }
  const corners = /data-right-angle="(\w+)" points="([^"]+)"/g;
  for (const [,keys,points] of source.matchAll(corners)) {
    marks.push(keys);
    const [a,o,b] = [...keys].map(k => p[k]);
    const [x,y,z] = points.split(' ').map(pair);
    near(dot(sub(a,o),sub(b,o)),0);
    for (const [ray,end] of [[a,x],[b,z]]) {
      near(area(ray,o,end),0);
      near(dist(ray,o),dist(ray,end)+dist(end,o));
      assert.ok(dist(end,o) >= 8-1e-7);
    }
    near(dist(x,o),dist(z,o));
    midpoint(onLine(x,z,.5),o,y);
  }
  assert.deepEqual(marks,expected);
  return {...p,rings};
}

test('Initial diagrams hide the extra constructions and unproved right angles', () => {
  for (const [key,labels,ringCount] of [
    ['', 'ABCDO',0], ['circle','ABCEFHM',0], ['secant','ABOP',1],
    ['median','ABCM',0], ['tangents','ABOPT',2]
  ]) {
    const source = task(key).diagram();
    const {rings,...points} = figure(source,key === 'circle' ? ['AHM'] : []);
    assert.equal(Object.keys(points).sort().join(''),labels);
    assert.equal(rings.length,ringCount);
  }
});

test('Areas — affine coordinates on the diagonals and intersection of the sides', () => {
  // Choose perpendicular axes using an area-preserving affine map, with OA = 4.
  const A = [-4,0], O = [0,0], D = [0,-2*12/4], B = [0,2*21/4], C = [-2*21/D[1],0];
  near(cross(sub(D,A),sub(C,B)),0);
  const t = cross(sub(C,A),sub(D,C))/cross(sub(B,A),sub(D,C));
  const K = onLine(A,B,t);
  assert.ok(t < 0);
  near(area(K,C,D),0);
  answer('',area(K,O,B));

  const p = figure(svg(''),[]);
  const unit = area(p.A,p.O,p.D)/12;
  near(area(p.A,p.O,p.B)/unit,21);
  near(area(p.C,p.O,p.D)/unit,21);
  near(area(p.K,p.O,p.B)/unit,area(K,O,B));
  near(area(p.K,p.A,p.B)+area(p.K,p.D,p.C),0);
  near(area(p.A,p.O,p.C)+area(p.B,p.O,p.D),0);
  near(cross(sub(p.D,p.A),sub(p.C,p.B)),0);
});

test('Four concyclic points — Heron, then perpendicular bisectors of HM and HE', () => {
  const s = (26+40+42)/2;
  const h = 2*Math.sqrt(s*(s-26)*(s-40)*(s-42))/42;
  const x = Math.sqrt(26**2-h**2);
  near(Math.hypot(42-x,h),40);
  const H = [x,0], E = [x/2,h/2], F = [(42+x)/2,h/2], M = [21,0];
  const cx = (x+21)/2;
  const cy = ((cx-x/2)**2 + (h/2)**2 - (cx-x)**2)/h;
  const center = [cx,cy], r = dist(center,H);
  for (const vertex of [M,E,F]) near(dist(center,vertex),r);
  answer('circle',r);

  const p = figure(svg('circle'),['AHM']);
  const k = dist(p.B,p.C)/42;
  near(dist(p.A,p.B),26*k);
  near(dist(p.A,p.C),40*k);
  near(dist(p.H,p.B),x*k);
  midpoint(p.E,p.A,p.B);
  midpoint(p.F,p.A,p.C);
  midpoint(p.M,p.B,p.C);
  const [ring] = p.rings;
  near(ring.r,k*r);
  for (const v of [p.H,p.E,p.F,p.M]) near(dist(v,ring.center),ring.r);
});

test('Secants — solve for half-chord, then intersect two circles to count the positions', () => {
  // PM = 3h - 4. Subtract the two Pythagorean identities to eliminate OM.
  const disc = 24**2 - 4*8*(16-25**2+17**2);
  const roots = [1,-1].map(sign => (24+sign*Math.sqrt(disc))/16);
  assert.deepEqual(roots,[8,-5]);
  const h = roots[0], pm = 3*h-4, om2 = 17**2-h**2;
  const x = (25**2+om2-pm**2)/50, y = Math.sqrt(om2-x*x);
  assert.ok(y > 0);
  const O = [0,0], P = [25,0], M = [x,y], N = [x,-y];
  assert.ok(area(P,M,N) > 0);
  for (const q of [M,N]) {
    const a = onLine(P,q,1-h/pm), b = onLine(P,q,1+h/pm);
    near(dist(O,a),17);
    near(dist(O,b),17);
    near(dist(a,b),dist(P,a)+4);
  }
  answer('secant',dist(M,N));

  const p = figure(svg('secant'),['OMP','ONP','MHO']);
  const k = dist(p.P,p.O)/25;
  midpoint(p.H,p.M,p.N);
  near(area(p.P,p.H,p.O),0);
  near(dist(p.M,p.N),2*y*k);
  for (const [a,b,m] of [[p.A,p.B,p.M],[p.C,p.D,p.N]]) {
    midpoint(m,a,b);
    near(dist(a,p.O),17*k);
    near(dist(b,p.O),17*k);
    near(dist(a,b),dist(p.P,a)+4*k);
    near(dist(p.P,b),28*k);
  }
});

test('Median — solve for AM² and independently intersect AM with each tangent circle', () => {
  // AP²·u = (850−2u)², u = AM². Recover P by substituting M+t(A−M) in the circle.
  const v = (26**2+32**2)/2, b = 4*v+16**2, disc = b*b-16*v*v;
  const roots = [1,-1].map(sign => (b+sign*Math.sqrt(disc))/8);
  assert.deepEqual(roots,[625,289]);
  const panels = Object.fromEntries(svg('median').matchAll(/<g data-case="(\w+)">([\s\S]*?)<\/g>/g)
    .map(([,name,body]) => [name,body]));
  const lengths = [];
  for (const u of roots) {
    const base = 2*Math.sqrt(v-u), ax = (26**2+base**2-32**2)/(2*base);
    const A = [ax,Math.sqrt(26**2-ax**2)], B = [0,0], C = [base,0], M = [base/2,0];
    assert.ok(A[1] > 0);
    near(dist(A,B),26);
    near(dist(A,C),32);
    near(dist(A,M)**2,u);
    const O = [0,26**2/(2*A[1])];
    const t = -2*dot(sub(M,O),sub(A,M))/u - 1;
    const P = onLine(M,A,t);
    near(dist(O,A),dist(O,B));
    near(dist(O,P),dist(O,B));
    near(dist(A,P),16);
    const acute = dot(sub(B,A),sub(C,A)) > 0;
    assert.ok(t > 0 && t !== 1);
    assert.equal(t < 1,acute);
    lengths.push(dist(A,M));

    const p = figure(panels[acute ? 'acute' : 'obtuse'],['OBJ','OUA']);
    const k = dist(p.A,p.B)/26;
    midpoint(p.U,p.A,p.B);
    midpoint(p.M,p.B,p.C);
    near(area(p.J,p.B,p.C),0);
    near(dist(p.A,p.C),32*k);
    near(dist(p.B,p.C),base*k);
    near(dist(onLine(p.M,p.A,t),p.P),0);
    near(dist(p.O,p.rings[0].center),0);
    for (const w of [p.A,p.P,p.B]) near(dist(p.O,w),p.rings[0].r);
  }
  answer('median',lengths[0]+lengths[1]);
});

test('Touching circles — project T onto AB and recover both centers as normal offsets', () => {
  // For any radii R,r, with AB horizontal, AB² = (R+r)²−(R−r)² = 4Rr.
  for (const [R,r] of [[2,9],[7,7],[20,45/4]]) {
    const d = 2*Math.sqrt(R*r);
    const T = onLine([0,R],[d,r],R/(R+r));
    near(dot(sub([0,0],T),sub([d,0],T)),0);
  }
  const d = Math.hypot(24,18), x = 24**2/d, y = Math.sqrt(24**2-x*x);
  const R = 24**2/(2*y), r = 18**2/(2*y);
  near(Math.hypot(d,R-r),R+r);
  answer('tangents',R+r);

  const p = figure(svg('tangents'),['OAJ','KBP','OTU','ATB']);
  const k = dist(p.A,p.T)/24;
  near(dist(p.B,p.T),18*k);
  near(dist(p.O,p.P),(R+r)*k);
  near(area(p.J,p.A,p.B)+area(p.K,p.A,p.B)+area(p.C,p.T,p.U),0);
  midpoint(p.C,p.A,p.B);
  near(dist(p.C,p.T),d*k/2);
  for (const [o,a,ring] of [[p.O,p.A,p.rings[0]],[p.P,p.B,p.rings[1]]]) {
    near(dist(o,ring.center),0);
    near(dist(o,p.T),ring.r);
    near(dist(o,a),ring.r);
  }
});
