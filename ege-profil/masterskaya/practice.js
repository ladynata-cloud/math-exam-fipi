import {trackForm} from './progress.js';
import {challenges} from './counterexamples.js';
import {drawingArea} from './notebook.js';
import {icon} from './icons.js';
import {nums,topics} from './home.js';
import {miniature} from './cover.js';
import {proofs} from './proofs.js';
import {transfer} from './transfer.js';
import {message,plan,started,markSeen,dateText,savePanel,paragraphs,escape,makePlan} from './notebook.js';
import {checkAnswer} from '../../assets/profile-workshops/workshop.js?v=20261231-studio';

export const back=(key,label)=>`<a class="text-link back" href="#${key}">${icon('back',18)}${label}</a>`;
const select=(root,s)=>root.querySelector(s);
export const selectTopic=(mode,title,lead,makeLinks)=>
 `<div class="wrap page"><div class="eyebrow">Мастерская решений · Профильный ЕГЭ</div><h1>${title}</h1><p class="lead">${lead}</p>
    <div class="library">${nums.map((n,i)=>`<section class="shelf t${n}"><div class="shelf-head"><div><div class="tag">№ ${n}</div><h2>${topics[n].title}</h2></div>${miniature(i)}</div>
    ${makeLinks(n)}</section>`).join('')}</div></div>`;
export function reviewIndex(main){
 main.innerHTML=selectTopic('review','Проверь чужое решение','С чем ты согласен? Где попросишь объяснить подробнее? Среди этих записей есть и верные.',
   n=>proofs[n].map((task,i)=>`<a class="activity" href="#review/${n}/${i+1}"><span>${i+1}</span>${task.title} ${icon('arrow')}</a>`).join(''));
}
// Record what was visible at each checkpoint. A new question is not a solution.
export function attempt(host) {
 const field=select(host,'textarea'),paper=select(host,'.on-paper');
 let first=null,atOpening=null;
 function capture(sources) {
   if(first||!(field.value.trim()||paper.checked))return;
   first={text:field.value,oral:paper.checked,sources:[...sources]};
 }
 // null means no disclosure yet. A blank field at disclosure is evidence too.
 function opening(label){
   if(atOpening===null)atOpening={label,blank:!field.value.trim(),oral:paper.checked};
 }
 function read(sources) {
   capture(sources);
   const hints=first?.sources.length?'До записи в этом разборе уже открывались материалы — '+first.sources.join(', ')+'.':'';
   const mark=first?.oral?'При первой отметке выбран ответ устно или на бумаге.':'';
   const empty=atOpening?.blank?'Когда открыли «'+atOpening.label+'», поле было пустым.':'';
   return {first:first?.text||'',before:[empty,mark,hints].filter(Boolean).join(' '),
     atOpening,draft:field.value,oral:paper.checked};
 }
 const state=()=>({first,atOpening});
 function restore(row) {
   const initial=row?.first,opened=row?.atOpening;
   if(initial&&typeof initial.text==='string'&&Array.isArray(initial.sources)&&initial.sources.every(x=>typeof x==='string'))first=initial;
   if(opened&&typeof opened.label==='string'&&typeof opened.blank==='boolean')atOpening=opened;
 }
 return {field,paper,capture,read,opening,state,restore};
}

export function draftHistory(root,main,follow,sources) {
 root.addEventListener('studio-draft',e=>{
   e.detail.history={main:main.state(),follow:follow.state(),sources:[...sources]};
 });
 root.addEventListener('studio-restored',e=>{
   const row=e.detail.history;
   if(!row||!Array.isArray(row.sources)||!row.sources.every(x=>typeof x==='string'))return;
   main.restore(row.main);follow.restore(row.follow);
   row.sources.forEach(item=>sources.add(item));
 });
}

