import {workedFigure} from './figures.js';
import {beyond} from './beyond.js';
import {drawingArea,escape,paragraphs,savePanel} from './notebook.js';
import {back,attempt,observeHelp,draftHistory} from './practice.js';
import {icon} from './icons.js';

import {names,order,variations} from './variations.js';
export function beyondHub(){
 return `<section class="beyond-hub"><div><h2>А теперь без ползунка</h2>
   <p>Открой задачу и попробуй применить свой вывод в новом условии.</p></div>
   <div class="numbered-tasks">${order.map(n=>`<div><a href="#beyond/${n}">№${n} · ${names[n]}</a>
   ${Object.entries(variations).filter(([key])=>key.startsWith(n+'/')).map(([key,t])=>
      `<a class="story" href="#beyond/${key}">${escape(t.title)}</a>`).join('')}</div>`).join('')}</div></section>`;
}
export function independent(n){
 const t=beyond[n],next=order[(order.indexOf(n)+1)%order.length];
 const root=document.createElement('div');
 root.className='wrap study card-page review-page independent';
 const q=s=>root.querySelector(s);
 const paper='<label class="paper-choice"><input type="checkbox" class="on-paper"> Отвечаю устно или на бумаге</label>';
 root.innerHTML=`${back('lab','Все опыты и задачи')}
  <div class="between"><div class="eyebrow">Без ползунка · №${n} · ${names[n]}</div>
    <button class="text-link print">${icon('print')}Печать условия</button></div>
  <h1>${escape(t.title)}</h1>
  <div class="columns">
   <section class="source"><h2>Задача</h2>${paragraphs([t.question])}
    <div class="prompt">${icon('pencil')}<span>С чего начнёшь? Что в условии подсказало тебе этот ход?</span></div>
    <div class="print-lines"></div>
   </section>
   <section class="work"><h2>Твоё решение</h2>
    <label class="write">Объясни свой ход и запиши ответ<textarea rows="6" maxlength="6000" autocomplete="off" placeholder="Попробуй убедить того, кто с тобой пока не согласен."></textarea></label>
    ${paper}
    <details class="model"><summary>Сверить решение</summary>
     ${workedFigure(n)}${paragraphs(t.solution)}<p class="beyond-key">${escape(t.key)}</p>
     <p class="meta">У тебя другой способ? Проверь, ответил ли ты на все вопросы и обосновал ли каждый шаг.</p>
    </details>
   </section>
  </div>
  <details class="extra transfer"><summary>Ещё один вопрос</summary>
   <h2>${escape(t.ask)}</h2>
   <label class="write">Мой довод<textarea rows="3" maxlength="3600" autocomplete="off"></textarea></label>
   ${paper}
   <details class="transfer-answer"><summary>Сверить довод</summary>${paragraphs([t.why])}</details>
  </details>
  <div class="deposit review-save"></div>
  <div class="between next"><a class="text-link" href="#lab/${n}">Открыть похожий опыт</a>
    <a class="primary" href="#beyond/${next}">Задача №${next} ${icon('arrow')}</a></div>`;
 q('.print').onclick=()=>window.print();
 const sketch=drawingArea(q('.source'));
 const main=attempt(q('.work')),follow=attempt(q('.transfer'));
 const sources=new Set();
 draftHistory(root,main,follow,sources);
 const answer='решение задачи',extra='ответ на дополнительный вопрос',question='дополнительный вопрос';
 const followSources=()=>new Set([...sources].filter(x=>x!==question));
 function opened(el){
   const label=el.matches('.model')?answer:el.matches('.transfer')?question:el.matches('.transfer-answer')?extra:null;
   if(!label||sources.has(label))return;
   // Even the extra question can suggest a useful idea for the original problem.
   main.opening(el.querySelector('summary').textContent);
   main.capture(sources);
   if(label!==question){
     if(label===extra)follow.opening('Сверить довод');
     follow.capture(followSources());
   }
   sources.add(label);
   root.dispatchEvent(new Event('studio-assist'));
   clear();
 }
 const observer=observeHelp(root,opened);
 function sync(){
   for(const r of observer.takeRecords())if(r.oldValue===null&&r.target.matches('details'))opened(r.target);
 }
 const clear=savePanel(q('.deposit'),()=>{
   sync();
   return {id:'beyond/'+n,title:'Без ползунка · №'+n+' · '+t.title,problem:[t.question],
     sketch:sketch.snapshot(),...main.read(sources),
     help:sources.size?'На странице открывались материалы — '+[...sources].join(', ')+'.':'На странице материалы для сверки не открывались.',
     status:'Решение проверяет сам автор записи.',
     follow:sources.has(question)?{...follow.read(followSources()),question:t.ask,
       revealed:sources.has(extra),help:sources.has(extra)?'Ответ открывался.':'Ответ не открывался.'}:null};
 });
 q('.save-panel p').textContent='Перед первой сверкой или открытием вопроса мы запомним твою запись. При сохранении в тетрадь попадёт и последняя версия. На общем устройстве лучше работай на бумаге.';
 for(const step of [main,follow]){
   step.field.addEventListener('beforeinput',sync);
   step.field.addEventListener('input',clear);
   step.paper.addEventListener('change',clear);
 }
 root.addEventListener('sketchchange',clear);
 return root;
}
