import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { pair, audit, grade } from '../ege-baza/proportions/bank.mjs';
import { prompts, hints, feedback } from '../ege-baza/proportions/ru.mjs';

const expected = [
  [[8,18],[12,27],[8,50],[18,32]],
  [[26100,40000],[52200,50000],[34800,70000],[69600,30000]],
  [[16,4],[27,3],[20,5],[24,6]],
  [[225,160],[320,300],[375,240],[280,200]],
  [[4,360],[9,960],[12,240],[4,800]]
];
for(let i=0;i<4;i++) {
  for (const [n,cases] of expected.entries()) {
    const both=pair(n,i);
    assert.deepEqual(both.map(x=>x.answer),cases[i]);
    for (const card of both) {
      assert.ok(Number.isInteger(card.foil));
      assert.equal(grade(card,String(card.foil)),card.trap);
      assert.equal(grade(card,card.answer+',0'),'correct');
      for(const v of ['','12,','-']) assert.equal(grade(card,v),'incomplete');
      for(const text of [prompts[card.id](card.params), hints[card.id](card.params),
        feedback(card,String(card.foil),card.trap)]) assert.ok(text && !/NaN|undefined/.test(text));
    }
  }
  [6,18,40000,4,150,3960].forEach((x,n)=>{
    const task=audit(n,i);
    assert.equal(grade(task,String(x*(i+1))),'correct');
    assert.equal(grade(task,String(task.foil)),[1,4].includes(n)?'correct':'cross_mult_trusted');
  });
}
const html=readFileSync('ege-baza/index.html','utf8');
const {window:w}=new JSDOM(html,{url:'https://mathexam.space/ege-baza/',runScripts:'outside-only'});
const {document:doc}=w;
const all=sel=>[...doc.querySelectorAll(sel)];
assert.equal(all('.base-sections section').length,21);
assert.equal(new Set(all('[data-topic-list] a').map(a=>a.href)).size,113);
assert.equal(all('.quick-ideas a').length,3);
assert.equal(all('#task-17 a').length,10);
assert.equal(all('#task-20 a').length,9);
assert.equal(all('h1').length,1);
assert.equal(JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'][1].itemListElement.length,21);
w.eval(readFileSync('ege-baza/progress.js','utf8'));
const {EgeProgress:db,localStorage:storage}=w;
assert.equal(db.key,'mathexam_ege_baza_progress_v2');
const oldStore='mathexam_ege_baza_progress_v1';
const progress={attemptsCount:1, status:'solved_independent',review:true,updatedAt:'2026-12-25T14:00:00Z'};
const previous=JSON.stringify({
  'lesson.percent':{...progress,source:'lesson',number:15,href:'https://example.org/'},
  'diagnostic.diag_g18_axis':{...progress,source:'diagnostic',number:18},
  'contrast.ratios-3':{...progress,source:'contrast',number:20},
  'lesson.budget':{...progress,source:'lesson',number:1,attemptsCount:0},
  'lesson.unknown':{...progress,source:'lesson',number:1},
  'lesson.axis':{...progress,source:'lesson',number:2},
});
storage.setItem(oldStore,previous);
for (const value of ['-', '7,', '7']) {
  storage.setItem('mathexam_base_diagnostic_v1_basic',JSON.stringify({stage:'question',answers:{diag_b01_buses:value}}));
  assert.equal(db.legacyDrafts()[0].href,'/ege-baza/?diagnostic=basic&resume=1');
}
const earlier=db.overview([]);
assert.equal(earlier.length,3);
assert(earlier.every(row=>row.legacy&&row.review&&row.lastAttemptAt));
assert.equal(earlier[0].href,'/ege-baza/path/index.html?experience=1#lesson=practice-percent-chain');
assert.equal(earlier[1].href,'/ege-baza/?diagnostic=advanced&resume=1&focus=diag_g18_axis');
assert.equal(earlier[2].href,'/ege-baza/?workshop=ratios&number=20');
const id='sample',view={pos:2,status:'viewed'};
db.record(id,view);
assert.equal(db.read()[id].attemptsCount,0);
db.record(id,{status:'needs_review',answer:''});
assert.equal(db.read()[id].status,'viewed');
db.record(id,{status:'needs_review',answer:'0'});
db.record(id,{status:'solved_with_hint',answer:'1'});
db.record(id,view);
const row=db.read()[id];
assert.equal(row.firstAnswer,'0');assert.equal(row.lastAnswer,'1');
assert.equal(row.status,'solved_with_hint');assert.equal(row.attemptsCount,2);
assert(!db.record('__proto__',view));
for(const raw of ['{','false','[]','null']){
  storage.setItem(db.key,raw);
  assert(!db.record('safe',view));
  assert.equal(storage.getItem(db.key),raw);
}
assert.equal(storage.getItem(oldStore),previous);
w.close();
console.log('Base entrance · 113 links, 21 groups, 40 problems, 24 drafts and safe progress OK');
