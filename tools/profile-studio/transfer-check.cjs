'use strict';
// Node 24+. node --test transfer-check.cjs

const {test} = require('node:test');
const assert = require('node:assert/strict');

const {transfer}=require('../../ege-profil/masterskaya/transfer.js');
const {checkAnswer}=require('../../assets/profile-workshops/workshop.js');
const cards = Object.values(transfer).flat();
const card = id => {
  const found = cards.find(t => t.code === 'К-' + id);
  assert.ok(found, 'Missing К-' + id);
  return found;
};
const expect = (id, value) => assert.equal(card(id).answer, String(value), 'К-' + id);
const close = (x,y) => assert.ok(Math.abs(x-y) < 1e-8, x + ' ≠ ' + y);

test('Four groups, no private worksheets, no duplicate codes, complete guidance', () => {
  const groups = {19:[46,93],18:[39,71],14:[72,48],17:[65,52]};
  assert.deepEqual(Object.keys(transfer), Object.keys(groups));
  assert.equal(new Set(cards.map(t => t.code)).size,8);
  for (const [n,ids] of Object.entries(groups))
    assert.deepEqual(transfer[n].map(t => t.code), ids.map(id => 'К-' + id));
  function text(s) {
    assert.equal(typeof s,'string');
    assert.ok(s.trim().length);
    assert.doesNotMatch(s, /<\/?[A-Za-z]|�/u);
  }
  for (const c of cards) {
    for (const k of ['code','label','answer','question','followup','followupAnswer']) text(c[k]);
    for (const k of ['problem','hints','solution','rubric']) c[k].forEach(text);
    assert.ok(c.problem.length >= 2);
    assert.equal(c.hints.length,2);
    assert.ok(c.solution.length >= 3 && c.solution.length <= 6);
    assert.equal(c.rubric.length,3);
    assert.ok(Object.keys(c.mistakes).length >= 2);
    Object.values(c.mistakes).forEach(text);
  }
});

test('The project parser accepts all keys and equivalent forms, diagnoses every authored mistake', () => {
  const alternatives = {39:'5 ≥ a ≥ 2',71:'8 >= a > 4'};
  for (const t of cards) {
    assert.equal(checkAnswer(t,t.answer)[0],true,t.code);
    for (const bad of ['', '1/0','нет','0','−1','1 + 1']) assert.equal(checkAnswer(t,bad)[0],false,t.code);
    for (const [bad,feedback] of Object.entries(t.mistakes))
      assert.deepEqual(checkAnswer(t,bad),[false,feedback],t.code + ' ' + bad);
    if (t.answer.includes(';')) {
      for (const letter of ['a','а']) {
        assert.equal(checkAnswer(t,letter + ' ∈ ' + t.answer)[0],true);
        assert.equal(checkAnswer(t,letter + ' = ' + t.answer)[0],false);
      }
      assert.equal(checkAnswer(t,alternatives[t.code.slice(2)])[0],true);
      const flips = {'(': '[','[':'(',')':']',']':')'};
      for (const index of [0,t.answer.length - 1]) {
        const s = [...t.answer];
        s[index] = flips[s[index]];
        assert.equal(checkAnswer(t,s.join(''))[0],false);
      }
    } else {
      const [n,d = 1] = t.answer.split('/').map(Number);
      assert.equal(checkAnswer(t,(n*3) + ' / ' + (d*3))[0],true);
    }
  }
});

// Exhaust all legal subsets by the original pair rules, independently of rows or cycles.
function enumerate(n, banned) {
  const clash = Array(n).fill(0);
  for (let i=0;i<n;i++) for (let j=0;j<i;j++)
    if (banned(j+1,i+1)) clash[i] |= 1 << j;
  let max = -1, winners = [];
  function visit(i,mask,count,sum) {
    if (i === n) {
      if (count > max) { max = count; winners = []; }
      if (count === max) winners.push({mask,sum});
      return;
    }
    visit(i+1,mask,count,sum);
    if (!(mask & clash[i])) visit(i+1,mask | (1 << i),count+1,sum+i+1);
  }
  visit(0,0,0,0);
  const common = Array.from({length:n},(_,i)=>i+1)
    .filter(x => winners.every(w => w.mask & (1 << (x-1))));
  return {max,winners,common};
}

