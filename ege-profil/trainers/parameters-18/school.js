/* Parameter school. A record represents one condition, including its first attempt.
   Free text is preserved for discussion and never used as an automatic grade. */
(function(){
'use strict';
const main=document.getElementById('school'),units=window.School18;
const key='MathExam.p18.school.v1', day=86400000;
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'})[c]);
const link=(href,text,primary=false)=>`<a class="button${primary?' main':''}" href="${href}">${text}</a>`;
const names=['x n','a _ _','_ n n','a a','x a a','n n n','x t n','x a b','_ a','n n a','x _ n','n a n','a a a','x a a n','n a n'];
const starters=[
 'Параметр — число, которое на время решения фиксируют. Например, в x + a = 8 при a = 2 ищем x и получаем 6. Поменяем a на 5 — получится x = 3. В задаче №18 подбираем все значения a с нужным свойством. Произведение равно нулю, если хотя бы один множитель равен нулю.',
 'Уравнение 2x = 6 даёт один корень. Равенство 0x = 6 невозможно. А 0x = 0 верно при каждом x. Эти три случая исчерпывают уравнение Cx = B.',
 'Модуль |x − p| — расстояние от x до p. Между двумя точками сумма расстояний до них постоянна. За любой из них каждый шаг в сторону увеличивает оба расстояния.',
 'Для x² + Bx + C = 0 число D = B² − 4C определяет количество корней. При D > 0 их два, при D = 0 один, при D < 0 нет. Для двух корней сумма равна −B, произведение равно C. Если произведение положительно, у корней одинаковый знак. Как выбрать положительный знак?',
 'При x ≠ 2 дробь (x² − 4)/(x − 2) равна x + 2. Но на прямой надо выколоть точку (2, 4). Значение 4 достигается только при запрещённом x.',
 'Проверь обратный переход. При x² = 9 получаются два числа, при x² = 0 только одно, при x² = −1 нет действительных корней.',
 'Если t — квадратный корень, то t ≥ 0. На графике параболы с аргументом t оставляем только часть справа от оси и точку на самой оси. По высоте конца и вершины видно, сколько раз её пересечёт горизонталь.',
 'Две прямые могут пересекаться в одной точке, идти параллельно или совпадать. Чтобы равенство mx + n = px + q выполнялось бесконечно часто, нужны m = p и n = q. Выколотая точка не уничтожит все остальные.',
 'Выражение t² − at равно (t − a/2)² − a²/4. Квадрат неотрицателен и принимает значение ноль при t = a/2. Проверь именно эту точку, если условие должно выполняться всегда.',
 'Когда соединяешь решения двух уравнений, одинаковые корни записывай один раз. Проверь, где корни возникли, слились или совпали с корнем другой ветви.',
 'Производная показывает наклон графика. Если на промежутке f′ > 0, функция возрастает, если f′ < 0, убывает. Например, у x³ − 3x производная 3x² − 3 меняет знак с плюса на минус при −1 и обратно при 1. Получаются максимум слева и минимум справа. Сравни высоту прямой y = a с обеими высотами.',
 'Решение системы — пара (x, y). Если y однозначно задан через x, достаточно найти разные x. Для максимума нужны две части доказательства. Сначала установи, сколько решений возможно в принципе, затем построй пример.',
 'Натуральный логарифм ln u определён при u > 0 и равен нулю при u = 1. При нулевом первом множителе второй по-прежнему должен быть определён.',
 'При |y| = g(x) нужны g(x) ≥ 0 и y = g(x) или y = −g(x). Общие концы при g(x) = 0 считаются один раз. Чтобы найти высоты касания, выдели полный квадрат и проверь положение вершины.',
 'Удобно записать решения каждого множителя в отдельной строке. Отметь, когда строка исчезает, когда в ней меняется число корней и когда две строки дают одинаковый x.'
];
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const unavailable=()=>{$('storage').textContent='Браузер не сохраняет записи. До закрытия страницы распечатай результаты.'};
let db={};
try{db=JSON.parse(localStorage.getItem(key))}catch{unavailable()}
if(!obj(db))db={};
for(const name of ['records','works'])if(!obj(db[name]))db[name]={};
// Merge only records changed by this tab. A stale draft cannot replace a finished first try.
let snapshot=JSON.parse(JSON.stringify(db.records));
function save(){
 try{
  const fresh=JSON.parse(localStorage.getItem(key));
  if(obj(fresh?.records))for(const [id,rec]of Object.entries(fresh.records)){
   if(!/^([0-9]|[1-5][0-9])$/.test(id)||!obj(rec))continue;
   const ours=db.records[id];
   if(JSON.stringify(ours)===JSON.stringify(rec))continue;
   if(JSON.stringify(ours)===JSON.stringify(snapshot[id])||(rec.done&&!ours?.done))db.records[id]=rec;
  }
  if(obj(fresh?.works))Object.assign(db.works,fresh.works);
  localStorage.setItem(key,JSON.stringify(db));
  snapshot=JSON.parse(JSON.stringify(db.records));
 }catch{unavailable()}
}
window.addEventListener('storage',e=>{
 if(e.key!==key||!e.newValue)return;
 try{
  const changed=JSON.parse(e.newValue);
  if(!obj(changed?.records))return;
  for(const [id,rec]of Object.entries(changed.records)){
   if(!/^([0-9]|[1-5][0-9])$/.test(id)||!obj(rec))continue;
   if(JSON.stringify(db.records[id])===JSON.stringify(rec))continue;
   if(!document.activeElement?.matches('input,textarea')||!obj(db.records[id])||rec.done)db.records[id]=rec;
   else if(!db.records[id].done)Object.assign(db.records[id],rec);
  }
  if(obj(changed.works))Object.assign(db.works,changed.works);
  snapshot=JSON.parse(JSON.stringify(db.records));
  if(!document.activeElement?.matches('input,textarea'))go();
 }catch{unavailable()}
});
const shuffle=list=>{
 for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 return list;
};
const list=Array.from({length:15},(_,i)=>i);
const mixed=list.flatMap(i=>[i+30,i+45]);
if(!Array.isArray(db.order)||db.order.length!==30||!mixed.every(n=>db.order.includes(n))){
 db.order=[];
 for(let round=0;round<2;round++){
  const groups=[0,5,10].map(start=>shuffle(list.slice(start,start+5).map(i=>i+30+15*round)));
  for(let i=0;i<5;i++)db.order.push(...shuffle(groups.map(g=>g[i])));
 }
 save();
}
function read(id){return obj(db.records[id])?db.records[id]:{}}
const clean=r=>!!r.done&&!r.help&&!r.errors;
const count=(start,fn)=>list.filter(i=>fn(read(start+i))).length;
const started=id=>read(id).opened;

const ready=id=>read(id).done;
const url=id=>id<15?'#learn/'+(id+1):id<30?'#try/'+(id-14):'#check/'+(db.order.indexOf(id)+1);
const title=id=>id<15?'Разбор '+(id+1):id<30?'Самостоятельная '+(id-14):'Проверка '+(db.order.indexOf(id)+1);
const when=r=>r.repeat?.done?Number(r.repeat.done)+(r.repeat.help||r.repeat.errors?1:3)*day:Number(r.done)+(r.help||r.errors?1:3)*day;
const status=(r,guided)=>!r.opened?'Не начато':!r.done?'В работе':guided?'Разбор пройден':r.help?'Ответ с помощью':r.errors?'Ответ после исправления':'Ответ верен с первой попытки';
function home(){
 const next=list.find(i=>!ready(i)||!ready(i+15));
 const id=next===undefined?null:!ready(next)?next:next+15;
 const n=count(15,r=>r.done);
 main.innerHTML=`<section class="hero"><p class="tag">№18 · Профильная математика</p><h1>Параметры с нуля</h1>
 <p>${id===null?'Ты прошёл все темы. Проверь себя на смешанных задачах и обоснуй каждую границу.':id===0?'Сегодня разберёмся, чем a отличается от x и почему два множителя иногда дают один корень.':'Следующий шаг · '+title(id)+' из 15. '+(id<15?units[id].goal:'Примени изученный приём на другом условии.')}</p>
 <div class="row">${id===null?link('#choice','Смешанная проверка →',true):link(url(id),(started(id)?'Продолжить':id<15?'Начать урок '+(id+1):'Решить самостоятельно')+' →',true)}<a href="#review">Мои записи</a></div>
 <progress value="${n}" max="15" aria-label="Самостоятельные задачи с верным ответом"></progress>
 Разборов пройдено ${count(0,r=>r.done)} из 15 · верных ответов после разбора ${n} из 15</section>
 <section><h2>Как проходить курс</h2><p>Сначала выбери первый ход и ответь на короткие вопросы. Затем запиши решение нового условия. Программа сверит ответ. Для доказательства сравни ход рассуждений с образцом и обсуди спорные места с учителем.</p>
 <p>Переходи дальше, когда можешь объяснить, откуда взялись все границы, как проверены концы и почему других случаев нет. Если помог разбор, вернись к теме через день.</p>
 <div class="row"><a href="intro.html">Вспомнить, что такое корень</a><a href="#choice">Уже решаю сам</a></div></section>
 ${['Первые шаги','Замена и ограничения','Доказательство и сложные задачи'].map((h,g)=>`<section><p class="tag">Этап ${g+1} из 3</p><h2>${h}</h2><div class="grid">${list.slice(g*5,g*5+5).map(i=>`<a class="tile" href="${url(i)}"><span class="num">${i+1}</span><span><b>${units[i].title}</b><small>${started(i+15)?'Практика · '+status(read(i+15)):status(read(i),true)}</small></span></a>`).join('')}</div></section>`).join('')}
 <section><h2>После уроков</h2><p>Сравни четыре работы, проверь выбор метода в смешанной тройке. Затем попробуй узнать знакомый приём в другой записи.</p><div class="row">${link('#pairs','Сравнить задачи')}${link('#proof','Разобрать работы')}${link('#choice','Проверка из трёх задач',true)}</div><hr>
 <p><a href="workshop.html#map">60 задач по темам</a> · <a href="workshop.html?practice=mix18">Диагностика по 40 задачам на перенос</a> · <a href="../../part-two/index.html#fipi/2027/18">Ещё 36 условий</a></p>
 <p>Если в <a href="workshop.html#alg9">задаче №12 практикума</a> уже замечаешь взаимно обратные величины, попробуй <a href="workshop.html?practice=P07">P07</a>, затем <a href="workshop.html?practice=P37">P37 со степенями</a>.</p></section>`;
}
function choice(){
 const index=db.order.findIndex(id=>!ready(id)),k=index<0?10:Math.floor(index/3);
 main.innerHTML=`<section><p class="tag">Самостоятельно · 10 троек</p><h1>Выбери метод сам</h1>
 <p>В каждой тройке по одной задаче с каждого этапа в случайном порядке. Темы скрыты. Числа и условия могут отличаться от разобранных. Запиши ход решения до проверки. Запрос помощи сохраняется.</p>
 <p>Завершено троек — ${k} из 10. Условий, которые ты ещё не открывал в этом разделе, — ${mixed.filter(id=>!started(id)).length}.</p>
 ${index<0?link('#review','Перейти к записям',true):link(url(db.order[index]),(started(db.order[index])?'Продолжить':'Начать')+' · тройка '+(k+1),true)}</section>
 ${Array.from({length:Math.min(k+1,10)},(_,i)=>`<section><h2>Тройка ${i+1}</h2><div class="row">${db.order.slice(i*3,i*3+3).map((id,j)=>link(url(id),'Условие '+(j+1)+' · '+status(read(id)))).join('')}</div></section>`).join('')}
 <section><h2>Проверить перенос приёма</h2><p>В другом практикуме нужно распознать знакомую идею в задачах с другой структурой.</p>${link('workshop.html?practice=mix18','Диагностика практикума')}</section>`;
}
function review(){
 const ids=[...list,...list.map(i=>i+15),...db.order].filter(started);
 const due=ids.filter(id=>id>=15&&ready(id)&&when(read(id))<=Date.now());
 main.innerHTML=`<section><p class="tag">Параметры · №18</p><h1>Мои результаты</h1>
 <p>Разборы — ${count(0,r=>r.done)} из 15. Уровни ученических работ найдены — ${[0,1,2,3].filter(i=>db.works[i]).length} из 4. Задачи в парах — ${[0,1,2,3,4,5].filter(i=>db.works['pair'+i]).length} из 6.</p>
 <p>Верный ответ с первой попытки без помощи после уроков — ${count(15,clean)} из 15. В смешанной проверке — ${mixed.filter(id=>clean(read(id))).length} из 30. Полноту обоснования оценивает учитель.</p>
 <p>Повтори через день после помощи или ошибки и через три дня после чистой попытки. Знакомое условие останется в истории. Для новой проверки открой следующую тройку.</p>
 ${due.length?'<h2>Пора повторить</h2><p>'+due.map(id=>link('#redo/'+id,title(id))).join(' ')+'</p>':''}
 <div class="row">${link('#route','К урокам')}${link('#choice','К проверке')}<button id="print" class="main">Печать или PDF для учителя</button></div></section>
 ${ids.map(id=>{
 const r=read(id),task=units[id%15].generate(Math.floor(id/15));
 return `<section><article><h2><a href="${url(id)}">${title(id)}</a> · ${status(r,id<15)}</h2>
 <p>${esc(task.problem)}</p><p class="small">Ошибок — ${Number(r.errors)||0}. Помощь — ${r.help?'да':'нет'}. ${id>=15&&ready(id)?'Повтор с '+new Date(when(r)).toLocaleDateString('ru-RU')+'.':''}</p>
 ${r.text?'<blockquote class="written">'+esc(r.text)+'</blockquote>':''}
 ${r.repeat?.done?'<p>Последний повтор — '+status(r.repeat)+'.</p>':''}
 ${id>=15&&r.done?link('#redo/'+id,'Повторить без образца'):''}
 ${r.done?'<p>Принятый ответ — '+esc(r.answer)+'. Отмечено при сверке — '+[0,1,2].filter(i=>r.checks?.[i]).length+' из 3.</p>':''}</article></section>`}).join('')}`;
 $('print').onclick=()=>window.print();
}
function pairError(raw,answer,format=false){
 const m=/^\(\s*([^();]+)\s*;\s*([^();]+)\s*\)$/.exec(raw.trim());
 if(!m)return 'Запиши упорядоченную пару в круглых скобках. Между значениями a и b поставь точку с запятой.';
 const wanted=answer.slice(1,-1).split(';');
 if(!m.slice(1).every(s=>/^\s*[+−-]?\s*(?:\d+(?:[.,]\d+)?|\d+\s*\/\s*\d+)\s*$/.test(s)))return 'В каждой позиции нужно одно число. Можно ввести дробь через /.';
 const invalid=m.slice(1).map(x=>parameterFormatError(x,'0','_')).find(Boolean);
 if(invalid||format)return invalid||'';
 if(sameAnswer(m[1],wanted[1],'_')&&sameAnswer(m[2],wanted[0],'_'))return 'Порядок важен. Первым запиши коэффициент a при x, вторым — свободный член b.';
 if(!sameAnswer(m[1],wanted[0],'_'))return 'Проверь коэффициент при x после умножения на знаменатель.';
 return sameAnswer(m[2],wanted[1],'_')?'':'Проверь знак и величину свободного члена после умножения на знаменатель.';
}
const formats='<details><summary>Как ввести ответ</summary><p>Число или дробь, например −1/2. Отдельные значения — {−8; 11}. Промежуток — (−8; 11]. Объединение — (−∞; −8) ∪ {11}. Для бесконечности можно набрать inf. Записывай точные числа. Букву можно опустить.</p></details>';
function renderTask(id,redo=false,after=false){
 const i=id%15,v=Math.floor(id/15),guided=v===0,u=units[i],t=u.generate(v),original=read(id);
 db.records[id]=original;
 if(redo&&(!obj(original.repeat)||original.repeat.done&&!after))original.repeat={};
 const r=redo?original.repeat:original;
 if(!r.opened){Object.assign(r,{opened:Date.now(),pos:0,help:false,errors:0,tries:0,hint:0,reverse:Math.random()<0.5});save()}
 if(!Number.isInteger(r.pos)||r.pos<0||r.pos>t.steps.length)r.pos=0;
 const step=guided?t.steps[r.pos]:null;
 const h=redo?'Повтори знакомое условие':guided?u.title:id<30?'Реши новое условие':'Тройка '+(Math.floor(db.order.indexOf(id)/3)+1)+' · задача '+(db.order.indexOf(id)%3+1);
 const heading=`<section><p class="tag">${redo?'Повтор · первая попытка сохранена':guided?'Урок '+(i+1)+' из 15':id<30?'Самостоятельная работа':'Проверка без названия темы'}</p><h1>${h}</h1>
 ${guided?'<p>'+esc(u.goal)+'</p><p class="note">'+esc(starters[i])+'</p>':''}
 <p class="problem">${esc(t.problem)}</p>
 ${!guided&&!r.done?'<p class="small">'+(r.help?'Помощь уже открывалась. Продолжи решение.':r.errors?'Попытка с исправлением.':'Запиши и обоснуй первый ход до проверки.')+'</p>':''}</section>`;
 const lines=n=>'<ol>'+t.steps.slice(0,n).map(s=>'<li>'+esc(s.why)+'</li>').join('')+'</ol>';
 const actions=redo?link('#review','К результатам',true):guided?`${link(url(i+15),ready(i+15)?'К выполненной работе':'Решить другое условие →',true)}`:id<30?
 (i<14?link(url(i+1),'Следующий урок →',true):link('#choice','В смешанную проверку',true)):
 ((db.order.indexOf(id)%3===2)?link('#choice','К итогам тройки',true):link(url(db.order[db.order.indexOf(id)+1]),'Следующее условие →',true));
 if(r.done){
  main.innerHTML=heading+`<section><p class="ok"><b>${status(r,guided)}.</b> Принят ответ ${esc(r.answer)}.</p>
  ${r.text?'<h2>Твоя запись</h2><blockquote class="written">'+esc(r.text)+'</blockquote>':''}
  <h2>Сверь обоснование</h2><p>${esc(t.first)}</p>${lines(t.steps.length)}
  <p>${esc(t.end)} <b>Ответ — ${esc(t.key)}.</b></p>
  <details><summary>Другой взгляд на задачу</summary><p>${esc(t.alt)}</p></details>
  <hr><h2>${esc(t.why)}</h2><p class="small">Самопроверка. Программа сравнила только ответ. Покажи доводы учителю.</p>
  ${['Я указал ограничения и обосновал все переходы.','Я проверил особые случаи и границы.','Я объяснил, почему подходят все найденные значения и только они.'].map((s,k)=>`<label class="check"><input type="checkbox" data-criterion="${k}" ${r.checks?.[k]?'checked':''}>${s}</label>`).join('')}
  <hr><div class="row">${actions}${link(u.link,u.ref)}${guided?'':link(url(i),'Вернуться к приёму')}</div>
  ${!guided&&(r.help||r.errors)?'<p class="note">Вернись к приёму завтра. Для проверки на новом условии выбери <a href="#choice">смешанную тройку</a>.</p>':''}</section>`;
  main.querySelectorAll('[data-criterion]').forEach(el=>el.onchange=()=>{
   if(!obj(r.checks))r.checks={};
   r.checks[el.dataset.criterion]=el.checked;save();
  });
  return;
 }
 const feedback=msg=>{$('reply').textContent=msg;$('reply').hidden=false};
 const repeat=()=>{save();renderTask(id,redo,true);const target=$('current')||main;target.focus({preventScroll:true});target.scrollIntoView?.({block:'nearest'})};
 if(guided&&!r.strategy){
  const options=[t.first,t.other];if(r.reverse)options.reverse();
  main.innerHTML=heading+`<section id="current" tabindex="-1"><h2>С чего начнёшь?</h2>
  ${options.map(s=>`<button class="pick">${esc(s)}</button>`).join('')}
  <p class="warn" id="reply" aria-live="polite" hidden></p></section>`;
  main.querySelectorAll('.pick').forEach(el=>el.onclick=()=>{
   if(el.textContent===t.first){r.strategy=true;repeat()}
   else{r.errors++;r.help=true;save();feedback(t.counter)}
  });
  return;
 }
 const current=step?'Шаг '+(r.pos+1)+' из '+t.steps.length:'Итоговый ответ';
 const prompt=step?step.q:t.pair?'Введи пару (a; b) в указанном порядке':t.count?'Сколько целых значений a?':'Запиши все подходящие значения a';
 const name=step?names[i].split(' ')[r.pos]:t.count?'n':'a';
 const showHelp=()=>guided?(step?[step.hint,step.more,step.why+' Запиши результат шага — '+step.key+'.']:[t.why,'Сравни все уже проверенные случаи с вопросом задачи. Оставь только подходящие.',t.end+' Сверь запись — '+t.key+'.']):[t.first,t.steps[0].hint,t.steps.map(s=>s.why).join(' ')+' '+t.end];
 const assist=showHelp();
 main.innerHTML=heading+(guided?`<section><h2>Что уже известно</h2><p>${esc(t.first)}</p>${r.pos?lines(r.pos):''}</section>`:'')+`
 <section id="current" tabindex="-1"><p class="tag">${current}</p>
 <form id="solve">
 ${!step?`<label for="reason">${guided?'Какой шаг особенно важен? Запиши его своими словами.':'Запиши решение. Почему выбрал этот ход? Как проверил границы и исключил остальные случаи?'}</label>
 <textarea rows="${guided?2:5}" maxlength="5000" id="reason" placeholder="Мой первый ход…">${esc(r.text)}</textarea><p class="small">Эту запись можно распечатать для учителя. Её правильность программа не оценивает.</p>`:''}
 <label for="answer">${esc(prompt)}</label>
 <input id="answer" maxlength="300" autocomplete="off" spellcheck="false" value="${esc(r.raw)}">
 ${!step&&t.pair?'<small>Два числа в круглых скобках через точку с запятой.</small>':formats}
 <p id="reply" class="warn" hidden aria-live="polite"></p>
 <div class="row"><button id="submit" class="main" type="submit">Проверить${step?' шаг':' ответ'}</button>
 ${r.hint<3?`<button type="button" id="help">${r.hint===2?'Разобрать '+(step?'шаг':'решение'):r.hint?'Ещё подсказка':'Подсказка'}</button>`:''}</div></form>
 ${r.hint?'<div class="note">'+assist.slice(0,r.hint).map(s=>'<p>'+esc(s)+'</p>').join('')+'</div>':''}
 </section>`;
 if($('reason'))$('reason').oninput=e=>{r.text=e.target.value;save()};
 $('answer').oninput=e=>{r.raw=e.target.value;save()};
 if($('help'))$('help').onclick=()=>{r.hint++;r.help=true;repeat()};
 $('solve').onsubmit=e=>{
  e.preventDefault();
  const raw=$('answer').value.trim();r.raw=raw;
  if($('reason')){
   r.text=$('reason').value.trim();save();
   if(!r.text){feedback('Запиши свой ход решения. Если пока трудно начать, открой подсказку.');$('reason').focus();return}
  }
  if(!raw){feedback('Введи ответ перед проверкой.');return}
  const syntax=!step&&t.pair?pairError(raw,t.key,true):parameterFormatError(raw,step?step.key:t.key,name);
  if(syntax){feedback(syntax);$('answer').select();return}
  const error=!step&&t.pair?pairError(raw,t.key):formatFeedback(raw,step?step.key:t.key,name);
  if(error){
   r.tries++;r.errors++;
   if(guided){
    const special=step&&sameAnswer(raw,step.trap,name);
    feedback(r.tries>1?error+' '+(step?step.more:t.why):special?step.cue:error+' '+(step?step.hint:t.why));
    r.help=true;
   }else{
    feedback(r.tries===1?'Ответ пока не принят. Проверь знак, обозначение величины и все границы. Для разбора нажми «Подсказка».':error+' '+(r.tries>2?t.why:'Проверь ответ в исходном условии.'));
    if(r.tries>1)r.help=true;
   }
   save();$('answer').select();return;
  }
  r.hint=0;r.tries=0;r.raw='';
  if(step)r.pos++;
  else{r.done=Date.now();r.answer=raw}
  repeat();
 };
}
function go(){
 const hash=location.hash.slice(1),m=/^(learn|try|check)\/(\d{1,2})$/.exec(hash);
 const active=hash==='pairs'||hash==='proof'||hash==='review'||hash==='system'?hash:hash==='choice'||m?.[1]==='check'?'choice':'route';
 document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 const again=/^redo\/(\d{2})$/.exec(hash);
 if(again&&+again[1]>=15&&+again[1]<60&&ready(+again[1]))renderTask(+again[1],true);
 else if(m&&+m[2]>0&&+m[2]<=(m[1]==='check'?30:15)){
  const n=Number(m[2])-1;
  renderTask(m[1]==='check'?db.order[n]:m[1]==='try'?n+15:n);
 }else if(hash==='choice')choice();
 else if(hash==='review')review();
 else if(hash==='system')window.School18Labs.system(main);
 else if(hash==='pairs')window.School18Pairs.render(main,db.works,save);
 else if(hash==='proof')window.School18Labs.proof(main,db.works,save);
 else home();
 main.focus({preventScroll:true});window.scrollTo(0,0);
}
window.addEventListener('hashchange',go);
go();
})();
