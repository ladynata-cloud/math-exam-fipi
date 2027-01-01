// Optional short sets outside the numbered VPR map. They never raise the core course percentage.
(function(root){
 'use strict';
 const sets = {
  grid:{title:'Площадь на клетчатой бумаге',lesson:'g5-geometry',items:[
   ['Сторона клетки равна 1 см. Сколько квадратных сантиметров занимает закрашенная фигура?',18,
    'Дополни фигуру до прямоугольника. Какие клетки пришлось добавить?',
    'В целом прямоугольнике 6 × 4 = 24 клетки. Из правого верхнего угла убрали 3 × 2 = 6 клеток. Осталось 18 см².',{24:'Ты нашёл площадь всего прямоугольника. Посмотри на незакрашенный угол.'}],
   ['Теперь сторона клетки равна 2 см. Чему равна площадь той же фигуры в квадратных сантиметрах?',72,
    'Узнай площадь одной клетки со стороной 2 см. Во сколько раз увеличилась каждая клетка?',
    'Участок состоит из 18 клеток. Площадь одной клетки равна 2 × 2 = 4 см². Площадь участка равна 18 × 4 = 72 см².',{36:'Удвоилась и ширина, и высота клетки. Как изменилась площадь?'}],
   ['Сторона клетки равна 2 см. Найди длину границы закрашенной фигуры в сантиметрах.',40,
    'Обойди контур по клеткам. Посчитай и два отрезка у выреза.',
    'По границе слева направо от верхней стороны идут 3, 2, 3, 2, 6 и 4 отрезка. Всего 20. Длина границы равна 20 × 2 = 40 см.',{20:'Ты посчитал стороны клеток. Сколько сантиметров в каждой?'}]
  ]},
  cuts:{title:'Сколько нужно распилов?',lesson:'g5-logic',items:[
   ['Рейку длиной 240 см делят на куски по 30 см. Сколько раз её нужно распилить? Каждый распил делит один кусок надвое. Шириной распила пренебреги.',7,
    'Начни с целой рейки. Сколько кусков получится после одного распила?',
    'Кусков будет 240 ÷ 30 = 8. Каждый распил добавляет один кусок к исходному. Значит, нужно 8 − 1 = 7 распилов.',{8:'Получилось число кусков. После последнего распила остаются сразу два куска.'}],
   ['Две одинаковые рейки распилили по отдельности. Всего сделали 10 распилов, каждый разделил один кусок надвое. Сколько кусков получили?',12,
    'До первого распила было две рейки. Что добавляет один распил?', 'Сначала были два куска. Каждый из 10 распилов добавил по одному. Теперь кусков 2 + 10 = 12.'],
   ['Из одной рейки за 15 минут получают 6 одинаковых частей. Сколько минут при той же скорости займёт деление такой же рейки на 9 частей? Каждый распил занимает одно и то же время.',24,
    'Сначала узнай, сколько времени уходит на один распил.', 'Для 6 частей сделали 5 распилов. Один занимает 15 ÷ 5 = 3 минуты. Для 9 частей нужно 8 распилов, значит, 8 × 3 = 24 минуты.']
  ]},
  mixed:{title:'Дроби и знаки в одном выражении',lesson:'g6-fractions',items:[
   ['Вычисли (−1,5 + 3/4) ÷ (−0,25).',3,'В скобках приведи оба числа к четвертям. Какого знака частное двух отрицательных чисел?',
    '−1,5 = −6/4. В скобках −6/4 + 3/4 = −3/4. Делим на −1/4 и получаем 3.',{'-3':'Оба числа при делении отрицательны. Проверь знак частного.'}],
   ['Вычисли −1,5 + 3/4 ÷ (−0,25).',-4.5,'Скобок вокруг суммы больше нет. С какого действия начнёшь?',
    'Сначала делим 3/4 на −1/4 и получаем −3. Затем −1,5 + (−3) = −4,5.',{3:'Здесь на −0,25 делится только дробь 3/4.'}],
   ['Какое число нужно поставить вместо x, чтобы (x − 1/2) × (−0,8) = 1,2?',-1,
    'Раздели правую часть на множитель перед поиском x.', 'В скобках 1,2 ÷ (−0,8) = −1,5. Тогда x = −1,5 + 0,5 = −1.']
  ]},
  speed:{title:'Одинаковый путь и разное время',lesson:'g6-motion',items:[
   ['Велосипедист проехал 12 км со скоростью 12 км/ч и вернулся той же дорогой со скоростью 6 км/ч. Найди среднюю скорость в км/ч за всю поездку без остановок.',8,
    'Узнай время на каждом участке и раздели весь путь на общее время.',
    'Путь равен 24 км. Туда ехали 1 ч, обратно 2 ч. Средняя скорость равна 24 ÷ 3 = 8 км/ч.',{9:'Среднее двух скоростей подходит для равных промежутков времени. Здесь равны расстояния.'}],
   ['Первый час велосипедист ехал со скоростью 12 км/ч, второй час — 6 км/ч. Какова средняя скорость в км/ч?',9,
    'Найди расстояние за каждый час.', 'За два часа проехали 12 + 6 = 18 км. Средняя скорость равна 18 ÷ 2 = 9 км/ч.'],
   ['За 3 часа велосипедист проехал 30 км. В первый час его скорость была 14 км/ч, дальше он ехал с другой постоянной скоростью. Найди её в км/ч.',8,
    'Сколько километров осталось после первого часа? За какое время их проехали?', 'На последние два часа осталось 30 − 14 = 16 км. Скорость равна 16 ÷ 2 = 8 км/ч.']
  ]},
  systems:{title:'Системы линейных уравнений',lesson:'g7-equations',items:[
   ['Дано x + y = 19 и x − y = 5. Найди x.',12,'Сложи левые и правые части двух равенств. Что произойдёт с y?',
    'При сложении получаем 2x = 24. Значит, x = 12, а y = 7. Условия выполняются.',{7:'Проверь, какую переменную требовалось найти.'}],
   ['Карандаш и тетрадь стоят вместе 86 рублей. Два карандаша и три тетради стоят 224 рубля. Сколько рублей стоит тетрадь?',52,'Сравни стоимость второй покупки с удвоенной стоимостью первой. Какой товар останется?',
    'Две пары стоят 2 × 86 = 172 рубля. Вторая покупка дороже ровно на одну тетрадь. Её цена 224 − 172 = 52 рубля.'],
   ['Прямые y = 2x − 1 и y = 11 − x пересекаются. Найди ординату точки пересечения.',7,'У точки пересечения одна и та же ордината на обеих прямых.',
    '2x − 1 = 11 − x, поэтому 3x = 12 и x = 4. Ордината y = 2 × 4 − 1 = 7.',{4:'Ты нашёл абсциссу. Подставь её в любое из уравнений.'}]
  ]},
  graphs:{title:'Графы и маршруты',lesson:'g7-logic',items:[
   ['Точки — станции, отрезки — дороги. Сколько дорог выходит из станции B?',3,
    'Проследи каждый отрезок с концом B.', 'В B сходятся дороги BA, BC и BD. Степень вершины B равна 3.'],
   ['Сколько разных путей из A в C состоят ровно из двух дорог? Дороги двусторонние.',2,
    'Через какие вершины можно проехать из A в C без второй пересадки?', 'Подходят пути A–B–C и A–D–C. Других соседей у A нет.'],
   ['Сколько дорог войдёт в кратчайший путь из A в E, если дорога B–D закрыта? У каждой дороги одна и та же длина.',2,
    'В E ведёт только одна дорога. Подойди к задаче с конца.', 'До E можно добраться через D. Из A в D есть прямая дорога. Маршрут A–D–E состоит из двух дорог.']
  ]},
  domain:{title:'Дробь и допустимые значения',lesson:'g8-fractions',items:[
   ['Какое значение x нужно исключить до сокращения дроби (x² − 9)/(x − 3)?',3,'При каком значении знаменатель равен нулю?',
    'x − 3 ≠ 0, значит, x ≠ 3. После сокращения выражение x + 3 сохраняет это ограничение.'],
   ['Вычисли (x² − 16)/(x + 4) при x = −2.',-6,'Разложи числитель как разность квадратов.',
    'При x ≠ −4 остаётся x − 4. Подставляем −2 и получаем −6.'],
   ['Сколько решений у уравнения (x² − 25)/(x − 5) = 10?',0,'Запиши ограничение до сокращения. Сравни найденный корень с ним.',
    'Нужно исключить x = 5. После сокращения x + 5 = 10 даёт только x = 5. Это значение недопустимо, решений нет.',{1:'Вернись к исходной дроби и проверь знаменатель в найденной точке.'}]
  ]},
  divisibility:{title:'Делимость и остатки',lesson:'g8u-transform',items:[
   ['Какой остаток даёт n² при делении на 8, если n — нечётное натуральное число?',1,'Подставь n = 2k + 1. Среди чисел k и k + 1 одно чётное.',
    'n² = 4k(k + 1) + 1. Произведение соседних целых чисел чётно, значит, первое слагаемое кратно 8. Остаток равен 1.'],
   ['Найди наименьшее натуральное двузначное число, которое даёт остаток 3 при делении и на 4, и на 6.',15,
    'Вычти остаток. Какому числу должен быть кратен результат?', 'Разность кратна НОК(4, 6) = 12. Получаем 12 + 3 = 15.'],
   ['Сколько натуральных чисел от 1 до 100 включительно дают остаток 2 при делении и на 3, и на 5?',7,
    'Начни с числа 2. С каким шагом будут идти остальные числа?',
    'Числа имеют вид 15k + 2. Подходят k от 0 до 6. Всего 7 чисел.',{6:'Проверь, учтено ли само число 2.'}]
  ]},
  exponents:{title:'Показательные уравнения',lesson:'g10-powers',items:[
   ['Найди x, если 2ˣ = 1/8.',-3,'Сначала представь 8 как степень двойки. Что делает знак минус в показателе?',
    '1/8 = 1/2³ = 2⁻³. При основании 2 равенство степеней даёт x = −3.',{3:'Положительная третья степень даёт 8. Нужна обратная величина.'}],
   ['Найди x, если 4ˣ = 8.',1.5,'Представь обе стороны как степени двойки.',
    '4ˣ = 2 в степени 2x, а 8 = 2³. Получаем 2x = 3, поэтому x = 3/2.'],
   ['Найди x, если 3ˣ + 3ˣ⁺¹ = 108.',3,'Вынеси 3ˣ за скобки. Во сколько раз второе слагаемое больше первого?',
    '3ˣ⁺¹ = 3 × 3ˣ. Значит, 4 × 3ˣ = 108 и 3ˣ = 27. Получаем x = 3.']
  ]},
  logs:{title:'Логарифмы и их область определения',lesson:'g10-powers',items:[
   ['Вычисли log₂(1/4).',-2,'В какую степень нужно возвести 2, чтобы получить 1/4?',
    '2⁻² = 1/4. Значит, log₂(1/4) = −2.'],
   ['Найди x, если log₃(x − 2) = 2.',11,'Аргумент должен быть положительным. Запиши равенство в показательной форме.',
    'x > 2 и x − 2 = 3². Получаем x = 11. Проверка даёт log₃9 = 2.',{9:'Это аргумент логарифма. Найди x по известному значению x − 2.'}],
   ['Найди корень уравнения log₂(x − 1) + log₂(x + 1) = 3.',3,'Сначала запиши оба условия положительности. Затем объедини логарифмы.',
    'Нужно x > 1. Тогда log₂((x − 1)(x + 1)) = 3, откуда x² − 1 = 8. Из двух значений −3 и 3 подходит только 3.',{'-3':'Проверь знаки аргументов логарифмов при отрицательном x.'}]
  ]}
 };
 const byRoute={g5:['grid','cuts'],g6:['mixed','speed'],g7:['systems','graphs'],g8:['domain'],g8u:['domain','divisibility'],g10:['exponents','logs']};
 byRoute.g7u=byRoute.g7;
 const key=(topic,item)=>topic+'-'+item;
 const ids=new Set(Object.entries(sets).flatMap(([topic,set])=>set.items.map((_,i)=>key(topic,i+1))));
 const sanitize=raw=>Object.fromEntries(Object.entries(raw||{}).filter(([id,value])=>ids.has(id)&&value===true));
 const valid=(route,topic,item)=>Object.hasOwn(byRoute,route)&&byRoute[route].includes(topic)&&Number.isInteger(item)&&item>0&&item<=sets[topic].items.length;
 const path=(route,topic,item)=>'/trainers/vpr-math/index.html?'+new URLSearchParams({route,view:'extra',topic,item});
 const link=(r,t,i)=>'#view=extra&amp;route='+r+'&amp;topic='+t+'&amp;item='+i;
 function directory(route,saved){
  const links=byRoute[route].map(t=>{
   const set=sets[t],next=set.items.findIndex((_,i)=>!saved[key(t,i+1)]),done=set.items.filter((_,i)=>saved[key(t,i+1)]).length;
   return '<a href="'+link(route,t,next<0?1:next+1)+'">'+set.title+' <span>'+done+' из '+set.items.length+' →</span></a>';
  });
  return '<section class="extra-list"><h2>Ещё по теме</h2><p>Короткие тренировки по выбору. В процент курса не входят.</p>'+links.join('')+
    (route==='g10'?'<p>К ЕГЭ · <a href="/ege-baza/">Базовая математика</a> · <a href="/ege-profil/">Профильная математика</a></p>':'')+'</section>';
 }
 function drawing(topic,item){
  if(topic==='grid')return '<svg class="extra-figure" role="img" aria-label="Прямоугольник шесть на четыре клетки без правого верхнего прямоугольника три на две клетки" viewBox="0 0 288 174">'+
    '<path fill="#c3e87b" stroke="#18553c" stroke-width="3" d="M36 15h108v72h108v72H36Z"/>'+
    '<path d="M36 15H252V159H36ZM36 51H252M36 87H252M36 123H252M72 15V159M108 15V159M144 15V159M180 15V159M216 15V159" stroke="#39705d" stroke-opacity=".6" fill="none"/></svg>';
  if(topic!=='graphs')return '';
  const nodes={A:[32,84],B:[115,29],C:[194,82],D:[115,139],E:[256,139]};
  return '<svg class="extra-figure" role="img" aria-label="Станции A, B, C, D, E. Дороги AB, AD, BC, CD, DE'+(item===3?'. BD закрыта':', BD')+'" viewBox="0 0 288 170">'+
    '<path d="M32 84L115 29L194 82L115 139ZM115 139H256" stroke="#286149" stroke-width="4" fill="none"/>'+
    '<path d="M115 29V139" stroke="#286149" stroke-width="4" '+(item===3?'stroke-dasharray="4 5" opacity=".3"':'')+'/>'+
    (item===3?'<path d="M108 77L122 91M108 91L122 77" stroke="#a73b19" stroke-width="4"/>':'')+
    Object.entries(nodes).map(([n,[x,y]])=>'<circle cx="'+x+'" cy="'+y+'" r="15" fill="#164939"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="#fff" font-size="16">'+n+'</text>').join('')+'</svg>';
 }
 function mount({store,save,esc,routeButton,routes}){
  const words={
   tried:'Уже получилось. Можно решить ещё раз.',
   check:'Проверить', hint:'Подсказка', answer:'Твой ответ', next:'Дальше', solution:'Как решить',
   back:'К программе курса', ok:'Верно!', retry:'Проверь ещё раз. ', seeHint:'Посмотри подсказку ниже.', finish:'Завершить тренировку',
   label:'Дополнительная тренировка', warm:'Разобрать основную тему'
  };
  document.addEventListener('submit',e=>{
   const form=e.target;
   if(!form.matches('[data-extra-form]'))return;
   e.preventDefault();
   const section=form.closest('[data-extra]');
   const {route,topic,item}=section.dataset;
   if(!valid(route,topic,Number(item)))return;
   const input=form.querySelector('input'),fb=form.querySelector('[role=status]');
   const [,value,,,traps]=sets[topic].items[item-1];
   const check=root.VPRCore.judge({kind:'number',value},input.value);
   if(!check.valid){fb.textContent=check.message;input.focus();return;}
   if(!check.correct){
    const cue=traps?.[root.VPRCore.number(input.value)];
    fb.textContent=words.retry+(cue||words.seeHint);
    if(!cue)section.querySelector('[data-extra-hint]').open=true;
    section.querySelector('[data-extra-model]').hidden=false;
    input.select();
    return;
   }
   if(!section.hasAttribute('data-seen')){
    store.extras[key(topic,item)]=true;
    save();
   }
   input.readOnly=true;
   form.querySelector('button').hidden=true;
   section.querySelector('[data-extra-hint]').hidden=true;
   const model=section.querySelector('[data-extra-model]');
   model.hidden=false;model.open=true;
   const counted=store.extras[key(topic,item)];
   fb.textContent=counted?words.ok:'Верно. Ты уже посмотрел разбор. Открой задание заново и реши без образца.';
   fb.tabIndex=-1;fb.focus();
   if(counted)section.querySelector('[aria-current]').classList.add('extra-ok');
  });
  document.addEventListener('toggle',e=>{
   if(e.target.matches?.('[data-extra-model]')&&e.target.open){
    e.target.closest('[data-extra]').setAttribute('data-seen','');
   }
  },true);
  document.addEventListener('click',e=>{
   const control=e.target.closest('[data-extra-model] summary');
   if(control)control.closest('[data-extra]').setAttribute('data-seen','');
  });
  return function page({route,topic,item}){
   const {items,title,lesson}=sets[topic],r=routes.get(route);
   const [question,,hint,solution]=items[item-1];
   const picker=items.map((_,i)=>'<a aria-label="Задание '+(i+1)+' из '+items.length+'" href="'+link(route,topic,i+1)+'" '+(item===i+1?'aria-current="step" ':'')+
    'class="'+(store.extras[key(topic,i+1)]?'extra-ok':'')+'">'+(i+1)+'</a>').join(' ');
   const next=item<items.length?'<a class="btn" href="'+link(route,topic,item+1)+'">'+words.next+' →</a>':routeButton(route,words.finish);
   const share=root.VPRExamMap?.copyButton(path(route,topic,item))||'';
   return '<section class="extra-set" data-extra data-route="'+route+'" data-topic="'+topic+'" data-item="'+item+'">'+
    '<div class="vpr-crumb">'+routeButton(route,esc(r.title),'text-btn')+share+'</div>'+
    '<div class="eyebrow">'+words.label+'</div><h1>'+title+'</h1><div class="extra-pick">'+picker+'</div>'+
    '<article class="task-card">'+drawing(topic,item)+'<p class="task-prompt">'+question+'</p>'+
    (store.extras[key(topic,item)]?'<p class="written-status">'+words.tried+'</p>':'')+
    '<form data-extra-form><label>'+words.answer+'<input autocomplete="off" class="answer-input" maxlength="160"></label>'+
    '<button class="btn" type="submit">'+words.check+'</button> <div role="status"></div></form>'+
    '<details data-extra-hint><summary>'+words.hint+'</summary><p>'+hint+'</p></details>'+
    '<details data-extra-model hidden><summary>'+words.solution+'</summary><p>'+solution+'</p></details></article>'+
    '<div class="route-actions">'+next+'<a class="btn secondary" href="#route='+route+'&amp;lesson='+lesson+'">'+words.warm+'</a></div>'+
    routeButton(route,words.back,'text-btn')+'</section>';
  };
 }
 root.VPRExtra={mount,sanitize,path,valid,directory,sets,byRoute};
})(window);