test('К-46 — largest size first, then minimum sum, and impossibility of 160', () => {
  const {max,winners} = enumerate(20,(i,j) => j === 2*i);
  assert.equal(max,14);
  assert.equal(card(46).count.answer,String(max));
  const sums = winners.map(x=>x.sum).sort((a,b)=>a-b);
  assert.deepEqual(sums,[152,159,161,168]);
  expect(46,sums[0]);
});
test('К-93 — check wrap-around, all labelled optima, and those containing 1', () => {
  const {max,winners} = enumerate(21,(i,j) => j-i === 6 || 21+i-j === 6);
  assert.equal(max,9);
  assert.equal(card(93).count.answer,String(max));
  expect(93,winners.length);
  assert.equal(winners.filter(x => x.mask & 1).length,147);
});

// Solve |x² + bx + c| = d by discriminant instead of the printed square completion.
function roots(b,c,d) {
  return [d,-d].flatMap(y => {
    const delta = b*b - 4*(c-y);
    assert.ok(delta > 0);
    return [(-b - Math.sqrt(delta))/2,(-b + Math.sqrt(delta))/2];
  }).sort((x,y)=>x-y);
}
function belongs(key,x) {
  const [lo,hi] = key.slice(1,-1).split(';').map(Number);
  return (key[0] === '[' ? lo <= x : lo < x) && (key.at(-1) === ']' ? x <= hi : x < hi);
}
// For affine boundaries all root memberships are constant between successive events.
// Visit each event, each intervening interval and both outer regions.
function sweep(critical,allowed,check) {
  const events = [...new Set(critical)].sort((x,y)=>x-y);
  const probes = [events[0]-1,...events,events.at(-1)+1];
  events.slice(1).forEach((x,i) => probes.push((x+events[i])/2));
  probes.filter(allowed).forEach(check);
}
test('К-39 — two moving ends, all solutions for four and three roots', () => {
  const r = roots(-8,6,6);
  assert.deepEqual(r,[0,2,6,8]);
  sweep([0,...r.flatMap(x=>[x+5,(x-4)/2])],a=>0<a,a=>{
    const count = r.filter(x => a-5<=x && x<=2*a+4).length;
    assert.equal(count===4,belongs(card(39).answer,a));
    assert.equal(count===3,(1<=a && a<2) || (5<a && a<=7));
  });
});
test('К-71 — the pair changes at 6 and the closed variant has a gap', () => {
  const r = roots(-14,36,12).filter(t=>0<=t && t<=24);
  assert.deepEqual(r,[2,6,8,12]);
  sweep([0,12,...r.flatMap(t=>[t,t/2])],a=>0<a && a<=12,a=>{
    assert.equal(r.filter(t => a<=t && t<2*a).length===2,belongs(card(71).answer,a));
    assert.equal(r.filter(t => a<=t && t<=2*a).length===2,4<=a && a<=8 && a!==6);
  });
});

// Independent 3D checks. The normal component gives the sine with the plane.
const minus = (p,q) => p.map((v,i) => v-q[i]);
const dot = (p,q) => p.reduce((s,v,i) => s + v*q[i],0);
const norm2 = v => dot(v,v);
function sine2(v,normal) {
  return dot(v,normal)**2 / (norm2(v) * norm2(normal));
}
test('К-72 — two projections, area, and the one-sine counterexample', () => {
  const v = [8,6,24], w = [24,6,8];
  for (const u of [v,w]) {
    assert.equal(norm2(u),26**2);
    close(sine2(u,[0,1,0]),9/169);
  }
  close(sine2(v,[1,0,0]),16/169);
  expect(72,v[0]*v[1]);
  assert.equal(w[0]*w[1],144);
  const u = [26*12/13,26*5/13,0];
  assert.equal(26**2-norm2(u),0);
  assert.match(card(72).followupAnswer,/нулевой/);
  for (const input of ['Нет', 'НЕТ.', 'невозможно', 'нельзя', 'не существует']) {
    assert.deepEqual(checkAnswer(card(72),input),[false,card(72).mistakes['нет']]);
  }
});
test('К-48 — both top ends are off the plane, including the opposite-side variant', () => {
  const [n,d] = card(48).answer.split('/').map(Number);
  assert.ok(n>0 && d>0);
  const v = minus([12,13,13],[0,4,5]), w = minus([12,-13,13],[0,4,5]);
  close(sine2(v,[0,1,0]),(n/d)**2);
  close(sine2(w,[0,1,0]),17**2/497);
});

