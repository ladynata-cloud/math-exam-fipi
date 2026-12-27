'use strict';
// Run with node --test tests/profile19-workshop-coach.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const dir=path.resolve(__dirname,'../ege-profil/part-two');
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const files=[...read('index.html').matchAll(/<script defer src="(numbers-[^?"]+\.js)\?/g)].map(m=>m[1]);
const prefix='mathExam.nineteen.notebook.v1.';
function ui(test){
 const dom=new JSDOM('<main></main>',{url:'https://mathexam.space/ege-profil/part-two/',runScripts:'outside-only'});
 const w=dom.window,errors=[],main=w.document.querySelector('main');
 w.addEventListener('error',e=>errors.push(String(e.message)));
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 for(const f of files)w.eval(read(f));
 test.after(()=>{w.close();assert.deepEqual(errors,[])});
 const q=s=>main.querySelector(s),all=s=>[...main.querySelectorAll(s)];
 function enter(selector,value){
  const node=q(selector);
  assert(node,selector);
  node.value=String(value);
  node.dispatchEvent(new w.Event(node.tagName==='SELECT'?'change':'input',{bubbles:true}));
 }
 const open=(...route)=>w.Profile19Workshop.render(main,route);
 function answer(value){
  enter('#w19-answer',value);
  q('[data-body] form button[type="submit"]').click();
 }
 return {w,q,all,enter,open,answer};
}
test('Only exact integral values pass. Arithmetic strings and rounded fractions do not.',t=>{
 const {w,q,open,answer,enter}=ui(t);
 const num=w.Profile19Coach.integer;
 for(const [x,y] of [['+00348','348'],['348,000','348'],['013.0','13'],['6 960 / 20','348'],['1 234 567','1234567'],['− 10 / -5','2'],['−0','0']])assert.equal(num(x),y);
 for(const x of ['','−','0/0','1/0','1/2','12 34','1 2 3','1+2','3e2','348,1','1//1','(348)','1/2/3','348.000000000000001','696.00001/2','0x15c'])assert.equal(num(x),null,x);
 open('A1','learn','2');
 answer('348.000000000000001');
 assert(!q('[data-confirmed]'));assert.match(q('[data-note]').textContent,/целое/);
 answer('696 / 2');assert(q('[data-note].ok'));
 enter('#w19-answer','347');assert(!q('[data-mark="2"]').textContent);
 open();assert.match(q('.tagline summary').textContent,/0 из 342/);
 open('more','O1');
 enter('#bd-answer','30/2');q('.bd-active form button').click();
 assert(q('[data-feedback].ok'));
 enter('#bd-answer','29/2');q('.bd-active form button').click();
 assert(q('[data-feedback].oops'));assert(!q('[data-part="0"]').textContent.includes('✓'));
});
test('Both catalogs share all search, status, print and random-selection filters',t=>{
 const {w,q,all,open,enter}=ui(t);
 open();
 const count=()=>all('.row,.extra-row').length;
 const pick=()=>q('[data-draw]').hash;
 assert.equal(count(),114);assert.equal(all('.print-item').length,114);
 assert(q('a[href="#work19/first"]')&&q('a[href="#work19/bridge"]'));
 const level=hash=>{
  const [,id,extra]=hash.split('/');
  return id==='more'?w.Profile19Extensions.find(x=>x.id===extra).level:w.Profile19Examples.find(x=>x.id===id).level;
 };
 assert.equal(level(pick()),1);
 for(const [k,n] of [[1,19],[2,42],[3,53]]){
  enter('[data-level]',k);assert.equal(count(),n);assert.equal(all('.print-item').length,n);
  assert.equal(level(pick()),k);
 }
 q('[data-clear]').click();
 enter('[data-method-filter]','family:Комбинаторика и перебор');
 assert(q('.extra-row a[href="#work19/more/G2"]'));
 q('[data-clear]').click();
 enter('[type=search]','инверс');
 assert.equal(count(),1);assert.equal(q('.print-item b').textContent,'№85 · Пять вагонов');
 assert.equal(pick(),'#work19/more/H1/solo');assert(!q('[data-count]').textContent.includes('Совпадений нет'));
 enter('[type=search]','№ 22');assert.equal(count(),1);assert(q('a[href="#work19/D1/learn/0"]'));
 enter('[type=search]','№ 114');assert.equal(count(),1);assert(q('a[href="#work19/more/S6"]'));
 enter('[type=search]','несуществующий');assert.equal(count(),0);assert(q('[data-draw]').hidden&&q('[data-sheet]').hidden);
 q('[data-clear]').click();
 open('more','G1','solo');enter('[data-prooftext]','Первый шаг');open();
 assert(q('.hero a[href="#work19/more/G1/solo"]'));
 enter('[data-status]','started');assert.equal(count(),1);
 assert.equal(pick(),'#work19/more/G1/solo');
 enter('[data-status]','fresh');assert.equal(count(),113);
 enter('[data-status]','ok');assert.equal(count(),0);
});
test('No accidental credit for a proof. Two support levels for 198 wrong final answers.',t=>{
 const {w,q,open,answer}=ui(t);
 let count=0;
 for(const item of w.Profile19Examples)for(const [i,p] of item.parts.entries()){
  const bad=p.answer==='да'?'нет':p.answer==='нет'?'да':String(+p.answer+1);
  const tag=item.id+'.'+i;
  assert(w.Profile19Coach.reason(item.id,i,bad).length>20,tag);
  open(item.id,'learn',String(i));
  answer(bad);
  assert(q('[data-reason-text]').hidden,tag);assert(!q('[data-explanation]')&&!q('.rubric'),tag);
  q('[data-reason]').click();
  assert.match(q('[data-mode]').textContent,/помощь/);
  assert(!q('[data-reason-text]').hidden,tag);assert(q('[data-followup]').hidden);
  assert(!/NaN|undefined|Infinity/.test(q('[data-reason-text]').textContent),tag);
  q('[data-more-help]').click();assert(q('[data-followup]').textContent.length>20,tag);
  count++;
 }
 assert.equal(count,198);
 open();assert.match(q('.tagline summary').textContent,/0 из 342/);
});
test('A1 and D1 distinguish a mistaken sum, bound, capacity and gap. Keep prior work.',t=>{
 const {w,q,open,enter,answer}=ui(t);
 open('A1','learn','2');
 answer(29);q('[data-reason]').click();assert.match(q('[data-reason-text]').textContent,/u \+ v/);
 q('[data-more-help]').click();assert.match(q('[data-followup]').textContent,/12\(u \+ v\)/);
 q('[data-start-steps]').click();answer('да');assert.match(q('[data-note]').textContent,/делитель 2/);
 answer('нет');answer('8');assert.match(q('[data-note]').textContent,/порядк/);
 answer('4');answer('348');assert.match(q('[data-note]').textContent,/общего множителя/);
 open('D1','learn','2');
 answer('24');q('[data-reason]').click();assert.match(q('[data-reason-text]').textContent,/84 из 89/);
 q('[data-start-steps]').click();assert(!q('.question').textContent.includes('24'));
 enter('#capacity-0','20');q('[data-test="0"]').click();assert(q('[data-cap-next]').hidden);
 enter('#capacity-0','60');q('[data-test="0"]').click();assert(!q('[data-cap-next]').hidden);
 enter('#capacity-1','24');q('[data-test="1"]').click();assert.match(q('[data-result="1"]').textContent,/84/);
 enter('#capacity-1','25');q('[data-test="1"]').click();assert.match(q('[data-result="1"]').textContent,/Граница/);
 answer('84');answer('1');answer('25,00');assert(q('[data-note].ok'));assert.match(q('[data-mode]').textContent,/опорой/);
 w.localStorage.setItem(prefix+'D1.2',JSON.stringify({step:1,value:'1',draft:'Раньше решил первый шаг',help:true}));
 open('D1','learn','2','steps');
 assert.equal(q('#w19-answer').value,'1');assert.equal(q('textarea').value,'Раньше решил первый шаг');
 assert.match(w.Profile19Coach.reason('D4',2,'1'),/трёх/);
});
