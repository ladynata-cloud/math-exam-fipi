'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../ege-profil/rehearsal/graph-transfer.js');
const practice = require('../ege-profil/rehearsal/practice.js');
const lessons = require('../ege-profil/start/functions-data.js');

// Read the actual drawing, independently from the generators' formulas.
const xy = (x,y) => [(x-166)/27,(130-y)/18];
function drawing(svg) {
  const lines = [...svg.matchAll(/<polyline points="([^"]+)"/g)].map(([,s]) =>
    s.split(' ').map(pair => xy(...pair.split(','))));
  const points = [...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)].map(([,x,y])=>xy(x,y));
  const segments = [...svg.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" stroke="#ab4013"([^>]*)\/>/g)]
    .map(([,x,y,u,v,attributes]) => ({from:xy(x,y),to:xy(u,v),dashed:attributes.includes('stroke-dasharray')}));
  assert.ok(lines.length && points.length);
  for (const [x,y] of [...lines.flat(),...points,...segments.flatMap(s=>[s.from,s.to])]) {
    assert.ok(Math.abs(x)<=5 && Math.abs(y)<=5, 'mark outside grid');
  }
  for(const line of lines) for (let j=1;j<line.length;j++) {
    const dx = line[j][0]-line[j-1][0];
    assert.ok(dx>0 && dx<0.03,'discontinuity connected across a gap');
  }
  return {lines,points,segments};
}
const near = (x,y,tolerance=0.0001) => assert.ok(Math.abs(x-y)<tolerance, x+' ≠ '+y);
const steps = q => q.steps.map(s=>s[2]);
const numbers = s => s.replaceAll('−','-').replace(/\s/g,'').match(/[+-]?\d+/g).map(Number);
const variants = key => [0,1,2].map(i=>bank[key](i));

for (const [key,lesson] of Object.entries({dSlope:'calc-graph', fShift:'fn-hyperbola', dLocal:'calc-sign', dInterval:'calc-sign'})) {
  test(key+' gives three new problems with distinct answers, methods and feedback',()=>{
    const source = lessons.find(l=>l.id===lesson).tasks;
    // dInterval transfers the extremum count questions. The other calc-sign
    // tasks ask for coordinates and use the separate dLocal bank.
    const original = source.filter(t=>key!=='dInterval' || t.meta.kind==='derivative-touch').map(t=>t.answer);
    assert.ok(original.length);
    const tasks = variants(key);
    for (const field of ['answer','figure','prompt']) assert.equal(new Set(tasks.map(q=>q[field])).size,3);
    for (const q of tasks) {
      assert.ok(!original.includes(q.answer));
      assert.equal(q.unit,'');
      assert.equal(q.methods.length,3);
      assert.equal(new Set(q.methods.map(m=>m[0])).size,3);
      assert.ok(q.methods.every(([choice,feedback])=>choice && feedback));
      assert.ok(q.solution && q.mistake[1]);
      assert.match(q.figure,/role="img" aria-label="[^"]+"/);
      assert.doesNotMatch(JSON.stringify(q),/NaN|Infinity|undefined|<script/);
      assert.equal(steps(q).at(-1),q.answer);
      assert.ok(!steps(q).slice(0,-1).includes(q.answer));
      assert.ok(!practice.matches(String(q.mistake[0]),q.answer));
      for (const [question,hint,value,feedback] of q.steps) {
        assert.ok(question && hint && feedback && Number.isFinite(value));
        assert.ok(practice.matches(String(value),value));
      }
    }
  });
}

test('dSlope counts only descending tangents and agrees with slopes sampled on the visible curve',()=>{
  for (const q of variants('dSlope')) {
    const {lines,points,segments} = drawing(q.figure);
    assert.equal(lines.length,1);
    assert.equal(segments.length,points.length);
    assert.deepEqual(points.map(([x])=>x),numbers(q.prompt.split('абсциссами ')[1].split('.')[0]));
    const curve = lines[0];
    const slopes = points.map(([x,y],i)=>{
      const j = curve.findIndex(([u])=>u===x);
      assert.ok(j>=4 && j+4<curve.length);
      near(curve[j][1],y);
      const {from:[x0,y0],to:[x1,y1],dashed} = segments[i];
      assert.ok(!dashed && x0<x1);
      near((x0+x1)/2,x);
      near((y0+y1)/2,y);
      const rate = (y1-y0)/(x1-x0);
      near(rate,(curve[j+4][1]-curve[j-4][1])/(curve[j+4][0]-curve[j-4][0]),0.003);
      return rate;
    });
    const horizontal = slopes.filter(s=>s===0).length;
    const increasing = slopes.filter(s=>s>0).length;
    const decreasing = slopes.filter(s=>s<0).length;
    assert.ok(horizontal && increasing && decreasing);
    assert.deepEqual(steps(q),[horizontal,increasing,decreasing]);
    assert.equal(q.mistake[0],decreasing+horizontal);
  }
});

