'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
const base=path.join(root,'ege-profil/part-two');
const bundle=path.join(root,'downloads/trainers/ege-profil-part-two/ege-profil-part-two.html');
const read=name=>fs.readFileSync(name,'utf8');
const html=read(path.join(base,'index.html'));
const names=[...html.matchAll(/<script defer src="(numbers-[^?"]+\.js)\?/g)].map(m=>m[1]);
function setup(t){
 const dom=new JSDOM('<main></main>',{url:'https://mathexam.space/ege-profil/part-two/',runScripts:'outside-only'});
 t.after(()=>dom.window.close());
 const w=dom.window,main=w.document.querySelector('main'),errors=[];
 w.addEventListener('error',e=>errors.push(String(e.error)));
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 for(const f of names)w.eval(read(path.join(base,f)));
 const open=(...parts)=>w.Profile19Workshop.render(main,parts);
 const get=s=>main.querySelector(s),all=s=>[...main.querySelectorAll(s)];
 const click=s=>get(s).click();
 const type=(sel,v)=>{get(sel).value=v;get(sel).dispatchEvent(new w.Event('input',{bubbles:true}))};
 t.after(()=>assert.deepEqual(errors,[]));
 return {w,get,all,open,click,type};
}
test('Every workshop experiment has a blind choice, a live model, guidance and a separate proof',t=>{
 const {w,open,get,all,type,click}=setup(t);
 const tasks=w.Profile19Examples,labs=w.Profile19Experiments;
 const drills=w.Profile19Techniques;
 assert.equal(tasks.length,66);
 assert.deepEqual(Object.keys(labs).sort(),Array.from(tasks,v=>v.id).sort());
 assert.equal(Object.keys(drills).length,96);
 const seen=new Set();
 open();
 const methods=all('[data-method-filter] option').map(o=>o.value).filter(k=>k&&!k.startsWith('family:'));
 assert.deepEqual(methods.sort(),Object.keys(drills).sort());
 assert.equal(all('.decks a[href^="#work19/explore/"]').length,66);
 assert.equal(all('.x-start a[href^="#work19/idea/"]').length,1);
 for(const task of tasks){
  const id=task.id,l=labs[id];
  assert(w.MathTransfer19.some(x=>x.from.includes(id)),id);
  open('idea',id);
  assert.equal(get('.question').textContent,task.parts[l.part].q,id);
  assert(get('[data-compare]').hidden);
  assert(!get('.x-blind').textContent.includes(l.move[2]),id);
  assert.equal(get('[data-options]').nextElementSibling.hash,'#work19/'+id+'/solo/'+l.part);
  type('#x-plan','Идея <img src=x>');click('[data-options]');
  for(const i of [1,0]){
   click('[data-route-choice="'+i+'"]');
   assert(get('[data-reply]').textContent.includes(l.move[i+2]));
   assert.equal(get('[data-go] a').hash,'#work19/explore/'+id);
  }
  open('explore',id);
  assert(!get('.x-lab img'));
  assert.equal(get('[data-steps]').children.length,0);
  const start=get('.x-figure').innerHTML;
  assert(!/undefined|NaN|Infinity/.test(start),id);
  click('[data-tip]');assert(get('[data-clue]').textContent.length>10,id);
  const slider=get('input[type=range]');
  if(slider)type('#'+slider.id,slider.value===slider.min?slider.max:slider.min);
  else click('.x-figure [data-act]:not(:disabled)');
  click('[data-tip]');assert(get('[data-clue]').textContent.length>10,id);
  click('[data-reset]');assert.equal(get('.x-figure').innerHTML,start,id);
  const send=v=>{type('#x-answer',v);click('.x-hyp [type=submit]')};
  send('');assert(get('.x-hyp .oops'),id);
  const bad=typeof l.answer==='number'?l.answer+1:l.answer==='да'?'нет':'да';
  send(bad);assert(get('.x-hyp .oops').textContent.length>10,id);
  send(l.answer);assert(get('.x-hyp .ok'),id);
  for(const text of l.proof){click('[data-proof]');assert(get('[data-steps]').textContent.includes(text),id)}
  assert(get('[data-proof]').hidden,id);
  assert(get('.x-final a[href="#work19/'+id+'/solo/3"]'),id);
  for(const option of all('.x-extra option')){
   const m=option.value;
   if(seen.has(m))continue;
   seen.add(m);
   const [,answer,hint,proof]=drills[m];
   get('.x-extra select').value=m;get('.x-extra select').dispatchEvent(new w.Event('change'));
   click('[data-mini-hint]');assert.equal(get('[data-mini-msg]').textContent,hint,m);
   type('#x-mini',answer);click('[data-mini] [type=submit]');
   assert(get('[data-mini] .ok').textContent.includes(proof),m);
  }
  open(id,'solo','0');
  assert.match(get('[data-mode]').textContent,/открыта помощь/i,id);
  open(id,'solo','3');
  assert.match(get('[data-mode]').textContent,/Без помощи/,id);
 }
 assert.equal(seen.size,96);
 console.log('PROFILE19_EXPERIMENTS_OK 66 models, 96 techniques, 66 first moves');
});
test('89 tokens, restoration, step return, no unearned completion',t=>{
 const {open,get,click,type}=setup(t);
 open('explore','D1');
 assert.match(get('.x-readout').textContent,/84 из 89/);
 click('[data-act=up]');click('[data-act=take1]');
 assert.match(get('.x-event').textContent,/разница будет всего 3/);
 click('[data-act=take0]');assert.match(get('.x-readout').textContent,/89 из 89/);
 type('#x-note','Обоснование');click('[data-proof]');click('[data-tip]');
 open();open('explore','D1');
 assert.equal(get('#x-note').value,'Обоснование');
 assert.match(get('.x-readout').textContent,/89 из 89/);
 assert.match(get('[data-steps]').textContent,/84/);
 assert.match(get('[data-clue]').textContent,/24/);
 click('[data-undo]');assert.match(get('.x-readout').textContent,/90 из 89/);
 open('A6','learn','2');click('[data-start-steps]');type('#w19-answer','10');
 const visit=s=>open(...get(s).hash.split('/').slice(1));
 visit('a[href^="#work19/explore/A6"]');visit('.path a:nth-child(2)');
 assert.equal(get('#w19-answer').value,'10');
 assert(!get('[data-confirmed]'));
});
test('Standalone includes current lesson logic and diagrams',()=>{
 const offline=read(bundle);
 for(const name of [...names.filter(f=>/^numbers-(explore|techniques|workshop\.js)/.test(f)),'numbers-explore.css']){
  assert(offline.includes(read(path.join(base,name)).trim()),name);
 }
});
