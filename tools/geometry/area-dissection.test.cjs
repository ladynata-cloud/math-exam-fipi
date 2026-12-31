'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {controls} = require('../../geometry-course/assets/investigations.js');
const {model, para, tri, trap} = require('../../geometry-course/assets/area-model.js');

const eps = 1e-8;
const near = (x,y) => { if (!(Math.abs(x-y)<eps)) assert.fail(`${x} ≠ ${y}`); };
const dist = ([x,y],[u,v]) => Math.hypot(x-u,y-v);
const cross = ([x,y],[u,v],[p,q]) => (u-x)*(q-y)-(v-y)*(p-x);
const signedArea = pts => pts.reduce((sum,p,i) => sum+cross(pts[0],p,pts[(i+1)%pts.length]),0)/2;
const area = pts => Math.abs(signedArea(pts));
const midpoint = ([x,y],[u,v]) => [(x+u)/2,(y+v)/2];

// A correct total alone could hide a gap and an overlap. Both convex pieces
// must stay inside the target and on opposite sides of their common edge.
function partition(target, p, q, from, to) {
  near(area(p)+area(q),area(target));
  const sign = Math.sign(signedArea(target));
  for (const [j,u] of target.entries()) {
    const v = target[(j+1)%target.length];
    for (const point of [...p,...q]) assert.ok(sign*cross(u,v,point)>=-eps, 'piece outside target');
  }
  const side = poly => poly.map(x=>cross(from,to,x));
  const a=side(p), b=side(q);
  assert.ok((Math.min(...a)>=-eps && Math.max(...b)<=eps) ||
            (Math.max(...a)<=eps && Math.min(...b)>=-eps), 'pieces overlap');
}

// The animated cutout is lifted over the sheet. Check the fit at the endpoints
// and rigidity, orientation and fixed pivot (where applicable) in every frame.
function rigid(id, values, start) {
  const shape=start.piece, signed=signedArea(shape);
  for (let frame=0;frame<=100;frame++) {
    const {moving,fixed,area:reported}=model(id,values,frame/100);
    near(reported,start.area);
    near(signedArea(moving),signed);
    assert.equal(moving.length,shape.length);
    assert.equal(fixed.length,start.fixed.length);
    for(let i=0;i<fixed.length;i++) near(dist(fixed[i],start.fixed[i]),0);
    for(let i=0;i<moving.length;i++) {
      if(!frame) near(dist(moving[i],shape[i]),0);
      if(start.pivot) near(dist(moving[i],start.pivot),dist(shape[i],start.pivot));
      for(let j=0;j<i;j++) near(dist(moving[i],moving[j]),dist(shape[i],shape[j]));
    }
  }
}

function check(id,v) {
  const start=model(id,v,0), end=model(id,v,1);
  const {A,B,C,D,H,fixed,moving}=end;
  const h=id===tri?4:v.height;
  const base=id===trap?D:B, top=id===trap?B:id===para&&v.shift>=0?D:C;
  near(H[1],0);
  near(top[0],H[0]);
  near(dist(top,H),h);
  near(dist(A,base),id===trap?v.a:6);
  near(area(start.outline),start.area);
  if(id===para) {
    near(start.area,6*h);
    near(D[0]-A[0],v.shift);
    near(C[0]-B[0],v.shift);
    near(area(start.piece),Math.abs(v.shift)*h/2);
    partition(start.outline, fixed, start.piece, H, top);
    const left=[D[0],0], right=[C[0],0];
    near(dist(left,right),6);
    near(dist(D,left),h);
    near(dist(C,right),h);
    partition([left,right,C,D],fixed,moving,...(v.shift>=0?[B,C]:[A,D]));
  } else {
    const side=id===tri?[A,C]:[C,D];
    near(dist(start.pivot,midpoint(...side)),0);
    for (const [j,p] of start.piece.entries()) near(dist(midpoint(p,moving[j]),start.pivot),0);
    if(id===tri) {
      near(H[0],v.x); // Also covers H=A, H=B and both extensions of AB.
      near(start.area,6*4/2);
      near(dist(D,C),6);
      near(dist(midpoint(A,C),midpoint(B,D)),0);
      partition([A,B,C,D],fixed,moving,...side);
    } else {
      near(dist(B,C),v.b);
      near(area([A,C,D]),v.a*h/2);
      near(area([A,B,C]),v.b*h/2);
      near(start.area,(v.a+v.b)*h/2);
      // The half-turn sends B to E and A to F. AE and BF are opposite bases.
      const [F,E]=moving;
      near(dist(A,E),v.a+v.b);
      near(dist(B,F),v.a+v.b);
      near(dist(midpoint(A,F),midpoint(B,E)),0);
      partition([A,B,F,E],fixed,moving,...side);
    }
  }
  rigid(id,v,start);
}

for(const id of [para,tri,trap]) {
  const cases=controls[id].reduce((rows,{key,min,max,step})=>rows.flatMap(row=>
    Array.from({length:1+(max-min)/step},(_,j)=>({...row,[key]:min+j*step}))),[{}]);
  test(`${id} · ${cases.length} settings × 101 positions, including endpoint cases`,()=>{
    for(const v of cases) {
      try { check(id,v); }
      catch(error) { error.message+=' at '+JSON.stringify(v); throw error; }
    }
  });
}

