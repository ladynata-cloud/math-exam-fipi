'use strict';
// Independent checks of the actual SVG, not of the renderer's own labels.
const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const {JSDOM}=require('jsdom');
const {restoreReviewedDrawing,restoreVideoModels,assets}=require('./oge-video-models-preservation.cjs');
const {receipt}=require('./oge-video-models-book-context.cjs');
const {restoreIndependentLesson}=require('./oge-independent-preservation.cjs');
const delta=require('./fixtures/oge24-proof-angles-display.json');
const ROOT=path.resolve(__dirname,'..');
const file='trainers/oge-task24-proofs.html';
const revision='18b44244753ac806d449a2040ad4b8c8af9acaf3';
const sha=input=>crypto.createHash('sha256').update(input).digest('hex');
const read=name=>fs.readFileSync(path.join(ROOT,name),'utf8');
const current=read(file);
const historical=execFileSync('git',['show',revision+':'+file],{cwd:ROOT,encoding:'utf8'});
const original=restoreVideoModels(file,historical);
const reviewed=raw=>restoreReviewedDrawing(file,restoreVideoModels(file,raw));
function renderer(source){
  const data=JSON.parse(/^const DATA = (.*);$/m.exec(source)[1]);
  const first=source.indexOf('function P(fig,n)'),end=source.indexOf('/* ================= состояние задачи',first);
  assert(first>0&&end>first);
  function seal(obj){
    for(const child of Object.values(obj))if(child&&typeof child==='object')seal(child);
    return Object.freeze(obj);
  }
  seal(data);
  const api=vm.runInNewContext(source.slice(first,end)+'\n({render:renderFig,frame:typeof proofFrame==="function"?proofFrame:null})',{FIGS:data.figs,TASKS:data.tasks});
  return {data,...api};
}
const old=renderer(historical),live=renderer(current);
const task=(data,number)=>data.tasks.find(t=>t.id==='t'+number);
const proof=(n,index)=>task(live.data,n).steps[index-1].lit;
const pointPair=(a,b)=>[b[0]-a[0],b[1]-a[1]];
const length=a=>Math.hypot(...a);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const distance=(a,b)=>length(pointPair(a,b));
function angle(v,a,b){
  const u=pointPair(v,a),w=pointPair(v,b);
  return Math.acos(dot(u,w)/(length(u)*length(w)))*180/Math.PI;
}
function near(a,b,tol=.1){assert(Math.abs(a-b)<tol,a+' must be within '+tol+' of '+b);}
const locate=(v,p,ray,r)=>{
  const u=pointPair(v,ray);
  const expected=v.map((c,i)=>c+r*u[i]/length(u));
  near(distance(p,expected),0,.08);
};
function svg(n,i){
  return JSDOM.fragment(live.render('f'+n,i?proof(n,i):null,false)).querySelector('svg');
}

