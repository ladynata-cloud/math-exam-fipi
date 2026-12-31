(function(root){
  'use strict';
  const key='mathExamGeometry.chords-tangent.proofSketch.v1';
  let drawing=null;
  let timer;
  let dirty=false;
  let storageAvailable=true;
  let warning;

  try {
    drawing=GeoStore.drawing(JSON.parse(root.localStorage.getItem(key)||'null'));
  } catch {
    storageAvailable=false;
  }

  function showWarning(){
    if(!warning)return;
    warning.hidden=storageAvailable;
  }

  function save(){
    clearTimeout(timer);
    if(!dirty)return;
    try {
      root.localStorage.setItem(key,JSON.stringify(drawing));
      storageAvailable=true;
      dirty=false;
    } catch {
      storageAvailable=false;
    }
    showWarning();
  }

  function mount(element){
    const lab=GeoLab.mount(element,{figure:'triangle',goal:'explore'},event=>{
      if(event.type==='goal'||event.type==='goal-attempt')return;
      const snapshot=GeoStore.drawing(JSON.parse(event.board.snapshot()));
      if(!snapshot){
        storageAvailable=false;
        showWarning();
        return;
      }
      drawing=snapshot;
      dirty=true;
      clearTimeout(timer);
      timer=setTimeout(save,150);
    });
    if(drawing){
      const restored=GeoStore.drawing(drawing);
      lab.board.points=restored.points;
      lab.board.objects=restored.objects;
      lab.board.update();
      lab.redraw();
    }
    warning=document.createElement('p');
    warning.className='warning';
    warning.setAttribute('role','status');
    warning.textContent='Браузер не смог сохранить этот чертёж. Он доступен, пока открыта вкладка.';
    showWarning();
    element.append(warning);
    return lab;
  }

  root.addEventListener('pagehide',save);
  root.GeoProofSketch={mount};
})(window);
