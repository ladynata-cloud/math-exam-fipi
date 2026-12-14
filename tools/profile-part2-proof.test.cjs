'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../ege-profil/part-two');
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const files=[...read('index.html').matchAll(/<script defer src="(numbers-[^?"]+\.js)\?/g)].map(m=>m[1]);
const prefix='mathExam.nineteen.notebook.v1.';
function ui(t){
 const dom=new JSDOM('<main></main>',{url:'https://mathexam.space/ege-profil/part-two/',runScripts:'outside-only'});
 const w=dom.window,errors=[];
 w.addEventListener('error',e=>errors.push(String(e.message)));
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 for(const file of files)w.eval(read(file));
 t.after(()=>{dom.window.close();assert.deepEqual(errors,[])});
 const main=w.document.querySelector('main');
 const q=s=>main.querySelector(s),all=s=>[...main.querySelectorAll(s)];
 const open=(...route)=>w.Profile19Workshop.render(main,route);
 const click=s=>{const x=q(s);assert(x,s);x.click()};
 const fire=name=>click('[data-pf="'+name+'"]');
 function fill(s,value){const x=q(s);x.value=String(value);x.dispatchEvent(new w.Event('input',{bubbles:true}))}
 const answer=v=>{fill('.pf-form input',v);click('.pf-form button')};
 const saved=n=>JSON.parse(w.localStorage.getItem(prefix+'proof.v1.'+n));
 return {open,click,fire,fill,answer,saved,all,q,w,main};
}
const {losses,sums,neighbors,trail,fractions}=require('../ege-profil/part-two/numbers-proof-labs.js');
test('Proof practice covers all originals and extensions, diagnoses mistakes and isolates reattempts',t=>{
 const {w,open,click,fire,fill,answer,saved,all,q,main}=ui(t);
 const bank=w.Profile19ProofCases;
 assert.equal(bank.length,114);assert.equal(new Set(bank.map(x=>x.change[0])).size,114);
 open('proof');assert.equal(all('.pf-catalog a').length,114);assert.equal(all('.pf-labs a').length,4);
 fill('[data-find]','22');assert.equal(all('.pf-catalog a').length,1);fire('clear');
 const clean=s=>s.replaceAll(/[ \n]/g,'');
 for(const [i,r] of bank.entries()){
  const n=i+1;assert.equal(r.n,n);assert.notEqual(r.trap,r.ok);assert([0,1,2].includes(r.part));
  const old=n<=66,orig=old?w.Profile19Examples[i]:w.Profile19Extensions[i-66];
  const from=old?'from'+r.part+'s':'more'+orig.id+'s';
  open('proof',String(n),from);
  assert.equal(q('.pf-heading h1').textContent,orig.title);
  if([6,19,20,49,52,55,64].includes(n))assert(q('.pf-stem .x-frac'),'Legacy fraction in '+n);
  assert.equal(q('.pf .path a:nth-child(2)').hash,old?'#work19/'+orig.id+'/solo/'+r.part:'#work19/more/'+orig.id+'/solo');
  assert.equal(all('.pf-bad').length,0);assert.equal(all('.pf-choice').length,2);
  assert(q('[data-next]').hidden);assert(q('[data-pf="to1"]').disabled);
  const good=all('.pf-choice span:first-of-type').length>=2?all('.pf-choice').findIndex(e=>clean(e.querySelector('span').textContent)===clean(r.ok.replace(/⟦([^|]+)\|([^⟧]+)⟧/g,'$1/$2'))):-1;
  assert(good>=0,n);
  fire('pick'+(1-good));assert(q('[data-message]').classList.contains('oops'));assert(q('[data-next]').hidden);
  fire('pick'+good);assert(q('[data-message]').classList.contains('ok'));
  fill('[data-note]','<i>№ '+n+'</i>');fire('next');
  answer('3.0');assert(q('[data-next]').hidden);
  answer('1000001');assert(q('[data-next]').hidden);fire('hint');
  assert(q('[data-explain]').textContent);answer(r.fix[1]);fire('next');
  assert.match(q('#pf-q').textContent,/\S/);answer(r.change[1]);fire('next');
  assert.equal(saved(n).done,true);assert(saved(n).trouble);assert(!q('[data-note] i'));
  assert(!/⟦|⟧|undefined|NaN/.test(q('.pf').textContent),'bad typography '+n);
  open('proof',String(n));assert.equal(q('[data-note]').value,'<i>№ '+n+'</i>');fire('retry');
  assert(q('[data-next]').hidden);assert(!q('[data-note]').value);
  const index=Number(saved(n).flip);fire('pick'+index);
  assert.equal(saved(n).passed[0],true);assert.equal(saved(n).first,'<i>№ '+n+'</i>');
  assert(!main.querySelector('.pf-saved i'));
 }
 console.log('PROFILE19_PROOF_OK 114 task links, 114 comparisons, 228 checked exercises');
});
test('Delayed practice hides answers, keeps past progress, and offers a recoverable conflict',t=>{
 const {w,open,q,fire,fill,saved,answer}=ui(t);
 const key=prefix+'proof.v1.22';
 open('proof','22');fire('hint');fill('[data-note]','Первый довод');fire('pick'+Number(saved(22).flip));
 fire('next');answer(5);fire('next');answer(22);fire('next');
 const earlier=saved(22);earlier.finished=Date.now()-4*86400000;
 w.localStorage.setItem(key,JSON.stringify(earlier));
 open('proof');assert.equal(q('.hero a').hash,'#work19/proof/22/review');
 open('proof','22','review');assert(q('[data-next]').hidden);assert.equal(q('[data-note]').value,'');
 fill('[data-note]','Новый довод');assert.equal(saved(22).first,'Первый довод');
 open('proof');assert(q('.hero').textContent.includes('1 из 114'));
 open('proof','22');const concurrent={...saved(22),note:'Другая вкладка'};w.localStorage.setItem(key,JSON.stringify(concurrent));
 fire('hint');assert(!q('[data-conflict]').hidden);assert.equal(saved(22).note,concurrent.note);
 fire('load');assert.equal(q('[data-note]').value,concurrent.note);
 w.localStorage.setItem(key,JSON.stringify({...concurrent,note:'<img src=x>'}));fill('[data-note]','Выбранный текст');
 fire('keep');assert.equal(saved(22).note,'Выбранный текст');assert(!q('.pf img'));
 open('proof','999');assert(q('.pf-catalog'));
 open('proof','deep','__proto__');assert(q('.pf-catalog'));
});
test('Changed conditions are checked independently with subsets, assignments, paths and rational inequalities',()=>{
 for(const [k,weights] of [[12,[1,1,1,2,3,4,6,9]],[3,[1,1,1,2,3,5,6,8]]]){
  const runs=losses(weights);assert.equal(runs.length,28);assert.equal(Math.min(...runs.map(r=>r.top)),k);
  for(const r of runs){
   const left=weights.filter((_,i)=>r.x!==i&&r.y!==i);
   const values=new Set(Array.from({length:64},(_,i)=>left.reduce((a,b,j)=>a+((i>>j)&1)*b,0)));
   assert.deepEqual(sums(left),values);assert(!values.has(r.top+1));
  }
 }
 const edges=[15,16,17,27,37,47,48],solutions=[];
 for(const added of [0,18,25,26,28,35,36,38,45,46]){
  const match=(i,used)=>i>4||[5,6,7,8].some(v=>!used.includes(v)&&[...edges,added].includes(10*i+v)&&match(i+1,[...used,v]));
  const feasible=match(1,[]);
  if(feasible)solutions.push(added);
  assert.equal(feasible,Array.from({length:15},(_,i)=>[1,2,3,4].filter(v=>(i+1)&(1<<(v-1)))).every(left=>neighbors(left,added).length>=left.length));
 }
 assert.deepEqual(solutions,[25,26,35,36]);
 const todo=[[0,0,0]],seen=new Set();let best;
 for(const [a,b,k] of todo){
  if(a===17&&b===15){best=k;break}
  if(a>17||b>15||seen.has(a+','+b))continue;
  seen.add(a+','+b);todo.push([a+1,b,k+1],[a,b+1,k+1],[a*2,b*2,k+1]);
 }
 assert.equal(best,10);assert.deepEqual(trail('axbxbxbxab').at(-1),[17,15]);
 const pq=[];for(let q=1;q<=53;q+=4)for(let p=1;p<q;p+=2)if(3*q<7*p&&16*p<7*q)pq.push([p,q]);
 assert.deepEqual(pq,[[23,53]]);
 for(let d=1;d<=15;d+=2){
  const list=[];for(let p=1;p<70;p++){const q=2*p+d;if(3*q<7*p&&16*p<7*q)list.push([p,q])}
  assert.deepEqual(fractions(d),list);
 }
});
test('All four experiments, boards and solution checks survive return',t=>{
 const {open,w,click,q,answer,fire,saved}=ui(t);
 const expected={78:[3,2,12,12],80:[1,2,4,16],89:[1,2,3,10],94:[2,5,23,53]};
 const board=k=>click('[data-lab="'+k+'"]');
 for(const [id,values] of Object.entries(expected)){
  open('proof','deep',id);assert(q('[data-board] h2'));
  if(id==='78'){board(6);board(7);board('all');assert.match(q('[data-board]').textContent,/12 г/)}
  if(id==='80'){board(4);board('e28');assert.match(q('[data-board]').textContent,/справа доступно 2/)}
  if(id==='89'){for(const x of 'axbxbxbxab')board(x);assert.match(q('[data-board]').textContent,/Цель достигнута/)}
  if(id==='94'){board(5);assert.match(q('[data-board]').textContent,/Только без/);board('rule');board(7);assert.match(q('[data-board]').textContent,/Подходит/)}
  const before=q('[data-board]').textContent;open('proof','deep',id);assert.equal(q('[data-board]').textContent,before);
  for(const v of values){answer(v);assert(!q('[data-next]').hidden);fire('next')}
  assert(saved('d'+id).done);assert.equal(q('.pf-saved'),null);assert(!/⟦|NaN|undefined/.test(q('.pf').textContent));
 }
});
