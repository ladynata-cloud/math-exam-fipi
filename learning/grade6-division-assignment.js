/* Bounded assignment adapter. The public arithmetic and notebook engines are reused unchanged. */
(function(){
'use strict';
const bank={"12":{"dividend":"7,5","divisor":"3","topicId":"decimalNatural","level":"decimalNatural","answer":"2,5"},"13":{"dividend":"4,2","divisor":"8","topicId":"decimalNatural","level":"decimalNatural","answer":"0,525"},"14":{"dividend":"0,84","divisor":"7","topicId":"decimalNatural","level":"decimalNatural","answer":"0,12"},"15":{"dividend":"12,48","divisor":"6","topicId":"decimalNatural","level":"decimalNatural","answer":"2,08"},"16":{"dividend":"6,3","divisor":"0,3","topicId":"decimalDivisor","level":"decimalDivisor","answer":"21"},"17":{"dividend":"7,56","divisor":"0,6","topicId":"decimalDivisor","level":"decimalDivisor","answer":"12,6"},"18":{"dividend":"0,84","divisor":"0,07","topicId":"decimalDivisor","level":"decimalDivisor","answer":"12"},"19":{"dividend":"5,4","divisor":"0,08","topicId":"decimalDivisor","level":"decimalDivisor","answer":"67,5"},"20":{"dividend":"42,84","divisor":"3,6","topicId":"decimalDivisor","level":"decimalDivisor","answer":"11,9"},"21":{"dividend":"18,957","divisor":"0,534","topicId":"decimalDivisor","level":"decimalDivisor","answer":"35,5"},"22":{"dividend":"0,048","divisor":"0,12","topicId":"decimalDivisor","level":"decimalDivisor","answer":"0,4"},"23":{"dividend":"1,75","divisor":"0,025","topicId":"decimalDivisor","level":"decimalDivisor","answer":"70"},"25":{"dividend":"4,56","divisor":"0,12","topicId":"decimalDivisor","level":"decimalDivisor","answer":"38"},"27":{"dividend":"0,72","divisor":"0,032","topicId":"decimalDivisor","level":"decimalDivisor","answer":"22,5"}};
const query=new URLSearchParams(location.search),index=Number(query.get('task'));
const entry=Object.hasOwn(bank,index)&&query.get('task')===String(index)?bank[index]:null;
const send=m=>{if(parent!==window)parent.postMessage({type:'mathexam-grade6-notebook',index,...m},location.origin)};
if(!entry||!window.DivisionGuided){
 window.MathExamRemediationManaged=true;
 document.getElementById('problem').textContent='Открой задание из маршрута.';
 document.getElementById('question').hidden=true;send({kind:'error'});return;
}
document.documentElement.classList.add('grade6-assigned');
if(parent!==window)document.documentElement.classList.add('grade6-embedded');
const {answer,...fixed}=entry;
const G=window.DivisionGuided,normalMake=G.makeProgressive;
G.makeProgressive=function(id,sequence,tier){return id===fixed.topicId?{...fixed}:normalMake.call(G,id,sequence,tier)};
const plan=G.plan(fixed);
if(!G.equal(plan.quotient,answer))throw Error('Несовпадение ответа задания');
const nativeKey='mathExamBasics.guidedDivision.v1',scopeKey='mathexam-grade6-decimals-notebook-v1:'+index;
let storage;try{storage=window.localStorage}catch(e){}
function available(){if(!storage)throw Error('Сохранение недоступно');return storage}
const mapped=k=>k===nativeKey?scopeKey:k;
const scoped={getItem(k){return available().getItem(mapped(k))},setItem(k,v){return available().setItem(mapped(k),v)},removeItem(k){return available().removeItem(mapped(k))},key(i){return available().key(i)},get length(){return available().length}};
Object.defineProperty(window,'localStorage',{configurable:true,value:scoped});
window.addEventListener('storage',e=>{if(e.key===scopeKey)window.dispatchEvent(new StorageEvent('storage',{key:nativeKey,oldValue:e.oldValue,newValue:e.newValue,url:e.url}))});
history.replaceState(null,'',location.pathname+location.search+'#'+fixed.topicId);
let queued=false;
function publish(){
 queued=false;
 const debug=window.__divisionGuidedDebug;if(!debug)return;
 const state=debug.state(),s=state.sessions[state.active];
 if(!s||s.task.topicId!==fixed.topicId||s.task.dividend!==fixed.dividend||s.task.divisor!==fixed.divisor){send({kind:'error'});return}
 send({kind:'progress',step:s.step+Number(s.accepted),total:plan.actions.length,done:s.done,errors:s.errors,hints:s.hints,reveals:s.reveals,height:document.body.scrollHeight});
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(publish)}}
document.addEventListener('mathexam:division-step',schedule);
window.addEventListener('load',schedule);
if(typeof ResizeObserver==='function')new ResizeObserver(schedule).observe(document.body);
schedule();
})();
