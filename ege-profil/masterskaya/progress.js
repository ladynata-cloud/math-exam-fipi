import {checkAnswer} from '../../assets/profile-workshops/answer.js?v=20261231-studio';

// A correct number is evidence of the calculation only. No automatic proof grade.
export function report(root,n,stage,id,correct,assisted,errorTag){
  if(!correct||assisted)root.dispatchEvent(new Event('studio-assist',{bubbles:true}));
  window.ProfileStore.record(n,{source:'studio',stage,id,correct,
    assisted:assisted||root.dataset.usedHelp==='true',errorTag,difficulty:'exam'});
}

// Recheck a submitted set with each bracket flipped. Wrong endpoints and empty
// fields should get mathematical feedback without triggering a delay.
export function bracketError(value,accepted){
  const s=value.trim().replaceAll('<=','≤').replaceAll('>=','≥').replaceAll('⩽','≤').replaceAll('⩾','≥');
  if(s.length>240)return false;
  const opposite={'(': '[','[':'(',')':']',']':')','<':'≤','>':'≥','≤':'<','≥':'>'};
  const marks=[];
  for(let i=0;i<s.length;i++)if(opposite[s[i]])marks.push(i);
  if(!marks.length||marks.length>14)return false;
  const flip=(str,i)=>str.slice(0,i)+opposite[str[i]]+str.slice(i+1);
  const first=marks[0],last=marks.at(-1);
  return marks.some(i=>accepted(flip(s,i)))||
    first!==last&&accepted(flip(flip(s,first),last))||accepted(marks.reduce(flip,s));
}
export function waitForBoundary(form){
  const send=form.querySelector('button[type=submit]');
  const status=document.createElement('p');
  status.className='meta boundary-pause';
  status.setAttribute('role','status');
  send.after(status);
  let until=0,timer;
  form.addEventListener('submit',event=>{
    if(Date.now()>=until)return;
    event.preventDefault();
    event.stopImmediatePropagation();
  },true);
  function tick(){
    const seconds=Math.ceil((until-Date.now())/1000);
    send.disabled=seconds>0;
    status.textContent=seconds>0?'Подставь граничное значение в исходное условие. Следующая проверка через '+seconds+' с.':'';
    if(seconds>0)timer=setTimeout(tick,1000);
  }
  return ()=>{
    clearTimeout(timer);
    until=Date.now()+12000;
    tick();
  };
}
export function trackForm(root,form,{n,stage,id,task,field,success,help,familiar=false}){
  const pause=n===18?waitForBoundary(form):null;
  form.addEventListener('submit',()=>{
    if(!field?.value.trim()||[...form.querySelectorAll('input[type=text]')].some(f=>!f.value.trim()))return;
    if(form.querySelector('.pq-cards')&&!form.querySelector('[data-card][aria-pressed=true]'))return;
    const correct=success();
    const boundary=!correct&&pause&&!checkAnswer(task,field.value)[0]&&bracketError(field.value,v=>checkAnswer(task,v)[0]);
    if(boundary)pause();
    report(root,n,stage,id,correct,familiar||!!help.textContent,boundary?'boundary':undefined);
  });
}
