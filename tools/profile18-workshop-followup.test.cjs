'use strict';
// Run with node tools/profile18-workshop-followup.test.cjs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const base=path.join(__dirname,'../ege-profil/trainers/parameters-18');
const read=f=>fs.readFileSync(path.join(base,f),'utf8');
const dom=new JSDOM(read('workshop.html'),{url:'https://mathexam.space/ege-profil/trainers/parameters-18/workshop.html#start',runScripts:'outside-only'});
const w=dom.window,d=w.document,$=id=>d.getElementById(id);
w.scrollTo=()=>{};
w.HTMLElement.prototype.scrollIntoView=function(){};
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
w.HTMLDialogElement.prototype.close=function(){this.open=false};
w.eval(['bank.js','checker.js','plots.js','transfer.js','../../method-transfer.js','workshop.js'].map(read).join('\n')+'\nglobalThis.localBank=parameterTasks;globalThis.names=parameterStepNames;');
const all=[...w.localBank,...w.MathTransfer18];
const visit=hash=>{w.history.replaceState(null,'','#'+hash);w.dispatchEvent(new w.Event('hashchange'))};
const enter=(value,input=$('answer'))=>{
  assert.ok(input);
  input.value=value;
  input.dispatchEvent(new w.Event('input'));
  input.form.requestSubmit();
};
const record=key=>JSON.parse(w.localStorage.getItem('MathExam.p18.practice.v1.'+key));
const saved=id=>JSON.parse(w.localStorage.getItem('mathexam.method-search.v1.'+id));
const match=(v,expected,n)=>assert.equal(w.formatFeedback(v,expected,n),'',n+' '+v);
const wrong=(v,expected,n)=>assert.equal(w.sameAnswer(v,expected,n),false,n+' '+v);
assert.equal(all.length,100);
assert.equal(Object.keys(w.names).length,100);
let typed=0,choice=0;
for(const t of all){
  assert.equal(w.names[t.id].split(' ').length,t.steps.length,t.id);
  const target=w.parameterVariable(t);
  match(t.answer,t.answer,target);
  wrong('z∈'+t.answer,t.answer,target);
  t.steps.forEach((s,i)=>{
    const n=w.parameterVariable(t,i);
    assert.ok(w.parameterRetry(t,i).trim(),t.id);
    assert.equal(n==='-',s.length===7,t.id);
    if(n==='-'){choice++;return}
    typed++;
    match(s[1],s[1],n);
    if(n!=='_')match(n+'∈'+s[1],s[1],n);
    const bad=(n==='x'?'a':'x')+'∈'+s[1];
    wrong(bad,s[1],n);
    assert.ok(w.parameterFormatError(bad,s[1],n),t.id);
  });
}
assert.equal(typed,447);
assert.equal(choice,43);
const magnitude='(5/2;3) ∪ (3;7/2] ∪ {4}',full='{-4} ∪ [-7/2;-3) ∪ (-3;-5/2) ∪ '+magnitude;
for(const v of [magnitude,'b = |a| ∈ '+magnitude,'b ∈ '+magnitude,'|a| ∈ '+magnitude,'a∈'+full,full,'5/2<b<3 или 3<b≤3,5 или b=4']){
  match(v,magnitude,'|a|');match(v,'|a|∈'+magnitude);
}
for(const v of ['b∈'+full,'a∈'+magnitude,'x∈'+magnitude,'b∈(5/2;7/2] ∪ {4}','b=4 или a=−4'])wrong(v,magnitude,'|a|');
for(const [v,k,n] of [['u>0','(0;+∞)','u'],['−1 ≤ u ≤ 3','[-1;3]','u'],['0<u','(0;+∞)','u'],['s∈[-2;2]','[-2;2]','s'],['D=12','12','d'],['|x| = 3','3','|x|'],['a={2;3}','{2;3}','a']])match(v,k,n);
match('a∈(0;1) или a∈(2;3)','(0;1) ∪ (2;3)','a');
wrong('a∈(0;1) или x∈(2;3)','(0;1) ∪ (2;3)','a');
wrong('x∈'+full,'|a|∈'+magnitude);
assert.ok(d.querySelector('header a[href="school.html"]'));
visit('methods');
const method=d.querySelector('.methods a[href="#alg1"]');
method.addEventListener('click',e=>e.preventDefault());method.click();
assert.equal(record('exam.alg1').help,true);
visit('q6');$('beginSteps').click();
d.querySelector('[data-choice="1"]').click();$('next').click();
enter('a=4');assert.match($('feedback').textContent,/с n/);assert.equal(record('work.q6').errors,0);
enter('n=4');$('next').click();enter('n=3');$('next').click();enter('n=2');$('next').click();
enter('b∈'+magnitude);assert.ok($('next'));
visit('solo/q6');enter('b∈'+magnitude);assert.equal(record('result.q6').assisted,1);
visit('start');$('beginSteps').click();enter('2');assert.ok($('feedback').textContent.includes(all[0].steps[0][5]));
visit('map');visit('start');enter('n=4/2');
assert.match($('feedback').textContent,/тот же ответ/);
assert.match($('feedback').textContent,/a = −1/);
$('retryNote').click();assert.equal(d.activeElement,$('note'));
$('hint').click();$('hint').click();assert.equal($('feedback').textContent,'');
assert.equal(record('work.start').help,true);assert.equal(record('exam.start').help,true);
enter('0');$('next').click();assert.equal(record('work.start').lastWrong,'');
assert.ok(!$('retryNote'));assert.equal($('feedback').textContent,'');
visit('solo/fold');enter('1/0');enter('s=2');assert.equal(record('exam.fold').errors,0);
enter('123');enter('123');assert.ok($('retryNote'));assert.equal(record('exam.fold').help,false);
$('getIdea').click();assert.ok($('feedback').textContent.includes(all[1].signal));
$('getIdea').click();assert.equal($('feedback').textContent,'');
visit('review');assert.ok(d.querySelector('a[href="school.html#review"]'));
assert.ok(d.querySelector('a[href="#redo/solo/fold"]'));
visit('solo/fold');assert.match($('step').textContent,/После подсказки/);
enter(all[1].answer);assert.equal(record('result.fold').assisted,1);
$('again').click();assert.equal($('answer').value,'');
assert.equal($('feedback').textContent,'');assert.match($('step').textContent,/Повтор без подсказок/);
enter(all[1].answer);assert.equal(record('result.fold').exam,1);
// A completed guided example automatically creates an assisted draft.
// The scheduled independent review must not inherit that old help.
visit('cubic');$('beginSteps').click();
for(const s of all[2].steps){enter(s[1]);$('next').click()}
assert.equal(record('exam.cubic').help,true);
const oldTime=w.Date.now;
w.Date.now=()=>oldTime()+86400001;
visit('review');assert.ok(d.querySelector('a[href="#redo/solo/cubic"]'));
visit('redo/solo/cubic');assert.equal(record('exam.cubic').help,false);
assert.match($('step').textContent,/Повтор без подсказок/);
assert.equal($('answer').value,'');
w.Date.now=oldTime;
w.MathTransfer.open(18,'','P25');
const ui=d.querySelector('dialog[data-method-search]').firstElementChild.shadowRoot;
const q=s=>ui.querySelector(s),part=v=>enter(v,q('#part')),result=v=>enter(v,q('#result'));
result('s=-1');assert.equal(saved('P25').errors,0);
result('5');result('10/2');assert.ok(q('#noteResult'));assert.equal(saved('P25').level,0);
q('#hint').click();q('#toggleClue').click();assert.ok(!q('#clue'));assert.equal(saved('P25').level,1);
q('#walk').click();part('p=-1');assert.equal(saved('P25').n,1);
part('a∈[-2;2]');assert.equal(saved('P25').stepErrors,0);assert.match(q('#partForm [role=status]').textContent,/с s/);
part('s=0');part('0');assert.match(q('#partForm [role=status]').textContent,/тот же ответ/);
assert.match(q('#partForm [role=status]').textContent,/s² − 4p/);q('#notePart').click();assert.equal(ui.activeElement,q('#plan'));
part('−2≤s≤2');assert.equal(saved('P25').n,2);assert.equal(saved('P25').stepErrors,0);
assert.ok(!q('#notePart,#clue'));
result('a=-1');assert.match(q('#confirmed').textContent,/с опорой/);
q('#similar').click();assert.ok(q('nav').textContent.includes('P26'));
assert.ok(!q('#clue,#part,#sample'));assert.equal(q('#plan').value,'');
w.MathTransfer.open(18,'','P25');q('#again').click();q('#reset').click();
assert.ok(!q('#clue,#part,#sample'));assert.equal(q('#result').value,'');
result('-1');assert.match(q('#confirmed').textContent,/повторно/);
// Walk through each guided step in a clean browser. A second error must
// provide a next action, then disappear once the correct step is complete.
const fresh=new JSDOM(read('workshop.html'),{url:w.location.href,runScripts:'outside-only'});
const tab=fresh.window,doc=tab.document;
tab.scrollTo=()=>{};tab.HTMLElement.prototype.scrollIntoView=()=>{};
tab.HTMLDialogElement.prototype.showModal=function(){this.open=true};
tab.eval(['bank.js','checker.js','plots.js','transfer.js','../../method-transfer.js','workshop.js'].map(read).join('\n'));
function submit(field,v){
  field.value=v;
  field.dispatchEvent(new tab.Event('input'));
  field.form.requestSubmit();
}
let retries=0;
for(const t of all){
  if(t.id.startsWith('P')){
    tab.MathTransfer.open(18,'',t.id);
    const frame=doc.querySelector('dialog[data-method-search]').firstElementChild.shadowRoot;
    const find=selector=>frame.querySelector(selector);
    find('#walk').click();
    for(const step of t.steps){
      assert.ok(!find('#notePart'),t.id);
      submit(find('#part'),'-987654');submit(find('#part'),'-987654');
      assert.ok(find('#notePart'),t.id);
      assert.ok(find('#partForm [role=status]').textContent.includes(step[2]),t.id);
      submit(find('#part'),step[1]);retries++;
    }
    assert.ok(!find('#part,#notePart'));
  }else{
    tab.history.replaceState(null,'','#'+t.id);tab.dispatchEvent(new tab.Event('hashchange'));
    const field=id=>doc.getElementById(id);
    field('beginSteps').click();
    for(const step of t.steps){
      assert.ok(!field('retryNote'),t.id);
      const send=i=>step.length===7?doc.querySelector('[data-choice="'+i+'"]').click():submit(field('answer'),step[i]);
      send(4);send(4);
      assert.ok(field('retryNote'),t.id);
      assert.match(field('feedback').textContent,/тот же ответ/);
      assert.ok(!field('next'));
      send(1);field('next').click();retries++;
    }
  }
}
assert.equal(retries,490);
fresh.window.close();dom.window.close();
console.log('PROFILE18_FOLLOWUP_OK',all.length,typed,choice,retries);