test('24: the only changes are the precise proof drawings and guidance on five tasks',()=>{
  assert.equal(delta.file,file);assert.equal(delta.sourceBase,revision);
  assert.equal(delta.task,'docs/tasks/OGE24_PROOF_ANGLES_20261214.md');
  assert.equal(delta.fragments.length,10);
  assert.equal(sha(read('tools/fixtures/oge24-proof-angles-display.json')),'a205d3e43d498e075bfacd3e2317f62db05f548505b05b29356349794ca34a08');
  assert.equal(sha(original),'44d9b6045ddf882c39f1418b13832caa97a6ac92ee701275939b657c36b778a5');
  assert.equal(reviewed(current),original);
  const inline=raw=>raw.slice(raw.indexOf('const DATA = ')).split('</script>')[0];
  const previous=restoreIndependentLesson(file,current);
  assert.equal(restoreReviewedDrawing(file,inline(previous)),inline(historical));
  assert.equal(restoreReviewedDrawing('unrelated.html',current),current);
  // Only t10 clarifies which rays meet. Every coordinate, highlight,
  // proof dependency and all other text stay identical to the prior bank.
  const revised=structuredClone(old.data),t10=task(revised,10);
  t10.given='Около <b>ABCD</b> описана окружность; стороны <b>AD</b> и <b>BC</b> продолжили за точки <b>A</b> и <b>B</b> соответственно до пересечения в точке <b>K</b>.';
  t10.steps[2].t='∠KAB = 180° − ∠BAD (смежные, так как A лежит между K и D), значит ∠KAB = ∠BCD.';
  t10.steps[3].why='B лежит между K и C, поэтому угол ∠KCD — тот же, что ∠BCD. Так замыкаем: ∠KAB = ∠KCD.';
  t10.traps[1].msg='Лучи AK и AD противоположны. Эти углы смежные. Для их равенства нужно ещё доказать, что оба прямые.';
  // Independently check the drawing projection for every step and zoom state.
  assert.deepEqual(live.data,revised);
  const sourceData=raw=>/^const DATA = (.*);$/m.exec(raw)[1];
  assert.equal(sourceData(previous),sourceData(historical));
  const expected=structuredClone(old.data);
  for(const n of [14,15,18,19,20])expected.figs['f'+n].right=[];
  expected.figs.f14.tick=[];
  const frame=(n,i)=>task(expected,n).steps[i-1].lit;
  frame(14,2).tickCount=2;
  Object.assign(frame(14,4),{seg:[['I','X'],['A','B']],right:[['X','A','I']]});
  for(let i=1;i<=4;i++)frame(15,i).right=[['M','P','T'],['N','Q','T']];
  frame(18,4).right=[['B','C','F'],['C','B','E'],['E','C','F'],['F','E','B']];
  for(const i of [3,4])frame(19,i).right=[['B','A','D']];
  frame(20,2).ang=[['C','B','A']];
  frame(20,3).ang=[['C','B','D']];
  frame(20,4).right=[['C','A','D']];
  for(const [n,i] of [[14,4],[15,1],[19,3],[19,4],[20,4]])frame(n,i).ang=[];
  for(const n of [14,15,18,19,20]){
    for(const i of [0,1,2,3,4]){
      const fig='f'+n;
      const state=live.frame(fig,i?proof(n,i):null);
      assert.deepEqual(JSON.parse(JSON.stringify(state)),[expected.figs[fig],i?frame(n,i):null]);
      assert.equal(live.render(fig,i?proof(n,i):null,true),live.render(fig,i?proof(n,i):null,false));
    }
  }
  assert.deepEqual(live.data,revised);
  for(const t of live.data.tasks){
    if(['t14','t15','t18','t19','t20'].includes(t.id))continue;
    for(const lit of [null,...t.steps.map(step=>step.lit)])for(const shown of [true,false]){
      assert.equal(live.render(t.fig,lit,shown),old.render(t.fig,lit,shown),t.id+' retains its exact SVG');
    }
  }
});

test('24: every missing, edited or duplicate fragment fails the original historical check',()=>{
  const label='Разобраться на модели';
  const dom={count:1,tag:'DETAILS',id:'oge-video-models',closed:true,summaryCount:1,summaryHtml:'<summary data-ovm-open="">'+label+'</summary>',visibleText:label};
  const assetHashes=Object.fromEntries(assets.map(f=>['/'+f,sha(read(f))]));
  const emit=raw=>receipt({file,raw,id:'65',prefix:'',visible:label,dom,assetHashes});
  assert.equal(emit(current).nativeSha256,sha(original));
  // Two of the old fragments contain the guidance and step selector that
  // changed in this edition. Test all ten on their exact preceding revision.
  const previous=restoreIndependentLesson(file,current);
  assert.equal(emit(previous).nativeSha256,sha(original));
  for(const {before,after} of delta.fragments){
    assert.equal(previous.split(after).length,2);
    for(const replacement of [before,after+after,'!'+after.slice(1)]){
      const changed=previous.replace(after,()=>replacement);
      assert.notEqual(changed,previous);
      assert.equal(restoreReviewedDrawing(file,changed),changed);
      assert.notEqual(sha(reviewed(changed)),sha(original));
      assert.throws(()=>emit(changed));
      if(current.includes(after))assert.throws(()=>emit(current.replace(after,()=>replacement)));
    }
  }
  for(const subset of [delta.fragments.slice(0,3),delta.fragments.slice(3)]){
    const partial=subset.reduce((s,part)=>s.replace(part.after,()=>part.before),previous);
    assert.equal(restoreReviewedDrawing(file,partial),partial);
    assert.throws(()=>emit(partial));
  }
  for(const [before,after] of [['120° − 30° = 90°','120° − 30° = 80°'],['ST.placed=ST.order.length;','ST.placed=ST.order.length+1;'],['Какой признак использует сразу оба свойства','Какой признак использует только одно из свойств']]){
    const changed=current.replace(before,after);
    assert.notEqual(changed,current);
    assert.notEqual(sha(reviewed(changed)),sha(original));
    assert.throws(()=>emit(changed));
  }
});

