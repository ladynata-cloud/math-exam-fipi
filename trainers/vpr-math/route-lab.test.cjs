'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const bank = require('./data');
const core = require('./core');
const coverage = require('./content/coverage.json');
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8');
const html = read('index.html');
const scripts = [...html.matchAll(/<script src="\.\/([\w.-]+\.js)\?/g)].map(m=>read(m[1]));
const key = 'mathexam.vpr2027.offline.v1';
const tasks = new Map(bank.lessons.flatMap(l=>l.tasks.map(t=>[t.id,t])));

function open(t,query,seed) {
  const {window:w}=new JSDOM(html,{url:'https://mathexam.space/trainers/vpr-math/index.html?'+query,runScripts:'outside-only',pretendToBeVisual:true});
  t.after(()=>w.close());
  w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
  if(seed)w.localStorage.setItem(key,JSON.stringify(seed));
  const find=q=>w.document.querySelector(q);
  const click=q=>find(q).click();
  for(const script of scripts)w.eval(script);
  const snapshot=()=>w.VPRApp.snapshot();
  function answer(text) {
    const field=find('[data-answer=quick]');
    field.value=text;
    field.dispatchEvent(new w.Event('input',{bubbles:true}));
    click('[data-quick-form] [type=submit]');
  }
  return {w,find,click,snapshot,answer};
}

test('all seven short checks validate open answers, defer feedback and preserve the full test',t=>{
  for(const route of bank.routes) {
    const id=route.id;
    const ui=open(t,'view=quick&route='+id);
    ui.click('[data-quick=start]');
    const before=ui.snapshot().quick[id];
    assert.equal(before.ids.length,5);
    ui.answer('1/0');
    assert.equal(ui.snapshot().quick[id].index,0);
    assert.equal(ui.find('.feedback').hidden,false);
    for (const [i,taskId] of before.ids.entries()) {
      const step=tasks.get(taskId).steps.at(-1);
      assert.notEqual(step.answer.kind,'choice');
      if(step.answer.kind==='number')assert.equal(ui.find('.step h3').textContent,'Твой ответ');
      assert.equal(ui.find('.written-check,.result-item,.solution-note'),null);
      if(!i)ui.click('[data-quick=skip]');
      else ui.answer(i===1?'9999999':core.format(step.answer,step.options));
    }
    assert.equal(ui.find('[data-quick-result]').dataset.quickResult,'wrong');
    assert.equal(ui.w.document.querySelectorAll('[data-quick-result=ok]').length,3);
    assert.equal(ui.w.document.querySelectorAll('[data-quick-result=missed]').length,1);
    const result=ui.snapshot();
    assert.deepEqual(Object.keys(result.achievements),[]);
    assert.deepEqual(Object.keys(result.learning.verified),[]);
    assert.deepEqual(Object.keys(result.diagnostics),[]);
    assert(before.ids.every(task=>result.learning.exposed[task]));
    assert.deepEqual(ui.w.VPRApp.sanitize(result).quick,result.quick);
    ui.click('[data-quick=start]');
    assert(ui.snapshot().quick[id].ids.every((task,i)=>task!==before.ids[i]));
  }
});

test('saved answers resume, common answers transfer only by choice and a forged task is rejected',t=>{
  for(const route of ['g7','g8']) {
    const query='route='+route+'&view=quick';
    const first=open(t,query);
    first.click('[data-quick=start]');
    first.answer('− 1 1⁄2');
    const second=open(t,query,first.snapshot());
    assert.equal(second.snapshot().quick[route].index,1);
    for(let i=0;i<4;i++)second.click('[data-quick=skip]');
    const up=open(t,query.replace(route,route+'u'),second.snapshot());
    assert.equal(up.snapshot().quick[route+'u'],undefined);
    up.click('[data-quick=common]');
    const saved=up.snapshot(),a=saved.quick[route],b=saved.quick[route+'u'];
    assert.equal(b.index,4);
    assert.deepEqual(a.ids.slice(0,4),b.ids.slice(0,4));
    assert.notEqual(a.ids[4],b.ids[4]);
    assert.equal(b.answers[0],a.answers[0]);
    b.ids[1]='g5-parts-3';
    assert.equal(up.w.VPRApp.sanitize(saved).quick[route+'u'],undefined);
  }
});

test('course numbers follow source parts, and copies exclude notes, hashes and tracking fields',async t=>{
  for(const route of coverage.routes) {
    const ui=open(t,'route='+route.route_id+'&return=secret');
    ui.click('[data-catalog=numbers]');
    assert.equal(ui.find('[data-catalog-view=numbers]').hidden,false);
    const rows=[...ui.w.document.querySelectorAll('[data-vpr-part]')];
    assert.equal(rows.length,route.slots.length);
    for(const [i,slot] of route.slots.entries()) {
      assert.equal(rows[i].dataset.vprPart,String(slot.official_part));
      assert.equal(rows[i].querySelector('strong').textContent,'№ '+slot.number);
      assert(rows[i].textContent.includes(slot.official_category));
      assert.equal(rows[i].querySelectorAll('a').length,slot.lesson_ids.length);
      for(const a of rows[i].querySelectorAll('a')) {
        const params=new URL(a.href).searchParams;
        if(params.has('task'))assert(slot.evidence_task_ids.includes(params.get('task')));
      }
    }
    let url;
    ui.w.navigator.clipboard={writeText:async value=>{url=value;}};
    ui.click('[data-copy-vpr]');
    assert.equal(url,rows[0].querySelector('a').href);
    assert.doesNotMatch(url,/secret|return|#/);
    ui.click('[data-catalog=topics]');
    assert.equal(ui.find('[data-catalog-view=topics]').hidden,false);
  }
});

test('board keeps personal controls out, malformed units or tuple separators do not cost a try',t=>{
  const board=open(t,'route=g5&view=quick&board=1');
  assert.equal(board.find('[data-quick],[data-copy-vpr],.vpr-discover,.written-check'),null);
  assert.equal(board.w.localStorage.getItem(key),null);
  const pair={kind:'tuple',values:[9,144]};
  for(const val of ['9, 144','9,144'])assert.equal(core.judge(pair,val).valid,false);
  assert.equal(core.judge(pair,'9; 144').correct,true);
  assert.equal(core.judge({kind:'number',value:24},'24 см²').valid,false);
  assert.equal(core.number('— 1 1⁄2'),-1.5);
});

test('a solo proof keeps explanations behind self-check, including intermediate steps',t=>{
  const id='g7u-integer-reasoning-5', task=tasks.get(id);
  const ui=open(t,'route=g7u&task='+id+'&mode=solo');
  for(const [index,step] of task.steps.entries()) {
    assert.equal(step.answer.kind,'choice');
    ui.click('[data-choice="'+step.answer.value+'"]');
    ui.click('[data-action=check]');
    assert.equal(ui.find('.solution-note'),null);
    assert.equal(ui.w.document.querySelectorAll('.step.done').length,index+1);
  }
  const previous=ui.snapshot();
  assert.equal(ui.find('.written-solution').hidden,true);
  ui.click('[data-written-action=check]');
  assert.equal(ui.find('.written-solution').open,false);
  assert.equal(ui.find('[data-written-action=compare]').hidden,false);
  ui.click('[data-written-action=compare]');
  assert.equal(ui.find('.written-solution').open,true);
  ui.click('[data-wrong=true]');
  ui.click('[data-written-action=confirm-peer]');
  assert.equal(ui.snapshot().written[id],undefined);

  ui.click('input[value=setup]');
  ui.click('input[value=reason]');
  ui.click('[data-line=trap]');
  ui.click('[data-line="1"]');
  ui.click('[data-line="2"]');
  assert.equal(ui.find('.written-feedback').textContent,'');
  ui.click('[data-written-action=check]');
  assert.equal(ui.find('.written-solution').open,false);
  assert.equal(ui.find('.written-proof li'),null);
  ui.click('[data-line="0"]');
  ui.click('[data-written-action=again]');
  for(const value of ['0','1','2']) {
    const selector='[data-line="'+value+'"]';
    assert.equal(ui.find(selector).hidden,false);
    ui.click(selector);
  }
  ui.click('[data-written-action=check]');
  assert.equal(ui.find('.written-solution').open,true);
  ui.click('[data-wrong=false]');
  ui.click('[data-written-action=confirm-peer]');
  assert.equal(ui.snapshot().written[id],undefined);
  ui.click('[data-wrong=true]');
  assert.equal(ui.snapshot().written[id],undefined);
  ui.click('[data-written-action=confirm-peer]');
  assert.equal(ui.find('.written-fix').hidden,false);
  assert.match(ui.find('[data-writing]').textContent,/Запись проверена/);
  const reviewed=ui.snapshot();
  assert.ok(reviewed.written[id]>0);
  assert.deepEqual(reviewed.achievements,previous.achievements);
  assert.deepEqual(reviewed.learning.verified,previous.learning.verified);
  const raw=JSON.parse(ui.w.localStorage.getItem(key));
  assert.equal(raw.written[id],reviewed.written[id]);
  const restored=open(t,'route=g7u&task='+id+'&mode=solo',raw);
  assert.equal(restored.snapshot().written[id],reviewed.written[id]);
  assert.match(restored.find('[data-writing]').textContent,/Запись проверена/);
  assert.equal(restored.find('.written-solution').open,false);
});

test('a worked solution shows its final calculation once', t=>{
  const ui=open(t,'route=g5&task=g5-parts-4&mode=solo');
  const field=ui.find('[data-answer=task]');
  field.value='40';
  field.dispatchEvent(new ui.w.Event('input',{bubbles:true}));
  ui.click('[data-action=check]');
  ui.click('input[value=setup]');
  ui.click('[data-written-action=check]');
  assert.match(ui.find('.written-feedback').textContent,/1 из 2/);
  const solution=ui.find('.written-solution').textContent;
  assert.equal(solution.split(tasks.get('g5-parts-4').finalExplanation).length,2);
});
