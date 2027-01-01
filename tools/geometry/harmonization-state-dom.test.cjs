'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {JSDOM,VirtualConsole}=require('jsdom');
const ROOT=path.resolve(__dirname,'../..'),C=require(ROOT+'/geometry-course/data/course.json'),G=require(ROOT+'/geometry-course/assets/geometry.js');
const STORE=fs.readFileSync(ROOT+'/geometry-course/assets/store.js','utf8'),KEY='mathExamGeometry.v1',copy=x=>JSON.parse(JSON.stringify(x));
function storage(){const data=new Map();return {data,tab(){let failWrite=false,failRead=false;return {getItem(k){if(failRead)throw Error('Read blocked');return data.get(k)||null;},setItem(k,v){if(failWrite&&k===KEY)throw Error('Quota exceeded');data.set(k,String(v));},setWriteFailure(v){failWrite=v;},setReadFailure(v){failRead=v;}};}};}
function store(shared,allowed=['segments','pythagoras'],clock=Date){const backend=shared.tab(),warnings=[],context={module:{exports:{}},localStorage:backend,Date:clock};vm.runInNewContext(STORE,context);const api=context.module.exports;return {api,backend,warnings,s:api.open(allowed,x=>warnings.push(x))};}
function dom(id,record){const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));const d=new JSDOM(fs.readFileSync(ROOT+'/geometry-course/atlas/'+id+'.html','utf8'),{url:'https://example.test/geometry-course/atlas/'+id+'.html',runScripts:'outside-only',virtualConsole:vc,pretendToBeVisual:true}),w=d.window;
 w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({measureText:s=>({width:String(s).length*8})},{get:(o,k)=>o[k]||(()=>{}),set:()=>true});
 w.URL.createObjectURL=()=> 'blob:geometry-progress';w.URL.revokeObjectURL=()=>{};
 if(record)w.localStorage.setItem(KEY,JSON.stringify({version:1,units:{[id]:record}}));
 for(const s of w.document.scripts)if(!s.src&&(!s.type||s.type==='text/javascript'))w.eval(s.textContent);
 const q=s=>w.document.querySelector(s),click=s=>{const e=q(s);assert(e,'Missing '+id+' '+s);e.click();},input=(selector,value,type='input')=>{const e=q(selector);assert(e,selector);e.value=value;e.dispatchEvent(new w.Event(type,{bubbles:true}));},flush=()=>w.dispatchEvent(new w.Event('pagehide')),state=()=>JSON.parse(w.localStorage.getItem(KEY)).units[id];
 const result={d,w,q,click,input,flush,state,errors,stage:n=>click('[data-stage="'+n+'"]'),close:()=>w.close()};assert.deepEqual(errors,[]);return result;}
function investigate(f){f.input('.research-predict select','unsure','change');f.q('.research-predict').dispatchEvent(new f.w.Event('submit',{bubbles:true,cancelable:true}));const e=f.q('.research-controls [data-value]');if(e.tagName==='SELECT'){e.value=[...e.options].find(o=>o.value!==e.value).value;e.dispatchEvent(new f.w.Event('change',{bubbles:true}));}else{e.value=+e.value===+e.max?e.min:e.max;e.dispatchEvent(new f.w.Event('input',{bubbles:true}));}f.input('#observation','Я изменил параметры и проверил, при каких условиях сохраняется найденная связь.');f.flush();}
function answer(f,value){f.input('#answer',value);f.q('#answer-form').dispatchEvent(new f.w.Event('submit',{bubbles:true,cancelable:true}));}

