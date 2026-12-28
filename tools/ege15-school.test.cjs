'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const dir=path.resolve(__dirname,'../ege-profil/school-15');
const school=require(path.join(dir,'bank.js')),primer=require(path.join(dir,'primer.js'));
const checker=require(path.resolve(dir,'../part-two/state.js'));
const read=p=>fs.readFileSync(path.resolve(dir,p),'utf8');
const key='mathExam.school15.2027.v1';
function boot(initial=null){
 const html=read('index.html');
 const {window:w}=new JSDOM(html,{url:'https://mathexam.space/ege-profil/school-15/',runScripts:'outside-only'});
 const d=w.document;
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.scrollTo=()=>{};
 if(initial!==null)w.localStorage.setItem(key,initial);
 for(const script of d.querySelectorAll('script[src]')){
  const src=script.getAttribute('src').split('?')[0];if(!src.startsWith('/'))w.eval(read(src));
 }
 const el=x=>d.querySelector(x);
 function go(hash){w.history.replaceState(null,'',hash);w.dispatchEvent(new w.Event('hashchange'));}
 function fill(id,value){
  const f=el('#'+id);assert(f,id+' available in '+w.location.hash);f.value=value;f.dispatchEvent(new w.Event('input',{bubbles:true}));
 }
 function answer(v){
  fill('draft',v);el('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 }
 function button(a){const b=el('[data-do="'+a+'"]');assert(b,a);b.click();}
 return {go,w,d,el,button,fill,answer,db:()=>JSON.parse(w.localStorage.getItem(key))};
}
const activities=school.topics.flatMap((t,n)=>t.slice(2).map((kind,m)=>({kind,url:'#'+(n+1)+'/'+(m+1)+'/'})));
test('17 themes, 34 coached, 68 independent and 32 exam exercises are distinct and checkable',()=>{
 const seen=new Set(),modes=new Set();
 const verify=(kind,i)=>{
  const t=school.get(kind,i);
  assert(!seen.has(t.formula),kind+i);seen.add(t.formula);
  for(const s of [...t.steps,{key:t.answer}]){
   const f={answers:[s.key],answerFormat:'complete-set',variable:/\bt\b/.test(s.key)?'t':'x'};
   assert(checker.openAnswer(f,s.key).correct,kind+' '+s.key);
   assert.equal(checker.openAnswer(f,'∅').correct,false);
   if(s.hints)assert(s.hints.length===2&&s.hints[0]!==s.hints[1]);
  }
 };
 for(const {kind} of activities)for(let i=0;i<6;i++)verify(kind,i);
 assert.equal(activities.length,17);
 assert.equal(school.papers.length,8);
 for(const paper of school.papers){
  assert.equal(new Set(paper.map(x=>x.kind)).size,4);
  for(const {kind,i} of paper){modes.add(kind);verify(kind,i);}
 }
 assert.equal(seen.size,134);assert.equal(modes.size,13);
 assert(school.papers[0].some(t=>t.kind==='sum')&&school.papers[0].some(t=>t.kind==='nested'));
});
test('all six mini lessons and both guided examples of every kind respond to a mistake and offer two relevant hints',()=>{
 const {w,go,el,answer,button,db}=boot();
 function checkSteps(steps){
  for(const s of steps){
   answer('∅');const f=el('#feedback');assert(f.classList.contains('error')&&f.textContent.length>8);
   button('hint');const one=el('#feedback').textContent;button('hint');const two=el('#feedback').textContent;
   assert(one.length>5&&two.length>5&&one!==two);assert(!/undefined|NaN/.test(one+two));
   answer(s.key);
  }
 }
 primer.forEach((p,j)=>{go('#primer/'+(j+1));checkSteps(p.steps);assert(db().rows['p'+j].done);});
 for(const {kind,url} of activities)for(let i=0;i<2;i++){
  const t=school.get(kind,i);go(url+(i+1));checkSteps(t.steps);answer(t.answer);
  assert(db().rows[kind+i].done,kind);
  assert.equal(el('.axis').querySelectorAll('circle').length,t.axis.length);
 }
 w.close();
});
test('independent screens and papers accept a complete solution, hide the method before submission and preserve reports',()=>{
 const {w,go,el,answer,fill,db}=boot();
 function independent(h,t){
  go(h);
  assert(!el('main aside'));assert(!el('main svg'));assert(!el('main').textContent.includes(t.why));
  answer(t.answer);assert(el('#feedback').textContent.includes('обоснование'));
  fill('first','Сравню обе части и найду ограничения.');fill('proof','Проверю <img src=x> и каждый переход.');
  answer('не разобрана запись');assert.equal(db().rows[t.kind+t.i].attempts.length,0);
  answer(t.answer);
  assert(el('main svg'));assert(!el('main img'));
  const r=db().rows[t.kind+t.i];assert.equal(r.attempts.length,1);assert(r.done&&!r.help&&!r.view);
 }
 for(const {kind,url} of activities)for(let i=2;i<6;i++)independent(url+(i+1),school.get(kind,i));
 school.papers.forEach((paper,p)=>paper.forEach(({kind,i},j)=>independent('#exam/'+(p+1)+'/'+(j+1),school.get(kind,i))));
 go('#results');assert.equal(el('#report').textContent.match(/Ответ по образцу/g).length,100);assert(!el('main img'));
 w.close();
});
test('a hole and a missing isolated point trigger different feedback, a revealed solution cannot be credited',()=>{
 const {w,go,el,answer,fill,button,db}=boot();go('#3/1/3');
 fill('first','Отмечу запреты.');fill('proof','Смотрю знаки.');
 answer('x<=-3 или x>=2 или x=-1');
 const hole=el('#feedback').textContent;assert(hole.includes('2')&&hole.includes('Существует'));
 answer('x<=-3 или x>2');
 const point=el('#feedback').textContent;assert(point.includes('-1')&&point.includes('квадрата'));
 answer('x<=-3 или x>2');assert.notEqual(el('#feedback').textContent,point);
 button('view');button('close');const r=db().rows.square2;
 assert(r.view&&r.help&&r.done);assert(!el('main').textContent.includes('Множество решений верное'));
 go('#home');assert(!el('.stagegrid a:nth-child(3)').textContent.includes('Ответы получены'));
 w.close();
});
test('corrupt local data are preserved, with visible warning and usable controls',()=>{
 const {w,go,el,answer}=boot('broken');assert(!el('#alert').hidden);go('#1');answer('x>=-3');
 assert.equal(w.localStorage.getItem(key),'broken');assert(!el('#alert').hidden);w.close();
});
test('explicit variables are respected before and after the substitution',()=>{
 const {w,go,el,db,answer}=boot();
 go('#5/1/1');answer('x>0');
 assert.equal(db().rows.exp0.step,0);assert.equal(db().rows.exp0.attempts.length,0);
 answer('t>0');answer('t=2');assert.equal(db().rows.exp0.step,2);
 answer('1');answer('1<=t<=2');assert(!db().rows.exp0.done);
 assert(el('#feedback').textContent.includes('исходной'));
 answer('1<=x<=2');assert(db().rows.exp0.done);
 go('#9/2/1');answer('x=1 или x=4');assert.equal(db().rows.sum0.step,0);
 answer('t=1 или t=4');assert.equal(db().rows.sum0.step,1);
 w.close();
});
test('revealing a solution offers a way out, and coached writing never increases the independent counter',()=>{
 const {w,go,el,db,button,answer}=boot();
 go('#11/2/1');const t=school.get('audit2',0);
 for(const step of t.steps)answer(step.key);
 answer(t.answer);go('#results');assert(el('main').textContent.includes('0 из 0'));
 go('#exam/1/1');button('hint');button('hint');button('hint');
 assert(!el('main a.primary[href="#exam/1/1"]'));button('close');
 assert(db().rows.nested6.done&&!db().rows.nested6.attempts.length);assert(el('main a.primary[href="#exam/1/2"]'));
 w.close();
});
