(function workshop(){
'use strict';
const tasks=parameterTasks, groups=parameterGroups;
const idMap=new Map(tasks.map(t=>[t.id,t]));
const $=id=>document.getElementById(id),main=$('main');
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const math=s=>escape(s).replace(/(\|x² − [24]\| = a)/g,'<span class="power">$1</span>').replace(/([e2])\^\(([^)]+)\)/g,'<span class="power">$1<sup>$2</sup></span>');
const levels=['','Основа','Практика','Сложная'];
const idx=t=>String(tasks.indexOf(t)+1).padStart(2,'0');
const v=t=>parameterVariable(t);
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
 return {guided:limit(r.guided),exam:limit(r.exam),assisted:limit(r.assisted),reflected:r.reflected===true,retry:r.retry===true,due:limit(r.due,9e15),err:limit(r.err,t.steps.length+1),mistake:text(r.mistake,350)};
}
function saveResult(t,patch){set('result.'+t.id,{...stats(t),...patch});counter();}
const due=t=>{const r=stats(t);return r.retry||r.due>0&&r.due<=Date.now();};
function status(t){
 const r=stats(t);
 if(due(t))return r.retry?'Разобрать ещё раз':'Пора повторить';
 if(r.exam||r.guided||r.assisted)return [r.guided?'Шаги ✓':'',r.assisted?'Ответ с опорой ✓':'',r.exam?'Итоговый ответ ✓':'',r.reflected?'Самопроверка ✓':'',readDraft(t,true).teacher||readDraft(t,false).teacher?'Обсудили с учителем':''].filter(Boolean).join(' · ');
 return get('work.'+t.id)||get('exam.'+t.id)?'Продолжить':'Начать';
}
function readDraft(t,exam){
 const r=get((exam?'exam.':'work.')+t.id)||{};
 return {teacher:limit(r.teacher,9e15),plan:text(r.plan,1400),signal:r.signal===true,
  begun:r.begun===true||limit(r.i,t.steps.length-1)>0||r.checked===true||r.shown===true||r.hint===1||limit(r.tries)>0||Boolean(text(r.value)),
  i:exam?0:limit(r.i,t.steps.length-1),done:r.done===true,help:r.help===true,
  hint:limit(r.hint,2),lastWrong:text(r.lastWrong),errors:limit(r.errors),tries:limit(r.tries),value:text(r.value),note:text(r.note,6000),
  criteria:2,flags:Array.from({length:4},(_,i)=>r.criteria===2&&r.flags?.[i]===true),checked:r.checked===true,shown:r.shown===true};
}
function link(t,exam=false){return '#'+(exam?'solo/':'')+t.id;}
function btn(href,label,primary=false){return `<a class="btn${primary?' primary':''}" href="${href}">${escape(label)}</a>`;}
function steps(t,n){return `<ol class="lines">${t.steps.slice(0,n).map(s=>`<li><div>${math(s[3])}</div></li>`).join('')}</ol>`;}
function repeatLink(t,exam){return '#redo/'+(exam?'solo/':'')+t.id;}
// Первая связь ведёт к близкой задаче, вторая меняет условие или представление.
// Вопросы появляются только на этапе сверки собственной записи.
const coaching={
 start:['fold geo8','Почему при нулевом уровне нельзя удваивать число корней?','Какая пара сливается в один корень и когда?'],
 fold:['start abs2','В каком случае обе ветви задают одно и то же уравнение?','Когда оба значения x² различны и строго положительны?'],
 cubic:['fun6 fun11','На каких трёх промежутках функция строго монотонна?','Почему на уровне экстремума корней два?'],
 alg1:['alg2 geo3','При каких a коэффициент при x равен нулю?','Почему из двух вырожденных случаев подходит один?'],
 alg2:['alg1 alg11','Проверено ли исходное уравнение без квадратного члена?','Когда можно требовать нулевой дискриминант?'],
 alg3:['alg4 fun8','Как записаны сумма и произведение корней t и 2t?','Проверены ли обе пары положительных корней?'],
 alg4:['alg11 sides','Почему ось параболы должна быть внутри интервала?','Почему знаков на концах недостаточно без условия на дискриминант?'],
 alg5:['geo4 cross','Когда вычитание даёт тождество?','Подставлен ли общий кандидат в оба уравнения?'],
 alg6:['q5 cross','Какие два запрета сохраняются после сокращения?','Почему исключается ровно один кандидат?'],
 alg7:['geo8 alg9','Сколько x дают положительное, нулевое и отрицательное t?','Может ли совпавший положительный корень t дать два x?'],
 alg8:['cross alg5','Проверено ли разложение умножением?','Когда корни разных ветвей совпадают?'],
 alg9:['alg7 fun8','Почему при делении на x² не теряется корень?','Как исключены уровни t = ±2 и восстановлены оба знака a?'],
 alg10:['abs2 abs11','Сколько прообразов имеют вершина и значения на концах отрезка?','Когда два уровня совпадут?'],
 alg11:['alg4 sides','Проверено ли вырождение при a = −1?','Как учтены корень на границе и двойной корень внутри?'],
 abs1:['abs10 abs2','На каком отрезке сумма постоянна?','Почему при большей сумме есть ровно одна точка с каждой стороны?'],
 abs2:['alg10 abs11','Как несимметричные концы ограничивают возврат от t к x?','Почему верхняя граница включена?'],
 abs3:['geo1 abs1','Может ли целое звено лежать на прямой?','Почему корень в точке излома не даёт три разных решения?'],
 abs4:['fun5 alg11','Почему каждому допустимому t соответствует ровно один x?','Чем различаются уровни вершины и начала луча?'],
 abs5:['abs1 abs8','Какие концы имеет область определения и когда она пуста?','Почему максимум достигается один раз, а минимум дважды при ненулевой длине?'],
 abs6:['geo6 q1','Почему знаменатель после умножения на сопряжённое положителен?','Как доказаны непустота и отсутствие решений за правой границей?'],
 abs7:['fun10 abs10','Где среди целых x два самых низких уровня?','Почему второй уровень исключён?'],
 abs8:['geo6 geo9','В каком случае обе оценки становятся равенствами?','Учтены ли оба знака x и проверены ли соответствующие a?'],
 abs9:['alg6 fun7','Какой корень теряется при делении на x − 1?','Как знак исходной правой части ограничивает a на каждой ветви?'],
 abs10:['fun10 q6','Почему после снятия корней нужны модули?','Когда пятое число уже входит, а шестое ещё нет?'],
 abs11:['fun11 alg10','При каком t два значения x сливаются?','Когда можно складывать числа прообразов двух уровней?'],
 geo1:['abs3 geo2','Проверена ли вершина обоих лучей?','Что происходит при параллельности прямой одному из лучей?'],
 geo2:['geo11 geo6','Почему единственность означает касание?','Почему при раскрытии модуля нужны оба знака?'],
 geo3:['alg1 geo4','Когда исключение переменной перестаёт определять y?','Предъявлена ли точка внутри круга для каждого особого значения?'],
 geo4:['alg5 geo10','Что происходит при совпадении центров?','Учтён ли нулевой радиус второй окружности?'],
 geo5:['geo11 geo10','Какая часть стороны лежит в первой четверти?','Почему точки на осях нельзя умножать на четыре?'],
 geo6:['abs8 q1','Как различены достигаемая и недостижимая границы?','Почему все промежуточные значения получаются при x > 0?'],
 geo10:['geo5 geo8','Почему из равенства для u следует a > 0?','Сколько пар дают внутреннее значение u и крайнее значение u = 5?'],
 geo7:['geo8 start','Почему единственная пара лежит на диагонали?','Как показано наличие других пар для лишнего кандидата?'],
 geo8:['start alg7','Почему при трёх парах обязателен x = 0?','Какие значения y допустимы у каждого из двух кандидатов?'],
 geo9:['abs8 fun6','Как доказана достижимость минимума на заданном луче?','Почему с каждой стороны от минимума имеется не более одного корня?'],
 geo11:['geo5 geo2','Почему основание перпендикуляра находится на самой стороне?','Как исключён двойной счёт вершин при a = 0 и что меняется при касании?'],
 fun1:['abs4 q1','Какие ограничения дают оба логарифма?','Почему нулевой уровень произведения не достигается?'],
 fun2:['alg7 fun5','Какая часть прямой доступна для t = 2ˣ?','Когда два положительных значения t совпадут?'],
 fun3:['fun9 q2','Как меняется знак неравенства при основании меньше единицы?','Почему на двух ветвях нужны разные концы отрезка?'],
 fun4:['fun9 alg10','Сколько точек при sin x = 0 на замкнутом отрезке?','Как учтены крайние уровни синуса и совпадение корней?'],
 fun5:['q9 q1','Почему значение при t = 0 может равняться нулю?','Когда минимум достигается внутри луча?'],
 fun6:['cubic fun11','Почему каждую точку экстремума нужно считать один раз?','Как исключённый правый конец меняет число решений?'],
 fun7:['q9 abs9','Почему внутренняя точка равенства должна быть точкой минимума?','Доказано ли неравенство на всём луче после нахождения a?'],
 fun8:['alg4 alg9','Почему равенство значений функции влечёт равенство аргументов?','Почему два положительных корня должны разделяться единицей?'],
 fun9:['fun4 fun3','При каком уровне основание равно единице?','Сколько углов даёт каждый допустимый уровень на полуинтервале?'],
 fun10:['q6 abs10','Почему длина отрезка не определяет число целых точек однозначно?','Когда первое целое меняется и как проверена граница?'],
 fun11:['abs11 cubic','Какие значения число прообразов принимает на крайних уровнях?','Почему два уровня с двумя корнями каждый невозможны?'],
 q1:['fun5 geo6','Входит ли вершина параболы в область поиска?','Показано ли, что каждый допустимый уровень даёт хотя бы одно решение?'],
 q2:['fun3 q9','Почему достаточно проверить два конца отрезка?','Почему нужны оба ограничения одновременно?'],
 q3:['alg2 q9','При каком x исчезает старший член по a?','Для каких x новая переменная пробегает всю числовую прямую?'],
 q4:['q5 q7','В какой из двух лучей может целиком попасть отрезок?','Почему в одном случае граница включена, а в другом исключена?'],
 q5:['alg6 q4','Почему важны только нули знаменателя на заданном отрезке?','Как проверены обе половины отрезка и точка x = 0?'],
 q6:['fun10 abs10','Почему отражение сохраняет число целых решений?','Что происходит с концами интервала при целом и полуцелом |a|?'],
 q7:['q4 length','Когда второй отрезок вырождается в точку?','Как разобраны оба внешних касания невырожденных отрезков?'],
 q8:['q4 q10','Почему объединение запрещённых высот не имеет пропусков по каждую сторону от 4?','Как отдельно проверена высота пересечения?'],
 q9:['fun5 q10','Как положение вершины определяет точку минимума?','Почему равенство в минимуме не подходит?'],
 q10:['q9 q8','Почему для разных b можно брать разные x?','Как непрерывность связывает условия на минимум и максимум со всеми b?'],
 length:['q7 abs10','Почему можно возвести обе части в квадрат?','Как модуль разности границ учитывает оба их порядка?'],
 sides:['alg11 alg4','Что при исчезновении квадратного члена?','Почему знак в точке −3 нужно сравнивать со знаком старшего коэффициента?'],
 cross:['alg6 alg8','Когда первая ветвь допустима по области определения логарифма?','Когда два найденных корня совпадают и как учтены концы отрезка?']
};
// Пара альтернатив с указанием, где каждый из путей экономит работу.
const compare={
 start:'Разбор уровней объясняет каждое число корней. Симметрия быстрее, если требуется нечётное число.',
 alg4:'Знаки на концах видны на рисунке. Виет заменяет рисунок условиями на корни и их расстояния до правой границы.',
 alg9:'Знак в точке 2 избавляет от радикала. Явная формула позволяет проверить, что происходит с меньшим корнем.',
 alg11:'Знаки на концах дают короткий разбор. Выражение a через x даёт число корней для каждого уровня.',
 abs5:'Квадрат суммы показывает рост и убывание. Замена двумя корнями сводит подсчёт к перестановкам пары.',
 abs8:'Скалярное произведение подсказывает оценку. Сумма квадратов показывает все условия равенства сразу.',
 geo2:'Расстояние даёт условие касания. Тождество сводит проверку единственности к нулю квадрата.',
 geo5:'Рисунок объясняет совпадение вершин. По Виету удобно проверить положительность и различность координат.',
 geo7:'Сумма и произведение находят все лишние пары. Чтобы опровергнуть единственность, достаточно одной такой пары.',
 geo8:'Симметрия быстро сужает круг кандидатов. Замена t = x² проверяет необходимое число неотрицательных корней.',
 geo9:'Вторая производная устанавливает выпуклость. Сравнение положительных дробей определяет знак первой производной напрямую.',
 geo11:'Расстояние объясняет касание. Квадратное уравнение помогает проверить, куда относительно концов стороны попали пересечения.',
 fun8:'Знаки в точках 0, 1 и 2 дают короткую проверку. Больший корень в роли переменной объясняет диапазон параметра.',
 fun11:'Подсчёт по парам уровней сокращает перебор. В таблице по a видны все граничные случаи и число корней на каждом участке.',
 q3:'Выделение квадрата показывает, где достигается минимум. Дискриминант даёт тот же критерий без поиска точки минимума.',
 q5:'Монотонность на полуотрезке даёт запрещённые значения. Минимум параболы позволяет обойтись без производной.',
 q6:'Дробная часть показывает, когда число точек меняется. Первое целое позволяет обойтись без разбиения по дробной части.',
 q8:'Средняя линия доказывает покрытие целых промежутков. Смена знака быстрее находит единственную допустимую высоту между ними.',
 q9:'Проекция вершины на отрезок даёт минимум. Сравнение двух отрезков объясняет, почему равенство запрещено.',
 q10:'Минимум и максимум дают общий алгоритм. Если значения на концах охватывают весь нужный диапазон, достаточно непрерывности.',
 sides:'Знак в точке даёт геометрический критерий. Сдвиг начала координат сводит его к знаку произведения корней.'
};
function explore(t,label='Незнакомые задачи'){
 return '<div class="actions explore18">'+
  (t?.id==='geo11'?'<button type="button" data-romb18>Опыт с ромбом</button>':'')+
  '<button type="button" data-transfer18="'+(t?.id||'')+'">'+escape(label)+'</button></div>';
}
main.addEventListener('click',e=>{
 const b=e.target.closest('button[data-transfer18],button[data-romb18]');
 if(!b)return;
 const romb=b.hasAttribute('data-romb18'),id=b.dataset.transfer18;
 if(romb&&globalThis.MathRomb?.open)return globalThis.MathRomb.open();
 if(!romb&&globalThis.MathTransfer?.open)return id?globalThis.MathTransfer.open(18,id):globalThis.MathTransfer.open(18);
 let warning=$('extraWarning');
 if(!warning){warning=document.createElement('p');warning.id='extraWarning';warning.setAttribute('role','status');b.parentElement.after(warning);}
 warning.textContent='Этот раздел не загрузился. Обнови страницу или продолжай текущую задачу.';
});
function card(t,review=false){
 const r=stats(t);
 return `<a class="card" href="${review?repeatLink(t,!r.err):link(t)}"><span class="tag">${idx(t)} · ${levels[t.level]}</span>
 <h3>${review?'Задача '+idx(t):math(groups[t.group])}</h3><p class="muted">${math(t.problem)}</p>
 ${review&&r.retry&&r.mistake?`<p>Вернись к шагу ${r.err||'с ответом'}. ${escape(r.mistake)}</p>`:''}
 <span class="status">${status(t)} →</span></a>`;
}
function catalog(group=''){
 main.innerHTML=`<p class="kicker">ЕГЭ профиль · №18</p><div class="row"><h1>Все задачи</h1>${explore()}</div>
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
 const guided=tasks.filter(t=>stats(t).guided),solo=tasks.filter(t=>stats(t).exam),assisted=tasks.filter(t=>stats(t).assisted);
 const queue=tasks.filter(due),later=tasks.filter(t=>!due(t)&&stats(t).due).sort((a,b)=>stats(a).due-stats(b).due);
 main.innerHTML=`<p class="kicker">ЕГЭ профиль · №18</p><div class="row"><h1>Что повторить</h1>${explore()}</div>
 <p>По шагам пройдено ${guided.length} из ${tasks.length}. Верный итоговый ответ без подсказок в этой попытке — ${solo.length} из ${tasks.length}. После подсказки или разбора — ${assisted.length} из ${tasks.length}. Самопроверка записи — ${tasks.filter(t=>stats(t).reflected).length} из ${tasks.length}. Эти отметки могут пересекаться.</p>
 <div class="actions">${btn('school.html#review','План повторения')}${btn('school.html#choice','Как выбрать метод')}${btn('school.html#proof','Проверить обоснование')}</div>
 <p class="muted">После ошибки вернись к трудному шагу. После подсказки или разбора проверь себя через день, после верного ответа без подсказок — через три дня. Письменное решение проверяется отдельно.</p>
 ${queue.length?`<div class="cards">${queue.map(t=>card(t,true)).join('')}</div>`:`<div class="result"><h2>Сейчас нет задач для повторения</h2>${btn(repeatLink(tasks.find(t=>!stats(t).exam&&!readDraft(t,true).help)||tasks.find(t=>!stats(t).exam)||tasks[0],true),'Проверить себя',true)}</div>`}
 ${later.length?`<div class="result"><h2>Дальше по плану</h2>${later.map(t=>`<p><a href="${repeatLink(t,true)}">${new Date(stats(t).due).toLocaleDateString('ru-RU')} · Задача ${idx(t)}</a></p>`).join('')}</div>`:''}`;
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
// Подсказка относится к попытке, даже если её скрыли или сменили режим.
function recordAid(t){
 const solo=readDraft(t,true);
 if(!solo.done&&!solo.help)set('exam.'+t.id,{...solo,help:true});
}
function atlas(){
 main.innerHTML=`<p class="kicker">ЕГЭ профиль · №18</p><div class="row"><h1>Как выбрать метод</h1>${explore(null,'Расширенная практика')}</div>
 <p>Что бросается в глаза в условии? В 11 группах собраны 60 задач. В расширенной практике ещё 40 задач на перенос. <a href="workshop.html?practice=mix18">Проверь себя на трёх задачах со скрытыми методами →</a></p>
 <div class="methods">${methods.map(([name,idea,ids])=>`<details class="paper"><summary>${escape(name)}</summary><p>${escape(idea)}</p>${ids.split(' ').map(id=>{
 const t=idMap.get(id);return `<div class="row"><p><strong>${math(t.method)}</strong><br>${math(t.signal)}</p>${btn(link(t),`Задача ${idx(t)} →`)}</div>`;
 }).join('')}</details>`).join('')}</div>`;
 main.querySelectorAll('.methods a').forEach(a=>a.onclick=()=>{
  const task=idMap.get(a.hash.slice(1));
  if(task)recordAid(task);
 });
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
 const save=()=>{
  if(exam&&get(key)?.help===true)d.help=true;
  set(key,d);
 };
 function restart(){
  // Ученик может вернуться к предыдущей записи, даже если повтор начат по расписанию.
  if(d.plan||d.note)set('previous.'+key,{plan:d.plan,note:d.note});
  d={...d,teacher:0,plan:'',signal:false,begun:false,i:0,checked:false,shown:false,errors:0,tries:0,lastWrong:'',value:'',done:false,help:false,hint:0,flags:[],note:''};
  set(key,d);
 }
 // После разбора запись об опоре может быть единственным содержимым
 // черновика. Отложенная проверка начинает новую попытку с пустого поля.
 const firstReview=exam&&d.help&&stats(t).guided&&due(t)&&!stats(t).retry&&!d.value&&!d.plan&&!d.note&&!d.errors;
 if(repeat&&(d.done||firstReview))restart();
 const seq=tasks.indexOf(t),ts=t.steps;
 function moves(){
  return `<div class="actions" id="move">
   ${seq?btn(link(tasks[seq-1],exam),'← Назад'):''}
   ${btn('#map'+(exam?'':'/'+t.group),exam||!d.begun?'Все задачи':groups[t.group])}
   ${seq<tasks.length-1?btn(link(tasks[seq+1],exam),'Следующая →'):''}</div>`;
 }
 function firstMove(){
  main.innerHTML=`<div class="row topic"><div><p class="kicker">ЕГЭ профиль · №18 · ${idx(t)} / ${tasks.length}</p>
    <h1>С чего начнёшь?</h1></div>${explore(t)}</div>
   <div class="paper first18">
    <div class="question"><p class="condition">${math(t.problem)}</p></div>
    <div class="launch18">
     <label for="plan"><strong>Мой первый ход</strong></label>
     <p class="muted">Что проверишь первым и почему? Запиши здесь или в тетради.</p>
     <textarea id="plan" maxlength="1400" rows="2" placeholder="Моя идея…">${escape(d.plan)}</textarea>
     <div class="actions">
      <a class="btn primary" id="tryAlone" href="${link(t,true)}">Решить самостоятельно</a>
      <button id="beginSteps">Перейти к шагам</button>
      <button class="flat" id="methodHint" aria-expanded="${d.signal}" aria-controls="signal18">Нужна идея</button>
     </div>
     <div id="signal18" class="notice ok" role="status" hidden></div>
    </div>
   </div>${moves()}`;
  $('plan').oninput=()=>{d.plan=$('plan').value;save();};
  function signal(){
   if(d.signal)recordAid(t);
   $('tryAlone').textContent=readDraft(t,true).help?'Ввести итоговый ответ':'Решить самостоятельно';
   $('signal18').hidden=!d.signal;
   $('signal18').innerHTML=d.signal?`<strong>${math(t.method)}</strong>${math(t.signal)}`:'';
   $('methodHint').setAttribute('aria-expanded',String(d.signal));
   $('methodHint').textContent=d.signal?'Скрыть подсказку':'Нужна идея';
  }
  signal();
  $('methodHint').onclick=()=>{d.signal=!d.signal;d.help=true;save();signal();};
  $('tryAlone').onclick=()=>{
   const solo=readDraft(t,true);
   if(!solo.done&&d.plan)set('exam.'+t.id,{...solo,plan:d.plan});
  };
  $('beginSteps').onclick=()=>{
   d.plan=$('plan').value;d.begun=true;save();wrap();
   main.focus({preventScroll:true});window.scrollTo(0,0);
  };
 }
 function planLine(){
  const p=d.plan;
  return p?`<details class="plan18"><summary>Мой первый ход</summary><p class="pre">${escape(p)}</p></details>`:'';
 }
 function title(){
  return `<div class="row topic"><div><div class="kicker">ЕГЭ профиль · №18 · ${idx(t)} / ${tasks.length}</div>
   <h1>${exam?(d.help?'Решение с опорой':'Самостоятельная работа'):math(t.title)}</h1></div>
   <div class="actions">${btn(link(t,!exam),exam?'Разобрать по шагам':'Ввести итоговый ответ')}
   ${!exam&&['start','fold','cubic','geo2','geo5','geo8','length'].includes(t.id)?'<a class="btn" href="#plot" id="see">К графику ↓</a>':''}</div></div>`;
 }
 function note(){
  return `${planLine()}<label for="note"><strong>Моё обоснование</strong></label>
  <textarea id="note" maxlength="6000" placeholder="Можно писать здесь или в тетради.">${escape(d.note)}</textarea>`;
 }
 function noteEvents(){if($('note'))$('note').oninput=()=>{
  d.note=$('note').value;
  if(d.teacher||d.flags.some(Boolean)){
   d.teacher=0;d.flags=[false,false,false,false];
   main.querySelectorAll('[data-flag],#teacher18').forEach(el=>el.checked=false);
   if($('date18'))$('date18').textContent='';
   if($('proof'))$('proof').textContent='Запись изменилась. Сверь новую версию.';
   saveResult(t,{reflected:readDraft(t,!exam).flags.every(Boolean)});
  }
  save();
 };}
 function wrap(){
  if(!exam&&(d.done||d.begun))recordAid(t);
  if(d.done){finish();return;}
  if(!exam&&!d.begun){firstMove();return;}
  main.innerHTML=title()+`<div class="split"><div class="paper"><div class="question"><p class="condition">${math(t.problem)}</p></div><div id="step"></div></div>
   <aside class="side" aria-label="Материалы задачи">${exam?note()+`<p class="muted">Сначала запиши решение. Программа проверит только итоговый ответ. После этого сравни обоснование с образцом.</p>`:
   `<div id="plot" tabindex="-1"></div>
   <details id="why"><summary>Как выбрать метод</summary><h3>${math(t.method)}</h3><p>${math(t.signal)}</p></details>
   <details id="history"><summary>Уже доказано</summary><div id="past"></div></details>
   <details><summary>Черновик</summary>${note()}</details>`}</aside></div>${moves()}${explore(t)}`;
  if(!exam){
   const graph=mountPlot($('plot'),t.id);
   if($('see'))$('see').onclick=e=>{e.preventDefault();$('plot').focus();$('plot').scrollIntoView({block:'center'});};
   const why=$('why');
   why.open=d.signal;
   why.ontoggle=()=>{if(!why.isConnected)return;d.signal=why.open;if(d.signal)d.help=true;save();};
   $('history').open=!graph||d.i>0;
  }
  noteEvents();
  renderStep();
 }
 function expected(s){
  return (t.id==='q6'&&(exam||d.i===ts.length-1)?'|a| ∈ ':'')+s[1];
 }
 function renderStep(){
  const s=exam?[t.id==='q6'?'Запиши подходящие значения |a| или полное множество значений a.':`Введи все подходящие значения ${v(t)}.`,t.answer]:ts[d.i];
  const pick=s.length===7;
  const index=exam?undefined:d.i;
  const variable=parameterVariable(t,index);
  if(!exam){
   $('history').hidden=d.i===0;
   $('past').innerHTML=steps(t,d.i);
  }
  const previous=stats(t);
  const retry=previous.exam||previous.assisted||previous.guided;
  const prompt=exam?(d.help?'После подсказки или разбора':retry?'Повтор без подсказок':'Ответ без подсказок'):`Шаг ${d.i+1} из ${ts.length}`;
  const keyboard='−/;()[]{}∞∪|'.split('').map(k=>`<button type="button" data-k="${k}">${k}</button>`).join('');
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
   box.innerHTML=`<form id="entry"><input id="answer" type="text" aria-labelledby="question" aria-describedby="answer-format" autocomplete="off" maxlength="512" spellcheck="false" placeholder="Твой ответ" value="${escape(d.value)}">
    <p class="muted" id="answer-format" style="margin:8px 0;line-height:1.5">${escape(parameterVariableHint(variable))} Если в ответе несколько отдельных чисел, введи их через <strong>точку с запятой (;)</strong>. Например: <code>3;7</code> или <code>{3;7}</code>. Порядок не важен, фигурные скобки необязательны. Запятая используется для десятичных дробей.</p>
    <div class="keypad" aria-label="Символы для записи ответа">${keyboard}</div>
    <details><summary class="muted">Другие форматы ответа</summary><p class="muted">Дробь можно ввести как 1/2 или 0,5. Для промежутка используй, например, (−∞;3]. Объединение обозначай ∪ или U. Для параметра a можно писать 1 &lt; a ≤ 3 или |a| &lt; 2. Вычисли выражение до ввода.</p></details>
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
   const retry=d.tries>=2?'<button id="retryNote">Проверить в черновике</button>':'';
   if(exam){
    $('help').innerHTML=retry+(d.tries||d.hint?'<button id="getIdea">'+(d.hint?'Скрыть идею':'Открыть идею · с опорой')+'</button>':'');
    if($('getIdea'))$('getIdea').onclick=()=>{
     d.help=true;d.hint=d.hint?0:1;save();
     main.querySelector('h1').textContent='Решение с опорой';
     renderStep();
     $('getIdea').focus({preventScroll:true});
    };
   }else{
    $('help').innerHTML=retry+(pick?'<button id="hint" class="flat">Подсказка</button>':'')+
     (d.hint||d.tries>=2?'<button id="show">Разобрать этот шаг</button>':'');
    $('hint').textContent=d.hint?'Скрыть подсказку':'Подсказка';
    $('hint').setAttribute('aria-expanded',String(Boolean(d.hint)));
    $('hint').onclick=()=>{
     d.help=true;d.hint=d.hint?0:1;save();
     if(d.hint)say('С чего начать',s[2]);else $('feedback').textContent='';
     aids();
    };
    if($('show'))$('show').onclick=()=>{d.help=true;d.shown=true;save();ack(s,true);};
   }
   if($('retryNote'))$('retryNote').onclick=()=>{
    const details=$('note').closest('details');
    if(details)details.open=true;
    $('note').focus();
   };
  }
  if(d.hint)say('С чего начать',exam?t.signal:s[2]);
  aids();
  function submit(raw,b){
   if(d.checked||d.shown||d.done)return;
   if(!raw.trim()){say('Ответ пока пуст','Введи число или множество.');return;}
   if(pick?raw===s[1]:sameAnswer(raw,expected(s),variable)){
    d.checked=true;
    if(exam)complete();else{save();ack(s,false);}
    return;
   }
   const syntax=pick?'':parameterFormatError(raw,expected(s),variable);
   if(syntax){
    say('Проверь запись',syntax);
    $('answer').focus();return;
   }
   const repeated=d.lastWrong&&(pick?d.lastWrong===raw:sameAnswer(raw,d.lastWrong,variable));
   d.lastWrong=raw;d.errors++;d.tries++;d.hint=0;
   if(b){b.classList.add('bad');b.setAttribute('aria-invalid','true');}
   const typical=!exam&&(pick?raw===s[4]:sameAnswer(raw,s[4]));
   const message=exam&&!d.help?'Ответ не совпал. Проверь последнее преобразование и ограничения задачи.':
    typical?s[5]:pick?s[2]:formatFeedback(raw,expected(s),variable);
   if(!exam&&(typical||pick||d.tries>=2))d.help=true;
   const issue=exam?'Перепроверь итоговое множество и границы.':s[0];
   saveResult(t,{retry:true,err:exam?0:d.i+1,mistake:issue});
   save();
   say(repeated?'Получился тот же ответ':d.tries>=2?'Проверь ещё один шаг':'Попробуй ещё раз',message);
   if(d.tries>=2){
    const action=parameterRetry(t,index);
    const clue=!exam&&message!==s[2]&&d.tries===2?s[2]+' ':'';
    $('feedback').innerHTML+='<span class="retry18">'+math(clue+action)+'</span>';
   }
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
   d.i++;d.checked=false;d.shown=false;d.hint=0;d.tries=0;d.lastWrong='';d.value='';save();renderStep();
   if($('step').getBoundingClientRect().top<0)$('step').scrollIntoView({block:'start'});
  };
 }
 function complete(){
  const r=stats(t);
  d.done=true;
  save();
  saveResult(t,{guided:r.guided+Number(!exam),exam:r.exam+Number(exam&&!d.help),assisted:r.assisted+Number(exam&&d.help),retry:false,due:Date.now()+(exam&&!d.help?3:1)*day,err:0,mistake:''});
  finish();
 }
 function finish(){
  const after=tasks[seq+1];
  const [peers,first,second]=coaching[t.id];
  const related=peers.split(' ').map(id=>idMap.get(id));
  const fresh=related.find(u=>!stats(u).exam&&!stats(u).guided&&!get('work.'+u.id)&&!get('exam.'+u.id))||
    related.find(u=>!stats(u).exam)||related[0];
  const checks=[first,second,'Почему полученные условия и необходимы, и достаточны?',`Записан ли полный ответ для ${t.id==='q3'?'x':'a'}?`];
  const r=stats(t);
  const repeated=r.exam>1||r.guided||r.assisted;
  const verdict=!exam?(d.help?'Шаги пройдены с помощью.':'Все шаги пройдены.'):
   d.help?'Итоговый ответ получен с опорой. Повтори задачу завтра.':
   d.errors?'Ответ исправлен после проверки.':
   repeated?'На повторении ответ принят без подсказок.':'Ответ принят с первой попытки.';
  const previous=get('previous.'+key)||{};
  const prev=[text(previous.plan,1400),text(previous.note,6000)].filter(Boolean).join('\n');
  main.innerHTML=`<div class="article"><p class="kicker">Задача ${idx(t)} · ${exam?'Итоговый ответ верен':'Разбор завершён'}</p>
   <h1>${math(t.title)}</h1><p class="condition">${math(t.problem)}</p>
   <div class="notice ok"><strong>${v(t)} ${/[({[∪]/.test(t.answer)?'∈':'='} ${math(t.answer)}</strong>${verdict} ${d.errors?`Ошибочных попыток — ${d.errors}.`:''}</div>
   ${axis(t)}<section class="result">
    <h2>Проверь своё доказательство</h2>
    <p class="muted">Программа проверила ${exam?'итоговый ответ':'ответы на шагах'}. Отметь вопросы, на которые есть ответ в твоей записи.</p>
    ${planLine()}
    ${prev?`<details class="plan18"><summary>Предыдущая запись</summary><p class="pre">${escape(prev)}</p></details>`:''}
    <details class="plan18" ${d.note?'open':''}><summary>Моё обоснование</summary>
     <textarea id="note" aria-label="Моё обоснование" maxlength="6000" placeholder="Допиши здесь или в тетради.">${escape(d.note)}</textarea>
    </details>
    ${checks.map((s,i)=>`<label><input type="checkbox" data-flag="${i}" ${d.flags[i]?'checked':''}>${math(s)}</label>`).join('')}
    <p id="proof" class="muted" role="status"></p>
    <label><input type="checkbox" id="teacher18" ${d.teacher?'checked':''}> Преподаватель прочитал моё решение <span id="date18"></span></label>
    <small>Отметь после обсуждения на уроке. Запись останется в этом браузере.</small>
    <details class="box" id="sample"><summary>Образец решения по шагам</summary>${steps(t,ts.length)}</details>
    <details class="box" id="alternative"><summary>${compare[t.id]?'Сравнить два способа':'Другой ход или проверка'}</summary>
     ${compare[t.id]?`<p><strong>${math(t.method)}.</strong> ${math(compare[t.id])}</p>`:''}
     <p>${math(t.alt)}</p></details>
    </section>
    <div class="actions">${btn(repeatLink(fresh,true),`Похожая задача · №${idx(fresh)}`,true)}
    ${after?btn(link(after,exam),'Следующая →'):btn('#review','Повторить')}
    ${btn('school.html#review','План повторения')}<button id="again">Пройти заново</button>${btn('#map','Все задачи')}</div>${explore(t)}</div>`;
  noteEvents();
  const count=()=>{$('proof').textContent=`Самопроверка · отмечено ${d.flags.filter(Boolean).length} из 4. ${d.flags.filter(Boolean).length===4?'Сверь запись с образцом.':'Дополни пропущенные обоснования.'}`;};
  count();
  const date=()=>$('date18').textContent=d.teacher?' · '+new Date(d.teacher).toLocaleDateString('ru-RU'):'';
  date();$('teacher18').onchange=()=>{d.teacher=$('teacher18').checked?Date.now():0;save();date();};
  main.querySelectorAll('[data-flag]').forEach(b=>b.onchange=()=>{
   d.flags[+b.dataset.flag]=b.checked;save();count();
   const other=readDraft(t,!exam);
   saveResult(t,{reflected:d.flags.filter(Boolean).length===4||other.flags.every(Boolean)});
  });
  $('again').onclick=()=>{restart();wrap();window.scrollTo(0,0);};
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
