/* Decide before native stores initialize: a shared room owns no personal work. */
(function (root) {
  'use strict';
  let embedded = false;
  try { embedded = root.parent !== root && root.parent.location.origin === root.location.origin && /\/(?:trainer-board|group-board)\.html$/.test(root.parent.location.pathname); } catch (_) {}
  root.OgeCourseSharedMode = root.MathExamLearning?.managed === true || embedded || new URLSearchParams(root.location.search).get('board') === '1';
})(window);

// Student worksheet only. During synchronous first render, keep a bounded
// copy of the draws made by the inline lesson, never those of other scripts.
// A different route or a fresh visit always uses the original generator.
;(() => {
  if(typeof document==='undefined'||typeof window==='undefined'||self!==top||
     !/^https?:$/.test(location.protocol)||window.MathExamBookEdition||window.MathExamLearning?.managed||
     window.OgeCourseSharedMode||window.OgeGeometryBoardMode||window.MATHEXAM_BRIDGE_OFF||
     document.readyState!=='loading'||window.MathExamFirstDraw)return;
  const path=location.pathname;
  if(!["/trainers/oge-task10-probability.html","/trainers/oge-task11-graphs-trainer.html","/trainers/oge-task12-formulas-trainer.html","/trainers/oge-task14-progressions.html","/trainers/oge-task20-equations.html","/trainers/oge-task21-word-problems.html","/trainers/oge-task22-functions-graphs.html","/trainers/oge-task23-geometry-calculations.html","/trainers/oge-task24-proofs.html","/trainers/oge-task25-geometry.html","/trainers/oge-1-5-trainers/percent-table-trainer.html"].includes(path))return;
  const query=new URLSearchParams(location.search);
  if([...query.keys()].some(k=>!['from','topic','route','practice'].includes(k)))return;
  const route=location.search+location.hash;
  const key='mathexam.return.v1';
  let prior;
  try{
    const type=performance.getEntriesByType('navigation')[0]?.type;
    const records=JSON.parse(sessionStorage.getItem(key)||'[]');
    if(type==='reload'||type==='back_forward'||['circle16','quad17'].includes(history.state?.mxReturn)){
      const draft=records.find(r=>r?.id==='oge:row:'+path && r.path===path)?.draft;
      if(draft?.route===route && Array.isArray(draft.draws) && draft.draws.length<=2500 &&
        draft.draws.every(n=>Number.isFinite(n)&&n>=0&&n<1))prior=draft.draws;
    }
  }catch{}
  const original=Math.random, draws=[];
  function draw(){
    const script=document.currentScript;
    if(finished||(!script&&!domBoot)||script?.src||draws.length>=2500||window.MATHEXAM_BRIDGE_OFF)return original();
    // A replay consumes the same draw as an ordinary boot. Otherwise
    // restoring a draft changes the next independent assessment.
    const fresh=original();
    const value=prior?.[draws.length]??fresh;
    draws.push(value);
    return value;
  }
  // Three engines attach their boot function to DOMContentLoaded. End
  // the recording in the same event, after those synchronous listeners.
  let domBoot=false,finished=false;
  const finish=()=>{finished=true;if(Math.random===draw)Math.random=original;};
  document.addEventListener('DOMContentLoaded',()=>{domBoot=true;},{once:true,capture:true});
  window.addEventListener('DOMContentLoaded',finish,{once:true});
  window.addEventListener('load',finish,{once:true});
  window.MathExamFirstDraw=()=>draws.slice();
  Math.random=draw;
})();

if(typeof window!=='undefined' && window.HTMLDialogElement?.prototype?.showModal)
  document.addEventListener('DOMContentLoaded',()=>{
// MathExam · return and help, registry v1
;(() => {
  if(typeof document==='undefined' || typeof window==='undefined' || window.self!==window.top ||
      window.MATHEXAM_BRIDGE_OFF || window.MathExamBridge || !/^https?:$/.test(window.location.protocol)) return;
  const paths=["/trainers/oge-1-5-trainers/percent-table-trainer.html","/trainers/oge-1-5-trainers/practice-1-5-plan-reading.html"];
  if(!paths.includes(window.location.pathname.replace(/index[.]html$/, '')) ||
     document.querySelector('script[data-mathexam-bridge="v1"]')) return;
  const script=document.createElement('script');
  script.dataset.mathexamBridge='v1';
  script.src='/assets/mathexam-bridge.js';
  document.head.append(script);
})();
},{once:true});