const det = ([x,y],[u,v]) => x*v-y*u;
const area = (a,b,o) => Math.abs(det(minus(a,o),minus(b,o)))/2;
function pieces([a,b,c,d]) {
  const ac = minus(c,a), bd = minus(d,b);
  const k = det(minus(b,a),bd)/det(ac,bd);
  assert.ok(k>0 && k<1);
  const o = a.map((v,i)=>v+k*ac[i]);
  close(det(minus(o,b),bd),0);
  assert.ok(dot(minus(o,b),minus(o,d))<0);
  return [area(a,b,o),area(b,c,o),area(c,d,o),area(d,a,o)].map(x=>{
    close(x,Math.round(x));
    return Math.round(x);
  });
}
test('К-65 — two orientations and a necessary bound on side areas', () => {
  for(const dx of [-6,0,1.5,5,9]) {
    const [a,b,c,d] = [[0,0],[dx,10],[dx+6,10],[9,0]];
    const first = pieces([a,b,c,d]), second = pieces([b,a,d,c]);
    assert.deepEqual(first,[18,12,18,27]);
    assert.deepEqual(second,[18,27,18,12]);
    expect(65,Math.max(first[1],first[3]));
  }
  assert.ok((75-2*19)**2 - 4*19**2 < 0);
});
test('К-52 — general quadrilateral and the alternative with parallel sides', () => {
  const points = [[-2,0],[0,12],[4,0],[0,-21]];
  const [a,b,c,d] = points;
  assert.deepEqual(pieces(points),[12,24,42,21]);
  expect(52,pieces(points)[2]);
  assert.notEqual(det(minus(a,b),minus(c,d)),0);
  assert.notEqual(det(minus(a,d),minus(b,c)),0);
  const alt = [a,b,c,[0,-24]];
  assert.equal(det(minus(a,b),minus(c,alt[3])),0);
  assert.deepEqual(pieces(alt),[12,24,48,24]);
  assert.equal(pieces(alt).reduce((sum,x)=>sum+x,0),108);
});

test('К-46 and К-93 — independent constructions in the alternative proofs', () => {
  const pairs=[[1,2],[4,8],[3,6],[5,10],[7,14],[9,18]];
  assert(pairs.every(([x,y])=>2*x===y));
  assert.equal(new Set(pairs.flat()).size,12);
  const singles=Array.from({length:20},(_,i)=>i+1).filter(i=>!pairs.flat().includes(i));
  assert.equal(singles.reduce((a,b)=>a+b),123);
  const chosen=[...singles,...pairs.map(x=>x[0])];
  assert.equal(chosen.length,14);assert.equal(chosen.reduce((a,b)=>a+b),152);
  assert(chosen.every(i=>!chosen.includes(2*i)));
  const all=new Map();
  for(let origin=0;origin<7;origin++)for(let gap=0;gap<3;gap++){
     let i=origin;const lights=[];
     for(let j=0;j<3;j++){lights.push(i);i=(i+2+(j===gap))%7;}
     assert.equal(i,origin);
     assert(lights.every(x=>!lights.includes((x+1)%7)));
     const k=lights.sort().join(',');
     all.set(k,(all.get(k)||0)+1);
  }
  assert.equal(all.size,7);assert([...all.values()].every(x=>x===3));
  assert.equal(all.size**3,Number(card(93).answer));
});
