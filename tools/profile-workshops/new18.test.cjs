'use strict';
// Node 24. Solve from the original conditions independently of the solution figures.
const test = require('node:test');
const assert = require('node:assert/strict');
const {catalog} = require('../../assets/profile-workshops/catalog.js');
const {checkAnswer} = require('../../assets/profile-workshops/workshop.js');
const {problems} = require('../../assets/profile-workshops/problems/18.js');
const byMethod = Object.fromEntries(problems.map(p => [p.method,p]));

// Include both sides of each finite boundary and the exceptional parameters themselves.
const grid = Array.from({length:193}, (_,i) => i/8 - 12);
const close = (x,y) => Math.abs(x-y) < 1e-8;
const near = (x,y) => assert.ok(close(x,y), x+' ≠ '+y);
function roots(A,B,C) {
  if (!A) return [-C/B];
  const d = B*B - 4*A*C;
  if (close(d,0)) return [-B/(2*A)];
  if (d < 0) return [];
  return [-1,1].map(s => (-B+s*Math.sqrt(d))/(2*A)).sort((x,y) => x-y);
}

test('№18 — five complete conditions, no solution figures before the answer key', () => {
  const keys = catalog[18].topics.map(([id]) => id);
  assert.deepEqual(problems.map(p => p.method).sort(),keys.sort());
  const answers = {
    '': ['1 ≤ a < 3','[1; 3)'],
    degree: ['4 < a < 5','(4; 5)'],
    domain: ['9; 5; −5; −9','a ∈ {−9; −5; 5; 9}'],
    roots: ['−1 < a ≤ 1','(−1; 1]'],
    symmetry: ['a = 1','2/2']
  };
  for (const p of problems) {
    assert.ok(p.title && p.signal && p.label);
    assert.equal(p.hints.length,3);
    assert.ok(p.checklist.length >= 3 && p.checklist.every(q => q.endsWith('?')));
    for (const section of [p.problem,p.solution]) {
      assert.match(section.join(' '),/а\) .+б\) /);
    }
    assert.doesNotMatch(p.problem.join(' '),/Виет|дискриминант|симметри|подстав|замен[ау]|ОДЗ/i);
    assert.equal(p.diagram(),'');
    assert.equal(p.diagram(false),'');
    const svg = p.diagram(true);
    assert.match(svg,/^<svg .*role="img" aria-label="[^"]+"/s);
    assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
    for (const value of [...answers[p.method],p.answer]) {
      assert.ok(checkAnswer(p,value)[0],value);
    }
    for (const value of ['','1/0','-','[0;0]','0.001']) {
      assert.equal(checkAnswer(p,value)[0],false,value);
    }
    assert.ok(Object.keys(p.mistakes).length >= 3);
    for (const [value,message] of Object.entries(p.mistakes)) {
      assert.deepEqual(checkAnswer(p,value),[false,message]);
    }
  }
});

// Open the modulus first. The two quadratics coincide for a = 0.
// Preserve the closed endpoints and count x = 4 only once.
function modulus(a) {
  const xs = new Set();
  if (a < 0) return [];
  for (const sign of [-1,1]) {
    for (const x of roots(1,-11+sign*a,16)) {
      if (x >= 2 && x <= 16) xs.add(x);
    }
  }
  return [...xs].sort((x,y) => x-y);
}

test('№18 — left subinterval, shared endpoint and all three admissible roots', () => {
  for (const a of grid) {
    const xs = modulus(a);
    for (const x of xs) near(Math.abs(x*x-11*x+16),a*x);
    assert.equal(xs.filter(x => x <= 4).length,Number(a >= 1 && a <= 3));
    const total = a < 0 || a > 6 ? 0 : a === 0 || a > 3 ? 1 :
      a < 1 || a === 3 ? 2 : 3;
    assert.equal(xs.length,total,'a = '+a);
  }
  assert.deepEqual(modulus(1),[2,8,6+2*Math.sqrt(5)]);
  assert.deepEqual(modulus(3),[4,7+Math.sqrt(33)]);
  assert.deepEqual(modulus(6),[16]);
  assert.equal(byMethod[''].answer,'[1;3)');
});

