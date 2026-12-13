'use strict';
(async function run(){
 const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
 const {JSDOM}=require('jsdom');
 const base=path.join(__dirname,'../ege-profil/trainers/parameters-18');
 const read=f=>fs.readFileSync(path.join(base,f),'utf8');
 const items=vm.runInNewContext(read('bank.js')+'\nparameterTasks;');
 assert.equal(items.length,60);
 assert.equal(new Set(items.map(t=>t.id)).size,60);
 const dom=new JSDOM(read('workshop.html'),{url:'https://mathexam.space/ege-profil/trainers/parameters-18/workshop.html#start',runScripts:'outside-only'});
 const w=dom.window,d=w.document;
 w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
 const $=id=>d.getElementById(id);
 const goto=hash=>{w.history.replaceState(null,'','#'+hash);w.dispatchEvent(new w.Event('hashchange'));};
 const enter=s=>{const a=$('answer');assert.ok(a,'ожидалось поле ввода');a.value=s;a.dispatchEvent(new w.Event('input'));$('entry').requestSubmit();};
 w.localStorage.setItem('MathExam.p18.practice.v1.work.start','{"i":-100,"note":"</textarea><img src=x>","value":"\\" onmouseover=1","checked":"x"}');
 w.localStorage.setItem('mathExamCourseProgress.v1','{"preserve":17}');
 w.eval(['bank.js','checker.js','plots.js','workshop.js'].map(read).join('\n'));
 assert.ok(!d.querySelector('img,[onmouseover]'));
 enter('2');assert.ok($('feedback').textContent.includes(items[0].steps[0][5]));
 $('hint').click();assert.ok($('show'));$('show').click();$('next').click();
 goto('map');assert.equal(d.querySelectorAll('.card').length,60);
 goto('start');assert.match($('step').textContent,/Шаг 2/);
 w.localStorage.removeItem('MathExam.p18.practice.v1.work.start');
 w.dispatchEvent(new w.Event('storage'));
 goto('methods');
 assert.equal(new Set([...mainLinks()].map(a=>a.hash)).size,60);
 function mainLinks(){return d.querySelectorAll('.methods a');}
 let count=0,plots=0,typed=0;
 for(const t of items){
  goto(t.id);
  assert.equal($('question').textContent.length>0,true,t.id);
  if(d.querySelector('.pl-report')){plots++;for(const b of d.querySelectorAll('[data-pl-a]')){b.click();assert.ok(!/NaN|undefined|Infinity/.test($('plot').innerHTML));}}
  for(const s of t.steps){
   assert.ok([6,7].includes(s.length)&&s.every(v=>typeof v==='string'&&v.trim()),t.id);
   if(s.length===6){enter(s[4]);typed++;}
   else {assert.equal(new Set([s[1],s[4],s[6]]).size,3,t.id);d.querySelector('[data-choice="4"]').click();}
   assert.ok(!$('next'),t.id+' ошибочный ответ '+s[4]);
   assert.ok($('feedback').textContent.length>0);
   if(s.length===6)enter(s[1]);else d.querySelector('[data-choice="1"]').click();
   assert.ok($('next'),t.id+' '+s[0]+' '+$('feedback').textContent);
   $('next').click();count++;
  }
  assert.equal(d.querySelectorAll('.result .lines li').length,t.steps.length);
  assert.ok(!/NaN|undefined/.test(d.querySelector('figure').innerHTML));
  goto('solo/'+t.id);
  assert.equal(d.querySelectorAll('.pl-report,.lines,#hint,#why').length,0);
  if(t.id==='start'){enter('x=4');assert.ok($('entry'));}
  enter('');assert.ok($('entry'));
  enter(t.answer);assert.ok($('again'),t.id);
 }
 assert.equal(plots,7);assert.equal(count,323);assert.equal(typed,280);
 goto('review');assert.equal(d.querySelectorAll('.cards .card').length,0);
 goto('redo/solo/start');assert.ok($('answer'));assert.ok(!$('again'));
 goto('solo/q6');$('again').click();enter('a ∈ {−4} ∪ [−7/2;−3) ∪ (−3;−5/2) ∪ (5/2;3) ∪ (3;7/2] ∪ {4}');assert.ok($('again'));
 assert.equal(w.localStorage.getItem('mathExamCourseProgress.v1'),'{"preserve":17}');
 dom.window.close();
 const index=read('index.html');
 const source=new JSDOM(index),actual=new JSDOM(index,{runScripts:'dangerously',url:'https://mathexam.space/ege-profil/trainers/parameters-18/'});
 const cards=x=>Array.from(x.window.document.querySelectorAll('.grid .tcard'),a=>[a.querySelector('.th').textContent,a.getAttribute('href')]);
 assert.equal(cards(actual).length,12);assert.deepEqual(cards(source),cards(actual));
 assert.ok(cards(actual).every(([,u])=>!!u));
 source.window.close();actual.window.close();
 console.log('PROFILE18_OK',{tasks:items.length,steps:count,typed,plots});
})().catch(error=>{console.error(error);process.exitCode=1;});
