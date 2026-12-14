// Small view components. The host course owns routes, assessment, graphics and persistence.
(function(root){
'use strict';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(action,label)=>`<button type="button" data-path="${action}">${esc(label)}</button>`;
function map({groups,active,entry,resume,link}){
 const group=groups.find(g=>g.id===active)||groups[0];
 const row=key=>{
  const x=entry(key);
  return `<li class="cp-node ${x.complete?'cp-complete':''}">
   ${link('#'+x.href,x.title,'cp-open')}<small>${esc(x.status)}</small>
   ${x.practice?link('#'+x.practice,x.practiceTitle,'cp-practice'):''}
  </li>`;
 };
 const totals=groups.map(g=>g.lessons.map(entry).filter(x=>x.complete).length);
 return `<section class="cp-map" aria-label="Карта навыков">
 ${resume?`<div class="cp-resume"><span>${esc(resume.label)}</span>${link('#'+resume.href,resume.title+' →','btn primary')}</div>`:''}
 <div class="cp-layout">
 <div class="cp-index" aria-label="Темы">
 ${groups.map((g,i)=>`<a href="#skills/${esc(g.id)}" ${g===group?'aria-current="page"':''}><span>${esc(g.title)}</span><small>${totals[i]} / ${g.lessons.length}</small></a>`).join('')}
 </div>
 <label class="cp-select">Тема<select aria-label="Выбери тему" data-skill-select>
 ${groups.map((g,i)=>`<option value="${esc(g.id)}" ${g===group?'selected':''}>${esc(g.title)} · ${totals[i]}/${g.lessons.length}</option>`).join('')}
 </select></label>
 <section class="cp-panel card">
 <h2>${esc(group.title)}</h2><p>${esc(group.goal)}</p>
 <ol class="cp-line">${group.lessons.map(row).join('')}</ol>
 ${group.exam?.length?`<h3>Применить на экзамене</h3><ol class="cp-line">${group.exam.map(row).join('')}</ol>`:''}
 ${group.more?link(group.more,'К задачам этой темы →','cp-more'):''}
 </section></div></section>`;
}

// This is a discussion of strategies. It never calls the grading routine.
function approach(el,{choice,initial,format=esc,choose,restore,repair,help,probe}){
 const {options,question,hint}=choice;
 const valid=i=>Number.isInteger(i)&&!!options[i];
 let chosen=valid(initial)?initial:null;
 el.innerHTML=`<details class="cp-method" ${chosen===null?'open':''}>
 <summary>С чего начать?</summary>
 <p>${format(question)}</p><p class="mini">Попробуй один ход. Сравни его с другим.</p>
 <div class="cp-options">${options.map((o,i)=>`<button type="button" data-choice="${i}" aria-pressed="false">${format(o.label)}</button>`).join('')}</div>
 <div class="cp-reason" role="status"></div>
 <div class="cp-controls">${button('suggest','Намёк')}${button('return','К шагам ↓')}</div>
 </details>`;
 const details=el.querySelector('details'),reason=el.querySelector('.cp-reason');
 const select=i=>{
  chosen=i;
  const o=options[i];
  el.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.choice===i)));
  reason.classList.toggle('cp-repair',!!o.repair);
  reason.innerHTML=`<b>${o.repair?'Проверь условие.':'Так можно начать.'}</b> ${format(o.why)}${o.repair?repair(o.repair):''}`;
  if(!o.repair&&probe)probe(reason,o.method);
  details.querySelector('summary').textContent=o.repair?'Проверить другой ход':'Сравнить первые ходы';
 };
 if(chosen!==null)select(chosen);
 el.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.hasAttribute('data-choice')){
   select(+b.dataset.choice);
   choose(chosen,options[chosen]);
  }else if(b.dataset.path==='suggest'){
   el.querySelectorAll('[data-choice]').forEach(node=>node.setAttribute('aria-pressed','false'));
   help();
   reason.classList.remove('cp-repair');
   reason.textContent=hint;
   restore();
  }else if(b.dataset.path==='return'){
   details.open=false;
   restore();
   const q=document.getElementById('question');
   if(q){q.tabIndex=-1;q.focus();}
  }
 });
 details.addEventListener('toggle',()=>{
  if(!details.isConnected)return;
  if(!details.open)restore();
  else if(chosen!==null){select(chosen);choose(chosen,options[chosen]);}
 });
}

// Only the solved prefix is available. Reviewing a frame never rewinds an attempt.
function replay(el,{captions,draw,restore,format=esc}){
 el.replaceChildren();
 if(!captions.length)return;
 let index=captions.length;
 el.innerHTML=`<div class="cp-replay">
 <div class="cp-controls">${button('prev','← Назад')}<strong aria-live="polite"></strong>${button('next','Вперёд →')}</div>
 <div class="cp-caption" aria-live="polite"></div>${button('live','К текущему шагу')}</div>`;
 const prev=el.querySelector('[data-path=prev]'),next=el.querySelector('[data-path=next]');
 const pos=el.querySelector('strong'),caption=el.querySelector('.cp-caption'),live=el.querySelector('[data-path=live]');
 function paint(){
  prev.disabled=!index;
  next.disabled=index===captions.length;
  pos.textContent=index?'Шаг '+index+' из '+captions.length:'Условие';
  caption.innerHTML=index?format(captions[index-1]):'Исходный чертёж. Какие данные известны?';
  draw(index);
 }
 prev.onclick=()=>{if(index){index--;paint();}};
 next.onclick=()=>{if(index<captions.length){index++;paint();}};
 live.onclick=restore;
 paint();
}
root.MECoursePath=Object.freeze({map,approach,replay});
})(globalThis);
