'use strict';
// Node 24. Recheck the synthetic proofs using spatial coordinates and plane normals.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {checkAnswer} = require('../../assets/profile-workshops/workshop.js');
const dihedral = require('../../assets/profile-workshops/14-dihedral.js');
const distance = require('../../assets/profile-workshops/14-distance.js');
const section = require('../../assets/profile-workshops/14-section.js');
const skew = require('../../assets/profile-workshops/14-skew.js');

const minus = (a,b) => a.map((v,i) => v-b[i]);
const norm = v => Math.hypot(...v);
const dot = (a,b) => a.reduce((n,x,i) => n+x*b[i],0);
const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a];
const at = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);
const close = (x,y) => assert.ok(Math.abs(x-y) < 1e-8, x+' ≠ '+y);
const numeric = s => { const [p,q=1] = s.split('/'); return p/q; };

const lessons = [
  [dihedral,[1,2,2,0,1,0,2],['24/26','350,0']],
  [distance,[0,2,1,1,0,2,0],['180/34','6,5']],
  [section,[2,0,1,0,2,2,1,0],['72/2','27,0']],
  [skew,[1,1,2,0,2,1,0],['66/130','5,4']]
];

for (const [{lesson,diagram},choices,valid] of lessons) {
  test(lesson.title+' — workshop contract, exact answers and diagnostic messages', () => {
    const {guided:g} = lesson;
    assert.ok(lesson.signal && g.recall.length >= 3);
    assert.equal(g.critique.length,3);
    const questions = [lesson.experiment,...g.steps];
    assert.deepEqual(questions.map(q => q.correct),choices);
    for (const q of questions) {
      assert.ok(q.ask && q.options[q.correct] && q.hint);
      assert.equal(new Set(q.options).size,3);
      assert.equal(q.options.length,q.feedback.length);
      assert.equal(new Set(q.feedback).size,q.feedback.length);
      assert.ok(q.feedback.every(Boolean));
    }
    for (const [i,t] of [lesson.independent,lesson.transfer].entries()) {
      assert.ok(t.label && t.hints.length === 3 && t.checklist.length >= 3);
      assert.ok(t.problem[1].startsWith('а)') && t.problem[2].startsWith('б)'));
      assert.ok(t.solution[0].startsWith('а)') && t.solution.some(p => p.startsWith('б)')));
      for (const s of [t.answer,valid[i]]) assert.equal(checkAnswer(t,s)[0],true,s);
      for (const s of ['','1/0','-1','1;2','[1,2]']) assert.equal(checkAnswer(t,s)[0],false,s);
      for (const [s,message] of Object.entries(t.mistakes)) {
        assert.deepEqual(checkAnswer(t,s),[false,message]);
      }
    }
  });

  test(lesson.title+' — marks lie on projected rays and print solutions include the proof', () => {
    for (const stage of ['guided','independent','transfer']) {
      const blank = diagram(stage), solved = diagram(stage,true);
      assert.equal(blank,diagram(stage,false));
      assert.equal(solved,diagram(stage,Infinity));
      assert.notEqual(solved,blank);
      for (const s of [blank,solved]) {
        assert.match(s,/role="img"\s+aria-label="[^"]+"/);
        assert.doesNotMatch(s,/NaN|undefined|Infinity/);
        verifyCorners(s,lesson !== section.lesson || stage==='independent' || (s===solved && stage==='guided'));
      }
    }
  });
}

// A mark has three projected points p, q, r. Its fourth vertex p + r − q and
// the two ends of the mark must be on the actual rays, even in an oblique view.
function verifyCorners(svg,hasMarks) {
  const edges = [], marks = [];
  for (const [all,d] of svg.matchAll(/<path [^>]*?\bd="([ML0-9., -]+)"[^>]*>/g)) {
    const list = d.slice(1).split('L').map(s => s.split(',').map(Number));
    if (all.includes('data-right-angle')) marks.push(list);
    else for (let i=1;i<list.length;i++) edges.push([list[i-1],list[i]]);
  }
  assert.equal(Boolean(marks.length),hasMarks);
  const on = (point,a,b) => Math.abs(norm(minus(point,a))+norm(minus(point,b))-norm(minus(a,b))) < 1e-6;
  for (const mark of marks) {
    assert.equal(mark.length,3);
    const [p,q,r] = mark;
    const vertex = p.map((v,i) => v+r[i]-q[i]);
    assert.ok(Math.abs(cross([...minus(p,q),0],[...minus(r,q),0])[2]) > 5);
    for (const point of [p,r]) {
      assert.ok(edges.some(([a,b]) => on(vertex,a,b) && on(point,a,b)), 'detached mark '+mark);
    }
  }
}

test('The initial view separates the skew diagonals, including their endpoints', () => {
  const image = skew.diagram('guided');
  const diagonals = [...image.matchAll(/<path d="M([0-9.,]+)L([0-9.,]+)"[^>]*stroke-width="([0-9.]+)"/g)]
    .filter(m => Number(m[3]) >= 3)
    .map(([,a,b]) => [a,b].map(s => Number(s.split(',')[1])));
  assert.equal(diagonals.length,2);
  const [rear,front] = diagonals.sort((a,b) => Math.min(...a)-Math.min(...b));
  assert.ok(Math.min(...front)-Math.max(...rear) >= 12, 'CD₁ must not appear to pass through B₁');
});

