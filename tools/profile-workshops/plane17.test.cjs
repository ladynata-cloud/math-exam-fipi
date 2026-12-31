'use strict';
// Node 24. Decode the actual drawing, independently of the workshop construction functions.
const assert = require('node:assert/strict');
const test = require('node:test');
const {checkAnswer} = require('../../assets/profile-workshops/workshop.js');
const circle = require('../../assets/profile-workshops/17-circle.js');
const secant = require('../../assets/profile-workshops/17-secant.js');
const median = require('../../assets/profile-workshops/17-median.js');
const tangents = require('../../assets/profile-workshops/17-tangents.js');

const close = (u, v) => assert.ok(Math.abs(u-v) < 1e-7, u + ' ≠ ' + v);
const vec = (p, q) => [q[0]-p[0], q[1]-p[1]];
const dot = (u, v) => u[0]*v[0] + u[1]*v[1];
const dist = (p, q) => Math.hypot(...vec(p,q));
const between = (p, q, r) => close(dist(p,q) + dist(q,r), dist(p,r));
const ratio = s => s.split('/').map(Number).reduce((x,y) => x/y);

function read(svg, angles) {
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
  const pts = {}, rings = [];
  for (const [,name,x,y] of svg.matchAll(/<circle data-point="([A-Z])" cx="([^"]+)" cy="([^"]+)"/g)) {
    assert.ok(!pts[name]);
    pts[name] = [+x,+y];
  }
  for (const [,x,y,r] of svg.matchAll(/<circle data-ring="" cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    rings.push({center:[+x,+y], r:+r});
  }
  const glyphs = [...svg.matchAll(/<polyline data-right-angle="([A-Z]+)" points="([^"]+)"/g)];
  assert.deepEqual(glyphs.map(g => g[1]).sort(), [...angles].sort());
  for (const [,keys,coordinates] of glyphs) {
    const [a,o,b] = [...keys].map(k => pts[k]);
    const [p,j,q] = coordinates.split(' ').map(row => row.split(',').map(Number));
    between(o,p,a); between(o,q,b);
    close(dot(vec(o,a), vec(o,b)), 0);
    close(dist(p,j), dist(j,q)); close(dist(p,j), dist(p,o));
    close(dot(vec(j,p), vec(j,q)), 0);
    close(dist(o,j), Math.SQRT2 * dist(p,o));
    assert.ok(dist(o,p) >= 8 - 1e-7);
  }
  function onRing(keys, idx = 0) {
    const {center, r} = rings[idx];
    for (const key of keys) close(dist(pts[key],center), r);
  }
  return {pts, rings, onRing};
}

function checkKeys({lesson}, answers) {
  const items = [lesson.experiment,...lesson.guided.steps];
  assert.deepEqual(items.map(i => i.correct), answers);
  assert.ok(lesson.signal && lesson.guided.recall.length >= 3);
  assert.equal(lesson.guided.critique.length, 3);
  for (const i of items) {
    assert.ok(i.hint && i.options[i.correct] && i.feedback.every(Boolean));
    assert.equal(new Set(i.feedback).size, i.options.length);
    assert.equal(new Set(i.options).size, i.feedback.length);
  }
  for (const task of [lesson.independent,lesson.transfer]) {
    assert.equal(task.hints.length, 3);
    assert.ok(task.checklist.length >= 3);
    assert.ok(checkAnswer(task, task.answer)[0]);
    const [n,d=1] = task.answer.split('/').map(Number);
    assert.ok(checkAnswer(task, 2*n+'/'+(2*d))[0]);
    if (1e6 % d === 0) assert.ok(checkAnswer(task, String(n/d).replace('.',','))[0]);
    for (const [wrong,hint] of Object.entries(task.mistakes)) {
      assert.deepEqual(checkAnswer(task,wrong), [false,hint]);
    }
  }
}

test('№17 circle — cyclicity, intersecting chords and converse', () => {
  checkKeys(circle, [1,2,0,1,0,2,1]);
  for (const stage of ['guided','independent','transfer']) {
    const marks = stage === 'transfer' ? [] : ['BDC','BEC'];
    const plain = read(circle.diagram(stage), marks);
    assert.equal(plain.rings.length, 0);
    const solved = read(circle.diagram(stage,true), marks);
    assert.deepEqual(plain.pts, solved.pts);
    solved.onRing('BCDE');
    const {A,B,C,D,E,H} = solved.pts;
    between(A,D,C); between(A,E,B);
    if (stage !== 'transfer') close(dist(B,C), 2 * solved.rings[0].r);
    const k = dist(A,D)/dist(A,B);
    close(k, dist(A,E)/dist(A,C));
    close(k, dist(D,E)/dist(B,C));
    if (stage === 'guided') {
      const unit = dist(A,B)/15;
      close(dist(A,C)/unit,14); close(dist(A,D)/unit,9);
      const bc = Math.hypot(Math.sqrt(15**2 - 9**2),14-9);
      close(dist(D,E)/unit, bc*9/15);
      assert.match(circle.lesson.guided.solution.at(-1), /39\/5/);
    } else if (stage === 'independent') {
      between(B,H,D); between(C,H,E);
      const unit = dist(B,H)/10;
      close(dist(H,D)/unit,3); close(dist(H,C)/unit,5);
      const he = 10*3/5, be = Math.sqrt(10**2 - he**2);
      const result = ratio(circle.lesson.independent.answer);
      close(he * (5+he) / be,result);
      close(dist(A,E)/unit,result);
    } else {
      const unit = dist(A,B)/12;
      close(dist(A,C)/unit,10); close(dist(A,D)/unit,6);
      close(dist(A,E)/unit,5); close(dist(D,E)/unit,4);
      // Independent check by the cosine rule, using the included angle at A.
      const cos = (6**2 + 5**2 - 4**2) / (2*6*5);
      const result = ratio(circle.lesson.transfer.answer);
      close(12**2 + 10**2 - 2*12*10*cos, result**2);
      close(dist(B,C)/unit,result);
    }
  }
});

test('№17 median — doubling, projection and perpendicular medians', () => {
  checkKeys(median, [2,0,2,1,1,0,2]);
  for (const stage of ['guided','independent','transfer']) {
    const plain = median.diagram(stage);
    const base = read(plain, stage === 'transfer' ? ['BGC'] : []);
    const full = median.diagram(stage,true);
    const marks = stage === 'guided' ? [] : stage === 'independent' ? ['AHM'] : ['BGC'];
    const {pts} = read(full, marks);
    for (const [key,p] of Object.entries(base.pts)) assert.deepEqual(p, pts[key]);
    const {A,B,C,M,N,G,D,H} = pts;
    if (stage === 'transfer') {
      assert.doesNotMatch(plain,/data-line="MN"|средняя линия/);
      assert.match(full,/data-line="MN"/);
      const k = dist(A,B)/19;
      close(dist(A,C)/k,22);
      between(A,M,C); between(A,N,B); between(B,G,M); between(C,G,N);
      close(dist(A,M),dist(M,C)); close(dist(A,N),dist(B,N));
      close(dist(B,G),2*dist(G,M)); close(dist(C,G),2*dist(G,N));
      vec(C,B).forEach((value,i) => close(value,2*vec(M,N)[i]));
      // Apply the median formula twice, BM² + CN² = (AB² + AC² + 4BC²)/4.
      // Perpendicular medians imply BM² + CN² = 9BC²/4.
      const bc2 = (19**2+22**2)/(9-4);
      close((dist(B,C)/k)**2,bc2);
      const bm2 = (2*(19**2+bc2)-22**2)/4;
      const answer = ratio(median.lesson.transfer.answer);
      close(2*Math.sqrt(bm2)/3,answer);
      close(dist(B,G)/k,answer);
      continue;
    }
    assert.doesNotMatch(plain,/data-(?:point|line)="[^"]*[DH]|отражение|перпендикулярно/);
    assert.match(full,/data-line="BDC"/);
    const guided = stage === 'guided';
    const [ab,ac] = guided ? [11,13] : [9,17];
    const k = dist(A,B)/ab;
    close(dist(A,C)/k,ac);
    between(A,M,D); between(B,M,C);
    close(dist(A,M),dist(M,D)); close(dist(B,M),dist(M,C));
    close(dist(B,D)/k,ac); close(dist(C,D)/k,ab);
    const bc = guided ? 16 : Math.sqrt(2*(ab**2+ac**2)-(2*11)**2);
    close(dist(B,C)/k,bc);
    // Independent check in coordinates using the projection onto BC.
    const bh = (ab**2+bc**2-ac**2)/(2*bc);
    const am = Math.hypot(Math.sqrt(ab**2-bh**2), bc/2-bh);
    close(dist(A,M)/k,am);
    if (guided) {
      close(am,9);
      assert.match(median.lesson.guided.solution.at(-1),/AM = 9\./);
    } else {
      close(am,11);
      for (const [p,q,r] of [[A,B,C],[B,C,A],[C,A,B]]) assert.ok(dot(vec(p,q),vec(p,r)) > 0);
      between(B,H,M);
      close(dist(B,H)/k,bh);
      const answer = ratio(median.lesson.independent.answer);
      close(bc/2-bh,answer); close(dist(H,M)/k,answer);
    }
  }
});

