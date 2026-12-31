'use strict';
// Node 24+. Run with node --test proofs-check.cjs; override PROOFS_PATH if the data lives elsewhere.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { proofs } = require(process.env.PROOFS_PATH ? path.resolve(process.env.PROOFS_PATH) : '../../ege-profil/masterskaya/proofs.js');
const { challenges } = require('../../ege-profil/masterskaya/counterexamples.js');
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, String(x) + ' ≠ ' + y);

test('12 independent fragments, a unique choice with feedback, and a separate second problem', () => {
  const keys = { 19: [1, 2, 0], 18: [0, 1, 2], 14: [2, 0, 1], 17: [2, 1, 0] };
  const titles = new Set();
  assert.deepEqual(Object.keys(proofs), Object.keys(keys));
  function text(value) {
    assert.equal(typeof value, 'string');
    assert.ok(value.trim().length > 0);
    assert.doesNotMatch(value, /<\/?[A-Za-z]|[КK]-(?:31|57|26|84)\b|�/u);
  }
  for (const [topic, group] of Object.entries(proofs)) {
    assert.equal(group.length, 3);
    group.forEach((p, i) => {
      for (const key of ['title','problem','claim','question','explanation','extension','extensionAnswer']) text(p[key]);
      titles.add(p.title);
      assert.equal(p.choices.length, 3);
      assert.equal(new Set(p.choices.map(c => c.text)).size, 3);
      p.choices.forEach((c, j) => {
        text(c.text);
        text(c.feedback);
        assert.equal(c.correct, keys[topic][i] === j);
      });
    });
  }
  assert.equal(titles.size, 12);
});

// Enumerate subsets independently of the chain argument used in the lessons.
const range = (a,b) => Array.from({length: b-a+1},(_,i) => i+a);
const canAdd = (set,x,bad) => set.every(y => !bad(x,y));
const ok = (set,bad) => set.every((x,i) => canAdd(set.slice(0,i),x,bad));
const gap = g => (a,b) => Math.abs(a-b) === g;
const sums = (...forbidden) => (a,b) => forbidden.includes(a+b);
function largest(n,bad,omit=null) {
  const chosen = [];
  let best = [[]];
  let visited = 0;
  function search(k) {
    if (k > n) {
      visited++;
      if (chosen.length > best[0].length) best = [chosen.slice()];
      else if (chosen.length === best[0].length) best.push(chosen.slice());
      return;
    }
    search(k+1);
    if (k !== omit && canAdd(chosen,k,bad)) {
      chosen.push(k);
      search(k+1);
      chosen.pop();
    }
  }
  search(1);
  return { best, visited };
}

test('19 · two examples with 1, a third without it, and an unavoidable 3', () => {
  const { best, visited } = largest(20, gap(6));
  assert.equal(visited, 40000);
  assert.equal(best.length, 9);
  assert.equal(best[0].length, 12);
  assert.deepEqual(best[0].filter(x => best.every(s => s.includes(x))), [3,4,5,6,15,16,17,18]);
  const A = [...range(1,6), ...range(13,18)];
  const B = [...range(1,6), ...range(14,19)];
  const C = [...range(2,7), ...range(14,19)];
  for (const s of [A,B,C]) assert.ok(best.some(t => t.join() === s.join()));
  assert.deepEqual([A,B,C].map(s => s.includes(1)),[true,true,false]);
  assert.ok(!ok([3,9], gap(6)) && !ok([9,15], gap(6)) && ok([3,15], gap(6)));
  assert.doesNotMatch(proofs[19][0].choices[1].feedback,/^Да[., ]/u);
  const withoutThree=largest(20,gap(6),3);
  assert.equal(withoutThree.best[0].length,11);
  assert.match(proofs[19][0].extensionAnswer, /3 и 15/);
});

test('19 · the same ten numbers survive the extra ban on 25', () => {
  const sample = range(1,18).filter(x => [1,2].includes(x%4));
  assert.equal(sample.length,10);
  assert.ok(proofs[19][1].explanation.includes(sample.join(', ')));
  for (const bad of [sums(17),sums(17,21),sums(17,21,25)]) {
    const { best } = largest(18,bad);
    assert.equal(best[0].length,10);
    assert.ok(ok(sample,bad));
  }
  assert.deepEqual(Array.from(new Set([1+1,1+2,2+2].map(x => x%4))),[2,3,0]);
});

