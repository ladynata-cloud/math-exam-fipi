'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const fs = require('node:fs');
const dir = path.join(__dirname, '../ege-profil/trainers/parameters-18');
const units = require(path.join(dir, 'school-data.js'));

// Decode only the notation printed by the generators. This is intentionally
// independent of checker.js, so a bug shared with the UI cannot mask a bad key.
function number(s) {
  if (s === '-∞') return -Infinity;
  if (s === '+∞') return Infinity;
  assert.match(s, /^-?\d+(?:\/[1-9]\d*)?$/);
  const [p,q=1] = s.split('/').map(Number);
  return p/q;
}
function membership(key) {
  const regions = key.replace(/\s+/g,'').split('∪').map(part => {
    if (part.startsWith('{') && part.endsWith('}')) {
      const values = new Set(part.slice(1,-1).split(';').map(number));
      return a => values.has(a);
    }
    if (part.startsWith('(') || part.startsWith('[')) {
      const [left,right] = part.slice(1,-1).split(';').map(number);
      assert.ok(left < right, part);
      assert.ok(part.endsWith(')') || part.endsWith(']'));
      return a => (part[0] === '[' ? a >= left : a > left) &&
        (part.endsWith(']') ? a <= right : a < right);
    }
    const value = number(part);
    return a => a === value;
  });
  return a => regions.some(inRegion => inRegion(a));
}

// Only numerical roots of the independent reference equations use tolerance.
// The grid has step 1/8, and every finite endpoint of the 60 answers lies on it.
const eps = 1e-8;
function roots(A,B,C) {
  const D = B*B-4*A*C;
  if (D < -eps) return [];
  if (Math.abs(D) <= eps) return [-B/(2*A)];
  return [(-B-Math.sqrt(D))/(2*A),(-B+Math.sqrt(D))/(2*A)];
}
function distinct(values) {
  return values.filter((x,i) => values.findIndex(y => Math.abs(x-y)<eps) === i);
}
function circleXs(radius,a) {
  // Intersect the two full lines with the circle, then restrict each line
  // to its own half-plane. The common vertex must be counted just once.
  return distinct([-1,1].flatMap(sign =>
    roots(2,2*sign*a,a*a-radius*radius).filter(x => sign*x >= -eps)));
}
function parabolaXs(h,slope,a) {
  // Solve the original system after substituting y. Reject candidates from
  // the wrong branch of |y|, and remove shared endpoints at y = 0.
  return distinct([-1,1].flatMap(sign =>
    roots(1,-sign*slope,-h*h-sign*a).filter(x => sign*(slope*x+a) >= -eps)));
}
const grid = Array.from({length:4033},(_,j) => (j-2016)/8);

function reference(id,i) {
  const k = i+2, h = i+1, r = i+3;
  switch(id) {
    case 1: return a => distinct([3+2*i,a]).length === 1;
    case 2: return a => a*a-r*r === 0 && a-r !== 0;
    case 3: return a => {
      // The exterior rays have slopes ±2. Only the segment between bends
      // can be constant. Check both of its endpoints and an interior point.
      return [-h,0,i+4].every(x => Math.abs(x+h)+Math.abs(x-i-4) === a);
    };
    case 5: return a => {
      const x = a-r;
      return x > 0 && x !== r && (x*x-r*r)/(x-r) === a;
    };
    case 6: return a => {
      const c = [5,7,10,12][i];
      const candidates = [c+a,c-a].flatMap(t => roots(1,0,-t));
      return a >= 0 && distinct(candidates).length === (i%2 ? 4 : 3);
    };
    case 7: return a => {
      const c = [1,2,4,5][i];
      // Solve by squaring in x instead of using the t substitution in class.
      return roots(1,-2*a-1,a*a-c).filter(x => x >= a-eps).length === 2;
    };
    case 9: return a => roots(1,-a,k*k).length < 2;
    case 10: return a => distinct([k,...roots(1,0,-a)]).length === 2;
    case 11:
      // For x³ + px + q use the cubic discriminant -4p³ - 27q².
      return a => 4*(3*k*k)**3 - 27*a*a > 0;
    case 12: return a => circleXs(r,a).length === 3;
    case 13: return a => distinct([k,1-a].filter(x =>
      x >= 0 && x <= 2*k && x+a > 0)).length === 1;
    case 14: return a => parabolaXs(h,2*k,a).length === 2;
    case 15: return a => distinct([-k,...(a ? [k*(k+1)/a] : []),
      ...roots(1,0,a*a-k*k)]).length === 2;
    default: throw new Error('Нет независимой проверки модели '+id);
  }
}

