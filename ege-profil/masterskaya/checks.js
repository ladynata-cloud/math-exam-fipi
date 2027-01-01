import {wrongBrackets} from '../../assets/profile-workshops/answer.js?v=20261231-studio';

function onlyBrackets(raw,expected){
 if(wrongBrackets(raw,expected))return true;
 const x=window.ProfileMath.parseIntervalSet(raw);
 const y=window.ProfileMath.parseIntervalSet(expected);
 return x.ok && y.ok && x.key!==y.key && x.value.length===y.value.length &&
  x.value.every(({l,r},i)=>l.key===y.value[i].l.key && r.key===y.value[i].r.key);
}

// The result must be read after the exercise's own submit handler.
// Capture subsequent submits as well as disabling the button (Enter on mobile).
export function track(form,{n,id,stage='solo',answer,expected,correct,assisted,ready=()=>true}){
 const button=form.querySelector('[type=submit]');
 const note=document.createElement('p');
 note.className='meta boundary-check';
 note.hidden=true;
 button.parentElement.append(note);
 let until=0,first=true,help=false;
 function tick(){
  const left=Math.ceil((until-Date.now())/1000);
  button.disabled=left>0;
  note.hidden=left<=0;
  if(left>0){
   note.textContent='Проверь каждую границу подстановкой. Входит ли она в ответ? Следующая проверка через '+left+' с.';
   setTimeout(tick,1000);
  }
 }
 form.addEventListener('submit',e=>{
  if(Date.now()<until){e.preventDefault();e.stopImmediatePropagation();}
 },true);
 form.addEventListener('submit',()=>{
  if(!ready()||!answer.value.trim())return;
  const ok=correct();
  const brackets=!ok && (n===15||n===18) && onlyBrackets(answer.value,expected);
  if(brackets){until=Date.now()+12000;tick();}
  help ||= !first||assisted();
  window.ProfileStore?.record(n,{source:'studio',id,stage,difficulty:'exam',correct:ok,assisted:help,
   errorTag:ok?undefined:brackets?'boundary':'incorrect'});
  first=false;
 });
}