test('19 · forbidding 35 instead of 25 removes every ten-element set', () => {
  const before=largest(18,sums(17,21)).best;
  assert.ok(before.every(set=>set.includes(17) && set.includes(18)));
  const bad=sums(17,21,35), after=largest(18,bad).best;
  assert.equal(after[0].length,9);
  const example=[1,2,5,6,9,10,13,14,17];
  assert.ok(ok(example,bad));
  assert.ok(after.some(set=>set.join()===example.join()));
  assert.match(proofs[19][1].extension,/25.*35/);
  assert.match(proofs[19][1].extensionAnswer,/первой игре 10.*второй игре 9/);
});

test('19 · a maximal triple, a maximum sextet, no set of seven', () => {
  const triple = [4,5,6];
  const bad = gap(3);
  assert.ok(ok(triple,bad));
  for (const k of [1,2,3,7,8,9]) assert.equal(canAdd(triple,k,bad),false);
  assert.deepEqual(largest(9,bad).best, [[1,2,3,7,8,9]]);
  assert.match(proofs[19][2].explanation, /1, 2, 3, 7, 8, 9/);
  assert.match(proofs[19][2].extensionAnswer,/единственный/);
  assert.doesNotMatch(proofs[19][2].extension,/«нет»|единствен|тройк/);
});

// Direct roots of x² + bx + c = 0. The set merges a double root.
function roots(b,c) {
  const d = b*b - 4*c;
  return d < 0 ? [] : [...new Set([(-b-Math.sqrt(d))/2, (-b+Math.sqrt(d))/2])];
}
function absRoots(b,c,a) {
  if (a < 0) return [];
  return [...new Set([...roots(b,c-a),...roots(b,c+a)])].sort((x,y) => x-y);
}
test('18 · the closed interval and its half-open counterpart differ only at a = 5', () => {
  for (const a of [-1,0,0.999,1,1.001,1.5,2,2.001,3,4.999,5,5.001,6]) {
    const values = roots(-6,10-a);
    const n = upper => values.filter(x => 1 <= x && x <= upper).length;
    assert.equal(n(4),a < 1 || a > 5 ? 0 : a === 1 || a > 2 ? 1 : 2);
    assert.equal(n(5),a < 1 || a > 5 ? 0 : a === 1 ? 1 : 2);
    const halfOpen=values.filter(x=>1<=x && x<5);
    assert.equal(halfOpen.length===1,a===1 || a===5);
    assert.equal(n(5)-halfOpen.length,a===5 ? 1 : 0);
    if (a===5) assert.deepEqual(halfOpen,[1]);
  }
  assert.match(proofs[18][0].explanation,/a = 1 или 2 < a ≤ 5/);
  assert.match(proofs[18][0].extensionAnswer,/\[1; 5\].*a = 1.*\[1; 5\).*a = 5/);
});

test('18 · an incorrect second root preserves the interval for three roots', () => {
  const real = absRoots(-8,11,4);
  const fake = [1,2,5,7];
  assert.deepEqual(real, [1,3,5,7]);
  assert.match(proofs[18][1].explanation,/1, 3, 5, 7/);
  for (const a of range(1,80).map(k => k/10)) {
    const count = list => list.filter(x => x >= 0 && x < a).length;
    const n = count(real);
    const m = count(fake);
    assert.equal(n === 3,5 < a && a <= 7);
    assert.equal(m === 3,n === 3);
    assert.equal(n === 2,3 < a && a <= 5);
    assert.equal(m === 2,2 < a && a <= 5);
    assert.equal(m - n,2 < a && a <= 3 ? 1 : 0);
  }
  assert.match(proofs[18][1].extensionAnswer,/2 < a ≤ 5.*3 < a ≤ 5.*2 < a ≤ 3/);
});

