'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const {JSDOM}=require('jsdom');
const code=fs.readFileSync(path.resolve(__dirname,'../ege-profil/part-two/optimal-choice.js'),'utf8');

test('optimal choice links each first move to a model and separates attainment from a bound',()=>{
 const dom=new JSDOM('<main></main>',{url:'https://mathexam.space/ege-profil/part-two/',runScripts:'outside-only'});
 try{
  const w=dom.window;w.eval(code);
  const school=w.ProfileOptimalChoice,main=w.document.querySelector('main');
  let checked=0;
  for(const station of school.stations){
   for(const [i,t] of station.tasks.entries()){
    const parts=[station.id,String(i+1)];school.mount(main,parts);
    const panel=main.querySelector('#oc-firstmove');panel.open=true;
    const model=panel.querySelector('#oc-evidence'),proof=panel.querySelector('#oc-proof-choice');
    assert(model.hidden);panel.querySelector('[data-oc-move="2"]').click();
    assert(!model.hidden);assert(proof.hidden);assert.equal(model.querySelectorAll('dt').length,3);
    const labels=[...model.querySelectorAll('dd')].map(e=>e.textContent).join(' ');
    assert.doesNotMatch(labels,/undefined|NaN/);
    if(t.kind==='model')assert.match(labels,new RegExp('C ≤ '+t.params.B));
    if(t.kind==='timing')assert.match(labels,new RegExp(t.params.T+' − t'));
    panel.querySelector('[data-oc-move="3"]').click();assert(!proof.hidden);
    panel.querySelector('[data-oc-evidence="trap"]').click();
    assert.match(panel.querySelector('#oc-evidence-note').textContent,/только часть/);
    panel.querySelector('[data-oc-move="1"]').click();
    panel.querySelector('[data-oc-evidence="valid"]').click();
    assert.match(panel.querySelector('#oc-evidence-note').textContent,/^Верно/);
    school.mount(main,parts);
    assert.equal(main.querySelector('[data-oc-evidence="valid"]').disabled,true);
    const record=JSON.parse(w.localStorage.getItem('mathexam:profile-optimal-choice:v1'))[station.id+'-'+(i+1)];
    assert.deepEqual(record.moveChoices,[2,3,1]);assert.deepEqual(record.proofChoices,['trap','valid']);
    assert.equal(record.help,true);assert.equal(record.attempts,0);assert.equal(record.first,false);
    checked++;
   }
  }
  assert.equal(checked,48);
 }finally{dom.window.close();}
});

test('the room entry retains every required field, first move and proof choice without touching personal records',()=>{
 const dom=new JSDOM('<main></main>',{url:'https://mathexam.space/trainers/ege-part-two-workshop.html',runScripts:'outside-only'});
 try{
  const w=dom.window;w.eval(code);
  const main=w.document.querySelector('main'),school=w.ProfileOptimalChoice,ids=new Set();
  let accesses=0;
  for(const name of ['localStorage','sessionStorage'])Object.defineProperty(w,name,{get(){accesses++;throw Error('Room read personal '+name);}});
  for(const station of school.stations){
   for(const [i,task] of station.tasks.entries()){
    const id=school.roomId(station.id,i);assert(!ids.has(id));ids.add(id);
    let state=school.emptyRoom(task,false),writer='teacher';
    const draw=()=>school.mountRoom(main,task,i,state,value=>{state=value;},()=>writer);
    draw();
    assert.equal(main.querySelectorAll('[data-oc-field]').length,task.fields.length,id);
    main.querySelector('#oc-firstmove').open=true;
    main.querySelector('[data-oc-move="2"]').click();
    main.querySelector('[data-oc-move="1"]').click();
    main.querySelector('[data-oc-evidence="trap"]').click();
    writer='student';main.querySelector('[data-oc-evidence="valid"]').click();
    assert.equal(school.validRoom(task,state),true,id);
    assert.deepEqual(JSON.parse(JSON.stringify(state.claims)),[{value:'trap',by:'teacher'},{value:'valid',by:'student'}]);
    draw();
    assert.match(main.querySelector('#oc-room-picks').textContent,/Учитель.*Ученик/);
    assert.equal(main.querySelector('[data-oc-evidence="valid"]').disabled,true);
    assert.equal(school.validRoom(task,{...state,claims:[...state.claims,state.claims[0]]}),false);
   }
  }
  assert.equal(ids.size,48);assert.equal(accesses,0);
 }finally{dom.window.close();}
});

