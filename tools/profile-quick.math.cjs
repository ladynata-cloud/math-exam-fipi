'use strict';
// Recompute the results from the givens before exercising the UI's answer checker.
const test = require('node:test');
const assert = require('node:assert/strict');
const {quick, quickDiagram, checkCards, mountGeometry} = require('../assets/profile-workshops/quick-data.js');
const {checkAnswer} = require('../assets/profile-workshops/workshop.js');

test('№19 · all 256 sets, all maxima and their exact intersection', () => {
  const nums = Array.from({length:8}, (_,i) => i+1);
  const all = Array.from({length:256}, (_,mask) => nums.filter(k => mask & (1 << (k-1))));
  const valid = all.filter(ns => !ns.some(v => ns.includes(v+3)));
  const best = Math.max(...valid.map(a => a.length));
  const winners = valid.filter(a => a.length === best);
  const forced = nums.filter(v => winners.every(a => a.includes(v)));
  assert.equal(String(best), quick[19].step.answer);
  assert.deepEqual(winners, [[1,2,3,7,8], [1,2,6,7,8]]);
  assert.deepEqual(nums, quick[19].choices);
  assert.deepEqual(forced, quick[19].required);
  assert.deepEqual(all.filter(s => checkCards(s)[0]), [forced]);
  assert.ok(checkCards(new Set([7,8,1,2]))[0]);
  assert.ok(!checkCards([],true)[0] && !checkCards(forced,true)[0]);
  assert.notEqual(checkCards([],true)[1], checkCards([])[1]);
  assert.match(checkCards([2,5])[1], /разность/);
  assert.match(checkCards([4])[1], /заменить/);
  assert.match(checkCards(winners[1])[1], /6 на 3/);
  assert.match(checkCards([1,2])[1], /неотмеченного/);
});

test('№18 · check the endpoints and one sample on every interval of constant count', () => {
  const xs = [1,2,6,7], bounds = [0,...xs,8];
  const count = a => xs.filter(x => x>a && x<=8).length;
  assert.equal(String(count(2)), quick[18].step.answer);
  assert.deepEqual(bounds.slice(0,-1).map(count), [4,3,2,1,0]);
  assert.deepEqual(bounds.slice(0,-1).map((a,i) => count((a+bounds[i+1])/2)), [4,3,2,1,0]);
  const i = bounds.findIndex(a => count(a)===2);
  assert.equal('['+bounds[i]+';'+bounds[i+1]+')', quick[18].answer);
  for (const v of ['[2; 6)', 'а ∈ [2;6)', '2≤а<6', '2 <= a < 6', '6>a>=2'])
    assert.ok(checkAnswer(quick[18],v)[0], v);
  for (const v of ['[2;6]', '(2;6)', '(2;6]', '2<a≤6', '[6;2)', '2≤x<6', '6>a>2'])
    assert.equal(checkAnswer(quick[18],v)[0], false, v);
});

const minus = (x,y) => x.map((v,i) => v-y[i]);
const dot = (a,b) => a.reduce((v,x,i) => v+x*b[i],0);
const norm = a => Math.hypot(...a);
const near = (x,y) => assert.ok(Math.abs(x-y)<1e-9, x+' vs '+y);

test('№14 · project the diagonal onto x = 8 by its normal component', () => {
  const A=[0,0,0], B=[8,0,0], C=[8,9,0], B1=[8,0,12], C1=[8,9,12];
  const d=minus(C1,A), n=[1,0,0];
  assert.equal(dot(n,minus(C,B)),0);
  assert.equal(dot(n,minus(B1,B)),0);
  const normal = n.map(v => v*dot(d,n));
  assert.deepEqual(normal, minus(B,A));
  assert.deepEqual(minus(d,normal), minus(C1,B));
  assert.equal(String(norm(minus(d,normal))), quick[14].step.answer);
  assert.equal(norm(normal)+'/'+norm(d), quick[14].answer);
  for (const v of ['8/17', '16/34', '8 ⁄ 17']) assert.ok(checkAnswer(quick[14],v)[0],v);
  assert.equal(checkAnswer(quick[14],'0,47')[0], false);
});

test('№17 · intersect diagonals and compute determinants across 201 translations of MN', () => {
  const det = (a,b) => a[0]*b[1]-a[1]*b[0];
  const area = (a,b,c) => Math.abs(det(minus(b,a),minus(c,a)))/2;
  const B=[0,0], C=[15,0];
  const [numerator,denominator] = quick[17].step.answer.split('/').map(Number);
  for (let shift=-100; shift<=100; shift++) {
    function measure(height) {
      const M=[shift,height], N=[shift+6,height];
      const v=minus(C,M), w=minus(B,N);
      const t=det(minus(N,M),w)/det(v,w);
      const O=M.map((k,i) => k+t*v[i]);
      near(norm(minus(N,O))/norm(minus(O,B)),numerator/denominator);
      return [area(M,B,O),area(M,N,O),area(B,C,O),area(N,C,O)];
    }
    // All four areas are proportional to height. Fit the given area first.
    const height = 10/measure(1)[0];
    const [left,top,bottom,right] = measure(height);
    near(left,10);
    near(top,+quick[17].answer);
    near(bottom,25);
    near(right,10);
    near((6+15)*height/2,left+top+bottom+right);
  }
  assert.ok(checkAnswer(quick[17].step,'0,4')[0]);
  assert.deepEqual(checkAnswer(quick[17],'1,6'),[false,quick[17].mistakes['8/5']]);
});