test('fresh records start with research; every legacy numeric stage retains its meaning and data',()=>{
 const shared=storage(),a=store(shared);assert.equal(a.s.get('segments').stage,1);assert.equal(a.s.get('segments').practiceVersion,1);
 for(let stage=0;stage<6;stage++){const d=copy(a.api.drawing(JSON.parse(new G.Board(G.scene('triangle')).snapshot()))),old={stage,seed:17,draft:'14/4',written:'Моё прежнее рассуждение',observation:'Старая запись',drawing:d,attempts:9,independent:4,hints:2,complete:true};const f=dom('pythagoras',old);try{assert.equal(f.state().stage,stage);assert.equal(f.q('[aria-current=step]').dataset.stage,String(stage));assert.equal(f.state().practiceVersion,0);assert.equal(f.state().seed,17);assert.equal(f.state().draft,old.draft);assert.equal(f.state().written,old.written);assert.equal(f.state().observation,old.observation);assert.deepEqual(f.state().drawing,d);assert.equal(f.state().attempts,9);assert.equal(f.state().independent,4);assert.equal(f.state().complete,true);}finally{f.close();}}
});
test('all 63 standalone lessons mount a topic-specific first research, persist its action and observation, and render own proof/practice',()=>{
 for(const u of C.units){const f=dom(u.id);try{assert.equal(f.state().stage,1,u.id);assert.equal(f.q('.topic-investigation').dataset.topic,u.id);assert(f.q('.research-svg'));assert.equal(f.q('.research-controls').hidden,true);assert(!f.q('.research-conclusion').open);investigate(f);const record=f.state();assert(record.research.opened,u.id);assert(record.research.changed,u.id);assert.equal(record.research.prediction,'unsure');assert(record.research.observation.includes('условиях'));assert.equal(record.assisted,false);f.click('[data-action=next]');assert.equal(f.state().stage,0);f.click('[data-action=next]');assert.equal(f.state().stage,2);assert(f.q('#lesson figure svg'),u.id+' proof figure');f.stage(3);assert(f.q('#lesson figure svg'),u.id+' task figure');for(let active=0;active<6;active++){f.stage(active);assert.equal(f.q('#lesson').dataset.lessonStage,String(active));for(let target=0;target<6;target++){const matches=f.w.document.querySelectorAll('[data-stage=\"'+target+'\"]');assert.equal(matches.length,1,u.id+' stage '+active+' navigation '+target);assert.equal(matches[0].tagName,'BUTTON');}}assert.deepEqual(f.errors,[]);const resumed=dom(u.id,record);try{assert.equal(resumed.q('#observation').value,record.research.observation);assert.equal(resumed.q('.research-controls').hidden,false);assert.equal(resumed.q('.research-predict select').value,'unsure');assert.equal(resumed.state().research.changed,true);}finally{resumed.close();}}finally{f.close();}}
});
test('replacement proof retains old proof steps and writing without awarding the new proof',()=>{
 const original=C.units.find(u=>u.id==='segments');const f=dom('segments',{stage:2,seed:4,proofDone:['s1','s2'],proof:true,written:'Прежнее доказательство середины отрезка.',complete:true});try{const s=f.state();assert.equal(s.proofId,'line-uniqueness');assert.equal(s.proof,false);assert.deepEqual(s.proofDone,[]);assert.equal(s.retainedProof.id,original.proof);assert.deepEqual(s.retainedProof.done,['s1','s2']);assert.equal(s.retainedProof.written,'Прежнее доказательство середины отрезка.');assert.equal(s.complete,true);assert.match(f.q('.retained-work').textContent,/Прежнее доказательство/);}finally{f.close();}
});
test('old practice resumes unchanged until explicit new condition; research preserves current independent draft and credit',()=>{
 const f=dom('segments',{stage:4,seed:8,draft:'2',seenTasks:[],checked:false});try{assert.equal(f.state().practiceVersion,0);const oldQuestion=f.q('.task-question').textContent;assert.equal(oldQuestion,f.w.GeoTasks.task('segment',8).question);f.stage(1);investigate(f);f.stage(4);assert.equal(f.state().seed,8);assert.equal(f.q('#answer').value,'2');assert.equal(f.q('.task-question').textContent,oldQuestion);assert.equal(f.state().assisted,false);f.click('[data-action=new-task]');const before=f.state();assert.equal(before.practiceVersion,1);assert.notEqual(f.q('.task-question').textContent,oldQuestion);f.input('#answer','да');f.stage(1);f.stage(4);assert.equal(f.state().seed,before.seed);assert.equal(f.q('#answer').value,'да');assert.equal(f.state().assisted,false);const t=f.w.GeoPractice.task('segments',before.seed);answer(f,f.w.GeoTasks.format(t.answer));assert.equal(f.state().independent,before.independent+1);}finally{f.close();}
});
test('empty, malformed and undefined input never consume an independent first attempt or reveal a solution',()=>{
 const f=dom('pythagoras');try{f.stage(4);const before=f.state();for(const v of ['', 'sqrt(', '(1/0)^0','sqrt(-4)^0','1/(1/0)']){answer(f,v);const s=f.state();assert.equal(s.attempts,before.attempts,v);assert.equal(s.checked,false,v);assert.equal(s.assisted,false,v);assert.equal(s.independent,before.independent,v);assert.equal(f.q('#hint-box').textContent,'');}const t=f.w.GeoPractice.task('pythagoras',before.seed);answer(f,f.w.GeoTasks.format(t.answer));assert.equal(f.state().independent,before.independent+1);assert.equal(f.state().attempts,before.attempts+1);answer(f,f.w.GeoTasks.format(t.answer));assert.equal(f.state().independent,before.independent+1);}finally{f.close();}
});
test('real errors receive topical feedback and guided exposure cannot award independent success',()=>{
 const f=dom('heron');try{f.stage(4);f.click('[data-action=new-task]');answer(f,'12345');assert.equal(f.state().errors,1);assert.equal(f.state().attempts,1);assert.equal(f.state().assisted,true);assert(f.q('#answer-feedback').textContent.includes(f.w.COURSE_CONFIG.unit.bridge));answer(f,'54321');assert.equal(f.state().errors,2);assert.match(f.q('#answer-feedback').textContent,/разбор/);f.click('[data-action=new-task]');const seed=f.state().seed;f.stage(3);f.stage(4);assert.equal(f.state().seed,seed);assert.equal(f.state().assisted,true);answer(f,f.w.GeoTasks.format(f.w.GeoPractice.task('heron',seed).answer));assert.equal(f.state().independent,0);}finally{f.close();}
});
test('old manual drawing, model observation and typed work remain separate through save/import',()=>{
 const scene=G.scene('segment');scene.points=scene.points.filter(p=>p.id!=='C');const b=new G.Board(scene);b.make('midpoint',['A','B']);const drawing=copy(store(storage()).api.drawing(JSON.parse(b.snapshot()))),f=dom('segments',{stage:1,seed:5,drawing,observation:'Это старая середина AB.'});try{investigate(f);assert.equal(f.q('#geo-board .point-select').options.length,3);assert.equal(f.q('#legacy-observation').value,'Это старая середина AB.');assert.deepEqual(f.state().drawing,drawing);const shared=storage(),a=store(shared);a.s.import({version:1,units:{segments:f.state()}});const exported=copy(a.s.export().units.segments);assert.deepEqual(exported.drawing,drawing);assert.equal(exported.observation,'Это старая середина AB.');assert(exported.research.observation.includes('условиях'));const b2=store(storage());b2.s.import({version:1,units:{segments:exported}});assert.deepEqual(copy(b2.s.get('segments')),exported);}finally{f.close();}
});
test('two tabs merge disjoint work and protect a newer conflicting answer with recoverable local text',()=>{
 const shared=storage(),a=store(shared),b=store(shared),x=a.s.get('segments'),y=b.s.get('segments');x.written='Из вкладки A';a.s.put('segments',x);y.observation='Наблюдение вкладки B';const merged=b.s.put('segments',y);assert.equal(merged.written,x.written);assert.equal(merged.observation,y.observation);const l=a.s.get('segments'),r=b.s.get('segments');r.draft='Новее';b.s.put('segments',r);l.draft='Мой черновик';const protectedState=a.s.put('segments',l);assert.equal(protectedState.draft,'Новее');assert.equal(protectedState._conflict,true);assert.equal(protectedState.recoveries.at(-1).draft,'Мой черновик');assert(a.warnings.some(s=>s.includes('другой вкладке')));
});
test('a brand new unit saved without get uses a fresh ancestor instead of erasing another tab',()=>{
 const shared=storage(),a=store(shared),b=store(shared),x=a.api.fresh(),y=b.api.fresh();x.written='Новая работа первой вкладки';a.s.put('segments',x);y.observation='Наблюдение второй вкладки';const result=b.s.put('segments',y);assert.equal(result.written,x.written);assert.equal(result.observation,y.observation);assert.equal(result._conflict,false);
});
test('quota failure exports pending work, merges a newer external record and retries storage safely',()=>{
 const shared=storage(),a=store(shared),b=store(shared),initial=a.s.get('segments');initial.written='Основа';a.s.put('segments',initial);let x=a.s.get('segments'),y=b.s.get('segments');a.backend.setWriteFailure(true);x.written='Несохранённая работа A';a.s.put('segments',x);assert.equal(a.s.export().units.segments.written,x.written);y.written='Новая работа B';y.observation='Другое наблюдение B';b.s.put('segments',y);let e=a.s.export().units.segments;assert.equal(e.written,y.written);assert.equal(e.observation,y.observation);assert.equal(e.recoveries.at(-1).written,x.written);assert.equal(JSON.parse(shared.data.get(KEY)).units.segments.written,y.written);a.backend.setWriteFailure(false);x=a.s.get('segments');x.draft='Новый ответ';a.s.put('segments',x);e=JSON.parse(shared.data.get(KEY)).units.segments;assert.equal(e.written,y.written);assert.equal(e.draft,'Новый ответ');assert.equal(e.recoveries.at(-1).written,'Несохранённая работа A');
});
test('read failure and corrupt snapshots retain in-memory work; unknown imported units never enter the store',()=>{
 const shared=storage(),a=store(shared),x=a.s.get('segments');x.written='Работа до запрета чтения';a.s.put('segments',x);a.backend.setReadFailure(true);a.backend.setWriteFailure(true);x.written='Работа после запрета';a.s.put('segments',x);assert.equal(a.s.export().units.segments.written,x.written);a.backend.setReadFailure(false);shared.data.set(KEY,'{broken');assert.equal(a.s.export().units.segments.written,x.written);a.s.import({version:1,units:{unknown:{updated:99,written:'лишнее'}}});assert(!Object.hasOwn(a.s.export().units,'unknown'));assert(a.warnings.length);
});

