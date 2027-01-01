'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM,VirtualConsole}=require('jsdom');
const data=require('./data.js');
const core=require('./core.js');
const read=name=>fs.readFileSync(path.resolve(__dirname,name),'utf8');
const index=read('index.html');
const scripts=[read('../../learning/qr.js'),...[...index.matchAll(/<script src="\.\/([\w.-]+\.js)\?/g)].map(m=>read(m[1]))];
const key='mathexam.vpr2027.offline.v1';
function launch(t,query,embedded=false){
 const w=new JSDOM(index,{url:'https://mathexam.space/trainers/vpr-math/index.html?'+query,
  pretendToBeVisual:true,runScripts:'outside-only'}).window;
 t.after(()=>w.close());
 if(embedded)Object.defineProperty(w.navigator,'userAgent',{value:'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148'});
 w.scrollTo=()=>{};
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 for(const script of scripts)w.eval(script);
 return w;
}
const submit=(doc,text)=>{
 const field=doc.querySelector('[data-extra-form] input');
 field.value=text;
 field.dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}));
 doc.querySelector('[data-extra-form] button').click();
};
test('Every optional set admits exactly the advertised routes, including common level transitions',t=>{
 const w=launch(t,'route=g5');
 const api=w.VPRExtra;
 const expected={grid:[18,72,40],cuts:[7,12,24],mixed:[3,-4.5,-1],speed:[8,9,8],systems:[12,52,7],
  graphs:[3,2,2],domain:[3,-6,0],divisibility:[1,15,7],exponents:[-3,1.5,3],logs:[-2,11,3]};
 assert.equal(Object.keys(api.sets).length,10);
 for(const r of data.routes){
  assert(api.byRoute[r.id].length);
  for(const [topic,set] of Object.entries(api.sets)){
   assert.deepEqual(Array.from(set.items,item=>item[1]),expected[topic]);
   const matches=data.lessons.find(l=>l.id===set.lesson).routes.includes(r.id);
   for(let i=1;i<=3;i++){
    assert.equal(api.valid(r.id,topic,i),matches);
    assert.equal(api.valid(r.id,topic,i+3),false);
    if(matches){
     const link=new URL(api.path(r.id,topic,i),w.location.origin);
     assert.equal(link.searchParams.get('topic'),topic);
     assert.equal(link.searchParams.get('item'),String(i));
     assert.equal(link.searchParams.get('route'),r.id);
    }
   }
  }
 }
 assert.equal(api.valid('toString','__proto__',3),false);
 assert.equal(api.valid('g7','systems',1.5),false);
 const cleaned=api.sanitize({'grid-2':true,'invalid':true,'systems-4':true,'cuts-2':7});
 assert.deepEqual(Object.keys(cleaned),['grid-2']);
});
test('A shown solution cannot mark a set as solved and voluntary practice cannot inflate course progress',t=>{
 const w=launch(t,'route=g5&view=extra&topic=grid&item=1&return=private');
 const doc=w.document;
 assert.equal(doc.querySelector('.entry-actions').hidden,true);
 submit(doc,'18 см²');
 assert(doc.querySelector('[data-extra-model]').hidden);
 submit(doc,'24');
 assert.match(doc.querySelector('[data-extra-form] [role=status]').textContent,/всего прямоугольника/);
 doc.querySelector('[data-extra-model] summary').click();
 submit(doc,'18');
 assert(!doc.querySelector('.extra-ok'));
 assert.equal(w.VPRApp.snapshot().extras['grid-1'],undefined);
 const other=launch(t,'route=g6&view=extra&topic=mixed&item=2');
 submit(other.document,'−4,5');
 assert(other.document.querySelector('.extra-ok'));
 const state=JSON.parse(other.localStorage.getItem(key));
 assert.deepEqual(state.extras,{'mixed-2':true});
 assert.deepEqual(state.achievements,{});
 assert.equal(other.VPRApp.stats().done,0);
 assert.deepEqual(Object.keys(w.VPRApp.sanitize(state).extras),['mixed-2']);
});
test('Phone hints explain notation and never disclose whether the numerical answer matches',t=>{
 for(const text of ['2/4','− 2⁄4','−1 2/4','5; 2/4'])assert.match(core.fractionTip(text),/сократить на 2/);
 for(const text of ['1/2','2/0','4 7/5','2','1/'])assert.equal(core.fractionTip(text),'');
 assert.equal(core.judge({kind:'set',values:[-2,5]},'-2,5').valid,false);
 assert.equal(core.judge({kind:'set',values:[-2.5]},'-2,5').correct,true);
 for(const query of ['route=g10&view=quick','route=g7&lesson=g7-data','route=g8&view=diagnostic','route=g5&view=extra&topic=grid']){
  const w=launch(t,query,true);
  assert(w.document.querySelector('.transfer-note.notice [data-action=progress]'));
 }
 const w=launch(t,'route=g5&view=quick',true);
 w.document.querySelector('[data-quick=start]').click();
 const field=w.document.querySelector('[data-answer=quick]');
 field.value='2/6';field.dispatchEvent(new w.Event('input',{bubbles:true}));
 assert.match(w.document.querySelector('.vpr-normalize').textContent,/сократить/);
 assert.equal(w.VPRApp.snapshot().quick.g5.index,0);
 assert.equal(w.document.querySelector('.feedback').hidden,true);
});
test('The projector QR uses only the public task URL and closes back to its button',t=>{
 for(const query of ['route=g6&task=g6-coordinates-2&mode=solo','route=g10&view=extra&topic=logs&item=3']){
  const w=launch(t,query+'&return=private&room=private'),d=w.document;
  const button=d.querySelector('[data-vpr-qr]');
  button.click();
  const modal=d.querySelector('dialog');
  const href=modal.querySelector('a.exam-address').href;
  assert.equal(href,w.location.origin+w.VPRApp.entryPath());
  assert.doesNotMatch(href,/private|room|return|#/);
  assert.equal(modal.querySelector('svg path').getAttribute('d'),new w.DOMParser().parseFromString(w.QR.svg(w.QR.encode(href)),'image/svg+xml').querySelector('path').getAttribute('d'));
  modal.querySelector('button').click();
  assert.equal(d.querySelector('dialog'),null);
  assert.equal(d.activeElement,button);
 }
 const board=launch(t,'route=g5&view=extra&topic=grid&board=1',true);
 assert.equal(board.document.querySelector('[data-extra],[data-vpr-qr],[data-vpr-download],.transfer-note,.extra-list'),null);
 assert.equal(board.localStorage.getItem(key),null);
});
test('Offline HTML includes seven working short checks and zero personal data, network dependencies or pre-filled answers',t=>{
 const w=launch(t,'route=g7u&view=quick&return=DO_NOT_SHARE');
 const starter=w.document.querySelector('[data-vpr-download]');
 assert(starter);
 const pure=w.VPROffline.build('g7u');
 w.document.querySelector('[data-quick=start]').click();
 const field=w.document.querySelector('[data-answer=quick]');
 field.value='123456789087';
 w.document.querySelector('[data-quick-form] [type=submit]').click();
 assert.equal(w.VPROffline.build('g7u'),pure);
 assert.doesNotMatch(pure,/DO_NOT_SHARE|123456789087|<script[^>]+src=|<link /);
 const errors=[],vc=new VirtualConsole();
 vc.on('jsdomError',err=>errors.push(err.message));
 const f=new JSDOM(pure,{runScripts:'dangerously',virtualConsole:vc,url:'file:///vpr.html',
  beforeParse:win=>{win.scrollTo=()=>{};}}).window;
 t.after(()=>f.close());
 const d=f.document,select=d.querySelector('#route'),click=q=>d.querySelector(q).click();
 assert.deepEqual(errors,[]);
 assert.equal(select.value,'g7u');
 assert.equal(select.options.length,7);
 const tasks=new Map(data.lessons.flatMap(l=>l.tasks.map(task=>[task.id,task])));
 let exported;
 f.Blob=class{constructor(parts){exported=JSON.parse(parts[0]);}};
 f.URL.createObjectURL=()=> 'blob:local';
 f.HTMLAnchorElement.prototype.click=()=>{};
 for(const r of data.routes){
  select.value=r.id;select.dispatchEvent(new f.Event('change'));
  click('[data-quick=start]');
  for(let i=0;i<5;i++){
   assert.equal(d.querySelector('[data-quick-result],.written-check'),null);
   click('#progress');
   const id=exported.quick[r.id].ids[i];
   const step=tasks.get(id).steps.at(-1);
   d.querySelector('[data-answer=quick]').value=core.format(step.answer,step.options);
   click('[data-quick-form] [type=submit]');
  }
  assert.equal(d.querySelectorAll('[data-quick-result=ok]').length,5,r.id);
  const full=d.querySelector('a[href*="view=diagnostic"]');
  assert.equal(full.target,'_blank');
  assert.equal(new URL(full.href).searchParams.get('route'),r.id);
  assert(!d.querySelector('a:not([target="_blank"])'));
 }
 click('#progress');
 assert.deepEqual(Object.keys(w.VPRApp.sanitize(exported).quick).sort(),data.routes.map(r=>r.id).sort());
 assert.deepEqual(errors,[]);
});