test('fShift reconstructs both editions from A and verifies both branches, axes and asymptotes',()=>{
  for (const original of [false,true]) for (let i=0;i<3;i++) {
    const q=bank.fShift(i,original);
    const [dx,b,xa,ya,t] = numbers(q.prompt);
    const k = (xa+dx)*(ya-b);
    assert.ok(k && dx && b && t+dx);
    const f = x=>k/(x+dx)+b;
    const {lines,points,segments} = drawing(q.figure);
    assert.deepEqual(points,[[xa,ya]]);
    assert.equal(lines.length,2);
    assert.ok(lines.every(part=>part.length>=25),'each branch should have a visible arc');
    assert.ok(lines.flat().some(([x,y])=>x===xa && Math.abs(y-ya)<.0001));
    assert.match(q.figure,/<line x1="31" y1="130" x2="306" y2="130" stroke="#193d54"/);
    assert.match(q.figure,/<line x1="166" y1="220" x2="166" y2="32" stroke="#193d54"/);
    const [,u,v]=q.figure.match(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>A<\/text>/);
    assert.ok(+u>35 && +u<298 && +v>=50 && +v<=219,'point label inside grid');
    assert.ok(lines[0].every(([x])=>x < -dx) && lines[1].every(([x])=>x > -dx));
    for (const [x,y] of lines.flat()) near(y,f(x));
    assert.deepEqual(segments,[
      {from:[-dx,5],to:[-dx,-5],dashed:true},
      {from:[-5,b],to:[5,b],dashed:true}
    ]);
    assert.ok(Math.abs(f(t))>5,'target needs calculation beyond visible frame');
    assert.deepEqual(steps(q),[xa+dx,k,f(t)]);
    assert.equal(q.mistake[0],f(t)-b);
    assert.equal(q.recovery.trap[0],ya*(xa+dx)/(t+dx)+b);
    assert.equal(q.answer,[-9,8,7][i]);
    if(original){
      assert.deepEqual(numbers(q.prompt),[[-1,-1,3,3,0],[1,2,1,-1,-2],[2,1,1,3,-1]][i]);
      assert.deepEqual(steps(q),[[2,8,-9],[2,-6,8],[3,6,7]][i]);
      assert.equal(q.recovery.trap[0],[-7,4,10][i]);
    }
  }
});

test('№11 · неверные линейные подстановки не проходят ни на шаге, ни в ответе',()=>{
  for (const q of variants('fShift')) {
    const [dx,b,x,y,t]=numbers(q.prompt);
    const a=x+dx, z=t+dx, k=(y-b)*a;
    assert.ok(Math.abs(a)>1 && Math.abs(z)>1 && Math.abs(a)!==Math.abs(z));
    assert.equal(new Set([...steps(q),z,q.mistake[0],q.recovery.trap[0]]).size,6);
    for (const wrongK of [(y-b)/a,x*y,y*a]) {
      assert.ok(practice.feedback(q,String(wrongK),1));
      assert.ok(practice.feedback(q,String(wrongK/z+b)));
    }
    for (const wrong of [k*z+b,(y-b)*z/a+b,k/z,k/t+b,x*y,k,q.recovery.trap[0]]) {
      assert.ok(Number.isFinite(wrong));
      assert.ok(practice.feedback(q,String(wrong)));
      assert.ok(practice.feedback(q,String(wrong),2));
    }
    assert.match(q.methods[2][1],/раздели k на полученный знаменатель/);
    assert.equal(practice.feedback(q,String(q.recovery.trap[0])).message,q.recovery.trap[1]);
    assert.equal(practice.feedback(q,String(q.mistake[0])).message,q.mistake[1]);
    assert.equal(practice.feedback(q,String(k/z+b)),null);
  }
});