test('budget derivation restores both algebraic steps in personal mode and attributes them in a room',()=>{
 const dom=new JSDOM('<main></main>',{url:'https://mathexam.space/ege-profil/part-two/',runScripts:'outside-only'});
 try{
  const w=dom.window;w.eval(code);
  const school=w.ProfileOptimalChoice,main=w.document.querySelector('main');
  assert.equal(typeof school.roomId,'function');assert.equal(typeof school.mountRoom,'function');
  let exercised=0;
  for(const station of school.stations){
   for(const [i,t] of station.tasks.entries()){
    const parts=[station.id,String(i+1)];school.mount(main,parts);
    if(t.kind!=='budget'&&t.kind!=='integerBudget'){assert.equal(main.querySelector('#oc-square'),null);continue;}
    const b=t.params.b,click=q=>main.querySelector(q).click();
    const wrong='[data-oc-coefficient="'+(-b)+'"]',right='[data-oc-coefficient="'+(-2*b)+'"]';
    click('[data-oc-move="1"]');click(wrong);assert.match(main.querySelector('#oc-expansion-note').textContent,/−2Sx/);
    assert.equal(main.querySelector('#oc-square-bound').hidden,true);click(right);
    assert.equal(main.querySelector('#oc-square-bound').hidden,false);click('[data-oc-square-reason="spent"]');
    click('[data-oc-square-reason="square"]');school.mount(main,parts);
    assert.equal(main.querySelector(right).disabled,true);assert.equal(main.querySelector('[data-oc-square-reason="square"]').disabled,true);
    const record=JSON.parse(w.localStorage.getItem('mathexam:profile-optimal-choice:v1'))[station.id+'-'+(i+1)];
    assert.deepEqual(record.squareCoefficients,[-b,-2*b]);assert.deepEqual(record.squareReasons,['spent','square']);
    assert.equal(record.help,true);assert.equal(record.first,false);assert.equal(record.attempts,0);
    let snapshot=school.emptyRoom(t,false),actor='teacher';
    const draw=()=>school.mountRoom(main,t,i,snapshot,state=>{snapshot=state;},()=>actor);
    assert(school.validRoom(t,snapshot));assert(!Object.hasOwn(snapshot,'squareWork'));
    draw();click('[data-oc-move="1"]');click(wrong);actor='student';click(right);click('[data-oc-square-reason="square"]');
    assert(school.validRoom(t,snapshot));draw();assert.equal(main.querySelector(right).disabled,true);
    const work=JSON.parse(JSON.stringify(snapshot.squareWork));
    assert.deepEqual(work,{coefficients:[{value:-b,by:'teacher'},{value:-2*b,by:'student'}],reasons:[{value:'square',by:'student'}]});
    assert.match(main.querySelector('#oc-room-picks').textContent,/Коэффициент: Учитель.*Ученик/);
    assert.equal(school.validRoom(t,{...snapshot,squareWork:{coefficients:work.coefficients.slice(0,1),reasons:work.reasons}}),false);
    assert.equal(school.validRoom(t,{...snapshot,squareWork:{...work,extra:true}}),false);
    assert.equal(school.validRoom(t,{...snapshot,moves:[]}),false);
    exercised++;
   }
  }
  assert.equal(exercised,9);
 }finally{dom.window.close();}
});