test('№17 tangents — signed radii, chord of contact and inverse problem', () => {
  checkKeys(tangents, [1,2,0,0,2,1,0]);
  assert.equal(checkAnswer(tangents.lesson.independent,'8,82')[0],false);
  for (const stage of ['guided','independent','transfer']) {
    const plain = tangents.diagram(stage);
    const base = read(plain, []);
    const angles = {guided:['OAB','ABP','OHP','BPH'], independent:['OAX','PBX','OCX','OHA'],
      transfer:['OAB','ABP','OCD','CDP']};
    const solved = read(tangents.diagram(stage,true), angles[stage]);
    for (const [key,p] of Object.entries(base.pts)) assert.deepEqual(p, solved.pts[key]);
    const {O,P,A,B,C,D,X,H} = solved.pts;
    assert.deepEqual(base.rings,solved.rings);
    const [{center:o,r:big},{center:p,r:small}] = solved.rings;
    assert.deepEqual(o,O); assert.deepEqual(p,P);
    solved.onRing(stage === 'guided' ? 'A' : 'AC');
    solved.onRing(stage === 'transfer' ? 'BD' : 'B',1);
    assert.doesNotMatch(plain,/data-line="(?:OA|OC|PB|PD|AOC|BPD|XC|AC|HP)"|data-point="H"/);
    const sign = stage === 'independent' ? -1 : 1;
    close(dot(vec(O,A),vec(P,B)),sign*big*small);
    close(dist(O,P)**2,dist(A,B)**2+(big-sign*small)**2);
    if (stage === 'guided') {
      const k = dist(O,P)/13;
      close(big/k,8); close(small/k,3);
      between(O,H,A); close(dist(H,P),dist(A,B)); close(dist(O,H)/k,5);
      close(dist(A,B)/k,12); assert.match(tangents.lesson.guided.solution.at(-1),/12\./);
    } else if (stage === 'independent') {
      assert.doesNotMatch(plain,/data-point="C"|вторая касательная/);
      const k = dist(O,P)/17;
      close(big/k,5); close(small/k,3);
      between(A,X,B); between(O,X,P); between(O,H,X); between(A,H,C);
      close(dist(O,X)/dist(X,P),5/3);
      close(dist(X,A),dist(X,C)); close(dist(A,H),dist(H,C));
      // Radius projection on OX, then the half-chord by Pythagoras.
      const ox = 17*5/(5+3), oh = 25/ox;
      close(dist(O,H)/k,oh);
      const answer = ratio(tangents.lesson.independent.answer);
      close(2*Math.sqrt(5**2-oh**2),answer); close(dist(A,C)/k,answer);
    } else {
      assert.doesNotMatch(plain,/data-line="OP"/);
      const k = dist(A,B)/14;
      close(dist(C,D)/k,10); close((big+small)/k,10);
      close(dot(vec(O,C),vec(P,D)),-big*small);
      const op = Math.hypot(10,10);
      close(dist(O,P)/k,op); assert.ok(op > 10);
      const diff = Math.sqrt(op**2 - 14**2), answer = ratio(tangents.lesson.transfer.answer);
      close((10+diff)/2,answer); close(big/k,answer); close(small/k,10-answer);
      close(14**2-10**2,4*big*small/k**2);
    }
  }
});

