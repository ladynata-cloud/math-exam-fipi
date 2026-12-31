'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');

function lesson(t,hash='',previous=null){
  const {window:w}=new JSDOM('<main></main>',{runScripts:'outside-only',url:'https://example.test/area-basics.html'+hash});
  t.after(()=>w.close());
  for(const name of ['store','investigations','area-fundamentals'])
    w.eval(fs.readFileSync(path.join(__dirname,'../../geometry-course/assets/'+name+'.js'),'utf8'));
  const root=w.document.querySelector('main'),q=s=>root.querySelector(s);
  let saved=previous;
  function mount(){w.AreaChapterLesson.mount(root,'area-basics',saved,state=>{
    saved=w.GeoStore.clean({research:state}).research;
  });}
  function input(sel,value){
    const e=q(sel);e.value=value;e.dispatchEvent(new w.Event('input',{bubbles:true}));
  }
  function answer(value){
    input('.af-try input',value);
    q('.af-try button').click();
    return q('.research-readout').dataset.state;
  }
  mount();
  return {q,input,answer,mount,state:()=>saved,idea:()=>w.AreaChapterLesson.idea(root,{research:saved})};
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`);

test('54 · changing the gap and the unit does not stretch either piece',t=>{
  const {q,state,input,mount}=lesson(t);
  assert.equal(q('.research-controls').hidden,true);
  q('.research-predict button').click();
  assert.equal(state(),null);
  input('.research-predict select','b');
  q('.research-predict button').click();
  assert.equal(state().changed,false);
  for(let i=0;i<=12;i++){
    input('[data-value=separate]',i/4);
    const gap=q('[data-af-gap]'),unit=Number(gap.getAttribute('height'))/3;
    close(Number(gap.getAttribute('width'))/unit,i/4);
    for(const j of [0,1]){
      const group=q('[data-af-piece="'+j+'"]'),piece=group.querySelector('rect');
      close(Number(piece.getAttribute('width'))/unit,2);
      close(Number(piece.getAttribute('height'))/unit,3);
      close(parseFloat(group.style.transform.split('(')[1])/unit,(j?1:-1)*i/8);
    }
    q('.af-unit').click();
  }
  assert.equal(state().changed,true);
  input('#observation','Зазор не входит в площадь листа.');
  mount();
  assert.equal(q('#observation').value,state().observation);
  assert.equal(q('[data-value=separate]').value,'3');
  assert.equal(q('.research-predict select').value,'b');
});

test('54 · a previous notebook keeps its forecast, separation and first comparison',t=>{
  const previous={opened:true,prediction:'unsure',changed:true,values:{separate:1.75},
    firstValues:{separate:0.25},observation:'Моё прежнее наблюдение'};
  const {q,state}=lesson(t,'',previous);
  assert.equal(q('[data-value=separate]').value,'1.75');
  q('[data-af-point="55"]').click();
  assert.equal(state().firstValues.separate,.25);
  assert.equal(state().prediction,'unsure');
  assert.equal(state().observation,previous.observation);
});

test('55 · each fractional side, a change of scale, answers and restored drafts',t=>{
  const {q,state,input,answer,mount}=lesson(t,'#p55');
  assert.equal(q('[data-af-point="55"]').getAttribute('aria-pressed'),'true');
  q('.as-example').click();
  assert.equal(state().opened,false);
  assert.equal(state().prediction,'');
  for(let n=5;n<=15;n++){
    input('[data-value=side]',n/4);
    assert.equal(q('.research-readout').dataset.state,undefined);
    assert.equal(answer(String(n*n)),'wrong');
    assert.equal(answer(n*n+'/16'),'right');
  }
  input('[data-value=side]',2.5);
  for(const wrong of ['','1/0','6 см','6,25 см','25','6.25000001','6,25 см³'])assert.equal(answer(wrong),'wrong');
  assert.equal(answer('6,25 см²'),'right');
  mount();
  assert.equal(q('.af-try input').value,'6,25 см²');
  assert.equal(q('.research-readout').dataset.state,'right');
});

test('56 · two congruent pieces fill the complement of both squares in all 49 partitions',t=>{
  const {q,input,answer,idea}=lesson(t,'#p56');
  for(let i=3;i<=9;i++)for(let j=3;j<=9;j++){
    const a=i/2,b=j/2;
    input('[data-value=a]',a);input('[data-value=b]',b);
    const unit=Number(q('.research-figure svg > rect[stroke-dasharray]').getAttribute('width'))/(a+b);
    const piece=q('[data-af-rect] rect');
    close(Number(piece.getAttribute('height'))/unit,a);
    close(Number(piece.getAttribute('width'))/unit,b);
    const remaining=(a+b)**2-a*a-b*b;
    assert.equal(answer(remaining),'wrong');
    assert.equal(answer(remaining/2),'right');
    q('.as-example').click();q('.as-example').click();
    assert.match(q('[data-af-rect]').style.transform,/rotate\(90deg\)/);
    q('.as-example').click();
  }
  idea();
  let width=Infinity;
  for(let k=0;k<=3;k++){
    input('.af-idea input',k);
    const [lo,hi]=q('.af-bounds span').textContent.split(' < S < ').map(s=>parseFloat(s.replace(',','.')));
    assert.ok(lo<2&&2<hi&&hi-lo<width);
    width=hi-lo;
  }
});