// A different substitution avoids squaring. For t = √(1 + x²) − x > 0,
// x = (1 − t²)/(2t) and √(1 + x²) = (1 + t²)/(2t).
function radical(a) {
  return roots(5+a,-6,5-a).filter(t => t > 0).map(t => (1-t*t)/(2*t)).sort((x,y) => x-y);
}

test('№18 — radical, single solution for a ≥ 5 and two positive roots', () => {
  for (const a of [...grid,13/3,4.9999,5.0001]) {
    const xs = radical(a);
    for (const x of xs) near(5*Math.hypot(x,1),a*x+3);
    if (a >= 5) assert.equal(xs.length,1);
    assert.equal(xs.length === 2 && xs.every(x => x > 0),a > 4 && a < 5);
  }
  near(radical(5)[0],8/15);
  near(radical(4)[0],4/3);
  near(radical(13/3)[0],3/4);
  near(radical(13/3)[1],24/7);
  // a > 5. The lost sign is real, e.g. x = −4/3 solves the squared equation at a = 17/2.
  const a = 17/2, bad = -4/3;
  near(25*(bad*bad+1),(a*bad+3)**2);
  assert.ok(a*bad+3 < 0);
  assert.equal(byMethod.degree.answer,'(4;5)');
});

// Solve separately on the two half-lines. Verify every root in the logarithm itself.
function logarithm(a) {
  const xs = [];
  for (const sign of [-1,1]) {
    for (const x of roots(1,-a-sign,9)) {
      const arg = x*x-a*x+9, base = x*x;
      if (sign*x <= 0 || base === 1 || arg <= 0) continue;
      near(Math.log(arg)/Math.log(base),1/2);
      xs.push(x);
    }
  }
  return xs.sort((x,y) => x-y);
}

test('№18 — variable base, invalid unit base and coincident roots of each sign', () => {
  const single = [];
  for (const a of grid) {
    const xs = logarithm(a);
    assert.ok(xs.every(x => a*x > 0));
    const n = Math.abs(a);
    assert.equal(xs.length,n < 5 ? 0 : n === 5 || n === 9 ? 1 : 2,'a = '+a);
    if (xs.length === 1) single.push([a,xs[0]]);
  }
  assert.deepEqual(single,[[-9,-9],[-5,-3],[5,3],[9,9]]);
  assert.deepEqual(logarithm(11/2),[2,9/2]);
  assert.equal(byMethod.domain.answer,'{'+single.map(([a]) => a).join(';')+'}');
});

// Use the original coefficients and enumerate the integers in the half-open interval.
function integers(a) {
  const [left,right] = roots(1,-a-8,4*a+14);
  assert.ok(left < 4 && right > 4);
  const items = [];
  for (let n = Math.ceil(left);n < right;n++) items.push(n);
  return items;
}

test('№18 — sum of the three integers and unequal treatment of the two boundaries', () => {
  for (const a of [...grid,-1.0001,-0.9999,0.9999,1.0001]) {
    const items = integers(a);
    const valid = items.length === 3 && items.reduce((x,y) => x+y,0) === 12;
    assert.equal(valid,a > -1 && a <= 1,'a = '+a);
    if (valid) assert.deepEqual(items,[3,4,5]);
  }
  assert.deepEqual(integers(-1),[2,3,4]);
  assert.deepEqual(integers(1),[3,4,5]);
  assert.equal(byMethod.roots.answer,'(-1;1]');
});

// Rotate coordinates. With u = (x + y)/2 and v = (x − y)/2, the first equation
// is u² + v² = 9 and the second is (u − a)² − v² = 2a + 2.
function pairs(a) {
  const result = [];
  for (const u of roots(2,-2*a,a*a-2*a-11)) {
    const square = 9-u*u;
    const offsets = close(square,0) ? [0] :
      square < 0 ? [] : [-Math.sqrt(square),Math.sqrt(square)];
    for (const v of offsets) {
      const x = u+v, y = u-v;
      near(x*x+y*y,18);
      near((x-a)*(y-a),2*a+2);
      result.push([x,y]);
    }
  }
  return result;
}