function checkCount(task,i) {
  // Integer a outside [1,k²-1] cannot give two different positive roots:
  // a <= 0 implies a nonpositive root, a >= k² means D <= 0.
  const positive = grid.filter(a => Number.isInteger(a) &&
    roots(1,-2*(i+2),a).filter(x => x > 0).length === 2);
  assert.equal(task.count,true);
  assert.equal(number(task.key),positive.length);
}
function checkPair(task,i) {
  const k = i+2, forbidden = i+3;
  assert.equal(task.pair,true);
  assert.match(task.key,/^\(-?\d+;\s*-?\d+\)$/);
  const [a0,b0] = task.key.slice(1,-1).split(';').map(Number);
  // Two distinct points determine a line. Test against the original quotient
  // at x=0,1. A third point on the other side of the hole checks the identity.
  const valid = (a,b) => [0,1,forbidden+1].every(x => (a*x+b)/(x-forbidden) === k);
  assert.ok(valid(a0,b0));
  for (let a=-8; a<=8; a++) for (let b=-32; b<=32; b++) {
    assert.equal(valid(a,b),a===a0 && b===b0,'('+a+'; '+b+')');
  }
}

// Tie the reference equations to the numbers actually printed in the problems.
// A change confined to the statement must also be detected by the tests.
function checkIntermediate(task,id,i) {
  const h=i+1, k=i+2, r=i+3, m=[1,2,4,5][i];
  const values = [
    [2*i+3,0], [r*r,r], [h,i+4], [2*k,0], [r*r,r], [[5,7,10,12][i],i%2?4:3],
    [m], [r,k], [h,h,k*k,0], [k,0], [3*k*k], [r*r], [k,0,0,2*k], [h*h,2*k],
    [k,k*(k+1),k*k,0]
  ];
  assert.deepEqual(task.problem.match(/\d+/g).map(Number),values[id-1],task.problem);
  const steps = [
    [2*i+3,2],
    [a => a*a===r*r,0,-2*r],
    [2*i+5,0,2],
    [k*k,a => roots(1,-2*k,a).filter(x=>x>0).length===2],
    [r,r,2*r],
    [2,4,3],
    [-m,0.5,2],
    [r,k,-k*r],
    [k*k,2*k],
    [1,2,k*k],
    [x => 3*x*x===3*k*k,(-k)**3+3*k*k*k,2],
    [2,a => a*a===r*r,4],
    [a => k+a>0,a => 1-a>=0 && 1-a<=2*k,1-k],
    [x => x*x>=h*h,a => Math.abs(a)===2*k*h,a => Math.abs(a)===h*h+k*k,3],
    [2,-k-1,3]
  ][id-1];
  assert.equal(steps.length,task.steps.length);
  for(const [j,expected] of steps.entries()){
    const step = task.steps[j];
    if (typeof expected === 'number') {
      assert.equal(number(step.key),expected,step.q);
    } else {
      const actual = membership(step.key);
      for (const x of grid) assert.equal(actual(x),expected(x),step.q+' · '+x);
    }
  }
}

test('В школе №18 есть независимая математическая проверка для каждой модели',()=>{
  assert.equal(units.length,15);
});
for (const [index,unit] of units.entries()) {
  const id = index+1;
  test('№18 · '+id+'. '+unit.title+' · все четыре варианта',()=>{
    for (let i=0; i<4; i++) {
      const task = unit.generate(i);
      checkIntermediate(task,id,i);
      if (id===4) { checkCount(task,i); continue; }
      if (id===8) { checkPair(task,i); continue; }
      const key = membership(task.key), condition = reference(id,i);
      for (const a of grid) {
        assert.equal(key(a),condition(a),task.problem+' a = '+a+' · '+task.key);
      }
      if (id===12) {
        const r = i+3;
        assert.equal(Math.max(...grid.map(a => circleXs(r,a).length)),4);
        assert.equal(circleXs(r,-6*r/5).length,4);
        assert.equal(circleXs(r,-r*Math.SQRT2).length,2);
      }
      if (id===14) {
        const h = i+1, slope = 2*(i+2);
        // Verify both sides of each contact and common endpoint very close
        // to the event, not just at adjacent grid ticks.
        for (const sign of [-1,1]) {
          const count = a => parabolaXs(h,slope,sign*a).length;
          for (const [boundary,counts] of [[slope*h,[2,3,4]], [slope*h+1,[4,3,2]]]) {
            assert.deepEqual([-1e-4,0,1e-4].map(delta=>count(boundary+delta)),counts);
          }
        }
      }
    }
  });
}

test('График системы · каждая отметка ползунка и точное касание согласуются с исходными уравнениями',()=>{
  const context = {};
  vm.runInNewContext(fs.readFileSync(path.join(dir,'school-labs.js'),'utf8'),context);
  const {model} = context.School18Labs;
  const levels = Array.from({length:181},(_,j) => (j-100)/20);
  for (const a of [...levels,-3*Math.SQRT2]) {
    const {points,ts} = model(a), xs = circleXs(3,a);
    assert.equal(points.length,xs.length,'a = '+a);
    assert.equal(ts.length,distinct(xs.map(Math.abs)).length);
    assert.equal(distinct(Array.from(points,point=>point[0])).length,xs.length);
    for (const [x,y] of points) {
      assert.ok(xs.some(v=>Math.abs(x-v)<eps),'a = '+a);
      assert.ok(Math.abs(x*x+y*y-9)<eps);
      assert.ok(Math.abs(y-Math.abs(x)-a)<eps);
    }
  }
});
