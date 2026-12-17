'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const{JSDOM,ResourceLoader,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'..');
class Local extends ResourceLoader{fetch(url){const u=new URL(url);if(u.origin!=='https://mathexam.space')return null;const f=path.join(root,u.pathname);return fs.existsSync(f)?Promise.resolve(fs.readFileSync(f)):null;}}
async function load(n,board=false){const route=`trainers/oge-task${n}-${{16:'circle',17:'quadrilaterals',18:'grid'}[n]}.html`,errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));const dom=new JSDOM(fs.readFileSync(path.join(root,route),'utf8'),{url:'https://mathexam.space/'+route+(board?'?board=1':''),runScripts:'dangerously',resources:new Local(),pretendToBeVisual:true,virtualConsole:vc});await new Promise(r=>dom.window.addEventListener('load',r,{once:true}));assert.deepEqual(errors,[]);return dom;}
const input=(w,node,value)=>{node.value=String(value);node.dispatchEvent(new w.Event('input',{bubbles:true}));};
const points=node=>node.getAttribute('points').split(' ').map(p=>p.split(',').map(Number));
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`);
const clone=value=>JSON.parse(JSON.stringify(value));
function named(host,name){const point=[...host.querySelectorAll('circle[r="4"]')].find(c=>c.nextElementSibling?.textContent===name);assert.ok(point,name);return[+point.getAttribute('cx'),+point.getAttribute('cy')];}
function choose(w,n,key){w.__key=key;w.eval(n===16?'trTask=build(window.__key,SUBS[window.__key].proto,{kind:"gen"});trDone=false;renderTrain();':n===17?'CUR=build(window.__key,S17[window.__key].proto,{gen:true});renderTrain(false);':'TR.task=build(window.__key,SUBS[window.__key].proto,{});TR.done=false;drawTrain();');return w.document.querySelector('[data-geometry-model]');}

test('square around a circle: every radius preserves four tangencies and area from the drawn polygon',async()=>{const dom=await load(16);try{const w=dom.window,host=choose(w,16,'sqCircum');assert.equal(host.dataset.geometryModel,'squareIncircle');assert.equal(host.querySelectorAll('input[type=range]').length,1);const slider=host.querySelector('input');for(const r of[2,2.5,3,3.5,4,4.5,5]){input(w,slider,r);const v=points(host.querySelector('polygon')),circle=host.querySelector('.ocg-circle'),O=[+circle.getAttribute('cx'),+circle.getAttribute('cy')],R=+circle.getAttribute('r');for(let i=0;i<4;i++){const A=v[i],B=v[(i+1)%4],distance=Math.abs((B[0]-A[0])*(O[1]-A[1])-(B[1]-A[1])*(O[0]-A[0]))/length(A,B);close(distance,R);close(length(A,B),2*R);}const twiceArea=Math.abs(v.reduce((sum,A,i)=>sum+A[0]*v[(i+1)%4][1]-A[1]*v[(i+1)%4][0],0));close(twiceArea/2/(R/r)**2,4*r*r);assert.match(host.querySelector('.ocg-reading').textContent,/касается всех четырёх сторон/);assert.ok(host.querySelector('.ocg-reading').textContent.includes(String(4*r*r)));}}finally{dom.window.close();}});

test('trapezoid diagonal divides the middle line into actual triangle midlines at all control corners',async()=>{const dom=await load(17);try{const w=dom.window,host=choose(w,17,'trapMidSeg');assert.equal(host.dataset.geometryModel,'trapezoidMidSegments');const top=host.querySelector('[data-geometry-control="top"]'),base=host.querySelector('[data-geometry-control="base"]'),toggle=host.querySelector('button[aria-pressed]');assert.equal(toggle.getAttribute('aria-pressed'),'false');toggle.click();for(const a of[1,2,6])for(const b of[7,9,12]){input(w,top,a);input(w,base,b);const A=named(host,'A'),B=named(host,'B'),C=named(host,'C'),D=named(host,'D'),M=named(host,'M'),N=named(host,'N'),P=named(host,'P');for(let axis=0;axis<2;axis++){close(M[axis],(A[axis]+B[axis])/2);close(N[axis],(C[axis]+D[axis])/2);close(P[axis],(A[axis]+C[axis])/2);}close(length(M,P),length(B,C)/2);close(length(P,N),length(A,D)/2);close(length(M,N),length(M,P)+length(P,N));assert.ok(length(P,N)>length(M,P));close(length(P,N)/(length(A,D)/b),b/2);assert.match(host.querySelector('.ocg-reading').textContent,/В треугольнике ABC: MP/);assert.doesNotMatch(host.innerHTML,/NaN|undefined|Infinity/);}toggle.click();assert.equal(toggle.getAttribute('aria-pressed'),'false');assert.equal([...host.querySelectorAll('circle[r="4"]')].some(c=>c.nextElementSibling?.textContent==='P'),false);}finally{dom.window.close();}});

test('model state validates before applying, and future-kind validation is detached and read-only',async()=>{const dom=await load(16);try{const w=dom.window,d=w.document,host=choose(w,16,'sqCircum'),api=w.OgeGeometryDiscovery;host.open=true;input(w,host.querySelector('input'),4.5);const state=clone(api.captureState()),before=d.body.innerHTML,stored=w.localStorage.getItem('mathExamCourseProgress.v1');assert.equal(api.validateState(state,{kind:'squareIncircle',shape:''}),true);assert.equal(d.body.innerHTML,before);assert.equal(w.localStorage.getItem('mathExamCourseProgress.v1'),stored);assert.equal(api.validateState(state,{kind:'unknown'}),false);const bad=[null,{}, {...state,html:'<script>'},{...state,kind:'regular'},{...state,open:1},{...state,toggles:[true]},{...state,controls:{radius:'4.5'}},{...state,controls:{radius:6}},{...state,controls:{radius:4.25}},{...state,controls:{radius:NaN}},{...state,controls:{radius:Infinity}},{...state,controls:{radius:4.5,extra:1}}];for(const value of bad){assert.equal(api.applyState(value),false);assert.deepEqual(clone(api.captureState()),state);}input(w,host.querySelector('input'),2);host.open=false;assert.equal(api.applyState(state),true);assert.deepEqual(clone(api.captureState()),state);assert.equal(w.localStorage.getItem('mathExamCourseProgress.v1'),stored);}finally{dom.window.close();}});

test('model toggles restore semantically and replaying the same state produces no input or click',async()=>{const dom=await load(17);try{const w=dom.window,host=choose(w,17,'trapMidSeg'),api=w.OgeGeometryDiscovery;host.open=true;input(w,host.querySelector('[data-geometry-control="top"]'),2);input(w,host.querySelector('[data-geometry-control="base"]'),9);host.querySelector('button[aria-pressed]').click();const state=clone(api.captureState());assert.deepEqual(state.toggles,[true]);assert.equal(api.validateState(state,{kind:'trapezoidMidSegments',shape:'trap'}),true);host.querySelector('button[aria-pressed]').click();input(w,host.querySelector('[data-geometry-control="base"]'),12);assert.equal(api.applyState(state),true);assert.deepEqual(clone(api.captureState()),state);let events=0;host.addEventListener('input',()=>events++);host.addEventListener('click',()=>events++);assert.equal(api.applyState(state),true);assert.equal(events,0);assert.match(host.querySelector('.ocg-reading').textContent,/Больший отрезок.*4,5/);}finally{dom.window.close();}});

test('state contract covers all published native models including shape-specific area controls',async()=>{for(const n of[16,17,18]){const dom=await load(n);try{const w=dom.window,api=w.OgeGeometryDiscovery,keys=w.eval(n===17?'SUBKEYS':'Object.keys(SUBS)');for(const key of keys){const host=choose(w,n,key),state=clone(api.captureState());const shape=n===16?'':n===17?w.eval('CUR.topic'):w.eval("TR.task.ref==='midtrap'||TR.task.ref==='strap'?'trap':''");assert.equal(api.validateState(state,{kind:host.dataset.geometryModel,shape}),true,`${n}/${key}`);assert.equal(api.applyState(state),true,`${n}/${key}`);}}finally{dom.window.close();}}});

function markerCount(host,count) {
 const marks=[...host.querySelectorAll('polyline.ocg-right')];
 assert.equal(marks.length,count,host.dataset.geometryModel);
 for(const mark of marks){
  const [p,q,r]=points(mark);
  assert.equal(mark.getAttribute('fill'),'none');
  assert.ok(length(p,q)>1);
  close(length(p,q),length(q,r));
  close((p[0]-q[0])*(r[0]-q[0])+(p[1]-q[1])*(r[1]-q[1]),0);
 }
}
function circleGeometry(host) {
 const circle=host.querySelector('.ocg-circle');
 return {center:[+circle.getAttribute('cx'),+circle.getAttribute('cy')],radius:+circle.getAttribute('r')};
}
function tangencies(host,sideCount) {
 const vertices=points(host.querySelector('polygon'));
 assert.equal(vertices.length,sideCount);
 const {center:O,radius:r}=circleGeometry(host);
 vertices.forEach((a,i)=>{
  const b=vertices[(i+1)%vertices.length];
  const t=((O[0]-a[0])*(b[0]-a[0])+(O[1]-a[1])*(b[1]-a[1]))/length(a,b)**2;
  assert.ok(t>0&&t<1,'contact lies on the side');
  close(length(O,a.map((v,j)=>v+t*(b[j]-v))),r);
 });
}
function eachSetting(w,host,check) {
 const controls=[...host.querySelectorAll('[data-geometry-control]')];
 function visit(i){
  if(i===controls.length){check();return;}
  const slider=controls[i];
  for(let value=+slider.min;value<=+slider.max;value+=+slider.step){
   input(w,slider,value);
   visit(i+1);
  }
 }
 visit(0);
}
test('16: the incircle touches each side of the selected figure at every setting',async()=>{
 const dom=await load(16);
 try{
  const w=dom.window;
  for(const [key,kind,sides,marks] of [
   ['Spr','triangleIncircle',3,4],['trapH','incircle',4,2],['tanQuad','tangentSides',4,2],
   ['tanTrap','tangentSides',4,2],['rhombR','rhombIncircle',4,2]
  ]){
   const host=choose(w,16,key);
   assert.equal(host.dataset.geometryModel,kind);
   eachSetting(w,host,()=>{
    tangencies(host,sides);
    markerCount(host,marks);
    if(key==='Spr'){
     const [A,B,C]=points(host.querySelector('polygon')),k=circleGeometry(host).radius;
     close((length(A,B)+length(B,C)+length(C,A))/k,12);
     close(length(A,B)*length(C,A)/(2*k*k),6);
    }
   });
  }
 }finally{dom.window.close();}
});

test('16: diameter endpoints, coincident midpoint and the tangent/angle cases are distinct',async()=>{
 const dom=await load(16);
 try{
  const w=dom.window;
  const circle=choose(w,16,'insCen');
  const slider=circle.querySelector('[data-geometry-control="central"]');
  input(w,slider,178);markerCount(circle,0);
  input(w,slider,180);markerCount(circle,1);
  assert.match(circle.querySelector('.ocg-reading').textContent,/полуокружности/);
  const chord=choose(w,16,'chordDist');
  input(w,chord.querySelector('input'),0);markerCount(chord,0);
  assert.match(chord.querySelector('.ocg-reading').textContent,/диаметром/);
  assert.doesNotMatch(chord.querySelector('.ocg-reading').textContent,/ерпендикуляр/);
  input(w,chord.querySelector('input'),.5);markerCount(chord,1);
  for(const [key,kind,count] of [['twoDiam','twoDiam',0],['diamMON','radii',0],['diamPif','diameter',1],['secTan','secant',1],['twoTan','tangentAngle',2],['tanExt','tangent',2],['tanChord','tangentChord',1]]){
   const host=choose(w,16,key);
   assert.equal(host.dataset.geometryModel,kind);markerCount(host,count);
   if(key==='secTan')eachSetting(w,host,()=>{
    const A=named(host,'A');
    close(length(A,named(host,'K'))**2,length(A,named(host,'B'))*length(A,named(host,'C')));
   });
  }
  choose(w,16,'rhombR');
  const lab=w.document.querySelector('.ocg-answer-label');
  assert.ok(lab.textContent.includes('/'),'two parts of a stacked fraction remain separate in the answer prompt');
 }finally{dom.window.close();}
});

test('17: parallel sides, heights outside the base, and diagonal ratios use the right figure',async()=>{
 const dom=await load(17);
 try{
  const w=dom.window;
  const rightTrap=choose(w,17,'trapRect');
  assert.equal(rightTrap.dataset.geometryModel,'rightTrap');
  eachSetting(w,rightTrap,()=>{
   const [A,B,C,D]=points(rightTrap.querySelector('polygon'));
   close(A[0],B[0]);close(B[1],C[1]);close(A[1],D[1]);
   assert.ok(C[0]<D[0]);markerCount(rightTrap,2);
   assert.doesNotMatch(rightTrap.textContent,/Противоположные углы равны/);
  });
  const ratio=choose(w,17,'trapDiagAO');
  eachSetting(w,ratio,()=>{
   const [A,B,C,D,O]=[...'ABCDO'].map(k=>named(ratio,k));
   close(length(A,O)+length(O,C),length(A,C));
   close(length(A,O)/length(O,C),length(A,D)/length(B,C));
  });
  for(const key of ['trapDiagFindC','trapDiagBS','trapDiagSmallBase','trapBDA','trapBisector']){
   const host=choose(w,17,key);
   assert.equal(host.dataset.geometryModel,key==='trapBisector'?'trapBisector':key==='trapBDA'?'trapBD':'trapDiagonal');
   const [A,B,C,D]=points(host.querySelector('polygon'));
   close(length(A,B),length(C,D));
   if(key==='trapBisector')close(length(A,B),length(B,C));
  }
  for(const key of ['trapArea','parHeights']){
   const host=choose(w,17,key),slider=host.querySelector('[data-geometry-control="shift"]');
   input(w,slider,-2);markerCount(host,2);
   const [A,,,T]=points(host.querySelector('polygon'));
   assert.ok(T[0]<A[0]);
   assert.ok([...host.querySelectorAll('line.ocg-dashed')].some(n=>+n.getAttribute('x1')===T[0]&&+n.getAttribute('y1')===A[1]&&+n.getAttribute('x2')===A[0]&&+n.getAttribute('y2')===A[1]));
   input(w,slider,0);markerCount(host,2);
   assert.equal(host.querySelectorAll('line.ocg-dashed').length,1);
  }
 }finally{dom.window.close();}
});

test('18: whole cells, circles and a parallel section are not interchangeable',async()=>{
 const dom=await load(18);
 try{
  const w=dom.window,circles=choose(w,18,'circRatio');
  assert.equal(circles.dataset.geometryModel,'gridCircles');
  eachSetting(w,circles,()=>{
   const [r,R]=[...circles.querySelectorAll('.ocg-circle')].map(c=>+c.getAttribute('r'));
   assert.ok(R>r);
   close(Number(circles.querySelector('.ocg-reading').textContent.split(' = ').pop().slice(0,-1).replace(',','.')),(R/r)**2);
  });
  const cells=choose(w,18,'areaFig');
  assert.equal(cells.dataset.geometryModel,'gridCells');
  assert.match(cells.querySelector('.ocg-reading').textContent,/по 9/);
  const similar=choose(w,18,'segAB');
  eachSetting(w,similar,()=>{
   const [P,A,B,C,D]=[...'PABCD'].map(k=>named(similar,k));
   close(A[1],B[1]);close(C[1],D[1]);
   close(length(A,B)/length(C,D),length(P,A)/length(P,C));
  });
  markerCount(choose(w,18,'tanA'),1);
  markerCount(choose(w,18,'areaRhomb'),1);
 }finally{dom.window.close();}
});

test('each task opens with its own action, with no extra grading or loss of the answer',async()=>{
 const moves=new Set();
 for(const n of [16,17,18]){
  const dom=await load(n);
  try{
   const w=dom.window,doc=w.document;
   const keys=w.eval(n===17?'SUBKEYS':'Object.keys(SUBS)');
   for(const key of keys){
    const model=choose(w,n,key),answer=doc.querySelector(n===18?'#ansIn':'#ans');
    const move=doc.querySelector('#courseHintPanel .ocg-first-move');
    assert.ok(move,key);
    assert.ok(move.compareDocumentPosition(model)&w.Node.DOCUMENT_POSITION_FOLLOWING,key);
    assert.ok(move.textContent.length>30,key);
    assert.doesNotMatch(move.textContent,/NaN|undefined|Infinity|Сверь все условия правила/,key);
    assert.ok(!moves.has(move.textContent),key);
    moves.add(move.textContent);
    input(w,answer,'12,3');
    doc.querySelector('#courseHintToggle').click();
    const old=w.localStorage.getItem('mathExamCourseProgress.v1');
    assert.equal(move.previousElementSibling.tagName,'H3');
    model.open=true;
    const slider=model.querySelector('input[type="range"]');
    input(w,slider,slider.max);
    assert.equal(answer.value,'12,3');
    assert.equal(w.localStorage.getItem('mathExamCourseProgress.v1'),old);
   }
  }finally{dom.window.close();}
 }
});

test('15: hints distinguish a given angle, a straight angle and a wrong operation',async()=>{
 const route='oge/geometry/task-15-external-angle.html';
 const dom=new JSDOM(fs.readFileSync(path.join(root,route),'utf8'),{
  url:'https://mathexam.space/'+route,runScripts:'dangerously',resources:new Local(),pretendToBeVisual:true
 });
 try{
  const w=dom.window;
  await new Promise(resolve=>w.addEventListener('load',resolve,{once:true}));
  const field=w.document.querySelector('#ocg15-answer');
  const action=w.document.querySelector('.ocg-lesson-answer button');
  const feedback=w.document.querySelector('.ocg-feedback');
  for(const [value,pattern] of [['142',/внутренний/],['180',/весь развёрнутый/],['322',/сложил/],['38,0000000000000001',/Прибавь/],['38,0',/Верно/]]){
   input(w,field,value);
   assert.equal(feedback.textContent,'');
   action.click();
   assert.match(feedback.textContent,pattern);
   assert.equal(field.value,value);
  }
 }finally{dom.window.close();}
});

test('16: a cyclic trapezoid keeps both bases parallel, with opposite angles supplementary',async()=>{
 const dom=await load(16);
 try{
  const w=dom.window,host=choose(w,16,'cyclTrap');
  assert.equal(host.dataset.geometryModel,'cyclicTrap');
  eachSetting(w,host,()=>{
   const [A,B,C,D]=points(host.querySelector('polygon'));
   const {center,radius}=circleGeometry(host);
   for(const vertex of [A,B,C,D])close(length(center,vertex),radius);
   close(A[1],D[1]);close(B[1],C[1]);
   assert.ok(length(B,C)<length(A,D));
   close(length(A,B),length(C,D));
   const angle=(p,q,r)=>Math.acos(((p[0]-q[0])*(r[0]-q[0])+(p[1]-q[1])*(r[1]-q[1]))/(length(p,q)*length(q,r)))*180/Math.PI;
   close(angle(B,A,D),+host.querySelector('input').value);
   close(angle(B,A,D)+angle(B,C,D),180);
   markerCount(host,0);
  });
 }finally{dom.window.close();}
});

test('17: two lengths must be consecutive digits, with no attempt lost to formatting',async()=>{
 const dom=await load(17);
 try{
  const w=dom.window,d=w.document;
  choose(w,17,'rhombHeightSegments');
  assert.equal(w.eval('CUR.ans'),'1717');
  const field=d.querySelector('#ans'),button=d.querySelector('#chk');
  const before=w.localStorage.getItem('mathExamCourseProgress.v1');
  for(const raw of ['-1717','−1717','1/717','1,717','1.717','17 17','17,17','17;17','x1717']){
   input(w,field,raw);
   button.click();
   assert.match(d.querySelector('#fb').textContent,/без пробелов/);
   assert.equal(field.value,raw);
   assert.equal(button.disabled,false);
   assert.equal(w.localStorage.getItem('mathExamCourseProgress.v1'),before);
   const enter=new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true});
   assert.equal(field.dispatchEvent(enter),false);
   assert.equal(w.localStorage.getItem('mathExamCourseProgress.v1'),before);
  }
  assert.ok(w.eval('ARCHIVE.every(item=>isRight(build(item.sub,item.p,{}),String(item.exp)))'));
  for(let n=10;n<=30;n++){
   const task=w.eval('build("rhombHeightSegments",{a:'+2*n+',ang:60},{gen:true})');
   const answer=String(n)+n;
   assert.equal(task.ans,answer);
   assert.equal(w.isRight(task,' '+answer+' '),true);
   for(const wrong of [String(n),String(2*n),'-'+answer,n+'/'+n,n+','+n,n+' '+n]){
    assert.equal(w.isRight(task,wrong),false,wrong);
   }
  }
  for(const raw of ['3,5','3.5','7/2'])assert.equal(w.isRight({ansFmt:'num',ans:3.5},raw),true);
  input(w,field,'1717');button.click();
  assert.equal(button.disabled,true);
  assert.match(d.querySelector('#fb').textContent,/Верно/);
 }finally{dom.window.close();}
});

test('17: the board records only the corrected submission and replays its exact answer',async()=>{
 const a=await load(17,true),b=await load(17,true);
 try{
  const w=a.window,d=w.document,picker=d.querySelector('#oge-board-subtype');
  picker.value='rhombHeightSegments';
  picker.dispatchEvent(new w.Event('change',{bubbles:true}));
  const expected=w.eval('CUR.ans'),field=d.querySelector('#ans');
  input(w,field,'−'+expected);d.querySelector('#chk').click();
  assert.equal(w.OgeGeometryBoard.getState().actions.length,0);
  assert.equal(d.querySelector('#chk').disabled,false);
  input(w,field,expected);d.querySelector('#chk').click();
  const state=w.OgeGeometryBoard.getState();
  assert.equal(state.actions.length,1);
  assert.equal(state.actions[0][1],expected);
  b.window.OgeGeometryBoard.applyState(b.window.JSON.parse(JSON.stringify(state)));
  assert.equal(b.window.document.querySelector('#ans').value,expected);
  assert.equal(b.window.document.querySelector('#chk').disabled,true);
  assert.match(b.window.document.querySelector('#fb').textContent,/Верно/);
 }finally{a.window.close();b.window.close();}
});

// The v1 wire data below is fixed to 80ca03e, independent of today's config.
// A legacy snapshot must round-trip verbatim, not silently lose open help,
// a reference zoom, a typed answer or a slider at its old upper bound.
const savedModels=[
 ['insCen twoDiam diamMON diamsPair mnDiam diamTri diamPif rectDiag','circleAngle',{central:180,vertex:340},[],0],
 ['cyclQuad cyclTrap','cyclic',{vertex:320},[],0],
 ['eqR2a eqDist2a sqR2a sqInD sqInR eqA2r eqR2h eqR2aIn','regular',{sides:6,radius:5},[],1],
 ['sinR','sine',{angle:75,radius:5},[],1],
 ['sqMidO chordDist','chord',{distance:4.5},[],1],
 ['sqCircum','squareIncircle',{radius:5},[],0],
 ['trapH Spr rhombR','incircle',{radius:5},[],1],
 ['tanQuad tanTrap tanExt twoTan','tangent',{distance:12},[],0],
 ['secTan chordsX','power',{offset:3},[],0],
 ['tanChord','tangentChord',{arc:160},[],0],
 ['rtHyp45 dist midBC leg tanA segCmp','gridLength',{horizontal:8,vertical:6},[],1],
 ['sqDiag sqAreaSide sqAreaPerim','square',{side:8},[],1],
 ['rectDiagAngle rectDiagBO rhombDiag','diagonal',{width:6,height:4},[],1],
 ['rhombAngle parDiagHalf parAngle parDiagAngles parBisector trapDiagFindC trapDiagBS trapDiagSmallBase','angles',{angle:85},[],0],
 ['rhombACD rhombPerpDiag rhombHeightBigDiag rhombHeightSegments','diagonal',{width:6,height:4},[],0],
 ['rhombHeight rhombAreaPerim rhombAreaDist','rhombHeight',{side:7,angle:80},[],1],
 ['rhombAreaDiag areaRhomb','rhombArea',{diagonal1:12,diagonal2:8},[true],1],
 ['rhombSideSmallDiag trapBisector','isosceles',{angle:65},[],0],
 ['parTrapDAEC parTriCBE parHeights areaPar','area',{base:9,height:5,shift:2},[],1],
 ['trapMid trapArea trapDiag45h trap45Area areaTrap','area',{base:9,height:5,shift:2,top:6},[],1],
 ['trapIso trapSum trapCutBase trap45Base trapBDA','trapezoidAngles',{angle:80},[],0],
 ['trapRect','angles',{angle:85},[],1],
 ['trapDiagAO segAB','ratio',{scale:3},[],0],
 ['trapMidSeg','trapezoidMidSegments',{top:6,base:12},[true],1],
 ['midTri','midline',{base:10,top:4},[true],1],
 ['midTrap','midline',{base:10,top:6},[true],1],
 ['areaTri areaFig','gridArea',{base:9,height:6},[true],1],
 ['circRatio','ratio',{scale:3},[],1]
];
for(const n of [16,17,18])test('OGE '+n+': existing board and homework snapshots restore without migration',async()=>{
 const dom=await load(n,true);
 try{
  const w=dom.window,board=w.OgeGeometryBoard;
  const keys=w.eval(n===17?'SUBKEYS':'Object.keys(SUBS)');
  const saved=w.localStorage.getItem('mathExamCourseProgress.v1');
  for(const key of keys){
   const fixture=savedModels.find(([members])=>members.split(' ').includes(key));
   assert.ok(fixture,key);
   const [,kind,controls,toggles,zoom]=fixture;
   const packet={
    task:{key,source:'generator',value:871},filter:{topic:'all',source:n===16?'mix':'all',sub:'all'},
    actions:[],answer:'17',helpUsed:true,helpOpen:true,settingsOpen:false,
    details:zoom?[false,true,true,true,true]:[false,true,true],referenceZoom:zoom?[true]:[],
    model:{kind,open:true,controls,toggles}
   };
   const local=w.JSON.parse(JSON.stringify(packet));
   assert.equal(board.validateState(local),true,key);
   board.applyState(local);
   assert.deepEqual(clone(board.getState()),packet,key);
   const broken=w.JSON.parse(JSON.stringify(packet));
   broken.model.controls[Object.keys(controls)[0]]+=1;
   assert.equal(board.validateState(broken),false,key+' must reject a value beyond the saved maximum');
   assert.deepEqual(clone(board.getState()),packet,key+' invalid state must not change the active task');
  }
  assert.equal(w.localStorage.getItem('mathExamCourseProgress.v1'),saved);
 }finally{dom.window.close();}
});

test('17: replay keeps an accepted historical pair without accepting a new malformed submission',async()=>{
 const dom=await load(17,true);
 try{
  const w=dom.window,d=w.document,board=w.OgeGeometryBoard;
  const index=w.eval("ARCHIVE.findIndex(a=>a.sub==='rhombHeightSegments'&&a.exp==='1717')");
  assert.ok(index>=0);
  const packet={
   task:{key:'rhombHeightSegments',source:'archive',value:index},
   filter:{topic:'all',source:'all',sub:'all'},
   actions:[['check','17,17',false]],answer:'17,17',helpUsed:false,helpOpen:false,settingsOpen:false,
   details:[false,false,false],referenceZoom:[],
   model:{kind:'diagonal',open:false,controls:{width:4,height:3},toggles:[]}
  };
  const local=value=>w.JSON.parse(JSON.stringify(value));
  const previous=w.localStorage.getItem('mathExamCourseProgress.v1');
  assert.equal(board.validateState(local(packet)),true);
  assert.equal(board.validateState(local({...packet,answer:'18'})),false,'closed answer is still locked');
  assert.equal(board.validateState(local({...packet,actions:[...packet.actions,['check','1717',false]]})),false);
  assert.equal(board.isApplyingState(),false);
  board.applyState(local(packet));
  assert.equal(d.querySelector('#chk').disabled,true);
  assert.match(d.querySelector('#fb').textContent,/Верно/);
  assert.deepEqual(clone(board.getState()),packet);
  assert.equal(board.isApplyingState(),false);
  assert.equal(w.eval("isRight(CUR,'17,17')"),false);
  board.applyState(local({...packet,actions:[],answer:''}));
  const field=d.querySelector('#ans'),check=d.querySelector('#chk');
  input(w,field,'17,17');check.click();
  assert.equal(check.disabled,false);
  assert.match(d.querySelector('#fb').textContent,/без пробелов/);
  assert.equal(board.getState().actions.length,0);
  input(w,field,'1717');check.click();
  assert.equal(check.disabled,true);
  assert.match(d.querySelector('#fb').textContent,/Верно/);
  assert.equal(w.localStorage.getItem('mathExamCourseProgress.v1'),previous);
 }finally{dom.window.close();}
});

// Publish checks belong to the main-branch run. Pull requests check their
// checkout, since the public domain still serves the preceding release.
test('school planimetry publication inventory is complete',()=>{
  const {files,entries,expected}=require('./planimetry-published.cjs');
  assert.equal(expected.size,files.length);
  for(const entry of entries)assert.match(fs.readFileSync(path.join(root,entry,'index.html'),'utf8'),/\/assets\/assistant\/navigator-widget\.js/);
});
if(process.env.GITHUB_EVENT_NAME==='push' && process.env.GITHUB_REF==='refs/heads/main' &&
   process.env.GITHUB_REPOSITORY==='ladynata-cloud/math-exam-fipi'){
  test('published planimetry and OGE models match the delivered revision',require('./planimetry-published.cjs').verify);
}
