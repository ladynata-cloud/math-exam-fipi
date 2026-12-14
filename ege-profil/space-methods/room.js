// Joint №14 lesson. The adapter is loaded only by the dedicated trainer entry.
(function(){
'use strict';
let frame;
try{
 if(parent===window||parent.location.origin!==location.origin||
    !/^\/trainers\/(?:trainer-board|group-board)\.html$/.test(parent.location.pathname))return;
 frame=window.frameElement;
}catch{return;}
const sdk=window.MathExamBoard;
const root=document.documentElement;
const readonly=()=>!!frame?.inert;
const setRole=()=>root.toggleAttribute('data-space-readonly',readonly());
setRole();
if(frame)new MutationObserver(setRole).observe(frame,{attributes:true,attributeFilter:['inert']});
root.classList.add('space-room');
const notice=document.createElement('p');
notice.className='shared-notice wrap';
notice.textContent='Общее занятие. Участники видят ввод и черновик. Личные результаты хранятся отдельно.';
document.querySelector('header').after(notice);
const adapt=el=>{
 for(const a of el.querySelectorAll('a:not([href^="#"])')){a.target='_blank';a.rel='noopener noreferrer';}
};
adapt(document);
const bytes=v=>new TextEncoder().encode(JSON.stringify(v)).length;
function trim(cache){
 // An upper bound below the board's 64 KiB limit leaves space for the model.
 // Evict complete old exercises first; the active exercise is always newest.
 while(cache.size>1&&bytes([...cache])>42500){
  const oldest=[...cache.keys()].find(k=>k!=='last');
  if(!oldest||cache.size===2&&cache.has('last'))break;
  cache.delete(oldest);
 }
}
const exact=(o,keys)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const bool=x=>typeof x==='boolean';
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const plain=(s,n)=>typeof s==='string'&&s.length<=n&&!/<\/?[a-z][^>]*>/i.test(s)&&!/[\u0000-\u0008\u000b-\u001f\u007f]/.test(s);
const fit=(v,max,fn)=>Array.isArray(v)&&v.length<=max&&v.every(fn);
const camera=v=>exact(v,['yaw','pitch','zoom'])&&[v.yaw,v.pitch,v.zoom].every(Number.isFinite)&&
 Math.abs(v.yaw)<=360&&Math.abs(v.pitch)<=90&&v.zoom>=.58&&v.zoom<=2.2;
function lab(v){
 if(!exact(v,['index','value','trial','found','answer','checked','view'])||!integer(v.index,0,2)||!camera(v.view))return false;
 const [min,max,target]=[[-4,4,-1],[1,24,9],[-3,4,2]][v.index];
 const range=x=>Number.isFinite(x)&&x>=min&&x<=max&&Number.isInteger(x*2);
 return range(v.value)&&(v.trial===null||range(v.trial))&&plain(v.answer,90)&&bool(v.found)&&bool(v.checked)&&
   (v.trial!==null||!v.found)&&(v.found||!v.answer&&!v.checked&&(v.trial===null||v.value!==target&&v.trial!==target));
}
const flags=['started','credit','solution','repeat','help','assisted','prior'];
function validMode(t,k){
 return k==='learn'||(t.final?k==='solo':k==='later'||k==='transfer');
}
function validRecord(t,k,r){
 if(!r||typeof r!=='object'||Array.isArray(r))return false;
 const max=t.steps.length;
 for(const [key,v] of Object.entries(r)){
  if(key==='ordinates'){if(t.id!=='v1'||k!=='learn'||v!==true)return false;}
  else if(flags.includes(key)){if(!bool(v))return false;}
  else if(key==='step'||key==='shown'){if(k!=='learn'||!integer(v,0,max))return false;}
  else if(key==='done'||key==='wrong'){if(!integer(v,1,Number.MAX_SAFE_INTEGER))return false;}
  else if(key==='note'){if(!plain(v,1600))return false;}
  else if(key==='draft'){if(!fit(v,4,x=>plain(x,130)))return false;}
  else if(key==='checks'){if(!fit(v,t.proof.length,x=>x===null||bool(x)))return false;}
  else if(key==='lastError'){
   if(!exact(v,['step','value','why'])||!integer(v.step,0,max-1)||!plain(v.value,650)||!plain(v.why,1400))return false;
  }else return false;
 }
 return k!=='learn'||Boolean(r.done)===(r.step===max);
}
function validRecords(rows,items){
 if(!Array.isArray(rows)||rows.length>items.size+1||bytes(rows)>45000)return false;
 const used=new Set();
 for(const row of rows){
  if(!Array.isArray(row)||row.length!==2||used.has(row[0]))return false;
  const [key,val]=row;used.add(key);
  if(key==='last'){
   if(!Array.isArray(val)||val.length!==2||!items.has(val[0])||!validMode(items.get(val[0]),val[1]))return false;
   continue;
  }
  const t=items.get(key);
  if(!t||!exact(val,['modes'])||!val.modes||typeof val.modes!=='object'||Array.isArray(val.modes))return false;
  if(!Object.entries(val.modes).every(([k,r])=>validMode(t,k)&&validRecord(t,k,r)))return false;
 }
 return true;
}
const stateKeys=['route','records','stage','passed','chosen','choice','hint','home','filters','open','result','bad','view','position'];
function install({items,bank,routes,snapshot,restore,upgradeOrdinateSteps}){
 if(!sdk){notice.textContent='Связь с доской не установлена. Обновите страницу.';return;}
 const tags=new Set(['',...bank.flatMap(x=>x.tags)]),years=new Set(['',...bank.map(x=>x.source.name.match(/20\d\d/)?.[0])]);
 const homePoints=Object.keys(items.get('v1').scene.points);
 function upgrade(input){
  if(!sdk.validateState(input).ok||!exact(input,stateKeys)||!Array.isArray(input.records))return null;
  const index=input.records.findIndex(row=>Array.isArray(row)&&row[0]==='v1');
  const old=input.records[index]?.[1]?.modes?.learn;
  if(!old||old.ordinates!==undefined)return input;
  if(!validRecord({...items.get('v1'),steps:{length:5}},'learn',old))return null;
  const s=JSON.parse(JSON.stringify(input));
  s.records[index][1].modes.learn=upgradeOrdinateSteps(old);
  if(s.route==='#v1'&&s.stage>=2){
   if(!integer(s.stage,2,5))return null;
   if(s.passed||s.stage>=3)s.stage+=2;
   if(!s.passed){s.result=null;s.hint=false;s.bad=[];}
  }
  return s;
 }
 function valid(input){
  const s=upgrade(input);
  if(!s||!routes.has(s.route)||!validRecords(s.records,items))return false;
  const [id,kind='learn']=(s.route.slice(1)||'home').split('/'),t=items.get(id);
  if(!bool(s.passed)||!bool(s.hint)||!integer(s.stage,0,t&&kind==='learn'?t.steps.length:0))return false;
  const r=s.records.find(x=>x[0]===id)?.[1]?.modes?.[kind]||{};
  if(s.stage+Number(s.passed)!==(r.step||0))return false;
  const q=t&&(kind==='learn'?t.steps[s.stage]:kind==='solo'?t.final:t[kind]);
  if(s.passed&&!q||!integer(s.choice,-1,(q?.options?.length||0)-1))return false;
  if(!fit(s.chosen,q?.type==='points'?q.a.length:0,v=>typeof v==='string'&&Object.hasOwn(t.scene.points,v))||new Set(s.chosen).size!==s.chosen.length)return false;
  if(s.home!==''&&(id!=='home'||!homePoints.includes(s.home)))return false;
  const f=s.filters;
  if(!Array.isArray(f)||f.length!==3||!tags.has(f[0])||!years.has(f[1])||!bool(f[2]))return false;
  if(!fit(s.open,3,bool)||s.open.length!==3||!fit(s.bad,4,bool))return false;
  if(s.result!==null&&(!Array.isArray(s.result)||s.result.length!==3||!plain(s.result[0],100)||!plain(s.result[1],3000)||!['ok','neutral',''].includes(s.result[2])))return false;
  if(!Array.isArray(s.position)||s.position.length!==2||!integer(s.position[0],0,1000)||!integer(s.position[1],0,1000))return false;
  const hasScene=id==='home'||(t&&(kind==='learn'||kind==='solo'?t.scene:t[kind]?.scene));
  return id==='lab'?lab(s.view):hasScene?camera(s.view):s.view===null;
 }

 const landmarks=()=>[...document.querySelectorAll('header,main h1,.tabs,.statement,.diagram,.model,#activity h2,#inputs,#fb,details,.method,.item,.vl-adjust,.vl-rule,.track,.stats,.card h3,footer')].filter(n=>n.getClientRects().length);
 let position=[0,0],remote=false,moving=false,timer=null;
 function measure(){
  if(scrollY<8){position=[0,0];return;}
  const anchor=innerHeight*.38;
  let best=Infinity;
  landmarks().forEach((el,i)=>{
   const b=el.getBoundingClientRect();
   const dist=Math.abs(b.top+Math.min(b.height,innerHeight)*.35-anchor);
   if(dist<best){best=dist;position=[i,Math.round(1000*Math.min(1,Math.max(0,(anchor-b.top)/Math.max(1,b.height))))];}
  });
 }
 function follow(){
  if(!position[0]){scrollTo(0,0);return;}
  const el=landmarks()[position[0]];
  if(el){const b=el.getBoundingClientRect();scrollTo(0,Math.max(0,scrollY+b.top+b.height*position[1]/1000-innerHeight*.38));}
 }
 // Take plain value copies so no other frame obtains a live reference.
 const clean=s=>s.replace(/<\/?[a-z][^>]*>/gi,m=>m.replace(/</g,'＜').replace(/>/g,'＞')).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,'');
 const getState=()=>JSON.parse(JSON.stringify({...snapshot(),position},(k,v)=>typeof v==='string'?clean(v):v));
 const content=s=>JSON.stringify({...s,view:null,position:null});
 function applyState(state){
  if(!valid(state))return false;
  const s=JSON.parse(JSON.stringify(upgrade(state)));
  const old=getState(),viewOnly=content(old)===content(s);
  clearTimeout(timer);timer=null;
  remote=true;moving=false;
  try{
   position=s.position;
   restore(s,viewOnly);
   if(!viewOnly||old.position.join()!==position.join())follow();
   return true;
  }finally{remote=false;}
 }
 const api=Object.freeze({getState,validateState:valid});
 window.SpaceMethodsBoard=api;
 window.getBoardTrainerState=getState;
 window.applyBoardTrainerState=applyState;
 sdk.register({
  id:'ege-profile-space-methods',version:'1.0.0',stateSchemaVersion:1,parentOrigin:location.origin,getState,
  applyState(s){if(!applyState(s))throw new TypeError('Invalid space lesson state');},
  subscribe(notify){
   const abort=new AbortController(),opts={capture:true,signal:abort.signal};
   // Throttle the continuous motion before the SDK's trailing debounce.
   function publish(){
    if(remote||readonly()||timer!==null)return;
    timer=setTimeout(()=>{timer=null;if(!remote&&!readonly())notify();},72);
   }
   function changed(){
    if(remote||readonly())return;
    requestAnimationFrame(()=>{if(!remote&&!readonly()){measure();publish();}});
   }
   for(const name of ['submit','click','change','input','toggle'])document.addEventListener(name,changed,opts);
   document.addEventListener('me-space-interaction',publish,opts);
   window.addEventListener('hashchange',changed,opts);
   for(const name of ['wheel','touchmove','keydown','pointerdown'])window.addEventListener(name,()=>{moving=!readonly();},{...opts,passive:true});
   window.addEventListener('scroll',()=>{if(!moving||readonly()||remote)return;measure();publish();},{...opts,passive:true});
   return ()=>{clearTimeout(timer);abort.abort();};
  }
 });
 window.addEventListener('mathexam:bridge-diagnostic',e=>{
  if(['remote-apply-failed','hydrate-apply-failed','state-too-large'].includes(e.detail?.code))
   notice.textContent='Не удалось показать общий шаг. Проверьте подключение к доске.';
 });
}
window.SpaceLessonRoom=Object.freeze({trim,adapt,install});
})();
