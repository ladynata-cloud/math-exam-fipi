'use strict';
// Exercise the actual form handlers. Keep this suite independent of the board and of pupil data.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const dom=new JSDOM(read('index.html'),{url:'https://school.test/#lab',runScripts:'outside-only'});
const w=dom.window, host=w.document.getElementById('main');
w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
for (const file of ['math.js','data.js',...[...w.document.querySelectorAll('script[src^="series/"]')].map(s=>s.getAttribute('src').split('?')[0])])
  w.eval(read(file));
const L=w.P5Lab, rng=L.rng(20261217);
w.Math.random=()=>rng(0,2147483646)/2147483647;
const current=()=>L.records.current();
const get=s=>host.querySelector(s);
const click=s=>{assert(get(s),s);get(s).click();};
const mount=r=>L.mount(host,r,String);
const reset=(data={})=>{w.localStorage.setItem(L.storageKey,JSON.stringify(data));L.records.fresh();};
const good=s=>s.kind==='set'?s.answer.slice().reverse().join(' '):s.answer;
const bad=s=>s.kind==='order'?s.answer.slice().reverse():s.kind==='choice'?s.choices.find(v=>v!==s.answer):'99999999';
function fill(selector,value) {
  const field=get(selector);
  field.value=value;
  field.dispatchEvent(new w.Event('input',{bubbles:true}));
}
function submit(s,v=good(s)) {
  if(s.kind==='order'){
    while(get('[data-remove]')) click('[data-remove]');
    for(const a of v) click('[data-add="'+s.choices.indexOf(a)+'"]');
  }else if(s.kind==='choice')click('input[value="'+s.choices.indexOf(v)+'"]');
  else fill('input[name=value]',v);
  click('button[type=submit]');
}
const run=r=>current().runs[r];
function solve(item) {
  for(const step of L.task(item).steps.slice(item.answers.length)) submit(step);
}
function fixed(id,level,seed) {
  const route=id+'/'+level, series=L.plan(route,{});
  series.items[0].seed=seed;
  reset({runs:{[route]:series}});
  mount(route);
  return run(route).items[0];
}
assert.equal(L.soloBank.size,43);
let generated=0,choices=0;
for(const id of L.ids) {
  const distinct=new Set();
  for(let seed=1;seed<=100;seed++) {
    const t=L.solo(id,seed), s=t.steps[0];
    assert.equal(t.steps.length,1);
    assert(t.prompt && s.question && s.hint && s.explanation);
    assert(!/undefined|NaN|\[object Object\]/.test(JSON.stringify(t)),id);
    assert.equal(L.diagnose(s,good(s)),'',id+' seed '+seed);
    assert(L.diagnose(s,bad(s)),id+' seed '+seed);
    if (s.choices) assert.equal(new Set(s.choices).size,s.choices.length);
    if (s.kind==='choice') for(const v of s.choices) if(v!==s.answer) {
      const advice=L.diagnose(s,v);
      assert(advice&&advice!==s.hint,id+' '+seed+' '+v);
      choices++;
    }
    distinct.add(t.prompt);
    generated++;
  }
  assert(distinct.size>=8,id);
  reset();
  const route='solo/'+id;
  mount(route);
  const x=run(route).items[0],s=L.task(x).steps[0];
  assert(!get('.lab-solution,.lab-tip,.lab-reflect,legend small'));
  click('button[type=submit]');
  assert.match(get('[role=status]').textContent,/не засчитан/);
  if (s.kind==='number'||s.kind==='set')submit(s,'3 / 0');
  assert(!current().stats[id] && !x.wrong.some(Boolean));
  const wrong=bad(s);
  submit(s,wrong);
  const message=get('[role=status]').textContent;
  assert.equal(message,L.diagnose(s,wrong));
  assert(current().stats[id].struggling && !current().stats[id].total);
  assert(!L.progressView().includes('0 из 0'));
  mount(route);
  assert.equal(get('[role=status]').textContent,message);
  click('[data-help]');
  assert.equal(get('.lab-tip p').textContent,s.hint);
  click('[data-help]');
  assert.equal(get('.lab-solution p').textContent,s.explanation);
  fill('textarea','<b>идея</b>');
  const old=get('form');
  submit(s);
  old.dispatchEvent(new w.Event('submit',{cancelable:true}));
  assert(get('.lab-score') && !get('.lab-note b b'));
  assert.equal(current().stats[id].solo.total,1);
  assert.equal(current().stats[id].solo.independent,0);
  assert.match(host.textContent,/Первая ошибка/);
  click('[data-new]');
  assert.notEqual(L.signature(x),L.signature(run(route).items[0]));
  solve(run(route).items[0]);
  assert.equal(current().stats[id].solo.independent,1);
  assert.equal(current().stats[id].solo.total,2);
  assert.equal(current().history.length,1);
  mount('history/0');
  assert(get('.lab-note').textContent.includes('<b>идея</b>'));
  assert(!get('[data-new]'));
}
reset();mount('thinking');
const series=run('thinking');
assert(L.restore(series));
for (const id of ['p06','p07','p10']) assert(series.items.some(x=>x.id===id));
for(const x of series.items) {
  assert(x.solo && !get('.lab-reflect'));
  solve(x);
  assert(get('.lab-reflect'));
  if(get('[data-next]'))click('[data-next]');
}
assert.equal(host.querySelectorAll('.lab-reflect').length,6);
assert(L.restore(series).items.every(L.correct));
assert(!L.restore({...series,items:series.items.slice(1)}));
const truth=fixed('p07',4,1);
click('[data-idea]');
for(const n of [0,1,1,2])click('[data-cell="'+n+'"]');
assert.equal(get('[data-sum="0"]').textContent,'2');
assert(truth.help && truth.scaffolded);
mount('p07/4');
assert.equal(get('[data-cell="1"]').textContent,'Нет');
const square=fixed('p11',4,2);
click('[data-idea]');click('[data-toggle="0"]');
assert(square.scratch.startsWith('1'));
mount('p11/4');
assert.equal(get('[data-stroke="0"]').getAttribute('visibility'),'visible');
const digits=fixed('p06',1,1);
submit(L.task(digits).steps[0]);
for(const n of [3,5,5,3]) click('[data-key="'+n+'"]');
assert.equal(get('input').value,'35 53');
click('[data-undo]');
assert.equal(get('input').value,'35 5');
fixed('p10',4,1);
click('[data-help]');
for(let i=0;i<3;i++) {
  solve(run('p10/4').items[i]);
  if(i<2) click('[data-next]');
}
assert(get('[data-finish]'));
mount('');mount('p10/4');click('[data-finish]');
assert.equal(run('p10/4').items.length,3);
assert(L.records.finished(run('p10/4')));
const stats={};
for(let i=1;i<=7;i++)L.record(stats,{id:'p0'+i,level:3,seed:i,solo:true},true,L.day()-1);
reset({stats});
mount('review/p07');
fill('textarea','мой черновик');
mount('review/p06');
assert.equal(run('review').items[0].note,'мой черновик');
assert.equal(run('review').items[1].id,'p06');
for(const x of run('review').items) {
  solve(x);
  if(get('[data-next]'))click('[data-next]');
}
assert.equal(L.due(current().stats).length,1);
mount('history');
assert(get('a[href="#lab/history/review"]'));
mount('history/review');
assert(get('.lab-score')&&!get('form'));
mount('review');
assert.equal(run('review').items.length,1);
assert.equal(current().history.length,1);
const altered=JSON.parse(w.localStorage.getItem(L.storageKey));
altered.runs.mix=L.plan('mix',altered.stats);
w.localStorage.setItem(L.storageKey,JSON.stringify(altered));
fill('textarea','не потерять текст');
assert(get('[data-refresh]'));
assert.equal(get('textarea[readonly]').value,'не потерять текст');
click('[data-refresh]');
assert(run('mix'));
// An unused guided problem must not replace a newly earned solo review.
const oldStats={};
L.record(oldStats,{id:'p06',level:2,seed:1},true,L.day()-1);
reset({stats:oldStats});
mount('review/p06');
assert(!run('review').items[0].solo);
mount('solo/p06');
solve(run('solo/p06').items[0]);
current().stats.p06.due=L.day();
mount('review/p06');
assert(run('review').items[0].solo);
solve(run('review').items[0]);
assert(!L.due(current().stats).length);
// If a new date arrives midway through a review, keep the earlier report.
const overdue={};
for (const id of ['p01','p02','p03']) L.record(overdue,{id,level:2,seed:1},true,L.day()-1);
reset({stats:overdue});
mount('review/p01');
solve(run('review').items[0]);
current().stats.p01.due=L.day();
mount('review/p01');
assert.equal(run('review').items[0].id,'p01');
assert.equal(current().history.length,1);
assert(L.records.finished(current().history[0]));
assert(L.restore(current().history[0]));
// In a new variant each equation describes a different initial difference.
// Preserve the text the learner actually saw when restoring an earlier draft.
const legacy=L.plan('p03/4',{});
const archivedChoice='x − 6 + 12 = y + 6';
const first=legacy.items[0];
first.seed=11;
assert(!L.task(first).steps[0].choices.includes(archivedChoice));
first.draft=archivedChoice;
reset({runs:{'p03/4':legacy}});
mount('p03/4');
assert.equal(get('input:checked + span').textContent,archivedChoice);
click('button[type=submit]');
assert.match(get('.lab-error').textContent,/разницу/);
assert(L.restore(run('p03/4')));
for(let seed=1;seed<=200;seed++) {
  const labels=L.generate('p03',4,seed).steps[0].choices;
  const differences=labels.map(v=>{
    const [left,right]=v.split(' = ');
    const constant=expr=>[...expr.matchAll(/([+−]) (\d+)/g)].reduce((n,[,sign,d])=>n+(sign==='+'?1:-1)*Number(d),0);
    return constant(right)-constant(left);
  });
  assert.equal(new Set(differences).size,labels.length,'p03/4 seed '+seed);
}
console.log('PETERSON5_INDEPENDENT_OK',{generated,choices,topics:L.ids.length});
w.close();
