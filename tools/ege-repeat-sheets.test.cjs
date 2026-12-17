'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const base='../books/ege/repeat/';
const S=require(base+'schedule.js'),B=require(base+'bank.js'),R=require(base+'session.js'),W=require(base+'sheets.js');
for (const file of ['base-a','base-b','profile-a','profile-geo','profile-b']) require(base+file+'.js');
const parse=url=>W.read(new URLSearchParams(url)),clone=x=>JSON.parse(JSON.stringify(x));
// SHA-256 over the printed [exam number, variant] pairs, by sheet then position.
// A new edition must have its own URL when its order changes.
const print={
  base:'57618d9c00a88528ca8765177b555962a9820de0f68b3be7cdcf9e2785cfb0f2',
  profile:'56735b82076ae3bd99fbc238b0bb622d913ed8c80091aeca2d2951bc2bc43f4f'
};
test('preserve QR targets and all 120 positions of the printed edition',()=>{
  const keys=new Set();
  for (const level of ['base','profile']) {
    const rows=[],seen=new Set();
    for(let n=1;n<=S.max(level);n++){
      const id=W.label(n),q=W.path(level,id),sheet=parse(q);
      assert.equal(q,'?level='+level+'&sheet='+id);
      assert.deepEqual(sheet,parse('?sheet='+n+'&level='+level));
      assert.equal(sheet.level,level);assert.equal(sheet.id,id);
      assert.equal(sheet.items.length,3);assert.equal(new Set(sheet.items.map(i=>i.n)).size,3);
      assert.notEqual(sheet.key,S.key(level));keys.add(sheet.key);
      rows.push(sheet.items.map(i=>{
        const task=B.get(level,i.n,i.index);
        assert.ok(task && !seen.has(task.q));seen.add(task.q);
        return [i.n,i.index+1];
      }));
    }
    assert.equal(seen.size,3*S.max(level));
    assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'),print[level]);
  }
  assert.equal(keys.size,40);
});
test('ambiguous or invalid references cannot substitute a personal session or another level',()=>{
  assert.equal(parse('?level=base'),null);assert.equal(parse(''),null);
  for (const v of ['0','00','22','-1','1.0','+2','005','3x','1%0A','','2&sheet=3','2&level=profile']) {
    assert.equal(parse('level=base&sheet='+v),false);
  }
  for(const v of ['sheet=1','level=profile&sheet=20','level=unknown&sheet=1','level=__proto__&sheet=3'])
    assert.equal(parse(v),false);
});
test('all 40 sheets restore step, solution and proof, with no personal storage or schedule',()=>{
  for(const level of ['base','profile'])for(let n=1;n<=S.max(level);n++) {
    const sheet=parse(W.path(level,W.label(n)));
    let saved=null;
    const store={getItem(k){assert.equal(k,sheet.key);return saved},setItem(k,v){assert.equal(k,sheet.key);saved=v}};
    const resume=()=>R.open(level,store,assert.fail,sheet);
    let run=resume(),s=run.state;
    R.begin(s,21000,[],'all',sheet);
    for(let k=0;k<3;k++) {
      const {d,item,task}=R.current(s);assert.deepEqual(item,sheet.items[k]);
      d.plan='В тетради';d.input=task.end.a;
      if(k===1){d.assisted=true;d.at=task.steps.length}
      if(task.rubric){
        R.finish(s,k===1?'guided':'solo',21001);assert.equal(s.active.done.length,k);
        d.compare=true;d.ticks=task.rubric.map(()=>true);
      }
      run.save();run=resume();assert.deepEqual(run.state,s);s=run.state;
      R.finish(s,k===1?'guided':'solo',21001);assert.equal(s.active.done.length,k+1);
      run.save();run=resume();assert.deepEqual(run.state,s);s=run.state;
      R.advance(s);run.save();run=resume();assert.deepEqual(run.state,s);s=run.state;
      assert.deepEqual(s.by,{});assert.ok(!R.valid(s,level));
    }
    assert.equal(s.last.length,3);assert.equal(s.active,null);
    assert.ok(!R.valid(s,level,parse(W.path(level,W.label(n===1?2:1)))));
    const changed=clone(s);changed.last[0].index=(changed.last[0].index+1)%3;
    assert.ok(!R.valid(changed,level,sheet));
    R.begin(s,21004,[],'all',sheet);
    assert.equal(s.last,null);assert.equal(s.active.pos,0);assert.deepEqual(s.active.items,sheet.items);
    const bad=clone(s);bad.active.items.reverse();assert.ok(!R.valid(bad,level,sheet));
    assert.ok(R.valid(s,level,sheet));
  }
});
