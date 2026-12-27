'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const dir=path.resolve(__dirname,'../ege-profil/part-two');
const cases=require(path.join(dir,'content-geometry.js')).filter(l=>l.exam===18).flatMap(l=>l.tasks);
const script=fs.readFileSync(path.join(dir,'plane-proof.js'),'utf8');

// Short answers are paired with a typical wrong answer. Longer strings match the
// beginning of the correct explanation, regardless of its position on screen.
const plans={
 similarity:[['BAC','ABC'],'Это соответственные',['ABC','ACB'],['BC','AB']],
 tangents:[['OU','OP'],'Это отрезки','На серединном','Две различные'],
 cyclic:['∠A + ∠C',['B','C'],'Это внутренние','В сумме','Опустить'],
 bisector:['ABD и ACD с основаниями BD',['AD','AB'],['DAC','ADC'],'AB/AC'],
 cevians:[['CG','BG'],'AE и EC','S(ABE)',['G','E'],'Вычесть'],
 altitude:[['CAH','ACH'],['CAH','CHA'],['HC','BH'],'∠ABH и ∠ABC',['CBA','ABC'],['BC','AC']]
};
function fixture(t){
 const page=new JSDOM('<div class="task-layout"><section class="condition"><div class="diagram"></div></section><div class="work"><div id="pp"></div><input id="step-answer"></div></div>',
  {runScripts:'outside-only',url:'https://test.math/'});
 const w=page.window,doc=w.document;
 t.after(()=>w.close());
 w.eval(script);
 const host=doc.querySelector('#pp'),figure=doc.querySelector('.diagram');
 const $=sel=>host.querySelector(sel);
 function click(action){
  const button=$('[data-pp17="'+action+'"]');
  assert(button,action);button.click();
 }
 function input(field,value){
  field.value=value;field.dispatchEvent(new w.Event('input',{bubbles:true}));
 }
 function enter(value){
  input($('.pp17-form input'),value);
  $('.pp17-form').requestSubmit();
 }
 let calls=0;
 const mount=task=>w.PlaneProof17.mount(host,task,{onHelp:()=>calls++});
 return {w,doc,host,figure,$,click,input,enter,mount,helpCount:()=>calls};
}
function checkFigure(figure,kind,step,alternate=false){
 const svg=figure.querySelector('svg');
 assert(svg&&!/NaN|undefined|Infinity/.test(svg.outerHTML));
 const points={};
 for(const c of svg.querySelectorAll('circle[r="2.5"]'))
  points[c.nextElementSibling.textContent]=['cx','cy'].map(k=>Number(c.getAttribute(k)));
 const marks=Array.from(svg.querySelectorAll('polyline[data-right-angle]'));
 const right={
  similarity:step>=2?['ABC','ADE']:['ABC'],
  tangents:alternate?['THP','OTP','OUP']:step===4?['THP']:[],
  cyclic:step>=5?['DHA','CKA']:['DHA'],
  bisector:[],cevians:[],altitude:['AHC','BAC']
 };
 assert.deepEqual(marks.map(m=>m.dataset.rightAngle).sort(),right[kind].sort(),kind+' step '+step);
 if(kind==='cyclic')assert.equal('K' in points,step>=5);
 if(kind==='cevians')assert.equal(svg.outerHTML.includes('Проведён отрезок CG'),step>0);
 if(kind==='tangents')for(const [n,pair] of [[1,['OT','OU']],[2,['PT','PU']],[4,['TH','HU']]]){
  for(const name of pair)assert.equal(!!svg.querySelector('[data-equal-part="'+name+'"]'),step>=n);
 }
 for(const mark of marks){
  const [a,o,b]=mark.getAttribute('points').split(' ').map(pt=>pt.split(',').map(Number));
  assert(Math.abs((a[0]-o[0])*(b[0]-o[0])+(a[1]-o[1])*(b[1]-o[1]))<.3,mark.outerHTML);
  const [A,O,B]=[...mark.dataset.rightAngle].map(n=>points[n]);
  for(const [P,p] of [[A,a],[B,b]]){
   const dx=P[0]-O[0],dy=P[1]-O[1],x=p[0]-O[0],y=p[1]-O[1];
   assert(Math.abs(dx*y-dy*x)/Math.hypot(dx,dy)<.03&&dx*x+dy*y>0,'corner square misses ray');
  }
 }
}
test('Public №17 — 36 drawings, 168 prompts, repeated mistakes, two hints per step and independent recall',t=>{
 assert.equal(cases.length,36);
 const {w,doc,host,figure,$,click,input,enter,mount,helpCount}=fixture(t);
 let total=0;
 w.localStorage.setItem('existing-course','untouched');
 for(const task of cases){
  const {kind}=task.meta,steps=plans[kind];
  mount(task);
  const start=figure.innerHTML;
  checkFigure(figure,kind,0);
  for(const [i,answer] of steps.entries()){
   const question=$('.pp17-q').textContent;
   let bad,ok;
   if(Array.isArray(answer)){
    enter('');assert.match($('.pp17-message').textContent,/букв/);
    bad=()=>enter(answer[1]);
    const reversible=/середине|любом порядке/.test($('label span').textContent);
    const v=reversible&&Number(task.id.slice(-1))%2?[...answer[0]].reverse().join(''):answer[0];
    ok=()=>enter(v);
   }else{
    const good=$('.pp17-options button[data-pp17="pick0"]');
    assert(good.textContent.startsWith(answer),task.id+' '+i+' '+answer);
    bad=()=>click('pick1');ok=()=>click('pick0');
   }
   bad();checkFigure(figure,kind,i);
   const first=$('.pp17-message').textContent;
   assert(first&&!$('.pp17-message').hidden);
   bad();assert.notEqual(first,$('.pp17-message').textContent);
   bad();assert.match($('.pp17-message').textContent,/этого шага/);
   click('hint');checkFigure(figure,kind,i);
   const tip=$('.pp17-tip').textContent;
   click('hint');checkFigure(figure,kind,i);assert.notEqual(tip,$('.pp17-tip').textContent);
   click('show');checkFigure(figure,kind,i+1);
   click('again');checkFigure(figure,kind,i);
   assert.equal(question,$('.pp17-q').textContent);
   if($('.pp17-options'))click('pick2');
   ok();checkFigure(figure,kind,i+1);
   assert.match($('.pp17-focus').textContent,/Верно|Исправлено/);
   mount(task);checkFigure(figure,kind,i+1);
   if(i+1<steps.length)click('next');
   total++;
  }
  click('write');assert.equal(start,figure.innerHTML);click('compare');
  assert.match($('.pp17-message').textContent,/своё/);
  const draft='<a href="x">'+task.id+'</a>';
  input($('textarea'),draft);
  mount(task);assert.equal($('textarea').value,draft);
  click('compare');checkFigure(figure,kind,steps.length);assert(!$('.pp17-read a'));
  if(kind==='tangents'){
   const other=$('.pp17-other');
   for(const flag of [true,false]){
    other.open=flag;other.dispatchEvent(new w.Event('toggle'));
    checkFigure(figure,kind,steps.length,flag);
   }
  }
  for(const el of host.querySelectorAll('input[type=checkbox]'))el.click();
  mount(task);assert.equal(host.querySelectorAll('input:checked').length,3);
  click('calc');assert.equal(doc.activeElement.id,'step-answer');
  click('restart');assert.equal(start,figure.innerHTML);
 }
 assert.equal(helpCount(),36);assert.equal(total,168);
 assert.equal(w.localStorage.getItem('existing-course'),'untouched');
 assert.equal(w.localStorage.length,37);
 for(const task of cases){
  mount(task);click('write');
  assert.equal($('textarea').value,'<a href="x">'+task.id+'</a>');
 }
});
test('Public №17 — keyboard and screen keys, alternate path, oral recall, storage unavailable',t=>{
 const {w,$,click,enter,mount,helpCount}=fixture(t);
 const task=cases.find(t=>t.meta.kind==='similarity');
 Object.defineProperty(w,'localStorage',{get(){throw Error('Storage disabled');}});
 mount(task);
 assert(!$('.pp17-save').hidden);
 click('putA');click('putB');click('erase');assert.equal($('.pp17-form input').value,'');
 enter('∠ С А В');click('next');click('pick0');click('next');
 assert.equal(helpCount(),0);
 enter('АСВ');assert.match($('.pp17-message').textContent,/соответствует D/);
 enter('△ABC');click('next');click('write');click('spoken');
 assert.equal($('.pp17-chain').children.length,4);
 click('resume');assert.match($('.pp17-q').textContent,/соответствует DE/);
});
test('Public №17 — preserve both drafts during another tab update and never overwrite the complete solution',async t=>{
 const {w,doc,host,$,mount,input,click}=fixture(t);
 const task=cases[0];
 doc.body.insertAdjacentHTML('beforeend','<textarea id="proof-draft">Полное решение</textarea>');
 mount(task);click('write');
 input($('textarea'),'Черновик');
 const key=w.localStorage.key(0);
 const updated=JSON.stringify({...JSON.parse(w.localStorage.getItem(key)),typed:'Новая запись во второй вкладке'});
 w.localStorage.setItem(key,updated);
 input($('textarea'),'Запись в первой вкладке');
 assert.match($('.pp17-save').textContent,/другой вкладке/);
 mount(task);assert.equal($('textarea').value,'Запись в первой вкладке');
 click('compare');click('copy');await Promise.resolve();
 assert.equal(w.getSelection().toString(),'Запись в первой вкладке');
 click('full');
 assert(!host.contains(doc.activeElement));
 assert.equal(doc.activeElement.value,'Полное решение');
 assert.equal(w.localStorage.getItem(key),updated);
});
