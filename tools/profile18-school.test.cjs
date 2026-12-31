'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {JSDOM}=require('jsdom');
const dir=path.resolve(__dirname,'../ege-profil/trainers/parameters-18');
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const units=require(path.join(dir,'school-data.js'));
const key='MathExam.p18.school.v1';
function boot(hash='',saved=''){
 const win=new JSDOM(read('school.html'),{runScripts:'outside-only',url:'https://test.invalid/ege-profil/trainers/parameters-18/school.html'+hash}).window;
 win.scrollTo=()=>{};
 if(saved)win.localStorage.setItem(key,saved);
 for(const f of ['checker','school-data','school-labs','school-pairs','school'])win.eval(read(f+'.js'));
 const q=s=>win.document.querySelector(s),all=s=>[...win.document.querySelectorAll(s)];
 function go(h){win.history.replaceState(null,'',h);win.dispatchEvent(new win.Event('hashchange'))}
 function input(s,value){q(s).value=value;q(s).dispatchEvent(new win.Event('input'))}
 function submit(value){input('#answer',value);q('#submit').click()}
 const state=()=>JSON.parse(win.localStorage.getItem(key));
 return {win,q,all,go,input,submit,state};
}
test('Complete all school conditions through the UI and track first attempts separately',()=>{
 const {win,q,all,go,input,submit,state}=boot();
 assert.equal(all('.tile').length,15);
 const order=state().order;
 assert.equal(new Set(order).size,30);
 for(let i=0;i<30;i+=3)assert.deepEqual(order.slice(i,i+3).map(id=>Math.floor(id%15/5)).sort(),[0,1,2]);
 const problems=new Set();
 for(const [i,u]of units.entries())for(let v=0;v<=3;v++){
  const t=u.generate(v),id=i+15*v;
  go(v===0?'#learn/'+(i+1):v===1?'#try/'+(i+1):'#check/'+(order.indexOf(id)+1));
  assert.equal(q('.problem').textContent,t.problem);problems.add(t.problem);
  if(!v){
   all('.pick').find(el=>el.textContent===t.first).click();
   for(const s of t.steps){
    assert.equal(q('[for=answer]').textContent,s.q);
    submit(s.key);
   }
  }else{
   assert(!q('main').textContent.includes(t.first));
   assert(!q('main').textContent.includes(u.title));
  }
  input('#reason','Разобрал все особые случаи и проверил границы.');
  submit(t.key);
  assert(state().records[id].done,`${i+1}.${v} ${t.key} ${q('#reply')?.textContent}`);
  assert.equal(state().records[id].errors,0);
  assert.equal(all('[data-criterion]').length,3);
  assert(q('main').textContent.includes(t.end));
  assert(q('main').textContent.includes(t.alt));
  q('[data-criterion]').click();
  assert(state().records[id].checks[0]);
 }
 assert.equal(problems.size,60);
 go('#choice');assert.match(q('main').textContent,/10 из 10/);
 go('#review');assert.equal(all('article').length,60);
 assert.match(q('main').textContent,/30 из 30/);
 win.close();
});
test('Second hint, help flag, text escaping and restoration survive a new document',()=>{
 const a=boot('#learn/1');
 const t=units[0].generate(0);
 a.all('.pick').find(b=>b.textContent===t.other).click();
 assert.equal(a.q('#reply').textContent,t.counter);
 a.all('.pick').find(b=>b.textContent===t.first).click();
 a.submit('0');assert.equal(a.q('#reply').textContent,t.steps[0].cue);
 a.submit('0');assert(a.q('#reply').textContent.includes(t.steps[0].more));
 a.submit('3');assert.equal(a.state().records[0].pos,1);
 a.go('#try/1');a.submit('5');assert(!a.state().records[15].done);
 a.input('#reason','</textarea><img src=x onerror=alert(1)>');
 a.q('#help').click();a.input('#answer','a=5');
 const b=boot('#try/1',a.win.localStorage.getItem(key));
 assert.equal(b.q('#answer').value,'a=5');
 assert.equal(b.q('#reason').value,a.q('#reason').value);
 b.q('#submit').click();assert.equal(b.q('img'),null);
 assert.match(b.q('.ok').textContent,/с помощью/);
 b.go('#learn/1');assert.equal(b.q('[for=answer]').textContent,t.steps[1].q);
 b.go('#review');assert.equal(b.q('img'),null);assert.match(b.q('main').textContent,/0 из 15/);
 a.win.close();b.win.close();
});
test('Variable names, ordered pairs, distinct values and exact endpoints',()=>{
 const {q,go,input,submit,state,win}=boot('#try/8');
 const reason=()=>input('#reason','Сопоставляю коэффициенты и учитываю запрет.');
 reason();
 for(const raw of ['(-12;3)','{3;-12}','(3;−11.9999999999)','(a=3;b=-12)']){
  submit(raw);assert(!state().records[22].done);
 }
 submit('(6/2; −12)');assert(state().records[22].done);
 go('#try/1');reason();submit('x=5');assert(!state().records[15].done);
 submit('a=5');assert(state().records[15].done);
 go('#try/7');reason();submit('[-9/4;-2]');assert(!state().records[21].done);
 submit('-9/4 < a ≤ -2');assert(state().records[21].done);
 go('#try/10');reason();submit('(0;9)');assert(!state().records[24].done);
 submit('{0;9}');assert(state().records[24].done);assert(q('.ok'));win.close();
});
test('Tangency, all cardinalities, proof works, and malformed local state',()=>{
 const {q,go,win,state}=boot('#system','{"works":null,"records":7,"order":["x"]}');
 for(const [i,n]of [0,2,4,3,2,1,0].entries()){
  q('[data-stop="'+i+'"]').click();q('[data-guess="'+n+'"]').click();
  assert(q('#explain .ok'));assert.equal(win.document.querySelectorAll('#picture circle').length,n+1);
 }
 go('#proof');
 for(let i=0;i<4;i++)q('[data-work="'+i+'"] [data-mark="'+(i+1)+'"]').click();
 assert.equal(Object.keys(state().works).length,4);
 go('#try/0');assert(q('.tile'));win.close();
});
test('Format errors are separate and repeating a familiar condition preserves the first solution',()=>{
 const {q,go,input,submit,state,win}=boot('#try/8');
 input('#reason','Сопоставляю коэффициенты.');
 for(const raw of ['(1/0;0)','{3;-12}'])submit(raw);
 assert.equal(state().records[22].errors,0);
 assert.equal(state().records[22].help,false);
 q('#help').click();submit('(3;-12)');
 const first=state().records[22];
 go('#review');assert(q('a[href="#redo/22"]'));
 go('#redo/22');assert(!q('.ok'));assert.equal(q('#reason').value,'');
 input('#reason','Второй раз без подсказки.');submit('(3;-12)');
 const next=state().records[22];
 assert(next.repeat.done);assert(q('.ok'));assert.equal(next.repeat.help,false);
 assert.equal(next.help,true);assert.equal(next.text,first.text);
 go('#review');assert.match(q('main').textContent,/Последний повтор/);
 win.close();
});
test('Contrasting questions distinguish domain, root count and quantifiers',()=>{
 const {q,go,win,state,all}=boot('#pairs');
 const answers=['a>9','[0;8]','2','a!=2','(2;+∞)','[-1;2]'];
 for(const [i,t] of win.School18Pairs.pairs.flatMap(p=>p.tasks).entries()){
  const sel='#pair'+i;
  all(sel+' button').find(el=>el.textContent===t[2]).click();
  assert.equal(q(sel+' .warn').textContent,t[3]);
  all(sel+' button').find(el=>el.textContent===t[1]).click();
  const field=q(sel+' input');
  field.value='99/100';q(sel+' form button').click();
  assert(q(sel+' .warn'));
  field.value=answers[i];q(sel+' form button').click();
  assert(state().works['pair'+i],answers[i]);
 }
 go('#review');assert.match(q('main').textContent,/6 из 6/);
 go('#pairs');assert.equal(all('form,.pick').length,0);
 win.close();
});
