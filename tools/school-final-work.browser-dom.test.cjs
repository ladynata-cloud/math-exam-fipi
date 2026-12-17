const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
const base='https://math.test',dir='trainers/school-workshop-check';
const html=fs.readFileSync(path.join(root,dir,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script defer src="([^"]+)"/g)].filter(m=>!m[1].startsWith('/assets/assistant/')).map(m=>path.normalize(path.join(root,dir,m[1])));
function scriptFor(w,privateBlock,clearStore){
 if(clearStore) w.localStorage.setItem(clearStore[0],clearStore[1]);
 w.TextEncoder=TextEncoder;w.HTMLElement.prototype.scrollIntoView=function(){};
 if(privateBlock) for(const k of ['setItem','getItem']) w.Storage.prototype[k]=()=>{throw Error('private store in board')};
 for(const p of scripts)w.eval(fs.readFileSync(p,'utf8'));
}
function standalone(course,previous){const dom=new JSDOM(html,{url:base+'/'+dir+'/index.html?course='+course,runScripts:'outside-only'});scriptFor(dom.window,false,previous);return dom;}
function input(w,id,value){const a=w.document.querySelector(id);a.value=value;a.dispatchEvent(new w.Event('input',{bubbles:true}));}
function click(w,s){const b=w.document.querySelector(s);assert(b,s);b.click();}
function submit(w){w.document.querySelector('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));}
function verifySemesterAnswers(w, skills) {
 const book = w.WorkshopCurriculum.pathById.makarychev9;
 const firstHalf = book.units.slice(0, 19);
 assert.deepEqual(Array.from(firstHalf, u=>u.page), [5,11,13,18,19,25,33,37,43,49,56,62,71,79,85,88,93,98,110]);
 assert(firstHalf.every(u => u.ids.length === 3 && u.ids.every(id => w.WorkshopCurriculum.byId[id].point === u.point)));
 assert.equal(firstHalf.filter(u=>!u.extra).length, 16);
 for (let variant=0; variant<96; variant++) {
  for (const [index, skill] of skills.entries()) {
   const task=w.WorkshopMath.generate(skill,variant+index*173), d=task.data;
   let answer;
   switch (skill) {
    case 'm9f-absolute-error': answer=String(Math.abs(d.exact-d.approx))+'/100'; break;
    case 'm9f-quadratic-vertex': {
     const x=-d.bb/(2*d.aa), y=d.aa*x*x+d.bb*x+d.cc;
     answer=x+';'+y;
     break;
    }
    case 'm9f-rational-solve': {
     const x=Number(task.answer);
     assert(x!==d.a && x!==-d.b);
     assert.equal((d.a+1)*(x+d.b),d.a*(x-d.a));
     answer=String(x);
     break;
    }
    case 'm9f-motion-equation': answer=(d.s*(d.v2-d.v1))+'/'+(d.v1*d.v2); break;
    case 'm9f-interval-rational': {
     for (const x of [-d.a-1,-d.a,-d.a+0.5,d.b,d.b+1])
      assert.equal(x!==-d.a && (x-d.b)/(x+d.a)>=0, x < -d.a || x >= d.b);
     answer='(-inf;'+(-d.a)+')U['+d.b+';inf)';
     assert(!w.WorkshopMath.accepts('(-inf;'+(-d.a)+']U['+d.b+';inf)',task));
     break;
    }
    case 'm9f-circle-graph': answer=[d.h,d.b,d.a].join(';'); break;
    default: assert.fail('Unexpected first-semester skill '+skill);
   }
   assert(w.WorkshopMath.accepts(answer,task), skill+' '+answer);
  }
 }
}
function verifyOldDecimalDraft() {
 const course='makarychev9-semester1',key='mathexam:school-final:v1:'+course;
 const first=standalone(course).window;
 const skills=Array.from(first.WorkshopCurriculum.pathById.makarychev9.ids);
 assert(skills.includes('m9f-absolute-error'));
 const variant=37, data=first.WorkshopMath.generate('m9f-absolute-error',variant).data;
 const cents=String(Math.abs(data.exact-data.approx)).padStart(2,'0');
 first.close();
 const old={course,items:['m9f-absolute-error','m9f-quadratic-vertex'],variant,results:[],
  draft:','+cents,tries:1,hint:1,modelPosition:null,stage:'wrong'};
 for(const separator of [',','.']){
  const draft=separator+cents,raw=JSON.stringify({...old,draft});
  const w=standalone(course,[key,raw]).window,d=w.document;
  assert.equal(d.querySelector('#storage-note').textContent,'');
  assert.equal(d.querySelector('#answer').value,draft);
  assert.equal(d.querySelector('.steps-list li').textContent.includes('модуль'),true);
  assert.equal(d.querySelector('[data-action=next]'),null);
  assert.equal(d.querySelector('#feedback').textContent,'');
  assert.equal(w.localStorage.getItem(key),raw,'loading must not overwrite the old record');
  submit(w);
  assert.match(d.querySelector('#feedback').textContent,/Верно.+опорой/);
  click(w,'[data-action=next]');
  const after=JSON.parse(w.localStorage.getItem(key));
  assert.equal(after.variant,variant);
  assert.deepEqual(after.items,old.items);
  assert.deepEqual(after.results,['helped']);
  w.close();
 }
 // Preserve invalid-record protection, even with a value the new parser accepts.
 for(const invalid of [{tries:0},{draft:'0,'+cents},{draft:',99',stage:'correct'},{variant:-1}]){
  const raw=JSON.stringify({...old,...invalid}),w=standalone(course,[key,raw]).window;
  assert.match(w.document.querySelector('#storage-note').textContent,/недоступно/);
  assert.equal(w.document.querySelector('[data-action=next]'),null);
  input(w,'#answer',',99');submit(w);
  assert.equal(w.localStorage.getItem(key),raw);
  w.close();
 }
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
verifyOldDecimalDraft();
// The old parser also rejected abbreviated endpoints inside interval unions.
// Task 0 has the solution (-7;0) ∪ (2;+∞). A split at -0.5 is equivalent
// only when the split point is included in at least one part of the union.
function verifyOldIntervalDraft() {
 const course='makarychev9', key='mathexam:school-final:v1:'+course;
 for(const split of ['(-7;-0.5]∪(-.5;0)', '(-7;-0.5)∪[−,5;0)', '(-7;-0.5)∪{–.5}∪(-0.5;0)']){
  const draft=split+'∪(2;+∞)';
  const record={course,items:['m9f-interval-product'],variant:0,results:[],draft,tries:1,hint:1,modelPosition:null,stage:'wrong'};
  const raw=JSON.stringify(record);
  const w=standalone(course,[key,raw]).window,d=w.document;
  assert.equal(d.querySelector('#storage-note').textContent,'',draft);
  assert.equal(d.querySelector('#answer').value,draft);
  assert.equal(w.localStorage.getItem(key),raw);
  assert.equal(d.querySelector('[data-action=next]'),null);
  submit(w);
  assert.equal(JSON.parse(w.localStorage.getItem(key)).stage,'correct');
  click(w,'[data-action=next]');
  assert.deepEqual(JSON.parse(w.localStorage.getItem(key)).results,['helped']);
  w.close();
 }
 const draft='(-7;-0.5)∪(-.5;0)∪(2;+∞)';
 const bad={course,items:['m9f-interval-product'],variant:0,results:[],draft,tries:1,hint:1,modelPosition:null,stage:'wrong'};
 const w=standalone(course,[key,JSON.stringify(bad)]).window;
 assert.equal(w.document.querySelector('#answer').value,draft);
 submit(w);
 assert.equal(JSON.parse(w.localStorage.getItem(key)).stage,'wrong');
 w.close();
}
verifyOldIntervalDraft();
let checks=0,figures=0;
for(const course of ['5','6','7','8','9','10','11','foundation','probability','vilenkin5','vilenkin6','makarychev7-start','makarychev9','makarychev9-semester1']){
 let dom=standalone(course),w=dom.window;const key='mathexam:school-final:v1:'+course;
 input(w,'#answer','77777');submit(w);
 const retained=w.localStorage.getItem(key);dom.window.close();dom=standalone(course,[key,retained]);w=dom.window;
 assert.equal(w.document.querySelector('#answer').value,'77777');assert.match(w.document.querySelector('#feedback').textContent,/не сходится/);
 for(let i=0;i<6;i++){
  click(w,'[data-action=hint]');assert(w.document.querySelector('#concept-model .model-image > *'),course+' svg '+i);figures++;
  const slider=w.document.querySelector('#model-slider');if(slider&&!slider.parentElement.hidden)input(w,'#model-slider','100');
  const s=JSON.parse(w.localStorage.getItem(key));const skill=s.items[s.results.length];const semester = course === 'makarychev9-semester1';
  assert(w.WorkshopCurriculum.pathById[semester ? 'makarychev9' : course].ids.includes(skill));
  if(semester) {
    assert.equal(w.document.querySelector('h1').textContent, 'Первое полугодие · Макарычев 9');
    assert.deepEqual(s.items.map(id=>w.WorkshopCurriculum.byId[id].point), [3,11,14,15,17,19]);
    assert.equal(w.document.querySelector('header.top a:last-child').hash, '#course/makarychev9');
    if(i===0) verifySemesterAnswers(w,s.items);
  }
  const t=w.WorkshopMath.generate(skill,s.variant+s.results.length*173);const word=a=>Array.isArray(a)?a.map(word).join('; '):typeof a==='object'?w.WorkshopMath.fmt(a):String(a);
  let ans=word(t.answer);
  if(t.answerFormat==='decimal')ans=String((t.answer.n??t.answer)/(t.answer.d??1)).replace('.',',')+((t.answer.n??t.answer)%(t.answer.d??1)===0?',0':'');
  if(i===5 && course==='5')click(w,'[data-action=skip]');
  else {input(w,'#answer',ans);submit(w);assert.match(w.document.querySelector('#feedback').textContent,/Верно/,course+' '+i+' '+ans);click(w,'[data-action=next]');}
  checks++;
 }
 assert.equal(w.document.querySelectorAll('.result-list li').length,6);const done=w.localStorage.getItem(key);
 dom.window.close();dom=standalone(course,[key,done]);w=dom.window;
 assert(w.document.querySelector('.result-list'));click(w,'[data-action=retry]');assert(w.document.querySelector('#problem'));
 dom.window.close();
}
const parent=new JSDOM('<iframe></iframe><iframe></iframe>',{url:base+'/board',runScripts:'outside-only'});
const pw=parent.window,peers=[];
for(const el of pw.document.querySelectorAll('iframe')){el.src=base+'/'+dir+'/index.html?course=10';const w=el.contentWindow;assert(w!==w.top);w.document.open();w.document.write(html);w.document.close();const peer={w};peers.push(peer);}
const post=(peer,envelope,fields)=>peer.w.dispatchEvent(new peer.w.MessageEvent('message',{origin:base,source:pw,data:{...envelope,...fields}}));
for(const peer of peers){
 const w=peer.w;
 const original=pw.postMessage;
 pw.postMessage=function(d){if(d.type==='mathexam:trainer-ready')peer.ready=d;else if(d.type==='mathexam:trainer-state')peer.last=d.state;};
 scriptFor(w,true);pw.postMessage=original;
 assert(peer.ready,'registered');post(peer,peer.ready,{type:'mathexam:hydrate',mode:'empty'});
}
pw.postMessage=function(d){if(d.type!=='mathexam:trainer-state')return;const from=peers.find(p=>p.ready.bridgeInstanceId===d.bridgeInstanceId);from.last=d.state;const to=peers.find(p=>p!==from);post(to,to.ready,{type:'mathexam:apply-trainer-state',state:to.w.JSON.parse(JSON.stringify(d.state))});};
const [teacher,student]=peers;
input(teacher.w,'#answer','123');await wait(140);assert.equal(student.w.document.querySelector('#answer').value,'123');
click(teacher.w,'[data-action=hint]');await wait(120);assert(student.w.document.querySelector('#concept-model svg'));
input(teacher.w,'#model-slider','100');await wait(120);assert.equal(student.w.document.querySelector('#model-slider').value,'100');
click(student.w,'[data-action=skip]');await wait(120);assert.match(teacher.w.document.querySelector('#work').textContent,/Задание 2 из 6/);
assert.equal(teacher.w.localStorage.length,0);
parent.window.close();console.log({checks,figures,routeCount:14,storage:'resume and completed state',mirror:'2 iframe handoff, answer, help, slider, skip, isolated storage'});
})().catch(e=>{console.error(e);process.exitCode=1});
