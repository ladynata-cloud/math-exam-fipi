import '../shared/math-parser.js';
import '../shared/profile-store.js';
import {bindDraft,flushDrafts} from './drafts.js';
import {challenge} from './challenge.js';
import {variations,experiments} from './variations.js';
import {experiment,hasExperiment} from './extra-experiments.js';
import {makeExperiment} from './experiments.js';
import {beyondHub,independent} from './independent.js';
import {transfer} from './transfer.js';
import {notebook,storageChanged,refreshPlans} from './notebook.js';
import {reviewIndex,makeReview,repeatIndex,findCard,makeCard} from './practice.js';
import {clearLessons,lessonPage,validStage,labIndex,makeLab} from './lessons.js';
import {icon} from './icons.js';
import {home,portrait,site,topics,nums} from './home.js';
// In the compact workshop header, keep the visible “Навигатор” in both
// accessible names (open and close). Move the explanation to the tooltip.
const launcher=document.getElementById('maxexam-public-assistant')?.shadowRoot?.querySelector('button.launcher');
const caption=launcher?.querySelector('.launcher-label > span');
if(caption){
 launcher.title=caption.textContent+' на MathExam';
 caption.remove();
}
const main=document.getElementById('main');
const nav=[['home','Занятия'],['lab','Опыты'],['review','Разборы'],['repeat','Повторение']];
const topbar=document.getElementById('topbar');
topbar.innerHTML=`<div class="wrap">
  <a href="#home" class="brand-link" aria-label="MathExam. Начало мастерской">${portrait}</a>
  <nav aria-label="Мастерская решений">${nav.map(([id,text])=>`<a href="#${id}">${text}</a>`).join('')}</nav>
  <a href="#book" class="notebook">${icon('book')} Моя тетрадь</a></div>`;
document.getElementById('footer').innerHTML=`<div><strong>MathExam</strong> Авторские занятия Натальи Алябьевой</div><div><a href="${site}/ege-profil/">Курс профильного ЕГЭ</a><a href="${site}/">Все разделы MathExam</a></div>`;
const screens=new Map();
function cache(key,build) {
 if(!screens.has(key))screens.set(key,build());
 main.replaceChildren(screens.get(key));
}
function route(){
 flushDrafts();
 const [page,nText,stage]=location.hash.slice(1).split('/');
 const n=Number(nText);
 const screen=page||'home';

 for(const link of topbar.querySelectorAll('nav a,.notebook')){
   if(link.hash==='#'+(screen==='lesson'?'home':(screen==='beyond'||screen==='experiment')?'lab':screen))link.setAttribute('aria-current','page');
   else link.removeAttribute('aria-current');
 }
 const variation=stage?n+'/'+stage:String(n);
 if(screen==='book')notebook(main,transfer);
 else if(screen==='beyond'&&Object.hasOwn(variations,variation))cache('beyond/'+variation,()=>challenge(variation));
 else if(screen==='lesson'&&experiments.includes(n)){
   if(stage==='try'||stage==='steps')cache('lab/'+n,()=>makeExperiment(n));
   else cache('beyond/'+n,()=>challenge(String(n)));
 }
 else if(screen==='lesson'&&validStage(n,stage))lessonPage(main,n,stage);
 else if(screen==='beyond'&&nums.includes(n))cache('beyond/'+n,()=>independent(n));
 else if(screen==='experiment'&&hasExperiment(n))cache('experiment/'+n,()=>experiment(n));
 else if(screen==='lab') {
   if(experiments.includes(n))cache('lab/'+n,()=>makeExperiment(n));
   else if(nums.includes(n))cache('lab/'+n,()=>makeLab(n));
   else labIndex(main);
 }else if(screen==='review'){
   if(nums.includes(n)&&['1','2','3'].includes(stage))cache('review/'+n+'/'+stage,()=>makeReview(n,Number(stage)));
   else reviewIndex(main);
 }else if(screen==='repeat'){
   const task=findCard(nText);
   if(task)cache('repeat/'+task.code,()=>makeCard(task));
   else {
     repeatIndex(main);
     main.querySelector('.page').insertAdjacentHTML('beforeend',beyondHub());
   }
 }else home(main);
 const active=main.querySelector('[data-stage]')||main.firstElementChild;
 if(active&&screen!=='book')bindDraft(active,active.dataset.draftRoute||location.hash.slice(1));
 document.title=(screen==='home'?'Мастерская решений':main.querySelector('h1')?.textContent||'Мастерская решений')+' · MathExam';
 main.focus({preventScroll:true});
 window.scrollTo(0,0);
}
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();main.focus();});
window.addEventListener('hashchange',route);
// An explicit wipe includes the drafts in the current page, not just its saved copies.
window.addEventListener('studio-erase',()=>{screens.clear();clearLessons();route();});
function refreshBook(){
 clearTimeout(refreshTimer);
 if(!main.querySelector('.book'))return;
 const dialog=main.querySelector('dialog[open]');
 if(dialog)dialog.dataset.stale='true';
 else notebook(main,transfer);
}
window.addEventListener('studio-notes',refreshBook);
window.addEventListener('studio-plans',()=>refreshPlans(main,transfer));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshPlans(main,transfer);});
let refreshTimer;
window.addEventListener('storage',e=>{
 if(!storageChanged(e.key,e.newValue===null)||!main.querySelector('.book'))return;
 if(main.querySelector('dialog[open]'))return refreshBook();
 // An erase produces one storage event per entry.
 clearTimeout(refreshTimer);
 refreshTimer=setTimeout(refreshBook,40);
});
route();
