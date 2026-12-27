/* №19. Learning path uses a separate practice log. Reading a page never counts as solving it. */
(function(root){
'use strict';
const base='#work19/bridge',home='#fipi/2027/19',paper='#work19/proof/write/';
const path=['invariant','counterexample','remainders','digits','diophantine','extremum'].map(n=>'numbers-'+n);
const memory=new Map(),prefix='mathExam.nineteen.route.v1.';
let blocked=false;
function order(group){
 return group.slice().sort((a,b)=>path.indexOf(a.id)-path.indexOf(b.id));
}
function read(key){
 let raw=memory.get(key);
 if(!blocked)try{raw=root.localStorage.getItem(prefix+key);}catch{blocked=true;}
 try{return JSON.parse(raw)||{};}catch{return {};}
}
function save(key,record){
 const s=JSON.stringify(record);
 memory.set(key,s);
 if(!blocked)try{root.localStorage.setItem(prefix+key,s);}catch{blocked=true;}
}
function boardDone(){save('board',{done:true});}
function paperProgress(){
 const all=Object.keys(root.Profile19Papers||{}).map(Number);
 const written=[],drafts=[],due=[];
 for(const n of all){
  let r;
  try{r=JSON.parse(root.localStorage.getItem('mathExam.nineteen.notebook.v1.written.v1.'+n));}catch{continue;}
  const last=Array.isArray(r?.attempts)&&r.attempts.filter(x=>typeof x?.text==='string'&&x.text.trim()&&Number.isFinite(x.time)).at(-1);
  if(last){
   written.push(n);
   if(n%2&&Date.now()-last.time>=3*86400000)due.push(n+1);
  }
  if((!last||r?.editing)&&(typeof r?.draft==='string'&&r.draft.trim()||Array.isArray(r?.parts)&&r.parts.some(x=>typeof x==='string'&&x.trim())))drafts.push(n);
 }
 const review=due.find(n=>!written.includes(n));
 const next=drafts[0]||review||all.find(n=>n%2&&!written.includes(n));
 return {next:next?paper+next:'#work19/proof/write',count:written.length,total:all.length,draft:!!drafts.length,review,waiting:!next&&written.length<all.length};
}
function after(lesson,r,mode,original){
 if(mode!=='independent'||!r.independent)return original;
 const first=root.Profile19First?.progress();
 if(lesson.id===path[0]&&first&&first.done===first.total)return original;
 const next=lesson.id===path[0]?'#work19/first':lesson.id===path.at(-1)?base:null;
 if(!next)return original;
 return '<a class="button" href="'+next+'">'+(next===base?'Выбрать способ решения':'Мой первый балл')+' →</a>';
}
function mount(main,group,store){
 const hero=main.querySelector('.n19-start');
 if(!hero)return;
 const first=root.Profile19First?.progress()||{done:0,total:16,next:'#work19/first'};
 const bridge=progress(),written=paperProgress();
 const lessons=group.map(l=>({l,records:l.tasks.map(t=>store.read(t.id))}));
 const ready=x=>x.records.some(r=>r.independent);
 const completed=lessons.filter(ready).length;
 const seen=read('board').done===true||lessons[0]?.records.some(r=>r.completed);
 const available=x=>x.records.slice(3).some(r=>!r.completed&&!r.helped);
 const pending=lessons.find(x=>!ready(x)&&available(x));
 const used=lessons.filter(x=>!ready(x)&&!available(x)).length;
 const fresh=pending?.l.tasks.find((t,i)=>i>=3&&!pending.records[i].attemptCount&&!pending.records[i].helped&&!pending.records[i].completed);
 let nextLesson='#lesson/'+path[0];
 if(pending){
  const lesson=pending.l;
  const work=r=>!r.completed&&(r.attemptCount||r.drafts.final.some(Boolean)||r.drafts.steps.some(Boolean)||r.drafts.proof.trim());
  const trial=pending.records.findIndex((r,i)=>i>=3&&!r.helped&&work(r));
  const started=trial>=0?trial:pending.records.findIndex(work);
  if(started>=0){
   const mode=started>=3&&!pending.records[started].helped?'independent':'guided';
   nextLesson='#task/'+lesson.tasks[started].id+'/'+mode;
  }else if(pending.records.some(r=>r.completed)){
   nextLesson=fresh?'#task/'+fresh.id+'/independent':'#lesson/'+lesson.id;
  }else if(lesson.id===path[0]&&seen)nextLesson='#task/'+lesson.tasks[0].id+'/guided';
  else nextLesson='#lesson/'+lesson.id+'/model';
 }
 const rows=[
  ['Две доски','Сравни два опыта. Объясни, почему вывод верен при любом ходе.',seen?'Есть результат по теме':'Старт','#lesson/numbers-invariant/model'],
  ['Мой первый балл','Различи, где нужен пример, а где доказательство невозможности.',first.done+' из '+first.total,'#work19/first'],
  ['Шесть основных тем','В каждой реши хотя бы одно новое условие без подсказок.'+(used?' Тем без оставшихся новых условий и без самостоятельного зачёта — '+used+'. Для тренировки можно выбрать задачу из практикума.':''),completed+' из '+group.length,nextLesson],
  ['Как выбрать метод','Попробуй разные способы. Проверь себя на изменённом условии.',bridge.done+' из '+units.length,base],
  ['Письменная работа','Реши а, б, в. Через три дня возьми парную задачу и передай обе работы учителю.',written.count+' из '+written.total,'#work19/proof/write']
 ];
 const stage=written.draft||written.review?4:!seen?0:first.done<first.total?1:pending?2:bridge.done<units.length?3:4;
 const next=[rows[0][3],first.next,nextLesson,bridge.next,written.next][stage];
 const panel=document.createElement('section');
 panel.className='r19-path panel';
 panel.setAttribute('aria-label','План занятий №19');
 panel.innerHTML='<h2>Как пройти №19</h2><ol>'+rows.map(([name,desc,count,target],i)=>
  '<li'+(i===stage?' aria-current="step"':'')+'><a href="'+target+'"><b>'+name+'</b><small>'+count+'</small><span>'+desc+'</span></a></li>').join('')+
  '</ol><p class="caption">Можно начать с любого шага. В шести темах считаются самостоятельные ответы, в письменном разделе — сохранённые работы из девяти новых пар. Баллы за доказательства выставляет учитель.</p>'+
  '<a href="#work19">Нужна конкретная задача? Поиск по 114 разборам →</a></section>';
 if(stage){
  const name=stage!==4?rows[stage][0]:written.draft?'Продолжить черновик':
   written.review?'Пора решить парную задачу':written.waiting?'Проверить даты повторения':
   written.count===written.total?'Все работы сохранены':rows[stage][0];
  const text=hero.firstElementChild;
  text.querySelector('.eyebrow').textContent='Следующий шаг · '+(stage+1)+' из 5';
  text.querySelector('h2').textContent=name;
  text.querySelector('h2 + p').textContent=stage===4&&written.waiting?
   'У каждой пары своя дата повторения. Пока можно разобрать трудную задачу из практикума.':
   stage===4&&written.count===written.total&&!written.draft?'Сверь решения с учителем. Для повторной попытки открой нужную работу.':rows[stage][1];
  const a=text.querySelector('a');
  a.href=next;
  a.textContent='Продолжить →';
  hero.querySelector('.n19-preview')?.remove();
  hero.classList.add('r19-resume');
 }
 hero.after(panel);
 const stats=main.querySelector('.stats');
 if(stats){
  const label=document.createElement('p');
  label.className='caption';label.textContent='Прогресс в шести основных темах';
  panel.after(label,stats);
 }
 const grid=main.querySelector('.grid');
 const title=document.createElement('h2');
 title.textContent='Шесть основных тем';
 grid.before(title);
 const entry=main.querySelector('.w19-entry');
 if(entry)grid.after(entry);
 const extras=main.querySelector('.n19-more');
 if(extras)main.append(extras);
}
// Each pair starts with a guided investigation. Its companion hides all earlier
// calculations and asks for a fresh numerical result before the reasoning check.
const step=(q,n,hint,why)=>({q,n,hint,why});
const units=[];
function pair(title,paperId,task,challenge){
 units.push({...task,title,paperId},{...challenge,title,paperId,solo:true});
}
pair('Как не пропустить ни одной суммы',25,{
 story:'Есть две монеты в 1 рубль, одна в 3 рубля и одна в 7 рублей. Каждую можно взять один раз. До какого числа можно заплатить любую целую сумму без сдачи? Для каждой покупки монеты возвращают.',
 plan:['Сложить номиналы и остановиться','Добавлять монеты от меньшей к большей и следить за первым пропуском','Проверить только нечётные суммы'],pick:1,
 explain:'Даже большой запас денег может не дать мелкой суммы. Удобно включить 0 — платёж без монет.',
 steps:[
 step('Какую наибольшую сумму дают две единицы?',2,'Возьми обе.','Уже доступны 0, 1, 2.'),
 step('Добавь 3. До какой суммы теперь нет пропусков?',5,'К каждому из 0, 1, 2 прибавь 3.','К 0, 1, 2 добавились 3, 4, 5.'),
 step('Какую первую сумму нельзя заплатить даже с семёркой?',6,'Сравни следующую сумму после 5 с номиналом семёрки.','Без 7 доступно не более 5, с ней — не менее 7.'),
 step('До какой суммы подряд можно платить?',5,'Остановись перед первым пропуском.','Шесть уже недоступно. Общая сумма монет 12 здесь не ответ.')],
 why:['Следующая монета x продолжает ряд от 0 до S, если x ≤ S + 1','Достаточно того, что все монеты вместе дороже S','Номиналы должны быть только степенями двойки'],valid:0,
 proof:'С монетой x получаем все суммы от x до x + S. Если x ≤ S + 1, два целых отрезка соприкасаются или перекрываются. Если x больше, остальные монеты в порядке возрастания тоже не помогут набрать S + 1.'
},{
 story:'В кассе монеты 1, 2, 4, 8, 17 и 20 рублей, по одной каждой. Для каждой покупки набор восстанавливают. Найди наибольшее M, для которого любую целую сумму от 1 до M можно выдать без сдачи.',
 steps:[step('Чему равно M?',15,'Выпиши все суммы сначала для 1 и 2. Затем добавляй по одной монете.','Проверь, можно ли набрать 16 с крупной монетой и без неё.')],
 why:['Ответ следует из общей стоимости монет','Проверка суммы 15 обеспечивает автоматически все меньшие','Получаются интервалы 0…1, 0…3, 0…7, 0…15. Для 16 мелочи мало, а 17 уже слишком много'],valid:2,
 proof:'Каждая из первых четырёх монет продолжает отрезок доступных сумм без пропуска. Пятая и шестая больше 16. Нужны оба довода — достижимость всего отрезка и невозможность его продлить.'
});
pair('Как учесть разряд и границы цифр',41,{
 story:'Дан непустой список двузначных чисел, повторы разрешены. В каждом либо увеличили десятки на 2 и уменьшили единицы на 5, либо уменьшили десятки на 2 и увеличили единицы на 2. Все цифры допустимы, результаты двузначны. Сумма чисел не изменилась. Какой могла быть наименьшая исходная сумма?',
 plan:['Прибавить изменения цифр без учёта разряда','Взять все числа равными 10','Найти вклад каждого действия в общую сумму'],pick:2,
 explain:'Если десятки меняются на d, а единицы на e, изменение числа равно 10d + e. Границы цифр нужно проверить отдельно.',
 steps:[
 step('На сколько увеличивается число при первом действии?',15,'Два десятка добавили, пять единиц убрали.','20 − 5 = 15.'),
 step('На сколько уменьшается число при втором действии? Введи величину потери.',18,'Сначала убрали 20, затем прибавили 2.','Потеря равна 20 − 2 = 18.'),
 step('Если первых действий x, а вторых y, то 15x = 18y. Каково наименьшее положительное x?',6,'Раздели обе части на 3. Почему 5x должно делиться на 6?','Из 5x = 6y и взаимной простоты следует x = 6k, y = 5k, где k ≥ 1.'),
 step('Какое наименьшее число подходит для первого действия?',15,'Единицы должны позволить вычесть 5.','Минимум 15. Число превратится в 30.'),
 step('Какое наименьшее число подходит для второго действия?',30,'После вычитания двух десятков число остаётся двузначным.','Минимум 30. Оно превратится в 12.'),
 step('Найди минимальную исходную сумму.',240,'Для первого действия нужно хотя бы шесть чисел, для второго — пять.','6 · 15 + 5 · 30 = 240.')],
 why:['Достаточно примера на 240','Нужны нижняя граница для всех k и допустимый набор при k = 1','Можно выбрать 20 для второго действия'],valid:1,
 proof:'При k ≥ 1 сумма не меньше 240k. Шесть чисел 15 и пять чисел 30 дают 240. После изменений получаем шесть чисел 30 и пять чисел 12 с той же суммой. Нижняя граница достигнута.'
},{
 story:'В непустом списке двузначных чисел возможны повторы. В каждом числе либо увеличили десятки на 1, а единицы на 2, либо уменьшили десятки на 2 и увеличили единицы на 4. Цифры остаются в пределах от 0 до 9, числа остаются двузначными. Сумма не изменилась.',
 steps:[step('Какова наименьшая исходная сумма списка?',130,'Вычисли два изменения числа с учётом разрядов, затем уравняй общий выигрыш и общую потерю.','Из 12x = 16y найди минимальные количества. Для второго действия требуется не меньше трёх десятков.')],
 why:['Четыре числа 10 и три числа 30 допустимы, а числа действий всегда равны 4k и 3k при натуральном k','Можно взять три числа 10 и четыре числа 30','Каждое двузначное число годится для любого действия'],valid:0,
 proof:'12x = 16y даёт x = 4k и y = 3k при натуральном k. Сумма не меньше 4k · 10 + 3k · 30 = 130k. При k = 1 четыре числа 10 переходят в 22, три числа 30 — в 14. Получается 88 + 42 = 130.'
});
pair('Как совместить два запрета',29,{
 story:'На карточках числа от 1 до 10, по одному разу. Нельзя брать вместе два разных числа с суммой 10 или 11. Какое наибольшее число карточек удастся взять?',
 plan:['Разбить числа на пары с суммой 11 и проверить пример по обоим запретам','Исключить число 5, потому что 5 + 5 = 10','Посчитать запрещённые пары и вычесть их число из 10'],pick:0,
 explain:'Одна карточка может входить в несколько запрещённых пар. Для верхней оценки удобны непересекающиеся пары.',
 steps:[step('Сколько непересекающихся пар с суммой 11 закрывают все карточки?',5,'Начни с (1, 10), (2, 9).','В каждой из пяти пар можно взять не более одной карточки.'),
 step('Если взять все карточки от 6 до 10, чему равна наименьшая сумма двух разных карточек?',13,'Два наименьших числа различны.','6 + 7 = 13, что больше обоих запрещённых значений.'),
 step('Чему равен максимум?',5,'Сопоставь оценку с длиной набора 6, 7, 8, 9, 10.','Пять достижимо, шесть — нет.')],
 why:['Подходит любой выбор по одной карточке из каждой пары','Верхняя граница автоматически достигается','Пары дают только ограничение, а пример следует проверить по двум запретам'],valid:2,
 proof:'Пары с суммой 11 дают максимум не больше пяти. Набор старших пяти карточек избегает обеих запрещённых сумм, поэтому максимум равен пяти.'
},{
 story:'Есть 15 карточек с числами от 1 до 15. Нельзя брать две разные карточки, если сумма чисел на них равна 15 или 16.',
 steps:[step('Какое наибольшее число карточек можно взять?',8,'Найди непересекающиеся пары с суммой 16. Какая карточка осталась без пары?','Проверь набор от 8 до 15. Учитывай только разные карточки.')],
 why:['Число 8 запрещено само по себе','Семь пар с суммой 16 и одиночная 8 дают границу. Карточки 8…15 её достигают','Любые восемь карт подходят'],valid:1,
 proof:'В каждой из семи пар можно взять не более одной карточки. У карточки 8 нет пары с суммой 16, поэтому верхняя граница равна 7 + 1. В наборе от 8 до 15 наименьшая сумма равна 17. Значит, восемь достижимо.'
});
pair('Как найти пропущенное значение',31,{
 result:'нет',
 story:'За каждые полные 4 решённые задачи дают один жетон. Одновременно за каждые полные 6 тех же задач дают ещё один. Можно ли получить ровно 4 жетона?',
 plan:['Делить число задач на 4 и на 6, затем округлять сумму','Посмотреть, сколько жетонов дают до и после общего порога','Считать, что каждый раз добавляется ровно один жетон'],pick:1,
 explain:'Оба счётчика целочисленные. При общем кратном они могут одновременно увеличиться на один.',
 steps:[step('Каково первое положительное число задач, кратное и 4, и 6?',12,'Выпиши кратные четвёрки.','12 — первый общий порог.'),
 step('Сколько жетонов дают за 11 задач?',3,'Отдельно сосчитай полные четвёрки и шестёрки.','Две четвёрки и одна шестёрка.'),
 step('Сколько жетонов дают за 12 задач?',5,'12 делится и на 4, и на 6.','Три четвёрки и две шестёрки.')],
 why:['Нет. До 12 задач не больше 3 жетонов, начиная с 12 — не меньше 5','Нет, потому что не нашлось примера','Да, при переходе от 3 к 5 обязательно будет 4'],valid:0,
 proof:'При увеличении числа задач оба счётчика не убывают. Между 11 и 12 нет целого числа, поэтому 4 получить невозможно.'
},{
 story:'За каждые полные 5 решённых задач дают один балл и независимо за каждые полные 8 тех же задач добавляют ещё балл. Число задач может быть любым целым неотрицательным.',
 steps:[step('Назови наименьшее положительное число баллов, которое невозможно получить.',12,'Выясни, когда впервые оба счётчика вырастут за один шаг.','Сопоставь результаты для 39 и 40 задач. Объясни, почему до этого пропуска не было.')],
 why:['Достаточно узнать, сколько дают за 40 задач','Первый скачок происходит при 5 + 8 задачах','До 40 счётчики не растут одновременно. За 39 дают 11, за 40 дают 13, дальше результат не убывает'],valid:2,
 proof:'Наименьшее общее кратное 5 и 8 равно 40. Раньше каждый шаг увеличивал результат на 0 или 1, начиная с нуля. Значит, все значения до 11 встретились. Затем идёт 13, и вернуться к 12 невозможно.'
});
const url=id=>base+'/'+id;
function state(id){
 const r=read('unit.'+id),t=units[id-1];
 const plan=t.solo?0:1,count=plan+t.steps.length+1;
 const index=Number.isInteger(r.index)&&r.index>=0&&r.index<=count?r.index:0;
 const attempt=Number.isSafeInteger(r.attempt)&&r.attempt>0?r.attempt:0;
 return {index,attempt,help:r.help===true,wrong:r.wrong===true,done:index===count,shown:r.shown===true,
  draft:typeof r.draft==='string'?r.draft.slice(0,40):''};
}
function progress(){
 const marks=units.map((_,i)=>state(i+1));
 const empty=marks.findIndex(x=>!x.done);
 return {done:marks.filter(x=>x.done).length,solo:marks.filter((x,i)=>units[i].solo&&x.done&&!x.wrong&&!x.help).length,
  next:empty<0?'#work19/proof/write':url(empty+1)};
}
function status(s,t){
 if(s.done)return s.help?'С помощью':s.wrong?'После исправления':t.solo?'С первой попытки':'Разобрано';
 return s.index||s.draft||s.wrong||s.help?'Продолжить':'Начать';
}
function render(main,route){
 const id=Number(route[1]),t=units[id-1];
 const wrap=html=>{main.innerHTML='<section class="r19"><a class="back" href="'+home+'">← Маршрут №19</a>'+html+'</section>';};
 if(!Number.isInteger(id)||!t){
  const summary=progress();
  wrap('<p class="eyebrow">Практикум №19 · выбор метода</p><h1>С чего начать решение?</h1>'+
    '<p>Сначала выбери план и проверь его по шагам. В следующей задаче изменится условие. Начни с чистого экрана и объясни свой ответ.</p>'+
    '<p><b>Пройдено '+summary.done+' из '+units.length+'</b> · Самостоятельно с первой попытки '+summary.solo+' из '+units.length/2+'</p>'+
    '<a class="button" href="'+summary.next+'">'+(summary.done===units.length?'К письменным работам':'Следующее упражнение')+' →</a>'+
    '<div class="r19-list">'+units.map((u,i)=>i%2?'':'<section class="panel"><h2>'+(i/2+1)+'. '+u.title+'</h2>'+
      [i+1,i+2].map(n=>'<a href="'+url(n)+'"><b>'+(n%2?'По шагам':'Новая задача')+'</b><span>'+status(state(n),units[n-1])+' →</span></a>').join('')+
      '<a href="'+paper+u.paperId+'">Написать решение целиком →</a></section>').join('')+'</div>'+
    '<div class="actions"><a href="#work19/first">Вернуться к первым пунктам</a><a href="#work19">Весь практикум №19</a></div>');
  return;
 }
 const current=state(id),key='unit.'+id;
 const plan=t.solo?0:1,total=plan+t.steps.length+1;
 wrap('<p class="eyebrow">Выбор метода · '+id+' из '+units.length+'</p><h1>'+(t.solo?'Новая задача':t.title)+'</h1>'+
  '<p class="r19-story">'+t.story+'</p><div data-run></div><p class="caption" data-r19-save></p>'+
  '<a href="'+base+'">Все упражнения на выбор метода</a>');
 const pane=main.querySelector('[data-run]'),note=main.querySelector('[data-r19-save]');
 const storage=()=>{note.textContent=blocked?'Сохранение недоступно. Прогресс останется только до перезагрузки.':'Шаги и черновик сохраняются в этом браузере.';};
 function commit(){save(key,current);storage();}
 function draw(move=false){
  const index=current.index,part=index-plan,question=t.steps[part];
  const previous=t.steps.slice(0,Math.max(0,part));
  const history=previous.length?'<details class="r19-log"><summary>Мои верные шаги · '+previous.length+'</summary><ol>'+
   previous.map(row=>'<li>'+row.q+' <b>'+row.n+'</b> '+row.why+'</li>').join('')+'</ol></details>':'';
  if(index===total){
   const next=t.solo?(id===units.length?'#work19/proof/write':url(id+1)):url(id+1);
   pane.innerHTML='<section class="panel"><h2 tabindex="-1">'+status(current,t)+'</h2><p>Ответ <b>'+(t.result??t.steps.at(-1).n)+'</b></p><p>'+t.proof+'</p>'+history+
   '<p class="caption">Проверены вычисления и выбор довода. Попробуй теперь самостоятельно записать доказательство.</p>'+
   '<div class="actions"><a class="button" href="'+next+'">'+(t.solo?(id===units.length?'Письменные работы':'Следующий способ'):'Решить новую задачу')+' →</a>'+
   '<a href="'+paper+t.paperId+'">Полная задача с пунктами а, б, в</a></div></section>';
  }else{
   const choosing=part<0,options=choosing?t.plan:t.why;
   const prompt=question?question.q:choosing?'Какой план поможет обосновать ответ?':'Почему ответ верен?';
   const tip=question?question.hint:choosing?'Определи, какая величина меняется и каких случаев нельзя пропустить.':'Ответ должен учитывать все допустимые случаи. Одного удачного примера для оценки мало.';
   const deeper=question?question.why:choosing?t.explain:t.proof;
   pane.innerHTML='<section class="panel"><p class="eyebrow">Шаг '+(index+1)+' из '+total+'</p>'+
    (!t.solo&&part>=0&&part<t.steps.length?'<p class="r19-plan">'+(part===0?t.explain:previous.at(-1).why)+'</p>':'')+
    (t.solo&&part===t.steps.length?'<p>Твой ответ <b>'+previous.at(-1).n+'</b></p>':'')+
    '<h2 tabindex="-1" id="r19-q">'+prompt+'</h2>'+
    (question?'<form><input type="text" autocomplete="off" maxlength="40" aria-labelledby="r19-q" aria-describedby="r19-feedback"><button type="submit">Проверить</button></form>':
    '<div class="r19-options">'+options.map((v,i)=>'<button type="button" class="quiet" data-choice="'+i+'">'+v+'</button>').join('')+'</div>')+
    '<p id="r19-feedback" role="status"></p><button class="quiet" data-tip type="button">Подсказка</button><div class="r19-guide" hidden></div></section>'+history;
   const msg=pane.querySelector('[role=status]'),input=pane.querySelector('input'),help=pane.querySelector('[data-tip]'),guide=pane.querySelector('.r19-guide');
   function reveal(second){
    current.help=true;current.shown=true;commit();
    guide.hidden=false;
    guide.textContent=second?deeper:tip;
    if(second){help.disabled=true;help.textContent='Разбор открыт';}
    else help.textContent='Разобрать этот шаг';
   }
   help.onclick=()=>reveal(current.shown);
   if(current.shown)reveal(false);
   function check(ok){
    if(!ok){
     current.attempt++;current.wrong=true;
     msg.className='r19-error';
     if(input)input.setAttribute('aria-invalid','true');
     if(current.attempt===1){
      msg.textContent=question?'Пока не совпало. '+tip:choosing?'Проверь, учитывает ли этот план все ограничения.':'Такой довод не обосновывает ответ для всех случаев. Проверь ограничения ещё раз.';
     }else{
      msg.textContent='Разберём трудный шаг вместе.';
      reveal(true);
     }
     commit();return;
    }
    current.index++;current.attempt=0;current.shown=false;current.draft='';
    current.done=current.index===total;
    commit();draw(true);
   }
   if(input){
    input.value=current.draft;
    input.oninput=()=>{current.draft=input.value;commit();input.removeAttribute('aria-invalid');msg.textContent='';};
    pane.querySelector('form').onsubmit=e=>{
     e.preventDefault();
     const value=root.Profile19Coach?.integer(input.value);
     if(value==null){
      msg.className='r19-error';
      msg.textContent=input.value.trim()?'Запиши целое число или точную дробь с целым значением.':'Введи ответ. Пустое поле не считается ошибкой.';
      input.setAttribute('aria-invalid','true');input.focus();return;
     }
     check(value===String(question.n));
    };
   }else pane.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>check(Number(b.dataset.choice)===(choosing?t.pick:t.valid)));
  }
  if(move)pane.querySelector('h2').focus();
 }
 storage();draw();
}
root.Profile19Route={order,mount,after,boardDone,render,progress};
})(globalThis);
