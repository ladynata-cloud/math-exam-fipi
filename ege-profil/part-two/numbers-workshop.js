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
function methods(t){
 const aliases={
  'Включения и исключения':'Включение и исключение','Крайние элементы':'Крайний элемент',
  'Перебор случаев':'Разбор случаев','Разбиение на случаи':'Разбор случаев',
  'Простые множители':'Разложение на простые множители','НОК':'НОД и НОК',
  'Построение примера':'Конструкция','Сравнения по модулю':'Остатки'
 };
 const related={
  A6:['НОД и НОК'],C6:['НОД и НОК'],C3:['Разложение на множители'],C4:['Разложение на множители'],C5:['Разложение на множители'],
  A4:['Остатки'],A5:['Остатки'],B2:['Остатки'],B3:['Остатки'],G8:['Остатки'],
  F1:['Локальная замена'],J1:['Локальная замена'],E2:['Чётность'],D3:['Арифметическая прогрессия'],G2:['Случай равенства']
 };
 return [...new Set([...t.methods.map(m=>aliases[m]||m),...(related[t.id]||[])])];
}
// One selector supports both a family and a precise mathematical technique.
const methodGroups=[
 ['Делимость и множители','Алгоритм Евклида|Взаимная простота|Делимость|НОД и НОК|Парность множителей|Перебор делителей|Перестановка показателей|Подсчёт множителей|Показатели степеней|Признаки делимости|Разложение на простые множители|Факториал|Число делителей'],
 ['Остатки и чётность','Остатки|Остатки квадратов|Подсчёт по классам|Подсчёт по периодам|Система сравнений|Совместимость остатков|Циклы степеней|Чётность'],
 ['Запись числа и дроби','Десятичная запись|Единичные дроби|Несократимая дробь|Переносы|Разрядная запись|Рациональные приближения|Сокращение дробей|Сравнение дробей|Сумма цифр'],
 ['Целые решения','Выделение произведения|Вычитание сумм|Линейная комбинация|Линейное диофантово уравнение|Метод спуска|Параметризация|Представимость суммы|Разложение на множители|Разность квадратов|Система уравнений|Соседние квадраты|Теорема Виета'],
 ['Оценки и достижимость','Выравнивание|Двойное неравенство|Двусторонняя оценка|Конструкция|Крайний элемент|Локальная замена|Монотонность|Оценка и пример|Система неравенств|Случай равенства|Упорядочивание|Целочисленные границы'],
 ['Группы и ограничения','Вынужденный выбор|Группировка|Перекрывающиеся группы|Пересечение промежутков|Промежутки|Разбиение на группы|Разбиение на пары|Разбиение на промежутки|Разбиение на цепочки|Сжатие промежутков'],
 ['Комбинаторика и перебор','Включение и исключение|Графы|Двойной подсчёт|Комбинаторная конструкция|Перестановки с повторениями|Подсчёт без повторений|Подсчёт вариантов|Подсчёт дополнения|Полный перебор|Правило произведения|Принцип Дирихле|Разбор случаев|Сочетания'],
 ['Игры и преобразования','Выигрышная стратегия|Инвариант произведения|Инвариант суммы|Обратный ход|Полуинвариант|Раскраска|Симметрия'],
 ['Последовательности и суммы','Арифметическая прогрессия|Геометрическая прогрессия|Математическая индукция|Рекурсия|Суммы соседей|Телескопическая сумма'],
 ['Средние и доли','Взвешенное среднее|Доли и проценты|Округление|Сравнение долей|Среднее арифметическое|Суммы и средние']
].map(([title,list])=>[title,list.split('|')]);
const methodNames=new Set(tasks.flatMap(methods));
const familyOf=new Map(methodGroups.flatMap(([title,list])=>list.map(m=>[m,title])));
if([...methodNames].some(m=>!familyOf.has(m)))methodGroups.push(['Другие приёмы',[...methodNames].filter(m=>!familyOf.has(m))]);
function filterOptions(){
 const options=methodGroups.map(([name,list])=>[name,list.filter(m=>methodNames.has(m))]).filter(([,list])=>list.length);
 return '<optgroup label="Направления">'+options.map(([name])=>'<option value="family:'+esc(name)+'">'+esc(name)+'</option>').join('')+'</optgroup>'+
  options.map(([name,list])=>'<optgroup label="'+esc(name)+'">'+list.map(m=>'<option>'+esc(m)+'</option>').join('')+'</optgroup>').join('');
}
const pairs=[
 ['D3','G2','Карточки двух цветов. Где разрешены совпадения между цветами? Как это меняет построение примера?'],
 ['E1','E7','Записи объединяются попарно. В одной задаче метки складываются, в другой перемножаются. Как подобрать метку?'],
 ['C4','C5','Оба равенства сводятся к произведению. Как меняются ограничения на знаки и порядок множителей?'],
 ['A6','C6','Общий делитель делит постоянную. Как узнать, какие из её делителей действительно получаются?'],
 ['E3','E6','При подсчёте по предыдущим шагам объясни, почему два случая не дают один и тот же результат.'],
 ['F1','D6','Одна локальная замена улучшает результат. Когда нужно выравнивать группы, а когда менять состав слагаемых?'],
 ['D5','D1','Разные размеры заставляют упорядочить группы. Какие ограничения задают первый размер и шаг?'],
 ['F4','F7','Сравни два подсчёта пар. Где нужен пример, чтобы показать достижимость границы?'],
 ['G7','I1','Как превратить сравнение дробей в целочисленную оценку? Проверь, когда возможно равенство.'],
 ['B7','F3','Участки перекрываются. Какие ограничения теряются при разбиении на непересекающиеся группы?'],
 ['E4','J1','Что меняется при каждом ходе? Как показать, что процесс не может продолжаться бесконечно?'],
 ['A3','C5','Откуда берутся множители в формуле числа делителей? Какие показатели доступны у полного квадрата?']
];
function compareMethods(t){
 const pair=pairs.find(([a,b])=>a===t.id||b===t.id);
 const other=pair?byId.get(pair[0]===t.id?pair[1]:pair[0]):tasks.find(u=>u!==t&&methods(u).some(x=>methods(t).includes(x)&&x!=='Оценка и пример'));
 if(!other)return '';
 const shared=methods(t).find(x=>methods(other).includes(x)&&x!=='Оценка и пример');
 const idea=pair?pair[2]:'Почему приём «'+shared+'» работает в разных условиях? Сначала выпиши, какие ограничения изменились.';
 return '<details class="contrast noprint"><summary>Сравнить два способа рассуждения</summary><p>'+esc(idea)+'</p><a href="'+url(other,'solo')+'">Попробовать №'+number(other)+' без подсказок →</a></details>';
}
function transferButton(){
 return typeof root.MathTransfer?.open==='function'?'<button type="button" class="transfer19 noprint" data-transfer>Новые задачи · выбери метод сам →</button>':'';
}
function bindTransfer(el,t){
 const btn=el.querySelector('[data-transfer]');
 if(btn)btn.onclick=()=>t?root.MathTransfer.open(19,t.id):root.MathTransfer.open(19);
}
const designs={D5:'Разложить карточки',F4:'Заполнить таблицу',E7:'Распределить множители'};
const constructed=t=>read('constructed.'+t.id)===true;
root.addEventListener?.('math-constructed',e=>{
 const t=byId.get(e.detail?.id);
 if(!t||!designs[t.id])return;
 write('constructed.'+t.id,true);
 const node=document.querySelector('.w19 [data-built="'+t.id+'"]');
 if(node)node.textContent='Пример проверен. Почему улучшить границу нельзя?';
});
const checkpointCount=(t,i,r)=>r.solved&&normalize(r.answer,item(t,i).answer)===item(t,i).answer&&(r.draft.trim()||r.paper)&&checks(t,i).every((_,idx)=>r.checks[idx])?1:0;
const waitPeriod=3*86400000;
const againKey='late';
function repeatLink(t){
 return url(t,progress(t).delayed?'recall':'solo',3);
}
// Preserve earlier drafts without scoring answers to a changed question.
const revised=new Set('A1.1 A2.1 B1.0 B4.0 B5.0 C2.0 D3.0 D6.0 E1.0 E3.0 F2.1 F4.0 G1.1 G2.1 G8.0 H2.1 I3.1'.split(' '));
const keyFor=(t,i)=>t.id+'.'+i+(revised.has(t.id+'.'+i)?'.v2':'');
function record(t,i){
 const a=read(keyFor(t,i));
 const count=i===againKey?0:stages(t,i).length;
 return {step:Number.isInteger(a?.step)&&a.step>=0&&a.step<=count?a.step:0,
  answer:typeof a?.answer==='string'?a.answer.slice(0,100):'', draft:typeof a?.draft==='string'?a.draft.slice(0,6000):'',
  value:typeof a?.value==='string'?a.value.slice(0,100):'',help:!!a?.help, seen:!!a?.seen, miss:!!a?.miss,solved:['solo','guide','retry'].includes(a?.solved)?a.solved:'',
  teacher:Number.isFinite(a?.teacher)?a.teacher:0,paper:a?.paper===true,
  rubric:2,checks:a?.rubric===2&&Array.isArray(a?.checks)?a.checks.slice(0,3).map(Boolean):[], stamp:Number.isFinite(a?.stamp)?a.stamp:0};
}
const save=(t,i,r)=>write(keyFor(t,i),r);
function progress(t){
 const all=[0,1,2,3].map(i=>record(t,i)),main=all.slice(0,3),n=main.filter(a=>a.solved).length;
 const began=all.some(a=>a.step||a.help||a.solved||a.answer||a.value||a.draft||a.miss);
 const at=Math.max(...main.map(a=>a.stamp))+waitPeriod,late=record(t,againKey);
 const delayed=n===3&&Date.now()>=at;
 const due=delayed&&!late.solved;
 const reviewed=main.reduce((s,r,i)=>s+checkpointCount(t,i,r),0);
 const pending=main.findIndex((r,i)=>r.solved&&!checkpointCount(t,i,r));
 return {n,began,due,pending,teacher:main.filter(a=>a.teacher).length,delayed,late:late.solved,reviewed,example:constructed(t),repeat:!!all[3].solved||!!late.solved,retry:main.filter(a=>a.solved==='retry').length,solo:main.filter(a=>a.solved==='solo').length,
  next:n===3?3:main.findIndex(a=>!a.solved)};
}
function choose(pool){
 const fresh=[],open=[];
 for(const t of pool){const p=progress(t);if(!p.began)fresh.push(t);if(p.n<3)open.push(t);}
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
 const next=recent&&Number.isInteger(last.i)&&last.i>=0&&last.i<=3?url(recent,last.mode==='learn'?'learn':last.mode==='recall'?'recall':'solo',last.i):'';
 el.innerHTML=`<div class="path">${basics}<a href="#work19/lab/0">Как найти первый ход →</a></div>
 <section class="hero"><div><small>ЕГЭ · ПРОФИЛЬ · №19</small><h1>От догадки к доказательству</h1>
 <p>${tasks.length} задач по три пункта. Для каждой есть новая задача на ту же идею.</p></div>
 <div><a class="button" data-draw href="#work19">Задача без подсказок →</a></div></section>
 ${transferButton()}
 <div class="line">${next?pill(next,'Продолжить №'+number(recent)):pill('#work19/lab/0','Попробовать на малых числах')}
 ${pill('#work19/repeat','Повторение'+(due?' · пора решить '+due:''))}<button class="chip" data-sheet>Печать подборки</button></div>
 <p class="tagline noprint">Верные ответы по пунктам · ${finished} из ${tasks.length*3} &nbsp; Самостоятельно · ${solo} &nbsp; После исправления · ${sum('retry')} &nbsp; С опорой · ${finished-solo-sum('retry')}<br>Проверены построения · ${sum('example')} из 3 &nbsp; Самопроверка доводов · ${sum('reviewed')} из ${tasks.length*3}<br>Повторение · ${sum('repeat')} из ${tasks.length} &nbsp; Через три дня · ${[...info.values()].filter(r=>r.late).length}</p>
 <div class="tools"><label>Сюжет или метод<input type="search" maxlength="100" placeholder="Например, НОД, сумма цифр, среднее" value="${esc(filters.search)}"></label>
 <label>Метод<select data-method-filter><option value="">Все приёмы</option>${filterOptions()}</select></label>
 <label>Сложность<select data-level>${levels.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')}</select></label>
 <label>Моя работа<select data-status><option value="all">Все задачи</option><option value="fresh">Ещё не начинал</option><option value="started">В процессе</option><option value="help">Была помощь</option><option value="ok">Три ответа готовы</option><option value="proof">Осталось сверить доводы</option><option value="model">Есть модель</option></select></label></div>
 <div class="line"><strong data-count role="status"></strong><button class="chip" data-clear>Все темы</button><button class="chip" data-open>Раскрыть темы</button></div>
 <details class="contrast noprint"><summary>Сравнение методов · похожие условия</summary>
 ${pairs.map(([a,b,idea])=>'<div class="pair"><p>'+esc(idea)+'</p><div class="line">'+[a,b].map(id=>byId.get(id)).filter(Boolean).map(t=>pill(url(t,'solo'),'№'+number(t)+' · '+esc(t.title))).join('')+'</div></div>').join('')}</details>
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
   const include={all:true,fresh:!r.began,started:r.began&&r.n!==3,ok:r.n===3,proof:r.n>r.reviewed,model:!!designs[t.id],help:[0,1,2].some(i=>record(t,i).help)};
   const label=norm([number(t),t.title,t.signal,t.intro,...t.parts.map(p=>p.q),...t.methods,...methods(t),t.id,...groups[group(t)]].join(' '));
   return (!method.value||methods(t).some(m=>m===method.value||'family:'+familyOf.get(m)===method.value))&&include[status.value]&&(!+level.value||t.level===+level.value)&&words.every(w=>label.includes(w));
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
    const r=info.get(t.id),part=status.value==='model'?2:status.value==='proof'?r.pending:r.n===3?0:r.next;
    return `<div class="row"><a href="${url(t,'learn',part)}">№${number(t)} · ${esc(t.title)}<small>${levels[t.level]} · ответы ${r.n}/3 · сверка ${r.reviewed}/3${r.teacher?" · с учителем "+r.teacher+"/3":""}</small></a><div class="line">${pill(url(t,'learn',part),'По шагам')}${pill(url(t,'solo',part),'Самостоятельно')}</div></div>`;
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
 bindTransfer(el);print.onclick=()=>root.print();apply();
}
function review(el){
 const info=tasks.map(t=>({t,...progress(t)})).sort((a,b)=>Number(b.due)-Number(a.due)||Number(a.repeat)-Number(b.repeat)||b.n-a.n);
 el.innerHTML=`<div class="path">${back}</div><h1>Узнаешь идею через три дня?</h1>
 <p class="noprint">Через три дня после трёх верных ответов условие вернётся с чистым полем, даже если ты уже решал его сразу. Первая запись сохранится.</p>
 ${transferButton()}
 <div class="line"><button data-print>Распечатать для повторения</button></div>
 <div class="decks">${info.map(({t,due,n,repeat,late})=>'<a class="box" style="margin:0" href="'+repeatLink(t)+'">Задача '+number(t)+' · '+(due?'пора повторить без прежнего ответа':repeat?(late?'через три дня · ':'сразу · ')+({solo:'самостоятельно',guide:'с опорой',retry:'после исправления'})[late||record(t,3).solved]:n===3?'можно повторить':'новое условие')+'</a>').join('')}</div>
 <div class="print-only">${info.map(({t})=>printQuestion(t,3)).join('')}</div>`;
 bindTransfer(el);el.querySelector('[data-print]').onclick=()=>root.print();
}
function normalize(raw,answer){
 const s=raw.trim().replace(/^[−–]/,'-').toLowerCase();
 if(answer==='да'||answer==='нет')return ['да','нет'].includes(s)?s:null;
 if(!/^[+-]?\d+$/.test(s))return null;
 return String(BigInt(s));
}
// The task type is a mathematical obligation for this part, independent of its wording.
// + / - : existence / impossibility, m : extremum, c : count, x : exact value.
const kinds={
 A1:'++mm',A2:'--cc',A3:'+-mm',A4:'-+cm',A5:'x-cm',A6:'x-cc',A7:'x-cm',
 B1:'--cc',B2:'+-cc',B3:'+-cm',B4:'++cc',B5:'++mm',B6:'+ccc',B7:'mmcc',
 C1:'-cmm',C2:'--cm',C3:'-cmc',C4:'+cmm',C5:'+cmm',C6:'+mcc',C7:'xmxc',
 D1:'+mmm',D2:'-mmm',D3:'--mm',D4:'+-mm',D5:'+-mm',D6:'--mm',D7:'m-cx',
 E1:'++cm',E2:'+-mm',E3:'--cm',E4:'-+mc',E5:'-+c-',E6:'cccc',E7:'x-mm',
 F1:'+mmm',F2:'++mm',F3:'-+mm',F4:'--mm',F5:'+-cc',F6:'+-cc',F7:'++mm',
 G1:'--mm',G2:'++mm',G3:'+-mm',G4:'-mmm',G5:'+ccc',G6:'+cmc',G7:'x-mm',G8:'--cc',
 H1:'+-mx',H2:'++mm',H3:'-+mm',H4:'-mmm',I1:'+cmm',I2:'-mcm',I3:'++cc',I4:'-mcc',
 J1:'-+cm',J2:'x-cx',J3:'xxcx',J4:'+-mm',K1:'+cmm',K2:'c+cm',K3:'+mmm',K4:'xmmm'
};
const duties={
 '+':['Какой пример или общий довод устанавливает возможность?','Где я проверил все требования из условия?'],
 '-':['Почему мой довод охватывает все допустимые варианты?','Какое обязательное условие нарушается в каждом случае?'],
 c:['Как показано, что перечисление полное?','Почему я ничего не посчитал дважды?'],
 m:['Почему ни один допустимый результат не может быть лучше?','Какой пример достигает границы? Проверены все ограничения?'],
 x:['Как из условия следует полученное значение?','Как я проверил вычисления и вывод?']
};
const personal={
 'A1.0':['Какое второе число я получил?','Как проверены и НОД, и НОК этой пары?'],
 'A1.1':['Какие два числа имеют нужную разность?','Я проверил разность, НОД и НОК одновременно?'],
 'A6.0':['Чему равны A и B после подстановки?','Почему найденное число делит оба значения, а частные взаимно просты?'],
 'B7.2':['Почему рассмотрены все записи с наибольшей суммой?','Как я учёл тройку через середину и исключил повторы?'],
 'C2.3':['Почему именно эта сумма недостижима?','Как доказано, что все большие суммы достижимы с обоими видами жетонов?'],
 'D5.2':['Все номера встречаются по одному разу, суммы равны, размеры различны?','Почему исключены пять, шесть и сразу все большие числа конвертов?'],
 'D6.3':['Как я исключил возможность большего произведения?','Может ли другая разбивка дать тот же максимум? Покажи пример достижения.'],
 'E4.2':['Почему размах убывает при любом разрешённом ходе?','Чем отличается последний ход? Как построена вся цепочка?'],
 'E5.0':['Как отвечает второй игрок на любое действие первого?','Почему стратегия всегда допустима и гарантирует победу?'],
 'E5.1':['С какого хода начинается стратегия?','Почему на каждый ход соперника есть разрешённый ответ вплоть до победы?'],
 'E5.3':['Какие начальные позиции дают выигрыш второму?','Почему условие задачи исключает все такие позиции?'],
 'E6.1':['Почему разбиение по состоянию первого огня даёт все комбинации без повторов?','Как найдены начальные значения? Для общей формулы проверь обе базы индукции и переход.'],
 'E7.1':['Почему одного совпадения произведений мало?','Как доказано, что нужную группу невозможно собрать из целых исходных меток?'],
 'E7.2':['Почему меньшая сумма невозможна?','Как из разбиения исходных меток получить обе записи разрешёнными ходами?'],
 'F1.1':['Почему для любого набора нужного размера четвёрка гарантирована?','Есть ли набор на одну карточку меньше без такой четвёрки?'],
 'F4.2':['Почему в любой таблице какая-то пара достигает указанной границы?','Как устроена моя таблица? Для всех ли пар совпадений не больше границы?'],
 'G7.0':['Почему здесь можно сравнивать квадраты?','Я проверил оба строгих неравенства?'],
 'G8.2':['Почему спуск приводит ко всем базовым тройкам?','Как восстановить решения и сосчитать их без повторов?'],
 'I1.3':['Как я выбрал цифры кандидата?','Почему сравнение с кандидатом работает сразу для всех четырёхзначных чисел?'],
 'J1.2':['Какие суммы невозможны и почему?','Как получены все оставшиеся суммы без пропусков?']
};
function checks(t,i){
 const specific=personal[t.id+'.'+i];
 if(specific)return specific;
 if(t.id==='E6'&&i>=2)return ['Какие случаи учитывают замыкание ряда в круг?','Почему каждое расположение попало ровно в один случай?'];
 const answer=item(t,i).answer;
 if(kinds[t.id]?.[i]!=='x'&&['да','нет'].includes(answer))return duties[answer==='да'?'+':'-'];
 return duties[kinds[t.id]?.[i]]||duties.x;
}
// Target a plausible error expressed by the actual input. Never claim to have read a proof.
function diagnose(t,i,v){
 const key=t.id+'.'+i;
 if(key==='A6.0'&&Number(v)>0){
  const d=Number(v);
  if(154%d||84%d)return 'Проверь делимость. Остатки от деления 154 и 84 на '+v+' равны '+(154%d)+' и '+(84%d)+'.';
  return 'Число '+v+' делит оба значения. Есть ли у частных '+154/d+' и '+84/d+' ещё общий множитель?';
 }
 if(key==='D5.2'&&/^(5|6)$/.test(v))return 'На конверт приходится '+300/Number(v)+'. Сравни эту сумму с двумя самыми большими номерами. Сколько карточек нужно в самом маленьком конверте?';
 if(key==='D5.2'&&Number(v)>=7)return 'Даже семь разных положительных размеров требуют 1 + 2 + … + 7 карточек. Сравни эту сумму с 24.';
 const specific={
  'B7.2.25':'Попробуй сочетание x = 1 и y = 5 для второй и пятой цифр. Что получится в позициях 3–5?',
  'B7.2.39':'Ты указал сумму цифр. Сколько разных чисел дают эту сумму?',
  'A7.0.20':'Числа 25, 50, 75 и 100 делятся на 5 больше одного раза. Сколько пятёрок добавится?',
  'C3.3.5':'Проверь пару равных множителей. Какую длину выреза она даёт?',
  'D1.2.15':'Среднее даёт только первую оценку. Отсчитай от 15 вниз пять шагов хотя бы по четыре.',
  'D3.2.47':'Из невозможности 48 карточек ещё не следует запрет для 49 и 50. Как при удалении карточки изменятся максимумы?',
  'E2.2.8':'В круге есть вторая пара чередующихся дуг. Проверь путь через 14 и 1.',
  'E4.2.20':'Перед последним ходом размах равен двум. Может ли он уменьшиться только на один?',
  'E6.2.55':'У ряда можно зажечь оба края. Сохраняется ли это при замыкании в круг?',
  'E7.1.да':'Хватает ли исходных множителей для первой записи, если каждый можно взять только целиком и один раз?',
  'E7.2.402':'Сумма меток и сумма записей различаются. Переведи каждую метку обратно в число.',
  'F4.2.1':'Если каждая пара совпала не более одного раза, сколько совпадений дают все пары строк? Сравни с подсчётом по столбцам.',
  'G7.2.29':'Сравни квадрат 41/29 с двойкой. По какую сторону от корня оказалась дробь?',
  'I1.3.1999':'Сравни 1999/28 и 1099/19. Когда увеличение цифры сотен увеличивает всё частное?',
  'J1.2.21':'Какие суммы исключаются из-за чередования чётных и нечётных чисел?'
 };
 if(specific[key+'.'+v])return specific[key+'.'+v];
 const first=item(t,i).steps?.[0];
 return first?'Проверь начало решения. '+first[0]+' '+first[2]:'';
}
function exercise(el,t,mode,i){
 const p=item(t,i),seq=stages(t,i),repeat=i===3,solo=mode==='solo'||repeat;
 const delayed=repeat&&mode==='recall'&&progress(t).delayed;
 const slot=delayed?againKey:i;
 const r=record(t,slot);
 const oldDraft=revised.has(t.id+'.'+i)?read(t.id+'.'+i)?.draft:null;
 const otherTask=i>=2?choose(tasks.filter(a=>a!==t)):null;
 const design=typeof root.MathConstruct?.open==='function'&&((designs[t.id]&&i===2)||(t.id==='E7'&&i===1));
 let previous=JSON.stringify(r),conflict=false;
 function stash(){
  // Preserve independent edits from a second tab. A conflicting proof
  // remains visible to its writer until they choose how to combine it.
  const before=JSON.parse(previous),now=record(t,slot),merged={...now};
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
  save(t,slot,merged);
  for(const key of ['help','miss','solved','stamp'])r[key]=merged[key];
  previous=JSON.stringify(r);
  if(conflict)warn();
 }
 function warn(){
  const warning=el.querySelector('[data-conflict]');
  if(!warning)return;
  warning.hidden=false;
  warning.querySelector('p').textContent='В другой вкладке изменилось обоснование. Ваш вариант остаётся в поле, но пока не сохранён. Текст из другой вкладки: '+record(t,slot).draft;
  warning.querySelector('button').onclick=()=>{
   const saved=record(t,slot).draft;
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
 let guided=false,diagnosis='';
 const label=delayed?'Через три дня':repeat?'Повторение':solo?'Самостоятельно':'Свой ход и помощь';
 const title='Задача '+number(t);
 el.innerHTML=`<div class="path">${repeat?'<a href="#work19/repeat">← Все повторения</a>':back}<button class="chip" data-print>Распечатать условие</button></div>
 <div class="crumb noprint">ЕГЭ №19 · ${label}</div><h1 class="noprint">${title}</h1>
 <div class="line">${repeat?pill(url(t,'learn',0),'К исходной задаче')+(delayed&&(record(t,3).solved||record(t,3).draft)?'<a class="chip" data-prior href="'+url(t,'solo',3)+'">Сверить с первой попыткой · помощь</a>':''):pill(url(t,'learn',i),'Свой ход и помощь',!solo)+pill(url(t,'solo',i),'Самостоятельно',solo)}</div>
 <button class="chip jump" data-jump-answer>К текущему шагу ↓</button><div class="workbench"><div><section class="box"><h2>${repeat?'Новое условие':'Условие'}</h2><p class="condition-text">${esc(repeat?p.q:t.intro)}</p>
 ${repeat?'':t.parts.map((part,k)=>`<a class="sub" href="${url(t,mode,k)}" ${i===k?'aria-current="step"':''}><b>${letters[k]})</b> <span>${esc(part.q)}</span><b data-mark="${k}">${record(t,k).solved?'Ответ ✓':''}</b></a>`).join('')}</section>
 ${repeat?'':'<div class="box" data-method></div>'}</div>
 <section class="box" data-body></section></div>
 <div class="print-only">${printQuestion(t,i)}</div>`;
 const body=el.querySelector('[data-body]'),side=el.querySelector('[data-method]');
 el.querySelector('[data-jump-answer]').onclick=()=>{body.scrollIntoView({block:'start'});body.querySelector('[data-own] textarea, form input').focus({preventScroll:true});};
 el.querySelector('[data-print]').onclick=()=>root.print();
 function renderSide(){
  if(!side)return;
  side.innerHTML=(method?'<h2>Как заметить приём</h2><p>'+esc(t.signal)+'</p><p class="mut">'+esc(methods(t).join(' · '))+'</p>':'<button class="quiet" data-signal>Как заметить приём?</button>')+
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
  if(status)status.textContent=r.solved?(r.solved==='solo'?'Ответ с первой попытки самостоятельно.':r.solved==='retry'?'Ответ найден после исправления.':'Ответ найден с опорой.'):
    r.help?'Для этого пункта уже открыта помощь.':'Без помощи. Открытая подсказка или разбор будут отмечены.';
 }
 function paint(focus=false){
  const learning=guided&&r.step<seq.length;
  const step=learning?seq[r.step]:null,answer=learning?step[1]:p.answer;
  const boolean=['да','нет'].includes(answer);
  const opts=checks(t,i);
  const history=seq.slice(0,r.step).map((s,k)=>'<p><b>'+(k+1)+'. '+esc(s[0])+' → '+esc(s[1])+'</b><br>'+esc(s[4])+'</p>');
  const prompt=learning?step[0]:repeat?'Какой ответ получился?':p.q;
  const question=learning?'Шаг '+(r.step+1)+' из '+seq.length:repeat?'Проверь ответ':'Ответ на пункт '+letters[i]+')';
  const field=learning?'value':'answer';
  const isDone=!learning&&r.solved&&normalize(r.answer,answer)===answer;
  const first=!guided&&!isDone&&!show;
  const draft=`<div class="proof" ${first?'data-own':''}><label for="w19-proof"><b>${first?'Мой первый ход':'Моё обоснование'}</b></label>
   <textarea id="w19-proof" rows="3" maxlength="6000" placeholder="${first?'С чего начнёшь? Запиши идею или попробуй на бумаге.':'Почему это верно? Какие случаи я проверил?'}">${esc(r.draft)}</textarea>
   <small data-save>${recall()}</small><div hidden class="note" data-conflict role="alert"><p></p><button type="button">Объединить оба текста</button></div>
   ${typeof oldDraft==='string'&&oldDraft.trim()?'<details><summary>Мой черновик прежнего условия</summary><p class="old-draft">'+esc(oldDraft)+'</p></details>':''}</div>`;
  const support=!solo&&!guided?'<button type="button" class="quiet" data-start-steps>'+(r.step===0?'Покажи первый шаг':r.step<seq.length?'Вернуться к шагу '+(r.step+1):'Вспомнить пройденные шаги')+'</button>':'';
  body.innerHTML=`<div class="crumb">${repeat?'':('Пункт '+letters[i]+') · ')}${question}</div>
   ${!guided?'':'<div class="guide" aria-hidden="true">'+seq.map((_,k)=>'<span class="'+(k<r.step?'done':k===r.step?'current':'')+'"></span>').join('')+'<span class="'+(isDone?'done':learning?'':'current')+'"></span></div>'}
   ${history.length&&guided?'<details><summary>Пройденные шаги · '+r.step+'</summary>'+history.join('')+'</details>':''}
   <p data-mode class="mut"></p>
   ${first?draft:''}
   ${design?'<div class="build19"><button class="quiet" type="button" data-construct>'+esc(i===1?'Проверить достижимость пары':designs[t.id])+'</button><small '+(i===2?'data-built="'+t.id+'"':'')+' role="status">'+(i===2&&constructed(t)?'Пример проверен. Почему улучшить границу нельзя?':'Откроется модель с опорой.')+'</small></div>':''}
   ${first&&support?'<div class="line">'+support+'</div>':''}
   ${guided&&r.step?'<p class="ok" data-prev>'+esc(seq[r.step-1][4])+'</p>':''}
   <form autocomplete="off"><label class="question" for="w19-answer">${esc(prompt)}</label>
   <div class="answer"><input id="w19-answer" name="answer" maxlength="100" ${boolean?'':'inputmode="'+(answer.startsWith('-')?'text':'numeric')+'"'} placeholder="${boolean?'Да или нет':'Целое число'}" value="${esc(r[field])}"><button type="submit">${learning?'Проверить шаг':'Проверить ответ'}</button></div>
   ${boolean?'<div class="line"><button type="button" class="chip" data-set="да">Да</button><button type="button" class="chip" data-set="нет">Нет</button></div>':''}</form>
   <div role="status" data-note class="${notice?ok?'ok':'oops':''}">${esc(notice)}</div>
   ${diagnosis?'<button type="button" class="quiet" data-reason>Разобрать мой ответ</button><p class="note" data-reason-text hidden>'+esc(diagnosis)+'</p>':''}
   ${isDone&&!notice?'<p class="ok" data-confirmed>Ответ верный. Проверь обоснование.</p>':''}
   ${hint&&step?'<div class="note">'+esc(step[2])+(hint>1?'<p>'+esc(step[3])+'</p>':'')+'</div>':''}
   ${hint>=3&&step?'<p class="ok">Получаем '+esc(step[1])+'. '+esc(step[4])+' Введи результат, чтобы продолжить.</p>':''}
   <div class="line">${step&&hint<3?'<button class="quiet" data-hint>'+['Подсказка','Ещё подсказка','Объяснить шаг'][hint]+'</button>':''}
    ${!first?support:''}
    ${solo&&!repeat&&!isDone?pill(url(t,'learn',i),'Помочь по шагам'):''}
    ${!show?'<button class="chip" data-solution>Показать решение</button>':''}</div>
   ${show?'<div class="note" data-explanation><h2>Обоснование</h2><p>'+esc(p.proof)+'</p><b>Ответ · '+esc(p.answer)+'</b></div>':''}
   ${!first?draft:''}
   ${isDone||show?`<details class="rubric" open><summary>Сверь доказательство</summary>
   <div class="checks">${opts.map((s,k)=>'<label><input type="checkbox" data-check="'+k+'" '+(r.checks[k]?'checked':'')+'>'+esc(s)+'</label>').join('')}</div>
   <div class="checks">
    <label><input type="checkbox" data-paper ${r.paper?'checked':''}> Доказательство записано в тетради</label>
    <label><input type="checkbox" data-teacher ${r.teacher?'checked':''}> Преподаватель прочитал решение <span data-date></span></label>
   </div>
   <p class="mut" role="status" data-reviewed></p></details>`:'<p class="mut">Автоматически проверяется ответ. Обоснование обсуди с преподавателем.</p>'}
   ${(isDone||show)&&i>=2?compareMethods(t):''}
   ${i>=2?transferButton():''}
   <div class="line">${i<2?'<a class="button" href="'+url(t,mode,i+1)+'">К пункту '+letters[i+1]+') →</a>':i===2?'<a class="button" href="'+repeatLink(t)+'">Повторить эту идею →</a>':''}
    ${i>=2?'<a class="chip" href="'+url(otherTask,'solo',0)+'">Другая задача</a>':''}${back}</div>`;
  showStatus();
  bindTransfer(body,t);
  const prior=el.querySelector('[data-prior]');
  if(prior)prior.onclick=()=>{helped();showStatus();};
  const start=body.querySelector('[data-start-steps]');
  if(start)start.onclick=()=>{guided=true;diagnosis='';notice='';helped();paint(true);};
  const build=body.querySelector('[data-construct]');
  if(build)build.onclick=()=>{helped();showStatus();root.MathConstruct.open(t.id,i);};
  const why=body.querySelector('[data-reason]');
  if(why)why.onclick=()=>{helped();showStatus();body.querySelector('[data-reason-text]').hidden=false;why.hidden=true;};
  function showReview(){
   const note=body.querySelector('[data-reviewed]');
   const date=body.querySelector('[data-date]');
   if(date)date.textContent=r.teacher?' · '+new Date(r.teacher).toLocaleDateString('ru-RU'):'';
   if(note)note.textContent=(checkpointCount(t,i,r)?'Сверка отмечена тобой. ':!(r.draft.trim()||r.paper)?'Можно отметить решение в тетради или записать довод здесь. ':'')+'Отметки ставишь ты. Они остаются в этом браузере.';
  }
  showReview();
  const paper=body.querySelector('[data-paper]'),teacher=body.querySelector('[data-teacher]');
  if(paper)paper.onchange=()=>{r.paper=paper.checked;stash();showReview();};
  if(teacher)teacher.onchange=()=>{r.teacher=teacher.checked?Date.now():0;stash();showReview();};
  const form=body.querySelector('form'),input=body.querySelector('input[name="answer"]'),feedback=body.querySelector('[data-note]');
  const proof=body.querySelector('textarea');
  const update=()=>{
   r[field]=input.value;
   if(!learning&&r.solved&&normalize(input.value,p.answer)!==p.answer){
    r.teacher=0;r.paper=false;r.checks=[];body.querySelector('.rubric')?.remove();
   }
   diagnosis='';body.querySelector('[data-reason]')?.remove();body.querySelector('[data-reason-text]')?.remove();stash();feedback.textContent='';feedback.className='';body.querySelector('[data-confirmed]')?.remove();
  };
  input.oninput=update;
  if(conflict)warn();
  proof.oninput=()=>{
   if(r.draft!==proof.value&&r.teacher){r.teacher=0;if(teacher)teacher.checked=false;}
   r.draft=proof.value;
   if(r.checks.some(Boolean)){
    r.checks=[];body.querySelectorAll('[data-check]').forEach(box=>{box.checked=false;});
   }
   stash();showReview();
  };
  body.querySelectorAll('[data-check]').forEach(box=>box.onchange=()=>{r.checks[Number(box.dataset.check)]=box.checked;stash();showReview();});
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
   diagnosis='';
   ok=value===answer;
   if(ok&&learning){
    r.step++;r.value='';hint=0;wrong=0;notice='';stash();paint(true);return;
   }
   if(ok){
    if(!r.solved){r.solved=r.help?'guide':r.miss?'retry':'solo';r.stamp=Date.now();r.checks=[];}
    notice='Ответ верный. Теперь обоснуй его и сверь свои доводы.';
    const mark=el.querySelector('[data-mark="'+i+'"]');if(mark)mark.textContent='Ответ ✓';
    stash();paint();body.querySelector('textarea').focus({preventScroll:true});return;
   }
   wrong++;r.miss=true;stash();
   if(learning){
    hint=Math.max(hint,Math.min(wrong,2));
    notice=wrong===1?'Пока не сходится. Проверь этот шаг.':'Сравни вычисление с подсказкой. Можно разобрать этот шаг отдельно.';
   }else{
    diagnosis=diagnose(t,i,value);
    notice=diagnosis?'Ответ пока не совпал. Можешь открыть подсказку к своему ответу.':repeat?'Пока не сходится. Проверь ограничения нового условия.':guided?'Проверь переход от последнего шага к ответу.':'Ответ пока не совпал. Проверь свой довод или открой шаги.';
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
 else if(t)exercise(el,t,mode==='solo'||mode==='recall'&&part==='3'?mode:'learn',/^[0-3]$/.test(part)?Number(part):0);
 else catalogue(el);
}
root.Profile19Workshop={entry,render};
})(globalThis);