test('№18 — attain four pairs and reject the spurious second sum at a = 7', () => {
  // At least one fixed point under exchange is necessary for an odd cardinality.
  const candidates = [-3,3].flatMap(x => roots(1,-2*x-2,x*x-2));
  assert.deepEqual(candidates,[1,7]);
  const triples = candidates.filter(a => pairs(a).length === 3);
  assert.deepEqual(triples,[1]);
  assert.equal(byMethod.symmetry.answer,String(triples[0]));
  assert.equal(pairs(0).length,4);
  assert.deepEqual(pairs(7),[[3,3]]);
  const p = -2+Math.sqrt(5), q = -2-Math.sqrt(5);
  assert.deepEqual(pairs(1),[[q,p],[p,q],[3,3]]);
  for (const a of grid) {
    const pts = pairs(a);
    assert.ok(pts.length <= 4);
    assert.equal(pts.length === 3,a === 1);
    assert.equal(new Set(pts.map(pair => pair.join('/'))).size,pts.length);
    for (const [x,y] of pts) assert.ok(pts.some(([u,v]) => u === y && v === x));
  }
  // The repeated auxiliary root may be inside the circle's projection or beyond it.
  assert.equal(pairs(2-Math.sqrt(26)).length,2);
  assert.equal(pairs(2+Math.sqrt(26)).length,0);
});

// Read the delivered SVG coordinates and recover their mathematical values.
function points(svg) {
  return [...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)]
    .map(([,x,y,r]) => [+x,+y,+r]);
}

function lines(method, min, max) {
  const svg = byMethod[method].diagram(true);
  return [...svg.matchAll(/<g transform="translate[^>]+>(.*?)<\/g>/gs)].map(([,line]) => {
    const values = points(line).map(([x,,r]) => [min+(max-min)*(x-36)/236,r]);
    const entries = radius => values.filter(([,r]) => r === radius).map(([x]) => x);
    return {solid:entries(6), open:entries(6.5), end:entries(4.3)};
  });
}

function sameValues(xs,ys) {
  assert.equal(xs.length,ys.length);
  xs.forEach((x,i) => near(x,ys[i]));
}

test('№18 — the printed example roots and the half-open endpoints are to scale', () => {
  const levels = points(byMethod[''].diagram(true));
  const graphXs = levels.map(([x]) => (x-40)/14.5);
  sameValues(graphXs,modulus(1));
  levels.forEach(([,y],i) => near((250-y)/12.1,graphXs[i]+16/graphXs[i]));
  const radicalPlots = lines('degree',0,4);
  assert.equal(radicalPlots.length,3);
  radicalPlots.forEach(({solid},i) => sameValues(solid,radical([4,13/3,5][i])));
  const logPlots = lines('domain',0,10);
  assert.equal(logPlots.length,3);
  logPlots.forEach(({solid,open},i) => {
    sameValues(solid,logarithm([5,11/2,9][i]));
    sameValues(open,[1]);
  });
  const intervals = lines('roots',2,6);
  assert.equal(intervals.length,3);
  intervals.forEach(({solid,open,end},i) => {
    const a = i-1;
    const [left,right] = roots(1,-a-8,4*a+14);
    sameValues(solid,integers(a));
    sameValues(open,[right]);
    near(end[0] ?? solid[0],left);
  });
  const [ring,...dots] = points(byMethod.symmetry.diagram(true));
  const [cx,cy,r] = ring;
  near((r/21)**2,18);
  const pts = dots.map(([x,y]) => [(x-cx)/21,(cy-y)/21]);
  assert.equal(pts.length,3);
  for (const [x,y] of pairs(1)) assert.ok(pts.some(([u,v]) => close(u,x) && close(v,y)));
});
