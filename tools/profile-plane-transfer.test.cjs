'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../ege-profil/rehearsal/plane-transfer.js');
const {matches} = require('../ege-profil/rehearsal/practice.js');
const lessons = require('../ege-profil/start/geometry-data.js');
const byLesson = {
  'geo-angles': ['plSum','plEqual','plExterior','plRatio','plBisect','plParallel'],
  'geo-similarity': ['plSide','plInside','plPerimeter','plArea','plAreaSide','plSplit'],
  'geo-quadrilaterals': ['plRectangle','plHeight','plRhombus','plMidline','plParallelogram','plTrapezoid'],
  'geo-circle': ['plInscribed','plCentral','plDiameter','plTangent','plMajor','plTangents']
};

// Independent calculations from the numbers printed in each prompt.
// The last item on each row predicts the dedicated diagnostic answer.
function findLeg(d,a) {
  return [d*d-a*a,Math.sqrt((d-a)*(d+a)),d-a];
}
function trapezoid(a,b,c) {
  const x = (a-b)/2;
  const h = Math.sqrt((c-x)*(c+x));
  return [x,h];
}
const fromText = {
  plSum: (a,b)=>[a+b,180-(a+b),a+b],
  plEqual: a=>[180-a,90-a/2,180-a],
  plExterior: (d,a)=>[180-d,d-a,180-d],
  plRatio: (a,b,c)=>[a+b+c,180/(a+b+c),180*Math.max(a,b,c)/(a+b+c),180/(a+b+c)],
  plBisect: (a,b)=>[a/2,180-(180-a-b)-a/2,180-b-a/2],
  plParallel: (b,a)=>[b,180-b-a,180-b],
  plSide: (a,d,b)=>[d/a,b*d/a,b*a/d],
  plInside: (ad,ab,bc)=>[ad/ab,bc*ad/ab,bc*ab/ad],
  plPerimeter: (p,a,d)=>[d/a,p*d/a,p*d*d/(a*a)],
  plArea: (a,d,s)=>[d/a,d*d/(a*a),s*d*d/(a*a),s*d/a],
  plAreaSide: (s,t,b)=>[t/s,Math.sqrt(t/s),Math.sqrt(t*b*b/s),t*b/s],
  plSplit: (ad,db,ae)=>[ad+db,ae+db*ae/ad,db*ae/ad,ae+db*ae/ad],
  plRectangle: (w,h)=>[w*w+h*h,Math.hypot(w,h),w*w+h*h],
  plHeight: (a,b,c)=>[...trapezoid(a,b,c),(a-b)/2],
  plRhombus: (p,q)=>[p/2,q/2,Math.hypot(p,q)/2,Math.hypot(p,q)],
  plMidline: (m,b)=>[2*m,m+(m-b),m-b],
  plParallelogram: s=>[s,2*s,s/2],
  plTrapezoid: (a,b,c)=>{
    const [x,h] = trapezoid(a,b,c);
    return [x,h,b*h+x*h,h];
  },
  plInscribed: (a,b)=>[a+b,a/2+b/2,a+b],
  plCentral: (a,b)=>[a+b,2*a+2*b,a+b],
  plDiameter: findLeg,
  plTangent: findLeg,
  plMajor: a=>[360-a,180-a/2,a/2],
  plTangents: (m,c,n,b)=>{
    const x = (b+c)/(n-m);
    return [x,n*x-b,x];
  }
};
const distance = ([x,y],[u,v])=>Math.hypot(u-x,v-y);
const near = (a,b,tolerance=0.01)=>assert.ok(Math.abs(a-b)<tolerance,`${a} ≠ ${b}`);
function angle(a,o,b) {
  const u = distance(a,o), v = distance(o,b);
  return Math.acos((u*u+v*v-distance(a,b)**2)/(2*u*v))*180/Math.PI;
}
function triangleArea([x,y],[u,v],[p,q]) {
  return Math.abs((u-x)*(q-y)-(v-y)*(p-x))/2;
}
function between(a,m,b) {
  assert.ok(distance(a,m)>1 && distance(m,b)>1);
  near(distance(a,m)+distance(m,b),distance(a,b));
}
function vertices(svg) {
  const points = {}, labels = [];
  const pattern = /<circle cx="([\d.]+)" cy="([\d.]+)" r="2.5"[^>]*\/><text x="([\d.]+)" y="([\d.]+)"[^>]*>([A-Z])<\/text>/g;
  for (const [,x,y,u,v,name] of svg.matchAll(pattern)) {
    points[name] = [+x,+y];
    const label = [+u,+v-5];
    assert.ok(label[0]>=8 && label[0]<=304 && label[1]>=9 && label[1]<=183,'visible label '+name);
    for (const other of labels) assert.ok(distance(label,other)>20,'separate label '+name);
    labels.push(label);
  }
  const circle = /<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/.exec(svg);
  if (circle && +circle[3]>3) {
    const o = [+circle[1],+circle[2]];
    if (points.O) near(distance(o,points.O),0);
    points.O = o;
    for (const [name,p] of Object.entries(points)) {
      if (name==='O' || name==='P') continue;
      near(distance(o,p),+circle[3]);
    }
  }
  return points;
}
const rightAngles = {
  plRectangle:['ABC','CDA'], plHeight:['DHK','CKH'], plRhombus:['AOB'], plTrapezoid:['DHK','CKH'],
  plDiameter:['ACB'], plTangent:['OTP'], plTangents:['OAP','OBP']
};
function checkSquares(key,svg,points) {
  const expected = rightAngles[key]||[];
  const squares = [...svg.matchAll(/<g data-right-angle="true"><polyline points="([^"]+)"/g)];
  assert.equal(squares.length,expected.length);
  for (const [i,names] of expected.entries()) {
    const [a,o,b] = [...names].map(name=>points[name]);
    const [p,q,r] = squares[i][1].split(' ').map(item=>item.split(',').map(Number));
    near(angle(a,o,b),90);
    between(o,p,a);
    between(o,r,b);
    near(distance(o,p),distance(o,r));
    near(distance(o,p),distance(p,q));
    near(distance(o,r),distance(r,q));
    near(angle(p,q,r),90,0.03);
  }
}
function checkFigure(key,svg,args,answer) {
  assert.match(svg,/role="img" aria-label="[^"]+"/);
  assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script/);
  const pts = vertices(svg);
  checkSquares(key,svg,pts);
  const {A,B,C,D,E,F,H,K,M,N,O,P,T} = pts;
  const [a,b,c] = args;
  const len = distance;
  if (key==='plSum' || key==='plEqual' || key==='plBisect') near(angle(B,A,C),a);
  if (key==='plSum' || key==='plBisect') near(angle(A,B,C),b);
  if (key==='plSum' || key==='plRatio' || key==='plParallel') near(angle(A,C,B),answer);
  if (key==='plEqual') {
    near(len(A,B),len(A,C));
    near(angle(A,B,C),answer);
  }
  if (key==='plExterior') {
    between(B,C,D);
    near(angle(A,C,D),a);
    near(angle(B,A,C),b);
    near(angle(A,B,C),answer);
  }
  if (key==='plRatio') {
    near(angle(B,A,C)/a,angle(A,B,C)/b);
    near(angle(A,B,C)/b,angle(A,C,B)/c);
  }
  if (key==='plBisect') {
    between(B,D,C);
    near(angle(B,A,D),angle(D,A,C));
    near(angle(A,D,C),answer);
  }
  if (['plParallel','plInside','plSplit'].includes(key)) {
    between(A,D,B);
    between(A,E,C);
    near(angle(A,D,E),angle(A,B,C));
    if (key==='plParallel') {
      near(angle(A,D,E),a);
      near(angle(B,A,C),b);
    } else {
      const unit = len(A,D)/a;
      const expected = key==='plInside' ? [len(A,B),len(B,C),len(D,E)] : [len(D,B),len(A,E),len(E,C)];
      expected.forEach((v,i)=>near(v/unit,[b,c,answer][i]));
    }
  }
  if (['plSide','plPerimeter','plArea','plAreaSide'].includes(key)) {
    const k = len(D,E)/len(A,B);
    near(k,len(E,F)/len(B,C));
    near(k,len(F,D)/len(C,A));
    const areaRatio = triangleArea(D,E,F)/triangleArea(A,B,C);
    near(areaRatio,k*k);
    if (key==='plSide') {
      near(len(B,C)/len(A,B),c/a);
      near(len(E,F)*a/len(A,B),answer);
    }
    if (key==='plPerimeter') {
      near((len(A,B)+len(B,C)+len(C,A))*b/len(A,B),a);
      near((len(D,E)+len(E,F)+len(F,D))*b/len(A,B),answer);
    }
    if (key==='plArea') near(areaRatio*c,answer);
    if (key==='plAreaSide') {
      near(triangleArea(A,B,C)*(c/len(A,B))**2,a);
      near(areaRatio,b/a);
      near(k*c,answer);
    }
  }
  if (key==='plRectangle' || key==='plRhombus') {
    const unit = key==='plRectangle' ? len(A,B)/a : len(A,C)/a;
    near((key==='plRectangle'?len(B,C):len(B,D))/unit,b);
    near((key==='plRectangle'?len(A,C):len(A,B))/unit,answer);
  }
  if (key==='plHeight' || key==='plTrapezoid') {
    const unit = len(A,B)/a;
    between(A,H,B);
    between(A,K,B);
    near(len(C,D)/unit,b);
    near(len(A,D)/unit,c);
    near(len(B,C),len(A,D));
    near(len(H,K),len(C,D));
    if (key==='plHeight') near(len(D,H)/unit,answer);
    else near((triangleArea(A,B,C)+triangleArea(A,C,D))/unit**2,answer);
  }
  if (key==='plMidline') {
    between(A,M,D);
    between(B,N,C);
    near(len(A,M),len(M,D));
    near(len(B,N),len(N,C));
    near(len(C,D)*a/len(M,N),b);
    near(len(A,B)*a/len(M,N),answer);
  }
  if (key==='plParallelogram') {
    near(len(A,B),len(C,D));
    near(len(A,D),len(B,C));
    near(triangleArea(A,B,C),triangleArea(A,C,D),0.15);
  }
  if (key==='plInscribed') {
    near(angle(A,O,D),a);
    near(angle(D,O,B),b);
    near(angle(A,C,B),answer);
  }
  if (key==='plCentral') {
    near(angle(A,C,D),a);
    near(angle(D,C,B),b);
    near(angle(A,O,B),answer);
  }
  if (key==='plMajor') {
    near(angle(A,O,B),a);
    near(angle(A,C,B),answer);
  }
  if (key==='plDiameter') {
    between(A,O,B);
    near(len(A,C)*a/len(A,B),b);
    near(len(B,C)*a/len(A,B),answer);
  }
  if (key==='plTangent') {
    near(len(O,T)*a/len(O,P),b);
    near(len(P,T)*a/len(O,P),answer);
  }
  if (key==='plTangents') near(len(P,A),len(P,B));
}

