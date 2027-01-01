import {savePanel} from './notebook.js';
import {evidence,panel,ask,setup,changed} from './evidence.js';
import {icon} from './icons.js';

export function compareLab(parent,n) {
 const lab=parent.querySelector('.playground');
 const host=parent.querySelector('.compare-lab');
 const guide=setup[n];
 host.innerHTML='<summary>'+icon('book')+'Два опыта рядом</summary>'+
  '<section><h2>'+guide.title+'</h2><p>'+guide.instruction+'</p>'+
  '<label class="write">Что, по-твоему, изменится? Почему?<textarea rows="2" maxlength="1800" autocomplete="off" placeholder="Моя догадка…"></textarea></label>'+
  '<div class="row"><button class="primary capture" disabled>Оставить первый случай</button><button class="text-link to-controls">К чертежу и условиям ↑</button><button class="subtle cancel-pair" hidden>Начать сравнение заново</button></div>'+
  '<p class="meta compare-note" role="status"></p><p class="meta compare-help" role="status" hidden></p>'+
  (n===19?'<div class="row"><button type="button" class="secondary single-case" hidden>Обосновать вывод по одному набору</button></div>':'')+
  '<div class="ev-pair" hidden></div><div class="ev-observation" hidden>'+
  '<div class="pair-tools row"><button type="button" class="secondary pin-second">Закрепить второй случай</button><span class="pair-delta"></span></div>'+
  '<div class="pair-drift" hidden><p role="status"></p><div class="row"><button type="button" class="text-link save-before">Сначала сохранить пару в тетрадь</button><button class="text-link replace-second" type="button">Заменить второй случай</button></div></div>'+
  '<p class="prompt"></p>'+
  '<label class="write">Сформулируй и докажи свой вывод<textarea rows="3" maxlength="4000" autocomplete="off" placeholder="Что показал опыт? Почему это верно? Хватит ли двух примеров?"></textarea></label>'+
  '<label class="oral-lab"><input type="checkbox"> Отвечаю устно или на бумаге</label>'+
  '<div class="deposit"></div></div></section>';
 const q=s=>host.querySelector(s);
 const fix=q('.capture'),again=q('.cancel-pair'),start=q('textarea'),body=q('.ev-observation'),panes=q('.ev-pair');
 const reasoning=q('.ev-observation textarea');
 const note=q('.compare-note');
 const controls=q('.to-controls');
 controls.textContent=n===19?'К карточкам ↑':n===18?'К промежутку ↑':'К чертежу и условиям ↑';
 controls.onclick=()=>{
   const first=Array.from(lab.querySelectorAll(guide.selector+', button, input, select')).filter(b=>!b.disabled&&b.getClientRects().length);
   const control=first.find(b=>b.matches(guide.selector))||first[0];
   control?.focus({preventScroll:true});
   control?.scrollIntoView({block:'center'});
 };
 const pin=q('.pin-second'),drift=q('.pair-drift'),replace=q('.replace-second'),oral=q('.oral-lab input');
 const same=(a,b)=>!!a&&!!b&&a.join()===b.join();
 let frozen=null,current=null,second=null,single=false;
 const one=q('.single-case');
 const singleAsk='Соблюдён ли запрет? Можно ли выбрать больше? Если твой набор наибольший, есть ли другой такого же размера? Докажи свой вывод.';
 const forecasts={count:0,first:null,last:null};
 const describe=({interval,guess,actual})=>interval+' — прогноз '+guess+', на прямой '+actual+'.';
 function record(){
   if(!forecasts.count)return '';
   return 'Учитываем попытки с открытия опыта. Сверок прогноза — '+forecasts.count+'. Первая сверка для '+describe(forecasts.first)+
     (forecasts.count>1?' Последняя сверка для '+describe(forecasts.last):'');
 }
 const shown=()=>second||current;
 // Showing measurements is part of the experiment. Opening a worked
 // explanation or loading a supplied example is recorded separately.
 const early=new Set(),later=new Set();
 const labels=new Map([
   ['working','решение уравнения'],['swap','сверка прогноза на прямой'],['proof','доказательство для промежутка'],
   ['trap','пример с общим числом'],['trap-proof','разбор примера с общим числом'],['limit','обоснование максимума'],['must','разбор обязательных чисел'],
   ['sample','готовый набор'],['another','второй готовый набор']
 ]);
 const opened=(time,items)=>items.size?'Помощь '+time+' — '+[...items].join(', ')+'.':'';
 const before=()=>opened('до выбора первого случая',early);
 const after=()=>opened('после выбора первого случая',later);
 function showHelp(){
   const help=q('.compare-help');
   help.textContent=[before(),after(),record()].filter(Boolean).join(' ');
   help.hidden=!help.textContent;
 }
 function used(label){
   const items=frozen?later:early;
   if(!label||items.has(label))return;
   items.add(label);showHelp();clear();
 }
 function openings(records){
   for(const {target,oldValue} of records){
     if(oldValue!==null||!target.matches('details'))continue;
     used(target.matches('.gx-details')?(n===14?'обоснование угла':'разбор трапеции'):labels.get(target.dataset.nx));
   }
 }
 // A fast open and close can produce a single native toggle event.
 const observer=new MutationObserver(openings);
 observer.observe(lab,{subtree:true,attributes:true,attributeFilter:['open'],attributeOldValue:true});
 lab.addEventListener('click',event=>{
   const example=event.target.closest('[data-nx="sample"],[data-nx="another"],[data-nx="swap"]');
   if(example)used(labels.get(example.dataset.nx));
 });
 lab.addEventListener('studio-forecast',({detail})=>{
   if(n!==18)return;
   if(!forecasts.count)forecasts.first=detail;
   forecasts.last=detail;
   forecasts.count++;
   showHelp();clear();
 });
 const clear=savePanel(q('.deposit'),()=>{
   if(!frozen||(!single&&(!shown()||same(frozen,shown()))))return null;
   if(!second&&(start.value.trim()||reasoning.value.trim()||oral.checked))lock();
   openings(observer.takeRecords());
   const samples=single?[frozen]:[frozen,shown()];
   const detail=samples.map((v,i)=>{
      const x=evidence(n,v);
      return (i?'Второй случай. ':'Первый случай. ')+x.caption+'. '+x.result;
   });
   return {id:'lab/'+n,title:'№ '+n+(single?' · Один набор':' · Два опыта рядом'),samples,problem:[guide.title,...detail,single?singleAsk:ask(n,...samples)],
     first:start.value,draft:reasoning.value,oral:oral.checked,before:before()||(start.value.trim()?'Предположение при выборе первого случая.':''),help:[after(),record()].filter(Boolean).join(' '),
     status:single?'В тетради один набор. Что удалось доказать о нём?':changed(n,...samples)+' '+(reasoning.value.trim()||oral.checked?'Что позволяет утверждать эта пара? Хватает ли её для твоего вывода?':'Сохранена пара случаев. Вывод не записан.')};
 });
 function lock(){
   if(!single&&!second&&current&&frozen&&!same(frozen,current)){
     second=current.slice();
     render();
   }
 }
 reasoning.addEventListener('input',()=>{if(reasoning.value.trim())lock();clear();});
 oral.onchange=()=>{if(oral.checked)lock();clear();};
 if(one)one.onclick=()=>{
   if(!frozen||second)return;
   if(single&&(reasoning.value||oral.checked)&&!confirm('Вернуться к сравнению и убрать довод об одном наборе? В тетради останутся сохранённые записи.'))return;
   single=!single;reasoning.value='';oral.checked=false;clear();render();
   (single?reasoning:controls).focus();
 };
 pin.onclick=()=>{lock();reasoning.focus({preventScroll:true});};
 q('.save-before').onclick=()=>{
   const save=q('.save-panel button');
   save.click();
   save.focus({preventScroll:true});
   save.scrollIntoView({block:'center'});
 };
 replace.onclick=()=>{
   if(!current||!second||same(second,current)||same(frozen,current))return;
   if((reasoning.value||oral.checked)&&!confirm('Заменить второй случай и убрать вывод к прежней паре? Если вывод ещё не сохранён, нажми «Отмена» и сначала сохрани пару в тетрадь.'))return;
   reasoning.value='';oral.checked=false;second=current.slice();clear();render();
   reasoning.focus({preventScroll:true});
 };
 function render(){
   const other=shown(),paired=!single&&frozen&&other&&!same(frozen,other);
   if(one){
     reasoning.placeholder=single?'Что ты утверждаешь об этом наборе? Почему?':'Что показал опыт? Почему это верно? Хватит ли двух примеров?';
     one.hidden=!frozen||!!second;
     one.textContent=single?'Вернуться к сравнению':'Обосновать вывод по одному набору';
   }
   start.readOnly=!!frozen;
   fix.hidden=!!frozen;
   fix.disabled=!current;
   again.hidden=!frozen;
   panes.hidden=!frozen;
   body.hidden=!paired&&!single;
   q('.pair-tools').hidden=single;
   q('.save-panel p').textContent=(single?'Первый набор':'Оба рисунка')+', догадка и вывод останутся в этом браузере. На общем устройстве лучше работай в бумажной тетради.';
   q('.deposit').hidden=!paired&&!single;
   pin.hidden=!!second;
   drift.hidden=!(second&&!same(second,current));
   if(!drift.hidden){
     replace.hidden=!current||same(frozen,current);
     const why=!current?'Сейчас результат опыта скрыт.':same(frozen,current)?'Сейчас наверху первый случай.':'Условия наверху изменились.';
     q('.pair-drift p').textContent=why+' В тетрадь попадут два рисунка, показанные здесь.';
   }
   note.textContent=single?'В тетрадь попадёт закреплённый здесь набор. Можно продолжать поиски наверху.':second?'Оба случая закреплены. Можно менять условия наверху, не меняя эту пару.':
     !current?(n===18?'Сначала найди корни или открой разбор уравнения.':'Сначала открой результат опыта над этой записью.') :
     !frozen?'Можно сначала высказать предположение вслух.':!paired?'Первый случай зафиксирован. Измени условие выше.':'Пока второй случай меняется вместе с опытом. Закрепи его кнопкой или начни записывать вывод.';
   if(!frozen){panes.replaceChildren();return;}
   panes.innerHTML=panel(n,frozen,0)+(paired?panel(n,other,1):'');
   if(single)q('.prompt').textContent=singleAsk;
   if(!paired)return;
   q('.pair-delta').textContent=changed(n,frozen,other);
   q('.prompt').textContent=ask(n,frozen,other);
 }
 fix.onclick=()=>{
   if(!current)return;
   openings(observer.takeRecords());
   frozen=current.slice();render();controls.focus({preventScroll:true});
 };
 again.onclick=()=>{
   if((reasoning.value||start.value||oral.checked)&&!confirm('Очистить эту догадку и вывод? Уже сохранённые записи останутся в тетради.'))return;
   // A fresh comparison does not undo having seen a proof in this lab.
   for(const label of later)early.add(label);
   later.clear();showHelp();
   frozen=second=null;single=false;oral.checked=false;reasoning.value=start.value='';clear();render();start.focus();
 };
 // Restore a written comparison with its pinned evidence, never with a fresh default model.
 parent.addEventListener('studio-draft',e=>{
   e.detail.compare={frozen,second,single,early:[...early],later:[...later]};
 });
 parent.addEventListener('studio-restored',e=>{
   const row=e.detail.compare;
   if(!row||!row.frozen||!evidence(n,row.frozen)||row.second&&!evidence(n,row.second))return;
   frozen=row.frozen;
   second=row.second||null;
   single=n===19&&row.single===true;
   const safe=new Set([...labels.values(),'обоснование угла','разбор трапеции']);
   for(const key of ['early','later'])if(Array.isArray(row[key]))for(const label of row[key]){
      if(safe.has(label))(key==='early'?early:later).add(label);
   }
   showHelp();
   render();
 });
 host.addEventListener('click',e=>{
   if(e.target.closest('.capture,.cancel-pair,.single-case,.replace-second,.pin-second'))parent.dispatchEvent(new Event('studio-reset'));
 });
 // Unrelated changes such as rotating the camera don't replace the mathematical data.
 host.addEventListener('toggle',()=>{if(host.open)render();});
 return values=>{
   if(current&&values&&current.join()===values.join())return;
   current=values;if(!second&&!single)clear();
   if(host.open)render();
 };
}
