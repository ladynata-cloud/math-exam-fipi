'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {tasks} = require('../assets/profile-workshops/pair/content.js');
const {checkAnswer} = require('../assets/profile-workshops/workshop.js');

const answers = task => task.fields.map(f => f.answer);
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-9, a+' vs '+b);

function largestSets(index) {
  const t = tasks[19][index];
  assert.deepEqual(t.figure, {max:12, rule:index?'difference':'sum', target:index?2:14});
  const deck = Array.from({length:12}, (_,i)=>i+1);
  const legal = [];
  for (let mask=0; mask<2**12; mask++) {
    const selected = deck.filter(x => mask & (1<<(x-1)));
    const bad = selected.some(x=>selected.some(y=>x<y && (index ? y-x===2 : x+y===14)));
    if (!bad) legal.push(selected);
  }
  const max = Math.max(...legal.map(s=>s.length));
  const best = legal.filter(a=>a.length===max);
  assert.deepEqual(answers(t), [String(max),String(best.length)]);
  return best;
}

test('№ 19А · all 4096 subsets, compulsory cards and every one-card replacement', () => {
  const best = largestSets(0);
  assert.deepEqual(best[0], [1,2,3,4,5,6,7]);
  for (const a of best) {
    assert.deepEqual(a.filter(x=>best.every(b=>b.includes(x))), [1,7]);
    assert.equal(best.filter(b=>a.filter(x=>!b.includes(x)).length===1).length,5);
  }
});

test('№ 19Б · all 4096 subsets and conflicts across the boundaries of pairs', () => {
  const best = largestSets(1);
  const positions = (set,odd) => set.filter(x=>x%2===odd).map(x=>Math.ceil(x/2)).join('');
  const patterns = ['135','136','146','246'];
  const pairs = best.map(s=>positions(s,1)+'-'+positions(s,0));
  assert.deepEqual(pairs.sort(),patterns.flatMap(a=>patterns.map(b=>a+'-'+b)));
  assert.ok(best.some(a=>best.some(b=>!a.some(x=>b.includes(x)))));
  // Taking one place in each pair need not give a valid row.
  assert.ok(!pairs.some(p=>p.includes('235')));
  assert.ok(best.some(a=>a.join(',')==='1,2,5,6,9,10'));
});

function count(g,a) {
  const d = Math.sqrt(a-g.k);
  if (Number.isNaN(d)) return 0;
  const xs = [...new Set([g.h-d,g.h+d])];
  return xs.filter(x=>(x>g.left || g.leftClosed && x===g.left)
    && (x<g.right || g.rightClosed && x===g.right)).length;
}

function inAnswer(range) {
  const bounds = range.match(/^([[(])(\d+);\s*(\d+)([)\]])$/);
  assert.ok(bounds,range);
  const [,start,lo,hi,end] = bounds;
  return a=>(a>+lo || start==='[' && a===+lo) && (a<+hi || end===']' && a===+hi);
}

for (const i of [0,1]) test('№ 18'+'АБ'[i]+' · vertex, open and closed ends and the teacher’s changed endpoint', () => {
  const t = tasks[18][i], g = t.figure;
  assert.deepEqual(g, i ? {h:3,k:2,left:0,right:5,leftClosed:true,rightClosed:false}
    : {h:4,k:3,left:1,right:6,leftClosed:false,rightClosed:true});
  const [first,last] = answers(t);
  const range = inAnswer(last);
  assert.equal(+first, i ? g.k : count(g,7));
  const changed = {...g,rightClosed:!g.rightClosed};
  const critical = [g.k,...[g.left,g.right].map(x=>(x-g.h)**2+g.k)].sort((a,b)=>a-b);
  const levels = new Set(critical.flatMap(a=>[a-1e-6,a,a+1e-6]));
  for (let j=-4; j<=28; j++) levels.add(j/2);
  // Include any spurious bounds written into the answer.
  for (const endpoint of last.match(/\d+/g).map(Number))
    for (const step of [-1e-6,0,1e-6]) levels.add(endpoint+step);
  for (const a of levels) {
    assert.equal(count(g,a)===2-i, range(a) || (i===1 && a===+first), 'a = '+a);
    assert.equal(count(changed,a)===2-i, i ? a===2 || (a>6 && a<=11) : a>3 && a<7);
  }
  if (i) {
    assert.equal(range(+first),false);
    const mini = {h:1,k:0,left:0,right:2,leftClosed:true,rightClosed:false};
    assert.equal(count(mini,1),1);
    assert.equal(count({...mini,rightClosed:true},1),2);
  }
});

