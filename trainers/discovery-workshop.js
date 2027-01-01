'use strict';
function core(){
 const fmt=n=>String(Number(n.toFixed(6))).replace('.',',').replace('-', '−');
 const eq=(k,b)=>`y = ${k===0?'':k===1?'x':k===-1?'−x':fmt(k)+'x'}${b===0?(k===0?'0':''):k===0?fmt(b):b>0?' + '+fmt(b):' − '+fmt(Math.abs(b))}`;
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 const frac=(a,b)=>{const g=gcd(a,b);return [a/g,b/g]};
 const v=Array.from({length:8},(_,i)=>[i&1,(i>>1)&1,(i>>2)&1]);
 const edges=[];for(let i=0;i<8;i++)for(let b of [1,2,4])if(!(i&b))edges.push([i,i|b]);
 function section(t){const pts=[];for(const [i,j] of edges){const a=v[i],b=v[j],s=a.reduce((x,y)=>x+y,0),e=b.reduce((x,y)=>x+y,0);if(t<s-1e-8||t>e+1e-8)continue;const p=a.map((x,k)=>x+(b[k]-x)*(t-s)/(e-s));if(!pts.some(q=>q.every((x,k)=>Math.abs(x-p[k])<1e-8)))pts.push(p)}const c=[0,1,2].map(k=>pts.reduce((s,p)=>s+p[k],0)/pts.length);const angle=p=>Math.atan2((p[0]+p[1]-2*p[2]-c[0]-c[1]+2*c[2])/Math.sqrt(6),(p[0]-p[1]-c[0]+c[1])/Math.sqrt(2));return pts.sort((a,b)=>angle(a)-angle(b))}
 // This view looks at the three faces with coordinate 1.
 function visibleCubeSegment(a,b){
  return a.some((x,axis)=>Math.abs(x-1)<1e-8 && Math.abs(b[axis]-1)<1e-8);
 }
 const st=(q,a,h,why,wrong={})=>({q,a,h,why,wrong});
 const derivativeText={
  problem:({a,h})=>`На графике f(x) = x² абсциссы A и B равны a = ${a} и a + h. Найди наклон секущей при h = ${h}, затем производную f′(${a}).`,
  limit:({a,left,right})=>`При h ≠ 0 наклон секущей равен 2a + h. Для a = ${a} получаем ${left} при h = −0,01 и ${right} при h = 0,01. К какому числу стремится наклон при h → 0?`,
  fixed:({h,k})=>`${k} — наклон секущей при h = ${h}. Сравни наклоны слева и справа от A. К какому значению они приближаются?`
 };
 const sectionExamples={
  diagonal:{label:"По диагонали", equation:"x = y", points:[[0,0,0],[1,1,0],[1,1,1],[0,0,1]], note:"Прямоугольник. Две его стороны идут по вертикальным рёбрам куба."},
  parallel:{label:"Параллельно грани", equation:"x = 0,5", points:[[.5,0,0],[.5,1,0],[.5,1,1],[.5,0,1]], note:"Квадрат. Его стороны параллельны сторонам грани."}
 };
 const config={
 percent:{title:"Цена со скидкой",level:"6–9 класс",intro:"Закрась нужный процент цены. Различай скидку и сумму, которую платишь.",link:"/trainers/oge-basics/percentages/percent-of-number-and-whole.html",linkLabel:"Три типа задач на проценты",cases:[[2000,25],[800,15],[1500,40],[2400,35],[1640,65],[970,50],[600,10],[1250,12],[3600,30],[450,20],[2500,8],[1800,45]],problem:([p,d])=>`Товар стоит ${p} ₽. Скидка ${d}%. Сколько заплатим?`,steps:([p,d])=>{
  const saved=p*d/100,paid=p*(100-d)/100;
  return [
   st("Сколько рублей составляет 1% первоначальной цены?",p/100,`Вся цена ${p} ₽ — это 100 равных долей. Каким действием найти одну долю?`,"Одна клетка — сотая часть всей цены."),
   st(`Сколько рублей составляет скидка ${d}%?`,saved,`Умножь стоимость одной клетки на ${d}.`,"Это стоимость оранжевой части.",
    d===50?{}:{[paid]:"Какая доля цены приходится на экономию? Проверь, сколько рублей составляют именно эти проценты."}),
   st("Сколько процентов первоначальной цены мы платим?",100-d,`Вычти ${d} из 100.`,"Зелёная часть — то, что осталось после скидки.",
    d===50?{}:{[d]:"Это доля скидки. Какая часть осталась из ста процентов?"}),
   st("Сколько рублей заплатит покупатель?",paid,`Из ${p} вычти сумму скидки.`,
    d===50?"Скидка и оплата равны. Каждая составляет половину первоначальной цены.":`Из ${p} ₽ вычли ${fmt(saved)} ₽. Осталось заплатить ${fmt(paid)} ₽.`,
    {...(d===50?{}:{[saved]:"Это сумма скидки. Вычти её из первоначальной цены."}),
     [p]:"Это цена до скидки. Уменьши её на сумму скидки.",
     [d]:"Это размер скидки в процентах. Запиши сумму оплаты в рублях.",
     [100-d]:"Это доля оплаты в процентах. Сколько рублей приходится на эту долю?"})];
 }},
 graph:{title:"Линейная функция",level:"7–9 класс",intro:"Сравни, как меняется y за один и за несколько шагов по x.",link:"/trainers/oge-task22-functions-graphs.html",linkLabel:"Сложные графики ОГЭ №22",
 cases:[[-1,2,0,3],[2,-1,-1,3],[-2,1,-1,1],[1,-3,-1,3],[3,0,-1,1],[-3,2,-1,1],[0,3,-2,1],[2,2,-2,1],[-1,-2,-1,3],[1,0,-2,1],[.5,1,-2,3],[-1.5,1,-2,3]],
 problem:([k,b,x1,x2])=>`Прямая проходит через точки A (${fmt(x1)}; ${fmt(k*x1+b)}) и B (${fmt(x2)}; ${fmt(k*x2+b)}). Найди y при x = 2.`,
 steps:([k,b,x1,x2])=>{
  const y1=k*x1+b,y2=k*x2+b,dx=x2-x1,dy=y2-y1,target=2*k+b;
  const subtrahend=n=>n<0?`(${fmt(n)})`:fmt(n);
  return [
   st("На сколько единиц вырос x при движении от A к B?",dx,
    `Из абсциссы B вычти абсциссу A. Вычисли ${fmt(x2)} − ${subtrahend(x1)}.`,
    `По горизонтали прошли ${fmt(x2)} − ${subtrahend(x1)} = ${dx}.`,
    {[-dx]:"Мы идём от A к B вправо. Проверь порядок вычитания."}),
   st("На сколько изменился y от A до B? Учти знак.",dy,
    `Начни с ординаты точки B. Вычти из неё ординату точки A, то есть ${fmt(y1)}.`,
    `Изменение по вертикали равно ${fmt(y2)} − ${subtrahend(y1)} = ${fmt(dy)}.`,
    dy===0?{[y1]:"Это высота обеих точек. Как она изменилась?"}:{[-dy]:"Сравни высоту B с высотой A. При движении вниз изменение отрицательное, вверх — положительное."}),
   st("Чему равен наклон k — изменение y за одну единицу вправо?",k,
    `Изменение x равно ${dx}. Раздели изменение y на это число.`,
    `За одну единицу вправо y меняется на ${fmt(dy)} / ${dx} = ${fmt(k)}.`,
    dy===0?{[b]:"Это высота горизонтальной прямой. Меняется ли y при движении вправо?"}:
     {[dy]:"Это изменение за весь путь от A до B. Сколько единиц по x в этом пути?",[-k]:"Проверь знак наклона. При движении вправо прямая растёт или убывает?"}),
   st("Чему равен y при x = 2?",target,
    `От A до x = 2 изменение x равно ${2-x1}. Умножь его на k и прибавь результат к ${fmt(y1)}.`,
    `От A значение x увеличилось на ${2-x1}. Прибавили к ${fmt(y1)} число ${fmt(k*(2-x1))} и получили ${fmt(target)}. Уравнение прямой — ${eq(k,b)}.`,
    k===0?{0:"Нулевой наклон означает постоянную высоту. На какой высоте лежит A?"}:
     {[y2]:"Это ордината точки B. Сравни её абсциссу с 2 и определи направление движения."})];
 }},
 pythagoras:{title:"Теорема Пифагора",level:"8–9 класс",intro:"Сравни площади квадратов, построенных на сторонах прямоугольного треугольника.",link:"/trainers/oge-task15-triangles.html",linkLabel:"Треугольники ОГЭ №15",cases:[[3,4,5,0],[6,8,10,0],[5,12,13,0],[9,12,15,1],[8,15,17,1],[7,24,25,1],[12,16,20,0],[16,30,34,1]],problem:([a,b,c,m])=>m?`Гипотенуза равна ${c} см, один катет — ${a} см. Найди второй катет.`:`Катеты прямоугольного треугольника равны ${a} см и ${b} см. Найди гипотенузу.`,steps:([a,b,c,m])=>[
 st(`Найди площадь квадрата на катете длиной ${a} см.`,a*a,`Умножь ${a} на ${a}.`,"Площадь квадрата равна квадрату длины стороны.",{[a]:"Это длина катета. Сколько квадратных сантиметров в квадрате на нём?"}),
 m?st(`Найди площадь квадрата на гипотенузе длиной ${c} см.`,c*c,`Умножь ${c} на ${c}.`,"Площадь квадрата на гипотенузе равна сумме площадей квадратов на катетах."):
   st(`Найди площадь квадрата на втором катете длиной ${b} см.`,b*b,`Умножь ${b} на ${b}.`,"Теперь известны площади обоих квадратов на катетах."),
 m?st("Найди площадь квадрата на неизвестном катете.",b*b,`Вычти ${a*a} из ${c*c}.`,"Из площади квадрата на гипотенузе вычитаем площадь квадрата на известном катете.",
    {[c*c+a*a]:"Сумма получилась больше площади квадрата на гипотенузе. Какая сторона самая длинная?"}):
   st("Найди площадь квадрата на гипотенузе.",c*c,`Сложи ${a*a} и ${b*b}.`,"На гипотенузе получаем сумму обеих площадей.",
    {[b*b-a*a]:"Разность меньше площади квадрата на большем катете. Какая сторона самая длинная?"}),
 st("Найди длину неизвестной стороны.",m?b:c,`Какое положительное число при возведении в квадрат даёт ${m?b*b:c*c}?`,`Площадь квадрата равна ${m?b*b:c*c} см², его сторона — ${m?b:c} см.`,{[m?b*b:c*c]:"Это площадь квадрата. Извлеки квадратный корень, чтобы найти длину."})]},
 probability:{title:"Вероятность и случайный опыт",level:"7–11 класс",intro:"Вытягивай шар и возвращай его в мешок. Сравни частоту с теоретической вероятностью.",link:"/trainers/oge-task10-probability.html",linkLabel:"Вероятность ОГЭ №10",cases:[[3,2],[2,6],[4,6],[7,3],[1,4],[6,2],[5,5],[8,2],[3,7],[9,1]],
 problem:([g,o])=>`В мешке ${g} зелёных и ${o} оранжевых шаров. Вытягивают один шар. У каждого шара одинаковый шанс.`,
 steps:([g,o])=>[
  st("Сколько равновозможных исходов, если различать каждый шар?",g+o,`Сложи ${g} и ${o}.`,"Каждому шару соответствует один исход.",{2:"Цветов два. Сколько отдельных шаров можно достать?"}),
  st("Сколько исходов благоприятствуют появлению зелёного шара?",g,"Посчитай только зелёные шары.",`Подходят ${g} из ${g+o} шаров. В исходной дроби запиши эти количества, затем попробуй сократить её.`,{[g+o]:"Это все шары. Сколько из них зелёных?"}),
  st("Какова вероятность зелёного шара? Запиши дробью, десятичным числом или в процентах.",g/(g+o),`Раздели ${g} на ${g+o}.`,`${g}/${g+o}${frac(g,g+o)[0]===g?"":" = "+frac(g,g+o).join("/")} = ${fmt(g/(g+o))}. При сокращении дроби вероятность не меняется.`,
   {...(g===o?{}:{[o/(g+o)]:"Проверь, какие шары попали в числитель. Нужны только зелёные."}),[g]:"Это количество зелёных шаров. Какую долю всех шаров они составляют?"}),
  st("Какова вероятность оранжевого шара? Можно записать в процентах или дробью.",o/(g+o),`Сравни число оранжевых шаров с общим количеством ${g+o}.`,
   g===o?"Оба цвета представлены поровну, шансы одинаковы.":"Шар может быть только одного из двух цветов. Вероятности этих событий в сумме равны 1.",
   g===o?{}:{[g/(g+o)]:"Это доля зелёных шаров. Какая часть приходится на оставшиеся шары?"})]},
 derivative:{title:"От секущей к касательной",level:"10–11 класс",intro:"Приближай вторую точку к первой. Наблюдай, к чему стремится наклон секущей.",link:"/ege-profil/trainers/derivative-t8.html",linkLabel:"Производная, ЕГЭ профиль",cases:[[1,1],[1.5,-.5],[-1,.5],[-2,-.5],[0,-1],[3,-1],[-3,1.5],[2,-.5],[-1.5,-.5]],
 problem:([a,h])=>derivativeText.problem({a:fmt(a),h:fmt(h)}),
 steps:([a,h])=>{
  const x=a+h,ya=a*a,yb=x*x,k=2*a+h,dy=yb-ya;
  const n=u=>u<0?`(${fmt(u)})`:fmt(u);
  return [
   st("Найди ординату A, то есть f(a).",ya,`Возведи ${n(a)} в квадрат.`,`Ордината A равна ${n(a)}² = ${fmt(ya)}.`),
   st("Какова ордината B?",yb,`Найди абсциссу B. К ${fmt(a)} прибавь ${n(h)}. Теперь возведи результат в квадрат.`,
    `Абсцисса B равна ${fmt(x)}, поэтому f(${fmt(x)}) = ${fmt(yb)}.`,
    x===yb?{}:{[x]:"Это абсцисса точки B. Что нужно сделать с ней, чтобы получить ординату?"}),
   st("Чему равен угловой коэффициент секущей AB?",k,
    `Из ${fmt(yb)} вычти ${n(ya)}. Раздели разность на изменение x, сохрани знак h.`,
    `От A к B изменение y равно ${fmt(dy)}. Наклон равен ${fmt(dy)} / ${n(h)} = ${fmt(k)}. Для любого h ≠ 0 получаем ((a + h)² − a²) / h = 2a + h.`,
    {...(dy===k?{}:{[dy]:"Это изменение y. На сколько изменился x при переходе от A к B?"}),
     ...(dy===-k?{}:{[-k]:"Проверь знак. Вычитай обе координаты в одном порядке, от A к B."}),
     [2*a]:"Это наклон касательной в A. Точки A и B пока разные."}),
   st(derivativeText.limit({a:fmt(a),left:fmt(2*a-.01),right:fmt(2*a+.01)}),2*a,
    `Для h ≠ 0 наклон равен 2a + h. Что останется при h → 0, если a = ${fmt(a)}?`,
    `В исходной дроби при h = 0 получилось бы 0/0. При h ≠ 0 можно сократить h. С обеих сторон 2a + h стремится к ${fmt(2*a)}. Таков наклон касательной в A.`,
    {[k]:derivativeText.fixed({h:fmt(h),k:fmt(k)}),
     ...(ya===2*a?{}:{[ya]:"Это высота A. Как быстро меняется функция в этой точке?"})})
  ];
 }},
 section:{title:"Сечения куба",level:"10–11 класс",intro:"Координатный опыт: перемещай плоскость от одной вершины куба к противоположной. Следи, какие рёбра она пересекает. Для построения по точкам есть отдельный курс.",link:"/stereo-course/sections/",linkLabel:"От формы сечения к построению по точкам (отдельный курс)",cases:[[1.5],[0.5],[2.5],[1.25],[2.75],[0.25],[1.75],[2],[1]],
 problem:([t])=>`Единичный куб 0 ≤ x, y, z ≤ 1. Секущая плоскость x + y + z = ${fmt(t)}.`,
 steps:([t])=>{
  const count=section(t).length,throughCorners=t===1||t===2;
  const below=t<=1?1:t<=2?4:7;
  const touched=throughCorners?9:count;
  const sums=t<=1?"только 0":t<=2?"0 и 1":"0, 1 и 2";
  return [
   st("Сколько разных точек пересечения плоскости с рёбрами куба?",
    count,"Проследи пересечённые рёбра. Общую вершину куба считай только один раз.",
    throughCorners?"Плоскость проходит через три вершины куба. В каждой из них встречаются сразу три ребра.":`Вершины сечения лежат на рёбрах куба. Число разных точек равно ${count}.`,
    throughCorners?{9:"Несколько рёбер могут встречаться в одной точке. Считай каждую точку один раз."}:{}),
   t<=1?st("На ребре y = 0, z = 0 найди координату x точки пересечения.",t,"Подставь y = 0 и z = 0 в уравнение плоскости.",`На этом ребре x + 0 + 0 = ${fmt(t)}.`):
    t<=2?st("На ребре x = 1, y = 0 найди координату z точки пересечения.",t-1,"Подставь x = 1 и y = 0 в уравнение плоскости.",`Получаем 1 + z = ${fmt(t)}, значит z = ${fmt(t-1)}.`):
    st("На ребре x = 1, y = 1 найди координату z точки пересечения.",t-2,"Подставь x = 1 и y = 1 в уравнение плоскости.",`Получаем 2 + z = ${fmt(t)}, значит z = ${fmt(t-2)}.`),
   st(`У скольких вершин самого куба сумма координат строго меньше ${fmt(t)}?`,below,
    "Каждая координата вершины равна 0 или 1. Сгруппируй вершины по числу единиц. Вершины на плоскости не учитывай.",
    `Суммы 0, 1, 2, 3 встречаются у 1, 3, 3, 1 вершин соответственно. Подходят суммы ${sums}. Всего ${below}.`,
    throughCorners?{[below+3]:"Проверь строгое неравенство. Должны ли войти вершины на самой плоскости?"}:{}),
   st("Сколько рёбер куба не имеют ни одной общей точки с плоскостью?",12-touched,
    "У куба 12 рёбер. Подсчитай все рёбра, имеющие хоть одну общую точку с плоскостью, включая концы. Сколько останется?",
    throughCorners?"Три вершины дают по три ребра. Ни одно ребро не соединяет две из этих вершин. Осталось 12 − 9 = 3 ребра.":
     `Все точки сечения на рёбрах находятся внутри них. Каждая даёт ровно одно ребро. Осталось 12 − ${count} = ${12-touched}.`,
    touched===6?{}:{[touched]:"Проверь, какие рёбра нужно считать. Исключи все, у которых на плоскости есть хотя бы одна точка."})
  ];
 }}
 };
 function parseExact(s){
  const raw=String(s).trim();
  if(raw.length>100)return null;
  const normalize=value=>{
   const text=value.trim().replace(/−/g,'-').replace(/,/g,'.');
   if(/^[+-]?\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:\.\d*)?$/.test(text))return text.replace(/[ \u00a0\u202f]/g,'');
   return text;
  };
  const parts=raw.split('/');
  if(parts.length===2){
   const [a,b]=parts.map(normalize);
   if(!/^[+-]?\d+$/.test(a)||!/^[+-]?\d+$/.test(b))return null;
   const n=BigInt(a),d=BigInt(b);
   return d===0n?null:[n,d];
  }
  if(parts.length!==1)return null;
  const t=normalize(parts[0]);
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(t))return null;
  const sign=t.startsWith('-')?-1n:1n;
  const [whole,tail='']=t.replace(/^[+-]/,'').split('.');
  return [sign*BigInt((whole||'0')+tail),10n**BigInt(tail.length)];
 }
 function parse(s){
  const v=parseExact(s);
  return v?Number(v[0])/Number(v[1]):NaN;
 }
 function matchesExact(raw,target){
  const a=parseExact(raw),b=parseExact(String(target));
  return !!a&&!!b&&a[0]*b[1]===b[0]*a[1];
 }
 // Use the same grammar for guided and independent answers. Recognise the
 // full suffix, including wrong units: "10 минут" and "10 л" both contain
 // a numerical attempt. Do not strip arbitrary text or malformed fractions.
 const measures=[
  ["₽",/^(?:₽|руб\.?|рубль|рубля|рублей)$/u],
  ["%",/^(?:%|процент(?:а|ов)?)$/u],
  ["мин",/^(?:мин\.?|минут(?:а|ы|у)?)$/u],
  ["шт.",/^(?:шт\.?|штук(?:а|и|у)?|шар(?:а|ов|ы)?|исход(?:а|ов|ы)?)$/u],
  ["см²",/^(?:см(?:²|\^?2)|кв\.?(?: )?см\.?|квадратн(?:ый|ого|ых) сантиметр(?:а|ов)?)$/u],
  ["м²",/^(?:м(?:²|\^?2)|кв\.?(?: )?м\.?|квадратн(?:ый|ого|ых) метр(?:а|ов)?)$/u],
  ["см",/^(?:см\.?|сантиметр(?:а|ов)?)$/u],
  ["м",/^(?:м\.?|метр(?:а|ов)?)$/u],
  ["л",/^(?:л\.?|литр(?:а|ов)?)$/u],
  ["ч",/^(?:ч\.?|час(?:а|ов)?)$/u]
 ];
 // A bare number uses the unit displayed beside the field. When a unit
 // is explicitly written it must agree, even if the numeric part is right.
 function quantity(text,unit,probability=false){
  const raw=String(text).trim();
  // maxlength cuts pasted numbers before the submit handler can see them.
  // Check the intact entry instead. Even a 45-character decimal percent
  // expands to a rational shorter than parseExact's 100-character limit.
  if(raw.length>45)return {value:"",formatError:"Запись слишком длинная. Введи число или дробь до 45 знаков."};
  const split=raw.search(/[₽%а-яё]/iu);
  if(split<0)return {value:raw};
  const value=raw.slice(0,split).trim();
  const suffix=raw.slice(split).toLowerCase().replace(/\s+/gu," ");
  const given=measures.find(([,pattern])=>pattern.test(suffix))?.[0];
  if(!given)return {value:raw};
  // Convert percentages exactly, including those written as fractions.
  if(probability&&given==="%"){
   const number=parseExact(value);
   return number?{value:number[0]+"/"+(number[1]*100n)}:{value:raw};
  }
  if(given===unit)return {value};
  const measure={"мин":"длительность в минутах","шт.":"запись количества шаров","%":"доля в процентах","₽":"сумма в рублях","см":"длина в сантиметрах","см²":"площадь в квадратных сантиметрах","м":"длина в метрах"};
  const unitError=unit?`Здесь нужна ${measure[unit]}. Проверь единицу измерения.`:
   probability?"Нужна вероятность. Введи долю или процент.":"Здесь нужно число без единицы измерения.";
  return {value,unitError};
 }
 return {fmt,eq,frac,v,edges,section,visibleCubeSegment,sectionExamples,config,parse,matchesExact,quantity};
}
function app(){
 const M=core(),{fmt,eq,frac,v,edges,section,visibleCubeSegment,sectionExamples,config,parse,matchesExact,quantity}=M;
 const $=id=>document.getElementById(id), params=new URLSearchParams(location.search);
 // On a phone the floating launcher otherwise covers the right end of
 // the section slider and the h = 0 button. Keep the original navigator.
 document.addEventListener?.("DOMContentLoaded",()=>{
  const host=$("maxexam-public-assistant");
  if(!host?.shadowRoot?.querySelector(".launcher"))return;
  const mobile=window.matchMedia("(max-width:750px)");
  const inline=document.createElement("style");
  inline.textContent=`@media(max-width:750px){
   .launcher{position:static;width:44px;height:44px;min-height:44px;border-radius:50%;padding:5px;justify-content:center;box-shadow:none}
   .launcher-label{display:none}
   .panel{bottom:10px;max-height:calc(100dvh - 20px)}
  }`;
  host.shadowRoot.append(inline);
  function place(){
   const focused=host.shadowRoot.activeElement;
   const container=mobile.matches?$("restart").parentElement:document.body;
   if(host.parentElement!==container)container.append(host);
   focused?.focus({preventScroll:true});
  }
  mobile.addEventListener?.("change",place);
  place();
 },{once:true});
 const requestedTopic=params.get("topic");
 const topic=Object.hasOwn(config,requestedTopic)?requestedTopic:"percent", cfg=config[topic];
 const stage=$("stage"),viz=$("visual"),controls=$("controls"),obs=$("observation"),q=$("question"),input=$("answer"),feedback=$("feedback"),prompt=$("problem"),form=$("answer-form");
 let ci=0,si=0,mode="discover",helped=false,attempts=0,clean=0,assisted=0,passed=false,showModel=true,state={},round=0;
 const credited=new Set();
 const first=()=>cfg.cases[ci%cfg.cases.length];
 const button=(label,fn,kind)=>{const b=document.createElement("button");b.type="button";b.textContent=label;if(kind)b.className=kind;b.onclick=fn;return b};
 const elem=(tag,cl,txt)=>{const e=document.createElement(tag);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;return e};
 const ns="http://www.w3.org/2000/svg";
 function s(tag,a={},t){const e=document.createElementNS(ns,tag);for(let k in a)e.setAttribute(k,a[k]);if(t!==undefined)e.textContent=t;return e}
 const svg=(vb)=>{const el=s("svg",{viewBox:vb,role:"img","aria-label":cfg.title});viz.append(el);return el};
 const add=(p,t,a,txt)=>p.appendChild(s(t,a,txt));
 const legend=(text)=>viz.append(elem("p","legend",text));
 const range=(label,min,max,step,value,fn)=>{const wrap=elem("label","range");const caption=elem("span","range-label",label+" "+fmt(value));const r=elem("input");Object.assign(r,{type:"range",min,max,step,value});r.setAttribute("aria-label",label);r.oninput=()=>{caption.textContent=label+" "+fmt(+r.value);fn(+r.value)};wrap.append(caption,r);controls.append(wrap);return r};
 const boxtext=(p,x,y,t,fill="#193d34",size=18)=>add(p,"text",{x,y,fill,"font-size":size,"font-weight":600,"text-anchor":"middle"},t);
 function msg(t){obs.textContent=t}
 function setReady(ok){$("to-practice").disabled=!ok && !paused}
 function resetState(){state={pct:0,k:1,b:0,move:false,draws:0,green:0,last:"",samples:[],h:1,t:.5,plane:"slanted",hexFound:false,leftSlope:null,rightSlope:null};if(topic==="graph")state.k=0;setReady(false)}
 // Both investigations are optional. Only the practice form records steps.
 function priceExperiment(panel,price,discount){
  const reduced=price*(100-discount)/100;
  const rise=reduced*discount/100,final=reduced+rise;
  const question=elem("p","",`Теперь магазин повысит новую цену на те же ${discount} %. Какой станет цена по сравнению с исходной?`);
  const choices=elem("div","actions"),result=elem("div","comparison");
  result.setAttribute("role","status");
  const labels=["Ниже","Такой же","Выше"];
  function show(index){
   state.forecast=index;
   const text=index===0?"Верно, цена останется ниже.":`Прогноз «${labels[index]}» не подтвердился. Цена останется ниже.`;
   result.replaceChildren(elem("p","",text));
   for(const [label,base,change] of [["Скидка",price,price-reduced],["Прибавка",reduced,rise]]){
    const track=elem("div","price-track"),bar=elem("div","price-base"),part=elem("div","price-part");
    track.setAttribute("aria-hidden","true");
    bar.style.width=(100*base/price)+"%";part.style.width=discount+"%";
    bar.append(part);track.append(bar);
    result.append(elem("p","",`${label} · ${discount} % от ${fmt(base)} ₽ = ${fmt(change)} ₽`),track);
   }
   result.append(elem("p","",`${fmt(reduced)} + ${fmt(rise)} = ${fmt(final)} ₽. До исходной цены не хватает ${fmt(price-final)} ₽. Процент тот же, но вторая сумма, от которой его взяли, меньше.`));
   for(const [i,b] of Array.from(choices.children).entries())b.setAttribute("aria-pressed",String(index===i));
  }
  for(const [i,label] of labels.entries()){
   const b=button(label,()=>show(i),"secondary");
   b.setAttribute("aria-pressed","false");choices.append(b);
  }
  panel.append(question,choices,result);
  if(state.forecast!==undefined)show(state.forecast);
 }
 function proofDrawing(a,centered){
  const size=210,b=size-a;
  const label=centered?"По углам четыре одинаковых треугольника, в центре квадрат со стороной c.":
   "Те же четыре треугольника занимают два прямоугольника. Остались квадраты со сторонами a и b.";
  const p=s("svg",{viewBox:"-24 -26 246 248",role:"img","aria-label":label});
  const ink="#245746",outline={stroke:ink,"stroke-width":2,"stroke-linejoin":"round"};
  const points=arr=>arr.map(pt=>pt.join(",")).join(" ");
  function marker([x,y],[u,v],[w,z]){
   add(p,"polyline",{points:points([[x+u,y+v],[x+u+w,y+v+z],[x+w,y+z]]),fill:"none",stroke:"#193d34","stroke-width":1.8});
  }
  function triangle(vertex,p1,p2){
   add(p,"polygon",{points:points([vertex,p1,p2]),fill:"#a8cdb8",...outline});
   const arm=pt=>pt.map((coord,i)=>Math.sign(coord-vertex[i])*10);
   marker(vertex,arm(p1),arm(p2));
  }
  add(p,"rect",{x:0,y:0,width:size,height:size,fill:"#f9e2cf",...outline});
  boxtext(p,a/2,-8,"a");boxtext(p,a+b/2,-8,"b");
  if(centered){
   const top=[a,0],right=[size,a],bottom=[b,size],left=[0,b];
   triangle([0,0],top,left);triangle([size,0],top,right);
   triangle([size,size],right,bottom);triangle([0,size],bottom,left);
   const k=12/Math.hypot(a,b);
   marker(top,[k*b,k*a],[-k*a,k*b]);
   boxtext(p,size/2,size/2+8,"c²","#74391e",26);
   boxtext(p,-12,b/2+6,"b");boxtext(p,-12,b+a/2+6,"a");
  }else{
   triangle([size,0],[a,0],[size,a]);triangle([a,a],[a,0],[size,a]);
   triangle([0,size],[0,a],[a,size]);triangle([a,a],[0,a],[a,size]);
   boxtext(p,a/2,a/2+8,"a²","#74391e",25);
   boxtext(p,a+b/2,a+b/2+8,"b²","#74391e",25);
   boxtext(p,-12,a/2+6,"a");boxtext(p,-12,a+b/2+6,"b");
  }
  return p;
 }
 function areaProof(panel){
  const details=elem("details"),summary=elem("summary","","Почему для любых катетов?");
  details.open=!!state.proofOpen;
  details.ontoggle=()=>{state.proofOpen=details.open};
  const pair=elem("div","proof-pair"),control=elem("label","range");
  const adjust=elem("input"),ratio=elem("span","range-label");
  Object.assign(adjust,{type:"range",min:60,max:150,step:5,value:state.leg||90});
  const render=()=>{
   const a=Number(adjust.value);
   state.leg=a;
   ratio.textContent="Измени катеты · a : b = "+frac(a,210-a).join(" : ");
   adjust.setAttribute("aria-valuetext",`Отношение катетов ${frac(a,210-a).join(" к ")}`);
   pair.replaceChildren(proofDrawing(a,true),proofDrawing(a,false));
  };
  adjust.oninput=render;render();
  control.append(ratio,adjust);
  details.append(summary,
   elem("p","","Возьмём любой прямоугольный треугольник с катетами a, b и гипотенузой c. В каждый квадрат со стороной a + b положим четыре его копии."),
   elem("p","","В центре первой укладки четыре равные стороны c. У каждой вершины два острых угла треугольников и угол между ними дают 180°. Острые углы вместе дают 90°. Значит, между ними тоже 90°, а в центре квадрат."),
   control,pair,
   elem("p","","Во второй укладке свободны два квадрата со сторонами a и b. Из равных площадей убрали одни и те же четыре треугольника. Оставшиеся площади равны."),
   elem("p","identity","a² + b² = c²"));
  panel.append(details);
 }
 function lineGraph(discover){
  const [goalK,goalB,ax,bx]=first();
  const k=discover?state.k:goalK,b=discover?state.b:goalB;
  const ready=k===goalK&&b===goalB;
  const x1=discover?0:ax,x2=discover&&!ready?1:bx;
  const y1=k*x1+b,y2=k*x2+b;
  const step=discover&&state.wide?2:1;
  const name=(letter,x,y)=>`${letter} (${fmt(x)}; ${fmt(y)})`;
  const A=name("A",x1,y1),B=name("B",x2,y2);
  const p=svg("0 0 364 276"),X=x=>186+x*36/step,Y=y=>132-y*18;
  p.setAttribute("class","slope");
  p.setAttribute("aria-label",`Прямая через ${A} и ${B}. Шаг сетки по x — ${step}, по вертикали — одна единица.`);
  const clip=add(add(p,"defs"),"clipPath",{id:"plot-clip"});
  add(clip,"rect",{x:X(-4*step),y:Y(6),width:288,height:216});
  const grid=(n,cls)=>({class:cls,stroke:n?"#c0d1c9":"#466458","stroke-width":n?1:2.2});
  for(let i=-4;i<=4;i++){
   const u=i*step;
   add(p,"line",{...grid(i,i?"grid-x":"grid-x axis-y"),x1:X(u),x2:X(u),y1:Y(6),y2:Y(-6)});
   boxtext(p,X(u),268,fmt(u),"#374f46",17);
  }
  for(let i=-6;i<=6;i++){
   add(p,"line",{...grid(i,i?"grid-y":"grid-y axis-x"),x1:X(-4*step),x2:X(4*step),y1:Y(i),y2:Y(i)});
   if(i%2===0)boxtext(p,19,Y(i)+6,fmt(i),"#374f46",18);
  }
  boxtext(p,347,Y(0)+6,"x");boxtext(p,X(0),16,"y");
  const g=add(p,"g",{"clip-path":"url(#plot-clip)"});
  add(g,"line",{class:"function-line",x1:X(-4*step),x2:X(4*step),y1:Y(-4*step*k+b),y2:Y(4*step*k+b),stroke:"#205d47","stroke-width":3.6});
  if(k!==0){
   add(g,"path",{d:`M${X(x1)} ${Y(y1)} H${X(x2)} V${Y(y2)}`,fill:"none",stroke:"#ab4b25","stroke-width":3,"stroke-dasharray":"6 4"});
   // Two inner strokes mark the right angle of the coordinate increments.
   const arm=Math.min(9,Math.abs(Y(y1)-Y(y2))*.38);
   add(g,"path",{d:`M${X(x2)-arm} ${Y(y1)} v${-Math.sign(k)*arm} h${arm}`,fill:"none",stroke:"#893e24","stroke-width":1.8});
  }
  for(const [x,y,sign,label] of [[x1,y1,-1,A],[x2,y2,1,B]]){
   add(p,"circle",{cx:X(x),cy:Y(y),r:6,fill:sign<0?"#174b38":"#a84724",stroke:"white","stroke-width":1.5,"aria-label":label});
   const text=boxtext(p,X(x)+sign*15,Math.max(38,Math.min(235,Y(y)+6+sign*(k<0?-12:12))),label[0],"#173d32",19);
   text.setAttribute("stroke","#edf2e9");text.setAttribute("stroke-width",4);text.setAttribute("paint-order","stroke");
  }
  if(!discover){legend(`${A}   ·   ${B}`);return}
  legend(`${eq(k,b)}   ·   Шаг по x — ${step}`);
  const change=`От ${A} до ${B} изменение x равно ${x2-x1}, а изменение y равно ${fmt(y2-y1)}. За единицу вправо y меняется на ${fmt(k)}.`;
  msg(change+(step===2?" На экране тот же путь по x стал вдвое короче. Наклон k не изменился.":""));
  setReady(ready);
 }
 function chanceResults(panel){
  const {samples}=state;
  if(!samples.length)return;
  const [green,orange]=first(),percent=100*green/(green+orange);
  panel.append(elem("h3","series-title","Серии с возвращением"),
   elem("p","series-key",`Черта — вероятность зелёного (${fmt(percent)} %). Полоска — частота в серии. Для каждой длины показано до двух последних серий.`));
  const results=elem("ol","sample-results");
  for(const {n,count} of samples){
   // All offered batch sizes give an exact percentage with at most two decimals.
   const rate=count*100/n;
   const row=elem("li","",`${n} опытов: ${count} зелёных, ${n-count} оранжевых (${fmt(rate)}% зелёных)`);
   const track=elem("div","trial-track"),bar=elem("div","trial-fill"),marker=elem("span","trial-mark");
   track.setAttribute("aria-hidden","true");bar.style.width=rate+"%";marker.style.left=percent+"%";
   track.append(bar,marker);row.append(track);results.append(row);
  }
  panel.append(results);
  if(samples.filter(s=>s.n===20).length<2)return;
  const choices=elem("div","actions"),result=elem("div","trial-reply");
  result.setAttribute("role","status");
  function check(index){
   state.prediction=index;
   for(const [i,b] of Array.from(choices.children).entries())b.setAttribute("aria-pressed",String(index===i));
   result.replaceChildren(elem("strong","",index===1?"Верно, обязательного сближения нет.":"Частота может оказаться и ближе, и дальше."),
    elem("p","","Условный пример, отдельно от твоих серий. Пусть в 20 опытах зелёный выпал 11 раз. Частота 55 %, до 60 % не хватает 5 процентных пунктов."),
    elem("p","","В 200 опытах могли выпасть 108 зелёных. Это 54 %, разница уже 6 пунктов. При 110 зелёных частота осталась бы 55 %, а при 118 стала бы 59 %, всего в одном пункте от 60 %."),
    elem("p","","В длинных сериях большие отклонения менее вероятны. Гарантии для каждой серии нет. После возвращения шара состав мешка тот же."));
  }
  for(const [i,label] of ["Да, обязательно","Может быть дальше"].entries()){
   const b=button(label,()=>check(i),"secondary");b.setAttribute("aria-pressed","false");choices.append(b);
  }
  panel.append(elem("p","trial-question","Обязательно ли частота в 200 опытах будет ближе к 60 %, чем в 20?"),choices,result);
  if(state.prediction!==undefined)check(state.prediction);
 }
 function chanceObservation(green,orange){
  const {draws,samples}=state,total=green+orange;
  const short=samples.filter(s=>s.n===20);
  const chance=`Шанс зелёного при следующем вытягивании — ${green}/${total} (${fmt(100*green/total)} %).`;
  if(!draws&&!samples.length)return "Вытяни шар. Перед каждым новым опытом возвращаем его и перемешиваем шары.";
  const last=samples[samples.length-1];
  const note=state.batch?
   `В последней серии ${last.count} зелёных из ${last.n} (${fmt(100*last.count/last.n)} %).`:
   `Последний шар — ${state.last}. Его вернули. По одному выпало ${state.green} зелёных из ${draws}.`;
  let next;
  if(!draws)next="Теперь вытяни один шар.";
  else if(!short.length)next="Запусти серию из 20 опытов.";
  else if(short.length===1)next="Запусти ещё одну серию из 20 опытов.";
  else{
   const [a,b]=short.map(s=>s.count*5);
   const comparison=a===b?`В обеих сериях по 20 частота совпала — ${a} %.`:`В двух сериях по 20 получились ${a} % и ${b} %.`;
   next=comparison+" Обязательно ли более длинная серия даст частоту ближе к вероятности?";
  }
  return `${note} ${chance} ${next}`;
 }
 function investigate(){
  const panel=$("investigation");
  panel.replaceChildren();
  const [price,discount]=first();
  if(topic==="percent" && state.pct===discount)priceExperiment(panel,price,discount);
  if(topic==="pythagoras" && state.move)areaProof(panel);
  if(topic==="probability")chanceResults(panel);
  if(topic==="section"&&state.plane==="slanted"){
   const note=elem("details"),summary=elem("summary","","Почему не больше шести сторон?");
   note.open=!!state.maxOpen;
   note.ontoggle=()=>{if(note.isConnected)state.maxOpen=note.open};
   note.append(summary,elem("p","","Если плоскость совпадает с гранью, сечение — квадрат. Иначе на каждой грани она может дать не более одного отрезка. У куба шесть граней. При t = 1,5 плоскость даёт по стороне на каждой из шести граней."));
   panel.append(note);
  }
  panel.hidden=!panel.children.length;
 }
 function draw(){
  viz.replaceChildren();const [a,b,c,m]=first(),discover=mode==="discover";
  if(discover)investigate();
  if(topic==="percent"){
   const d=discover?state.pct:b,grid=elem("div","hundred");grid.setAttribute("role","img");grid.setAttribute("aria-label",discover?`${d} оранжевых клеток скидки, ${100-d} зелёных клеток оплаты`:`Из ста клеток ${d} отведены под скидку, остальные — к оплате.`);
   for(let i=0;i<100;i++)grid.append(elem("span",i>=100-d?"cut":"paid"));viz.append(grid);
   legend(`Исходная цена: ${a} ₽ = 100%.`);
   legend(discover?`Скидка ${d}% (оранжевый). Платим ${100-d}% (зелёный).`:"Оранжевым выделена скидка, зелёным — оплата.");
   if(discover){msg(`Скидка ${fmt(a*d/100)} ₽. Платим ${fmt(a*(100-d)/100)} ₽.`);setReady(d===b)}
  }else if(topic==="graph"){
   lineGraph(discover);
  }else if(topic==="pythagoras"){
   const p=svg("0 0 410 340"),scale=220/(a+b+c),A=[80+a*scale,145],B=[80+a*scale,145-a*scale],C=[80+(a+b)*scale,145];
   const pts=z=>z.map(q=>q.join(",")).join(" "),sq3=[A,B,[B[0]-a*scale,B[1]],[A[0]-a*scale,A[1]]],sq4=[A,C,[C[0],C[1]+b*scale],[A[0],A[1]+b*scale]],sq5=[B,C,[C[0]+a*scale,C[1]-b*scale],[B[0]+a*scale,B[1]-b*scale]];
   const all=[...sq3,...sq4,...sq5],minX=Math.min(...all.map(z=>z[0])),minY=Math.min(...all.map(z=>z[1])),maxX=Math.max(...all.map(z=>z[0])),maxY=Math.max(...all.map(z=>z[1]));
   p.setAttribute("viewBox",`${minX-20} ${minY-20} ${maxX-minX+40} ${maxY-minY+40}`);
   for(const [poly,fill] of [[sq3,"#bad9c5"],[sq4,"#f2c3a7"],[sq5,"#e0e7dc"]])add(p,"polygon",{points:pts(poly),fill,stroke:"#45695b","stroke-width":1.4});
   add(p,"polygon",{points:pts([A,B,C]),fill:"white",stroke:"#183d33","stroke-width":2});
   add(p,"path",{d:`M${A[0]} ${A[1]-8}h8v8`,fill:"none",stroke:"#193d34"});
   const center=poly=>poly.reduce((s,p)=>[s[0]+p[0]/4,s[1]+p[1]/4],[0,0]);
   const labels=discover?[`${a}²`,`${b}²`,`${c}²`]:[`${a}²`,m?"?²":`${b}²`,m?`${c}²`:"?²"];
   p.setAttribute("aria-label",discover?
    (state.move?"Все 25 клеток заполнили квадрат на гипотенузе.":"На катетах два квадрата из 9 и 16 клеток. На гипотенузе пустой квадрат со стороной 5 см."):
    `Квадраты на сторонах прямоугольного треугольника. ${cfg.problem(first())}`);
   for(let i=0;i<3;i++){
    if(discover&&(state.move?i===2:i<2))continue;
    const [x,y]=center([sq3,sq4,sq5][i]);
    boxtext(p,x,y+5,labels[i],"#193d34",15);
   }
   if(discover){
    if(a===3&&b===4&&c===5){
      const cell=scale;
      for(let i=0;i<a*a+b*b;i++){const left=i<a*a,j=left?i:i-a*a;const side=left?a:b;
        const sx=left?B[0]-a*scale+(j%side+.5)*cell:A[0]+(j%side+.5)*cell;
        const sy=left?B[1]+(Math.floor(j/side)+.5)*cell:A[1]+(Math.floor(j/side)+.5)*cell;
        const u=[b/c,a/c],w=[a/c,-b/c],tx=B[0]+((i%c+.5)*u[0]+(Math.floor(i/c)+.5)*w[0])*cell,ty=B[1]+((i%c+.5)*u[1]+(Math.floor(i/c)+.5)*w[1])*cell;
        add(p,"rect",{x:-cell*.46,y:-cell*.46,width:cell*.92,height:cell*.92,rx:.8,fill:left?"#24684f":"#b65b39",stroke:"#fff","stroke-width":.6,transform:state.move?"translate("+tx+" "+ty+") rotate("+Math.atan2(a,b)*180/Math.PI+")":"translate("+sx+" "+sy+")"});
      }
    }
    const strip=elem("div","area-strip");const l=elem("div","area-a",`${a*a}`),r=elem("div","area-b",`${b*b}`);l.style.flex=String(a*a);r.style.flex=String(b*b);strip.append(l,r);if(state.move)viz.append(strip);
    legend(state.move?`${a*a} см² + ${b*b} см² = ${c*c} см²`:`Стороны ${a}, ${b} и ${c} см. Клетка — 1 см².`);
    msg(state.move?"Все клетки поместились точно. Мы проверили один треугольник. А если катеты другие?":"Нажми «Сложить площади», чтобы сравнить их с площадью большого квадрата.");setReady(state.move)
   }else legend("Знак ? обозначает неизвестную сторону.");
  }else if(topic==="probability"){
   const bag=elem("div","bag");
   for(let i=0;i<a+b;i++)bag.append(elem("span",i<a?"ball green":"ball orange",String(i+1)));
   bag.setAttribute("aria-hidden","true");viz.append(bag);
   legend(`${a} зелёных, ${b} оранжевых. У всех шаров равные шансы.`);
   if(discover){
    const {draws,green}=state;
    const stats=elem("div","stats");
    stats.append(elem("span","",`По одному: ${draws}`),elem("span","",`Зелёных: ${green}`),elem("span","",`Оранжевых: ${draws-green}`));
    viz.append(stats);
    if(draws){
     const track=elem("div","single-track"),part=elem("div","single-green");
     track.setAttribute("aria-hidden","true");part.style.width=100*green/draws+"%";track.append(part);viz.append(track);
     legend(`Частота зелёного по одному — ${green}/${draws}`);
    }
    msg(chanceObservation(a,b));
    setReady(draws>0&&state.samples.filter(s=>s.n===20).length>=2);
   }
  }else if(topic==="derivative"){
   const h=discover?state.h:si===3?0:b,bb=a+h;
   const visibleY=Math.max(6,a*a+1,bb*bb+1);
   const unit=Math.min(42,260/visibleY);
   const span=172/unit, X=x=>200+x*unit, Y=y=>306-y*unit;
   const p=svg("0 0 400 340"),defs=add(p,"defs"),cp=add(defs,"clipPath",{id:"der-clip"});add(cp,"rect",{x:20,y:15,width:360,height:310});
   add(p,"line",{x1:20,x2:380,y1:Y(0),y2:Y(0),stroke:"#8a9b90"});
   add(p,"line",{x1:X(0),x2:X(0),y1:15,y2:325,stroke:"#8a9b90"});
   const lineType=h!==0?"Секущая AB":!discover||state.leftSlope&&state.rightSlope?"Касательная в A":"Секущая не определена";
   p.setAttribute("aria-label",`${lineType}. Парабола y = x², a = ${fmt(a)}, h = ${fmt(h)}. ${h===0?"Точки совпали.":`B ${h<0?"левее":"правее"} A.`}`);
   const label=(x,y,text,color,size)=>{
    const node=boxtext(p,x,y,text,color,size);
    node.setAttribute("stroke","#edf2e9");node.setAttribute("stroke-width",4);node.setAttribute("paint-order","stroke");
   };
   for(const tick of [-1,1]){
    add(p,"line",{x1:X(tick),x2:X(tick),y1:Y(0)-4,y2:Y(0)+4,stroke:"#8a9b90"});
    label(X(tick),335,fmt(tick),"#435853",21);
   }
   add(p,"line",{x1:X(0)-4,x2:X(0)+4,y1:Y(1),y2:Y(1),stroke:"#8a9b90"});
   label(X(0)+(a>=0?-20:20),Y(1)+6,"1","#435853",21);
   const g=add(p,"g",{"clip-path":"url(#der-clip)"});
   // A quadratic Bézier with the endpoint tangents draws y = x² exactly.
   add(g,"path",{d:`M ${X(-span)} ${Y(span*span)} Q ${X(0)} ${Y(-span*span)} ${X(span)} ${Y(span*span)}`,fill:"none",stroke:"#24684f","stroke-width":3});
   const k=2*a+h;
   if(!discover || h!==0 || (state.leftSlope && state.rightSlope)){
    add(g,"line",{x1:X(-span),x2:X(span),y1:Y(a*a+k*(-span-a)),y2:Y(a*a+k*(span-a)),stroke:h===0?"#574899":"#b65528","stroke-width":3});
   }
   const near=h!==0&&Math.hypot(X(bb)-X(a),Y(bb*bb)-Y(a*a))<13;
   add(g,"circle",{cx:X(a),cy:Y(a*a),r:near?9:6,fill:near?"none":"#154837",stroke:near?"#154837":"white","stroke-width":near?3:1.5});
   if(h!==0)add(g,"circle",{cx:X(bb),cy:Y(bb*bb),r:near?4:6,fill:"#ad411d",stroke:"white","stroke-width":1.5});
   const sign=h<0?-1:1;
   label(X(a)-sign*18,Y(a*a)-11,"A","#193d34",23);
   if(h!==0)label(X(bb)+sign*18,Y(bb*bb)-11,"B","#9c391b",23);
   if(!discover)legend(h===0?`${lineType} · a = ${fmt(a)}`:`Секущая AB · a = ${fmt(a)} · h = ${fmt(h)}`);
   if(discover){
    legend(`y = x² · a = ${fmt(a)} · h = ${fmt(h)}`);
    legend(h===0?lineType:`Секущая AB · наклон ${fmt(k)}`);
    // Keep a measured secant from each side. At zero the points coincide.
    if(h<0 && h>=-0.5)state.leftSlope=[h,k];
    if(h>0 && h<=0.5)state.rightSlope=[h,k];
    const both=state.leftSlope && state.rightSlope;
    for(const [side,item] of [["Слева",state.leftSlope],["Справа",state.rightSlope]]){
     if(item&&item[0]!==h)legend(`Замер ${side.toLowerCase()} при h = ${fmt(item[0])} · наклон ${fmt(item[1])}`);
    }
    const next=!state.leftSlope?"Попробуй h = −0,5.":!state.rightSlope?"Сравни с h = 0,5.":"Сближай точки с двух сторон, затем выбери h = 0.";
    if(h===0){
     msg("Точки совпали. Секущая не определена. "+(both?
       `Для h ≠ 0 наклон равен 2a + h. С обеих сторон он стремится к ${fmt(2*a)}. Это наклон касательной.`:next));
    }else msg(`Наклон секущей (f(a+h) − f(a))/h = ${fmt(k)}. ${next}`);
    setReady(Boolean(both) && h===0);
   }
  }else{
   const t=discover?state.t:a;
   const example=discover?sectionExamples[state.plane]:null;
   const p=svg("0 0 400 300");
   const project=([x,y,z])=>[168.5+168*x-105*y,149+53*x+86*y-137*z];
   const equation=example?example.equation:`x + y + z = ${fmt(t)}`;
   const edge=t<=1?[[0,0,0],[1,0,0]]:t<=2?[[1,0,0],[1,0,1]]:[[1,1,0],[1,1,1]];
   const edgeText=t<=1?"y = 0, z = 0":t<=2?"x = 1, y = 0":"x = 1, y = 1";
   const markEdge=!discover&&si===1;
   // Keep the model's name stable as the slider changes its description.
   p.setAttribute("aria-describedby","cube-plane-description");
   add(p,"desc",{id:"cube-plane-description"},`Единичный куб. Плоскость ${equation}. ${markEdge?"Выделено ребро "+edgeText+".":"Скрытые линии показаны штрихами."}`);
   function drawSegment(a,b,color,width){
    const [x1,y1]=project(a),[x2,y2]=project(b);
    const attrs={x1,y1,x2,y2,stroke:color,"stroke-width":width};
    if(!visibleCubeSegment(a,b))attrs["stroke-dasharray"]="5 4";
    add(p,"line",attrs);
   }
   const pts=example?example.points:section(t);
   for(const [i,j] of edges)if(!visibleCubeSegment(v[i],v[j]))drawSegment(v[i],v[j],"#87998f",1.7);
   add(p,"polygon",{points:pts.map(z=>project(z).join(",")).join(" "),fill:"#eab095","fill-opacity":.55});
   for(const [i,j] of edges)if(visibleCubeSegment(v[i],v[j]))drawSegment(v[i],v[j],"#577266",1.9);
   if(markEdge){
    const [[x1,y1],[x2,y2]]=edge.map(project);
    add(p,"line",{class:"chosen-edge",x1,y1,x2,y2,stroke:"#574899","stroke-width":6,
     "stroke-dasharray":visibleCubeSegment(...edge)?"none":"9 5"});
   }
   pts.forEach((point,i)=>drawSegment(point,pts[(i+1)%pts.length],"#a24627",2.7));
   for(const z of pts){const [x,y]=project(z);add(p,"circle",{cx:x,cy:y,r:!example&&[.35,.4,2.6,2.65].includes(t)?3:4,fill:"#934322"})}
   legend(`Плоскость ${equation}.`);
   if(markEdge)legend(`Выделено ребро ${edgeText}.`);
   if(discover){
    if(!example&&pts.length===6)state.hexFound=true;
    msg(example?example.note:t===1||t===2?"Треугольник. В каждой из трёх вершин встречаются три ребра куба. Одна точка может принадлежать сразу нескольким рёбрам.":`Вершин: ${pts.length}. ${pts.length===6?"Шестиугольник найден!":"Ищи шесть точек между t = 1 и t = 2."}`);
    setReady(state.hexFound);
   }
  }
 }
 function buildControls(){
  controls.replaceChildren();
  if(topic==="percent"){range("Скидка, %",0,100,1,state.pct,n=>{state.pct=n;state.forecast=undefined;draw()});}
  if(topic==="graph"){
   range("k =",-3,3,.5,state.k,n=>{state.k=n;draw()});
   range("b =",-3,3,1,state.b,n=>{state.b=n;draw()});
   const label=()=>state.wide?"Вернуть шаг оси x":"Удвоить шаг оси x";
   const changeScale=button(label(),()=>{state.wide=!state.wide;changeScale.textContent=label();draw();focusVisible(changeScale)},"secondary");
   changeScale.id="x-scale";controls.append(changeScale);
  }
  if(topic==="pythagoras"){
   const label=()=>state.move?"Вернуть клетки":"Сложить площади";
   const move=button(label(),()=>{state.move=!state.move;move.textContent=label();draw()});
   controls.append(move);
  }
  if(topic==="probability"){
   const [green,orange]=first();
   const drawGreen=()=>Math.random()*(green+orange)<green;
   const single=button("Вытянуть шар",()=>{
    const found=drawGreen();state.green+=Number(found);state.draws++;
    state.batch=false;state.last=found?"зелёный":"оранжевый";draw();focusVisible(single);
   });
   controls.append(single);
   for(const n of [20,200,2000]){
    const run=button(`${n} опытов`,()=>{
     let count=0;for(let i=0;i<n;i++)count+=Number(drawGreen());
     const older=state.samples.filter(sample=>sample.n===n);
     if(older.length>=2)state.samples.splice(state.samples.indexOf(older[0]),1);
     state.samples.push({n,count});state.batch=true;
     draw();focusVisible(run);
    },"secondary");
    controls.append(run);
   }
  }
  if(topic==="derivative"){
   const setH=n=>{state.h=n;draw()};
   const slider=range("h =", -1.5,1.5,.05,state.h,setH);
   for(const h of [-.5,.5,0])controls.append(button(`h = ${fmt(h)}`,()=>{
    slider.value=h;slider.dispatchEvent(new Event("input"));
   },"secondary"));
  }
  if(topic==="section"){
   const text={
    goal:"Поймай шестиугольник.",
    diagonal:"Какие стороны прямоугольника совпадают с рёбрами куба?",
    parallel:"Равна ли площадь сечения площади грани?",
    compare:"Сравни срезы. Чтобы снова менять t, верни наклонную плоскость.",
    slider:"Параметр плоскости t =",back:"Вернуть наклонную плоскость"
   };
   const slider=range(text.slider,.25,2.75,.05,state.t,n=>{state.t=n;draw()});
   const presets=Object.entries(sectionExamples).map(([key,example])=>{
    const control=button(example.label,()=>changePlane(key),"secondary");
    controls.append(control);
    return [key,control];
   });
   const back=button(text.back,()=>changePlane("slanted"),"secondary");
   controls.append(back);
   function syncPlane(){
    const tilted=state.plane==="slanted";
    slider.disabled=!tilted;
    if(slider.parentElement)slider.parentElement.hidden=!tilted;
    $("goal").textContent=tilted?text.goal:text[state.plane];
    $("intro").textContent=tilted?cfg.intro:text.compare;
    for(const [key,control] of presets)control.setAttribute("aria-pressed",String(key===state.plane));
   }
   function changePlane(key){
    state.plane=key;state.maxOpen=false;syncPlane();draw();
    if(key==="slanted")focusVisible(slider);
   }
   syncPlane();
  }
  controls.append(button(paused?"Повторить только опыт":"Заново",()=>{resetState();buildControls();draw();controls.querySelector("input,button").focus()},"secondary"));
 }
 // The step form stays mounted. Leaving it for the model does not erase
 // the draft, a locked answer, prior help, or the first-attempt status.
 let paused=null;
 const focusedPairs=new WeakMap();
 const independent=typeof MathExamTransfer==="function" ?
   MathExamTransfer({topic,host:$("transfer-list"),matchesExact,parse,quantity,onSupport:notePausedHelp,focusPair,watchField}) : null;
 function notePausedHelp(){
  if(paused && paused.mode==="solo"&&!passed&&!paused.summary)helped=true;
 }
 function select(view){
  $("choose-discovery").setAttribute("aria-pressed",String(view==="discovery"));
  $("choose-practice").setAttribute("aria-pressed",String(view==="practice"));
  $("choose-transfer").setAttribute("aria-pressed",String(view==="transfer"));
  $("transfer-list").hidden=view!=="transfer";
  $("discovery").hidden=view!=="discovery";
  $("practice").hidden=view!=="practice";
  $("summary").hidden=true;
  controls.hidden=obs.hidden=view!=="discovery";
  viz.hidden=view==="transfer" || (view==="practice"&&!showModel);
  $("intro").textContent=view==="discovery"?cfg.intro:view==="transfer"?
   "Выбери способ сам. После ответа объясни свой ход.":
   "Решай по одному шагу. В опыт можно заглянуть и вернуться к своей записи.";
 }
 function pauseStep(){
  if(mode==="guided"||mode==="solo"){
   paused={mode,ci,summary:!$("summary").hidden};
  }
 }
 function openDiscovery(){
  pauseStep();
  notePausedHelp();
  mode="discover";ci=0;
  select("discovery");
  stage.textContent="1. Открытие";
  $("to-practice").textContent=paused?"Вернуться к решению →":"Теперь решим по шагам →";
  if(topic!=="section")$("goal").textContent={percent:`Установи скидку ${first()[1]}%.`,graph:`Получи ${eq(...first())}.`,pythagoras:"Сравни площади квадратов.",probability:"Вытяни шар. Дважды запусти серию из 20 опытов и сравни результаты.",derivative:"Двигай B к A слева и справа. Сравни наклоны."}[topic];
  buildControls();draw();
  if(paused)$("to-practice").disabled=false;
 }
 function focusVisible(target){
  target.focus({preventScroll:true});
  const rect=target.getBoundingClientRect?.();
  if(rect && (rect.top<8 || rect.bottom>window.innerHeight-60)){
   target.scrollIntoView({block:"center",behavior:"instant"});
  }
 }
 // Keep a focused control with its question or reply. A tall explanation
 // begins at its heading and remains scrollable. visualViewport accounts
 // for the part of a mobile screen covered by the on-screen keyboard.
 function revealPair(target,first,last,context){
  if(typeof window==="undefined"||!target.getBoundingClientRect||!target.getClientRects().length)return;
  const view=window.visualViewport;
  const top=view?.offsetTop||0,height=view?.height||window.innerHeight;
  const room=height-16;
  let from=first.getBoundingClientRect().top,to=last.getBoundingClientRect().bottom;
  if(context&&to-context.getBoundingClientRect().top<=room)from=context.getBoundingClientRect().top;
  if(to-from>room){
   if(target===last)from=to-room;
   else to=from+room;
  }
  const delta=from<top+8?from-top-8:to>top+height-8?to-top-height+8:0;
  if(Math.abs(delta)>.5)window.scrollBy({top:delta,behavior:"instant"});
 }
 function focusPair(target,first,last,context){
  if(!focusedPairs.has(target)||target.tagName!=="INPUT"){
   focusedPairs.set(target,()=>{
    const end=target.tagName==="SUMMARY"&&!target.parentElement.open?target:last;
    if(first.getClientRects().length&&end.getClientRects().length)revealPair(target,first,end,context);
   });
  }
  target.focus({preventScroll:true});
  revealPair(target,first,last,context);
  // A browser can still adjust scroll anchoring after a focused button
  // appears. Measure the final layout only if the same pair is still active.
  if(typeof window!=="undefined")window.requestAnimationFrame(()=>{
   if(document.activeElement===target&&first.getClientRects().length&&last.getClientRects().length){
    revealPair(target,first,last,context);
   }
  });
 }
 function watchField(field,question,reply,context){
  const reposition=()=>{
   if(document.activeElement!==field||field.readOnly||field.disabled)return;
   if(reply.textContent)revealPair(field,field,reply,question);
   else revealPair(field,question,field,context);
  };
  field.addEventListener?.("focus",()=>requestAnimationFrame(reposition));
  focusedPairs.set(field,reposition);
 }
 // When a phone turns or a keyboard opens, read the current focus at
 // paint time. Old hidden tasks must never scroll a newer one into view.
 if(typeof window!=="undefined"){
  let pending=false;
  const resized=()=>{
   if(pending)return;
   pending=true;
   window.requestAnimationFrame(()=>{
    pending=false;
    const target=document.activeElement,restore=focusedPairs.get(target);
    if(restore)restore();
    // A button reached by Tab may never have received programmatic focus.
    else if(target?.matches("button,summary"))revealPair(target,target,target);
   });
  };
  window.addEventListener("resize",resized);
  window.visualViewport?.addEventListener("resize",resized);
 }
 watchField(input,q,feedback,prompt);
 function startDiscovery(){
  paused=null;mode="discover";si=0;clean=assisted=0;credited.clear();passed=false;
  resetState();openDiscovery();
 }
 function startPractice(nextMode,focusInput=true){
  mode=nextMode;si=0;helped=false;attempts=0;passed=false;showModel=mode==="guided";
  select("practice");stage.textContent=mode==="guided"?"2. По шагам":"3. Новый пример";renderStep(focusInput);
 }
 function resumeStep(initialCase){
  if(mode==="guided"||mode==="solo")return;
  if(!paused){ci=initialCase;startPractice("guided");return}
  const prev=paused;paused=null;mode=prev.mode;ci=prev.ci;
  select("practice");
  if(prev.summary){finish();return}
  stage.textContent=mode==="guided"?"2. По шагам":"3. Новый пример";
  if(showModel)draw();else viz.replaceChildren();
  (passed?$("next-step"):input).focus({preventScroll:true});
 }
 function visitTransfer(startDirect=false){
  if(mode==="transfer")return;
  pauseStep();mode="transfer";select("transfer");
  stage.textContent="Самостоятельная задача";
  if(startDirect===true&&independent.showDirect)independent.showDirect();else independent.show();
 }
 // An explanation shown before a transfer task is different from a
 // return to teaching material while that task is still in progress.
 let stepExplanationVisible=false;
 function noteStepExplanation(){
  stepExplanationVisible=true;
  independent?.noteReview(true);
 }
 function stepUnit(){
  if(topic==="percent")return si===2?"%":"₽";
  if(topic==="probability"&&si<2)return "шт.";
  if(topic==="pythagoras")return si===3?"см":"см²";
  return "";
 }
 function renderStep(focusInput=true){
  stepExplanationVisible=false;
  if(showModel)independent?.noteReview();
  const unit=$("answer-unit");
  unit.textContent=stepUnit();unit.hidden=!unit.textContent;
  const steps=cfg.steps(first()),step=steps[si];prompt.textContent=cfg.problem(first());q.textContent=step.q;$("step-number").textContent=`Шаг ${si+1} из ${steps.length}`;
  viz.hidden=!showModel;if(showModel)draw();else viz.replaceChildren();$("show-model").hidden=mode==="guided"||showModel;
  form.hidden=false;input.disabled=false;input.value="";$("check").disabled=false;$("hint").disabled=false;$("next-step").hidden=true;feedback.textContent="";feedback.className="feedback";if(focusInput)focusPair(input,q,input,prompt);
 }
 function finish(){
  $("practice").hidden=true;$("summary").hidden=false;viz.hidden=true;controls.hidden=true;stage.textContent="Результат";$("summary-text").textContent=`За этот маршрут: ${clean} разных шагов самостоятельно с первой числовой попытки без модели и подсказок, ${assisted} разных шагов с моделью, подсказкой или исправлением. Подсказка или разбор в другой задаче во время шага тоже считаются помощью. Повтор уже зачтённого шага не увеличивает счётчики.`;
  $("next-example").textContent=mode==="guided"?"Новый пример по шагам без модели":"Ещё один пример";
  $("next-example").onclick=()=>{ci=(ci+1)%cfg.cases.length;startPractice("solo")};
  $("retry").onclick=()=>startPractice(mode);
  focusVisible($("summary-title"));
 }
 input.oninput=()=>{if(!passed){
  stepExplanationVisible=false;
  feedback.textContent="";feedback.className="feedback";
 }};
 form.onsubmit=e=>{
  e.preventDefault();if(passed)return;
  stepExplanationVisible=false;
  const {value,unitError,formatError}=quantity(input.value,stepUnit(),topic==="probability"&&si>=2),step=cfg.steps(first())[si];
  if(!Number.isFinite(parse(value))){
   feedback.textContent=formatError||(stepUnit()?"Введи число. Единица измерения уже стоит рядом с полем.":"Введи число. Для записи дроби раздели числитель и знаменатель знаком «/».");
   feedback.className="feedback error";focusPair(input,input,feedback,q);return;
  }
  attempts++;
  if(!unitError&&matchesExact(value,step.a)){
   passed=true;
   const key=`${ci%cfg.cases.length}:${si}`;
   if(!credited.has(key)){
    credited.add(key);
    if(mode==="guided"||showModel||helped||attempts>1)assisted++;else clean++;
   }
   noteStepExplanation();
   feedback.textContent="Верно. "+step.why;feedback.className="feedback ok";
   input.disabled=true;$("check").disabled=true;$("hint").disabled=true;$("next-step").hidden=false;focusPair($("next-step"),feedback,$("next-step"));
  }else{
   const key=Object.keys(step.wrong).find(k=>matchesExact(value,k));
   if(unitError||key!==undefined||attempts>1)noteStepExplanation();
   feedback.textContent=unitError||step.wrong[key]||"Пока не совпало. "+(attempts>1?step.h:"Проверь вычисление или открой подсказку.");
   feedback.className="feedback error";if(attempts>1)helped=true;
   focusPair(input,input,feedback,q);
  }
 };
 $("hint").onclick=()=>{if(passed)return;helped=true;noteStepExplanation();feedback.textContent=cfg.steps(first())[si].h;feedback.className="feedback hint";focusPair(input,input,feedback,q)};
 $("show-model").onclick=()=>{helped=true;independent?.noteReview();showModel=true;viz.hidden=false;draw();$("show-model").hidden=true;viz.tabIndex=-1;focusVisible(viz)};
 $("next-step").onclick=()=>{si++;if(si>=cfg.steps(first()).length){finish();return}attempts=0;helped=mode==="solo"&&showModel;passed=false;renderStep()};
 function chooseStep(initialCase){
  resumeStep(initialCase);
  if(!$("summary").hidden)focusVisible($("summary-title"));
  else if(passed)focusPair($("next-step"),feedback,$("next-step"));
  else if(feedback.textContent)focusPair(input,input,feedback,q);
  else focusPair(input,q,input,prompt);
 }
 $("to-practice").onclick=()=>chooseStep(0);
 $("again").onclick=$("choose-discovery").onclick=()=>{
  if(mode!=="discover"){
   if(mode==="transfer")independent.noteReview();
   openDiscovery();
   focusVisible($("choose-discovery"));
  }
 };
 $("choose-practice").onclick=()=>{
  // Resuming a score screen or an empty unassisted step gives no help.
  if(mode==="transfer"&&paused&&!paused.summary&&(showModel||stepExplanationVisible)){
   independent.noteReview();
  }
  // The two actions within a workshop refer to the same demonstration.
  chooseStep(0);
 };
 if(independent){
  $("choose-transfer").hidden=$("transfer-after").hidden=false;
  $("choose-transfer").onclick=()=>visitTransfer();
  $("transfer-after").onclick=()=>visitTransfer(topic==="percent");
  if(topic==="percent")$("transfer-after").textContent="Сначала простой пример без шагов →";
 }
 const resetPrompt=$("reset-prompt");
 function resetSteps(){
  if(mode==="transfer")independent.noteReview();
  input.value="";helped=false;attempts=0;
  startDiscovery();
  focusVisible($("choose-discovery"));
 }
 $("restart").onclick=()=>{
  const hasWork=credited.size || attempts || helped || input.value || paused || mode==="transfer";
  if(!hasWork){resetSteps();return}
  if(resetPrompt?.showModal){resetPrompt.showModal();return}
  if(typeof window==="undefined" || window.confirm($("reset-effect").textContent))resetSteps();
 };
 $("keep-work").onclick=()=>resetPrompt.close();
 $("reset-steps").onclick=()=>{resetPrompt.close();resetSteps()};
 if(params.get("from")==="gallery" && Object.hasOwn(config,requestedTopic)){
  $("home-link").href="/?discovery="+(topic==="section"?"section3d":topic)+"#mx-explore-"+topic;
  $("home-link").textContent="← К карточке";
 }
 if(Object.hasOwn(config,requestedTopic)) document.title=cfg.title+" · MathExam";
 $("title").textContent=cfg.title;$("level").textContent=cfg.level;$("intro").textContent=cfg.intro;$("advanced").href=cfg.link;$("advanced").textContent=cfg.linkLabel+" →";
 const nav=$("topics");for(let [id,c] of Object.entries(config)){const a=elem("a","",c.title);a.href="?topic="+id;if(id===topic){a.setAttribute("aria-current","page");a.onclick=event=>event.preventDefault()}nav.append(a)}
 startDiscovery();
 // A direct practice link is a choice of route. It earns no discovery credit.
 if(params.get("start")==="practice"){
  // Keep the heading and model in view on a narrow direct entry.
  // Never open the keyboard or focus a field below the first screen.
  ci=1;startPractice("guided",false);
  $("choose-practice").focus({preventScroll:true});
 }
}
if(typeof module==='object'&&module.exports)module.exports=core();else app();