// Exercise the browser-only module via its public API. The tiny in-memory host
// observes submitted attempts rather than matching rendered labels or styles.
const {runInNewContext} = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../../geometry-course/assets/area-transfer.js'),'utf8');
function storage() {
  const values = new Map();
  return {getItem:key=>values.get(key)??null,setItem:(key,s)=>values.set(key,s)};
}
function mountTask(id,localStorage,demo=false) {
  const nodes=new Map(), tabs=[{setAttribute(){}},{setAttribute(){}}];
  const host={
    querySelectorAll:()=>tabs,
    querySelector(selector) {
      if(!nodes.has(selector)) nodes.set(selector,{dataset:{}});
      return nodes.get(selector);
    }
  };
  const window={};
  runInNewContext(source,{window,localStorage});
  window.AreaTransfer.mount(host,id,demo);
  const elements=[...nodes.values()];
  const input=elements.find(n=>n.oninput);
  return {
    hint:()=>nodes.get('.atx-hint').onclick(),
    select:index=>tabs[index].onclick(),
    draft:value=>{input.value=value; input.oninput();},
    check:()=>elements.find(n=>n.onsubmit).onsubmit({preventDefault(){}}),
    read:()=>JSON.parse(localStorage.getItem('mx-area-transfer-v1-'+id)),
    input
  };
}
function submit(id,index,value) {
  const tab=mountTask(id,storage());
  tab.select(index);
  tab.draft(value);
  tab.check();
  return tab.read().tasks[index].first;
}

test('Both independent problems in each lesson accept equivalent values and enforce units',()=>{
  const answers=[
    ['area-basics',0,10*6-3*2,'см²'],
    ['area-basics',1,((12+4)/2)**2-12*4,'см²'],
    ['pythagoras',0,5*Math.sqrt(13**2-5**2),'см²'],
    ['pythagoras',1,9*12/15,'см'],
    ['heron',0,Math.sqrt(13**2-5**2)*21/2,'см²'],
    ['heron',1,Math.sqrt(5**2-4**2)*8/5,'см'],
    [para,0,15*8/12,'см'],               // The same area for the other base.
    [para,1,0.84*100/(120/10),'см'],
    [tri,0,72/2,'см²'],
    [tri,1,10*(18/45)*(12/8),'см'],      // Equal angles, two side ratios.
    [trap,0,2*63/6-8,'см'],
    [trap,1,2*0.66*100/(8+140/10),'см']
  ];
  for (const [id,i,value,unit] of answers) {
    for (const text of [String(value),String(value).replace('.',',')+ (Number.isInteger(value)?',0 ':' ')+unit,(value*2)+'/2'])
      assert.equal(submit(id,i,text),'solo',id+' '+text);
    for (const text of ['', '0','-1',value+'/0',String(value+1),value+(unit==='см'?' см²':' см')])
      assert.equal(submit(id,i,text),'',id+' '+text);
  }
});

test('Switching tasks from a stale tab preserves both saved solutions and drafts',()=>{
  const shared=storage(), a=mountTask(tri,shared), b=mountTask(tri,shared);
  b.draft('36');
  b.check();
  const solved=b.read().tasks[0];
  assert.ok(solved.done && solved.first==='solo' && solved.checked);
  a.select(1);
  assert.deepEqual(a.read().tasks[0],solved);
  a.draft('6');
  const draft=a.read().tasks[1];
  b.draft('72');
  b.check();
  assert.deepEqual(b.read().tasks[1],draft);
  const edited=b.read().tasks[0];
  a.check();
  assert.deepEqual(a.read().tasks[0],edited);
  assert.equal(a.read().tasks[1].first,'solo');
  a.select(0);
  assert.equal(a.input.value,'72');
  b.select(1);
  assert.equal(b.input.value,'6');
});

test('A stale hint or edit cannot replace another tab’s checked answer to the same task',()=>{
  const shared=storage(), a=mountTask(tri,shared), b=mountTask(tri,shared), c=mountTask(tri,shared);
  b.draft('36');
  b.check();
  const solved=b.read().tasks[0];
  a.hint();
  c.draft('7');
  assert.equal(a.input.value,'36');
  assert.equal(c.input.value,'36');
  assert.deepEqual(b.read().tasks[0],solved);
  c.draft('37');
  assert.equal(b.read().tasks[0].draft,'37');
  assert.equal(b.read().tasks[0].first,'solo');
});

test('A quota draft cannot replace a newer checked answer after storage recovers',()=>{
  const shared=storage(), first=mountTask(tri,shared), other=mountTask(tri,shared);
  const write=shared.setItem;
  shared.setItem=()=>{throw new Error('Quota');};
  other.draft('7');
  shared.setItem=write;
  first.draft('36');
  first.check();
  other.select(1);
  assert.equal(other.read().tasks[0].first,'solo');
  assert.equal(other.read().tasks[0].draft,'36');
});
