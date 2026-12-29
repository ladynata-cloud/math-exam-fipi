'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const groups = require('./practice-data.js');
const {lessons} = require('./content/full_data.json');

// Read the new data independently of the stored solution. Constants in words
// (e.g. twice, four independent trials) belong to the relevant rule below.
function given(prompt) {
  const text = prompt.replaceAll('−','-');
  return (text.match(/-?\d+(?:,\d+)?/g) || []).map(x => Number(x.replace(',','.')));
}
const range = (a,b) => Array.from({length:b-a+1},(_,i)=>a+i);
const sum = a => a.reduce((s,x)=>s+x,0);
const close = (x,y) => Math.abs(x-y)<1e-10;
const sin = angle => Math.sin(angle*Math.PI/180);
const cos = angle => Math.cos(angle*Math.PI/180);
function only(values) {
  assert.equal(values.length,1,'Expected a unique solution');
  return values[0];
}
function gcd(a,b) { return b ? gcd(b,a%b) : Math.abs(a); }
function ratio(n,d) {
  assert.ok(Number.isSafeInteger(n) && Number.isSafeInteger(d) && d>0);
  const g = gcd(n,d);
  return g===d ? n/d : (n/g)+'/'+(d/g);
}
function exact(value) {
  if (Array.isArray(value)) return value.map(exact);
  if (typeof value==='number') {
    assert.ok(Number.isSafeInteger(value));
    return value;
  }
  assert.match(value,/^-?\d+\/\d+$/);
  return ratio(...value.split('/').map(Number));
}
function integer(x) {
  assert.ok(close(x,Math.round(x)),String(x));
  return Math.round(x);
}
function notebooks(n,a,b,total) {
  return only(range(0,n).filter(k=>a*(n-k)+b*k===total));
}
const neither = (n,a,b,both) => n-a-b+both;
const powers = (radicand,x) => integer(Math.sqrt(x*x)+Math.cbrt(radicand));
function reflection(h,k,x) {
  const y=(x-h)**2+k;
  const other=only([h-Math.sqrt(y-k),h+Math.sqrt(y-k)].filter(n=>n!==x));
  return [other,y];
}
// Enumerate unit-cube edges. Edge 0–1 lies on the x axis, face z=0 is the base.
const edges = range(0,7).flatMap(i=>[1,2,4].filter(axis=>!(i & axis))
  .map(axis=>({i,j:i+axis,axis})));
