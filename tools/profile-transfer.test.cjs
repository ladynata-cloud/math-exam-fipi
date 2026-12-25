'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const map=require('../ege-profil/exam-map.js');
const S=require('../ege-profil/start/state.js');
const D=['geometry','algebra','applied','equations','functions','probability','stereo']
 .flatMap(n=>require('../ege-profil/start/'+n+'-data.js'));
const fullCourse=D.concat(require('../ege-profil/start/vector-basics-data.js'));
const sources=["plane","arrow","solid","event","symbol","trig","analysis","vector","applied","first","triangle","extrema","graph","box","chance","algebra"];
const bank=Object.assign({},...sources.map(n=>require('../ege-profil/rehearsal/'+n+'-transfer.js')));
const {matches}=require('../ege-profil/rehearsal/practice.js');
const expected={
 'geo-angles':'plSum plEqual plExterior plRatio plBisect plParallel',
 'geo-similarity':'plSide plInside plPerimeter plArea plAreaSide plSplit',
 'geo-quadrilaterals':'plRectangle plHeight plRhombus plMidline plParallelogram plTrapezoid',
 'geo-circle':'plInscribed plCentral plDiameter plTangent plMajor plTangents',
 'vec-basics-reading':'arName arName arZero arName arName arZero',
 'vec-basics-equality':'arCompare arCopy arParallel arCompare arParallel arCopy',
 'vec-basics-triangle':'arWalk arMove arReturn arWalk arMove arWalk',
 'vec-basics-parallelogram':'arDiagonal arDiagonal arDiagonal arDiagonal arDiagonal arDiagonal',
 'vec-basics-difference':'arOpposite arDifference arDifference arOpposite arDifference arDifference',
 'vec-basics-scale':'arStretch arReverse arCollapse arStretch arReverse arStretch',
 'vec-basics-coordinates':'arGridX arGridY arPointY arGridX arPointY arPointX',
 'vec-basics-length':'arStraight arStraight arLength arLength arStraight arLength',
 'vec-basics-dot':'arRight arDot arDot arRight arDot arDot',
 'stereo-cube':'soCubeVolume soCubeEdge soCubeVolumeScale soCubeArea soCubeAreaScale soCubeNew',
 'stereo-prism':'soPrismVolume soPrismHeight soPrismBase soPrismVolume soPrismHeight soPrismSide',
 'stereo-pyramid':'soPyramidVolume soPyramidHeight soPyramidCompare soPyramidVolume soPyramidHeight soPyramidBase',
 'stereo-cylinder':'soCylinderVolume soCylinderSide soCylinderArea soCylinderDiameter soCylinderHeight soCylinderRadius',
 'stereo-cone':'soConeVolume soConeHeight soConeSide soConeVolume soConeSlant soConeArea',
 'stereo-sphere':'soSphereArea soSphereVolume soSphereRadius soSphereDiameter soSphereVolume soSphereScale',
 'stereo-compound':'soCut soTube soJoin soCut soTube soJoin',
 'prob-complement':'evRest evOther evRest evRest evOther evRest',
 'prob-range':'evRange evRange evRange evRange evRange evRange',
 'prob-independent':'evBoth evAny evOrder evBoth evAny evOrder',
 'eq-linear':'syLinear syLinear syLinear syLinear syLinear syLinear',
 'eq-rational':'syDenominator syDenominator syDenominator syDenominator syDenominator syDenominator',
 'eq-quadratic':'syLarger sySmaller syLarger sySmaller syLarger sySmaller',
 'eq-root':'syRoot syRoot syRoot syRoot syRoot syZeroRoot',
 'expr-powers':'syPowers syPowers syPowers syPowers syPowers syPowers',
 'expr-fractions':'syCancel syCancel syCancel syCancel syCancel syCancel',
 'expr-logarithms':'syLogSum syLogDiff syLogRatio syLogSum syLogDiff syLogRatio',
 'trig-angle':'trAngle trAngle trAngle trAngle trAngle trAngle',
 'trig-coordinates':'trSin trCos trSin trCos trSin trCos',
 'trig-special':'trSinTable trCosTable trSinTable trSinTable trCosTable trCosTable',
 'trig-tangent':'trTangent trTangent trTangent trTangent trTangent trTangent',
 'algebra-cosine':'trCosSign trCosSign trCosSign trCosSign trCosSign trCosSign',
 'algebra-double-angle':'trDouble trDouble trDouble trDouble trDouble trDouble',
 'calc-tangent':'anSlope anSlope anSlope anSlope anSlope anSlope',
 'calc-value':'anQuadratic anCubic anReciprocal anQuadratic anCubic anReciprocal',
 'calc-special':'anExp anLog anRoot anExp anLog anRoot',
 'calc-integral':'anArea anSplit anPrimitive anArea anSplit anPrimitive',
 'fn-line':'anLine anLine anLine anLine anLine anLine',
 'fn-parabola':'anParabola anParabola anParabola anParabola anParabola anParabola',
 'fn-explog':'anBaseExp anBaseLog anBaseExp anBaseLog anBaseExp anBaseLog',
 'geo-right':'gHyp gLeg gSin gCos gTan gPerimeter',
 'geo-area':'gArea gAltitude gParallelogram gShare gHeight gArea',
 'vec-coordinates':'vShift vShift vEnd vStart vShift vMove',
 'vec-length':'vLength vLength vDistance vLength vMissing vStretch',
 'vec-operations':'vSum vDiff vScale vLinear vEquation vNormDiff',
 'vec-dot':'vDot vDot vPerp vAngle vSelf vCos',
 'applied-formula':'aHeat aPower aPressure aHeat aPower aPressure',
 'applied-formula-limit':'aBrake aDecay aVoltage aBrake aDecay aVoltage',
 'applied-motion':Array(6).fill('aMotion').join(' '),
 'applied-work':'aJoint aProduction aMissing aJoint aProduction aMissing',
 'applied-mixture':'aMix aDilute aCompare aMix aDilute aCompare',
 'algebra-exponential':Array(6).fill('lPower').join(' '),
 'algebra-logarithmic':Array(6).fill('lLog').join(' '),
 'expr-roots':'rProduct rRatio rAbs rProduct rRatio rAbs',
 'calc-sign':'dLocal dLocal dInterval dLocal dLocal dInterval',
 'calc-graph':Array(6).fill('dSlope').join(' '),
 'calc-extreme':'eVertex eEnds eCubic eEnds eOutside eCubic',
 'fn-hyperbola':Array(6).fill('fShift').join(' '),
 'prob-count':Array(6).fill('pCount').join(' '),
 'prob-conditional':'pDraw pTotal pGiven pDraw pTotal pGiven',
 'prob-exact':Array(6).fill('pExact').join(' '),
 'stereo-box':'sVolume sSurface sDiagonal sHeight sDiagonal sSurface'
};
const fs=require('node:fs'),vm=require('node:vm');
const url=new URL("https://mathexam.space/ege-profil/start/"),ctx={
 document:{currentScript:{src:new URL('../rehearsal/entry.js',url).href},readyState:'loading',addEventListener(){}},
 location:url,ProfileExamMap:map,ProfileState:S,URL,URLSearchParams,HTMLDialogElement:class{ showModal(){} }
};
vm.runInNewContext(fs.readFileSync(require.resolve('../ege-profil/rehearsal/entry.js'),'utf8'),ctx);
function selection(hash) {url.hash=hash;return [...ctx.ProfileRehearsal.selection()];}

