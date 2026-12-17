'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const base='../books/ege/repeat/';
const S=require(base+'schedule.js');
const B=require(base+'bank.js');
const R=require(base+'session.js');
const levels=['base','profile'];
const dataFiles=['base-a','base-b','profile-a','profile-geo','profile-b'];
for(const file of [...dataFiles,'routes']) require(base+file+'.js');
const copy=x=>JSON.parse(JSON.stringify(x));
const day=21000;
test('both catalogues, course practice, self-check and all 40 chapter routes',()=>{
  const j=JSON.parse(read('tools/ege-books-1028/printed-2027.json'));
  const html=read('books/ege/repeat/index.html');
  assert.match(html,/data-mathexam-home-link/);
  assert.match(html,/noindex,follow/);
  for(const script of [...dataFiles,'app','bank','schedule','history','session','routes']) {
    assert.ok(html.includes('defer src="'+script+'.js"'),script);
  }
  for (const level of levels) {
    const folder=level==='base'?'ege-baza':'ege-profil';
    const catalog=read(folder+'/index.html');
    const landing=read(folder+(level==='base'?'/experiments/index.html':'/visual-steps/first.html'));
    for (const s of [catalog,landing]) assert.ok(s.includes('href="/books/ege/repeat/?level='+level+'"'));
    assert.ok(catalog.includes('data-mixed="'+level+'"'));
    assert.ok(catalog.includes('/books/ege/repeat/entry.js'));
    assert.deepEqual(globalThis.MERepeatRoutes[level],j[level]);
    assert.equal(j[level].length,S.max(level));
  }
  assert.ok(read('books/ege/book-practice.js').includes('/books/ege/repeat/?level='));
});
test('three distinct tasks for each number, exact keys, diagnostics and complete written solutions',t=>{
  const seen=new Set();
  let intermediate=0,feedback=0,figures=0,proofs=0,criteria=0;
  for (const l of levels) for(let n=1;n<=S.max(l);n++) for(let i=0;i<3;i++) {
    const context=l+'/'+n+'/'+i, task=B.get(l,n,i);
    assert.equal(task.n,n,context);
    assert.equal(task.topic,B.get(l,n).topic);
    assert.ok(task.q && task.idea && !seen.has(task.q),context);
    seen.add(task.q);
    assert.ok(S.integer(task.steps.length,2,4),context);
    intermediate+=task.steps.length;
    assert.ok(Object.keys(task.end.errors).length>0,context);
    for (const step of task.steps.concat(task.end)) {
      assert.ok([undefined,'digits','set','list'].includes(step.kind));
      assert.ok(step.q && step.why && step.hint && typeof step.a==='string',context);
      assert.ok(B.check(step.a,step).ok,context+' '+step.a);
      assert.ok(!B.check('',step).ok);
      assert.ok(Object.keys(step.errors||{}).length>0,context+' missing diagnostic on '+step.q);
      for (const [answer,message] of Object.entries(step.errors||{})) {
        const res=B.check(answer,step);
        assert.ok(message && !res.ok && res.specific,context+' '+answer);
        assert.equal(res.message,message);
        assert.equal(Object.values(step.errors)[res.diagnostic],message);
        feedback++;
      }
    }
    if (l==='profile' && n>=13) {
      assert.ok(task.proof.length>=2 && task.rubric.length>=2,context);
      proofs++; criteria+=task.rubric.length;
    } else assert.equal(task.proof,undefined);
    for(const svg of [task.svg,task.solutionSvg]) if (svg) {
      figures++;
      assert.match(svg,/^<svg .*viewBox=/);
      assert.match(svg,/role="img"/);
      assert.match(svg,/aria-label="[^"]+"/);
      assert.doesNotMatch(svg,/script|foreignObject|onload|onclick|href\s*=/i);
    }
  }
  t.diagnostic(JSON.stringify({tasks:seen.size,intermediate,feedback,figures,proofs,criteria}));
  assert.equal(seen.size,120);
  assert.equal(proofs,21);
  assert.ok(feedback>500 && intermediate>300 && figures>80);
});
test('exact arithmetic, digit order, sets with holes and isolated points',()=>{
  for(const s of ['1/4',' 0,2500 ','.25','−3 / -12','2/8','+0.25']) assert.equal(B.same(s,'0,25'),true,s);
  for(const s of ['','1/0','25%','0,250000000000000000000001','Infinity','1 0/40','2,5e-1','1/4/2','<b>1/4</b>']) assert.ok(!B.same(s,'1/4'),s);
  assert.ok(B.same('0 2 1','021','digits'));
  assert.ok(!B.same('21','021','digits'));
  assert.ok(!B.same('012','021','digits'));
  assert.ok(B.same('1/2; -1/4; 0','0;-0,25;0,5','list'));
  assert.ok(!B.same('1/4;2/8','1/4','list'));
  assert.ok(!B.same('1,2','1;2','list'));
  assert.ok(B.same('а ∈ {0} ∪ [2; 3] ∪ (3; +∞) ∪ (−∞;−2)','(-∞;-2)U{0}U[2;+∞)','set'));
  assert.ok(B.same('[1;1]U(1;3,5)','[1;7/2)','set'));
  for(const x of ['(1;3.5)','[1;3.5]','[1;3.50000000000001)','[1;2)U(2;3.5)','[1;2)U(2;3.5)U{4}'])
    assert.ok(!B.same(x,'[1;7/2)','set'),x);
});
test('local calendar days, 1/3/7 gaps, three variants and no credit on familiar items',()=>{
  assert.equal(S.day(new Date(2026,11,31,23,59))+1,S.day(new Date(2027,0,1,0,1)));
  for (const result of ['retry','guided','gap','later','solo']) {
    const one=S.record(undefined,S.choice(1,null,day),result,day);
    assert.equal(one.solo,result==='solo'?1:0);
    assert.equal(one.due,day+(result==='solo'?3:1));
    const early={...S.choice(1,one,day),scheduled:false};
    assert.equal(early.known,true);
    assert.strictEqual(S.record(one,early,'solo',one.due),one);
    const two=S.record(one,S.choice(1,one,one.due),'solo',one.due);
    assert.equal(two.due,one.due+(result==='solo'?7:3));
    const three=S.record(two,S.choice(1,two,two.due),'retry',two.due);
    const familiar={...S.choice(1,three,three.due),scheduled:true};
    assert.ok(familiar.index===2 && familiar.known);
    const closed=S.record(three,familiar,'solo',three.due);
    assert.ok(S.validBy({1:closed},'base'));
    assert.equal(closed.solo,three.solo);
    assert.equal(closed.due,null);
    assert.throws(()=>S.record(three,{index:3,known:false},'solo',day));
  }
});
test('overdue before help, then previous independent work, with optional profile parts',()=>{
  const s=S.fresh('profile');
  s.by[1]=S.record(null,{index:0},'guided',day-8);
  s.by[2]=S.record(null,{index:0},'solo',day-2);
  const signals=[{n:8,independent:true},{n:8,help:false},{n:19,help:true}];
  assert.deepEqual(S.select(s,day,signals).map(x=>x.n),[1,19,8]);
  for(const mode of ['one','two','all']) {
    const items=S.select(s,day,signals,mode);
    assert.equal(new Set(items.map(i=>i.n)).size,3);
    assert.ok(items.every(i=>mode==='all' || (mode==='one')===(i.n<=12)));
  }
  const fresh=S.fresh('profile');
  for(let j=0;j<40;j++) assert.equal(S.select(fresh,day).filter(i=>i.n>12).length,1);
});
test('no credit before written comparison, slots stay fixed across reloads, no duplicate accounting',()=>{
  const s=S.fresh('profile');
  R.begin(s,day,[{n:17,help:true}],'two');
  const initial=copy(s);
  R.begin(s,day+4,[],'one');
  assert.deepEqual(s,initial);
  const {task,d}=R.current(s);
  d.compare=true; d.ticks=task.rubric.map(()=>false);
  assert.equal(R.valid(s,'profile'),false);
  d.paper=true;
  d.input=task.end.a;
  assert.equal(R.valid(s,'profile'),true);
  assert.deepEqual(s.by,{});
  R.finish(s,'solo',day);
  assert.deepEqual(s.by,{});
  d.ticks[0]=true;
  R.finish(s,'gap',day);
  R.finish(s,'solo',day);
  assert.equal(s.by[17].solo,0);
  assert.equal(s.by[17].due,day+1);
  assert.deepEqual(s.by[17].trouble.missing,[false,true,true]);
  assert.ok(R.valid(copy(s),'profile'));
  R.advance(s);
  assert.equal(s.active.pos,1);
  assert.ok(!R.valid(copy(s),'base'));
  const x=copy(s);x.active.draft.at=100;
  assert.ok(!R.valid(x,'profile'));
  const y=copy(s);delete y.by[17];
  assert.ok(!R.valid(y,'profile'));
});
test('complete a full calendar and keep early repeats distinct even over midnight',()=>{
  for(const l of levels) {
    let s=S.fresh(l);
    for(let now=day;now<day+12;now++) for(let j=0;j<9;j++) {
      R.begin(s,now,[],'all');
      while (s.active) {
        const {item}=R.current(s);
        const prev=s.by[item.n];
        if (prev && !item.known) assert.ok(prev.due!==null && prev.due<=now);
        const {task,d}=R.current(s);
        d.input=task.end.a; d.paper=true;
        if (task.proof) {d.ticks=task.rubric.map(()=>true);d.compare=true;}
        R.finish(s,'solo',now);
        assert.ok(s.active.done.length>s.active.pos);
        assert.ok(R.valid(s,l));
        s=copy(s);
        R.advance(s);
        assert.ok(R.valid(s,l));
      }
    }
    const z=S.summary(s,day+12);
    assert.equal(z.solo,S.max(l)*3);
    assert.equal(z.seen,z.solo);
    assert.equal(z.due,0);
    assert.equal(z.next,undefined);
  }
});
test('early finish only counts visible conditions, including print preview',()=>{
  for (const printed of [false,true]) {
    const s=S.fresh('profile');
    R.begin(s,day,[],'two');
    s.active.printed=printed;
    R.endEarly(s,day);
    assert.equal(s.active,null);
    assert.equal(s.last.length,printed?3:1);
    assert.ok(s.last.every(i=>i.result==='later' && i.due===day+1));
    assert.ok(R.valid(copy(s),'profile'));
  }
});
test('read failure, broken snapshots, other tabs and quota do not clobber previous state',()=>{
  for(const raw of ['{','null','[]','{"v":1}',JSON.stringify({...S.fresh('base'),
      last:[{n:1,index:0,known:false,reason:'new',result:'solo',due:day+3}]})]) {
    const errors=[];
    const session=R.open('base',{getItem(){return raw;},setItem(){assert.fail();}},e=>errors.push(e));
    session.save();assert.deepEqual(errors,['broken']);
  }
  const errors=[];
  let data=null;
  const store={getItem(){return data;},setItem(k,s){assert.equal(k,S.key('base'));data=s;}};
  const one=R.open('base',store,e=>errors.push(e)),two=R.open('base',store,e=>errors.push(e));
  R.begin(one.state,day,[],'all');one.save();
  const previous=data;
  two.save();
  assert.equal(data,previous);
  assert.equal(R.open('base',store,e=>errors.push(e)).state.round,1);
  R.open('base',null,e=>errors.push(e)).save();
  R.open('profile',{getItem(){return null;},setItem(){throw Error('quota');}},e=>errors.push(e)).save();
  assert.deepEqual(errors,['changed','private','private']);
});
