'use strict';
// Run with node scripts/check-skobki-report.cjs. Exercise the actual local
// journal, scoring and text formatter without a browser or a message recipient.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const html = readFileSync(join(__dirname, '../trainers/skobki-7.html'), 'utf8');
const source = html.slice(html.indexOf('const MathCheck ='), html.indexOf("root.addEventListener('input'"));
assert(source.includes('function buildReport('));
function trainer(snapshot) {
  const context = vm.createContext({
    root: {querySelector: () => ({close() {}})},
    localStorage: {getItem: () => snapshot || null}
  });
  return vm.runInContext(source + `
    draw=()=>{};expose=()=>{};tone=()=>{};sparkle=()=>{};
    ({
      task, run, verify, submit, review, selectSet, recordHelp, reportScopes, reportMath,
      reportSummary, reportEntry, details, initial, make, newQ, exams,
      save:()=>JSON.stringify(state), state:()=>state, setMode:i=>state.i=i,
      text:(key='current',name='')=>buildReport(reportScopes().find(g=>g.key===key),name)
    })`, context);
}
const attempt = (t,answer) => {
  if (typeof answer === 'number') t.task().sel = answer;
  else t.task().raw = answer;
  t.verify();
};
const expected = t => t.details(t.task().p).answer;
let t = trainer();
assert.equal(t.reportScopes().length,0);
attempt(t,0);
assert.match(t.text(), /3x²\+2/);
assert.doesNotMatch(t.text(), /3x²\+6x/); // pending work
attempt(t,1);
t=trainer(t.save());
assert.match(t.text(), /3x²\+2 → 3x²\+6x/);
assert.match(t.text(), /Множитель перед скобками/);
assert.equal(t.state().journal.length,1);
assert.equal(t.reportSummary(t.state().journal).corrected,1);
assert.equal(t.reportSummary(t.state().journal).solo,0);
assert(t.text('today','А. К.').includes('А. К.'));
assert(!t.save().includes('А. К.'));
t.review();
for (let n=0;n<2;n++) {
  attempt(t,expected(t));
  t.verify();
}
assert.match(t.text('today'), /Закреплено в повторении/);
assert.doesNotMatch(t.text('today').split('Что отработать').pop(),/Множитель перед скобками/);

// Confirming the exam is the only point at which its answers may enter a report.
t=trainer();
t.setMode(4);
['3x²+6x','−2a²−10a','8y²+12y','−5b²+5b','x³+4'].forEach((raw,i)=>t.run().qs[i].raw=raw);
assert.equal(t.reportScopes().length,0);
t.submit();
assert.match(t.text(),/Верно 3 из 5/);
assert.match(t.text(),/−2a²−10a → −2a²\+10a/);
assert.match(t.text(),/x³\+4 → x³\+4x²/);
assert.match(t.text(),/Правила знаков/);
t.submit();
assert.equal(t.state().journal.length,5);
t.state().journal[0].time=Date.now()-10*86400000;
assert.equal(t.reportScopes().find(s=>s.key==='week').rows.length,4);
assert.equal(t.reportScopes().find(s=>s.key==='history').rows.length,5);

// A previously checked attempt survives a replay but stays out of the new series.
t=trainer();
attempt(t,0);attempt(t,1);
t.selectSet(0,0,true);
attempt(t,1);
assert.doesNotMatch(t.text(),/3x²\+2/);
assert.match(t.text('today'),/3x²\+2/);
assert.equal(t.state().journal.length,2);
t=trainer();
t.run().idx=4;
attempt(t,'not-an-answer@example.invalid');
attempt(t,expected(t));
assert.doesNotMatch(t.text(), /example\.invalid/);
assert.match(t.text(), /Запись ответа/);
assert.equal(t.reportSummary(t.state().journal).solo,0);
assert.equal(t.reportSummary(t.state().journal).attempts,0);
assert.equal(t.reportSummary(t.state().journal).corrected,1);
assert.equal(t.reportMath('1234567890'),'');
assert.equal(t.reportMath(' 3х^2 + 2 '),'3x²+2');

// Do not equate a hint with a wrong answer. Multiple guided steps are one task.
t=trainer();
t.run().idx=2;
assert.equal(t.task().kind,'pieces');
while (!t.task().done) {
  t.task().help=1;
  t.recordHelp(t.task());
  attempt(t,t.task().opts.findIndex(o=>o.ok));
}
assert.equal(t.state().journal[0].helpTopics.length,3);
assert.equal(t.reportSummary(t.state().journal).help,1);
assert.equal(t.reportSummary(t.state().journal).attempts,0);
assert.equal(t.reportSummary(t.state().journal).solo,0);

// A failed numerical check and a mistaken inference are different difficulties.
t=trainer();
t.run().qs[0]=t.newQ(t.exams[0],'trial');
for (const code of ['value','proof']) {
  attempt(t,t.task().opts.findIndex(o=>!o.ok));
  assert.equal(t.state().journal[0].mistakes.at(-1).code,code);
  attempt(t,t.task().opts.findIndex(o=>o.ok));
}
assert.match(t.text(),/при x = 2/);
assert.equal(t.reportSummary(t.state().journal).attempts,2);

// Old local progress and malformed history do not prevent subsequent practice.
const saved=t.state();
for (const journal of [undefined, 'invalid', [{id:1,mistakes:[{code:'unexpected'}]}]]) {
  const upgraded=trainer(JSON.stringify({...saved,journal,reportSeq:null}));
  assert.equal(upgraded.state().stars,1);
  assert.equal(upgraded.reportScopes().length,0);
  upgraded.verify();
  upgraded.recordHelp(upgraded.task());
  assert.equal(upgraded.state().journal.length,1);
  assert.equal(upgraded.reportScopes()[0].rows.length,1);
}
t=trainer();
const first=t.task();
t.recordHelp(first);
for (let i=0;i<199;i++) t.reportEntry(t.make(t.exams[1]));
t.recordHelp(first);
t.reportEntry(t.make(t.exams[2]));
assert.equal(t.state().journal.length,200);
assert(t.state().journal.some(r=>r.id===first.reportId));
assert.equal(trainer(t.save()).state().journal.length,200);
console.log('SKOBKI_REPORT_OK');