function asText(x){
 for(let d=1;d<=10000;d++){
  const n=Math.round(x*d);
  if(n/d===x)return d===1?String(n):n+'/'+d;
 }
 throw Error('No exact input for '+x);
}
function memory(seed){
 let raw=seed&&JSON.stringify(seed);
 return {getItem:()=>raw||null,setItem:(key,v)=>{assert.equal(key,S.KEY);raw=v;}};
}
const get=id=>fullCourse.find(l=>l.id===id);
const task=(l,s)=>l.tasks.find(t=>t.id===s.taskId);
const finish=(store,l,s,mode='independent')=>{
 const t=task(l,s);
 s.answers=mode==='guided'?t.steps.map(q=>String(q.answer)):[String(t.answer)];
 store.finish(l.id,mode,s);
 assert(s.done);
};
test('390 исходных условия ведут к соответствующему действию, включая повтор после помощи',()=>{
 const state=S.create(fullCourse,memory(),{publicAttempts:true});
 const firstPart=map.entries.slice(0,12).flatMap(e=>e.lessonIds.concat(e.preparationIds));
 assert.deepEqual(new Set(Object.keys(expected)),new Set(firstPart));
 assert.equal(Object.keys(expected).length,65);
 let count=0;
 for(const [id,list] of Object.entries(expected)){
  const l=get(id),keys=list.split(' ');
  assert.equal(keys.length,l.tasks.length);
  l.tasks.forEach((t,i)=>{
   for(const j of [0,1,2]){
    const example=bank[keys[i]](j);
    assert(Number.isFinite(Number(t.answer)) ? Math.abs(example.answer-Number(t.answer))>1e-8 : String(example.answer)!==String(t.answer),t.id+' discloses the same answer');
   }
   for(const mode of [i<3?'plan':'independent','guided']){
    const s=state.data.sessions[id+':'+mode]={taskId:t.id,draft:'123',wrong:true};
    const selected=selection('#practice/'+id+'/'+mode);
    assert.equal(selected[0],keys[i],t.id);
    assert.equal(new Set(selected).size,selected.length);
    assert.deepEqual(Object.keys(S.currentTask(id,mode)).sort(),['id','kind']);
    assert.equal(s.draft,'123');
   }
   count++;
  });
 }
 assert.equal(count,390);
});
test('Из всех двенадцати номеров доступны 186 тренировок с тремя разными ответами',()=>{
 const keys=new Set();
 for(let n=1;n<=12;n++){
  const choices=selection('#fipi/2027/'+n);
  assert.equal(choices[0],String(n));
  const added=choices.filter(key=>Object.hasOwn(bank,key));
  assert(added.length);
  for(const key of added){
   assert(!keys.has(key));keys.add(key);
   const tasks=[0,1,2].map(bank[key]);
   for(const field of ['answer','prompt'])assert.equal(new Set(tasks.map(q=>q[field])).size,3,key);
   for(const q of tasks){
    assert(q.steps.length>=2);
    assert.equal(q.methods.length,3);
    assert(!matches(asText(q.mistake[0]),q.answer),key);
    assert.equal(q.steps.at(-1)[2],q.answer,key);
    for(const x of [q.answer,q.mistake[0],...q.steps.map(s=>s[2])])assert(matches(asText(x),x),key);
   }
  }
 }
 assert.deepEqual(keys,new Set(Object.keys(bank)));
 assert.equal(keys.size,186);
});
test('Прямой вход и переход из разбора предпочитают другой ответ, затем сохраняют черновик и статус повтора',()=>{
 const repeats=D.filter(l=>new Set(l.tasks.slice(-3).map(t=>t.answer)).size<3&&Number(map.forLesson(l.id)?.number)>0&&map.forLesson(l.id).number<=12);
 assert.equal(repeats.length,8);
 for(const l of repeats)for(const afterHelp of [false,true]){
  const storage=memory(),create=()=>S.create(fullCourse,storage,{publicAttempts:true});
  const st=create();
  let first;
  if(afterHelp){
   const guided=st.start(l.id,'guided');
   finish(st,l,guided,'guided');
   const preview=st.independentHandoff(l.id,guided);
   assert.equal(preview.kind,'new');
   assert(!st.data.seen[preview.taskId]);
   first=st.independentHandoff(l.id,guided,true).session;
   assert.equal(first.taskId,preview.taskId);
   assert.notEqual(task(l,first).answer,task(l,guided).answer,l.id);
  }else first=st.start(l.id,'independent');
  finish(st,l,first);
  const next=st.start(l.id,'independent',true);
  assert.notEqual(task(l,first).answer,task(l,next).answer,l.id);
  next.draft='17/9';st.persist();
  const resumed=create(),s=resumed.start(l.id,'independent');
  assert.equal(s.draft,'17/9');assert.equal(s.taskId,next.taskId);
  assert.equal(resumed.independentHandoff(l.id,first,true).kind,'resume');
  finish(resumed,l,s);
  const last=resumed.start(l.id,'independent',true);
  assert(!last.familiar);last.assisted=true;finish(resumed,l,last);
  const again=resumed.start(l.id,'independent',true);
  assert(again.familiar);finish(resumed,l,again);
  assert.equal(resumed.record(l.id).independent.length,2);
 }
});
test('История без счётчика посещений сохраняется и не превращается в новое самостоятельное решение',()=>{
 for(const id of Object.keys(expected)){
  const l=get(id),ids=l.tasks.slice(-3).map(t=>t.id);
  for(const key of ['guided','mistakes','recovered','checkpointIndependent','independent']){
   const storage=memory({version:1,records:{[id]:{[key]:ids}},seen:{},sessions:{}});
   const st=S.create(fullCourse,storage,{publicAttempts:true}),s=st.start(id,'independent');
   assert.equal(s.familiar,true,id+' '+key);finish(st,l,s);
   assert.deepEqual(st.record(id).independent,key==='independent'?ids:[]);
   assert.deepEqual(JSON.parse(storage.getItem(S.KEY)).records[id][key],ids);
  }
 }
});
test('Старый черновик сохраняется, собственный первый визит не считается повтором',()=>{
 const id='geo-circle',l=get(id),t=l.tasks[3],key=id+':independent';
 for(const evidence of ['guided','checkpointIndependent','mistakes','recovered','visits','plan','clean']){
  const draft={taskId:t.id,step:0,started:'2026-12-24T11:00:00Z',draft:'17/4',answers:[],familiar:false};
  const sessions={[key]:draft};
  if(evidence==='plan')sessions[id+':plan']={...draft,assisted:true};
  const records=['clean','visits','plan'].includes(evidence)?{}:{[id]:{[evidence]:[t.id]}};
  const seed={version:1,sessions,records,seen:{[t.id]:evidence==='visits'?2:1}};
  for(const entry of ['direct','handoff','finish']){
   const storage=memory(seed),st=S.create(fullCourse,storage,{publicAttempts:true});
   const s=entry==='direct'?st.start(id,'independent'):entry==='handoff'?
    st.independentHandoff(id,{taskId:l.tasks[0].id},true).session:st.data.sessions[key];
   assert.equal(s.draft,draft.draft);
   assert.equal(s.taskId,t.id);
   if(entry!=='finish')assert.equal(s.familiar,evidence!=='clean',entry+' '+evidence);
   finish(st,l,s);
   assert.deepEqual(st.record(id).independent,evidence==='clean'?[t.id]:[],entry+' '+evidence);
   assert.equal(s.familiar,evidence!=='clean');
  }
  const legacy=S.create(fullCourse,memory(seed));
  assert.equal(legacy.start(id,'independent').familiar,false);
 }
});
test('История из другой вкладки учитывается перед зачётом и не изменяет старые результаты',()=>{
 const id='geo-circle',l=get(id),storage=memory(),st=S.create(fullCourse,storage,{publicAttempts:true});
 const s=st.start(id,'independent'),other=JSON.parse(storage.getItem(S.KEY));
 const old=l.tasks[5].id;
 other.records[id]={independent:[old],guided:[s.taskId]};
 storage.setItem(S.KEY,JSON.stringify(other));
 finish(st,l,s);
 assert(s.familiar);
 assert.deepEqual(st.record(id).independent,[old]);
 assert.deepEqual(st.record(id).recovered,[s.taskId]);
});
module.exports={sources,bank,asText,expected,D,fullCourse,selection};