test('№17 secant — power, second secant and converse tangent criterion', () => {
  checkKeys(secant, [2,1,0,2,0,1,2,1]);
  for (const stage of ['guided','independent','transfer']) {
    const plain = read(secant.diagram(stage), []);
    const marks = stage === 'independent' ? [] : stage === 'guided' ? ['PTO','AHO'] : ['PTO','AHO','TKO'];
    const solved = read(secant.diagram(stage,true), marks);
    solved.onRing(stage === 'independent' ? 'ABCD' : 'ABT');
    for (const [key,p] of Object.entries(plain.pts)) assert.deepEqual(p, solved.pts[key]);
    const {P,A,B,O,H,T,C,D,K} = solved.pts;
    between(P,A,B);
    if (stage === 'independent') {
      between(P,C,D);
      const unit = dist(A,B)/11;
      close(dist(C,D)/unit,4); close((dist(P,C)-dist(P,A))/unit,2);
      close(dist(P,A)*dist(P,B),dist(P,C)*dist(P,D));
      // x(x+11)=(x+2)(x+6), with x the distance to A.
      const result = ratio(secant.lesson.independent.answer);
      close(2*6/(11-2-6)+11,result); close(dist(P,B)/unit,result);
    } else {
      assert.equal(plain.pts.H, undefined);
      between(A,H,B); close(dist(A,H),dist(H,B));
      close(dist(P,A)*dist(P,B), dist(P,T)**2);
      if (stage === 'guided') {
        const unit = dist(P,T)/12;
        close(dist(A,B)/unit,7);
        close(dist(P,A)/unit,(Math.sqrt(7**2 + 4*12**2)-7)/2);
        assert.match(secant.lesson.guided.solution.at(-1), /9\.$/);
      } else {
        const unit = dist(P,O)/10;
        close(dist(A,B)/unit,5); close(dist(P,A)/unit,4);
        close(dist(P,T)/unit,6); between(P,K,O);
        const result = ratio(secant.lesson.transfer.answer);
        close((6*Math.sqrt(10**2-6**2))/10,result);
        close(dist(T,K)/unit,result);
      }
    }
  }
});