for (const i of [0,1]) test('№ 14'+'АБ'[i]+' · normal component, projection and a change of scale', () => {
  const t = tasks[14][i];
  const {ab,bc,height,side} = t.figure;
  assert.deepEqual([ab,bc,height,side],i ? [9,null,12,'front'] : [12,15,16,'back']);
  const [projection,other] = answers(t);
  const diagonal = Math.hypot(ab,height);
  // B: square the sine equation. The only admissible root is positive.
  const depth = i ? Math.sqrt(8**2 * diagonal**2 / (17**2-8**2)) : bc;
  assert.ok(depth>0);
  if (i) assert.equal(+other,depth);
  for (const scale of [0.5,1,2,5]) {
    const y = side==='back' ? depth*scale : 0;
    const A = [0,0,0], C1 = [ab*scale,depth*scale,height*scale];
    const projected = [A,C1].map(([x,,z])=>[x,y,z]);
    const length = Math.hypot(...projected[1].map((x,j)=>x-projected[0][j]));
    near(length,scale*Number(projection));
    const sinus = depth*scale/Math.hypot(...C1);
    const [p,q] = (i ? '8/17' : other).split('/').map(Number);
    near(sinus,p/q);
    if (!i) near(length/Math.hypot(...C1),4/5);
    if (i && scale===2) near(depth*scale,16);
  }
});

const sub = (p,q) => p.map((v,i)=>v-q[i]);
const det = (p,q) => p[0]*q[1]-p[1]*q[0];
const area = (a,b,c) => Math.abs(det(sub(b,a),sub(c,a)))/2;
for (const i of [0,1]) test('№ 17'+'АБ'[i]+' · intersect diagonals and measure all four parts in 201 positions', () => {
  const t = tasks[17][i], {top,bottom,height,shown} = t.figure;
  assert.ok(top>0 && top<bottom && height>0);
  if (i) assert.deepEqual(shown,{ABO:49,CDO:121});
  else {
    assert.deepEqual(shown,{BCO:75});
    near(top/bottom,3/5);
  }
  const [part,total] = answers(t).map(Number);
  for (let x=-100; x<=100; x++) {
    const A=[x,height], B=[x+top,height], C=[bottom,0], D=[0,0];
    const u=sub(C,A), v=sub(D,B);
    const r=det(sub(B,A),v)/det(u,v);
    const O=A.map((c,j)=>c+r*u[j]);
    near(det(sub(O,B),v),0);
    const S = {ABO:area(A,B,O),BCO:area(B,C,O),CDO:area(C,D,O),DAO:area(D,A,O)};
    for (const [name,value] of Object.entries(shown)) near(S[name],value);
    near(S.BCO,S.DAO);
    near(S.ABO*S.CDO,S.DAO**2);
    near(i ? S.DAO : S.CDO,part);
    near(Object.values(S).reduce((a,b)=>a+b),total);
    near((top+bottom)*height/2,total);
  }
});

test('All variants · separate hints, valid keys and exact diagnostics for all designated mistakes', () => {
  assert.deepEqual(Object.keys(tasks),['14','17','18','19']);
  for (const variants of Object.values(tasks)) {
    assert.equal(variants.length,2);
    for (const t of variants) {
      assert.equal(t.fields.length,2);
      assert.equal(t.hints.length,2);
      assert.equal(t.followHints.length,2);
      assert.equal(new Set([...t.hints,...t.followHints]).size,4);
      assert.ok(t.prompt.endsWith('?') && t.proof.length>=4 && t.teacher && t.explain);
      for (const f of t.fields) {
        const spec = {answer:f.answer,mistakes:{[f.wrong]:f.feedback,...f.extras}};
        assert.ok(f.guidance && f.feedback && !Object.hasOwn(f.extras,f.wrong));
        assert.equal(checkAnswer(spec,f.answer)[0],true);
        for (const input of ['', '  ', 'NaN', '0/0', '1/0'])
          assert.equal(checkAnswer(spec,input)[0],false);
        for (const [wrong,tip] of Object.entries(spec.mistakes)) {
          assert.ok(tip);
          assert.deepEqual(checkAnswer(spec,wrong),[false,tip]);
        }
      }
    }
  }
});

