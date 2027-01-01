// The checkboxes in a pupil's plan are separate from checked attempts.
(function (store) {
  'use strict';
  const box=document.getElementById('practice-record');
  if (!box || !store) return;
  function render() {
    const tasks=Object.entries(store.snapshot().tasks);
    const active=tasks.filter(([,t])=>t.status!=='unseen');
    const mastered=active.filter(([,t])=>t.status==='mastered').length;
    const due=active.filter(([,t])=>!t.revisitPassedClean && t.revisitDueAt && t.revisitDueAt<=Date.now());
    const transfer=active.filter(([,t])=>t.cleanSolves && !t.transferPassedClean);
    const next=due[0] || transfer[0];
    const link=box.querySelector('a');
    box.querySelector('span').textContent='В работе '+(active.length-mastered)+' номеров. Закреплено '+mastered+' из 19.';
    link.href='../books/ege/profile-extra.html'+(next?'?task='+next[0]:'');
    link.textContent=next?(due.length?'Повторить №':'Решить новую задачу №')+next[0]+' →':'К практике по номерам →';
    box.hidden=!active.length;
  }
  window.addEventListener('storage',e=>{if (!e.key || e.key===store.key) render();});
  window.addEventListener('pageshow',render);
  render();
})(window.ProfileStore);