test('dLocal reads sign transitions, excluding endpoints and the touching zero',()=>{
  let touches = 0;
  for (const q of variants('dLocal')) {
    const {lines,points} = drawing(q.figure);
    const [lo,hi] = numbers(q.prompt);
    const curve = lines[0];
    assert.equal(lines.length,1);
    assert.equal(curve[0][0],lo);
    assert.equal(curve.at(-1)[0],hi);
    assert.deepEqual(curve.filter(([,y])=>y===0),points);
    for (let i=1;i<curve.length;i++) assert.ok(curve[i][1]*curve[i-1][1]>=0,'a zero is missing');
    assert.match(q.prompt,/локального (минимума|максимума).*внутри/);
    const minimum = q.prompt.includes('минимума');
    const wanted = points.filter(([x])=>{
      assert.ok(x>lo && x<hi);
      const j = curve.findIndex(([u])=>u===x);
      const before = Math.sign(curve[j-8][1]), after = Math.sign(curve[j+8][1]);
      if (before===after) touches++;
      return minimum ? before<0 && after>0 : before>0 && after<0;
    });
    assert.equal(wanted.length,1);
    assert.deepEqual(steps(q),[points.length,wanted[0][0]]);
    assert.equal(q.mistake[0],points.find(([x])=>x!==wanted[0][0])[0]);
  }
  assert.equal(touches,1);
});

test('dInterval counts extrema by sign changes on the rendered curve and excludes one touching zero',()=>{
  const directions = new Set();
  for (const q of variants('dInterval')) {
    const {lines,points} = drawing(q.figure);
    const [lo,hi] = numbers(q.prompt);
    assert.equal(lines.length,1);
    const curve = lines[0];
    assert.deepEqual([curve[0][0],curve.at(-1)[0]],[lo,hi]);
    assert.match(q.prompt,/Сколько точек локального экстремума.*внутри/);
    assert.deepEqual(curve.filter(([,y])=>y===0),points);
    for (let i=1;i<curve.length;i++) assert.ok(curve[i][1]*curve[i-1][1]>=0,'a zero is missing');
    let changes = 0;
    const touches = [];
    for(const [x] of points) {
      assert.ok(lo<x && x<hi);
      const j = curve.findIndex(([u])=>u===x);
      const before = Math.sign(curve[j-8][1]), after = Math.sign(curve[j+8][1]);
      assert.ok(before && after);
      if (before===after) {
        touches.push(x);
        directions.add(before);
        assert.ok(q.steps[1][3].includes(before>0?'возрастает':'убывает'));
      } else {
        changes++;
        const label = 'при x = '+String(x).replace('-','−')+' '+(before>0?'максимум':'минимум');
        assert.ok(q.solution.includes(label));
      }
    }
    assert.equal(touches.length,1);
    assert.deepEqual(steps(q),[points.length,touches[0],changes]);
    assert.equal(q.mistake[0],points.length);
  }
  assert.equal(directions.size,2,'include touching from above and from below');
});

test('№8 · высота отметок на SVG не даёт число отрицательных производных',()=>{
  const counts = [[4,3,1],[2,5,4],[4,4,5]];
  const oldCounts = [[4,3],[4,3],[3,5]];
  const sides = ({points})=>[points.filter(([,y])=>y<0).length,points.filter(([,y])=>y>0).length];
  for (let i=0;i<3;i++) {
    const cur=bank.dSlope(i), prev=bank.dSlope(i,true);
    const fresh=drawing(cur.figure), old=drawing(prev.figure);
    const down = fresh.segments.filter(line=>line.to[1]<line.from[1]).length;
    assert.deepEqual([...sides(fresh),down],counts[i]);
    assert.deepEqual(sides(old),oldCounts[i]);
    assert.equal(down,cur.answer);
    assert.deepEqual(steps(cur),steps(prev));
    assert.equal(cur.answer,prev.answer);
    assert.equal(cur.prompt,prev.prompt);
    // Compare the rendered orange tangents and their actual centres.
    for (let j=0;j<fresh.segments.length;j++) {
      const now=fresh.segments[j], before=old.segments[j];
      const delta=[0,1.9,-1.8][i];
      for(const end of ['from','to']) {
        assert.equal(before[end][0],now[end][0]);
        near(now[end][1]-before[end][1],delta);
      }
      const [x,y]=fresh.points[j];
      assert.equal(x,old.points[j][0]);
      near(y-old.points[j][1],delta);
      // The centre clears the axis by more than the radius plus the outline.
      assert.ok(Math.abs(y)*18>6);
      assert.ok((5-Math.abs(y))*18>6);
    }
    for (const n of sides(fresh)) {
      assert.notEqual(n,down);
      const response=practice.feedback(cur,String(n));
      assert.ok(response.help);
      assert.match(response.message,/наклон|правый конец|вниз/);
    }
    assert.equal(practice.feedback(cur,String(down)),null);
  }
  assert.match(practice.feedback(bank.dSlope(2),'8/2').message,/каждую сторону оси/);
  const local=practice.feedback(bank.dLocal(1),'2');
  assert.match(local.message,/нулей/);
  assert.match(local.message,/максимум/);
});