test('Both steps · all keys and designated errors, no credit for empty or invalid answers', () => {
  for (const [n,task] of Object.entries(quick)) {
    for (const t of n==='19' ? [task.step] : [task.step,task]) {
      assert.ok(checkAnswer(t,t.answer)[0]);
      for (const wrong of ['', '  ', 'NaN', '0/0', '1/0']) assert.equal(checkAnswer(t,wrong)[0],false);
      for (const [v,tip] of Object.entries(t.mistakes)) assert.deepEqual(checkAnswer(t,v),[false,tip]);
    }
    assert.ok(task.prompt.endsWith('?') && task.checklist.length>=3 && task.hints.length>=2);
  }
});

test('No projected diagonal, worked ratio, mandatory numbers or parameter interval in initial diagrams', () => {
  assert.equal(quickDiagram(19), '');
  assert.match(quickDiagram(19,true), /либо 3, либо 6/);
  assert.doesNotMatch(quickDiagram(18), /\[2; 6\)|ось a/);
  assert.match(quickDiagram(18,true), /\[2; 6\)/);
  assert.doesNotMatch(quickDiagram(17), /NO и OB|>4<\/text>/);
  assert.match(quickDiagram(17,true), /NO и OB/);
  assert.doesNotMatch(quickDiagram(14), /Проекция диагонали|8\/17|data-right-angle="ABC₁"/);
  assert.match(quickDiagram(14,true), /Проекция диагонали — BC₁/);
});

test('№14 · verify every corner mark on the two projected rays at its own stage', () => {
  // Independently reconstruct projected unit displacements from the visible vertices.
  const corners = {
    'AA₁B₁': [[34,53],[0,124/12],[135/8,0]],
    'BCC₁': [[249,145],[-80/9,32/9],[0,-124/12]],
    'ABC₁': [[169,177],[-135/8,0],[80/15,-156/15]]
  };
  for (const show of [false,true]) {
    const marks = [...quickDiagram(14,show).matchAll(/data-right-angle="([^"]+)" d="M([^"]+)"/g)];
    assert.equal(marks.length,show?3:2);
    for (const [,key,coords] of marks) {
      const [at,u,v] = corners[key];
      const [a,b,c] = coords.split('L').map(p => p.split(',').map(Number));
      const size = norm(minus(a,at))/norm(u);
      assert.ok(size>0);
      for (let i=0; i<2; i++) {
        near(a[i],at[i]+size*u[i]);
        near(c[i],at[i]+size*v[i]);
        near(b[i],at[i]+size*(u[i]+v[i]));
      }
    }
  }
});

// Drive the small diagrams synchronously, without a browser or external dependencies.
function geometry(n) {
  const figure = {}, output = {};
  const control = q17View => ({
    dataset:{q17View}, valueAsNumber:0,
    setAttribute(k,v) { this[k] = v; },
    getAttribute(k) { return this[k]; },
    addEventListener(k,fn) { this[k] = fn; }
  });
  const slider = control(), buttons = ['MNO','MBO','both'].map(control);
  const elements = {'[data-q-figure]':figure, output, '[data-q14-slide]':slider};
  mountGeometry({querySelector:key=>elements[key], querySelectorAll:()=>buttons},n);
  return {figure,output,slider,buttons};
}

test('№14 · AC₁ is fixed at all 101 positions, BC₁ and the angle at B appear only at the end', () => {
  const {figure,output,slider} = geometry(14);
  assert.equal(figure.innerHTML, quickDiagram(14));
  for (let i=0; i<=100; i++) {
    slider.valueAsNumber = i;
    slider.input();
    const rays = [...figure.innerHTML.matchAll(/d="M([\d.]+),177L249,21"/g)].map(m=>+m[1]);
    near(rays[0],34);
    assert.equal(rays.length,i ? 2 : 1);
    if (i) near(rays[1],34+135*i/100);
    assert.equal(figure.innerHTML.includes('data-right-angle="ABC₁"'),i===100);
    assert.doesNotMatch(output.textContent,/8\/17|15/);
  }
  assert.equal(figure.innerHTML, quickDiagram(14,true));
  slider.valueAsNumber = 0;
  slider.input();
  assert.equal(figure.innerHTML, quickDiagram(14));
});

test('№17 · the same foot H on OB and a true square for either base and both together', () => {
  const {figure,output,buttons} = geometry(17);
  const M=[90,39], N=[186,39], B=[30,179], NB=minus(B,N);
  assert.equal(figure.innerHTML, quickDiagram(17));
  for (const button of buttons) {
    button.click();
    const s = figure.innerHTML;
    const H = s.match(/d="M90,39L([\d.]+),([\d.]+)" stroke=/).slice(1).map(Number);
    const t = (H[1]-N[1])/NB[1];
    assert.ok(t>2/7 && t<1);
    near(H[0],N[0]+t*NB[0]);
    near(dot(minus(M,H),NB),0);
    const square = s.match(/data-right-angle="MHB" d="M([^"]+)"/)[1];
    const [p,q,r] = square.split('L').map(v=>v.split(',').map(Number));
    const u = minus(p,H), v = minus(r,H);
    near(norm(u),norm(v));
    near(dot(u,v),0);
    near(dot(u,minus(M,H)),norm(u)*norm(minus(M,H)));
    near(dot(v,minus(B,H)),norm(v)*norm(minus(B,H)));
    for (let i=0; i<2; i++) near(q[i],H[i]+u[i]+v[i]);
    assert.doesNotMatch(s,/>4<\/text>|2\/5/);
    assert.doesNotMatch(output.textContent,/\d/);
  }
  buttons.at(-1).click();
  assert.equal(figure.innerHTML, quickDiagram(17));
});
