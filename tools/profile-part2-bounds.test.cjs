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
 function act(s){assert(q(s),s);q(s).click()}
 function type(s,v){const el=q(s);el.value=String(v);el.dispatchEvent(new w.Event('input',{bubbles:true}))}
 const get=(id,blind=false)=>JSON.parse(w.localStorage.getItem(prefix+'bound.v1.'+id+(blind?'.solo':'')));
 return {w,q,all,open,act,type,get};
}
test('A complete response needs both the answers and an admissible example',t=>{
 const {w,q,all,open,act,type,get}=ui(t);
 const bank=w.Profile19Bounds.bank;
 assert.equal(bank.length,48);assert.equal(new Set(bank.map(x=>x.id)).size,48);
 assert.equal(new Set(bank.map(x=>x.method)).size,48);
 assert.equal(bank.filter(x=>['max','min'].includes(x.dir)).length,36);
 let steps=0;
 for(const item of bank){
  const id=item.id;
  assert.equal(item.parts.length,2);
  assert(item.steps.length>=2&&item.proof&&item.alt&&item.explain&&item.hint,id);
  assert.equal(item.check(item.witness),'');assert(item.check(item.seed),id);
  open('more',id,'solo');
  assert(!q('[data-b="guide"]'));assert(!q('[data-b="tip"]'));
  assert(!q('[data-b="sample"]'));assert(!q('[data-b="compare"]'));
  assert(!q('.bd').textContent.includes(item.method),id);
  open('more',id);
  type('[data-idea]','Моя идея '+id);
  for(const [i,[,answer]] of [...item.parts,[item.ask,item.answer]].entries()){
   const wrong=answer==='да'?'нет':answer==='нет'?'да':Number(answer)+1;
   type('#bd-answer',wrong);act('.bd-active form button');
   assert(q('[data-feedback].oops'),id);
   if(i<2)act('[data-b="tip"]');
   type('[data-prooftext]','Текст '+i);
   type('#bd-answer',answer);act('.bd-active form button');
   assert(q('[data-feedback].ok'),id);
   assert.equal(get(id).slots[i].first,String(wrong));
   if(i<2)act('[data-b="next"]');
  }
  assert(!get(id).complete,id);
  act('[data-b="moves"]');act('[data-choice="1"]');assert(q('[data-choice-note].oops'));
  act('[data-choice="0"]');assert(q('[data-choice-note].ok'));
  act('[data-b="model"]');assert(q('[data-live]').innerHTML,id);
  act('[data-b="hint"]');assert(q('[data-clue]').textContent,id);
  act('.bd-build form button');assert(q('[data-result].oops'),id);
  const old=q('[data-vector]').value;
  act('[data-change="0+"]');assert.notEqual(q('[data-vector]').value,old);
  act('[data-b="undo"]');assert.equal(q('[data-vector]').value,old);
  type('[data-vector]',item.witness.join(' ').replaceAll('-','−'));
  act('.bd-build form button');assert(q('[data-result].ok'),id);assert(get(id).complete);
  act('[data-b="guide"]');
  for(const [i,step] of item.steps.entries()){
   act('[data-b="tip"]');assert(q('[data-feedback]').textContent);
   type('#bd-answer',step[1]);act('.bd-active form button');
   assert(q('[data-feedback].ok'),id+' step '+i);
   act('[data-b="next"]');steps++;
  }
  open('more',id);
  assert.equal(q('[data-prooftext]').value,'Текст 2');
  assert.equal(q('[data-idea]').value,'Моя идея '+id);
  assert(q('[data-result].ok')&&get(id).complete&&get(id).help);
  act('[data-b="compare"]');assert(q('[data-full]').textContent.includes(item.method));
  type('[data-vector]','');assert(!get(id).complete);assert(!q('[data-result].ok'));
  open('more',id,'solo');assert(!get(id,true).complete);assert(!q('#bd-answer').value);
 }
 assert.equal(steps,152);
 console.log('PROFILE19_BOUND_OK',bank.length,'problems,',steps,'proof steps');
});
test('Every original extremum part has a link and its own checked example',t=>{
 const {w,q,open,act,type,get}=ui(t);
 let count=0;
 for(const [id,x] of Object.entries(w.Profile19Witness)){
  const src=id.slice(0,-1),i=id.slice(-1);
  open(src,'learn',i);
  assert(q('a[href="#work19/more/'+id+'"]'),id);
  open('more',id);
  type('[data-vector]',x.witness.join(' '));act('.bd-build form button');
  assert(q('[data-result].ok')&&!get(id).complete,id);
  const task=w.Profile19Examples.find(z=>z.id===src);
  type('#bd-answer',task.parts[i].answer);act('.bd-active form button');
  assert(get(id).complete,id);count++;
  act('[data-b="guide"]');assert(q('[data-feedback]'));
 }
 assert.equal(count,50);
 open('more','D12');
 type('[data-vector]','5 8 13 17 21 25');act('.bd-build form button');
 assert.match(q('[data-result]').textContent,/5 и 8.*3/);
 type('[data-vector]','25 4 9 13 17 21');act('.bd-build form button');
 assert(q('[data-result].ok'));
});
test('Selection, printing, independent runs and input validation',t=>{
 const {w,q,all,open,act,type,get}=ui(t);
 const {parse}=w.Profile19Bounds;
 for(const s of ['','1e2','1.5','2,,3','1 x 5','1000001','1 '.repeat(41)])assert(parse(s).error);
 assert.equal(parse('3 −2, 1; 0').v.join(),'3,-2,1,0');
 open('more');assert.equal(all('.bd-list article').length,48);
 type('[data-search]','инверс');assert.equal(all('.bd-list article').length,1);
 let printed=false;w.print=()=>{printed=true};act('[data-b="print"]');assert(printed);assert.equal(all('.print-item').length,1);
 act('[data-b="old"]');assert.equal(all('.bd-list article').length,50);
 open('more','R1','solo');act('[data-part="2"]');
 assert(q('.bd-build').hidden);type('#bd-answer','нет');act('.bd-active form button');
 assert(!q('.bd-build').hidden);
 open('more','O1','solo');type('[data-prooftext]','только я');open('more','O1');
 assert.equal(q('[data-prooftext]').value,'');
 open('more','O1','solo');assert.equal(q('[data-prooftext]').value,'только я');
 assert(!get('O1',true).help);
 open();type('[type="search"]','инверс');assert(q('[data-extra-match] a[href="#work19/more/H1"]'));
});
test('The offline edition contains all four current resources',()=>{
 const html=read('../../downloads/trainers/ege-profil-part-two/ege-profil-part-two.html');
 for(const name of ['extensions.js','witness.js','bounds.js','bounds.css']){
  const source=read('numbers-'+name);
  assert(html.includes(source.trim()),name);
 }
});