test('24: all right-angle marks are attached to the intended rays, only after proof',()=>{
  // Triples here are in ordinary mathematical notation (vertex in the middle).
  const checks={14:[4,['AXI']],15:[1,['PMT','QNT']],18:[4,['CBF','BCE','CEF','EFB']],19:[3,['ABD']],20:[4,['ACD']]};
  for(const [n,[at,triples]] of Object.entries(checks)){
    const pts=live.data.figs['f'+n].pts;
    for(let i=4;i>=0;i--){
      const drawing=svg(n,i);
      const squares=[...drawing.querySelectorAll('polyline')];
      assert.equal(squares.length,i>=at?triples.length:0,'t'+n+' step '+i);
      for(const [j,mark] of squares.entries()){
        const [a,v,b]=[...triples[j]].map(k=>pts[k]);
        near(angle(v,a,b),90);
        assert.equal(mark.getAttribute('fill'),'none');
        const [x,y,z]=mark.getAttribute('points').split(' ').map(row=>row.split(',').map(Number));
        locate(v,x,a,13);locate(v,z,b,13);
        near(distance(x,y),13,.15);near(distance(y,z),13,.15);
        near(angle(y,x,z),90,1);
      }
    }
  }
  const {I,J,X,A,B}=live.data.figs.f14.pts;
  near(distance(I,X),distance(I,J)+distance(J,X));near(distance(A,X),distance(B,X));
  const segment=svg(14,4).querySelector('line.lit');
  assert.deepEqual(['x1','y1','x2','y2'].map(k=>+segment.getAttribute(k)),[...I,...X]);
  // In f14 ticks must be tied to actual radii. Each circle uses its own count.
  for(const [i,count] of [0,2,4,0,0].entries())assert.equal(svg(14,i).querySelectorAll('line[stroke-width="2"]').length,count);
});

test('24: the regular hexagon uses 120°, 30° and 120° on the specified vertices before ∠ACD',()=>{
  const pts=live.data.figs.f20.pts;
  for(const [j,[name,degrees]] of [['ABC',120],['BCA',30],['BCD',120]].entries()){
    const [a,v,b]=[...name].map(k=>pts[k]);
    near(angle(v,a,b),degrees);
    const arcs=svg(20,j+1).querySelectorAll('path.lit');
    assert.equal(arcs.length,1);
    const d=arcs[0].getAttribute('d').split(' ');
    assert.equal(d[0],'M');assert.equal(d[3],'A');assert.equal(d[7],'0','use the smaller angle');
    locate(v,[+d[1],+d[2]],a,+d[4]);
    locate(v,[+d[9],+d[10]],b,+d[5]);
    const [x,y]=pointPair(v,a),[u,w]=pointPair(v,b);
    assert.equal(+d[8],Number(x*w-y*u>0),'the highlighted sector must sweep towards the other ray');
  }
  assert.equal(svg(20,4).querySelectorAll('path').length,0);
  const {T,P,Q,M,N}=live.data.figs.f15.pts;
  near(angle(T,P,M),angle(T,Q,N));
  assert.equal(svg(15,2).querySelectorAll('path.lit').length,2);
});
