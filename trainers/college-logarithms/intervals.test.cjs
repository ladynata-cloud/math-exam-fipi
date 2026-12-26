'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom'),C=require('./core.js');
function start(id,blocked=false){
 const dom=new JSDOM(fs.readFileSync(path.join(__dirname,'index.html'),'utf8'),{
  url:'https://example.test/trainers/college-logarithms/index.html?task='+id,runScripts:'outside-only'});
 const w=dom.window,get=s=>w.document.querySelector(s);
 if(blocked)w.Storage.prototype.setItem=()=>{throw new Error('quota');};
 for(const name of ['../college-functions/engine.js','board-mode.js','data.js','core.js','plot.js','board.js','app.js'])
  w.eval(fs.readFileSync(path.join(__dirname,name),'utf8'));
 function send(v){
  const field=get('#answer')||get('#interval-value');
  field.value=v;field.dispatchEvent(new w.Event('input',{bubbles:true}));
  field.form.querySelector('[type=submit]').click();
 }
 return {get,send,w};
}
for(const t of C.D.tasks.filter(t=>t.chapter==='inequalities'))test('personal inequality and independent transfer '+t.id,()=>{
 const {get,send,w}=start(t.id);
 try{
  for(const s of t.steps){
   assert(!get('#interval-methods'));assert(!get('#interval-repeat'));
   send(s.answer);
  }
  assert(!w.LogCourseApp.snapshot().state.helped);
  const formula=get('#interval-repeat .formula');
  const a=C.E.parseNumber(formula.querySelector('sub').textContent);
  assert.equal(a,t.audit.a);
  const [,sign,shift,op,exponent]=formula.textContent.match(/\(x ([+−]) (\d+)\) ([<>≤≥]) (-?\d+)$/);
  const h=Number(shift)*(sign==='+'?-1:1),boundary=h+a**Number(exponent);
  assert.equal(op,t.audit.op);assert.notEqual(h,t.audit.h);assert.notEqual(Number(exponent),t.audit.c);
  const left=(h+boundary)/2;
  const y=Math.log(left-h)/Math.log(a);
  const inside=op==='>'||op==='≥'?y>Number(exponent):y<Number(exponent);
  const equality=['≤','≥'].includes(op);
  const answer=inside?'('+h+'; '+boundary+(equality?']':')'):(equality?'[':'(')+boundary+'; +∞)';
  assert(!C.E.sameSet(answer,t.audit.solution));
  const before=JSON.stringify(w.LogCourseApp.snapshot());
  send(answer);
  assert.match(get('#interval-repeat [role=status]').textContent,/с первой попытки/);
  assert.equal(JSON.stringify(w.LogCourseApp.snapshot()),before);
 }finally{w.close();}
});
test('refused storage still permits correcting an interval after seeing the solution',()=>{
 const t=C.task('inequalities-3'),{get,send,w}=start(t.id,true);
 try{
  for(const s of t.steps)send(s.answer);
  send('');assert(get('#interval-show').hidden);
  send('[1; 9/8)');assert.match(get('#interval-repeat [role=status]').textContent,/недопустимые/);
  get('#interval-show').click();
  assert.match(get('#interval-repeat .hint-box').textContent,/9\/8/);
  send('(1; 9/8)');assert.match(get('#interval-repeat [role=status]').textContent,/после разбора/);
  assert.match(get('#storage-note').textContent,/не сохранилась/);
 }finally{w.close();}
});
