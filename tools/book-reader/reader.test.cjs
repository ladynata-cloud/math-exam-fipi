'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const dir='../../stereo-course/';
const api=require(dir+'reader/reader.js');
const scenes=require(dir+'reader/scenes.js');
const extra=require(dir+'reader/extra.js');
const engine=require(dir+'textbook/assets/engine.js');
const course=require(dir+'textbook/data/course.json');
const at=require(dir+'reader/atanasyan.json');
const po=require(dir+'reader/pogorelov.json');
const atCards=api.unpack(at,course.catalog.entries),poCards=api.unpack(po);
const types='cube box prism pyramid tetra cylinder cone frustum sphere vectors axes line plane rotation triangle circle polygon none'.split(' ');
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-7, x+' ≠ '+y);
const sub=(x,y)=>x.map((v,i)=>v-y[i]);
const dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0);
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const distance=(x,y)=>Math.hypot(...sub(x,y));
const range=n=>Array.from({length:n},(_,i)=>i+1);

test('A separate companion completes the 2024 index without changing classroom publication or IDs',()=>{
  assert.equal(at.edition,2024);
  const {available,issues}=engine.inspectBundle(course.catalog,course.lessons);
  assert.deepEqual(issues,[]);
  assert.equal(available.size,781);
  assert.equal(atCards.size,668);
  assert.equal(at.cards.length,668);
  for(const row of at.cards)assert.equal(row.length,10);
  for(const entry of course.catalog.entries){
    assert.notEqual(available.has(entry.id),atCards.has(entry.id),entry.id);
    if(atCards.has(entry.id)){
      const card=atCards.get(entry.id);
      assert.equal(card.page+2,entry.source.pdfPages[0]);
      assert.equal(card.kind,entry.source.collection);
      assert.equal(String(card.number),String(entry.source.exercise||entry.source.point));
    }
  }
  for(let n=477;n<=870;n++)assert.ok(atCards.has('source-main-'+String(n).padStart(4,'0')));
  for(let n=60;n<=99;n++)assert.ok(atCards.has('source-theory-0'+n));
  assert.equal([...atCards.values()].filter(c=>c.kind==='ege').length,157);
});
test('Pogorelov 2022 by printed chapter, including both sections sharing p. 90',()=>{
  assert.equal(po.edition,2022);
  assert.equal(poCards.size,743);
  assert.equal(po.cards.length,743);
  assert.equal(po.chapters.length,9);
  assert.equal(po.points.length,92);
  const n=[14,42,62,71,85,54,49,50,62],q=[6,13,15,25,38,21,9,9,26];
  const begins=[1,7,14,23,39,52,65,73,81,93];
  const starts=[3,11,25,42,66,90,108,121,132,163];
  for(const row of po.cards)assert.equal(row.length,14);
  for(const i of range(9)){
    const cards=[...poCards.values()].filter(c=>c.section===i);
    assert.deepEqual(cards.filter(c=>c.kind==='theory').map(c=>c.number),range(begins[i]-begins[i-1]).map(j=>begins[i-1]+j-1));
    assert.deepEqual(cards.filter(c=>c.kind==='selfcheck').map(c=>c.number),range(q[i-1]));
    assert.deepEqual(cards.filter(c=>c.kind==='main').map(c=>c.number),range(n[i-1]));
    for(const c of cards){
      assert.ok(c.page>=starts[i-1]&&c.page<=starts[i],c.id);
      if(c.kind==='main'){
        const theory=poCards.get('pog-theory-'+c.point);
        assert.equal(theory?.section,i);
        assert.equal(typeof c.advanced,'boolean');
      }
    }
  }
  for(const id of ['pog-ex-5-85','pog-theory-52'])assert.equal(poCards.get(id).page,90);
  assert.equal([...poCards.values()].filter(c=>c.advanced).length,50);
  assert.equal(poCards.get('pog-ex-9-62').page,162);
});
test('Every published exercise has a prompt, specific intervention and progressive explanation',()=>{
  for(const cards of [atCards,poCards]){
    const unique=new Set();
    for(const c of cards.values()){
      for(const v of [c.id,c.heading,c.task,c.question,c.good,c.bad,c.clue,c.answer,...c.steps]){
        assert.ok(v.trim(),c.id);
        assert.doesNotMatch(v,/[\\$�\x00-\x08]|TODO|заглушк|позднее добавим/u,c.id);
      }
      assert.ok(c.steps.length>=2,c.id);
      assert.notEqual(c.good.trim(),c.bad.trim());
      assert.ok(c.clue.length>15,c.id);
      assert.ok(!unique.has(c.task),c.id);
      unique.add(c.task);
      assert.ok(types.includes(c.model),c.id);
      const a=api.numerical(c.answer,engine);
      if(!a)continue;
      assert.ok(Number.isFinite(engine.numericAnswer(a.value)));
      assert.equal(engine.classifyAnswer('1/0',[c.answer]).status,'domain');
      assert.equal(engine.classifyAnswer(a.value,[a.value,c.answer]).status,'correct');
    }
  }
  for(const t of ['a²/2','4 или 5','(1; 2; 3)','Да','5/2π','1/0','4, 8','0° и 45°'])assert.equal(api.numerical(t,engine),null,t);
  assert.equal(engine.classifyAnswer('169*sqrt(3)',[atCards.get('source-main-0478').answer]).status,'correct');
  assert.equal(engine.classifyAnswer('16*pi',[poCards.get('pog-ex-6-29').answer]).status,'correct');
});
test('Coordinate checks and independently computed values',()=>{
  for(const i of range(9)){
    const c=atCards.get('source-ege-3-000'+i);
    const xy=[...c.task.matchAll(/[ABCD]\((\d+);\s*(\d+)\)/g)].map(m=>[Number(m[1]),Number(m[2])]);
    assert.ok(xy.length>=3);
    const twice=xy.reduce((v,[x,y],j)=>v+x*xy[(j+1)%xy.length][1]-y*xy[(j+1)%xy.length][0],0);
    close(engine.numericAnswer(c.answer),Math.abs(twice)/2);
  }
  close(engine.numericAnswer(atCards.get('source-ege-3-0010').answer),16*3/4);
  close(engine.numericAnswer(atCards.get('source-main-0484').answer),60*(13*13*10/(4*60))*Math.sqrt(3)/3);
  const degrees=Math.acos(2/Math.sqrt(12))*180/Math.PI;
  assert.match(atCards.get('source-main-0708').answer,new RegExp(Math.floor(degrees)+'°'+Math.round(60*(degrees%1))+'′'));
  close(engine.numericAnswer(poCards.get('pog-ex-6-29').answer),Math.PI*(41**2-9**2)/100);
  assert.match(poCards.get('pog-ex-5-85').answer,/2/);
  for(const kind of types.filter(k=>k!=='none')){
    const nums=new Set();
    for(let i=0;i<11;i++){
      const [task,answer,hint]=extra.example(kind,i);
      assert.ok(task.length>20&&hint.length>15&&Number.isFinite(answer),kind);
      nums.add(answer);
    }
    assert.equal(nums.size,11,kind);
  }
});
test('Task-specific spatial models are closed and their marks and planes are geometrically valid',()=>{
  for(const id of [...range(22).map(i=>'source-ege-14-'+String(i).padStart(4,'0')),...[1,6,11,12].map(i=>'pog-ex-1-'+i)]){
    const {points:p,edges,faces,views}=scenes.model(id);
    assert.ok(views.neutral&&views.work);
    const v=new Set(edges.flat());
    assert.equal(v.size-edges.length+faces.length,2,id);
    for(const [a,b]of edges)assert.ok(distance(p[a],p[b])>1e-6,id);
    for(const view of Object.values(views)){
      for(const name of [...view.segments.flat(),...view.polygon,...view.points||[]])assert.ok(p[name],name);
      for(const [a,b,c] of view.rightAngles)close(dot(sub(p[a],p[b]),sub(p[c],p[b])),0);
      for(const poly of [view.polygon,...faces]){
        if(!poly.length)continue;
        const [a,b,c,...rest]=poly.map(x=>p[x]);
        const normal=cross(sub(b,a),sub(c,a));
        assert(Math.hypot(...normal)>1e-9,id);
        for(const d of rest)close(dot(normal,sub(d,a)),0);
      }
    }
  }
  const p=scenes.model('source-ege-14-0022').points;
  close(distance(p.A,p.B),12);
  close(distance(p.C,p.D),16);
  close(distance(p.E,p.F),16);
  for(const point of [p.A,p.B,p.C,p.D,p.E,p.F])close(Math.hypot(...point.slice(0,2)),10);
  const t=scenes.model('source-ege-14-0018').points;
  close(distance(t.A,t.D),12);
  close(distance(t.M,t.N),Math.sqrt(28));
});
