/* The student checks a single argument in the original problem, then changes
   the conditions. The notebook stores attempts, not grades for written work. */
(function(root){
'use strict';
const rows=root.Profile19ProofCases,extra=root.Profile19Extensions,base='#work19/proof';
if(!rows||!extra)return;
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
// The first 66 source questions use plain-text fractions. Only the
// numeric and single-variable forms present there should be stacked.
const fractionText=x=>String(x??'').replace(/\((\d+n \+ \d+)\)\/\((\d+n \+ \d+)\)/g,'⟦$1|$2⟧')
 .replace(/\b(\d+|p|N)\/(\d+|n|x|y|q|S)\b/g,'⟦$1|$2⟧');
const math=x=>esc(fractionText(x)).replace(/⟦([^⟦⟧|]+)\|([^⟦⟧|]+)⟧/g,(_,u,v)=>'<span class="x-frac"><span>'+u+'</span><span class="x-over">/</span><span>'+v+'</span></span>');
const norm=x=>String(x??'').toLowerCase().replace(/ё/g,'е').replace(/[−–]/g,'-').trim();
const clean=(x,n=80)=>typeof x==='string'?x.slice(0,n):'';
const button=(name,text,cl='chip',props='')=>'<button type="button" data-pf="'+name+'" class="'+cl+'" '+props+'>'+text+'</button>';
const link=(to,text,cl='chip')=>'<a class="'+cl+'" href="'+to+'">'+esc(text)+'</a>';
const deep=root.Profile19ProofLabs||{};
const path=n=>base+'/'+n;
const lab=n=>base+'/deep/'+n;
const fmt=n=>'№'+String(n).padStart(2,'0');
const accomplished=s=>s?.done||s?.previous>0;
const key=n=>'proof.v1.'+n;
const isDeep=n=>Object.prototype.hasOwnProperty.call(deep,n);
function info(row,a){
 const {n,part}=row;
 const t=a.tasks[n-1]||extra[n-1-a.tasks.length];
 const old=n<=a.tasks.length;
 return {row,n,part,t,source:old?a.url(t,'learn',part):'#work19/more/'+t.id,
  tryIt:old?'#work19/explore/'+t.id:'#work19/more/'+t.id,
  title:t.title,text:old?t.intro:t.story,ask:old?t.parts[part].q:part===2?t.ask:t.parts[part][0],
  tags:old?a.methods(t):[t.method],level:t.level,old};
}
const place=(p,a)=>fmt(p.n)+a.letters[p.part]+')';
function backTo(p,from,a){
 const ix=/^from([0-2])(s?)$/.exec(from);
 if(p.old&&ix)return a.url(p.t,ix[2]?'solo':'learn',+ix[1]);
 const more=/^more([A-Z]\d{1,3})(s?)$/.exec(from);
 if(more&&(p.old?more[1].slice(0,-1)===p.t.id&&root.Profile19Witness?.[more[1]]:more[1]===p.t.id))
  return '#work19/more/'+more[1]+(more[2]?'/solo':'');
 return p.source;
}
function action(n,from){
 const r=rows[n-1];if(!r)return '';
 return '<div class="pf-actions noprint">'+link(path(n)+'/'+from,'Проверить довод · '+fmt(n)+'абв'[r.part]+')')+
  (isDeep(n)?link(lab(n),deep[n].short+' →'):'')+'</div>';
}
function start(read){
 const n=rows.reduce((s,r)=>s+(accomplished(read(key(r.n)))?1:0),0);
 return link(base,'Проверить довод · '+n+' из '+rows.length,'pf-go');
}
// Written sheets are separate from the three automatically checked steps.
// Stable pairs of tasks: the second sheet can be solved three days later.
const paperPath=base+'/write';
const papers=[
 [
  'НОД двух натуральных чисел равен 7, а НОК равен 1176. Найди наименьшую возможную сумму этих чисел.',
  '203',
  'После деления на 7 остаются взаимно простые множители 168. Блоки 8, 3, 7 неделимы между множителями. Все пары без учёта порядка — (1, 168), (3, 56), (7, 24), (8, 21). Минимум дают числа 56 и 147.',
  'Обоснована минимальность суммы. Приведён пример с указанными НОД и НОК.'
 ],
 [
  'У двух натуральных чисел НОК равен 1260, а НОД равен 9. Какой наименьшей может быть их разность, если из большего вычитают меньшее?',
  '117',
  'После деления на 9 получаются взаимно простые множители 140. Распределяем блоки 4, 5, 7. Пары без учёта порядка — (1, 140), (4, 35), (5, 28), (7, 20). Последняя даёт минимум 9 · (20 − 7) = 117. Это числа 63 и 180.',
  'Доказана невозможность меньшей разности и проверена подходящая пара.'
 ],
 [
  'У трёхзначного числа все цифры ненулевые и разные. Их сумма равна 13. Если записать цифры в обратном порядке, число уменьшится на 396. Найди все такие исходные числа.',
  '571, 652, 814',
  'Пусть цифры по порядку равны a, b, c. Разность равна 99(a − c), поэтому a = c + 4, b = 9 − 2c. При c от 1 до 5 получаются 571, 652, 733, 814 и отрицательное b. В числе 733 есть повтор.',
  'Учтены все допустимые цифры, повторы исключены. Проверены найденные числа.'
 ],
 [
  'Запись трёхзначного числа прочли справа налево и получили число на 297 меньше исходного. Все цифры исходного числа ненулевые, различны и в сумме дают 17. Сколько есть таких исходных чисел?',
  '4',
  'Для цифр a, b, c верно 99(a − c) = 297. Тогда a = c + 3, b = 14 − 2c. Из ограничений на цифры получаем 3 ≤ c ≤ 6. Подходят 683, 764, 845 и 926.',
  'Объяснены границы перебора, проверены ограничения и подсчитаны числа.'
 ],
 [
  'Нужно упаковать 173 детали в коробки на 7 и на 11 деталей. Каждая взятая коробка заполняется целиком. Какое наименьшее количество коробок понадобится?',
  '19',
  'Пусть y коробок вмещают по 11 деталей. Остаток 173 − 11y кратен 7, поэтому y даёт остаток 3 при делении на 7. При 0 ≤ y ≤ 15 возможны 3 и 10. Тогда маленьких коробок 20 или 9. Из сумм 23 и 19 выбираем меньшую.',
  'Подходящая упаковка указана. Доказано, почему меньшего числа коробок недостаточно.'
 ],
 [
  '245 открыток раскладывают по 8 или по 13 в пакет. Пустых мест нет. Найди все возможные пары количеств маленьких и больших пакетов.',
  '(29, 1), (16, 9), (3, 17)',
  'Пусть y пакетов содержат по 13 открыток. Из делимости 245 − 13y на 8 следует, что y даёт остаток 1 при делении на 8. При 0 ≤ y ≤ 18 это 1, 9, 17. Делим остаток открыток на 8 и получаем 29, 16, 3.',
  'Получены все неотрицательные целые решения. Обоснована полнота списка.'
 ],
 [
  'Из целых чисел от 1 до 41 включительно выбирают несколько разных чисел. Никакие два выбранных числа не должны давать в сумме 42. Какое наибольшее количество чисел можно выбрать?',
  '21',
  'В 20 парах от (1, 41) до (20, 22) можно взять не более одного числа из каждой. Остаётся ещё число 21. Все числа от 1 до 21 подходят, наибольшая сумма двух разных равна 41.',
  'Обоснована верхняя граница, учтена середина. Приведён допустимый набор этой длины.'
 ],
 [
  'На карточках по одному записаны числа от 1 до 38, каждое ровно один раз. Сколько карточек как минимум нужно убрать, чтобы никакие две оставшиеся не давали сумму 37?',
  '18',
  'Из каждой пары (1, 36), …, (18, 19) придётся убрать хотя бы одну карточку. Числа 37 и 38 пары не имеют. Достаточно убрать числа от 1 до 18. Наименьшая оставшаяся сумма равна 19 + 20 = 39.',
  'Доказано необходимое число удалений, предъявлен способ убрать ровно столько карточек.'
 ],
 [
  'На доске пара (2, 5). За ход одно число увеличивают на 2, а другое уменьшают на 1. Можно ли получить пару (14, 8)? А пару (13, 9)? Порядок чисел важен.',
  'Да, нет',
  'Если 9 раз увеличить первое число и 6 раз второе, получится (14, 8). Разность чисел меняется на 3 или −3. В начале она кратна 3, а 13 − 9 = 4 не кратно 3.',
  'Приведена достижимая последовательность ходов и исключена возможность второй цели при любом числе ходов.'
 ],
 [
  'Было записано (4, 6). В каждом ходе одно число уменьшают на 1, а другое увеличивают на 2. Достижима ли пара (13, 10)? А пара (12, 11)? Менять числа местами нельзя.',
  'Нет, да',
  'Разность всегда даёт тот же остаток при делении на 3, что и −2. Разность 13 − 10 равна 3, что невозможно. Если 7 раз увеличить первое число и 6 раз второе, получим (12, 11).',
  'Доказана невозможность первой цели, проверена последовательность ходов для второй.'
 ],
 [
  'На доске 5 × 7 закрашивают клетки. Никакие две закрашенные клетки не должны иметь общей стороны. Сколько клеток можно закрасить самое большее?',
  '18',
  'Змейка проходит все 35 клеток по строкам в чередующихся направлениях. Объединим последовательные клетки в 17 непересекающихся пар. В каждой закрашена максимум одна. С учётом оставшейся клетки получаем 18. Подходит шахматная раскраска с закрашенными углами.',
  'Доказана верхняя граница и описан рисунок, на котором она достигается.'
 ],
 [
  'У доски 6 строк и 7 столбцов. Сколько клеток нужно закрасить как минимум, чтобы в каждой паре клеток с общей стороной была хотя бы одна закрашенная?',
  '21',
  'Разобьём каждый столбец на три пары соседних клеток. В каждой из 21 непересекающейся пары нужна закрашенная клетка. Шахматная раскраска с 21 закрашенной клеткой подходит и для горизонтальных, и для вертикальных пар.',
  'Обоснована нижняя граница и проверены оба направления в примере.'
 ],
 [
  'Сумма пяти различных нечётных натуральных чисел равна 101. Каким наибольшим может быть самое маленькое из пяти чисел?',
  '15',
  'При наименьшем числе m сумма не меньше m + (m + 2) + (m + 4) + (m + 6) + (m + 8) = 5m + 20. Значит, m ≤ 16, а в силу нечётности m ≤ 15. Подходит набор 15, 17, 19, 21, 29.',
  'Учтены различие и нечётность всех чисел, получена оценка и проверен пример.'
 ],
 [
  'Сумма пяти различных чётных натуральных чисел равна 108. Каким наименьшим может быть самое большое из этих чисел?',
  '26',
  'При наибольшем числе M сумма не превосходит 5M − 20, так как соседние по величине числа отличаются хотя бы на 2. Отсюда 5M ≥ 128, поэтому M ≥ 26. Пример — 16, 20, 22, 24, 26.',
  'Доказана нижняя граница максимума и проверен набор пяти разных чётных чисел.'
 ],
 [
  'В первой группе 10 школьников, средний результат равен 27 баллам. Во второй группе 8 школьников, средний результат равен 18 баллам. Один ученик перешёл из первой группы во вторую, после чего средние сравнялись. Сколько баллов у перешедшего ученика?',
  '63',
  'Сумма баллов осталась равна 270 + 144 = 414. Общее среднее равно 23. В первой группе девять человек набрали 9 · 23 = 207, поэтому ушедший набрал 270 − 207 = 63. Проверка второй группы даёт 144 + 63 = 207.',
  'Рассмотрены новые размеры групп, найдена величина переноса и проверено равенство средних.'
 ],
 [
  'В одной коробке 9 деталей средней массой 25 г. В другой 6 деталей средней массой 15 г. Деталь из первой коробки переложили во вторую, и средние массы в коробках сравнялись. Найди массу этой детали.',
  '57 г',
  'Общая масса равна 225 + 90 = 315 г, средняя — 21 г. В первой коробке осталось 8 · 21 = 168 г. Перенесли 225 − 168 = 57 г. Во второй теперь 90 + 57 = 147 г на 7 деталей.',
  'Корректно изменены оба количества, получено и проверено одно значение массы.'
 ],
 [
  'Найди наименьшее трёхзначное число с различными цифрами, произведение которых равно 72.',
  '189',
  'В разряде сотен возможна цифра 1. Тогда произведение двух оставшихся цифр равно 72. Меньшая из них не меньше 8, потому что большая не превосходит 9. Цифры 8 и 9 подходят именно в таком порядке для минимума.',
  'Проверено произведение, исключены меньшие сотни или десятки.'
 ],
 [
  'Какое наименьшее трёхзначное число можно записать тремя различными цифрами с произведением 120?',
  '358',
  'Первая цифра не 1, ведь даже 9 · 8 < 120. Если первая цифра 2, то произведение двух других 60. Меньший множитель может быть только 7 или меньше, но 7 не делит 60, а при 6 и меньше второй множитель не меньше 10. При первой цифре 3 остаётся 40. Меньшая цифра не меньше 5, и 5 · 8 = 40.',
  'Исключены меньшие начальные цифры. Проверены порядок и произведение найденных цифр.'
 ],
 [
  'В ряд записаны 14 натуральных чисел. Сумма любых трёх подряд равна 12. Первое число 3, последнее 5. Найди сумму всех чисел.',
  '56',
  'При сдвиге тройки на одну позицию выбывшее число равно добавленному. Значит, каждая тройка повторяется через три места. Четырнадцатое число равно второму. За четырьмя тройками следуют 3 и 5. Сумма равна 4 · 12 + 3 + 5. Повторяется тройка 3, 5, 4.',
  'Периодичность доказана или дано иное обоснование последних двух чисел, все числа учтены.'
 ],
 [
  'Выписаны 17 натуральных чисел, первое 6, последнее 7. Каждые три соседних числа в сумме дают 17. Найди сумму чисел на всех нечётных местах.',
  '51',
  'Из равенства сумм соседних троек следует, что числа повторяются через три места. Семнадцатое равно второму. Тройка равна 6, 7, 4. На нечётных местах стоят три тройки вида 6, 4, 7. Сумма равна 3 · 17.',
  'Выведено повторение чисел и учтены все девять нечётных позиций.'
 ],
 [
  'В тесте 25 вопросов. За правильный ответ дают 4 балла, за ошибку снимают 1, пропуск даёт 0. Участник набрал 61 балл. а) Мог ли он ответить правильно 16 раз? б) Мог ли он ответить на все вопросы? в) Найди все возможные количества пропусков.',
  'а) Да. б) Нет. в) 1 и 6',
  'Пусть верных ответов x, ошибок y. Тогда y = 4x − 61 ≥ 0 и x + y ≤ 25. Получаем 16 ≤ x ≤ 17. Тройки (верные, ошибки, пропуски) равны (16, 3, 6) и (17, 7, 1). Обе дают 61 балл. Пропусков не может быть ноль.',
  'Показана возможность в а), доказана невозможность в б), перечислены и проверены все случаи в пункте в).'
 ],
 [
  'В тесте 30 вопросов. Правильный ответ даёт 5 баллов, ошибка отнимает 2, пропуск даёт 0. Участник набрал 82 балла. а) Мог ли он совершить 5 ошибок? б) Мог ли он пропустить один вопрос? в) Найди все возможные количества правильных ответов.',
  'а) Нет. б) Да. в) 18 и 20',
  'Пусть верных ответов x, ошибок y. Тогда 5x − 2y = 82, поэтому x чётно, 5x ≥ 82. Из x + y ≤ 30 следует 7x ≤ 142. Остаются x = 18 и x = 20. Тройки (верные, ошибки, пропуски) равны (18, 4, 8) и (20, 9, 1). Обе дают 82 балла.',
  'Исключены 5 ошибок, проверен пример с одним пропуском, обоснована полнота списка ответов.'
 ],
 [
  'При каких натуральных n уравнение x² − nx + 36 = 0 имеет два различных натуральных корня?',
  '13, 15, 20, 37',
  'Корни в произведении дают 36, в сумме n. Пары различных множителей без учёта порядка — (1, 36), (2, 18), (3, 12), (4, 9). Пара (6, 6) не подходит. Для каждой другой пары уравнение раскладывается на два линейных множителя с этими корнями.',
  'Разобраны все пары, исключён двойной корень. Установлены и необходимость, и достаточность.'
 ],
 [
  'Уравнение x² − nx + 48 = 0 имеет два различных натуральных корня. Найди все возможные чётные натуральные значения n.',
  '14, 16, 26',
  'Произведение корней равно 48, сумма равна n. При чётной сумме корни одной чётности. Оба чётны, поскольку произведение чётно. Подходят только пары (2, 24), (4, 12), (6, 8). Каждая пара даёт разложение на два линейных множителя.',
  'Обоснованы ограничения на чётность и проверены все подходящие делители. Для найденных сумм проверены корни.'
 ]
];
const full=root.Profile19Papers||{};
const fullIds=Object.keys(full).map(Number).sort((a,b)=>a-b);
const briefTopics=['НОД и НОК','Перестановка цифр','Упаковка','Запрещённые суммы','Ходы и разность','Клетки доски','Разные числа с заданной суммой','Изменение среднего','Произведение цифр','Соседние тройки','Тест с пропусками','Корни уравнения'];
const paperUrl=id=>paperPath+'/'+id;
const paperKey=id=>'written.v1.'+id;
const paperTime=3*86400000;
const paperRead=(a,id)=>{
 const raw=a.read(paperKey(id));
 const attempts=Array.isArray(raw?.attempts)?raw.attempts.filter(r=>typeof r?.text==='string'&&r.text.trim()&&Number.isFinite(r.time)):[];
 const parts=Array.from({length:3},(_,j)=>clean(raw?.parts?.[j],8000));
 return {attempts,draft:clean(raw?.draft,full[id]?24200:8000),editing:!attempts.length||raw?.editing===true,parts};
};
function retryDate(a,id){
 if(id%2||paperRead(a,id).attempts.length)return 0;
 const prior=paperRead(a,id-1).attempts.at(-1);
 return prior?prior.time+paperTime:0;
}
function nextPaper(a,first){
 const one=paperRead(a,first),two=paperRead(a,first+1);
 if(one.draft)return first;
 if(two.draft)return first+1;
 return one.attempts.length&&!two.attempts.length?first+1:first;
}
// Only direct links with a recognisable mathematical connection. For other
// cases let the learner select a topic instead of inferring it from a letter.
const relatedPairs={
 1:[1,3,6,19,20,46,92,105,112],3:[8,10,11,13,57,99],5:[15,18,53],
 7:[26,75],9:[29,30,31,32,35,85,86,89],11:[39,79,81],13:[22,23,25,43,45,59,67,69],
 15:[54],17:[12,47,55,56,58,97],19:[14,60],21:[63,64,65,66],23:[48],
 25:[16,78,104,109],27:[9,98],29:[28,36,74,77],31:[7,61,91],
 33:[51,52],35:[113],37:[4,5,21,24,33,40,50,62,93,95,103,107,108],39:[37,82,83]
};
function relatedPaper(p,a){
 const first=Number(Object.keys(relatedPairs).find(id=>relatedPairs[id].includes(p.n)));
 if(!first||(!full[first]&&!papers[first-1]))return link(paperPath,'Выбрать письменную задачу','button');
 const id=nextPaper(a,first),topic=full[id]?.topic||briefTopics[Math.floor((id-1)/2)];
 return link(paperUrl(id),'Написать решение без подсказок · '+topic,'button');
}
const dateLabel=time=>new Date(time).toLocaleDateString('ru-RU');
const repeatLabel=(a,id)=>{
 const due=retryDate(a,id);
 return !due?'Другое условие':Date.now()>=due?'Пора повторить':'Повторить с '+dateLabel(due);
};
function paperIndex(el,a){
 let draft=0,due=0,empty=0;
 function card(id){
  const r=paperRead(a,id),repeat=retryDate(a,id);
  if(!draft&&r.draft)draft=id;
  if(!due&&!r.draft&&repeat&&Date.now()>=repeat)due=id;
  if(!empty&&!r.attempts.length&&id%2)empty=id;
  const caption=r.draft?'Продолжить запись':r.attempts.length?'Работ для учителя · '+r.attempts.length:id%2?'Написать решение':repeatLabel(a,id);
  return '<a href="'+paperUrl(id)+'"><b>Задача '+id+'</b><span>'+caption+'</span></a>';
 }
 function pair(id,topic){
  return '<div><strong>'+esc(topic)+'</strong>'+card(id)+card(id+1)+'</div>';
 }
 const exams=fullIds.filter(id=>id%2).map(id=>pair(id,full[id].topic)).join('');
 const brief=briefTopics.map((topic,i)=>pair(2*i+1,topic)).join('');
 const id=draft||due||empty;
 el.innerHTML='<div class="path">'+link(base,'← Все доводы')+link('#work19','К практикуму №19')+'</div>'+
  '<div class="pf-heading"><h1>№19 · Письменная работа</h1></div>'+
  '<p>Реши первую задачу пары без подсказок. Сохрани запись для учителя. Через три дня проверь себя на второй задаче. Открыть её можно и раньше.</p>'+
  (id?link(paperUrl(id),(draft?'Продолжить':due?'Повторить':'Начать')+' · задача '+id+' →','button'):'')+
  '<p class="mut">Записи хранятся в этом браузере отдельно от карточек. Учитель проверяет доказательства и выставляет баллы.</p>'+
  (exams?'<h2>Полные работы · а), б), в)</h2><p>В каждой работе три пункта. За обоснованные решения можно получить 1, 1 и 2 балла по учебным критериям.</p><div class="pf-exams">'+exams+'</div>':'')+
  '<h2>Практика по темам</h2><p>Здесь можно отработать отдельный приём. В задачах 21 и 22 есть все три пункта.</p>'+
  '<div class="pf-papers">'+brief+'</div><p class="mut" data-save>'+a.recall()+'</p>';
}
const partLabel=i=>'абв'[i]+')';
function written(el,a,id){
 const exam=full[id];
 const [task,answer,solution,criteria]=papers[id-1]||[];
 const q=s=>el.querySelector(s),printer=el.parentElement.querySelector('.print-only');
 const k=paperKey(id),read=()=>JSON.stringify(a.read(k));
 let baseline=read(),s=paperRead(a,id),selected=s.attempts.length-1;
 const title='№19 · Письменная работа '+id;
 const attempt=()=>s.attempts[selected];
 const studentText=()=>s.editing?s.draft:attempt().text;
 const statement=exam?[exam.story,...exam.questions.map((v,j)=>partLabel(j)+' '+v)]:[task];
 const stem=statement.map(p=>'<p>'+math(p)+'</p>').join('');
 const copyText=()=>['MathExam · '+title,s.editing?'Черновик':'Попытка '+(selected+1)+' · '+dateLabel(attempt().time),
  ...statement,'Моё решение',studentText(),'Доказательство проверяет учитель.'].join('\n\n');
 function save(){
  if(read()!==baseline){
   q('[data-write-warning]').hidden=false;
   return false;
  }
  a.write(k,s);baseline=read();
  return true;
 }
 function rubric(){
  if(!exam)return '<section><h2>Критерии</h2><p>'+esc(criteria)+'</p><p>Возможное решение. '+math(solution)+'</p><p>Ответ. '+esc(answer)+'</p><p>Другой верный способ также принимается.</p></section>';
  return '<section class="pf-key"><h2>Для учителя · учебная шкала 1 + 1 + 2</h2>'+
   '<p>Каждый критерий даёт один балл за обоснованный вывод. В пункте в) оцениваются два действия. Принимайте и другие верные способы.</p>'+
   exam.solutions.map((sol,j)=>'<div><h3>'+partLabel(j)+' '+esc(exam.answers[j])+' · '+(j===2?'до 2 баллов':'1 балл')+'</h3>'+
    '<p>'+math(sol)+'</p>'+exam.criteria.slice(j,j===2?4:j+1).map(c=>'<p class="pf-point">□ 1 балл. '+esc(c)+'</p>').join('')+'</div>').join('')+'</section>';
 }
 function printView(teacher=false){
  const text=studentText();
  const label=teacher?'Лист проверки для учителя':s.editing?(text.trim()?'Черновик':'Лист для решения'):'Работа для проверки';
  printer.innerHTML='<article class="pf-report"><h1>'+title+'</h1><p><b>'+label+'</b>'+(s.editing?'':' · попытка '+(selected+1)+' · '+dateLabel(attempt().time))+'</p>'+
   '<p>Ученик ________________________________ &nbsp; Дата ____________</p>'+stem+'<p>Обоснуйте ответ.</p>'+
   (text.trim()?'<div class="pf-saved">'+esc(text)+'</div>':'<div class="pf-paper-space"></div>')+
   (teacher?rubric():'')+
   '<section class="pf-grade"><h2>Заполняет учитель</h2>'+(exam?'<p>а) ____ из 1 &nbsp; б) ____ из 1 &nbsp; в) ____ из 2 &nbsp; Всего ____ из 4</p>':'<p>Ответ ____________________ &nbsp; Полнота обоснования ____________________</p>')+
   '<p>Что доработать ____________________________________________________</p><p>Подпись __________________ &nbsp; Дата ____________</p></section></article>';
 }
 function bindReport(){
  const status=q('[data-report-state]');
  const note=msg=>{status.textContent=msg};
  const text=copyText(),filename='MathExam-19-'+id+'-'+(selected+1)+'.txt';
  q('[data-pf="download"]').onclick=()=>{
   const address=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/plain;charset=utf-8'}));
   const anchor=document.createElement('a');anchor.href=address;anchor.download=filename;
   document.body.append(anchor);anchor.click();anchor.remove();
   root.setTimeout(()=>URL.revokeObjectURL(address),30000);
   note('Прикрепи файл '+filename+' к сообщению учителю.');
  };
  q('[data-pf="copy"]').onclick=async()=>{
   try{await root.navigator.clipboard.writeText(text);note('Скопировано. Вставь текст в сообщение учителю.')}
   catch{
    note('Скопируй выделенный текст и вставь его в сообщение учителю.');
    const area=q('[data-report-copy]');area.hidden=false;area.value=text;area.focus();area.select();
   }
  };
  const share=q('[data-pf="share"]');
  if(share)share.onclick=async()=>{
   try{await root.navigator.share({title,text});note('Проверь отправку в выбранном приложении.')}
   catch(error){note(error.name==='AbortError'?'Отправка отменена.':'Можно скопировать текст или скачать файл для учителя.')}
  };
 }
 function paint(){
  const history=s.attempts.length;
  const inputs=exam?exam.questions.map((question,i)=>'<label class="pf-part"><b>'+partLabel(i)+' '+math(question)+'</b>'+
    '<textarea rows="'+(i===2?5:3)+'" maxlength="8000" data-paper-part="'+i+'" '+(i===0?'data-write-text':'')+' placeholder="Запиши рассуждение и ответ."></textarea></label>').join(''):
    '<label>Решение и ответ<textarea data-write-text rows="8" required maxlength="8000" placeholder="Запиши все рассуждения или распечатай лист."></textarea></label>';
  el.innerHTML='<div class="path">'+link(paperPath,'← Все письменные задачи')+link(base,'К карточкам')+'</div>'+
   '<div class="pf-heading"><h1>'+title+'</h1></div><section class="box pf-stem">'+stem+
   '<b>'+(exam?'Обоснуй каждый ответ.':'Обоснуй ответ.')+' Можно выбрать любой способ.</b></section>'+
   '<section class="box pf-writing">'+(history?'<label>Мои записи<select data-write-select>'+s.attempts.map((r,i)=>'<option value="'+i+'">Попытка '+(i+1)+' · '+dateLabel(r.time)+'</option>').join('')+
    (s.editing||s.draft?'<option value="draft">Черновик</option>':'')+'</select></label>':'')+
   (s.editing?'<form>'+inputs+
    '<p class="mut">'+(exam?'Можно сдать часть решения. Пустые пункты будут помечены как пропущенные. ':'')+'Для исправлений после сохранения начни новую попытку.</p>'+
    '<button type="submit">Сохранить для учителя</button></form>':
    '<p class="pf-saved">'+esc(attempt().text)+'</p><p role="status">Запись для проверки готова. Самостоятельно передай её учителю. Сайт не отправляет работу и не выставляет оценку.</p>'+
    '<div class="pf-actions">'+(root.navigator?.share?button('share','Поделиться','button'):'')+button('copy','Скопировать для учителя')+button('download','Скачать решение · TXT')+'</div>'+
    '<p role="status" data-report-state></p><textarea data-report-copy hidden readonly rows="6" aria-label="Текст для учителя"></textarea>')+
   '<div class="pf-actions">'+button('paper',s.editing&&!s.draft?'Распечатать условие':'Печать или PDF','button')+
    (s.editing?'':button('again',s.draft?'Продолжить черновик':'Новая попытка'))+'</div>'+
   '<div data-write-warning class="oops" role="alert" hidden>В другой вкладке запись изменилась. Скопируй свой текст или сохрани его в PDF до загрузки другой версии. '+button('refresh','Загрузить сохранённое')+'</div>'+
   '<small data-save>'+a.recall()+'</small></section>'+
   (s.editing?'':'<div class="pf-actions">'+link(paperUrl(id%2?id+1:id-1),id%2?repeatLabel(a,id+1)+' · задача '+(id+1):'К первой задаче пары')+'</div>'+
    '<details class="pf-notes"><summary>Для учителя</summary><p>В листе проверки есть ответ и пример доказательства. Отметку ставит учитель.</p>'+button('rubric','Печать с критериями')+
    (exam?'<details><summary>Посмотреть разбор и критерии</summary>'+rubric()+'</details>':'')+'</details>');
  const select=q('[data-write-select]');
  if(select){
   select.value=s.editing?'draft':String(selected);
   select.onchange=()=>{
    if(!q('[data-write-warning]').hidden){select.value=s.editing?'draft':String(selected);return}
    s.editing=select.value==='draft';if(!s.editing)selected=Number(select.value);paint();
   };
  }
  printView();
  q('[data-pf="paper"]').onclick=()=>{printView();root.print()};
  q('[data-pf="refresh"]').onclick=()=>written(el,a,id);
  if(s.editing){
   const areas=[...el.querySelectorAll('form textarea')];
   function update(){
    areas[0].setCustomValidity('');
    if(exam){
     s.parts=areas.map(v=>v.value);
     s.draft=s.parts.some(v=>v.trim())?s.parts.map((v,j)=>partLabel(j)+' '+(v.trim()||'Пропущено')).join('\n\n'):'';
    }else s.draft=areas[0].value;
    q('[data-pf="paper"]').textContent=s.draft.trim()?'Печать или PDF':'Распечатать условие';
    if(!save()&&select)select.disabled=true;
    printView();
   }
   areas.forEach((area,j)=>{area.value=exam?s.parts[j]:s.draft;area.oninput=update;});
   q('form').onsubmit=e=>{
    e.preventDefault();
    update();
    if(!s.draft.trim()){areas[0].setCustomValidity('Запиши решение перед сохранением.');areas[0].reportValidity();return}
    const prev=s;
    s={attempts:[...s.attempts,{time:Date.now(),text:s.draft}],draft:'',editing:false,parts:['','','']};
    if(!save()){s=prev;return}
    selected=s.attempts.length-1;paint();q('[data-pf="paper"]').focus();
   };
  }else{
   bindReport();
   q('[data-pf="again"]').onclick=()=>{s.editing=true;paint();q('[data-write-text]').focus()};
   q('[data-pf="rubric"]').onclick=()=>{printView(true);try{root.print()}finally{printView()}};
  }
 }
 paint();
}

function home(el,a,all){
 const records=new Map(all.map(p=>[p.n,a.read(key(p.n))]));
 const state=p=>records.get(p.n),due=p=>state(p)?.done&&!state(p).later&&Date.now()-state(p).finished>=3*86400000;
 const started=p=>!!state(p)?.started&&!state(p)?.done;
 const needs=p=>state(p)?.trouble&&!state(p).later;
 const priority=p=>due(p)?0:started(p)?1:!state(p)?.done?p.level+2:7;
 const recent=all.find(p=>p.n===a.read('proof.last'));
 const named=all.find(p=>p.n===67)||all[0];
 const first=all.find(due)||(recent&&started(recent)?recent:null)||all.find(started)||(!state(named)?.done?named:null)||
  all.slice().sort((p,q)=>priority(p)-priority(q))[0];
 const count=all.filter(p=>accomplished(state(p))).length;
 const address=p=>path(p.n)+(due(p)?'/review':'');
 el.innerHTML='<div class="path">'+link('#work19','← Практикум №19')+link('#work19/more/new','Оценка + пример')+'</div>'+
  '<section class="hero"><div><small>ПРАКТИКУМ №19 · '+count+' из '+all.length+'</small><h1>Какой довод верен?</h1>'+
  '<p>Найди ошибку, проверь один шаг и примени идею в новой задаче.</p></div>'+
  link(address(first),(due(first)?'Повторить без ответов':started(first)?'Продолжить':'Попробовать')+' '+fmt(first.n)+' →','button')+'</section>'+
  '<div class="pf-actions">'+link(paperPath,'Написать решение без подсказок →','button')+'<span>'+((papers.length+fullIds.length)/2)+' пар задач · проверяет учитель</span></div>'+
  '<section class="pf-research"><h2>Четыре опыта с изменёнными условиями</h2><div class="pf-labs">'+
  Object.entries(deep).map(([n,t])=>'<a href="'+lab(n)+'"><small>'+fmt(n)+(accomplished(a.read(key('d'+n)))?' · пройдено':'')+'</small><b>'+esc(t.short)+' →</b></a>').join('')+'</div></section>'+
  '<div class="tools"><label>Номер, тема или метод<input type="search" data-find maxlength="75" placeholder="Например, 22 или остатки"></label>'+
  '<label>Сложность<select data-lev><option value="">Любая</option><option value="1">Разминка</option><option value="2">Основной</option><option value="3">Сложный</option></select></label>'+
  '<label>Моя работа<select data-progress>'+['Все задачи','Ещё не пробовал','Продолжить','Были ошибки или помощь','Пора повторить через три дня','Проверены три шага'].map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')+'</select></label>'+
  '<label>Выбор задачи<select data-blind><option value="0">С названиями методов</option><option value="1">Без названий методов</option></select></label></div>'+
  '<div class="line"><b data-count role="status"></b>'+button('clear','Сбросить')+button('print','Печать заданий')+'</div>'+
  '<div class="pf-catalog"></div><p class="mut" data-save>'+a.recall()+'</p>';
 const q=s=>el.querySelector(s);
 const controls=['find','lev','progress','blind'].map(s=>q('[data-'+s+']'));
 const [find,lev,progress,blind]=controls, saved=a.read('proof.filters');
 controls.forEach((x,i)=>{const v=clean(saved?.[i]);if(i===0||[...x.options].some(o=>o.value===v))x.value=v});
 let selection=[];
 function show(){
  const words=norm(find.value).replace(/^№\s*/,'').split(/\s+/);
  selection=all.filter(p=>{
   if(lev.value&&p.level!==Number(lev.value))return false;
   if(![true,!state(p)?.started,started(p),needs(p),due(p),state(p)?.done][+progress.value])return false;
   const hay=norm([p.title,p.text,p.ask,...p.tags].join(' '));
   return words.every(w=>/^\d+$/.test(w)?Number(w)===p.n:hay.includes(w));
  });
  q('[data-count]').textContent=selection.length?'В подборке · '+selection.length:'Здесь пока нет задач. Измени фильтр.';
  q('[data-pf="print"]').hidden=!selection.length;
  q('.pf-catalog').innerHTML=selection.map(p=>{
   const status=due(p)?'Пора повторить':state(p)?.later?'Повторено':state(p)?.done?(needs(p)?'С разбором':'Три шага ✓'):started(p)?'Продолжить':['','Разминка','Основной','Сложный'][p.level];
   return '<a href="'+address(p)+'"><small>'+place(p,a)+' · '+status+'</small><strong>'+esc(p.title)+'</strong>'+
    (blind.value==='1'?'':'<span>'+esc(p.tags.slice(0,2).join(' · '))+'</span>')+'</a>';
  }).join('');
  a.write('proof.filters',controls.map(e=>e.value));
 }
 controls.forEach(e=>e.oninput=show);
 q('[data-pf="clear"]').onclick=()=>{find.value='';controls.slice(1).forEach(e=>e.selectedIndex=0);show()};
 q('[data-pf="print"]').onclick=()=>{
  el.parentElement.querySelector('.print-only').innerHTML=selection.map(p=>sheet(p,a,Math.random()<.5)).join('');root.print();
 };
 show();
}
function sheet(p,a,flip){
 const {row:r}=p;if(r.lab)return '<article class="print-item"><b>'+esc(p.title)+'</b><p>'+math(p.text)+'</p>'+r.questions.map(x=>'<p>'+math(x[0])+'</p>').join('')+'</article>';
 return '<article class="print-item"><b>'+place(p,a)+' '+esc(p.title)+'</b><p>'+math(p.text)+' '+math(p.ask)+'</p><p>Какой довод верен? Объясни ошибку в другом.</p>'+
  (flip?[r.trap,r.ok]:[r.ok,r.trap]).map((x,i)=>'<p>'+'АБ'[i]+'. '+math(x)+'</p>').join('')+
  '<p>'+math(r.fix[0])+'</p><p>'+math(r.change[0])+'</p></article>';
}
function lesson(el,a,all,p,from){
 const r=p.row,L=!!r.lab,id=L?'d'+p.n:p.n;
 const questions=L?r.questions:[null,r.fix,r.change],len=questions.length;
 const q=s=>el.querySelector(s),qa=s=>[...el.querySelectorAll(s)];
 const saved=a.read(key(id))||{};
 let baseline=JSON.stringify(saved);
 let state;
 const blank=()=>({done:false,started:false,step:0,flip:Math.random()<.5,wrong:[],hint:[],seen:[],values:[],passed:[],note:'',first:'',trouble:false,check:[],board:{}});
 function restore(){
  const s=blank();
  for(const k of ['started','done','trouble','flip','later'])if(typeof saved[k]==='boolean')s[k]=saved[k];
  for(const k of ['wrong','hint','seen','passed','check'])if(Array.isArray(saved[k]))s[k]=saved[k].slice(0,len+1).map(x=>x===true);
  s.values=questions.map((_,i)=>clean(saved.values?.[i]));
  s.note=clean(saved.note,1300);s.first=clean(saved.first,1300);
  s.finished=Number(saved.finished)||0;s.previous=Number(saved.previous)||0;
  s.step=Math.max(0,Math.min(len,Number.isInteger(saved.step)?saved.step:0));
  if(saved.board&&typeof saved.board==='object')s.board=saved.board;
  let count=0;
  for(const [i,cur] of questions.entries()){
   const v=norm(s.values[i]);
   const valid=!cur?v===(s.flip?'1':'0'):typeof cur[1]==='number'?/^[-+]?\d+$/.test(v)&&Number(v)===cur[1]:v===cur[1];
   s.passed[i]=s.passed[i]===true&&valid&&i===count;if(s.passed[i])count++;
  }
  s.done=count===len;
  s.step=Math.min(s.step,count);
  return s;
 }
 state=restore();
 function fresh(){
  const prev=state;state=blank();state.first=prev.note||prev.first;state.previous=prev.finished;
 }
 if(from==='review'&&state.done&&state.finished&&Date.now()-state.finished>=259200000)fresh();
 function save(){
  if(JSON.stringify(a.read(key(id))||{})!==baseline){
   const panel=q('[data-conflict]');
   if(panel){
    panel.hidden=false;
    panel.innerHTML='<p>Задача изменилась в другой вкладке. Эта попытка пока не сохранена. Скопируй нужный текст перед загрузкой другой записи.</p>'+button('load','Загрузить сохранённую запись')+button('keep','Сохранить эту попытку вместо неё');
    const current=JSON.stringify(a.read(key(id))||{});
    q('[data-pf="keep"]').onclick=()=>{baseline=current;panel.hidden=true;save()};
    q('[data-pf="load"]').onclick=()=>lesson(el,a,all,p,from==='review'?'':from);
   }
   return false;
  }
  state.started=true;
  a.write(key(id),state);
  baseline=JSON.stringify(state);
  if(!L)a.write('proof.last',id);
  return true;
 }
 function support(){
  state.trouble=true;
  if(!L){
   if(p.old)a.markHelp(p.t,p.part);
   a.write('proof.help.'+p.n,true);
  }
 }
 const returnTo=backTo(p,from,a);
 const labels=L?r.labels:['Довод','Проверка','Новая задача'];
 const source=()=>'<p>'+math(p.text)+'</p>'+(L?'':'<p class="pf-question"><b>'+a.letters[p.part]+')</b> '+math(p.ask)+'</p>');
 function shell(){
  el.innerHTML='<div class="path">'+link(base,'Все доводы')+link(returnTo,from&&from!=='review'?'Вернуться к задаче '+fmt(p.n):'Решить '+fmt(p.n))+
   (L?link(path(p.n),'Проверить довод'):link(p.tryIt,p.old?'Опыт к задаче':'К модели и примеру'))+'</div>'+
   '<div class="pf-heading"><div><small>'+(L?'ОПЫТ К ЗАДАЧЕ '+fmt(p.n):'ПРОВЕРЬ ДОВОД · '+place(p,a))+'</small><h1>'+esc(p.title)+'</h1></div>'+
   button('print','На бумаге')+'</div><div data-conflict class="oops" role="alert" hidden></div><nav class="pf-steps" aria-label="Шаги работы"></nav>'+
   '<div class="pf-grid"><div><section class="pf-stem box"></section><div data-board></div></div>'+
   '<div class="box pf-main" tabindex="-1"></div></div><p class="mut" data-save>'+a.recall()+'</p>';
  el.parentElement.querySelector('.print-only').innerHTML=sheet(p,a,state.flip);
  q('[data-pf="print"]').onclick=()=>root.print();
  if(L)r.mount(q('[data-board]'),state.board,b=>{state.board=b;save()});
 }
 function writeNote(){
  return '<details class="pf-notes" '+(state.note?'open':'')+'><summary>Моё обоснование</summary>'+
   '<label>Напиши, почему твой вывод верен.<textarea rows="3" maxlength="1300" data-note placeholder="Из условия следует… Значит…"></textarea></label>'+
   '<small>Черновик для сверки с учителем. Текст программа не оценивает.</small></details>';
 }
 function answerInput(cur,i){
  const binary=['да','нет'].includes(cur[1]);
  return '<h2 id="pf-q">'+math(cur[0])+'</h2><form autocomplete="off">'+(binary?
   '<div class="line">'+['да','нет'].map(v=>button(v,v==='да'?'Да':'Нет','chip','aria-pressed="'+(state.values[i]===v)+'"')).join('')+'</div>':'')+
   '<div class="pf-form"><input aria-labelledby="pf-q" maxlength="40" placeholder="'+(binary?'Да или нет':'Целое число')+'" '+
   (binary||cur[1]<0?'':'inputmode="numeric"')+'><button type="submit">Проверить</button></div></form>';
 }
 function feedback(status,cl){
  q('[data-message]').innerHTML=status;q('[data-message]').className=status?cl:'';
 }
 function paint(focus=false){
  const i=state.step,cur=questions[i],choose=!L&&i===0,finish=i===len;
  const moves=state.flip?[r.trap,r.ok]:[r.ok,r.trap];
  const choice=state.flip?'1':'0';
  const stem=q('.pf-stem');
  if(!L&&i===2){
   stem.innerHTML='<small>ЗАМЕНИМ УСЛОВИЕ</small><p>Проверь, что осталось прежним и что теперь придётся доказывать заново.</p><details><summary>Исходная задача</summary>'+source()+'</details>';
  }else stem.innerHTML='<small>'+(L?'УСЛОВИЕ ОПЫТА':'УСЛОВИЕ')+'</small>'+source();
  q('.pf-steps').innerHTML=labels.concat('Итог').map((label,j)=>button('to'+j,(state.passed[j]?'✓ ':j<len?j+1+'. ':'')+label,'chip',(j===i?'aria-current="step" ':'')+(j>0&&!state.passed[j-1]?'disabled':''))).join('');
  const panel=q('.pf-main');
  function go(index){if(index>0&&!state.passed[index-1])return;state.step=index;save();paint(true)}
  qa('.pf-steps button').forEach((b,j)=>b.onclick=()=>go(j));
  function bindNote(){
   const note=q('[data-note]');if(!note)return;
   note.value=state.note;
   note.oninput=()=>{state.note=note.value;save()};
  }
  if(finish){
   const next=all.find(t=>t.n!==p.n&&!a.read(key(t.n))?.done&&(p.tags.some(v=>t.tags.includes(v))||t.old===p.old&&t.t.id[0]===p.t.id[0]))||
    all.find(t=>t.n!==p.n&&!a.read(key(t.n))?.done)||all[p.n%all.length];
   const checks=L?r.checks:['Могу объяснить ошибку в другом доводе.','Объяснил, почему ключевой шаг допустим.','Проверил вывод для изменённого условия.'];
   panel.innerHTML='<small>САМОПРОВЕРКА</small><h2>'+(state.trouble?'Шаги пройдены с разбором':'В этой попытке все ответы верны сразу')+'</h2>'+
    '<p>Осталось обосновать решение своими словами.</p>'+writeNote()+
    '<div class="pf-checks">'+checks.map((v,j)=>'<label><input type="checkbox" '+(state.check[j]?'checked':'')+'>'+esc(v)+'</label>').join('')+'</div>'+
    '<details class="pf-notes"><summary>Сверить обоснование</summary>'+ (L?math(r.proof):'<p>'+math(r.why)+'</p><p>'+math(r.fix[3])+'</p><p>'+math(r.change[3])+'</p>')+'</details>'+
    (state.first?'<details><summary>Мой предыдущий довод</summary><p class="pf-saved">'+esc(state.first)+'</p></details>':'')+
    '<div class="pf-actions">'+relatedPaper(p,a)+(!L&&isDeep(p.n)?link(lab(p.n),deep[p.n].short+' →','button'):'')+link(returnTo,'К исходной задаче')+link(path(next.n),'Следующий довод →','button')+'</div>'+
    '<p class="mut">При повторе ответы скроются, предыдущий довод останется для сравнения.</p>'+button('retry','Пройти заново');
   bindNote();qa('.pf-checks input').forEach((b,j)=>b.onchange=()=>{state.check[j]=b.checked;save()});
   q('[data-pf="retry"]').onclick=()=>{
    const prev=state;fresh();if(!save()){state=prev;return}shell();paint(true);
   };
  }else{
   const unpack=choose?'Какой довод верен?':cur[0];
   panel.innerHTML='<small>'+(L?'ШАГ '+(i+1)+' ИЗ '+len:['СРАВНИ','ПРОВЕРЬ КЛЮЧЕВОЙ ШАГ','ПРИМЕНИ ИДЕЮ'][i])+'</small>'+
    (choose?'<h2>'+unpack+'</h2><div class="pf-options">'+moves.map((v,j)=>button('pick'+j,'<b>'+'АБ'[j]+'</b><span>'+math(v)+'</span>','pf-choice','aria-pressed="'+(state.values[i]===String(j))+'"')).join('')+'</div>':answerInput(cur,i))+
    '<div role="status" aria-live="polite" data-message></div>'+
    '<div class="pf-actions" data-next>'+button('next',i===len-1?'Подвести итог →':labels[i+1]+' →','button')+'</div>'+
    '<div class="pf-actions" data-aid>'+button('hint','Подсказка')+(choose?'':button('reveal','Разобрать шаг'))+'</div>'+
    '<div data-explain></div>'+writeNote();
   bindNote();
   const answer=choose?r.why:cur[3],hint=choose?r.tip:cur[2];
   const input=q('.pf-form input'),picks=qa('.pf-choice');
   const explain=()=>{q('[data-explain]').innerHTML=(state.hint[i]?'<div class="note">'+math(hint)+'</div>':'')+
     (state.seen[i]?'<div class="note"><b>Разбор</b><p>'+math(answer)+'</p><p>Теперь запиши ответ сам.</p></div>':'')};
   const sync=()=>{
    const done=!!state.passed[i];q('[data-next]').hidden=!done;q('[data-aid]').hidden=done;
    if(input){input.readOnly=done;q('.pf-form button').hidden=done;qa('form [data-pf]').forEach(b=>b.disabled=done)}
    picks.forEach((b,j)=>{b.disabled=done;b.setAttribute('aria-pressed',String(state.values[i]===String(j)));b.classList.toggle('pf-bad',!done&&!!state.wrong[i]&&state.values[i]===String(j))});
    if(done){q('[data-explain]').innerHTML='';feedback('<b>Верно.</b> '+math(answer),'ok')}
    else explain();
   };
   function attempt(v){
    if(state.passed[i])return;
    if(!choose){
     const binary=['да','нет'].includes(cur[1]);
     if(binary?!['да','нет'].includes(v):!/^[-+]?\d+$/.test(v)||!Number.isSafeInteger(Number(v))){
      feedback(binary?'Выбери «Да» или «Нет».':'Запиши одно целое число.','note');return;
     }
    }
    state.values[i]=v;
    const ok=choose?v===choice:typeof cur[1]==='number'?Number(v)===cur[1]:v===cur[1];
    if(ok){
     state.passed[i]=true;
     if(!L&&i<2){if(p.old)a.markHelp(p.t,p.part);a.write('proof.help.'+p.n,true)}
     if(i===len-1){state.done=true;state.finished=Date.now();state.later=!!state.previous&&!state.trouble&&state.finished-state.previous>=259200000}
    }else{
     const again=state.wrong[i];state.wrong[i]=true;support();
     feedback((choose?'В этом рассуждении есть ошибка. ':'Ответ «'+esc(v)+'» не подходит. ')+math(hint),'oops');
     if(again&&!choose)state.seen[i]=true;
    }
    save();sync();
    if(ok){q('.pf-steps button[aria-current]').textContent='✓ '+labels[i];qa('.pf-steps button')[i+1].disabled=false;q('[data-pf="next"]').focus({preventScroll:true})}
   }
   if(input){
    input.value=state.values[i];input.oninput=()=>{state.values[i]=input.value;save();feedback('','')};
    q('.pf-main form').onsubmit=e=>{e.preventDefault();attempt(norm(input.value))};
    qa('form [data-pf]').forEach(b=>b.onclick=()=>{input.value=b.dataset.pf;attempt(input.value);qa('form [data-pf]').forEach(k=>k.setAttribute('aria-pressed',String(k===b)))});
   }else picks.forEach((b,j)=>b.onclick=()=>attempt(String(j)));
   q('[data-pf="hint"]').onclick=()=>{support();state.hint[i]=true;save();feedback('','');explain()};
   const reveal=q('[data-pf="reveal"]');
   if(reveal)reveal.onclick=()=>{support();state.seen[i]=true;save();feedback('','');explain()};
   q('[data-pf="next"]').onclick=()=>go(i+1);
   sync();
  }
  if(focus){panel.focus({preventScroll:true});panel.scrollIntoView?.({block:'start'})}
 }
 shell();paint();
}
function render(container,[,n,arg],a){
 const all=rows.map(r=>info(r,a));
 container.innerHTML='<div class="pf noprint"></div><div class="print-only"></div>';
 const el=container.firstElementChild;
 if(n==='write'){
  if(/^[1-9]\d?$/.test(arg)&&(papers[Number(arg)-1]||full[arg]))written(el,a,Number(arg));else paperIndex(el,a);
 }else if(n==='deep'&&/^[1-9]\d{0,2}$/.test(arg)&&isDeep(arg)){
  const orig=all[Number(arg)-1],r=deep[arg];lesson(el,a,all,{...orig,row:r,text:r.story,title:r.title},'');
 }else if(/^[1-9]\d{0,2}$/.test(n)&&all[n-1])lesson(el,a,all,all[n-1],arg);
 else home(el,a,all);
}
root.Profile19Proof={render,action,start};
})(globalThis);
