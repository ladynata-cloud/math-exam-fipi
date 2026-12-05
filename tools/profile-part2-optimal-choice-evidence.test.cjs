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
