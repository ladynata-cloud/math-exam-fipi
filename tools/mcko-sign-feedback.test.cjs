'use strict';
// Run with the same jsdom dependency as trainers/vpr-math/learner-journeys.test.cjs.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');
for(const file of ['trainers/trenazher-mcko-linejka-progress.html','downloads/trainers/mcko-linejka/mcko-linejka.html']){
 test(file+' — sign, bracket and correction without losing the previous step',t=>{
  const dom=new JSDOM(fs.readFileSync(path.resolve(__dirname,'..',file),'utf8'),{
   url:'https://mathexam.space/'+file,runScripts:'outside-only',pretendToBeVisual:true
  });
  const w=dom.window,d=w.document;
  t.after(()=>w.close());
  w.scrollTo=()=>{};
  w.eval([...d.scripts].find(s=>s.textContent.includes('function checkPractice(')).textContent);
  // Medium level generator: subtraction, 16, 18, 14.
  const draws=[0.8,0.99,0.19,0.76];
  w.Math.random=()=>draws.shift()??0.3;
  w.openTask(1);
  assert.match(d.querySelector('.expr-big').textContent,/−16 · \(18 − 14\)/);
  function enter(value){
   const input=d.querySelector('#pinp');
   input.value=String(value);
   input.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter'}));
   return d.querySelector('#pfb').textContent;
  }
  assert.match(enter(''),/Введи ответ/);
  assert.match(enter(17),/17 прибавить 14/);
  assert.match(enter(17),/14 \+ □ = 18/);
  assert.match(enter(32),/при сложении/);
  assert.match(enter(-4),/Минус перед скобкой/);
  assert.equal(enter(4),'');
  assert.match(enter(64),/Модуль произведения верный/);
  assert.match(enter(64),/пропуск/);
  assert.match(d.querySelector('.stage-done').textContent,/18 − 14 = 4/);
  assert.match(enter('−64'),/получилось/i);
  assert.equal(d.querySelectorAll('.stage-done').length,2);
  w.nextPractice();
  assert.match(enter(0),/Получилась разность/);
 });
}