test('18 · two roots on [1,5], three on [0,5], four on the line', () => {
  const all = absRoots(-6,5,3);
  assert.equal(all.length,4);
  assert.deepEqual(all.filter(x => x>=1 && x<=5),[2,4]);
  assert.ok(0 < all[0] && all[0] < 1 && all[3] > 5);
  assert.deepEqual(all.filter(x=>x>=0 && x<=5),[all[0],2,4]);
  near(all[0],3-Math.sqrt(7));
  near(all[3],3+Math.sqrt(7));
  for (const x of all) near(Math.abs(x*x-6*x+5),3);
  assert.match(proofs[18][2].extensionAnswer,/\[0; 5\] три корня.*четыре корня/);
});

const sub = (u,v) => u.map((x,i) => x-v[i]);
const dot = (u,v) => u.reduce((sum,x,i) => sum+x*v[i],0);
const norm = u => Math.hypot(...u);
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
const scale = (u,k) => u.map(x => x*k);
function box(a,b,h) {
  return {
    A:[0,0,0], B:[a,0,0], C:[a,b,0], D:[0,b,0],
    A1:[0,0,h], B1:[a,0,h], C1:[a,b,h], D1:[0,b,h]
  };
}
function plane(X,Y,Z) {
  const normal = cross(sub(Y,X),sub(Z,X));
  const signed = P => dot(normal,sub(P,X))/norm(normal);
  return {
    foot: P => sub(P,scale(normal,signed(P)/norm(normal))),
    sine: (A,B) => Math.abs(signed(A)-signed(B))/norm(sub(A,B))
  };
}
test('14 · changing a face changes which endpoint stays put', () => {
  for (const d of [[4,3,12],[2,3,5],[3,3,3]]) {
    const {A,B,C,A1,B1,C1} = box(...d);
    const front = plane(A,B,B1), side = plane(B,C,C1);
    assert.deepEqual(front.foot(A),A);
    assert.deepEqual(front.foot(C1),B1);
    assert.deepEqual(side.foot(A),B);
    assert.deepEqual(side.foot(C1),C1);
    assert.equal(dot(sub(B1,A1),sub(B1,B)),0);
    assert.deepEqual(front.foot(B),B); // BB₁ is perpendicular to B₁A₁ but lies inside that plane.
  }
  assert.match(proofs[14][0].extensionAnswer,/Проекция — BC₁/);
});

test('14 · swapping base sides preserves height but changes an unproved proportion', () => {
  for (const [a,b,prediction] of [[9,12,20],[12,9,11.25]]) {
    const {A,B,C,C1} = box(a,b,20);
    near(plane(A,B,C).sine(A,C1),4/5);
    near(norm(sub(C,A)),15);
    near(norm(sub(C,A))*b/a,prediction);
    near(norm(sub(C1,C)),20);
    // The vertex corresponding to angle C₁AC switches from A to C.
    const top=norm(sub(C1,A)), ac=norm(sub(C,A));
    const [first,last]=a<b?[A,C]:[C,A];
    near(norm(sub(first,B))/ac,ac/top);
    near(norm(sub(B,last))/norm(sub(C1,C)),ac/top);
  }
  assert.match(proofs[14][1].extensionAnswer,/11,25.*△CBA ∼ △ACC₁.*CC₁ = .* = 20/);
});

test('14 · three planes and the same body diagonal', () => {
  const {A,B,C,D,B1,C1,D1} = box(6,2,3);
  near(norm(sub(C1,A)),7);
  near(plane(A,B,C).sine(A,C1),3/7);
  near(plane(A,B,B1).sine(A,C1),2/7);
  near(plane(A,D,D1).sine(A,C1),6/7);
  near(norm(sub(plane(A,D,D1).foot(C1),C1)),6);
  assert.match(proofs[14][2].extensionAnswer,/от C₁ до плоскости/);
  assert.match(proofs[14][2].extensionAnswer,/6\/7/);
});

const det = ([x,y],[u,v]) => x*v-y*u;
const area = (P,Q,R) => Math.abs(det(sub(Q,P),sub(R,P)))/2;
function meet(P,Q,R,S) {
  const u = sub(Q,P), v = sub(S,R);
  const t = det(sub(R,P),v)/det(u,v);
  assert.ok(Number.isFinite(t));
  return P.map((x,i) => x+u[i]*t);
}

