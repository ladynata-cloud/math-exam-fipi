(function workshop(){
'use strict';
const tasks=parameterTasks, groups=parameterGroups;
const idMap=new Map(tasks.map(t=>[t.id,t]));
const $=id=>document.getElementById(id),main=$('main');
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const math=s=>escape(s).replace(/(\|x² − [24]\| = a)/g,'<span class="power">$1</span>').replace(/([e2])\^\(([^)]+)\)/g,'<span class="power">$1<sup>$2</sup></span>');
const levels=['','Основа','Практика','Сложная'];
const idx=t=>String(tasks.indexOf(t)+1).padStart(2,'0');
const v=t=>t.id==='q6'?'|a|':t.id==='q3'?'x':'a';
const key='MathExam.p18.practice.v1.';
const memory=new Map();
function failed(){
 $('warning').hidden=false;
 $('warning').textContent='Браузер не сохранил работу на устройстве. Продолжай в этой вкладке.';
 $('save').textContent='Только до закрытия страницы';
}
function get(k){
 if(memory.has(k))return memory.get(k);
 try{return JSON.parse(localStorage.getItem(key+k));}catch{return null;}
}
function set(k,data){
 memory.set(k,data);
 try{localStorage.setItem(key+k,JSON.stringify(data));}catch{failed();}
}
function limit(n,max=10000){return Number.isInteger(n)&&n>=0&&n<=max?n:0;}
function text(s,max=512){return typeof s==='string'?s.slice(0,max):'';}
const day=86400000;
function stats(t){
 const r=get('result.'+t.id)||{};
 return {guided:limit(r.guided),exam:limit(r.exam),retry:r.retry===true,due:limit(r.due,9e15),err:limit(r.err,t.steps.length+1),mistake:text(r.mistake,350)};
}
function saveResult(t,patch){set('result.'+t.id,{...stats(t),...patch});counter();}
const due=t=>{const r=stats(t);return r.retry||r.due>0&&r.due<=Date.now();};
function status(t){
 const r=stats(t);
 if(due(t))return r.retry?'Разобрать ещё раз':'Пора повторить';
 if(r.exam)return 'Ответ без подсказок ✓';
 if(r.guided)return 'Пройдены шаги ✓';
 return get('work.'+t.id)||get('exam.'+t.id)?'Продолжить':'Начать';
}
function readDraft(t,exam){
 const r=get((exam?'exam.':'work.')+t.id)||{};
 return {i:exam?0:limit(r.i,t.steps.length-1),done:r.done===true,help:r.help===true,
  hint:limit(r.hint,2),errors:limit(r.errors),tries:limit(r.tries),value:text(r.value),note:text(r.note,6000),
  flags:Array.from({length:4},(_,i)=>r.flags?.[i]===true),checked:r.checked===true,shown:r.shown===true};
}
function link(t,exam=false){return '#'+(exam?'solo/':'')+t.id;}
function btn(href,label,primary=false){return `<a class="btn${primary?' primary':''}" href="${href}">${escape(label)}</a>`;}
function steps(t,n){return `<ol class="lines">${t.steps.slice(0,n).map(s=>`<li><div>${math(s[3])}</div></li>`).join('')}</ol>`;}
function repeatLink(t,exam){return '#redo/'+(exam?'solo/':'')+t.id;}
function card(t,review=false){
 const r=stats(t);
 return `<a class="card" href="${review?repeatLink(t,!r.retry):link(t)}"><span class="tag">${idx(t)} · ${levels[t.level]}</span>
 <h3>${math(t.title)}</h3><p class="muted">${math(t.method)}</p>
 ${review&&r.retry&&r.mistake?`<p>Вернись к шагу ${r.err||'с ответом'}. ${escape(r.mistake)}</p>`:''}
 <span class="status">${status(t)} →</span></a>`;
}
function catalog(group=''){
 main.innerHTML=`<p class="kicker">ЕГЭ профиль · №18</p><h1>Все задачи</h1>
 <p>Выбери тему или найди нужное условие. В каждой задаче можно переключиться на самостоятельную работу.</p>
 <div class="filters"><select id="group" aria-label="Раздел"><option value="">Все разделы</option>${Object.entries(groups).map(([id,name])=>`<option value="${id}" ${id===group?'selected':''}>${name}</option>`).join('')}</select>
 <select id="level" aria-label="Уровень"><option value="0">Все уровни</option>${levels.map((name,i)=>i?`<option value="${i}">${name}</option>`:'').join('')}</select>
 <input type="search" aria-label="Поиск по условию и методу" placeholder="Найти метод или условие" id="find"></div>
 <div id="found" role="status" class="muted"></div><div id="catalog" class="cards"></div>`;
 function filter(){
  const query=$('find').value.toLowerCase().trim().replace(/ё/g,'е');
  const items=tasks.filter(t=>(!$('group').value||$('group').value===t.group)&&(!+$('level').value||t.level===+$('level').value)&&
   [idx(t),t.method,t.title,t.problem,t.signal,groups[t.group]].join(' ').toLowerCase().replace(/ё/g,'е').includes(query));
  $('found').textContent=items.length?`Найдено ${items.length} из ${tasks.length}`:'Совпадений нет. Убери фильтры или сократи запрос.';
  $('catalog').innerHTML=items.map(t=>card(t)).join('');
 }
 for(const k of ['group','level','find'])$(k).oninput=filter;
 filter();
}
function review(){
 const guided=tasks.filter(t=>stats(t).guided),solo=tasks.filter(t=>stats(t).exam);
 const queue=tasks.filter(due),later=tasks.filter(t=>!due(t)&&stats(t).due).sort((a,b)=>stats(a).due-stats(b).due);
 main.innerHTML=`<p class="kicker">ЕГЭ профиль · №18</p><h1>Что повторить</h1>
 <p>С опорой пройдено ${guided.length} из ${tasks.length}. Без подсказок дан верный ответ в ${solo.length} из ${tasks.length} задач. Одна задача может попасть в обе группы.</p>
 <p class="muted">После ошибки вернись к трудному шагу. После разбора проверь себя через день, после верного самостоятельного ответа — через три дня. Письменное решение проверяется отдельно.</p>
 ${queue.length?`<div class="cards">${queue.map(t=>card(t,true)).join('')}</div>`:`<div class="result"><h2>Сейчас нет задач для повторения</h2>${btn(link(tasks.find(t=>!stats(t).exam)||tasks[0],true),'Попробовать самостоятельно',true)}</div>`}
 ${later.length?`<div class="result"><h2>Дальше по плану</h2>${later.map(t=>`<p><a href="${repeatLink(t,true)}">${new Date(stats(t).due).toLocaleDateString('ru-RU')} · ${escape(t.title)}</a></p>`).join('')}</div>`:''}`;
}
const methods=[
 ['Коэффициент может стать нулём','Отдели вырождение до деления. В оставшейся части используй дискриминант или связь между корнями.','alg1 alg2 alg3 geo3'],
 ['Нужны корни на заданном промежутке','Отметь концы и вершину. Различай «оба корня внутри» и «внутри ровно один».','alg4 sides alg11 fun6'],
 ['Ветви совпадают или исчезают','Сохрани запреты исходного выражения. Вычти уравнения и проверь, когда полученные корни совпадают.','alg5 alg6 alg8 cross'],
 ['Выражение повторяется','Введи новую букву, сразу укажи её допустимые значения. Для каждого её корня посчитай исходные x.','alg7 alg9 alg10 fun2 fun4 fun8 fun9'],
 ['Справа один параметр','Представь его уровнем. Ищи касания, концы области определения и горизонтальные участки.','start fold cubic fun1 fun11'],
 ['Есть модуль или расстояние','Найди точки излома. На каждом участке проверь границы и наклон прямой.','abs1 abs2 abs3 geo1 length'],
 ['Есть корень или сумма корней','Перед квадратом сравни знаки. Попробуй сопряжённое выражение, замену или оценку с условием равенства.','abs4 abs5 abs6 abs8 abs9 abs11 geo9'],
 ['Система задаёт фигуры','Проверь симметрию, особые случаи и расстояния. Касание прямой может лежать вне нужного отрезка.','geo2 geo4 geo5 geo6 geo7 geo8 geo10 geo11'],
 ['«При любом» или «хотя бы при одном»','Сначала определи, нужен ли весь диапазон значений или достаточно одной общей точки. Проверь достижимость границ.','q1 q2 q3 q9 q10 fun3 fun5 fun7'],
 ['Неравенства и множества решений','Сравни множества на прямой или в плоскости (x, a). Для равносильности проверь оба включения.','q4 q5 q7 q8'],
 ['Нужны целые решения','Отметь целые точки и следи, в какой момент каждая входит в множество и когда покидает его.','abs7 abs10 q6 fun10']
];
function atlas(){
 main.innerHTML=`<p class="kicker">ЕГЭ профиль · №18</p><h1>Как выбрать метод</h1>
 <p>Что бросается в глаза в условии? Раскрой подходящую строку и попробуй применить приём.</p>
 <div class="methods">${methods.map(([name,idea,ids])=>`<details class="paper"><summary>${escape(name)}</summary><p>${escape(idea)}</p>${ids.split(' ').map(id=>{
 const t=idMap.get(id);return `<div class="row"><p><strong>${math(t.method)}</strong><br>${math(t.signal)}</p>${btn(link(t),`Задача ${idx(t)} →`)}</div>`;
 }).join('')}</details>`).join('')}</div>`;
}
function axis(t){
 // Показываем ответ схематически. Равные отступы оставляют место даже для близких дробей.
 const pieces=t.answer.replace(/\s/g,'').split('∪');
 const ranges=[];
 for(const p of pieces){
  if(/^[(\[]/.test(p)){
   const [lo,hi]=p.slice(1,-1).split(';');
   ranges.push([lo,hi,p.startsWith('['),p.endsWith(']')]);
  }else for (const x of p.replace(/[{}]/g,'').split(';'))ranges.push([x,x,true,true]);
 }
 const number=x=>{const [a,b]=x.replace(/−/g,'-').split('/');return Number(a)/Number(b||1);};
 const ticks=[...new Set(ranges.flatMap(r=>r.slice(0,2)))].filter(x=>!x.includes('∞')).sort((a,b)=>number(a)-number(b));
 const point=x=>x==='-∞'||x==='−∞'?14:x.includes('∞')?340:355*(1+ticks.indexOf(x))/(ticks.length+1);
 let body='<path d="M6 21H349l-7 -5m7 5-7 5" stroke="#67818a" stroke-width="1.6" fill="none"/>';
 const dots=new Map();
 for (const [a,b,l,r] of ranges){
  if(a!==b)body+=`<path d="M${point(a)} 21H${point(b)}" stroke="#007567" stroke-width="5"/>`;
  if(!a.includes('∞'))dots.set(a,l);
  if(!b.includes('∞'))dots.set(b,r);
  if(a.includes('∞'))body+='<path d="M21 14L12 21L21 28" stroke="#007567" stroke-width="3" fill="none"/>';
  if(b.includes('∞'))body+='<path d="M333 14L342 21L333 28" stroke="#007567" stroke-width="3" fill="none"/>';
 }
 for(const [x,filled] of dots){
  body+=`<circle cx="${point(x)}" cy="21" r="5.3" fill="${filled?'#007567':'white'}" stroke="#007567" stroke-width="2.5"/><text x="${point(x)}" y="47" font-size="15" fill="#132f46" text-anchor="middle">${escape(x)}</text>`;
 }
 return `<figure style="margin:16px 0 0"><svg role="img" aria-label="Множество значений ${v(t)}. ${escape(t.answer)}" viewBox="0 0 355 54" style="display:block;width:100%;max-width:530px">${body}</svg><figcaption class="muted">Схема без масштаба. Закрашенная точка входит в ответ, пустая исключается.</figcaption></figure>`;
}
function exercise(t,exam,repeat){
 const key=(exam?'exam.':'work.')+t.id;
 let d=readDraft(t,exam);
 const save=()=>set(key,d);
 if(repeat&&d.done){d={...d,i:0,checked:false,shown:false,errors:0,tries:0,value:'',done:false,help:false,hint:0,flags:[],note:''};save();}
 const seq=tasks.indexOf(t),ts=t.steps;
 const other=tasks.find((u,i)=>i>seq&&u.group===t.group)||tasks.find(u=>u.group===t.group&&u!==t);
 function title(){
  return `<div class="row topic"><div><div class="kicker">ЕГЭ профиль · №18 · ${idx(t)} / ${tasks.length}</div>
   <h1>${exam?'Самостоятельная работа':math(t.title)}</h1></div>
   <div class="actions">${btn(link(t,!exam),exam?'Разобрать по шагам':'Решить самостоятельно')}
   ${!exam&&['start','fold','cubic','geo2','geo5','geo8','length'].includes(t.id)?'<a class="btn" href="#plot" id="see">К графику ↓</a>':''}</div></div>`;
 }
 function note(){
  return `<label for="note"><strong>Моё обоснование</strong></label>
  <textarea id="note" maxlength="6000" placeholder="Можно писать здесь или в тетради.">${escape(d.note)}</textarea>`;
 }
 function noteEvents(){if($('note'))$('note').oninput=()=>{d.note=$('note').value;save();};}
 function wrap(){
  main.innerHTML=title()+`<div class="split"><div class="paper"><div class="question"><p class="condition">${math(t.problem)}</p></div><div id="step"></div></div>
   <aside class="side" aria-label="Материалы задачи">${exam?note()+`<p class="muted">Сначала запиши решение. Программа проверит только итоговый ответ. После этого сравни обоснование с образцом.</p>`:
   `<div id="plot" tabindex="-1"></div>
   <details id="why"><summary>Как выбрать метод</summary><h3>${math(t.method)}</h3><p>${math(t.signal)}</p></details>
   <details id="history"><summary>Уже доказано</summary><div id="past"></div></details>
   <details><summary>Черновик</summary>${note()}</details>`}</aside></div><div class="actions" id="move">
   ${seq?btn(link(tasks[seq-1],exam),'← Назад'):''}
   ${btn('#map'+(exam?'':'/'+t.group),exam?'Все задачи':groups[t.group])}
   ${seq<tasks.length-1?btn(link(tasks[seq+1],exam),'Следующая →'):''}</div>`;
  if(!exam){
   const graph=mountPlot($('plot'),t.id);
   if($('see'))$('see').onclick=e=>{e.preventDefault();$('plot').focus();$('plot').scrollIntoView({block:'center'});};
   $('why').open=!graph;
   $('history').open=!graph||d.i>0;
  }
  noteEvents();
  renderStep();
 }
 function expected(s){
  return (t.id==='q6'&&(exam||d.i===ts.length-1)?'|a| ∈ ':'')+s[1];
 }
 function renderStep(){
  if(d.done){finish();return;}
  const s=exam?[t.id==='q6'?'Запиши подходящие значения |a| или полное множество значений a.':`Введи все подходящие значения ${v(t)}.`,t.answer]:ts[d.i];
  const pick=s.length===7;
  if(!exam){
   $('history').hidden=d.i===0;
   $('past').innerHTML=steps(t,d.i);
  }
  const prompt=exam?'Ответ без подсказок':`Шаг ${d.i+1} из ${ts.length}`;
  const keyboard='−/;()[]{}∞∪'.split('').map(k=>`<button type="button" data-k="${k}">${k}</button>`).join('');
  const pickOrder=[[1,4,6],[4,6,1],[6,1,4],[4,1,6],[1,6,4],[6,4,1]][(seq*7+d.i*5+3)%6];
  $('step').innerHTML=`<div class="meta"><span class="tag">${prompt}</span>${exam?'':`<span>· ${levels[t.level]}</span>`}</div>
  <div class="progress">${(exam?[s]:ts).map((_,i)=>`<i class="${i<d.i?'past':i===d.i?'now':''}"></i>`).join('')}</div>
  ${!exam&&d.i?`<p class="muted">${math(ts[d.i-1][3])}</p>`:''}
  <h2 id="question">${math(s[0])}</h2>
  <div id="answerbox"></div><div id="feedback" class="notice" role="status"></div><div class="actions" id="help"></div>`;
  if(d.checked||d.shown){if(exam){d.checked=false;d.shown=false;}else{ack(s,d.shown);return;}}
  const box=$('answerbox');
  if(pick){
   box.innerHTML=`<div class="choices">${pickOrder.map(i=>`<button type="button" data-choice="${i}">${math(s[i])}</button>`).join('')}</div>`;
   box.querySelectorAll('button').forEach(b=>b.onclick=()=>submit(s[+b.dataset.choice],b));
  }else{
   box.innerHTML=`<form id="entry"><input id="answer" type="text" aria-labelledby="question" autocomplete="off" maxlength="512" spellcheck="false" placeholder="Твой ответ" value="${escape(d.value)}">
    <div class="keypad" aria-label="Символы для записи ответа">${keyboard}</div>
    <details><summary class="muted">Как записать ответ</summary><p class="muted">Дробь можно ввести как 1/2 или 0,5. Для отдельных чисел используй {−2;1}, для промежутка (−∞;3]. Объединение обозначай ∪ или U. Можно писать 1 &lt; a ≤ 3. Вычисли выражение до ввода.</p></details>
    <div class="actions"><button class="primary" type="submit">Проверить${exam?' ответ':''}</button>${exam?'':'<button type="button" class="flat" id="hint">Подсказка</button>'}</div></form>`;
   const input=$('answer');
   input.oninput=()=>{d.value=input.value;save();};
   $('entry').onsubmit=e=>{e.preventDefault();submit(input.value);};
   box.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{
    input.focus();input.setRangeText(b.dataset.k,input.selectionStart,input.selectionEnd,'end');input.oninput();
   });
  }
  const say=(heading,message)=>{
   $('feedback').innerHTML=`<strong>${escape(heading)}</strong>${math(message)}`;
  };
  function aids(){
   if(exam)return;
   $('help').innerHTML=(pick?'<button id="hint" class="flat">Подсказка</button>':'')+
    (d.hint||d.tries>=2?'<button id="show">Разобрать этот шаг</button>':'');
   $('hint').onclick=()=>{d.help=true;d.hint=1;save();say('С чего начать',s[2]);aids();};
   if($('show'))$('show').onclick=()=>{d.help=true;d.shown=true;save();ack(s,true);};
  }
  if(!exam&&d.hint)say('С чего начать',s[2]);
  aids();
  function submit(raw,b){
   if(d.checked||d.shown||d.done)return;
   if(!raw.trim()){say('Ответ пока пуст','Введи число или множество.');return;}
   const final=exam||d.i===ts.length-1;
   const wrongVariable=final&&
    (v(t)==='x'?/[aytbkа]/i:v(t)==='|a|'?/[xytkх]/i:/[xytbkх]/i).test(raw.replace(/infinity|inf|бесконечность/gi,''));
   const expanded=final&&t.id==='q6'&&sameAnswer(raw,'{-4} ∪ [-7/2;-3) ∪ (-3;-5/2) ∪ (5/2;3) ∪ (3;7/2] ∪ {4}');
   if(pick?raw===s[1]:!wrongVariable&&(sameAnswer(raw,expected(s))||expanded)){
    d.checked=true;
    if(exam)complete();else{save();ack(s,false);}
    return;
   }
   d.errors++;d.tries++;
   if(b){b.classList.add('bad');b.setAttribute('aria-invalid','true');}
   const typical=!exam&&(pick?raw===s[4]:sameAnswer(raw,s[4]));
   const message=wrongVariable?'Проверь обозначение. Нужны значения '+v(t)+'. Можно записать ответ без буквы.':exam?'Проверь, все ли случаи рассмотрены. Подставь граничные значения и снова посчитай решения.':
    typical?s[5]:pick?s[2]:formatFeedback(raw,expected(s));
   const issue=exam?'Перепроверь итоговое множество и границы.':s[0];
   saveResult(t,{retry:true,err:exam?0:d.i+1,mistake:issue});
   save();
   say('Попробуй ещё раз',message);
   if(!exam&&d.tries>=2&&!typical&&!pick)$('feedback').innerHTML+=`<br>${math(s[2])}`;
   if(!pick)$('answer').select();
   aids();
  }
 }
 function ack(s,shown){
  $('answerbox').innerHTML='';
  $('feedback').className='notice'+(shown?'':' ok');
  $('feedback').innerHTML=`<strong>${shown?'Разбор шага':'Верно'} · ${math(s[1])}</strong>${math(s[3])}`;
  $('help').innerHTML=`<button class="primary" id="next">${d.i===ts.length-1?'Собрать решение':'Следующий шаг →'}</button>`;
  $('next').focus({preventScroll:true});
  $('next').onclick=()=>{
   if(d.i===ts.length-1){complete();return;}
   d.i++;d.checked=false;d.shown=false;d.hint=0;d.tries=0;d.value='';save();renderStep();
   if($('step').getBoundingClientRect().top<0)$('step').scrollIntoView({block:'start'});
  };
 }
 function complete(){
  const r=stats(t);
  d.done=true;
  save();
  saveResult(t,{guided:r.guided+Number(!exam),exam:r.exam+Number(exam),retry:false,due:Date.now()+(exam?3:1)*day,err:0,mistake:''});
  finish();
 }
 function finish(){
  const after=tasks[seq+1];
  const fresh=tasks.find(u=>u.group===t.group&&u!==t&&!stats(u).exam&&!stats(u).guided&&!get('work.'+u.id))||other;
  const checks=['Я указал ограничения и особые значения.','Я доказал, почему других случаев нет.','Я отдельно проверил границы и совпадения.','Мой ответ соответствует вопросу задачи.'];
  main.innerHTML=`<div class="article"><p class="kicker">Задача ${idx(t)} · ${exam?'Итоговый ответ верен':'Разбор завершён'}</p>
   <h1>${math(t.title)}</h1><p class="condition">${math(t.problem)}</p>
   <div class="notice ok"><strong>${v(t)} ${/[({[∪]/.test(t.answer)?'∈':'='} ${math(t.answer)}</strong>${exam?(d.errors?'Ответ исправлен после проверки.':'Ответ принят с первой попытки.'):(d.help?'Часть шагов пройдена с подсказками.':'Все шаги пройдены.')} ${d.errors?`Ошибочных попыток — ${d.errors}.`:''}</div>
   ${axis(t)}<section class="result">${d.note?`<h2>Моя запись</h2><p class="pre">${escape(d.note)}</p>`:''}
    <h2>Образец решения</h2>${steps(t,ts.length)}
    <div class="box"><h3>Другой ход или проверка</h3><p>${math(t.alt)}</p></div>
    <div class="box"><h3>Сверь своё обоснование</h3><p class="muted">Автоматически проверены только ответы. Отметь, что есть в твоей записи.</p>
     ${checks.map((s,i)=>`<label><input type="checkbox" data-flag="${i}" ${d.flags[i]?'checked':''}>${s}</label>`).join('')}
     <p id="proof" class="muted" role="status"></p></div></section>
    <div class="actions">${fresh?btn(repeatLink(fresh,true),'Другая задача без подсказок',true):''}
    ${after?btn(link(after,exam),'Следующая →'):btn('#review','Повторить')}
    <button id="again">Пройти заново</button>${btn('#map','Все задачи')}</div></div>`;
  const count=()=>{$('proof').textContent=`Самопроверка · отмечено ${d.flags.filter(Boolean).length} из 4. Повторение появится в разделе «Повторить».`;};
  count();
  main.querySelectorAll('[data-flag]').forEach(b=>b.onchange=()=>{d.flags[+b.dataset.flag]=b.checked;save();count();});
  $('again').onclick=()=>{
   d={...readDraft(t,exam),i:0,checked:false,shown:false,errors:0,tries:0,value:'',done:false,help:false,hint:0,flags:[],note:''};
   save();wrap();window.scrollTo(0,0);
  };
  window.scrollTo(0,0);
 }
 wrap();
}
function counter(){
 const total=tasks.filter(due).length;
 $('review').textContent='Повторить'+(total?' ('+total+')':'');
}
function render(){
 const path=location.hash.slice(1).split('/');
 const repeat=path[0]==='redo';
 if(repeat)path.shift();
 const name=path[0];
 const t=idMap.get(name==='solo'?path[1]:name)||idMap.get('start');
 document.querySelectorAll('nav a').forEach(el=>el.removeAttribute('aria-current'));
 const screen=['map','methods','review'].includes(name)?name:'practice';
 $(screen).setAttribute('aria-current','page');
 if(screen==='practice'){
  const url=link(t,name==='solo');
  set('last',url);
  if(repeat)history.replaceState(null,'',url);
  exercise(t,name==='solo',repeat);
 }else if(screen==='map')catalog(path[1]);
 else if(screen==='review')review();
 else atlas();
 const last=get('last');
 $('practice').href=typeof last==='string'&&/^#(?:solo\/)?[a-z0-9]+$/.test(last)?last:'#start';
 counter();
 document.title=(main.querySelector('h1')?.textContent||'Параметры')+' · ЕГЭ №18 · MathExam';
 window.scrollTo(0,0);
}
$('print').onclick=()=>window.print();
window.addEventListener('hashchange',render);
window.addEventListener('storage',e=>{if(!e.key||e.key.startsWith(key))memory.clear();});
if(!location.hash&&typeof get('last')==='string'&&/^#(?:solo\/)?[a-z0-9]+$/.test(get('last')))history.replaceState(null,'',get('last'));
render();
})();