test('№1 · на каждое из 24 условий приходится отдельный навык',()=>{
  assert.equal(new Set(Object.values(byLesson).flat()).size,24);
  assert.deepEqual(new Set(Object.keys(bank)),new Set(Object.values(byLesson).flat()));
});
for (const [id,keys] of Object.entries(byLesson)) {
  const lesson = lessons.find(l=>l.id===id);
  keys.forEach((key,i)=>{
    const source = lesson.tasks[i];
    test(`№1 · ${source.id} · ${key} · вычисления по условию, чертёж и диагностика`,()=>{
      const tasks = [0,1,2].map(bank[key]);
      assert.equal(new Set(tasks.map(q=>q.prompt)).size,3);
      assert.equal(new Set(tasks.map(q=>q.answer)).size,3);
      for (const q of tasks) {
        const args = q.prompt.match(/\d+/g).map(Number);
        const expected = fromText[key](...args);
        const wrong = expected.pop();
        near(q.mistake[0],wrong,1e-10);
        assert.notEqual(q.mistake[0],q.answer);
        assert.notEqual(q.answer,source.answer);
        assert.ok(matches(String(expected.at(-1)),q.answer));
        assert.equal(q.steps.length,expected.length);
        q.steps.forEach(([question,hint,value,feedback],j)=>{
          near(value,expected[j],1e-10);
          assert.ok(question && hint && feedback);
        });
        assert.equal(new Set(q.methods.map(([label])=>label)).size,3);
        assert.ok(q.methods.every(([label,reason])=>label && reason));
        assert.ok(q.solution.includes(String(q.answer)));
        checkFigure(key,q.figure,args,q.answer);
      }
    });
  });
}
