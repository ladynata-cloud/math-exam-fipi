'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');
const base = path.resolve(__dirname, '..');
const file = 'ege-profil/trainers/parameters-18/index.html';
const html = fs.readFileSync(path.join(base,file),'utf8');
const url = 'https://mathexam.space/' + file;
const KEY = 'mathExamCourseProgress.v1';
const seed = JSON.stringify({'param18-linear':{keys:{quiz:true},passed:true}});
const expected = {
  degenerate:[1,0,2,1], quadratic:[0,2,1,0], hole:[1,2,0,2],
  plateau:[1,0,2,1], radical:[0,1,2,1], tangent:[0,2,1,0],
  branches:[1,0,2,1], restricted:[1,0,2,1]
};
function boot(runScripts){
  const errors=[];
  const vc = new VirtualConsole();
  vc.on('jsdomError',err=>errors.push(err.message));
  const dom = new JSDOM(html,{url,runScripts,virtualConsole:vc,
    beforeParse(w){w.localStorage.setItem(KEY,seed);}});
  return {dom,d:dom.window.document,w:dom.window,errors};
}
function radio(step,value){
  const r = step.querySelector('input[value="'+value+'"]');
  assert.ok(r);r.click();
}
function check(step){step.querySelector('.strategy-check').click();}
test('parameter map is useful without scripts and links resolve to real files',()=>{
  const {dom,d}=boot(undefined);
  try{
    assert.equal(d.querySelectorAll('#routes .route-card').length,6);
    assert.equal(d.querySelectorAll('#strategy .strategy-case').length,8);
    const fields=[...d.querySelectorAll('#strategy .strategy-step')];
    assert.equal(fields.length,32);
    assert.ok(fields.every(s=>!s.hidden && s.querySelector('.strategy-check').hidden &&
      s.querySelector('.strategy-explain p').textContent.length>20));
    const ids=[...d.querySelectorAll('[id]')].map(el=>el.id);
    assert.equal(ids.length,new Set(ids).size);
    for(const a of d.querySelectorAll('#routes a[href],#strategy a[href]')){
      const target=new URL(a.getAttribute('href'),url);
      assert.equal(target.origin,'https://mathexam.space');
      const targetFile=path.join(base,target.pathname.replace(/^\//,''));
      assert.ok(fs.existsSync(targetFile),'Missing '+target.pathname);
      if(target.pathname===new URL(url).pathname && target.hash)
        assert.ok(d.getElementById(target.hash.slice(1)),target.hash);
    }
    for(const [id,answers] of Object.entries(expected)){
      const s=[...d.querySelectorAll('#strategy-'+id+' .strategy-step')];
      assert.deepEqual(s.map(f=>Number(f.dataset.answer)),answers);
      assert.ok(s.every(f=>f.querySelectorAll('input[type=radio]').length===3));
    }
    const names=fields.map(s=>s.querySelector('input').name);
    assert.equal(names.length,new Set(names).size);
  }finally{dom.window.close();}
});
test('guided strategy reveals only checked steps, reports hints and retains old progress',()=>{
  const {dom,d,w,errors}=boot('dangerously');
  try{
    const cards=[...d.querySelectorAll('.strategy-case')];
    const steps=[...cards[0].querySelectorAll('.strategy-step')];
    cards[0].open=true;
    assert.ok(!steps[0].hidden && steps.slice(1).every(s=>s.hidden));
    const status=d.getElementById('strategy-status');
    assert.match(status.textContent,/0 из 32/);
    check(steps[0]);
    assert.ok(steps[1].hidden);
    assert.match(steps[0].querySelector('.strategy-feedback').textContent,/выберите/);
    radio(steps[0],0);check(steps[0]);
    assert.match(steps[0].querySelector('.strategy-feedback').textContent,/неверно/);
    assert.equal(steps[0].querySelector('.strategy-hint').hidden,false);
    assert.equal(steps[0].querySelector('.strategy-explain').open,false);
    assert.equal(steps[1].hidden,false);
    assert.match(status.textContent,/1 из 32.*верно: 0/);
    radio(steps[0],1);
    assert.match(status.textContent,/0 из 32/);
    check(steps[0]);
    assert.equal(steps[0].querySelector('.strategy-hint').hidden,true);
    assert.equal(steps[0].querySelector('.strategy-explain').open,true);
    assert.match(status.textContent,/1 из 32.*верно: 1/);
    for(const [id,answers] of Object.entries(expected)){
      const card=d.getElementById('strategy-'+id);card.open=true;
      const fields=[...card.querySelectorAll('.strategy-step')];
      for(let i=0;i<4;i++){assert.equal(fields[i].hidden,false);radio(fields[i],answers[i]);check(fields[i]);}
    }
    assert.match(status.textContent,/32 из 32.*верно: 32/);
    assert.equal(w.localStorage.getItem(KEY),seed);
    assert.equal(w.localStorage.length,1);
    assert.equal(d.querySelectorAll('#gChapters a.tcard').length,7);
    assert.equal(d.querySelectorAll('#gMethods a.tcard').length,2);
    const methods=[...d.querySelectorAll('#gMethods a.tcard')].map(a=>new URL(a.href));
    assert.equal(methods[0].hash,'#/parameter-methods/plane');
    assert.equal(methods[0].searchParams.get('back'),'/ege-profil/trainers/parameters-18/index.html#gMethods');
    assert.equal(methods[1].hash,'#/parameter-methods/divide');
    assert.equal(d.querySelectorAll('#gFinal a.tcard').length,3);
    assert.deepEqual(errors,[]);
  }finally{dom.window.close();}
});
test('diagnostic counts unanswered and wrong separately from strategy practice',()=>{
  const {dom,d,w,errors}=boot('dangerously');
  try{
    const checks=[...d.querySelectorAll('.route-check')];
    assert.equal(checks.length,6);
    assert.match(d.getElementById('route-count').textContent,/Отвечено: 0 из 6/);
    radio(checks[0],0);
    assert.match(d.getElementById('route-count').textContent,/Отвечено: 1 из 6.*верно: 0/);
    radio(checks[0],2);
    assert.match(d.getElementById('route-count').textContent,/Отвечено: 1 из 6.*верно: 1/);
    assert.match(d.getElementById('strategy-status').textContent,/0 из 32/);
    assert.equal(w.localStorage.getItem(KEY),seed);
    assert.deepEqual(errors,[]);
  }finally{dom.window.close();}
});
