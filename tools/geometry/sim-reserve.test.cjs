'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');

const window = {};
const load = name => runInNewContext(
  readFileSync(require.resolve('../../geometry-course/assets/' + name + '.js'), 'utf8'), {window});
load('sim-practice');
const original = JSON.stringify(window.SimPractice);
load('sim-reserve');
load('sim-records');
const {SimPractice, SimReserve, SimRecords} = window;

const near = (actual,expected,eps=.001) =>
  assert.ok(Math.abs(actual-expected)<eps,actual + ' ≠ ' + expected);
const xy = s => s.split(',').map(Number);
const pts = s => s.split(' ').map(xy);
const matches = (n,re) => [...SimReserve[n].svg.matchAll(re)];
const triangles = n => matches(n,/<polygon points="([^"]+)"/g).map(m=>pts(m[1]));
const lines = n => matches(n,/<path d="M([\d.,]+)L([\d.,]+)"/g).map(m=>[xy(m[1]),xy(m[2])]);
const distance = ([x,y],[a,b]) => Math.hypot(x-a,y-b);
const sides = ([a,b,c]) => [distance(a,b),distance(b,c),distance(c,a)];
const area = ([a,b,c]) => Math.abs((a[0]-c[0])*(b[1]-c[1]) - (a[1]-c[1])*(b[0]-c[0]))/2;
const angle = (a,v,b) => {
  const x=distance(a,v), y=distance(v,b);
  return Math.acos((x*x+y*y-distance(a,b)**2)/(2*x*y))*180/Math.PI;
};
function lengths(values,expected) {
  const scale = values[0]/expected[0];
  assert.equal(values.length,expected.length);
  for (const [i,x] of values.entries()) near(x/scale,expected[i],.003);
}

test('13 fresh variants leave the original tasks intact and diagnose 39 typical errors', () => {
  assert.equal(JSON.stringify(SimPractice),original);
  assert.deepEqual(Object.keys(SimReserve),Object.keys(SimPractice));
  assert.equal(Object.keys(SimReserve).length,13);
  const old = Object.values(SimPractice).flat();
  for (const [n,t] of Object.entries(SimReserve)) {
    for (const field of ['title','prompt','svg','hint','solution']) {
      assert.match(t[field],/[А-Яа-яЁё]/);
      assert.ok(!old.some(o=>o[field]===t[field]),n+' repeated '+field);
    }
    assert.notEqual(t.answer, SimPractice[n][1].answer);
    assert.match(t.svg,/^<svg viewBox="0 0 400 \d+" role="img" aria-label="[^"]+"/);
    assert.doesNotMatch(t.svg,/NaN|Infinity|undefined|<script|<image|<foreignObject|\son\w+=/i);
    assert.equal(SimRecords.response(t,''),null);
    assert.equal(SimRecords.response(t,'1/0'),null);
    assert.equal(SimRecords.response(t,String(t.answer).replace('.',',')).right,true);
    assert.equal(SimRecords.response(t,(t.answer*10)+'/10').right,true);
    assert.equal(SimRecords.response(t,String(t.answer-.001)).right,false);
    assert.equal(Object.keys(t.wrong).length,3);
    for(const [bad,feedback] of Object.entries(t.wrong)) {
      assert.equal(SimRecords.response(t,bad).right,false);
      assert.match(feedback,/[А-Яа-яЁё]/);
      assert.notEqual(feedback,t.retry);
      assert.notEqual(feedback,t.hint);
    }
  }
});

test('All 13 keys follow from the givens, without measuring the images', () => {
  const expected = {
    63:21/(8/5-1), 64:180-48-76, 65:136/(1+(15/9)**2), 66:14/(10/15),
    67:15+21+12*21/14, 68:22-9*(12/6), 69:2*(16/2+12/2), 70:42*4/2,
    71:(20**2-12**2)/20, 72:9*10/4, 73:9/(1+6/1.5), 74:40/.8,
    75:18*Math.sin(Math.PI*(180-120)/360)
  };
  for(const [n,answer] of Object.entries(expected)) near(SimReserve[n].answer,answer,1e-8);
});

test('63–65 · proportional lengths, assigned angles, combined area and scale', () => {
  lengths(lines(63).map(e=>distance(...e)),[35,56]);
  const [[A,B,C],[F,D,E]] = triangles(64);
  near(angle(A,B,C),48,.006);
  near(angle(D,E,F),76,.006);
  near(angle(D,F,E),56,.006);
  near(angle(C,A,B),angle(E,F,D),.006);
  const [tile,copy] = triangles(65);
  const k=sides(tile)[2]/9;
  near(sides(copy)[2]/k,15);
  near(area(tile)/k**2,36);
  near((area(tile)+area(copy))/k**2,136,.01);
});