test('Two normals recover the dihedral angle, including an external foot and the reverse problem', () => {
  const lesson = dihedral.lesson;
  for (const [stage,ab,ac,bc,sa,x] of [
    ['guided',13,15,14,9,5],['independent',13,20,11,5,-5],['transfer',17,25,28,20,8]
  ]) {
    const A = [x,Math.sqrt(ab**2-x**2),0], S = [x,A[1],sa];
    const B = [0,0,0], C = [bc,0,0], H = [x,0,0];
    close(norm(minus(A,C)),ac);
    close(dot(minus(A,H),C),0);
    close(dot(minus(S,H),C),0);
    const u = cross(A,C), v = cross(S,C);
    const cos = Math.abs(dot(u,v))/(norm(u)*norm(v));
    const sin = norm(cross(u,v))/(norm(u)*norm(v));
    if (stage === 'guided') {
      close(sin,3/5);
      assert.equal(dihedral.diagram(stage,1),dihedral.diagram(stage));
      assert.equal(dihedral.diagram(stage,2),dihedral.diagram(stage,true));
    } else if (stage === 'independent') {
      assert.ok(dot(minus(H,B),C) < 0);
      close(cos,numeric(lesson.independent.answer));
      assert.match(dihedral.diagram(stage,true),/H за B/);
    } else {
      close(sin/cos,4/3);
      close(norm(minus(H,B))/norm(minus(H,C)),2/5);
      close(norm(v)/2,numeric(lesson.transfer.answer));
    }
    if (stage !== 'guided') assert.doesNotMatch(dihedral.diagram(stage),/H/);
    assert.match(dihedral.diagram(stage,true),/data-right-angle="SH[BC]"/);
  }
});