export function makeReview(n,step){
 const t=proofs[n][step-1],challenge=challenges[n+'/'+step];
 const root=document.createElement('div');root.className='wrap study review-page';
 const paper='<label class="paper-choice"><input type="checkbox" class="on-paper"> Отвечаю устно или на бумаге</label>';
 root.innerHTML=`<div class="between">${back('review','Все разборы')}<button class="text-link print">${icon('print')}Печать записи</button></div>
  <div class="eyebrow">№ ${n} · ${topics[n].name} <span>Запись ${step} из 3</span></div><h1>${t.title}</h1>
  <div class="columns">
    <section class="source"><h2>Задача</h2><p>${escape(t.problem)}</p>
      <blockquote class="sample graph"><h3>Из тетради ученика</h3><p>${escape(t.claim)}</p></blockquote>
      <p class="print-task">Согласен ли ты с рассуждением? Обоснуй свой вывод.</p></section>
    <section class="work">
     <h2>${escape(t.question)}</h2>
     <label class="write">Мой довод<textarea rows="3" maxlength="3600" placeholder="Я думаю, что…" autocomplete="off"></textarea></label>
     ${paper}
     <details class="options"><summary>Сравнить с тремя мнениями</summary>
      <p class="meta">С каким мнением ты согласен? Если у тебя другой довод, можно сразу открыть разбор.</p>
      <div class="choices">${t.choices.map(c=>`<button aria-pressed="false">${escape(c.text)}</button>`).join('')}</div>
      <button type="button" class="secondary verify-opinion" disabled>Сверить выбранное мнение</button>
      <div role="status" class="response"></div></details>
     <details class="model"><summary>Сверить рассуждение</summary><p>${escape(t.explanation)}</p></details>
     <div class="retry-alone" hidden>
       <p>А если изменить условие? Попробуй объяснить свой ход своими словами.</p>
       <button type="button" class="secondary">Скрыть подсказки и открыть другой пример ${icon('arrow')}</button>
     </div>
    </section>
  </div>
  <details class="extra transfer"><summary>Проверь свой довод на другом примере</summary>
    <h2 tabindex="-1">${escape(t.extension)}</h2>
    <label class="write">Моё решение новой задачи<textarea rows="3" maxlength="3600" placeholder="Как ты рассуждаешь теперь?" autocomplete="off"></textarea></label>
    ${paper}
    <details class="transfer-answer"><summary>Сравнить решения</summary><p>${escape(t.extensionAnswer)}</p></details>
  </details>
  ${challenge?`<details class="extra challenge"><summary>Ещё один опыт</summary><h2>${escape(challenge.title)}</h2>
    <p>${escape(challenge.question)}</p>
    <details class="diagram-answer"><summary>Сверить с чертежом</summary>
      <div class="counter-row">${challenge.picture}<div>${paragraphs(challenge.answer)}</div></div>
    </details></details>`:''}
  <div class="deposit review-save"></div>
  <div class="between next"><a class="text-link" href="#lesson/${n}/try">Открыть занятие № ${n}</a>
   <a class="primary" href="${step===3?'#repeat':'#review/'+n+'/'+(step+1)}">${step===3?'Решить самостоятельно':'Следующая запись'} ${icon('arrow')}</a></div>`;
 select(root,'.print').onclick=()=>window.print();
 const sketch=drawingArea(select(root,'.source'));
 const main=attempt(select(root,'.work')),follow=attempt(select(root,'.transfer'));
 const feedback=select(root,'.response'),verify=select(root,'.verify-opinion');
 const opts=[...root.querySelectorAll('.choices button')];
 const sources=new Set();
 draftHistory(root,main,follow,sources);
 const opinions={count:0,first:'',last:''};
 root.addEventListener('studio-draft',e=>e.detail.review={opinions,opened});
 root.addEventListener('studio-restored',e=>{
   const row=e.detail.review;
   if(!row)return;
   opened=row.opened===true;
   if(Number.isSafeInteger(row.opinions?.count)&&typeof row.opinions.first==='string'&&typeof row.opinions.last==='string')
     for(const k of Object.keys(opinions))opinions[k]=row.opinions[k];
 });
 let selected=null,checked=false,opened=false;
 const solution='решение новой задачи',example='разбор с чертежом';
 const aids=new Map([['options','три мнения'],['model','основной разбор'],
    ['transfer-answer',solution],['diagram-answer',example]]);
 function reveal(label){
   if(label===solution)follow.opening('Сравнить решения');
   else if(label===example)main.opening('Сверить с чертежом');
   else main.opening(label==='три мнения'?'Сравнить с тремя мнениями':'Сверить рассуждение');
   main.capture(sources);
   follow.capture(sources);
   sources.add(label);
   root.dispatchEvent(new Event('studio-assist'));
   clear();
 }
 function openedDetail(el){
   if(el.classList.contains('transfer')){
     if(!opened){opened=true;clear();}
     return;
   }
   for(const [name,label] of aids)if(el.classList.contains(name))reveal(label);
 }
 const retry=select(root,'.retry-alone');
 const another=select(root,'.transfer');
 const observer=observeHelp(root,openedDetail);
 // A voluntary transition. Returning to a previously seen question must not
 // erase what the learner opened, typed or checked before returning.
 function showRetry(){
   retry.hidden=opened||!select(root,'.work details[open]');
 }
 for(const el of root.querySelectorAll('.work details,.transfer'))el.addEventListener('toggle',showRetry);
 select(retry,'button').onclick=()=>{
   sync();
   for(const el of root.querySelectorAll('.work details,.challenge,.diagram-answer,.transfer-answer'))el.open=false;
   another.open=true;
   sync();showRetry();
   const task=select(another,'h2');
   task.focus({preventScroll:true});
   task.scrollIntoView({block:'center'});
 };
 function sync(){
   for(const r of observer.takeRecords())if(r.oldValue===null&&r.target.matches('details'))openedDetail(r.target);
 }
 function choose(index){
   selected=index;
   checked=false;
   opts.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
   verify.disabled=index===null;
   feedback.classList.remove('success');
   feedback.textContent='';
   clear();
 }
 opts.forEach((b,i)=>b.onclick=()=>choose(selected===i?null:i));
 verify.onclick=()=>{
   if(selected===null||checked)return;
   sync();
   reveal('комментарий к мнению');
   const c=t.choices[selected];
   if(!opinions.count)opinions.first=c.text;
   opinions.count++;
   opinions.last=c.text;
   feedback.textContent=(c.correct?'Выбрано верное мнение. ':'К этому мнению есть вопрос. ')+c.feedback.replace(/^Верно[.] /,'');
   feedback.classList.toggle('success',c.correct);
   checked=true;
   verify.disabled=true;
   feedback.tabIndex=-1;
   feedback.focus({preventScroll:true});
   feedback.scrollIntoView({block:'nearest'});
 };
 const clear=savePanel(select(root,'.deposit'),()=>{
   sync();
   const a=main.read(sources);
   const local=[...sources].filter(x=>x!==solution);
   const opinion=selected===null?'':t.choices[selected].text;
   const help=local.length?'В этом разборе открывались материалы к основной задаче — '+local.join(', ')+'.':
     sources.size?'К основной задаче помощь не открывалась.':'На этой странице помощь не открывалась.';
   const extra=opened?{...follow.read(sources),question:t.extension,revealed:sources.has(solution),
     help:sources.has(solution)?'Решение новой задачи открывалось.':'Решение новой задачи не открывалось.'}:null;
   const state=checked?feedback.textContent+' Сайт сверил только выбор мнения.':
     opinion?'После последнего выбора сверки не было.':'';
   return {sketch:sketch.snapshot(),title:t.title,id:'review/'+n+'/'+step,problem:[t.problem,'Из тетради ученика. '+t.claim],...a,
     help,opinions:{...opinions},follow:extra,answer:opinion&&!checked?'Мой выбор без сверки — «'+opinion.replace(/[.]$/,'')+'»':'',
     status:state};
 });
 select(root,'.save-panel p').textContent='В копию попадут обе задачи, если ты открыл новое условие. Отметки о помощи относятся к этой странице. На общем устройстве лучше работай на бумаге.';
 for(const stage of [main,follow]){
   stage.field.addEventListener('beforeinput',sync);
   stage.field.addEventListener('input',()=>{
     if(stage===main&&selected!==null)choose(null);
     else clear();
   });
   stage.paper.addEventListener('change',clear);
 }
 root.addEventListener('sketchchange',clear);
 return root;
}
export function observeHelp(root,fn){
 const observer=new MutationObserver(records=>{
   for(const r of records)if(r.oldValue===null&&r.target.matches('details'))fn(r.target);
 });
 observer.observe(root,{subtree:true,attributes:true,attributeFilter:['open'],attributeOldValue:true});
 return observer;
}
const cards=Object.values(transfer).flat();
export const findCard=number=>cards.find(t=>t.code==='К-'+number);
function group(task){return nums.find(n=>transfer[n].includes(task));}
const itemLink=t=>{
 const time=started(t.code);
 const due=plan(group(t));
 const planned=due?.code===t.code;
 const status=time?'Уже открывалась':planned?dateText(due.date):'Новое условие';
 return `<a class="card-link" href="#repeat/${t.code.slice(2)}"><strong>${t.code}</strong><span>${status}</span>${icon('arrow')}</a>`;
};
export function repeatIndex(main){
 const all=[...cards].sort((a,b)=>a.code.localeCompare(b.code));
 main.innerHTML=`<div class="wrap page"><div class="eyebrow">Письменная работа</div>
  <h1>Реши без образца</h1>
  <p class="lead">Выбери карточку по коду. Тема скрыта, чтобы ты сам нашёл подход. Начни с первой мысли и сохрани её, даже если потом передумаешь.</p>
  <button class="primary random" hidden></button>
  <div class="card-grid"></div>
  <p class="meta">Первое открытие отмечается в этом браузере. Повторный просмотр может помочь потренироваться, но задача уже будет знакома.</p>
  <details class="grouping"><summary>Выбрать по теме или назначить повторение</summary>
   <p>Если ты уже работал с этой темой, попробуй новую задачу через три дня. Дата останется в разделе «Моя тетрадь».</p>
   ${nums.map(n=>`<div class="by-topic"><h3>№ ${n} · ${topics[n].title}</h3>
    <div class="row">${transfer[n].map(t=>`<a class="text-link" href="#repeat/${t.code.slice(2)}">${t.code} →</a>`).join('')}</div><div data-plan-section="${n}"></div></div>`).join('')}
  </details></div>`;
 const lucky=select(main,'.random'),grid=select(main,'.card-grid');
 grid.innerHTML=all.map(itemLink).join('');
 function refresh(){
   const wanted=all.filter(c=>!started(c.code)&&plan(group(c))?.code!==c.code);
   const ready=all.filter(c=>{const d=plan(group(c));return d?.code===c.code&&d.date<=Date.now()&&!started(c.code);});
   const pool=ready.length?ready:wanted;
   if(!pool.length&&document.activeElement===lucky)grid.firstElementChild.focus({preventScroll:true});
   lucky.hidden=!pool.length;
   lucky.innerHTML=icon('dice')+(ready.length?'Открыть задачу на сегодня':'Дай случайную задачу');
   // Keep the links in place if a second tab changes a card's status.
   const next=document.createElement('div');
   next.innerHTML=all.map(itemLink).join('');
   next.querySelectorAll('.card-link span').forEach((label,i)=>{
     const current=grid.children[i].querySelector('span');
     if(current.textContent!==label.textContent)current.textContent=label.textContent;
   });
   return pool;
 }
 refresh();
 lucky.onclick=()=>{
   const pool=refresh();
   if(pool.length)location.hash='repeat/'+pool[Math.floor(Math.random()*pool.length)].code.slice(2);
 };
 select(main,'.grouping').addEventListener('planchange',refresh);
 nums.forEach(n=>makePlan(n,transfer[n],select(main,'[data-plan-section="'+n+'"]')));
}
export function makeCard(task){
 const root=document.createElement('div');root.className='wrap study card-page';
 const code=task.code,n=group(task),prior=started(code);
 markSeen(code);
 const due=plan(n);
 const early=due?.code===code&&Date.now()<due.date;
 const notice=prior?'Карточка уже открывалась в этом браузере.':early?'Ты открыл карточку раньше намеченной даты.':'';
 root.innerHTML=`${back('repeat','Все карточки')}
   <div class="between"><div class="eyebrow">Самостоятельная работа</div><button class="text-link print">${icon('print')}Печать условия</button></div>
   <h1>Карточка ${code}</h1>
   <div class="columns">
    <section class="source"><h2>Задача</h2>${paragraphs(task.problem)}
      <div class="prompt">${icon('pencil')}<span>С чего ты начнёшь? Почему?</span></div>
      ${notice?'<p class="meta">'+notice+'</p>':''}
      <div class="print-lines"></div>
    </section>
    <section class="work">
     <form autocomplete="off"><h2>Твоё решение</h2>
      <label class="write">Первый ход и обоснование<textarea rows="5" maxlength="6000" spellcheck="false" placeholder="Можешь решать здесь или в своей тетради."></textarea></label>
      <button type="button" class="text-link fix">Зафиксировать первую запись</button>
      ${task.count?`<label class="write">${escape(task.count.label)}<input name="count" type="text" maxlength="50" spellcheck="false"></label>`:''}
      <label class="write">${escape(task.label)}<input name="result" type="text" maxlength="80" spellcheck="false" autocapitalize="off"></label>
      ${task.answer.includes(';')?'<p class="meta">Можно ввести промежуток, двойное неравенство или объединение двух промежутков со знаком ∪. Границы разделяй точкой с запятой.</p>':''}
      <div class="actions"><button type="submit" class="primary">Проверить ответ</button><span class="meta">${code==='К-72'?'Сверяется только итог.':task.count?'Сверяются оба числа.':task.answer.includes(';')?'Сверяются значения параметра.':'Сверяется только число.'} Доказательство обсуди с учителем.</span></div>
      <div class="response" role="status"></div>
     </form>
     <details class="first" hidden><summary>Моя первая запись</summary><p></p><div></div></details>
     <div class="help">
      <details><summary>Вопрос учителя</summary><p>${escape(task.question)}</p></details>
      ${task.hints.map((s,i)=>`<details><summary>Подсказка ${i+1}</summary><p>${escape(s)}</p></details>`).join('')}
      <details class="model"><summary>Посмотреть решение</summary>${paragraphs(task.solution)}</details>
      ${task.alternative?`<details class="alternative"><summary>Другой способ</summary>${paragraphs(task.alternative)}</details>`:''}
      <details class="rubric"><summary>Проверить своё доказательство</summary>
       <p>Отметь то, что можешь обосновать своим способом.</p>
       ${task.rubric.map(q=>`<label><input type="checkbox">${escape(q)}</label>`).join('')}<p role="status"></p>
      </details>
      <details class="more-ask"><summary>Если изменить условие</summary><p>${escape(task.followup)}</p>
       <details><summary>Сравнить выводы</summary><p>${escape(task.followupAnswer)}</p></details></details>
     </div>
     <p class="meta assist"></p>
     <label class="write">Что ты изменил и почему?<textarea class="reflection" rows="2" maxlength="2000" placeholder="Можно добавить после решения."></textarea></label>
     <div class="deposit"></div>
    </section>
   </div>
   <div class="between next"><a class="text-link" href="#repeat">К другим карточкам ${icon('arrow')}</a><button class="secondary again">${icon('refresh')}Попробовать заново</button></div>`;
 select(root,'.print').onclick=()=>window.print();
 const sketch=drawingArea(select(root,'.source'));
 const first=select(root,'.first'),draft=select(root,'form textarea'),answer=select(root,'[name=result]'),count=select(root,'[name=count]'),note=select(root,'.reflection');
 const feedback=select(root,'.response'),fix=select(root,'.fix'),assisted=select(root,'.assist');
 const checks=[...root.querySelectorAll('.rubric input')],summary=select(root,'.rubric [role=status]');
 const help=new Set();
 const fields=count?[count,answer]:[answer];
 const written=()=>count?fields.map((field,i)=>field.value.trim()?(i?task.label:task.count.label)+' — '+field.value:'').filter(Boolean).join('\n'):answer.value;
 let status='',checksCount=0;
 root.addEventListener('studio-draft',e=>{
    e.detail.card={text:select(first,'div').textContent,before:select(first,'p').textContent,help:[...help],checksCount};
 });
 root.addEventListener('studio-restored',e=>{
   const row=e.detail.card;
   if(!row||typeof row.text!=='string'||typeof row.before!=='string'||!Array.isArray(row.help)||!row.help.every(x=>typeof x==='string'))return;
   if(row.text){
     select(first,'div').textContent=row.text;
     select(first,'p').textContent=row.before;
     first.hidden=false;fix.hidden=true;
   }
   row.help.forEach(label=>help.add(label));
   if(help.size)assisted.textContent='При работе использованы материалы — '+[...help].join(', ')+'.';
   if(Number.isSafeInteger(row.checksCount))checksCount=row.checksCount;
 });
 function freeze(){
   if(!first.hidden)return;
   if(!draft.value.trim()&&!written().trim())return;
   first.hidden=false;fix.hidden=true;
   select(first,'p').textContent=help.size?'До записи открывались материалы — '+[...help].join(', ')+'.':'На этой странице до записи помощь не открывалась.';
   select(first,'div').textContent=[draft.value,written()&&(count?'':'Итог — ')+written()].filter(Boolean).join('\n');
 }
 function assist(label) {
    freeze();help.add(label);
    root.dispatchEvent(new Event('studio-assist'));
    assisted.textContent='При работе использованы материалы — '+[...help].join(', ')+'.';
 }
 observeHelp(select(root,'.help'),el=>{assist(select(el,'summary').textContent);clear();});
 fix.onclick=()=>{
   freeze();
   if(first.hidden){draft.focus();message('Сначала запиши хотя бы одну мысль.');}
   else {first.open=true;select(first,'summary').focus();root.dispatchEvent(new Event('studio-reset'));message('Первая запись зафиксирована.');}
 };
 checks.forEach(b=>b.onchange=()=>{
    summary.textContent=checks.every(c=>c.checked)?'Ты отметил все пункты. Попробуй воспроизвести доказательство без образца.':'Какая строка решения нужна для оставшегося пункта?';
    clear();
 });
 select(root,'form').onsubmit=e=>{
   e.preventDefault();
   const blank=fields.find(el=>!el.value.trim());
   fields.forEach(el=>el.removeAttribute('aria-invalid'));
   if(blank){
     feedback.classList.remove('success');
     feedback.textContent=count?'Заполни оба поля. Можно вернуться к записи и проверить ответ позже.':'Впиши свой ответ. Можно сначала решить задачу в тетради.';
     blank.focus();
     return;
   }
   freeze();checksCount++;
   const firstResult=count&&checkAnswer(task.count,count.value);
   const failCount=firstResult&&!firstResult[0];
   const [ok,msg]=failCount?firstResult:checkAnswer(task,answer.value);
   const next={
     'К-46':'Почему ни один набор такого размера не даст меньшую сумму?',
     'К-93':'Почему один и тот же набор не посчитан дважды?',
     'К-52':'Проверь каждую пару противоположных сторон. Что удалось доказать?',
     'К-65':'Можешь ли ты назвать треугольник, которому принадлежит эта площадь?',
     'К-72':'Как убедиться, что параллелепипед существует?',
     'К-48':'Где в решении понадобилось расположение мачт по одну сторону от прямой?'
   };
   const matched=count?'Оба числа совпали.':task.answer.includes(';')?'Множество значений совпало.':'Число совпало.';
   status=ok?matched+' Обоснование нужно проверить отдельно.':'Проверь '+(failCount?'количество.':count?'второй ответ.':'ответ.');
   feedback.classList.toggle('success',ok);
   feedback.textContent=ok?matched+' '+(next[code]||'Как доказать, что других значений нет?'):msg;
   if(!ok){
     const bad=failCount?count:answer;
     bad.setAttribute('aria-invalid','true');bad.select();assist('отзыв о введённом ответе');
   }
   clear();feedback.scrollIntoView({block:'nearest'});
 };
 const clear=savePanel(select(root,'.deposit'),()=>{
    freeze();
    return {sketch:sketch.snapshot(),id:'repeat/'+code.slice(2),title:'Карточка '+code,problem:task.problem,first:select(first,'div').textContent,before:select(first,'p').textContent,
      draft:draft.value,answer:written(),help:assisted.textContent,reflection:note.value,status:[notice,status,'Проверок ответа — '+checksCount+'.','Самопроверка — '+checks.filter(c=>c.checked).length+' из '+checks.length+'.'].filter(Boolean).join(' ')};
 });
 function edit(){
    clear();checks.forEach(c=>c.checked=false);summary.textContent='';
    if(fields.includes(this)){status='';feedback.textContent='';feedback.classList.remove('success');fields.forEach(el=>el.removeAttribute('aria-invalid'));}
 }
 trackForm(root,select(root,'form'),{n,id:'repeat/'+code.slice(2),stage:due?.code===code?'revisit':'transfer',task,
    field:answer,success:()=>feedback.classList.contains('success'),help:assisted,familiar:!!prior||early});
 draft.oninput=edit;fields.forEach(el=>el.oninput=edit);note.oninput=clear;
 root.addEventListener('sketchchange',edit);
 select(root,'.again').onclick=()=>{
    if((draft.value||written()||note.value||sketch.snapshot())&&!confirm('Очистить текущий ввод? Первая зафиксированная запись и отметки о помощи останутся.'))return;
    freeze();
    root.querySelectorAll('details').forEach(d=>d.open=false);
    sketch.clear();fields.forEach(el=>el.value='');draft.value=note.value='';edit.call(answer);root.dispatchEvent(new Event('studio-reset'));draft.focus();
 };
 return root;
}
