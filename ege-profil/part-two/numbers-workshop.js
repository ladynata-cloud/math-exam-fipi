(function(root){
'use strict';
const tasks=root.Profile19Examples;
if(!Array.isArray(tasks)||!tasks.length)return;
const byId=new Map(tasks.map(t=>[t.id,t]));
const prefix='mathExam.nineteen.notebook.v1.';
const groups={
 A:['Делимость и остатки','Простые множители, НОД, НОК, делители и периоды'],
 B:['Запись числа','Цифры, перестановки, приписывание и переносы'],
 C:['Уравнения в целых числах','Монеты, множители, дроби и соседние квадраты'],
 D:['Наборы и ограничения','Оценки, распределение, произведения и средние'],
 E:['Ходы и стратегии','Что сохраняется, что меняется и как вернуться назад'],
 F:['Комбинаторика','Ряды, круг, таблицы, пары и принцип Дирихле'],
 G:['Несколько условий сразу','Делимость, сравнение наборов и крайние элементы'],
 L:['Алгебра и целые числа','Прогрессии, корни, оценки и точные границы'],
 H:['Группы и средние','Переходы между группами, разделение и отбор'],
 I:['Цифры в дробях и произведениях','Кратность, перебор и оценка по разрядам'],
 J:['Последовательности','Соседние члены, шаги, темп и знаки'],
 K:['Баллы, доли и рейтинги','Округление, проценты и сравнение групп']
};
const group=t=>t.id[0]==='G'&&Number(t.id.slice(1))>=5?'L':t.id[0];
const levels=['Все уровни','Первый шаг','Основной','Сложный'];
const letters=['а','б','в','Повторение'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=t=>String(tasks.indexOf(t)+1).padStart(2,'0');
const url=(t,mode='learn',i=0)=>'#work19/'+t.id+'/'+mode+'/'+i;
const item=(t,i)=>i===3?t.transfer:t.parts[i];
const stages=(t,i)=>item(t,i).steps||[];
const memory=new Map();
let blocked=false;
function read(key){
 let s=memory.get(key);
 if(!blocked){try{s=root.localStorage.getItem(prefix+key);}catch{blocked=true;}}
 try{return JSON.parse(s);}catch{return null;}
}
function write(key,value){
 const raw=JSON.stringify(value);
 memory.set(key,raw);
 if(!blocked)try{root.localStorage.setItem(prefix+key,raw);}catch{blocked=true;}
 if(blocked)document.querySelectorAll('.w19 [data-save]').forEach(el=>{el.textContent='Сохранение недоступно. Работа останется до перезагрузки страницы.';});
}
function record(t,i){
 const a=read(t.id+'.'+i);
 const count=stages(t,i).length;
 return {step:Number.isInteger(a?.step)&&a.step>=0&&a.step<=count?a.step:0,
  answer:typeof a?.answer==='string'?a.answer.slice(0,100):'', draft:typeof a?.draft==='string'?a.draft.slice(0,6000):'',
  value:typeof a?.value==='string'?a.value.slice(0,100):'',help:!!a?.help, seen:!!a?.seen, miss:!!a?.miss,solved:['solo','guide','retry'].includes(a?.solved)?a.solved:'',
  checks:Array.isArray(a?.checks)?a.checks.slice(0,3).map(Boolean):[], stamp:Number.isFinite(a?.stamp)?a.stamp:0};
}
const save=(t,i,r)=>write(t.id+'.'+i,r);
function progress(t){
 const all=[0,1,2,3].map(i=>record(t,i)),main=all.slice(0,3),n=main.filter(a=>a.solved).length;
 const began=all.some(a=>a.step||a.help||a.solved||a.answer||a.value||a.draft||a.miss);
 const due=n===3&&!all[3].solved&&Date.now()-Math.max(...main.map(a=>a.stamp))>=3*86400000;
 return {n,began,due,repeat:!!all[3].solved,retry:main.filter(a=>a.solved==='retry').length,solo:main.filter(a=>a.solved==='solo').length,
  next:n===3?3:main.findIndex(a=>!a.solved)};
}
function choose(pool){
 const fresh=pool.filter(t=>!progress(t).began);
 const open=pool.filter(t=>progress(t).n<3);
 const list=fresh.length?fresh:open.length?open:pool;
 return list[Math.floor(Math.random()*list.length)];
}
function entry(main){
 const anchor=main.querySelector('.n19-start');
 if(!anchor)return;
 anchor.insertAdjacentHTML('afterend','<a href="#work19" class="w19-entry"><span><strong>Большой практикум №19</strong>'+tasks.length+' задач с пунктами а, б, в · '+tasks.length+' задач для повторения</span><span>Выбрать задачу →</span></a>');
}
const recall=()=>blocked?'Сохранение недоступно. Работа останется до перезагрузки страницы.':'Черновик сохраняется в этом браузере.';
const back='<a href="#work19">← В практикум</a>';
const basics='<a href="#fipi/2027/19">← Вводные темы №19</a>';
const pill=(link,text,current=false)=>'<a class="chip" href="'+link+'"'+(current?' aria-current="page"':'')+'>'+text+'</a>';
const printQuestion=(t,i)=>'<div class="print-item"><b>Задача '+number(t)+(i===3?' · Повторение':'')+'</b>'+(i===3?'<p>'+esc(t.transfer.q)+'</p>':'<p>'+esc(t.intro)+'</p>'+t.parts.map((p,k)=>'<p>'+letters[k]+') '+esc(p.q)+'</p>').join(''))+'</div>';
let filters={search:'',level:'0',status:'all',method:''};
const norm=s=>String(s).toLowerCase().replaceAll('ё','е').trim();
function catalogue(el){
 const info=new Map(tasks.map(t=>[t.id,progress(t)]));
 const sum=key=>[...info.values()].reduce((s,r)=>s+Number(r[key]),0);
 const finished=sum('n'),solo=sum('solo'),due=sum('due');
 const last=read('last'),recent=byId.get(last?.id);
 const next=recent&&Number.isInteger(last.i)&&last.i>=0&&last.i<=3?url(recent,last.mode==='learn'?'learn':'solo',last.i):'';
 el.innerHTML=`<div class="path">${basics}<a href="#work19/lab/0">Как найти первый ход →</a></div>
 <section class="hero"><div><small>ЕГЭ · ПРОФИЛЬ · №19</small><h1>От догадки к доказательству</h1>
 <p>${tasks.length} задач по три пункта. Для каждой есть новая задача на ту же идею.</p></div>
 <div><a class="button" data-draw href="#work19">Задача без подсказок →</a></div></section>
 <div class="line">${next?pill(next,'Продолжить №'+number(recent)):pill('#work19/lab/0','Попробовать на малых числах')}
 ${pill('#work19/repeat','Повторение'+(due?' · пора решить '+due:''))}<button class="chip" data-sheet>Печать подборки</button></div>
 <p class="tagline noprint">Верные ответы по пунктам · ${finished} из ${tasks.length*3} &nbsp; Самостоятельно · ${solo} &nbsp; После исправления · ${sum('retry')} &nbsp; С опорой · ${finished-solo-sum('retry')} &nbsp; Повторение · ${sum('repeat')} из ${tasks.length}</p>
 <div class="tools"><label>Сюжет или метод<input type="search" maxlength="100" placeholder="Например, НОД, сумма цифр, среднее" value="${esc(filters.search)}"></label>
 <label>Метод<select data-method-filter><option value="">Все приёмы</option>${[...new Set(tasks.flatMap(t=>t.methods))].sort((a,b)=>a.localeCompare(b,'ru')).map(m=>'<option>'+esc(m)+'</option>').join('')}</select></label>
 <label>Сложность<select data-level>${levels.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')}</select></label>
 <label>Моя работа<select data-status><option value="all">Все задачи</option><option value="fresh">Ещё не начинал</option><option value="started">В процессе</option><option value="help">Была помощь</option><option value="ok">Три ответа готовы</option></select></label></div>
 <div class="line"><strong data-count role="status"></strong><button class="chip" data-clear>Все темы</button><button class="chip" data-open>Раскрыть темы</button></div>
 <div class="decks"></div><p class="mut noprint">Условия авторские. Каждая задача допускает свой способ решения. Ответы проверяются автоматически, письменные доводы обсуждай с преподавателем.</p>
 <p class="mut noprint" data-save>${recall()}</p><div class="print-only"></div>`;
 const method=el.querySelector('[data-method-filter]'),search=el.querySelector('input'),level=el.querySelector('[data-level]'),status=el.querySelector('[data-status]');
 const drawer=el.querySelector('[data-draw]'),print=el.querySelector('[data-sheet]'),open=el.querySelector('[data-open]');
 let pool=[];
 function apply(){
  filters={method:method.value,search:search.value,level:level.value,status:status.value};
  const words=norm(search.value).split(/\s+/).filter(Boolean);
  pool=tasks.filter(t=>{
   const r=info.get(t.id);
   const include={all:true,fresh:!r.began,started:r.began&&r.n!==3,ok:r.n===3,help:[0,1,2].some(i=>record(t,i).help)};
   const label=norm([number(t),t.title,t.signal,t.intro,...t.parts.map(p=>p.q),...t.methods,...groups[group(t)]].join(' '));
   return (!method.value||t.methods.includes(method.value))&&include[status.value]&&(!+level.value||t.level===+level.value)&&words.every(w=>label.includes(w));
  });
  const count=el.querySelector('[data-count]');
  count.textContent=pool.length?'Задач в подборке · '+pool.length:'Совпадений нет. Попробуй часть слова или сними фильтр.';
  print.hidden=drawer.hidden=open.hidden=!pool.length;
  if(pool.length){const rnd=choose(pool);drawer.href=url(rnd,'solo',info.get(rnd.id).next%3);}
  el.querySelector('.decks').innerHTML=Object.entries(groups).map(([g,[title,desc]],k)=>{
   const ts=pool.filter(t=>group(t)===g);
   if(!ts.length)return '';
   const num=ts.filter(t=>info.get(t.id).n===3).length;
   return `<details class="tile" ${words.length||pool.length<tasks.length?'open':''}><summary><span class="num"><b>${String(k+1).padStart(2,'0')}</b> ${num} из ${ts.length} <i aria-hidden="true">＋</i></span><strong>${title}</strong><small>${desc}</small></summary>
   ${ts.sort((a,b)=>a.level-b.level).map(t=>{
    const r=info.get(t.id);
    return `<div class="row"><a href="${url(t,'learn',r.n===3?0:r.next)}">№${number(t)} · ${esc(t.title)}<small>${levels[t.level]} · ${r.n}/3</small><small>${esc(t.methods.join(' · '))}</small></a><div class="line">${pill(url(t,'learn',r.n===3?0:r.next),'По шагам')}${pill(url(t,'solo',r.n===3?0:r.next),'Самостоятельно')}</div></div>`;
   }).join('')}</details>`;
  }).join('');
  el.querySelector('.print-only').innerHTML=pool.map(t=>printQuestion(t,0)).join('');
  open.textContent=el.querySelector('.tile:not([open])')?'Раскрыть темы':'Свернуть темы';
 }
 method.value=filters.method;level.value=filters.level;status.value=filters.status;
 search.oninput=method.onchange=level.onchange=status.onchange=apply;
 el.querySelector('[data-clear]').onclick=()=>{search.value='';method.value='';level.value='0';status.value='all';apply();search.focus();};
 open.onclick=()=>{const show=!!el.querySelector('.tile:not([open])');el.querySelectorAll('.tile').forEach(d=>d.open=show);open.textContent=show?'Свернуть темы':'Раскрыть темы';};
 el.querySelector('.decks').addEventListener('toggle',()=>{open.textContent=el.querySelector('.tile:not([open])')?'Раскрыть темы':'Свернуть темы';},true);
 print.onclick=()=>root.print();apply();
}
function review(el){
 const info=tasks.map(t=>({t,...progress(t)})).sort((a,b)=>Number(b.due)-Number(a.due)||Number(a.repeat)-Number(b.repeat)||b.n-a.n);
 el.innerHTML=`<div class="path">${back}</div><h1>Узнаешь идею через три дня?</h1>
 <p class="noprint">Попробуй решить новую задачу без названия темы. Через три дня после трёх верных ответов она поднимется в начало списка.</p>
 <div class="line"><button data-print>Распечатать для повторения</button></div>
 <div class="decks">${info.map(({t,due,n,repeat})=>'<a class="box" style="margin:0" href="'+url(t,'solo',3)+'">Задача '+number(t)+' · '+(repeat?({solo:'самостоятельно',guide:'с опорой',retry:'после исправления'})[record(t,3).solved]:due?'пора повторить':n===3?'можно повторить':'новое условие')+'</a>').join('')}</div>
 <div class="print-only">${info.map(({t})=>printQuestion(t,3)).join('')}</div>`;
 el.querySelector('[data-print]').onclick=()=>root.print();
}
function normalize(raw,answer){
 const s=raw.trim().replace(/^[−–]/,'-').toLowerCase();
 if(answer==='да'||answer==='нет')return ['да','нет'].includes(s)?s:null;
 if(!/^[+-]?\d+$/.test(s))return null;
 return String(BigInt(s));
}
function checks(p){
 if(p.answer==='да')return ['Я привёл пример или доказал существование.','Я проверил все ограничения и объяснил вывод.'];
 if(p.answer==='нет')return ['Я объяснил, почему исключены все варианты.','В моём доводе нет ссылки только на несколько проб.'];
 if(/наиболь|наимень|максим|миним|самое мал|самое бол/i.test(p.q))return ['Я доказал, что улучшить границу нельзя.','Я предъявил допустимый пример на самой границе.'];
 if(/сколько|количеств/i.test(p.q))return ['Я объяснил, почему перечисление полное.','Я исключил повторы и проверил границы.'];
 return ['Каждый переход я могу объяснить.','Я проверил ограничения и обосновал, почему ответ полный.'];
}
function exercise(el,t,mode,i){
 const p=item(t,i),seq=stages(t,i),repeat=i===3,solo=mode==='solo'||repeat;
 const r=record(t,i);
 let previous=JSON.stringify(r),conflict=false;
 function stash(){
  // Preserve independent edits from a second tab. A conflicting proof
  // remains visible to its writer until they choose how to combine it.
  const before=JSON.parse(previous),now=record(t,i),merged={...now};
  for(const key of Object.keys(r)){
   if(JSON.stringify(before[key])===JSON.stringify(r[key]))continue;
   if(key==='draft'&&now.draft!==before.draft&&now.draft!==r.draft)conflict=true;
   if(key==='draft'&&conflict)continue;
   if(key==='value'&&now.step>before.step)continue;
   merged[key]=r[key];
  }
  merged.step=Math.max(now.step,r.step);
  merged.solved=now.solved||r.solved;
  merged.stamp=now.stamp||r.stamp;
  for(const key of ['help','seen','miss'])merged[key]=now[key]||r[key];
  save(t,i,merged);
  for(const key of ['help','miss','solved','stamp'])r[key]=merged[key];
  previous=JSON.stringify(r);
  if(conflict)warn();
 }
 function warn(){
  const warning=el.querySelector('[data-conflict]');
  if(!warning)return;
  warning.hidden=false;
  warning.querySelector('p').textContent='В другой вкладке изменилось обоснование. Ваш вариант остаётся в поле, но пока не сохранён. Текст из другой вкладки: '+record(t,i).draft;
  warning.querySelector('button').onclick=()=>{
   const saved=record(t,i).draft;
   if(!r.draft.includes(saved))r.draft=(saved+'\n'+r.draft).trim();
   const box=el.querySelector('textarea');
   box.value=r.draft;
   if(r.draft.length>6000){
    warning.querySelector('p').textContent='Тексты объединены в поле. Сократи их до 6000 знаков и нажми ещё раз.';
    return;
   }
   conflict=false;
   previous=JSON.stringify({...r,draft:saved});stash();warning.hidden=true;
  };
 }
 let hint=0,wrong=0,show=false,trap=false,method=false,notice='',ok=false;
 write('last',{id:t.id,mode,i});
 // A stored guided action belongs to this item only. A prior unassisted
 // result remains on record if a learner later consults the worked example.
 function helped(){r.help=true;stash();}
 if(!solo)helped();
 const label=repeat?'Повторение':solo?'Самостоятельно':'По шагам';
 const title=solo?'Задача '+number(t):'№'+number(t)+' · '+esc(t.title);
 el.innerHTML=`<div class="path">${repeat?'<a href="#work19/repeat">← Все повторения</a>':back}<button class="chip" data-print>Распечатать условие</button></div>
 <div class="crumb noprint">ЕГЭ №19 · ${label}</div><h1 class="noprint">${title}</h1>
 <div class="line">${repeat?pill(url(t,'learn',0),'К исходной задаче'):pill(url(t,'learn',i),'С опорой по шагам',!solo)+pill(url(t,'solo',i),'Самостоятельно',solo)}</div>
 <button class="chip jump" data-jump-answer>К текущему шагу ↓</button><div class="workbench"><div><section class="box"><h2>${repeat?'Новое условие':'Условие'}</h2><p class="condition-text">${esc(repeat?p.q:t.intro)}</p>
 ${repeat?'':t.parts.map((part,k)=>`<a class="sub" href="${url(t,mode,k)}" ${i===k?'aria-current="step"':''}><b>${letters[k]})</b> <span>${esc(part.q)}</span><b data-mark="${k}">${record(t,k).solved?'✓':''}</b></a>`).join('')}</section>
 ${repeat?'':'<div class="box" data-method></div>'}</div>
 <section class="box" data-body></section></div>
 <div class="print-only">${printQuestion(t,i)}</div>`;
 const body=el.querySelector('[data-body]'),side=el.querySelector('[data-method]');
 el.querySelector('[data-jump-answer]').onclick=()=>{body.scrollIntoView({block:'start'});body.querySelector('form input').focus({preventScroll:true});};
 el.querySelector('[data-print]').onclick=()=>root.print();
 function renderSide(){
  if(!side)return;
  side.innerHTML=(method?'<h2>Как заметить приём</h2><p>'+esc(t.signal)+'</p><p class="mut">'+esc(t.methods.join(' · '))+'</p>':'<button class="quiet" data-signal>Как заметить приём?</button>')+
   (trap?'<div class="support"><h2>Проверь рассуждение</h2><p>«'+esc(t.trap[0])+'»</p><p>Где нарушена логика? Предложи исправление.</p><details><summary>Сравнить с разбором</summary><p>'+esc(t.trap[1])+'</p></details></div>':'<p style="margin-top:10px"><button class="quiet" data-trap>Найти ошибку в доводе</button></p>')+
   '<small>Обе кнопки дают опору для всей задачи.</small>';
  function aid(){
   for(let k=0;k<3;k++){if(k===i){helped();continue;}const a=record(t,k);a.help=true;save(t,k,a);}
   showStatus();
  }
  const signal=side.querySelector('[data-signal]'),problem=side.querySelector('[data-trap]');
  if(signal)signal.onclick=()=>{method=true;aid();renderSide();};
  if(problem)problem.onclick=()=>{trap=true;aid();renderSide();};
 }
 function showStatus(){
  const status=body.querySelector('[data-mode]');
  if(status)status.textContent=r.solved?(r.solved==='solo'?'С первой попытки самостоятельно.':r.solved==='retry'?'Ответ найден после исправления.':'Ответ найден с опорой.'):
    r.help?'Для этого пункта уже открыта помощь.':'Без помощи. Открытая подсказка или разбор будут отмечены.';
 }
 function paint(focus=false){
  const learning=!solo&&r.step<seq.length;
  const step=learning?seq[r.step]:null,answer=learning?step[1]:p.answer;
  const boolean=['да','нет'].includes(answer);
  const opts=checks(p);
  const history=seq.slice(0,r.step).map((s,k)=>'<p><b>'+(k+1)+'. '+esc(s[0])+' → '+esc(s[1])+'</b><br>'+esc(s[4])+'</p>');
  const prompt=learning?step[0]:repeat?'Какой ответ получился?':p.q;
  const question=learning?'Шаг '+(r.step+1)+' из '+seq.length:repeat?'Проверь ответ':'Ответ на пункт '+letters[i]+')';
  const field=learning?'value':'answer';
  const isDone=!learning&&r.solved&&normalize(r.answer,answer)===answer;
  body.innerHTML=`<div class="crumb">${repeat?'':('Пункт '+letters[i]+') · ')}${question}</div>
   ${solo?'':'<div class="guide" aria-hidden="true">'+seq.map((_,k)=>'<span class="'+(k<r.step?'done':k===r.step?'current':'')+'"></span>').join('')+'<span class="'+(isDone?'done':learning?'':'current')+'"></span></div>'}
   ${history.length&&!solo?'<details><summary>Пройденные шаги · '+r.step+'</summary>'+history.join('')+'</details>':''}
   <p data-mode class="mut"></p>
   ${!solo&&r.step?'<p class="ok" data-prev>'+esc(seq[r.step-1][4])+'</p>':''}
   <form autocomplete="off"><label class="question" for="w19-answer">${esc(prompt)}</label>
   <div class="answer"><input id="w19-answer" name="answer" maxlength="100" ${boolean?'':'inputmode="'+(answer.startsWith('-')?'text':'numeric')+'"'} placeholder="${boolean?'Да или нет':'Целое число'}" value="${esc(r[field])}"><button type="submit">${learning?'Проверить шаг':'Проверить ответ'}</button></div>
   ${boolean?'<div class="line"><button type="button" class="chip" data-set="да">Да</button><button type="button" class="chip" data-set="нет">Нет</button></div>':''}</form>
   <div role="status" data-note class="${notice?ok?'ok':'oops':''}">${esc(notice)}</div>
   ${isDone&&!notice?'<p class="ok" data-confirmed>Ответ верный. Проверь обоснование.</p>':''}
   ${hint&&step?'<div class="note">'+esc(step[2])+(hint>1?'<p>'+esc(step[3])+'</p>':'')+'</div>':''}
   ${hint>=3&&step?'<p class="ok">Получаем '+esc(step[1])+'. '+esc(step[4])+' Введи результат, чтобы продолжить.</p>':''}
   <div class="line">${step&&hint<3?'<button class="quiet" data-hint>'+['Подсказка','Ещё подсказка','Объяснить шаг'][hint]+'</button>':''}
    ${solo&&!repeat&&!isDone?pill(url(t,'learn',i),'Помочь по шагам'):''}
    ${!show?'<button class="chip" data-solution>Показать решение</button>':''}</div>
   ${show?'<div class="note" data-explanation><h2>Обоснование</h2><p>'+esc(p.proof)+'</p><b>Ответ · '+esc(p.answer)+'</b></div>':''}
   <div class="proof"><label for="w19-proof"><b>Моё обоснование</b></label>
   <textarea id="w19-proof" rows="3" maxlength="6000" placeholder="Как я начал? Почему это верно во всех нужных случаях?">${esc(r.draft)}</textarea>
   <small data-save>${recall()}</small><div hidden class="note" data-conflict role="alert"><p></p><button type="button">Объединить оба текста</button></div>
   <details ${isDone||show?'open':''}><summary>Самопроверка доказательства</summary>
   <div class="checks">${(isDone||show?opts:['Я обосновал свой ответ.','Я проверил все условия.']).map((s,k)=>'<label><input type="checkbox" data-check="'+k+'" '+(r.checks[k]?'checked':'')+'>'+s+'</label>').join('')}</div>
   <p class="mut">Здесь проверяется только ответ. Полное доказательство покажи преподавателю.</p></details></div>
   <div class="line">${i<2?'<a class="button" href="'+url(t,mode,i+1)+'">К пункту '+letters[i+1]+') →</a>':i===2?'<a class="button" href="'+url(t,'solo',3)+'">Новая задача на эту идею →</a>':''}
    ${i>=2?'<a class="chip" href="'+url(choose(tasks.filter(a=>a!==t)),'solo',0)+'">Другая задача</a>':''}${back}</div>`;
  showStatus();
  const form=body.querySelector('form'),input=body.querySelector('input[name="answer"]'),feedback=body.querySelector('[data-note]');
  const proof=body.querySelector('textarea');
  const update=()=>{r[field]=input.value;stash();feedback.textContent='';feedback.className='';body.querySelector('[data-confirmed]')?.remove();};
  input.oninput=update;
  if(conflict)warn();
  proof.oninput=()=>{r.draft=proof.value;stash();};
  body.querySelectorAll('[data-check]').forEach(box=>box.onchange=()=>{r.checks[Number(box.dataset.check)]=box.checked;stash();});
  body.querySelectorAll('[data-set]').forEach(btn=>btn.onclick=()=>{input.value=btn.dataset.set;update();input.focus();});
  const tip=body.querySelector('[data-hint]'),solution=body.querySelector('[data-solution]');
  if(tip)tip.onclick=()=>{hint++;helped();notice='';paint(true);};
  if(solution)solution.onclick=()=>{show=true;r.seen=true;helped();notice='';paint();body.querySelector('[data-explanation]')?.scrollIntoView({block:'start'});};
  form.onsubmit=e=>{
   e.preventDefault();r[field]=input.value;stash();
   const value=normalize(input.value,answer);
   if(value===null){
    feedback.className='oops';feedback.textContent=boolean?'Напиши «да» или «нет».':'Запиши одно целое число без единиц измерения.';
    input.focus();return;
   }
   ok=value===answer;
   if(ok&&learning){
    r.step++;r.value='';hint=0;wrong=0;notice='';stash();paint(true);return;
   }
   if(ok){
    if(!r.solved){r.solved=r.help?'guide':r.miss?'retry':'solo';r.stamp=Date.now();r.checks=[];}
    notice='Ответ верный. Теперь обоснуй его и сверь свои доводы.';
    const mark=el.querySelector('[data-mark="'+i+'"]');if(mark)mark.textContent='✓';
    stash();paint();body.querySelector('textarea').focus({preventScroll:true});return;
   }
   wrong++;r.miss=true;stash();
   if(learning){
    hint=Math.max(hint,Math.min(wrong,2));
    notice=wrong===1?'Пока не сходится. Проверь этот шаг.':'Сравни вычисление с подсказкой. Можно разобрать этот шаг отдельно.';
   }else{
    notice=repeat?'Пока не сходится. Проверь ограничения нового условия.':solo?'Ответ пока не совпал. Проверь свой довод или открой шаги.':'Пока не сходится. Вернись к выводу из последнего шага.';
   }
   paint(true);body.querySelector('input[name="answer"]').select();
  };
  if(focus){input.focus({preventScroll:true});body.querySelector('form').scrollIntoView({block:'center'});}
 }
 renderSide();paint();
}
// Live, deliberately smaller examples. Do not reveal the corresponding
// exam answer, or count these experiments as completed exam questions.
const range=(n,start=1)=>Array.from({length:n},(_,i)=>start+i);
const bricks=(arr,mark=()=>'')=>'<div class="bricks">'+arr.map((a,k)=>'<span class="'+mark(a,k)+'">'+a+'</span>').join('')+'</div>';
const bar=(left,right)=>'<div class="track" aria-hidden="true"><span style="width:'+100*left/(left+right)+'%"></span><span style="flex:1"></span></div>';
const out=(x)=>'<output>'+x+'</output>';
const labs=[
 ['Оценка и пример','D1','Разложи 40 камешков в непустые кучки. Размеры любых двух кучек отличаются хотя бы на 3. Сначала строй самые маленькие возможные кучки.',
 'Число кучек',2,7,4,n=>{
  const a=range(n,0).map(k=>1+3*k),s=a.reduce((x,y)=>x+y);
  return bricks(a,(_,k)=>k===n-1?'hot':'')+out('Нужно минимум '+s+' из 40')+bar(Math.min(s,40),Math.max(40-s,0))+(s>40?'Не хватает '+(s-40):'Осталось '+(40-s)+'. Куда их положить?');
 },'Сколько кучек можно сделать самое большее?',5,'Если расставить кучки по возрастанию, первая не меньше 1, вторая не меньше 4 и так далее. Для шести нужно хотя бы 51. Пять достижимы, например 1, 4, 7, 10, 18. Лишние камешки можно отдать последней кучке.','Сравни минимальную сумму с 40 и проверь, куда добавить остаток.'],
 ['Общие множители','A1','Натуральные числа x и y имеют НОД 6 и НОК 180. Пусть x = 6u и y = 6v. Меняй u и следи, будет ли v целым.',
 'Значение u',1,10,4,n=>bricks(['x = '+6*n,'y = '+(30%n===0?180/n:'?')])+out('u · v = 30')+'v = 30 : '+n+' = '+(30%n?'нецелое':30/n),
 'Сколько пар с x < y получится?',4,'После деления на 6 числа u, v взаимно просты. Число 30 = 2 · 3 · 5 не содержит повторных множителей. Подойдут все пары с u < v и uv = 30, то есть (1, 30), (2, 15), (3, 10), (5, 6).','Для x < y достаточно проверить u от 1 до 5. Отбрось нецелые частные.'],
 ['Остатки','A4','На ленте чисел ищем те, что при делении на 4 дают остаток 1. Проверь их ещё и по модулю 6. Оранжевая метка означает остаток 3.',
 'Номер в первом ряду',1,9,2,n=>{
  const a=range(9,0).map(j=>1+4*j),x=a[n-1];
  return bricks(a,m=>m%6===3?'hot':'')+out(x+' = 6 · '+Math.floor(x/6)+' + '+x%6);
 },'Чему равна разность двух соседних чисел, прошедших обе проверки?',12,'Подходят 9, 21, 33, … Разность кратна и 4, и 6, а прибавление НОК(4, 6) = 12 сохраняет оба остатка.','Не перемножай модули автоматически. Найди их наименьшее общее кратное.'],
 ['Разрядная запись','B1','Из трёхзначного числа 7b2 вычитаем число 2b7. Поменяй среднюю цифру.',
 'Цифра десятков',0,9,3,n=>bricks([7,n,2],(_,k)=>k===1?'hot':'')+bricks([2,n,7],(_,k)=>k===1?'hot':'')+out((702+10*n)+' − '+(207+10*n)+' = 495'),
 'На сколько вырастет разность, если вместо первой цифры 7 взять 8 и снова перевернуть число?',99,'В уменьшаемом прибавится 100, в вычитаемом 1. В общем случае разность равна 99(a − c), потому что десятки взаимно уничтожаются.','Проследи, в каких двух разрядах изменилась одна и та же цифра.'],
 ['Перебор без пропусков','C1','Есть 38 мест. Маленькая группа занимает 4 места, большая 7. Заполни все места. Можно сочетать оба размера или выбрать только один из них.',
 'Больших групп',0,5,1,n=>{
  const left=38-7*n;
  return bricks(range(n).map(()=>7),()=>'hit')+bar(7*n,left)+out('Осталось '+left+' = 4 · '+Math.floor(left/4)+' + '+left%4);
 },'Сколько разных пар количеств групп подходит?',1,'Больших групп не больше пяти. Остатки от деления 38 − 7b на 4 при b от 0 до 5 равны 2, 3, 0, 1, 2, 3. Только при b = 2 остаётся ровно 6 малых групп.','Количество больших групп ограничено. Ищи нулевой остаток.'],
 ['Переход к произведению','C5','Разложим 1/4 в сумму 1/x + 1/y, где 4 < x < y и знаменатели целые. Из xy = 4x + 4y получаем (x − 4)(y − 4) = 16.',
 'Значение x',5,12,7,n=>{
  const u=n-4,v=16/u;
  return bricks([u,'×',16%u?'?':v,'=',16])+out(16%u?'16 не делится на '+u:'y = '+(v+4)+(n>=v+4?' · нарушено x < y':''));
 },'Сколько подходящих пар знаменателей?',2,'Меньший делитель 16 должен быть строго меньше 4. Возможны 1 и 2. Получаются (5, 20) и (6, 12). Пара (8, 8) не подходит.','Сдвинутые знаменатели положительны и различны.'],
 ['Инвариант','E1','Четыре числа 2, 3, 5, 8. Меняем пару a, b на a + b − 1. Выбери первую пару и сравни сумму и количество записей до и после.',
 'Выбор пары',1,6,1,n=>{
  const a=[2,3,5,8],[i,j]=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]][n-1];
  return bricks(a,(_,k)=>k===i||k===j?'hot':'')+out('18 − 4 = 14')+bricks([...a.filter((_,k)=>k!==i&&k!==j),a[i]+a[j]-1],(_,k)=>k===2?'hit':'')+out('17 − 3 = 14');
 },'Что останется после всех ходов?',15,'Разность суммы и количества записей не меняется, потому что обе величины падают на 1. В конце x − 1 = 14. Второй способ — сосчитать три хода и вычесть 3 из 18.','В самом конце будет ровно одна запись. Как она связана с числом 14?'],
 ['Двойной подсчёт','F2','Каждая команда играет с каждой ровно один раз. Сплошные линии показывают все игры, тёмные линии — игры одной команды.',
 'Число команд',3,9,5,n=>{
  const pts=range(n,0).map(i=>[120+83*Math.sin(i*2*Math.PI/n),104-83*Math.cos(i*2*Math.PI/n)]);
  return '<svg viewBox="0 0 240 208" role="img" aria-label="Команд '+n+', у первой '+(n-1)+' встреч" style="width:100%;max-width:255px">'+pts.map(([x,y],i)=>pts.slice(i+1).map(([u,v])=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+(i?'#88b5a8':'#124d51')+'" stroke-width="'+(i?1.7:3)+'"/>').join('')).reverse().join('')+pts.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="9" stroke="#134f49" stroke-width="2" fill="'+(i?'white':'#ffcf62')+'"/>').join('')+'</svg>'+out(n+' · '+(n-1)+' = '+n*(n-1)+' участий');
 },'Сколько игр у восьми команд всего?',28,'У восьми команд по семь встреч. В 56 записях каждая игра учтена дважды. Поэтому 56 : 2 = 28. Можно также сложить 7 + 6 + … + 1.','В скольких командных расписаниях встречается одна игра?'],
 ['Принцип Дирихле','F1','Числа раскладывают в четыре коробки по остаткам при делении на 4. Распределим числа 1, 2, …, n как можно равномернее.',
 'Сколько чисел',4,13,7,n=>range(4,0).map(r=>'<div>Остаток '+r+bricks(range(n).filter(x=>x%4===r),()=>r===1?'hot':'')+'</div>').join(''),
 'Сколько различных натуральных чисел надо взять, чтобы среди них наверняка были три с одинаковым остатком?',9,'Если в каждой коробке не больше двух, всего чисел не больше 8. Девятое обязательно даёт тройку. Восемь чисел 1…8 показывают, что меньшей гарантии нет.','Сколько чисел можно разместить, если в каждой коробке не больше двух?'],
 ['Среднее и сумма','D4','Среднее пяти чисел равно 12. Удаляем одно число. Сначала предскажи, при каком удалении среднее вырастет.',
 'Удалённое число',1,24,8,n=>bar(n,60-n)+out('Осталось '+(60-n)+' на четверых')+'Новое среднее · '+String((60-n)/4).replace('.',','),
 'Какое число надо убрать, чтобы среднее выросло на 2?',4,'Исходная сумма 5 · 12 = 60. Оставшаяся сумма 4 · 14 = 56. Удалено 4. Пример исходных чисел — 4, 11, 13, 15, 17.','Изменилось и количество слагаемых. Найди обе суммы.'],
 ['Округление','K1','Из 80 человек за проект голосуют n. Процент округляют до ближайшего целого, ровно половину — вверх. Нужно получить 63%.',
 'За проект',46,55,48,n=>bar(n,80-n)+out('Точно '+String(n*1.25).replace('.',',')+'%')+'После округления · '+Math.round(n*1.25)+'%',
 'Сколько человек должны проголосовать за проект?',50,'Нужен интервал 62,5% ≤ p < 63,5%. После умножения на 80/100 получаем 50 ≤ n < 50,8. Единственное целое — 50.','Левый конец интервала включён. Правый уже округляется до 64%.'],
 ['Обратный ход','E3','Начали с единицы. Разрешено прибавить 1 или удвоить число. Вернись на один ход от выбранной цели.',
 'Цель',3,20,13,n=>out('До '+n+' могло быть')+bricks(n%2?[n-1]:[n-1,n/2],()=> 'hit')+(n%2?'Нечётное число нельзя получить удвоением.':'Для чётного числа есть два предшественника.'),
 'Сколько ходов нужно как минимум, чтобы получить 15?',6,'Перед 15 обязательно 14. До 14 за четыре хода не дойти. За три хода можно получить только 4, 5, 6, 8, среди них нет ни 7, ни 13. За три и менее хода максимум 8. Шесть ходов достаточны, например 1 → 2 → 3 → 6 → 7 → 14 → 15.','Шаг назад от 15 вынужден. Какие предшественники у 14 и достижимы ли они за три хода?']
];
function lab(el,index){
 const [title,id,intro,caption,min,max,initial,draw,question,answer,proof,hint]=labs[index];
 const t=byId.get(id);
 el.innerHTML=`<div class="path">${back}<span>Опыт ${index+1} из ${labs.length}</span></div>
 <h1>Как найти первый ход</h1>
 <div class="line noprint">${labs.map(([name],i)=>pill('#work19/lab/'+i,name,i===index)).join('')}</div>
 <section class="box alive" style="margin-top:18px"><div><p class="crumb">${title}</p><h2>${question}</h2><p>${intro}</p>
 <form><label for="w19-try">Мой ответ</label><div class="answer"><input id="w19-try" inputmode="numeric" maxlength="20" autocomplete="off"><button>Проверить</button></div></form>
 <div role="status" data-msg></div><button class="quiet" data-explain>Почему так?</button>
 </div><div class="viz"><label for="w19-range">${caption} · <b></b></label>
 <input id="w19-range" type="range" min="${min}" max="${max}" value="${initial}"><div data-viz></div></div></section>
 <p class="mut noprint">Это проба на малых числах. Она не влияет на результаты задач.</p>
 <div class="line">${t?'<a class="button" href="'+url(t)+'">Применить в задаче '+number(t)+' →</a>':''}${pill('#work19/lab/'+((index+1)%labs.length),'Следующий опыт')}</div>`;
 const slider=el.querySelector('input[type=range]'),msg=el.querySelector('[data-msg]');
 slider.oninput=()=>{el.querySelector('.viz b').textContent=slider.value;el.querySelector('[data-viz]').innerHTML=draw(+slider.value);};
 slider.oninput();
 el.querySelector('form').onsubmit=e=>{
  e.preventDefault();
  const v=normalize(el.querySelector('#w19-try').value,String(answer));
  const ok=v===String(answer);
  msg.className=ok?'ok':'oops';
  msg.textContent=ok?'Верно. '+proof:v===null?'Введи целое число.':hint;
 };
 el.querySelector('[data-explain]').onclick=()=>{msg.className='note';msg.textContent=proof;};
}
function render(main,route){
 main.innerHTML='<div class="w19"></div>';
 const el=main.firstElementChild,[page,mode,part]=route;
 const t=byId.get(page);
 if(page==='lab')lab(el,/^\d+$/.test(mode)&&Number(mode)<labs.length?Number(mode):0);
 else if(page==='repeat')review(el);
 else if(t)exercise(el,t,mode==='solo'?'solo':'learn',/^[0-3]$/.test(part)?Number(part):0);
 else catalogue(el);
}
root.Profile19Workshop={entry,render};
})(globalThis);