test('Distances to inclined planes use both in-plane directions, including the two inverse images', () => {
  const lesson = distance.lesson;
  for (const [stage,w,d,h] of [['guided',9,8,12],['independent',15,12,8],['transfer',5,8,12]]) {
    // All three planes pass through the origin, the receding edge and the far upper vertex.
    const n = cross([0,d,0],[w,d,h]);
    const signed = p => dot(n,p)/norm(n);
    const projected = p => p.map((v,i) => v-signed(p)*n[i]/norm(n));
    const foot = p => {
      const H = projected(p);
      close(signed(H),0);
      close(H[1],0);
      close(H[0]/w,H[2]/h);
      assert.ok(H[0]>0 && H[0]<w);
      return norm(minus(p,H));
    };
    if (stage === 'guided') {
      close(foot([w,0,0]),36/5);
      assert.doesNotMatch(distance.diagram(stage,2),/data-right-angle="DH/);
      assert.equal(distance.diagram(stage,3),distance.diagram(stage,true));
    } else if (stage === 'independent') {
      close(foot([w,0,2]),numeric(lesson.independent.answer));
      assert.doesNotMatch(distance.diagram(stage),/H|ℓ/);
    } else {
      const D = [w,0,0], U = [0,0,h];
      close(signed(D),60/13);
      close(signed(U),-60/13);
      // The signed distance varies affinely and strictly on the diagonal.
      const ts = [30/13,-30/13].map(y => (y-signed(D))/(signed(U)-signed(D)));
      assert.ok(0<ts[0] && ts[0]<ts[1] && ts[1]<1);
      const points = ts.map(t => at(D,U,t));
      for (const p of points) close(foot(p),30/13);
      close(norm(minus(...points)),numeric(lesson.transfer.answer));
      assert.doesNotMatch(distance.diagram(stage),/>[MNO]<|перпендикулярами/);
    }
  }
});

test('Four traces produce the section, the unique square and the greatest oblique area', () => {
  const {lesson,diagram} = section;
  for (const [stage,ad,bc,angle] of [
    ['guided',9,12,Math.PI/2],['independent',10,15,Math.PI/2],['transfer',12,18,Math.PI/6]
  ]) {
    const x = stage === 'independent' ? 0 : -ad/2;
    const B = [-bc*Math.cos(angle)/2,-bc*Math.sin(angle)/2,0], C = B.map(v=>-v);
    const A = [x,0,10], D = [x+ad,0,10];
    if (stage === 'guided') {
      for (const p of [A,D]) close(norm(minus(p,B)),norm(minus(p,C)));
      assert.doesNotMatch(diagram(stage,3),/data-right-angle/);
      assert.match(diagram(stage,4),/data-right-angle="AHB"/);
      assert.doesNotMatch(diagram(stage,4),/data-right-angle="NMQ"/);
      assert.equal(diagram(stage,5),diagram(stage,true));
    } else {
      assert.doesNotMatch(diagram(stage),/>[NPQ]<|MNPQ/);
      assert.match(diagram(stage),/произвольная внутренняя точка/);
      const m = s => /<circle cx="([^"]+)" cy="([^"]+)"/.exec(s).slice(1);
      assert.notDeepEqual(m(diagram(stage)),m(diagram(stage,true)));
      if (stage === 'independent') {
        close(dot(minus(A,D),minus(A,B)),0);
        close(dot(minus(A,D),minus(A,C)),0);
      }
    }
    const normal = cross(minus(D,A),minus(C,B));
    const squares = [];
    for (let i=1;i<120;i++) {
      const t = i/120;
      const M = at(A,B,t);
      // Intersect lines with the plane via signed heights, without using the similarity ratios.
      function intersection(p,q) {
        const k = dot(normal,minus(M,p))/dot(normal,minus(q,p));
        assert.ok(0<k && k<1);
        return at(p,q,k);
      }
      const N = intersection(A,C), P = intersection(D,C), Q = intersection(D,B);
      const u = minus(N,M), v = minus(Q,M);
      close(norm(minus(u,minus(P,Q))),0);
      close(norm(minus(v,minus(P,N))),0);
      const area = norm(cross(u,v));
      if (stage === 'guided' && i===40) close(area,24);
      if (Math.abs(dot(u,v))<1e-8 && Math.abs(norm(u)-norm(v))<1e-8) squares.push([t,area]);
      if (stage === 'transfer') {
        const max = numeric(lesson.transfer.answer);
        close(max-area,108*(t-.5)**2);
      }
    }
    if (stage === 'independent') {
      assert.equal(squares.length,1);
      close(squares[0][0],2/5);
      close(squares[0][1],numeric(lesson.independent.answer));
    }
  }
});

test('Skew lines — check the common perpendicular, acute angles and unique orthogonal direction', () => {
  const {lesson,diagram} = skew;
  for (const [stage,w,d,h,am,cn] of [
    ['guided',8,7,6,6,6],['independent',12,7,10,5,9],['transfer',12,8,18,9,16]
  ]) {
    const guide = stage==='guided';
    const first = guide ? [[0,0,0],[w,0,h]] : [[0,0,am],[w,0,0]];
    const second = guide ? [[w,d,0],[0,d,h]] : [[0,d,0],[w,d,cn]];
    const u = minus(first[1],first[0]), v = minus(second[1],second[0]);
    const n = cross(u,v);
    assert.ok(Math.abs(dot(n,minus(first[0],second[0])))>1e-8);
    const cos = Math.abs(dot(u,v))/(norm(u)*norm(v));
    const t = guide ? .5 : am/(am+cn);
    const P = at(...first,t), Q = at(...second,t);
    const PQ = minus(Q,P);
    close(dot(u,PQ),0);
    close(dot(v,PQ),0);
    close(norm(PQ),d);
    assert.equal(diagram(stage,true).match(/data-right-angle="/g).length,stage==='transfer' ? 4 : 3);
    if (guide) {
      close(cos,7/25);
      assert.equal(diagram(stage,1),diagram(stage));
      assert.notEqual(diagram(stage,2),diagram(stage));
      assert.doesNotMatch(diagram(stage,3),/data-right-angle="APQ"/);
      assert.match(diagram(stage,4),/data-right-angle="APQ"/);
    } else {
      assert.doesNotMatch(diagram(stage),/>[EPQ]<|перенесён|общий перпендикуляр/);
      if (stage === 'independent') {
        close(norm(minus(P,first[0]))/norm(minus(P,first[1])),5/9);
        close(cos,numeric(lesson.independent.answer));
      } else {
        assert.doesNotMatch(diagram(stage),/>N<|CN|DN/);
        // The dot product is affine and strictly decreasing as N traverses the edge.
        close(cos,0);
        assert.ok(dot(u,[w,0,0])>0 && dot(u,[w,0,h])<0);
        close(norm(minus(P,first[0])),numeric(lesson.transfer.answer));
      }
    }
  }
});

test('Every continuation points to a specific existing problem', () => {
  const bank = require('../../ege-profil/part-two/content-geometry.js').flatMap(unit => unit.tasks);
  const space = ['challenges','bank-23'].map(name =>
    fs.readFileSync(path.resolve(__dirname,'../../ege-profil/space-methods/'+name+'.js'),'utf8')).join('\n');
  const course = [...require('../../ege-profil/atanasyan-10-11/lessons-a.js'),
    ...require('../../ege-profil/atanasyan-10-11/lessons-b.js')];
  for (const [{lesson}] of lessons) {
    assert.equal(new Set(lesson.links.map(l => l.href)).size,2);
    for (const {href,label} of lesson.links) {
      const {pathname:base,hash:fragment,searchParams} = new URL(href,'https://geometry.test');
      const hash = fragment.slice(1);
      assert.ok(label);
      if (base === '/ege-profil/atanasyan-10-11/lesson.html') {
        assert.ok(course.find(t => t.id === searchParams.get('lesson'))?.steps.length,href);
      } else if (base === '/ege-profil/part-two/') {
        const id = /^task\/(.+)\/guided$/.exec(hash)?.[1];
        assert.ok(bank.find(t => t.id === id)?.steps.length,href);
      } else {
        assert.equal(base,'/ege-profil/space-methods/');
        assert.ok(space.includes("id:'"+hash+"'"),href);
      }
    }
  }
});