test('a stale successful answer cannot award credit after another tab used help on the same condition',()=>{
 const shared=storage(),a=store(shared),b=store(shared),x=a.s.get('segments'),y=b.s.get('segments');x.currentTaskKey=y.currentTaskKey='same-condition';x.assisted=true;x.hints=1;a.s.put('segments',x);y.checked=true;y.independent=1;y.attempts=1;y.draft='5';const merged=b.s.put('segments',y);assert.equal(merged._conflict,true);assert.equal(merged.assisted,true);assert.equal(merged.checked,false);assert.equal(merged.independent,0);assert.equal(merged.attempts,0);assert.equal(merged.hints,1);assert.equal(merged.recoveries.at(-1).draft,'5');
});

test('equal timestamps do not hide external work after a quota failure',()=>{
 const frozen={now:()=>1000},shared=storage(),a=store(shared,['segments'],frozen),b=store(shared,['segments'],frozen),x=a.s.get('segments'),y=b.s.get('segments');a.backend.setWriteFailure(true);x.written='local first';a.s.put('segments',x);assert.equal(x.updated,1000);a.backend.setWriteFailure(false);y.written='remote new';b.s.put('segments',y);assert.equal(JSON.parse(shared.data.get(KEY)).units.segments.updated,1000);x.written='local second';const result=a.s.put('segments',x),disk=JSON.parse(shared.data.get(KEY)).units.segments;assert.equal(result._conflict,true);assert.equal(disk.written,'remote new');assert(disk.recoveries.some(r=>r.written==='local first'));assert(disk.recoveries.some(r=>r.written==='local second'));assert.equal(disk.updated,1001);
});

