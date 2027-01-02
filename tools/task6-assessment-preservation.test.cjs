'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {createHash}=require('node:crypto');
const {restoreTask6Scoring,restoreTask6Page,restoreTask6Return}=require('./task6-assessment-preservation.cjs');
const {restoreFractionMultiplicationStep}=require('./task6-numerator-instruction.cjs');
const model=require('../oge/learning-map.js');
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');
const digest=text=>createHash('sha256').update(text,'utf8').digest('hex');
const file='trainers/oge-task6-fractions.html';
const live=read(file);
const {beforeMetadata}=require('./seo-preservation.cjs');
const html=beforeMetadata(file,live).toString('utf8');
test('only the exact SEO revision can invert the live task 6 head',()=>{
  assert.notEqual(live,html);
  assert.equal(digest(html),require('../assets/assistant/page-rollout.json').addedPages[file].afterSha256);
  const extra=live.replace('</head>','<script>void 0</script></head>');
  assert.notEqual(extra,live);
  assert.equal(beforeMetadata(file,extra).toString('utf8'),extra);
});
const engine=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const support=read('assets/oge-fractions-return.js');
test('the assessment inverse restores the complete 0d367a3 page and support script',()=>{
  assert.equal(digest(restoreTask6Page(html)),'92c28b210123e6151fab96b6845ac8605e23ccee677d585a2a60e3acecb7e4cf');
  assert.equal(digest(restoreTask6Return(support)),'85cdde870d07478670ac02f0d5e345d4eba7f5ee721d578f834481d0783973e8');
  assert.equal(digest(restoreFractionMultiplicationStep(restoreTask6Scoring(engine))),
    'fc2803edad40c7548979c656b37a2709a853f96467beb53ceb6144a779af0ce9');
});
test('the inverse rejects an altered grade, extra code, duplicates, changed bank or presentation',()=>{
  for(const [from,to] of [
    ["next.status='supported'","next.status='solved-first'"],
    ['guidedTasks.add(id);','guidedTasks.add(id);\n  guidedTasks.clear();'],
    ['  rememberGuidance();','  rememberGuidance();\n  rememberGuidance();'],
    ['097E41','097E42'],
    ['  if(task6Lesson)return false;',''],
    ['setupTask6Lesson();',''],
    ['  task6Lesson=true;','  task6Lesson=false;'],
    ['.dot.h{background:#4367a5}','.dot.h{background:red}'],
    ['↻ после ошибок · ◇ с помощью · 👁','↻ после ошибок · 👁'],
  ]){
    const tampered=html.replace(from,to);assert.notEqual(tampered,html,from);
    assert.throws(()=>restoreTask6Page(tampered),/task 6/i);
  }
  for(const change of [support.replace('if(temporary)return null;',''),support.replace('if(temporary)return false;',''),support.replace('rememberGuidance();',''),support+'\nvoid 0;']){
    assert.notEqual(change,support);assert.throws(()=>restoreTask6Return(change),/task 6/i);
  }
});
function result(values,laterReveal=false){
  const key='mathExam.oge6.practice.v1';
  const tasks=JSON.parse(html.match(/const TASKS = (\[.*?\]);/s)[1]);
  const order=tasks.flatMap((t,i)=>t.cat==='bank'?[i]:[]);
  const records={};
  values.forEach((status,i)=>{records[order[i]]={status,wrongAttempts:status==='solved-retry'?1:0,answerWasRevealed:laterReveal||status==='revealed'};});
  const data=JSON.stringify({v:1,cat:'bank',order,pos:0,records});
  const snapshot=model.snapshot({getItem:id=>id===key?data:null});
  assert.equal(snapshot.invalidData,false);
  return snapshot.steps.find(x=>x.id==='task-6');
}
test('course map separates attempts, guided solutions, reveals and skips in v1 sessions',()=>{
  const entry=result(['supported','revealed','skipped','solved-first','solved-retry']);
  assert.deepEqual(entry.fractionMarks,{first:1,retry:1,supported:1,revealed:1,skipped:1});
  assert.equal(entry.activity,2);assert.equal(entry.coverage.value,2);
  assert.match(entry.label,/с помощью 1/);assert.match(entry.label,/ответ показан 1/);
  const helped=result(['supported']);
  assert.equal(helped.started,true);assert.equal(helped.status,'practice');
  assert.equal(helped.activity,0);assert.equal(helped.coverage.value,0);
  assert.equal(helped.passed,false);
  assert.equal(result(['solved-first']).activity,1);
});
test('a later reveal cannot remove an earned result or credit an earlier reveal',()=>{
  const entry=result(['solved-first','solved-retry','supported','revealed'],true);
  assert.deepEqual(entry.fractionMarks,{first:1,retry:1,supported:1,revealed:1,skipped:0});
  assert.equal(entry.activity,2);assert.equal(entry.coverage.value,2);
});

test('new notation and feedback projection rejects unknown, removed or altered live changes',()=>{
  const {restoreTask6AnswerFormat}=require('./task6-assessment-preservation.cjs');
  assert.equal(digest(restoreTask6AnswerFormat(engine)),'9a4608b88ed4b9be2fbf775e1129cc40b0dad28d902d9a2f75fe21c7f740bf9c');
  for(const tampered of [
    engine.replace('if(formatIssue){showMessage(formatIssue,null);saveProgress();input.select();return;}','if(formatIssue){}'),
    engine.replace('let examNotation=false;','let examNotation=true;'),
    engine.replace('Число по модулю верно. Проверь знак на этом шаге.','Ответ неверен.'),
    engine.replace('return BigInt(n)!==0n','return BigInt(n)===0n')
  ]){
    assert.notEqual(tampered,engine);
    assert.throws(()=>restoreTask6AnswerFormat(tampered),/task 6/i);
  }
});