const throughEnds = e => [e.i,e.j].some(v=>v===0 || v===1);
const others = edges.filter(e=>e.i!==0 || e.j!==1);
const solve = {
  'g7-percent': {
    3: (read,p) => read*100/p,
    4: (read,p) => read*100/p
  },
  'g7-logic': {5:notebooks,6:notebooks},
  'g7u-integer-reasoning': {
    5: (d,r,a,b,first) => {
      assert.equal(d%6,0);
      const positions=offset=>[0,a,b].map(step=>offset+step);
      const result=n=>[2,3].map(divisor=>only(positions(n)
        .flatMap((value,index)=>value%divisor===0?[first+index]:[])));
      assert.deepEqual(result(r),result(r+5*d));
      return result(r);
    },
    6: n => {
      const a=only(range(1,n).filter(k=>k*(k+1)===n*n-n));
      return only([a,a+1].filter(k=>k%2===0));
    }
  },
  'g7u-counting': {5:neither,6:neither},
  'g7u-geometry-proof': {
    1: length => length/2,
    2: (a,b,p) => {
      const c=p-a-b;
      assert.ok(Math.abs(a-b)<c && c<a+b);
      return c;
    },
    3: apex => apex/2,
    4: half => 2*half,
    5: base => 180-2*base,
    6: apex => (180-apex)/2
  },
  'g7-geometry-statements': {
    1: angle => [angle,180-angle],
    2: (a,b) => [180-a-b,a+b],
    3: angle => [angle,180-angle],
    4: (right,side,isosceles) => {
      // Similar triangles of different sizes can be both right and isosceles.
      // Only equality of a pair of corresponding sides fixes the scale.
      const scales=[1,2];
      return only([right,side,isosceles].filter(option=>
        scales.filter(k=>option!==side || k===1).length===1));
    },
    5: base => [90,90-base],
    6: (a,b) => Math.max(...range(1,a+b).filter(c=>c<a+b && c>Math.abs(a-b)))
  },
  'g10-powers': {5:powers,6:powers},
  'g10-trig-values': {
    1: (c,d,x) => integer(c*Math.sqrt(d)*sin(x)),
    2: (d,x) => integer(Math.sqrt(d)*cos(x)),
    3: x => ratio(integer(2*sin(x)),2),
    4: x => ratio(integer(2*cos(x)),2),
    5: x => ratio(integer(2*sin(x)),2),
    6: x => ratio(integer(2*cos(x)),2)
  },
  'g10-progressions': {
    5: (count,start,d) => sum(range(0,count-1).map(i=>start+i*d)),
    6: (a,b,c) => {
      assert.ok(close(a*c,b*b) && Math.abs(b/a)<1);
      return ratio(a*a,a-b);
    }
  },
  'g10-trig-equations': {
    1: (n,d,k,period,h,period2,lo,hi) => {
      assert.equal(k,h);
      assert.equal(period,2);
      assert.equal(period2,period);
      const roots=range(lo,hi-1).filter(i=>close(sin(i*180/k),n/d));
      assert.equal(roots.length,2);
      return roots;
    },
    2: (n,d,k,period,lo,hi) => {
      assert.equal(period,2);
      return only(range(lo+1,hi-1).filter(i=>close(cos(i*180/k),n/d)));
    },
    3: (a,b,c) => ratio(c-b,a),
    4: (a,b,c) => ratio(c+b,a),
    // Both equations have only quarter-turn roots in the argument.
    5: (rhs,lo,hi) => range(lo,2*hi-1).filter(i=>close(sin(90*i)**2+sin(90*i),rhs)).length,
    6: (k,rhs,lo,hi) => range(lo,2*k*hi).filter(i=>close(cos(90*i),rhs)).length
  },
  'g10-rational-inequalities': {
    1: (lo,hi,a,b,c) => range(lo,hi).filter(x=>x!==-b && (x-a)/(x+b)>c).length,
    2: (lo,hi,a,c) => range(lo,hi).filter(x=>x!==0 && (x+a)/x>c).length,
    3: (lo,hi,a,b,c) => range(lo,hi).filter(x=>x!==-b && (x-a)/(x+b)>=c).length,
    4: (a,b,c,lo,hi) => sum(range(lo,hi).filter(x=>x!==b && (x-a)/(x-b)>=c)),
    5: (lo,hi,a,b,d,c) => range(lo,hi).filter(x=>x!==-d && (x-a)*(x+b)/(x+d)<=c).length,
    6: (a,b,d,c) => {
      assert.equal(b,d);
      return range(1,a+c).filter(x=>x!==d && (x-a)*(x-b)/(x-d)<=c).length;
    }
  },
  'g10-graphs-build': {
    1: (h,k,x) => reflection(h,-k,x),
    2: (h,k,x) => reflection(-h,k,x)
  },
  'g10-areas': {
    1: (a,h) => a*h/2,
    2: (a,h) => a*h/2,
    5: (a,b,s) => s*(b/a)**2,
    6: s => s*2**2
  },
  'g10-space-lines': {
    1: () => others.filter(e=>e.axis===1).length,
    2: () => others.filter(e=>e.axis!==1 && throughEnds(e)).length,
    3: () => others.filter(e=>e.axis!==1 && !throughEnds(e)).length,
    4: () => new Set(edges.map(e=>e.axis)).size,
    5: () => edges.filter(e=>e.axis===4).length,
    6: (n,h) => integer(Math.atan2(h,Math.sqrt(n))*180/Math.PI)
  },
  'g10-probability': {
    5: () => sum(range(1,4).map(place=>(4-place)*2)),
    6: n => ratio(sum(range(1,n).map(i=>(n-i)*(n-i-1))),n*(n-1)*(n-2))
  },
  'g10-conditional': {
    3: (r,b) => ratio(r*r,(r+b)**2),
    4: (r,b) => ratio(r*(r-1),(r+b)*(r+b-1))
  },
  'g10-probability-series': {
    5: (n,d) => ratio(6*n*n*(d-n)**2,d**4),
    6: (n,d) => ratio((d-n)**2*n,d**3)
  }
};

const sources=lessons.filter(l=>/^g(7|10)u?-/.test(l.id));
test('Grade 7 and 10 — all 60 retries covered',()=>{
  assert.equal(sources.length,38);
  const singleIds=sources.filter(l=>groups[l.id].some(([ids])=>ids.length===1)).map(l=>l.id);
  assert.deepEqual(Object.keys(solve).sort(),singleIds.sort());
  assert.equal(sum(Object.values(solve).map(entries=>Object.keys(entries).length)),60);
});
for (const {id,tasks} of sources) {
  test(id+' — refresh data, recompute answers and check order',()=>{
    const entries=groups[id];
    assert.equal(entries.map(row=>row[0]).join('').split('').sort().join(''),'123456');
    const singles=entries.filter(([ids])=>ids.length===1);
    assert.deepEqual(singles.map(row=>row[0]).sort(),Object.keys(solve[id]||{}).sort());
    for (const [num,,,prompt,answer,solution] of singles) {
      const task=tasks.find(t=>t.id===id+'-'+num);
      assert.ok(task && prompt && solution,id+'-'+num);
      assert.notEqual(prompt,task.prompt);
      const expected=solve[id][num](...given(prompt));
      assert.deepEqual(exact(answer),expected,task.id+' '+prompt);
      if (Array.isArray(answer)) assert.match(prompt,/через точку с запятой/i);
      const old=task.steps.at(-1).answer;
      // A choice index is not the previous numerical answer. Proof and
      // classification retries check an individual calculation instead.
      if (old.kind==='number') {
        const prev=old.display?.includes('/') ? old.display : old.value;
        assert.notDeepEqual(exact(answer),exact(prev),task.id+' repeats its original answer');
      }
    }
  });
}