test('current angle notation survives harmonization with classified answers and retained proof work',async()=>{
 const f=dom('angles',{stage:0,seed:4,proofDone:['s1'],proof:true,written:'Прежнее доказательство биссектрисы.',complete:true});
 const settle=()=>new Promise(resolve=>f.w.setTimeout(resolve,0));
 try{
  await settle();assert(f.q('#angle-notation'));assert(f.q('.retained-work'));assert.equal(f.q('#angle-reverse').hidden,true);
  f.click('[data-angle-point="A"]');assert.match(f.q('#angle-notation-feedback').textContent,/общее начало/);
  f.click('[data-angle-point="B"]');f.click('[data-angle-side="BD"]');assert.match(f.q('#angle-notation-feedback').textContent,/краю отмеченной дуги/);
  f.click('[data-angle-side="BC"]');f.click('[data-angle-side="BA"]');assert.equal(f.q('#angle-reverse').hidden,false);
  f.stage(1);await settle();assert(f.q('.topic-investigation'));assert.equal(f.q('.topic-investigation').dataset.topic,'angles');
  f.stage(3);await settle();assert.equal(f.q('label[for="answer"]').textContent,'Название угла');assert(f.q('.angle-task-drawing svg'));
  const before=f.state();answer(f,'');await settle();assert.equal(f.state().errors,before.errors);assert.equal(f.state().taskStep,0);
  answer(f,'∠ACD');await settle();assert.equal(f.state().taskStep,0);assert.match(f.q('#answer-feedback').textContent,/внешних луча/);
  answer(f,'∠ВСА');await settle();assert.equal(f.state().taskStep,1);assert.equal(f.q('label[for="answer"]').textContent,'Градусная мера');
  const t=f.w.GeoTasks.task('angle',f.state().seed);answer(f,f.w.GeoTasks.format(t.answer)+'°');await settle();assert.equal(f.state().guided,true);
  assert.equal(f.state().retainedProof.written,'Прежнее доказательство биссектрисы.');assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});

test('every atlas lesson has one distinct description in its original HTML',()=>{
 const entries=require('./lesson_search.json'), descriptions=require('./lesson_descriptions.json');
 const seen=new Set();
 for(const {id} of C.units){
  const html=fs.readFileSync(ROOT+'/geometry-course/atlas/'+id+'.html','utf8');
  const head=JSDOM.fragment(html.slice(0,html.indexOf('</head>')));
  const tags=head.querySelectorAll('meta[name="description"]');
  assert.equal(tags.length,1,id);
  const content=tags[0].content.trim();
  assert.equal(content,entries[id]?.description ?? descriptions[id],id);
  assert(content && !seen.has(content),id);
  seen.add(content);
 }
});

test('searchable lessons keep their title, example and lesson links after startup',()=>{
 const entries=require('./lesson_search.json');
 const catalog=new JSDOM(fs.readFileSync(ROOT+'/geometry-course/index.html','utf8'));
 const titles=new Set(),descriptions=new Set();
 for(const [id,entry] of Object.entries(entries)){
  const unit=C.units.find(u=>u.id===id);
  const card=catalog.window.document.querySelector('[data-id="'+id+'"]');
  assert.equal(card.querySelector('h3 a').textContent,entry.heading);
  assert(card.textContent.includes(unit.title),id+' keeps its original course name');
  const page=dom(id),doc=page.w.document;
  assert.equal(doc.querySelectorAll('h1').length,1);
  assert(page.q('h1').textContent.startsWith(entry.heading),id);
  assert.equal(doc.title,entry.title+' · '+unit.grade+' класс · MathExam');
  assert.equal(doc.querySelectorAll('meta[name="description"]').length,1);
  assert.equal(page.q('meta[name="description"]').content,entry.description);
  assert.equal(page.q('link[rel="canonical"]').href,'https://mathexam.space/geometry-course/atlas/'+id+'.html');
  titles.add(doc.title);
  descriptions.add(entry.description);
  const note=page.q('.lesson-example');
  assert.equal(note.open,false);
  assert.equal(note.querySelector(':scope > p').textContent,entry.task);
  const steps=note.querySelectorAll('details');
  assert.equal(steps.length,2);
  assert([...steps].every(step=>!step.open));
  assert(steps[0].textContent.includes(entry.example));
  assert(note.textContent.includes(entry.transfer));
  assert(steps[1].textContent.includes(entry.check));
  assert.equal(note.querySelector('a').getAttribute('href'),entry.link+'.html');
  assert(C.units.some(u=>u.id===entry.link&&u.id!==id));
  if(unit.chapter===7)assert.equal(page.q('h1 a').getAttribute('href'),'#chapter');
  page.close();
 }
 assert.equal(titles.size,Object.keys(entries).length);
 assert.equal(descriptions.size,titles.size);
 catalog.window.close();
});