test('Р-04 · a special trapezoid with similar side and base triangles, in the right order', () => {
  const card=challenges['17/1'];
  assert.equal(card.code,'Р-04');
  assert.match(proofs[17][0].problem,/MN\/BC = 1\/3/);
  for(const point of ['O(0, 0)','M(√3, 0)','N(0, 1)','C(−3√3, 0)','B(0, −3)'])
    assert.ok(card.question.includes(point),point);
  const r=Math.sqrt(3), M=[r,0], N=[0,1], C=[-3*r,0], B=[0,-3];
  const O=meet(M,C,N,B);
  near(norm(O),0);
  assert.ok(dot(sub(M,O),sub(C,O))<0 && dot(sub(N,O),sub(B,O))<0);
  near(det(sub(N,M),sub(B,C)),0);
  assert.ok(Math.abs(det(sub(M,B),sub(N,C)))>0);
  near(norm(sub(M,N))/norm(sub(B,C)),1/3);
  near(dot(sub(M,O),sub(N,O)),0);
  // All three corresponding sides, including the common leg in two different roles.
  for(const [p,q,u,v] of [[M,N,B,M],[N,O,M,O],[O,M,O,B]])
    near(norm(sub(p,q))/norm(sub(u,v)),1/r);
  assert.match(card.answer.join(' '),/△MNO ∼ △BMO/);
  near(area(M,N,O)/area(C,B,O),1/9);
  near(area(M,N,O)/area(M,B,O),1/3);
  // Read the drawn quadrilateral. SVG measures y downwards and rounds to 0.001.
  const outline=card.picture.match(/<path d="M([\d. ]+L[\d. ]+)Z M/);
  assert.ok(outline);
  const xy=outline[1].match(/[\d.]+/g).map(Number);
  assert.equal(xy.length,8);
  const unit=xy[1]-xy[3];
  assert.ok(unit>0);
  [M,N,C,B].forEach(([x,y],i)=>{
    assert.ok(Math.abs(xy[2*i]-xy[2]-x*unit)<0.001);
    assert.ok(Math.abs(xy[2*i+1]-xy[1]+y*unit)<0.001);
  });
  // Keep MN parallel to BC and shift MN by its own vector. The area ratio
  // survives, but even a different pairing cannot make the triangles similar.
  const add=(p,v)=>p.map((x,i)=>x+v[i]);
  const U=add(M,sub(N,M)), V=add(N,sub(N,M)), T=meet(U,C,V,B);
  near(area(U,V,T)/area(U,B,T),1/3);
  const shape=(a,b,c)=>{
    const edges=[norm(sub(a,b)),norm(sub(b,c)),norm(sub(c,a))].sort((x,y)=>x-y);
    return edges[0]/edges[2];
  };
  assert.ok(Math.abs(shape(U,V,T)-shape(U,B,T))>1e-6);
});

test('Р-06 · changing sine swaps the matching legs, then destroys similarity', () => {
  const card=challenges['14/2'];
  assert.equal(card.code,'Р-06');
  for(const task of [proofs[14][1].problem,card.question])
    assert.match(task,/AB = 9 и BC = 12/);
  const {A,B,C}=box(9,12,1);
  const ac=norm(sub(A,C)), ab=norm(sub(A,B)), bc=norm(sub(B,C));
  const cases=[[4,5,20,true,false],[3,5,45/4,false,true],[5,13,25/4,false,false]];
  for(const [p,q,h,same,swapped] of cases) {
    const {C1}=box(9,12,h);
    near(plane(A,B,C).sine(A,C1),p/q);
    near(norm(sub(C1,A))**2,ac**2+h**2);
    // Two possible correspondences between the legs of right triangles.
    assert.equal(ab*h===bc*ac,same);
    assert.equal(ab*ac===bc*h,swapped);
    assert.ok(card.question.includes(p+'/'+q));
    assert.ok(card.picture.includes('sin α = '+p+'/'+q+', h = '+String(h).replace('.',',')));
  }
  assert.match(card.answer.join(' '),/AC соответствует (?:уже )?BC/);
  // The three oblique lines in the SVG must depict the stated sines, at one scale.
  const rays=[...card.picture.matchAll(/<path d="M([\d.]+) ([\d.]+) L([\d.]+) ([\d.]+)"/g)];
  assert.equal(rays.length,cases.length);
  for(const [i,[,x,y,u,v]] of rays.entries()) {
    const [p,q,h]=cases[i];
    assert.deepEqual([x,y,u],rays[0].slice(1,4));
    near((y-v)/Math.hypot(u-x,y-v),p/q);
    near((y-v)/(u-x),h/ac);
  }
});

test('17 · common heights versus similar triangles for four different shifts', () => {
  for (const k of [-4,0,5,11]) {
    const B=[0,0], C=[15,0], M=[k,8], N=[k+5,8], O=meet(M,C,N,B);
    const u=area(M,N,O), v=area(C,B,O), x=area(M,B,O), y=area(N,C,O);
    near(u/v,1/9);
    near(u/x,1/3);
    near(v,45);
    near(x,15);
    near(y,15);
    near(u+x+v+y,80);
  }
  assert.match(proofs[17][0].extensionAnswer,/= 80/);
});

test('17 · O bisects PQ but neither leg is bisected, with or without symmetry', () => {
  const B=[0,0], C=[24,0];
  for(const shift of [0,8]){
    const M=[shift,4], N=[shift+8,4];
    const O=meet(M,C,N,B), T=[O[0]+1,O[1]];
    const P=meet(M,B,O,T), Q=meet(N,C,O,T);
    assert.equal(norm(sub(M,B))===norm(sub(N,C)),shift===8);
    assert.deepEqual([P,O,Q],shift===8?[[6,3],[12,3],[18,3]]:[[0,3],[6,3],[12,3]]);
    near(norm(sub(Q,P)),12);
    near(norm(sub(O,P)),norm(sub(Q,O)));
    near(norm(sub(M,P))/norm(sub(P,B)),1/3);
    near(norm(sub(N,Q))/norm(sub(Q,C)),1/3);
  }
  const {extension,extensionAnswer}=proofs[17][1];
  assert.doesNotMatch(extension,/координат|1\/3|12/);
  assert.match(extensionAnswer,/MP\/PB = NQ\/QC = 1\/3.*PQ = 12/);
  for(const p of ['B(0, 0)','C(24, 0)','M(8, 4)','N(16, 4)','O(12, 3)','P(6, 3)','Q(18, 3)'])
    assert.ok(extensionAnswer.includes(p),p);
});

test('17 · equal areas do not force the second pair of sides to be parallel', () => {
  const M=[0,0],N=[0,3],C=[6,3],B=[3,0],V=[M,N,C,B];
  assert.ok(V.every((p,i)=>det(sub(V[(i+1)%4],p),sub(V[(i+2)%4],p))<0));
  const O=meet(M,C,N,B);
  assert.deepEqual(O,[2,1]);
  assert.equal(area(M,N,O),3);
  assert.equal(area(B,C,O),3);
  assert.equal(det(sub(N,C),sub(M,B)),0);
  assert.notEqual(det(sub(M,N),sub(B,C)),0);
  for(const p of ['M(0, 0)','N(0, 3)','C(6, 3)','B(3, 0)','O(2, 1)'])
    assert.ok(proofs[17][2].extensionAnswer.includes(p),p);
});

test('17 · both converse statements on convex quadrilaterals, including non-parallel cases', () => {
  let count = 0;
  const equal = (x,y) => Math.abs(x-y)<1e-9;
  for (const s of [-2,0,1,2]) for (const n of [2,3,4,5,6]) for (const h of [2,3,4]) {
    const M=[s,3],N=[n,h],C=[5,0],B=[0,0], V=[M,N,C,B];
    if (!V.every((X,i) => det(sub(V[(i+1)%4],X),sub(V[(i+2)%4],X)) < 0)) continue;
    const O=meet(M,C,N,B);
    assert.equal(equal(area(M,B,O),area(N,C,O)),det(sub(N,M),sub(C,B)) === 0);
    assert.equal(equal(area(M,N,O),area(B,C,O)),det(sub(B,M),sub(C,N)) === 0);
    count++;
  }
  assert.ok(count >= 40);
  assert.match(proofs[17][2].extensionAnswer,/NC ∥ MB/);
});