test('66–69 · trapezoid intersection, included angles, cut length and midpoints', () => {
  const [[A,O,D],[B,X,C]] = triangles(66);
  near(distance(O,X),0);
  near(A[1],D[1]);
  near(B[1],C[1]);
  near(distance(B,O)+distance(O,D),distance(B,D));
  lengths([distance(A,O),distance(O,C),distance(B,C),distance(A,D),distance(A,C)],[15,10,14,21,25]);
  const [def,abc] = triangles(67);
  lengths([...sides(def),...sides(abc)],[10,12,14,15,18,21]);
  near(angle(def[1],def[0],def[2]),angle(abc[1],abc[0],abc[2]),.005);
  const [sample,frame] = triangles(68);
  lengths([...sides(sample),...sides(frame)],[9,6,7,22,12,14]);
  const [[a,c],[b,d]] = lines(69);
  const vertices = [a,b,c,d];
  lengths([distance(a,c),distance(b,d)],[16,12]);
  const midpoint = matches(69,/<circle cx="([^"]+)" cy="([^"]+)"/g).map(m=>[+m[1],+m[2]]);
  assert.equal(midpoint.length,4);
  for (const [i,p] of midpoint.entries()) {
    const u=vertices[i], v=vertices[(i+1)%4];
    for (const j of [0,1]) near(p[j],(u[j]+v[j])/2,.005);
  }
  const total = midpoint.reduce((sum,p,i) => sum+distance(p,midpoint[(i+1)%4]),0);
  near(total*16/distance(a,c),28);
});

test('70–75 · incenter, orthogonal projection, scale by heights, reflection and slopes', () => {
  const [plate] = triangles(70), [I,K] = lines(70).at(-1), k = distance(I,K)/4;
  near(sides(plate).reduce((sum,x)=>sum+x)/k,42);
  for(const [i,v] of plate.entries()) {
    const w=plate[(i+1)%3];
    near(2*area([I,v,w])/distance(v,w),distance(I,K));
  }
  near(area(plate)/k**2,84);
  const [[a,c,b]] = triangles(71), [[,h]] = lines(71);
  lengths([distance(a,b),distance(a,c),distance(h,b)],[20,12,12.8]);
  const [[o,u,v]] = triangles(72), [[,m],[,n],,[,foot]]=lines(72);
  assert.ok(u[0] < o[0] && o[0] < v[0],'the first foot is strictly inside the base');
  lengths([distance(u,v),distance(m,n),u[1]-o[1],distance(o,foot)],[9,22.5,4,10]);
  const [[A,B,Z],[C,D,z]] = triangles(73);
  near(distance(Z,z),0);
  near(angle(A,Z,B),angle(C,Z,D));
  lengths([distance(A,B),distance(C,D),distance(B,D),distance(B,Z)],[1.5,6,9,1.8]);
  const [[l,r,s]]=triangles(74);
  near(distance(l,s)/distance(l,r),.8);
  const [[left,top,right]]=triangles(75);
  near(angle(left,top,right),120,.01);
  lengths([distance(left,top),distance(right,top),distance(...lines(75)[0])],[18,18,9]);
});

test('All nine squares touch perpendicular rays and have equal open sides', () => {
  const counts = {70:1,71:2,72:2,73:2,74:1,75:1};
  for(const n of Object.keys(SimReserve)) {
    const marks = matches(n,/<polyline data-right-angle="([^"]+)" points="([^"]+)"/g);
    assert.equal(marks.length,counts[n]||0);
    const rays = lines(n);
    for (const [a,b,c] of triangles(n)) rays.push([a,b],[b,c],[c,a]);
    for (const [,vertex,list] of marks) {
      const v=xy(vertex), [a,corner,b]=pts(list), size=distance(v,a);
      assert.ok(size>=10);
      near(angle(a,v,b),90,.06);
      for(const length of [distance(v,b),distance(a,corner),distance(b,corner)]) near(length,size,.025);
      near(distance(v,corner),size*Math.SQRT2,.025);
      const on = ([p,q],x) => Math.abs(distance(p,x)+distance(x,q)-distance(p,q))<.001;
      for (const point of [a,b]) assert.ok(rays.some(edge=>on(edge,v)&&on(edge,point)),n);
    }
  }
});
