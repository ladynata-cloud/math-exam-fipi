'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const dom = new JSDOM(fs.readFileSync(__dirname+'/index.html','utf8'),
  {url:'https://mathexam.test/school/peterson5/#lab',runScripts:'outside-only'});
const w = dom.window, d=w.document;
w.scrollTo = w.HTMLElement.prototype.scrollIntoView = ()=>{};
for(const f of ['math','data','workshop-data', ...[...d.querySelectorAll('script[src^="series/"]')].map(s=>s.getAttribute('src').split('.')[0])])
  w.eval(fs.readFileSync(__dirname+'/'+f+'.js','utf8'));
const L=w.P5Lab, host=d.getElementById('main'), copy=x=>JSON.parse(JSON.stringify(x));
const mount=route=>L.mount(host,route,String);
const get=selector=>host.querySelector(selector);
const click=selector=>{assert(get(selector),selector);get(selector).click();};
const submit=()=>get('form').dispatchEvent(new w.Event('submit',{cancelable:true}));
function answer(s,v){
  if(s.kind==='order') {
    while(get('[data-remove]')) click('[data-remove]');
    for(const x of v)click('[data-add="'+s.choices.indexOf(x)+'"]');
  } else if(s.kind==='choice') click('input[value="'+s.choices.indexOf(v)+'"]');
  else {
    const input=get('input');
    input.value=v;
    input.dispatchEvent(new w.Event('input',{bubbles:true}));
  }
  submit();
}
const good=s=>s.kind==='set'?s.answer.join(' '):s.answer;
const bad=s=>s.kind==='order'?s.answer.slice().reverse():
  s.kind==='choice'?s.choices.find(x=>x!==s.answer):s.kind==='set'?'9999999':'99999999';
assert.equal(L.bank.size,43);
let tasks=0,steps=0,opened=0;
for(const t of w.PetersonWorkshopData.topics) for(const q of t.practice){
  assert(Object.keys(q.errors).length>0,q.id);
  if(q.choices)for(const v of q.choices)if(v!==q.answer)assert(q.errors[v],q.id);
}
for(const id of L.ids) for(let level=1;level<=4;level++){
  const seen=new Set();
  for(let seed=1;seed<=100;seed++){
    const t=L.generate(id,level,seed);
    seen.add(t.prompt+t.steps.map(x=>x.question).join());
    assert(t.prompt && t.steps.length);
    tasks++;
    for(const s of t.steps){
      assert(s.question && s.hint && s.explanation);
      assert.equal(L.diagnose(s,good(s)),'',JSON.stringify(s));
      assert(L.diagnose(s,bad(s)));
      if(s.choices)assert.equal(s.choices.length,new Set(s.choices).size,JSON.stringify(s));
      if(s.kind==='choice')for(const v of s.choices)if(v!==s.answer){
        const advice=L.diagnose(s,v);
        assert(advice && advice!==s.hint,id+'/'+level+' seed '+seed+' · '+v);
      }
      steps++;
    }
  }
  assert(seen.size>=6,id+'/'+level);
  const route=id+'/'+level;
  mount(route);
  const run=L.exportState().runs[route];
  for(const s of L.task(run.items[0]).steps) {
    answer(s,bad(s));
    assert(get('[role=status]').textContent,route);
    click('[data-help]');
    assert.equal(get('aside p').textContent,s.hint);
    click('[data-help]');
    assert.equal(get('aside:last-of-type p').textContent,s.explanation);
    answer(s,good(s));
    opened++;
  }
  assert.equal(run.items.length,6);
  assert(!L.correct(run.items[0]));
  assert(L.restore(copy(run)));
}
const stats={}, item={id:'p06',level:2};
for(const n of [0,1,2])L.record(stats,item,true,100);
assert(!L.mastered(stats.p06));
item.level=3;L.record(stats,item,true,100);
assert(L.mastered(stats.p06));
for(const n of [1,3,7,14]){
  assert(!L.due(stats,100+n-1).length);
  assert.equal(L.due(stats,100+n)[0],'p06');
  L.record(stats,item,true,100+n);
}
assert(!L.due(stats,150).length);
L.record(stats,item,false,150);
assert(!L.mastered(stats.p06));
assert.equal(stats.p06.due,151);
for(const route of ['chapter/1','chapter/2','chapter/3','chapter/4','mix','plus']){
  mount(route);
  const run=L.exportState().runs[route];
  assert(L.restore(copy(run)));
  assert.equal(new Set(run.items.map(x=>x.id)).size,run.items.length);
  const exam=route.startsWith('chapter');
  if (exam) {
    const forged=copy(run);
    forged.items[0].reveal=true;
    assert(!L.restore(forged));
  }
  for(const [i,x] of run.items.entries()){
    for(const [j,s] of L.task(x).steps.entries()){
      if(exam)assert(!get('[data-help]'));
      answer(s,exam&&!i&&!j?bad(s):good(s));
      if(get('[data-next]'))click('[data-next]');
    }
  }
  assert(get('.lab-score'));
  if(exam)assert.equal(L.exportState().scores[route.at(-1)].score,run.items.length-1);
  assert(L.restore(copy(run)));
}
assert(!L.restore({...copy(L.exportState().runs['p06/1']),route:'p99/1'}));
// A saved explanation belongs only to this attempt and must never be interpreted as HTML.
mount('p10/4');
const note=get('textarea');
note.value='<img src=x> моя идея';
note.dispatchEvent(new w.Event('input'));
const snapshot=copy(L.exportState());
w.localStorage.removeItem(L.storageKey);
L.importState(snapshot);
mount('p10/4');
assert.equal(get('textarea').value,note.value);
assert(!get('img'));
assert.deepEqual(copy(L.exportState().scores),snapshot.scores);
assert(get('[data-help]'));
const newer=copy(L.exportState());
newer.stats.p06.independent=0;
newer.stats.p06.total++;
w.localStorage.setItem(L.storageKey,JSON.stringify(newer));
click('[data-help]');
assert(get('[data-refresh]'));
assert.equal(L.exportState().stats.p06.independent,0);
mount('constructor');
assert(!get('form'));
console.log('PETERSON5_SERIES_OK',{tasks,steps,opened});
dom.window.close();