test('№ 14 and 18 · equivalent notation and the exact status of either endpoint', () => {
  for (const [t,yes,no] of [
    [tasks[14][0], ['0,60','6/10','3 ⁄ 5'], ['0.5999999999999999','0,6000000000000001','3/0']],
    [tasks[18][0], ['(3; 7]', '3 < a ≤ 7', '7 >= а > 3'], ['[3; 7]', '(3;7)', '[3;7)', '3<a<7']],
    [tasks[18][1], ['[6; 11]', '6 <= a <= 11', '11 ≥ а ≥ 6'], ['(6;11]', '[6;11)', '(6;11)', '6<a≤11']]
  ]) {
    const f = t.fields[1], spec = {answer:f.answer,mistakes:{[f.wrong]:f.feedback,...f.extras}};
    for (const s of yes) assert.ok(checkAnswer(spec,s)[0],s);
    for (const s of no) assert.equal(checkAnswer(spec,s)[0],false,s);
  }
});

// Exercise the authored geometry through its public mount and print functions.
const {mountModel,printFigure} = require('../assets/profile-workshops/pair/models.js');
function model(n,i) {
  const control = delta=>({
    dataset:{delta},
    addEventListener(event,f) { this[event]=f; },
    setAttribute(k,v) { this[k]=v; },
    getAttribute(k) { return this[k]; }
  });
  const slider = Object.assign(control(),{
    valueAsNumber:i?3:4,
    get value() { return String(this.valueAsNumber); }
  });
  const buttons = [control(),control(),control()];
  const refs = {'.drawing':{}, output:{}, '.level b':{},input:slider};
  const holder = {
    querySelector: key=>refs[key],
    querySelectorAll: key=>key==='[data-delta]'?[control(-0.5),control(0.5)]:buttons
  };
  mountModel(holder,n,i,tasks[n][i],()=>{});
  return {svg:()=>refs['.drawing'].innerHTML,buttons,slider};
}

test('№ 14 · equal real edge lengths for the projected square on each relevant pair of rays', () => {
  // Projected vertices read from the drawing. Use 3D distances for each unit ray.
  const P={A:[130,212], B:[320,212], C:[234,162], D:[44,162], B1:[320,84], C1:[234,34]};
  for (const i of [0,1]) {
    const {svg,buttons} = model(14,i);
    const initial = printFigure(14,tasks[14][i]);
    const marks = i ? {'A B B1':[9,12], 'A B1 C1':[15,8]} : {'D C C1':[12,16], 'A D C1':[15,20]};
    assert.equal(svg(),initial);
    for (const view of [0,1]) {
      buttons[view].click();
      const corners = [...svg().matchAll(/data-right="([^"]+)"><path [^>]*d="M([^"]+)"/g)];
      assert.deepEqual(corners.map(m=>m[1]),Object.keys(marks).slice(0,view+1));
      for (const [,key,points] of corners) {
        const [a,b,c]=key.split(' ').map(k=>P[k]);
        const [l,r]=marks[key];
        const [u,w,v]=points.split('L').map(pair=>sub(pair.split(',').map(Number),b));
        const size=Math.hypot(...u)*l/Math.hypot(...sub(a,b));
        assert.ok(size>0 && size<Math.min(l,r));
        for (let j=0; j<2; j++) {
          near(u[j],(a[j]-b[j])*size/l);
          near(v[j],(c[j]-b[j])*size/r);
          near(w[j],u[j]+v[j]);
        }
      }
    }
    buttons[2].click();
    assert.match(svg(), /Прямой угол при/);
    buttons[0].click();
    assert.equal(svg(),initial);
  }
});

test('№ 18 · every slider position, including the vertex and coincident endpoint markers', () => {
  for (const i of [0,1]) {
    const {svg,slider} = model(18,i);
    const t = tasks[18][i], g = t.figure;
    assert.doesNotMatch(printFigure(18,t),/data-root/);
    for (let level=0; level<=13; level+=0.5) {
      slider.valueAsNumber=level;
      slider.input();
      const points = [...svg().matchAll(/data-root="" cx="([^"]+)" cy="([^"]+)"/g)];
      assert.equal(points.length,count(g,level));
      assert.equal(new Set(points.map(m=>m[1])).size, points.length);
      for (const [,cx,cy] of points) {
        const x=(+cx-36)*g.right/300;
        near((x-g.h)**2+g.k,level);
        near(+cy,218-15*level);
        assert.ok(g.leftClosed?x>=g.left:x>g.left);
        assert.ok(g.rightClosed?x<=g.right:x<g.right);
      }
    }
  }
});
