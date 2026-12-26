'use strict';
// Each demonstration changes a parameter of the worked example. The same
// functions render the initial, script-free figures at build time.
(() => {
  const labs=Object.create(null);
  const ink='#18343c',green='#146556',red='#a44029',light='#d5ece2',sand='#fae5c8',line='#bccbc5';
  const fmt=n=>String(n).replace('.',',').replace('-','−');
  const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;');
  const txt=(x,y,s,color=ink,size=16,anchor='middle')=>
    `<text x="${x}" y="${y}" fill="${color}" font-family="DejaVu Sans,sans-serif" font-size="${size}" stroke="none" text-anchor="${anchor}">${escape(s)}</text>`;
  {
    const block=(x,y,w,h,fill,stroke='none',size=1.5)=>
      '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+size+'"/>';
    const trace=(d,color=ink,size=2,dash='')=>
      '<path d="'+d+'" stroke="'+color+'" stroke-width="'+size+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
    labs['berezanskaya/equal-shares'] = {
      title:'Собери плитки в группы',label:'Синие плитки из 12',min:1,max:12,at:8,
      prompt:'Меняй число синих плиток. Когда удаётся объединить их в пары, тройки или четвёрки, сохранив одинаковый цвет внутри каждой группы?',
      why:'Делить нужно и число синих плиток, и весь ряд на одно и то же число. Чтобы сразу получить несократимую дробь, выбирай наибольший общий делитель этих двух чисел. Например, шесть синих плиток можно разбить и на пары, и на тройки. На схеме выбрана самая крупная группа.',
      render(n){
        let size=n;
        while(12%size || n%size)size--;
        const groups=12/size, full=n/size, part=n===12?'1':full+'/'+groups;
        const drawing=txt(180,30,'Всего 12 плиток')+
          Array.from({length:12},(_,i)=>block(24+26*i,56,26,38,i<n?'#86bce5':'#ffffff',ink,1)).join('')+
          Array.from({length:groups},(_,i)=>{
            const x=24+26*size*i;
            return trace('M'+(x+3)+' 105v8h'+(26*size-6)+'v-8',green,2.4);
          }).join('')+txt(180,145,'Размер группы — '+size,ink)+txt(180,180,n+'/12'+(size===1?'':' = '+part),green,21);
        return {drawing,value:n+' из 12',alt:'Синих плиток '+n+' из 12. В каждой группе по '+size+'.',
          note:size===1?'Общих делителей, кроме единицы, нет. Сократить эту дробь нельзя.':
            'Синих групп '+full+' из '+groups+'. И числитель, и знаменатель делим на '+size+'.'};
      }
    };
    labs['berezanskaya/percent-part'] = {
      title:'Заполни зрительный зал',label:'Занятые секции из 10',min:0,max:10,at:3,
      prompt:'В зале 240 мест. Каждое деление добавляет 10 % всех мест. Сколько человек войдёт, если увеличить заполнение с 30 % до 50 %?',
      why:'Десятая часть зала вмещает 24 человека. Чтобы заполнить ещё две такие части, нужно 48 человек. За 100 % всё время принимаем вместимость всего зала.',
      render(n){
        const seats=n*24;
        const drawing=txt(180,27,'240 мест в зале')+
          Array.from({length:10},(_,i)=>block(20+i*32,47,32,43,i<n?light:'#ffffff',ink,1)+txt(36+i*32,75,'24',ink,17)).join('')+
          txt(180,129,n*10+' % → '+n+' × 24 = '+seats,green,20)+txt(180,166,'Свободных мест — '+(240-seats),ink,17);
        return {drawing,value:n*10+' %',alt:'Число занятых секций — '+n+' из 10. В каждой секции 24 места.',
          note:'Занятых мест — '+seats+'. Ещё '+(240-seats)+' остаются свободными. Сумма всегда равна 240.'};
      }
    };
    labs['pogorelov-space/normal'] = {
      title:'Подвинь основание наклонной',label:'Длина проекции',min:3,max:12,at:12,
      prompt:'Точка S остаётся на высоте 5 см. Двигай A по лучу из H. Как меняется длина наклонной SA при увеличении её проекции HA?',
      why:'Треугольник SHA прямоугольный. При неизменном катете SH растёт квадрат второго катета HA, а с ним и квадрат гипотенузы SA. Поэтому из двух наклонных больше та, у которой больше проекция.',
      render(x){
        const ax=32+14*x, sq=25+x*x;
        const drawing=trace('M32 57V127H210',ink)+trace('M32 114H45V127',ink,1.8)+
          trace(`M32 57L${ax} 127`,red,3)+`<circle cx="${ax}" cy="127" r="4" fill="${red}"/>`+
          txt(32,43,'S')+txt(19,145,'H')+txt(ax,148,'A',red)+txt(16,93,'5')+
          txt((32+ax)/2,167,String(x),green,18)+txt(282,66,'SA² = 5² + '+x+'²')+
          txt(282,99,'SA² = '+sq,red,18)+txt(282,134,'SA = '+(Number.isInteger(Math.sqrt(sq))?Math.sqrt(sq):'√'+sq),red,18);
        return {drawing,value:`HA = ${x} см`,alt:`Проекция HA равна ${x} см, высота SH равна 5 см, прямой угол при H.`,
          note:`Сумма квадратов катетов равна ${sq} см². Сравни её со значением на соседнем делении.`};
      }
    };
    labs['pogorelov-space/sphere'] = {
      title:'Сдвинь секущую плоскость',label:'Расстояние от центра',min:2,max:9,at:6,
      prompt:'Радиус шара 10 см. Предскажи, как изменится площадь сечения, если плоскость отодвинуть от центра. Проверь догадку.',
      why:'В прямоугольном треугольнике OHB длина OB постоянна. Чем больше OH, тем меньше HB² = 100 − OH². Площадь круга сечения равна π · HB², поэтому она уменьшается.',
      render(h){
        const y=100-8*h,sq=100-h*h,dx=8*Math.sqrt(sq);
        const drawing=`<circle cx="100" cy="100" r="80" fill="${light}"/>`+
          trace(`M100 100V${y}M100 100L${100+dx} ${y}`,ink)+
          trace(`M${100-dx} ${y}H${100+dx}`,red,3)+trace(`M100 ${y+9}h9v-9`,ink,1.8)+
          txt(99,119,'O')+txt(91,y-7,'H')+txt(114+dx,y,'B')+
          txt(272,61,'OH = '+h+' см')+txt(272,94,'HB² = 100 − '+h+'²')+
          txt(272,134,'S = '+sq+'π см²',red,18);
        return {drawing,value:`OH = ${h} см`,alt:`Сечение на расстоянии ${h} см от центра шара. Радиус HB перпендикулярен OH.`,
          note:`Квадрат радиуса сечения равен ${sq} см². Сравни с квадратом радиуса шара, равным 100 см².`};
      }
    };
    labs['larichev-ii/line'] = {
      title:'Найди нуль линейной функции',
      label:'Свободный член',min:-4,max:4,at:-3,
      prompt:'Меняй b в уравнении y = 2x + b. Куда сдвинется пересечение с осью x, если добавить к b единицу?',
      why:'На горизонтальной оси y = 0. Из 2x + b = 0 получаем x = −b/2. Поэтому при увеличении b на 1 точка на оси x перемещается на половину единицы влево.',
      render(b){
        const X=x=>104+28*x,Y=y=>100-14*y;
        let drawing='';
        for(let i=-3;i<=3;i++)drawing+=trace(`M${X(i)} 16V184M20 ${Y(2*i)}H188`,line,.8);
        const first=Math.max(-3,(-6-b)/2),last=Math.min(3,(6-b)/2);
        drawing+=trace('M10 100H201l-6-4m6 4-6 4M104 190V8l-4 6m4-6 4 6',ink,1.5)+
          trace(`M${X(first)} ${Y(2*first+b)}L${X(last)} ${Y(2*last+b)}`,green,3)+
          txt(201,120,'x')+txt(89,18,'y')+
          `<circle cx="${X(-b/2)}" cy="100" r="5" fill="${red}" stroke="white"/>`+
          txt(278,48,'y = 2x'+(b?' '+(b>0?'+':'−')+' '+Math.abs(b):''),green,18)+
          txt(278,96,'На оси x',ink,15)+txt(278,124,`(${fmt(-b/2)}; 0)`,red,20)+
          txt(278,169,'По x шаг 1',ink,14)+txt(278,188,'По y шаг 2',ink,14);
        return {value:'b = '+fmt(b),drawing,alt:`Прямая пересекает оси в точках (${fmt(-b/2)}; 0) и (0; ${fmt(b)}).`,
          note:`При b = ${fmt(b)} уравнение для нуля функции имеет вид 2x = ${fmt(-b)}. Получаем x = ${fmt(-b/2)}.`};
      }
    };
    labs['larichev-ii/vertex'] = {
      title:'Измени число корней сдвигом параболы',
      label:'Высота вершины',min:-4,max:3,at:-1,
      prompt:'У параболы y = (x − 2)² + k вершина лежит на прямой x = 2. Сколько пересечений с осью x останется, когда вершина окажется выше неё?',
      why:'Корни удовлетворяют равенству (x − 2)² = −k. Слева квадрат. При k > 0 действительных корней нет, при k = 0 есть один, а при k < 0 их два.',
      render(k){
        const X=x=>57+26*x,Y=y=>128-13*y;
        const count=k<0?'Два корня':k?'Корней нет':'Один корень';
        let drawing='';
        for(let i=-1;i<=5;i++)drawing+=trace(`M${X(i)} 24V180`,line,.8);
        for(let i=-4;i<=8;i++)drawing+=trace(`M31 ${Y(i)}H187`,line,.8);
        drawing+=trace('M14 128H200l-6-4m6 4-6 4M57 189V10l-4 6m4-6 4 6',ink,1.5)+
          txt(202,149,'x')+txt(40,18,'y')+trace('M109 20V185',ink,1.2,'4 4')+
          trace(`M${X(-.4)} ${Y(k+5.76)}Q109 ${Y(k-5.76)} ${X(4.4)} ${Y(k+5.76)}`,green,3)+
          `<circle cx="109" cy="${Y(k)}" r="5" fill="${green}" stroke="white"/>`;
        if(k<=0)for(const x of new Set([2-Math.sqrt(-k),2+Math.sqrt(-k)]))
          drawing+=`<circle cx="${X(x)}" cy="128" r="5" fill="${red}" stroke="white"/>`;
        drawing+=txt(278,47,'Вершина',ink,15)+txt(278,75,`(2; ${fmt(k)})`,green,20)+
          txt(278,124,`(x − 2)² = ${fmt(-k)}`,ink,17)+txt(278,157,count,red,17);
        return {value:'k = '+fmt(k),drawing,alt:`Вершина в точке (2; ${fmt(k)}). ${count}.`,
          note:count+'. '+(k<0?'Обе точки на оси x отстоят от числа 2 на √'+(-k)+'.':k?'Вся парабола лежит выше оси x.':'Парабола касается оси x при x = 2.')};
      }
    };
    labs['larichev-ii/infinite'] = {
      title:'Закрась половину остатка',
      label:'Число шагов',min:1,max:6,at:4,
      prompt:'На каждом шаге закрашивай половину ещё белой полосы. Может ли белая часть исчезнуть после конечного числа шагов?',
      why:'Каждый шаг делит ненулевую длину пополам. После n шагов белая часть равна 1/2ⁿ метра. Она стремится к нулю, поэтому сумма длин закрашенных частей стремится к метру.',
      render(n){
        const d=2**n;
        let drawing=txt(180,35,'1 м',ink,18)+trace('M20 54V44M20 49H340M340 54V44',ink,1.5)+block(20,66,320,46,'white');
        for(let i=1;i<=n;i++)drawing+=block(340-640/2**i,66,320/2**i,46,i%2?green:light,ink,1);
        drawing+=block(20,66,320,46,'none',ink,1.5)+trace(`M${340-160/d} 114V128H281V139`,red,1.5)+
          txt(100,155,'Закрашено',ink,15)+txt(100,182,`${d-1}/${d} м`,green,20)+
          txt(281,155,'Осталось',ink,15)+txt(281,182,`1/${d} м`,red,20);
        return {value:'n = '+n,alt:`Закрашено ${d-1}/${d} м. Белая часть равна 1/${d} м.`,drawing,
          note:`После шага № ${n} осталось 1/${d} м. Длина закрашенной части равна 1 − 1/${d} = ${d-1}/${d} м.`};
      }
    };
    labs['larichev-ii/interest'] = {
      title:'Сравни простые и сложные проценты',
      label:'Годовая ставка',min:1,max:10,at:5,
      prompt:'Вклад составляет 4000 рублей. Сравни доходы за второй год при двух условиях. Что меняется, если проценты за первый год оставить на вкладе?',
      why:'При простой схеме проценты начисляют на 4000 рублей. При капитализации второй раз они начисляются и на доход первого года. Разность равна 4000 · (p/100)².',
      render(n){
        const gain=40*n,extra=4000*n*n/10000,second=gain+extra;
        const drawing=txt(180,23,'Доход за второй год',ink,17)+
          txt(18,53,'С начальной суммы',ink,15,'start')+
          block(18,63,gain*.55,27,green)+txt(341,83,gain+' ₽',ink,16,'end')+
          txt(18,123,'С начисленными процентами',ink,15,'start')+
          block(18,133,gain*.55,27,green)+block(18+gain*.55,133,extra*.55,27,red)+
          txt(341,153,fmt(second)+' ₽',ink,16,'end')+txt(180,188,'Разница '+fmt(extra)+' ₽',red,16);
        return {value:n+'%',drawing,alt:`За второй год получим ${gain} руб. без капитализации или ${fmt(second)} руб. с ней.`,
          note:`За первый год прибавится ${gain} руб. Если их оставить, за два года на счёте накопится ${fmt(4000+2*gain+extra)} руб.`};
      }
    };
    labs['larichev/letters'] = {
      title:'Сосчитай промежутки между фонарями',
      label:'Фонари',min:2,max:9,at:8,
      prompt:'Расстояние между соседними фонарями равно 6 м. Сколько таких отрезков получится, если поставить в ряд ещё один фонарь?',
      why:'Для одного промежутка нужны два фонаря. Дальше каждый новый фонарь добавляет один промежуток. Между крайними фонарями n − 1 одинаковых отрезков по 6 м.',
      render(n){
        const gap=38,left=28,right=left+(n-1)*gap;
        let drawing=trace('M12 108H348',line);
        for(let i=0;i<n;i++){
          const x=left+i*gap;
          drawing+=trace(`M${x} 108V58m-6 50h12m-16-65h20l-4 15h-12Z`,ink)+
            block(x-5,46,10,9,sand)+trace(`M${x-11} 43l11-9 11 9`,ink);
          if(i<n-1)drawing+=trace(`M${x} 117v9m0-4h38m0-5v9`,green,1.5)+txt(x+19,146,'6 м',green,14);
        }
        drawing+=txt(180,183,`6 · (${n} − 1) = ${6*(n-1)} м`,red,20);
        return {value:'n = '+n,alt:`Фонарей в ряду — ${n}. Промежутков по 6 м — ${n-1}.`,drawing,
          note:`От первого фонаря до последнего ${n-1===1?'один промежуток':n-1<=4?(n-1)+' промежутка':(n-1)+' промежутков'}. Весь путь занимает ${6*(n-1)} м.`};
      }
    };
    labs['larichev/systems'] = {
      title:'Сдвинь одну из двух прямых',
      label:'Сумма x + y',min:1,max:3,at:2,
      prompt:'Второе уравнение y = 2x − 1 сохрани. Увеличь сумму x + y на 3. На сколько клеток вправо и вверх переместится точка пересечения?',
      why:'При подстановке получаем x + (2x − 1) = 3x − 1. Чтобы сумма выросла на 3, достаточно увеличить x на 1. Значение y тогда возрастёт на 2.',
      render(n){
        const b=3*n-1,y=2*n-1,X=x=>44+16*x,Y=v=>150-16*v;
        let drawing='';
        for(let i=0;i<=8;i++)drawing+=trace(`M${X(i)} 22V166M28 ${Y(i)}H172`,line,.75);
        drawing+=trace('M20 150H189l-6-4m6 4-6 4M44 173V9l-4 6m4-6 4 6',ink,1.5)+
          txt(192,171,'x')+txt(26,19,'y')+txt(32,168,'0',ink,14)+
          trace(`M44 ${Y(y)}H${X(n)}V150`,ink,1.4,'3 3')+
          txt(29,Y(y)+5,y,ink,15)+txt(X(n),187,n,ink,15)+
          trace(`M44 ${Y(b)}L${X(Math.min(8,b+1))} ${Y(Math.max(-1,b-8))}`,green,2.7)+
          trace('M44 166L116 22',red,2.7)+
          `<circle cx="${X(n)}" cy="${Y(y)}" r="4.5" fill="${ink}" stroke="#fff" stroke-width="1.5"/>`+
          txt(274,52,`x + y = ${b}`,green,18)+txt(274,85,'y = 2x − 1',red,18)+
          txt(274,129,'Пересечение',ink,15)+txt(274,159,`(${n}; ${y})`,ink,22);
        return {value:'x + y = '+b,alt:`Прямые x + y = ${b} и y = 2x − 1 пересекаются в точке (${n}; ${y}).`,drawing,
          note:`Проверь обе координаты. Сумма ${n} + ${y} равна ${b}. По второй формуле 2 · ${n} − 1 = ${y}.`};
      }
    };
    labs['arithmetic/compare'] = {
      title:'Смени разметку дороги',
      label:'Доли дороги',min:0,max:3,at:0,
      prompt:'Какая отметка дальше от начала дороги, 6/8 или 5/7? Измени разметку и узнай, сколько двадцать восьмых дороги между флажками.',
      why:'6/8 = 3/4. В каждой четверти семь долей по 1/28, а в каждой седьмой четыре. До первого флажка 3 · 7 = 21 доля, до второго 5 · 4 = 20 долей. Первый флажок дальше на 1/28 дороги.',
      render(i){
        const [a,b,c,d]=[[6,8,5,7],[3,4,5,7],[21,28,20,28],[42,56,40,56]][i];
        const strip=(y,n,k,fill,color)=>{
          let out=block(26,y,308*n/k,34,fill)+block(26,y,308,34,'none',color,2);
          for(let j=1;j<k;j++) out+=trace('M'+(26+308*j/k)+' '+y+'v34',j<n?color:line,k>28?1:1.3);
          return out+trace('M'+(26+308*n/k)+' '+y+'v34',color,3);
        };
        const drawing=strip(37,a,b,light,green)+strip(129,c,d,sand,red)+
          txt(26,25,i?'6/8 = '+a+'/'+b:'6/8 дороги',green,18,'start')+
          txt(26,188,i>=2?'5/7 = '+c+'/'+d:'5/7 дороги',red,18,'start')+
          trace('M257 37V9L279 16 257 24',green)+trace('M246 163V191L268 184 246 176',red)+
          trace('M246 72V128',red,1.6,'3 4')+trace('M257 72V128',green,1.6,'3 4')+
          trace('M202 100H244m-7 -4 7 4 -7 4 M280 100H259m7 -4 -7 4 7 4',ink,1.5)+
          txt(190,106,'Между флажками',ink,16,'end')+txt(311,106,i>=2?(a-c)+'/'+b:'?',ink,17);
        const notes=[
          'Обе полосы изображают одну и ту же дорогу. До верхнего флажка 6 · 1/8 = 6/8 дороги, до нижнего 5 · 1/7 = 5/7.',
          'Объедини соседние восьмые попарно. Вместо 6 из 8 частей получится 3 из 4. Первый флажок останется на месте.',
          'Верхняя полоса закрашена на 21/28, нижняя на 20/28. Между флажками 21/28 − 20/28 = 1/28 дороги.',
          'Каждую долю разделили пополам. Между флажками теперь 42/56 − 40/56 = 2/56 дороги. Расстояние осталось прежним, ведь 2/56 = 1/28.'
        ];
        return {drawing,value:b===d?'1/'+b:'1/'+b+' и 1/'+d,note:notes[i],
          alt:'Первый флажок на отметке '+a+'/'+b+' дороги, второй на отметке '+c+'/'+d+'. Оба расстояния отсчитываются от левого края.'};
      }
    };
    labs['arithmetic/percent'] = {
      title:'Верни прежнюю цену рюкзака',
      label:'Прибавка к 960 рублям',min:0,max:8,at:4,
      prompt:'После скидки в 20 % рюкзак стоит 960 рублей. На сколько процентов надо увеличить новую цену, чтобы вернуть прежнюю?',
      why:'Цена после скидки составляет 80 % прежней. До скидки рюкзак стоил 960 : 80 · 100 = 1200 рублей. Вернуть нужно 240 рублей. От новой цены это 240 : 960 · 100 % = 25 %.',
      render(i){
        const pct=5*i,add=48*i,total=960+add;
        let drawing=txt(26,25,'До скидки',ink,17,'start')+txt(301,25,'1200 ₽',ink,17,'end')+
          block(26,37,220,34,light,green)+block(246,37,55,34,sand,red)+
          txt(136,60,'960 ₽',green,17)+txt(273.5,59,'−20 %',red,15)+
          trace('M246 72V120 M301 72V120',ink,1.4,'4 4')+
          txt(26,104,'Прибавка '+pct+' %',ink,17,'start')+
          block(26,121,220,34,light,green)+txt(136,144,'960 ₽',green,17);
        for(let j=0;j<i;j++) drawing+=block(246+11*j,121,11,34,sand,red,1.3);
        drawing+=trace('M301 115V161',ink,2)+txt(180,184,'960 + '+add+' = '+total+' ₽',ink,18);
        const result=total===1200?'Цены совпали.':total<1200?'До прежней цены не хватает '+(1200-total)+' руб.':'Теперь рюкзак дороже прежнего на '+(total-1200)+' руб.';
        return {drawing,value:pct+' %',alt:'На верхней полосе от 1200 руб. отняли 240 руб. На нижней к 960 руб. прибавили '+add+' руб. Вертикальная черта отмечает прежнюю цену.',
          note:'Каждое деление прибавки равно 5 % новой цены, или 960 : 100 · 5 = 48 руб. Получилось 960 + '+i+' · 48 = '+total+' руб. '+result};
      }
    };
    labs['arithmetic/group-mean'] = {
      title:'Разложи яблоки поровну',
      label:'Переложили из первой группы',min:0,max:4,at:0,
      prompt:'Внутри каждой группы яблоки уже разложили поровну. Сколько килограммов надо переложить из первых четырёх ящиков в остальные шесть, чтобы во всех стало поровну?',
      why:'Всего яблок 4 · 15 + 6 · 10 = 120 кг. На каждый ящик приходится 120 : 10 = 12 кг. Из первых четырёх ящиков надо взять по 3 кг, всего 12 кг. В остальные шесть добавим по 2 кг.',
      render(i){
        const moved=6*i,a=15-moved/4,b=10+moved/6;
        let drawing=txt(75,24,'По '+fmt(a)+' кг',green,17)+txt(248,24,'По '+fmt(b)+' кг',red,17);
        for(let j=0;j<10;j++){
          const first=j<4,x=first?16+j*30:152+(j-4)*33,h=7*(first?a:b),color=first?green:red;
          drawing+=block(x,149-h,24,h,first?light:sand,color,1.8);
          for(let k=1;k*7<h;k++) drawing+=trace('M'+x+' '+(149-k*7)+'h'+(k%5?4:9),color,1.2);
        }
        drawing+=trace('M10 65H349',ink,1.4,'5 4')+trace('M16 157v5h114v-5',green)+trace('M152 157v5h189v-5',red)+
          txt(73,185,(60-moved)+' кг',green,17)+txt(246,185,(60+moved)+' кг',red,17);
        return {drawing,value:moved+' кг',alt:'Четыре столбика по '+fmt(a)+' кг и шесть по '+fmt(b)+' кг. Пунктир отмечает общее среднее.',
          note:'В первых четырёх ящиках 60 − '+moved+' = '+(60-moved)+' кг, по '+fmt(a)+' кг в каждом. В остальных шести 60 + '+moved+' = '+(60+moved)+' кг, по '+fmt(b)+' кг в каждом.'};
      }
    };
    labs['arithmetic/shared-work'] = {
      title:'Наполни бак из двух труб',
      label:'С открытия первой трубы',min:0,max:14,at:5,
      prompt:'Первая труба наполняет бак за 4 часа, вторая за 6 часов. Сколько минут они будут работать вместе до заполнения бака, если вторую трубу откроют на час позже первой?',
      why:'Одна клетка равна 1/60 бака. За первый час заполнилось 15 клеток. Каждые 12 мин первая труба добавляет 12/240 = 3/60 бака, вторая 12/360 = 2/60. За один такой шаг заполнится 5 клеток. На оставшиеся 60 − 15 = 45 клеток уйдёт 45 : 5 · 12 = 108 мин.',
      render(i){
        const t=Math.max(0,i-5),a=3*i,b=2*t,filled=a+b;
        let drawing=trace('M12 10H57V19',green,6)+trace('M138 10H102V19',i<5?line:red,6);
        for(let j=0;j<filled;j++){
          const first=j<15||j%5<3;
          drawing+=block(30+18*(j%5),173-13*Math.floor(j/5),18,13,first?light:sand,first?green:red,1.2);
        }
        for(let j=1;j<=4;j++) drawing+=trace('M'+(30+18*j)+' 30V186',ink,0.8);
        for(let j=1;j<12;j++) drawing+=trace('M30 '+(30+13*j)+'h90',ink,0.8);
        drawing+=block(30,30,90,156,'none',ink,2)+
          block(151,23,15,15,light,green)+txt(177,36,'Первая труба',green,17,'start')+
          txt(151,61,12*i+' мин → '+a+'/60',ink,17,'start')+
          block(151,83,15,15,sand,red)+txt(177,96,'Вторая труба',red,17,'start')+
          txt(151,121,i<5?'Пока закрыта':12*t+' мин → '+b+'/60',ink,17,'start')+
          trace('M151 139H342',line,1.5)+txt(151,170,'В баке '+filled+'/60',ink,19,'start');
        const note=i<5?'Пока работает одна труба. За 12 мин она даёт 12/240 = 3/60 бака. Набралось '+i+' · 3/60 = '+a+'/60 бака.':
          i===5?'Открыли вторую трубу. За первый час набралось 5 · 3/60 = 15/60 бака, то есть четверть.':
          'Вместе трубы работают '+12*t+' мин. За 12 мин они дают 3/60 + 2/60 = 5/60 бака. Набралось 15/60 + '+t+' · 5/60 = '+filled+'/60 бака.';
        return {drawing,value:12*i+' мин',alt:'Бак разделён на 60 клеток. Первая труба заполнила '+a+'/60 бака, вторая '+b+'/60. Осталось заполнить '+(60-filled)+'/60.',note};
      }
    };
  }
{
  const path=(d,c=ink,w=2,dash='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
  const guide=(d,c=red)=>path(d,c,1.6,'4 4');
  const point=(x,y,c,r=5,hollow=false)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(hollow?'white':c)+'" stroke="'+(hollow?c:'white')+'" stroke-width="2"/>';
  const badge=(x,y,s,c=red,bg=sand)=>{
    const w=Math.max(22,s.length*10+6);
    return '<rect x="'+(x-w/2)+'" y="'+(y-10)+'" width="'+w+'" height="21" rx="5" fill="'+bg+'" stroke="none"/>'+txt(x,y+6,s,c,16);
  };
  // Числа на полях остаются на месте, когда отметка проходит через ось.
  function axes(X,Y,xs,ys,marks=[],level=null){
    const x0=X(0),y0=Y(0);
    let grid='',ticks='',labels='';
    for(const n of xs){
      const x=X(n);
      grid+='M'+x+' 28V172';
      ticks+='M'+x+' '+(y0-3)+'v6';
      if(marks.every(m=>Math.abs(X(m)-x)>25))labels+=txt(x,194,fmt(n),ink,15);
    }
    for(const n of ys){
      const y=Y(n);
      grid+='M42 '+y+'H330';
      ticks+='M'+(x0-3)+' '+y+'h6';
      if(level===null||Math.abs(Y(level)-y)>20)labels+=txt(22,y+5,fmt(n),ink,15);
    }
    return path(grid,line,0.9)+path(ticks,ink,1.4)+
      path('M42 '+y0+'H347m-7 -4l7 4 -7 4M'+x0+' 172V9m-4 7l4 -7 4 7',ink,1.7)+
      txt(345,y0-10,'x')+txt(x0+14,17,'y')+labels;
  }
  // Для y = k + a(x − h)² ордината контрольной точки равна k + a(u − h)(v − h).
  const arc=(X,Y,h,k,a,u,v)=>{
    const f=x=>Y(k+a*(x-h)**2);
    return 'M'+X(u)+' '+f(u)+'Q'+X((u+v)/2)+' '+Y(k+a*(u-h)*(v-h))+' '+X(v)+' '+f(v);
  };
  const factor=n=>n<0?'('+fmt(n)+')':fmt(n);

  labs['algebra/linear']={
    title:'Сделай шаг вправо от точки B',
    label:'Координата x',min:1,max:5,at:4,
    prompt:'От A до B ты проходишь 3 единицы вправо и 6 вниз. Как изменится y, если от B пройти вправо ещё на единицу?',
    why:'На каждый шаг вправо приходится изменение y на −6/3 = −2. В точке B значение y равно 1, значит при x = 5 получим 1 − 2 = −1. Точка окажется ниже оси x.',
    render(x){
      const X=t=>48+50*t,Y=t=>146-13*t,y=9-2*x;
      const drawing=axes(X,Y,[0,1,2,3,4,5],[9,7,5,3,1,-1],[x],y)+
        guide('M42 '+Y(y)+'H'+X(x)+'V172')+
        path('M42 '+Y(9.24)+'L'+X(5.35)+' '+Y(-1.7),green,3)+
        txt(245,19,'y = 9 − 2x',green,18)+
        point(X(1),Y(7),green)+txt(X(1)+12,Y(7)-8,'A',green)+
        point(X(4),Y(1),green)+txt(X(4)+12,Y(1)-8,'B',green)+
        point(X(x),Y(y),red,6)+badge(X(x),188,fmt(x))+badge(22,Y(y),fmt(y));
      const where=x===1?'Это точка A.':x===4?'Это точка B.':x===5?'Точка ниже оси x.':'Точка лежит между A и B.';
      return {value:fmt(x),drawing,
        alt:'Прямая через A и B убывает. При x = '+x+' отмечено значение y = '+fmt(y)+'. '+where,
        note:'При x = '+x+' получаем y = 9 − 2 · '+x+' = '+fmt(y)+'. '+where};
    }
  };

  labs['algebra/quadratic']={
    title:'Подними параболу до касания',
    label:'Свободный член c',min:0,max:4,at:0,
    prompt:'В примере y = 2x² − 5x + c сначала c = −3. При каком c два пересечения с осью x сольются в одно?',
    why:'Для касания нужен один корень. Из D = 25 − 8c = 0 получаем c = 25/8 = 3,125. Оба корня совпадают при x = 5/4. Если поднять параболу ещё выше, пересечений не останется.',
    render(i){
      const c=[-3,0,2,3.125,5][i],D=25-8*c;
      const X=t=>126+48*t,Y=t=>102-10.5*t,h=1.25,k=c-3.125;
      const d=Math.sqrt((7-k)/2);
      const roots=D<0?[]:D===0?[h]:[(5-Math.sqrt(D))/4,(5+Math.sqrt(D))/4];
      let drawing=axes(X,Y,[-1,0,1,2,3,4],[-5,0,5],roots)+
        txt(332,19,'D = '+fmt(D),ink,17,'end')+
        path(arc(X,Y,h,k,2,h-d,h+d),green,3);
      for(const r of roots) drawing+=guide('M'+X(r)+' '+Y(0)+'V172')+
        point(X(r),Y(0),red,5.5)+badge(X(r),188,fmt(r));
      const action=D<0?'лежит выше оси x.':D===0?'касается оси x при x = 1,25.':
        'пересекает ось x при x = '+fmt(roots[0])+' и x = '+fmt(roots[1])+'.';
      const result=D<0?'Действительных корней нет.':D===0?'Единственный корень x = 5/4 = 1,25.':
        'Два корня по формуле x = (5 ± '+fmt(Math.sqrt(D))+')/4. Получаем '+fmt(roots[0])+' и '+fmt(roots[1])+'.';
      return {value:fmt(c),drawing,
        alt:'При c = '+fmt(c)+' парабола '+action,
        note:'D = 25 − 8 · '+factor(c)+' = '+fmt(D)+'. '+result};
    }
  };

  labs['algebra/vertex']={
    title:'Найди две точки на одной высоте',
    label:'Координата x',min:2,max:10,at:6,
    prompt:'Поставь точку на параболе y = 7 − 2(x − 3)² при x = 2. Где ещё получится та же высота? При каком x обе точки совпадут?',
    why:'При x = 2 и x = 4 расстояние до оси симметрии x = 3 равно единице. Обе точки дают y = 7 − 2 = 5. Они совпадут в вершине при x = 3, где y достигает максимума 7.',
    render(i){
      const X=t=>48+47*t,Y=t=>133-13*t,x=i/2,m=6-x,t=x-3,y=7-2*t*t;
      let drawing=axes(X,Y,[0,1,2,3,4,5,6],[-2,0,2,4,6],[x,m],y)+
        guide('M'+X(3)+' 26V172',ink)+txt(X(3),18,'x = 3',ink,16)+
        guide('M42 '+Y(y)+'H'+X(Math.max(x,m)))+
        path(arc(X,Y,3,7,-2,0.8,5.2),green,3);
      if(x!==m){
        drawing+=guide('M'+X(m)+' '+Y(y)+'V172',green)+
          guide('M'+X(x)+' '+Y(y)+'V172')+
          point(X(m),Y(y),green,5,true)+badge(X(m),188,fmt(m),green,light);
      }
      drawing+=point(X(x),Y(y),red,6)+badge(X(x),188,fmt(x))+badge(22,Y(y),fmt(y));
      const other=x===m?'Точки совпали в вершине.':'По другую сторону оси симметрии при x = '+fmt(m)+' высота та же.';
      return {value:fmt(x),drawing,
        alt:'На параболе с ветвями вниз отмечена точка с x = '+fmt(x)+' и y = '+fmt(y)+'. '+other,
        note:'При x = '+fmt(x)+' получаем y = 7 − 2 · '+factor(t)+'² = '+fmt(y)+'. '+other};
    }
  };

  labs['algebra/quadratic-inequalities']={
    title:'Проверь знак между корнями и за ними',
    label:'Координата x',min:-5,max:4,at:0,
    prompt:'Для y = (x + 4)(x − 3) передвинь точку слева направо. При каких x она будет на оси x или ниже неё? Войдут ли границы в ответ?',
    why:'Между −4 и 3 у скобок разные знаки, поэтому график ниже оси x. За пределами этого промежутка знаки одинаковы. При x = −4 и x = 3 произведение равно нулю. Значит, y ≤ 0 ровно при −4 ≤ x ≤ 3.',
    render(x){
      const X=t=>208+29*t,Y=t=>82-6.3*t,a=x+4,b=x-3,y=a*b;
      const middle=arc(X,Y,-0.5,-12.25,1,-4,3);
      const drawing='<path d="'+middle+'Z" fill="'+light+'" stroke="none"/>'+
        axes(X,Y,[-5,-4,-3,-2,-1,0,1,2,3,4],[-12,-8,-4,0,4,8],[x],y)+
        txt(45,19,'y = (x + 4)(x − 3)',ink,16,'start')+
        txt(332,19,y>0?'y > 0':y===0?'y = 0':'y < 0',y>0?red:green,16,'end')+
        guide('M'+X(-4)+' '+Y(0)+'V172M'+X(3)+' '+Y(0)+'V172',green)+
        path(arc(X,Y,-0.5,-12.25,1,-5.05,-4),red,3)+path(middle,green,3)+
        path(arc(X,Y,-0.5,-12.25,1,3,4.05),red,3)+
        path('M'+X(-4)+' 172H'+X(3),green,3)+
        point(X(-4),172,green,4)+point(X(3),172,green,4)+
        point(X(-4),Y(0),green,4)+point(X(3),Y(0),green,4)+
        guide('M42 '+Y(y)+'H'+X(x)+'V172')+
        point(X(x),Y(y),red,6)+badge(X(x),188,fmt(x))+badge(22,Y(y),fmt(y));
      const position=y===0?'на оси x':y<0?'ниже оси x':'выше оси x';
      const check=y===0?'Равенство разрешено, граница входит в ответ.':
        y<0?'Знаки скобок разные, неравенство выполнено.':'Знаки скобок одинаковые, неравенство не выполнено.';
      return {value:fmt(x),drawing,
        alt:'Парабола пересекает ось x в точках с x = −4 и x = 3. При x = '+fmt(x)+' точка '+position+'.',
        note:'При x = '+fmt(x)+' имеем '+factor(a)+' · '+factor(b)+' = '+fmt(y)+'. '+check};
    }
  };
}
{
  const coord = n => Math.round(n * 100) / 100;
  const pair = (x,y) => coord(x)+' '+coord(y);
  const path = (d,stroke=ink,fill='none',width=2) =>
    '<path d="'+d+'" stroke="'+stroke+'" fill="'+fill+'" stroke-width="'+width+'"/>';
  const ring = (x,y,r) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  const dot = (x,y,color=ink) => '<circle cx="'+x+'" cy="'+y+'" r="3" fill="'+color+'" stroke="none"/>';

  labs['geometry/similarity'] = {
    title:'Передвинь параллельный отрезок',
    label:'Длина AD', min:2, max:8, at:4,
    prompt:'В примере AD = 4, а DE = 6. Как изменится DE, если увеличить AD до 8 и сохранить DE ∥ BC?',
    why:'Угол A общий, а отмеченные дугами углы равны. Из подобия DE/BC = AD/AB. Когда AD удвоится, DE тоже удвоится и станет равным 12.',
    render(i) {
      const x = 145 - 9.6*i, y = 24 + 12.8*i, z = 145 + 14.4*i;
      const length = fmt(1.5*i);
      const angle = (u,v) => path('M'+pair(u+15,v)+'a15 15 0 0 0 -6 -12',red);
      const parallel = (u,v) => path('M'+pair(u-4,v-4)+'l6 4 -6 4',green);
      return {
        value:fmt(i),
        alt:'В треугольнике ABC отрезок DE параллелен BC. Длина AD равна '+i+', длина DE равна '+length+'. Углы ADE и ABC отмечены одинаковыми дугами.',
        drawing:
          path('M145 24L'+pair(x,y)+'H'+coord(z)+'Z','none',light) +
          path('M145 24L49 152H289Z') +
          path('M145 24L'+pair(x,y)+'H'+coord(z),green,'none',3) +
          parallel(x+0.72*(z-x),y) + parallel(222,152) +
          angle(x,y) + angle(49,152) + dot(x,y,green) + dot(z,y,green) +
          txt(145,17,'A') + txt(34,164,'B') + txt(304,164,'C') +
          txt(coord(x-15),coord(y+3),'D',green) + txt(coord(z+15),coord(y+3),'E',green) +
          txt(48,27,'AB = 10') + txt(48,52,'AD = '+i,green) +
          txt(coord((x+z)/2),coord(y+19),length,green) + txt(169,180,'15'),
        note:'Коэффициент подобия равен AD/AB = '+i+'/10. Поэтому DE = 15 · '+i+'/10 = '+length+'.'
      };
    }
  };

  labs['geometry/circle'] = {
    title:'Перенеси вершину вписанного угла',
    label:'Дуга AC без точки B', min:2, max:14, at:8,
    prompt:'В примере вершина C находится посередине большой дуги AB. Изменится ли угол ACB, если приблизить C к точке A по этой дуге?',
    why:'Точки A и B остаются на месте. Из любого положения C на большой дуге видна одна и та же малая дуга AB в 120°. Вписанный угол равен половине её меры, то есть 60°.',
    render(i) {
      const phi = (15*i-120)*Math.PI/180;
      const dx = Math.sin(phi), dy = -Math.cos(phi);
      const x = 136 + 73*dx, y = 100 + 73*dy, c = pair(x,y);
      const left = 136 - 73*Math.sqrt(3)/2, right = 272 - left;
      const a = pair(left,136.5), b = pair(right,136.5);
      const ray = u => {
        const k = 18/Math.hypot(u-x,136.5-y);
        return pair(x+k*(u-x),y+k*(136.5-y));
      };
      const ac = 15*i, cb = 240-ac;
      return {
        value:ac+'°',
        alt:'Точка C делит большую дугу AB на дуги AC и CB в '+ac+'° и '+cb+'°. Малая дуга AB выделена цветом. Вписанный угол ACB равен 60°.',
        drawing:
          ring(136,100,73) +
          path('M'+a+'L136 100L'+b,red) +
          path('M'+a+'A73 73 0 0 0 '+b,red,'none',4) +
          path('M'+c+'L'+ray(left)+'A18 18 0 0 0 '+ray(right)+'Z',green,light) +
          path('M'+a+'L'+c+'L'+b,green,'none',2.5) +
          dot(136,100) + dot(coord(x),coord(y),green) +
          txt(60,151,'A') + txt(212,151,'B') +
          txt(Math.abs(i-8)<3?136:(i<8?151:121),Math.abs(i-8)<3?94:84,'O') +
          txt(coord(136+87*dx),coord(105+87*dy),'C',green) +
          txt(284,51,'Дуга AB',red) + txt(284,78,'120°',red,22) +
          txt(284,123,'∠ACB',green) + txt(284,150,'60°',green,22),
        note:'Дуги AC и CB вместе дают '+ac+'° + '+cb+'° = 240°. Дуга AB без C равна 360° − 240° = 120°. Угол ACB равен 120°/2 = 60°.'
      };
    }
  };

  labs['geometry/sector'] = {
    title:'Измени угол сектора',
    label:'Центральный угол', min:1, max:8, at:4,
    prompt:'У сектора радиуса 9 см из примера угол равен 120°. Что станет с длиной дуги и площадью сектора, если увеличить угол до 180°?',
    why:'При неизменном радиусе и длина дуги, и площадь сектора пропорциональны углу. От 120° к 180° обе величины увеличатся в 1,5 раза. Получим 9π см и 40,5π см².',
    render(i) {
      const degrees = 30*i, half = degrees*Math.PI/360;
      const dx = Math.sin(half), dy = -Math.cos(half);
      const arc = r => pair(115-r*dx,100+r*dy)+'A'+r+' '+r+' 0 '+(degrees>180?1:0)+' 1 '+pair(115+r*dx,100+r*dy);
      const length = fmt(1.5*i)+'π', area = fmt(6.75*i)+'π';
      const mark = degrees===90 ? 'M106 91L115 82L124 91' : 'M'+arc(20);
      return {
        value:degrees+'°',
        alt:'В круге с центром O и радиусом 9 см выделен сектор AOB с углом '+degrees+'°. Длина его дуги '+length+' см, площадь '+area+' см².',
        drawing:
          ring(115,100,76) +
          path('M115 100L'+arc(76)+'Z',green,light) +
          path('M'+arc(76),red,'none',4) + path(mark,green) + dot(115,100) +
          txt(115,123,'O') +
          txt(coord(115-90*dx),coord(105+90*dy),'A') +
          txt(coord(115+90*dx),coord(105+90*dy),'B') +
          txt(278,30,'R = 9 см') + txt(278,55,'α = '+degrees+'°',green,18) +
          txt(278,92,'Длина дуги',red,15) + txt(278,116,length+' см',red,18) +
          txt(278,150,'Площадь',green,15) + txt(278,174,area+' см²',green,18),
        note:'Берём долю '+degrees+'/360 от длины окружности и от площади круга. L = 18π · '+degrees+'/360 = '+length+' см. S = 81π · '+degrees+'/360 = '+area+' см².'
      };
    }
  };

  labs['geometry/pyramid-cut'] = {
    title:'Подними сечение пирамиды',
    label:'Расстояние от основания', min:2, max:9, at:3,
    prompt:'В примере сечение проходит в 3 см от основания. Если поднять его до 6 см от основания, станет ли площадь вдвое меньше?',
    why:'Расстояние до вершины уменьшится с 9 до 6 см. Сторона сечения составит 2/3 прежней длины, а площадь — 4/9 прежней площади. Вместо 81 см² получим 36 см².',
    render(i) {
      const h = 12-i, y = 24+11.5*h, side = 11.5*h;
      const m = 96-side/2, n = 96+side/2;
      const mark = v => path('M96 '+(v-9)+'h9v9',red);
      const square = (w,color,fill) => {
        const x = 271-w/2, y = 93-w/2;
        return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+w+'" fill="'+fill+'" stroke="'+color+'"/>' +
          path('M'+pair(x+8,y)+'v8h-8 M'+pair(x+w-8,y)+'v8h8 M'+pair(x+8,y+w)+'v-8h-8 M'+pair(x+w-8,y+w)+'v-8h8',color);
      };
      return {
        value:i+' см',
        alt:'Слева разрез пирамиды через высоту SH. Параллельный основанию отрезок MN пересекает SH в K. Высота SK равна '+h+' см. Справа квадрат сечения со стороной '+h+' см внутри квадрата основания.',
        drawing:
          path('M96 24L'+pair(m,y)+'H'+n+'Z','none',light) +
          path('M27 162L96 24L165 162Z') + path('M96 24V162') +
          path('M'+pair(m,y)+'H'+n,green,'none',3) + mark(y) + mark(162) +
          txt(96,17,'S') + txt(20,182,'A') + txt(172,182,'B') + txt(96,184,'H') +
          txt(m-15,y+4,'M',green) + txt(n+15,y+4,'N',green) + txt(84,y+17,'K') +
          txt(151,35,'SH = 12',ink,15) +
          square(138,ink,'none') + square(side,green,light) +
          txt(271,17,'Вид сверху',ink,15) + txt(271,186,h+' · '+h+' = '+h*h+' см²',green,16),
        note:'От вершины до сечения SK = 12 − '+i+' = '+h+' см. Сторона квадрата равна 12 · '+h+'/12 = '+h+' см. Площадь сечения равна '+h+'² = '+h*h+' см².'
      };
    }
  };
}
  {
    labs['skanavi/sequence'] = {
      title:'Сложи ряды в обратном порядке',
      label:'Число рядов',min:2,max:11,at:6,
      prompt:'Представь два одинаковых зала из примера. В первом считай ряды от сцены, во втором — с конца. Почему у всех пар поровну мест? Найди число рядов для зала на 215 мест.',
      why:'При переходе к следующей паре зелёная часть растёт на три места, а красная уменьшается на три. В десяти рядах одного зала будет 10 · (8 + 35)/2 = 215 мест. Деление на два убирает второй зал.',
      render(n){
        const last=3*n+5, pair=8+last, total=pair*n/2;
        const step=5.6, x=(360-step*pair)/2, h=158/n;
        let drawing=txt(10,20,'От сцены',green,15,'start')+txt(350,20,'С конца',red,15,'end');
        for(let j=0;j<n;j++){
          const a=8+3*j, b=pair-a, y=30+(j+0.5)*h;
          drawing+=txt(x-9,y+5,a,green,14,'end')+txt(360-x+9,y+5,b,red,14,'start');
          const side=Math.min(h*.71,19);
          drawing+='<g stroke="none"><rect x="'+x+'" y="'+(y-side/2)+'" width="'+(step*a)+'" height="'+side+'" fill="'+green+'"/>'+
            '<rect x="'+(x+step*a)+'" y="'+(y-side/2)+'" width="'+(step*b)+'" height="'+side+'" fill="'+red+'"/></g>';
        }
        return {drawing,value:fmt(n),alt:n+' пар рядов из двух залов. По '+pair+' мест в каждой паре.',
          note:'В последнем ряду 8 + 3 · '+(n-1)+' = '+last+'. В одном зале всего '+n+' · (8 + '+last+')/2 = '+total+' мест.'};
      }
    };
    labs['skanavi/mixture'] = {
      title:'Подбери состав сиропа',
      label:'Масса сиропа с 32 % сахара',min:0,max:10,at:5,
      prompt:'Общая масса двух сиропов остаётся 750 г. Замени 75 г менее сладкого сиропа более сладким. На сколько граммов изменится масса сахара? Совмести правую границу нижней полосы с отметкой 150 г.',
      why:'В порции 75 г было 9 г сахара, стало 24 г. Каждая замена прибавляет 15 г. Если начать с 90 г сахара и сделать четыре замены, получится 150 г. Значит, нужно 300 г более сладкого сиропа.',
      render(i){
        const more=75*i, less=750-more, a=9*(10-i), b=24*i, sugar=a+b;
        const bar=(y,x,v,c)=>'<rect x="'+x+'" y="'+y+'" width="'+v+'" height="29" fill="'+c+'" stroke="none"/>';
        const drawing=txt(18,22,'12 %',green,16,'start')+txt(342,22,'32 %',red,16,'end')+
          bar(33,20,32*(10-i),green)+bar(33,340-32*i,32*i,red)+
          txt(18,83,less+' г',green,16,'start')+txt(342,83,more+' г',red,16,'end')+
          txt(18,114,'Сахар',ink,16,'start')+txt(342,114,sugar+' г',ink,16,'end')+
          bar(125,20,320,'#e4e8de')+bar(125,20,a*4/3,green)+bar(125,20+a*4/3,b*4/3,red)+
          '<path d="M220 119V162" stroke="#fff" stroke-width="5"/><path d="M220 119V162"/>'+
          txt(20,183,'0',ink,15,'start')+txt(220,183,'150 г')+txt(340,183,'240 г',ink,15,'end');
        return {drawing,value:more+' г',alt:'Сироп с 12 % сахара — '+less+' г, с 32 % — '+more+' г. Нижняя шкала показывает массу сахара до 240 г.',
          note:'Сахара в двух порциях '+a+' + '+b+' = '+sugar+' г. В смеси доля сахара равна '+sugar+' / 750 · 100 % = '+(12+2*i)+' %.'};
      }
    };
    labs['skanavi/nested-roots'] = {
      title:'Найди границу двух формул',
      label:'Значение t = √(x − 1)',min:0,max:10,at:2,
      prompt:'Следи за разностью D = t + 2 − |t − 2| из примера. При каком значении t ломаная переходит в горизонтальный луч? Найди соответствующий x и проверь следующую точку.',
      why:'Перелом происходит при t = 2, то есть x = t² + 1 = 5. Если t ≥ 2, выражение под модулем неотрицательно. Оба корня растут с одной скоростью по t, а их разность остаётся равной 4.',
      render(i){
        const t=i/2,x=t*t+1,d=Math.min(i,4),px=41+55*t,py=162-31*d;
        let drawing=txt(18,20,'D')+txt(346,184,'t');
        for(let n=1;n<=5;n++){
          const X=41+55*n;
          drawing+='<path stroke="'+line+'" stroke-width="1" d="M'+X+' 34V162"/>'+txt(X,183,n,ink,15);
        }
        for(let n=1;n<=4;n++){
          const Y=162-31*n;
          drawing+='<path stroke="'+line+'" stroke-width="1" d="M41 '+Y+'H326"/>'+txt(24,Y+5,n,ink,15);
        }
        drawing+='<path d="M41 11V162H347 M35 20L41 11L47 20 M338 156L347 162L338 168"/>'+txt(27,183,'0')+
          '<path d="M41 162L151 38H332" stroke="'+green+'" stroke-width="4"/>'+
          '<path d="M'+px+' 162V'+py+'H41" stroke="'+red+'" stroke-dasharray="4 4"/>'+
          '<circle cx="'+px+'" cy="'+py+'" r="6" fill="'+red+'" stroke="white"/>';
        return {drawing,value:fmt(t),alt:'График D от t проходит через (0, 0) и (2, 4), затем идёт горизонтально вправо. При t = '+fmt(t)+' значение D = '+d+'.',
          note:'x = '+fmt(t)+'² + 1 = '+fmt(x)+'. Разность равна '+fmt(t+2)+' − '+fmt(Math.abs(t-2))+' = '+d+'.'};
      }
    };
    labs['skanavi/marked-choice'] = {
      title:'Посчитай команды каждого размера',
      label:'Размер команды вместе с капитаном',min:1,max:6,at:2,
      prompt:'Из шести учеников выбирают команду. Укажи её размер и сравни варианты с разными капитанами. Почему для команд из трёх и четырёх учеников получаются одинаковые числа?',
      why:'После выбора капитана из пяти учеников нужно взять двух или трёх. Каждой паре соответствует дополняющая её тройка. В обоих случаях по 6 · 10 = 60 вариантов. Сумма всех шести столбцов равна 192.',
      render(k){
        const counts=[6,15,20,15,6,1], total=counts[k-1]*k;
        let drawing='<path d="M19 165H341"/>'+txt(18,17,'Число вариантов',ink,15,'start');
        for(let i=1;i<=6;i++){
          const n=counts[i-1]*i,X=50+52*(i-1),h=n*1.9,c=k===i?red:green;
          drawing+='<rect x="'+(X-16)+'" y="'+(164-h)+'" width="32" height="'+h+'" fill="'+(k===i?red:light)+'" stroke="'+c+'"/>'+
            txt(X,155-h,n,c,16)+txt(X,185,i,c,16);
        }
        return {drawing,value:'k = '+k,alt:'Горизонтально отложен размер команды от 1 до 6. Число вариантов по порядку равно 6, 30, 60, 60, 30 и 6. Выбран размер '+k+'.',
          note:'Составов без назначения капитана C(6, '+k+') = '+counts[k-1]+'. В каждом можно назначить капитаном любого участника. Всего '+counts[k-1]+' · '+k+' = '+total+'.'};
      }
    };
  }
  {
    const path=(d,c=ink,w=2,dash='')=>
      `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash||'none'}"/>`;
    const rect=(x,y,w,h,fill,c=line)=>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${c}" stroke-width="1.5"/>`;
    const spot=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="4" fill="${c}" stroke="white" stroke-width="1.5"/>`;
    labs['popova/place-value']={
      title:'Меняем число десятков',label:'Пачки по 10',min:0,max:9,at:6,
      prompt:'В кассе четыре пачки по 100 билетов, шесть пачек по 10 и два отдельных билета. Убери все пачки по десять. Какую цифру придётся записать между четвёркой и двойкой?',
      why:'Два отдельных билета остаются единицами даже тогда, когда нет десятков. В записи 402 ноль занимает место десятков. Если пропустить его, четвёрка станет обозначать всего четыре десятка.',
      render(n){
        const total=402+10*n;
        let drawing='';
        [4,n,2].forEach((value,i)=>{
          const x=12+114*i;
          drawing+=rect(x,8,108,149,i===1?sand:light)+txt(x+54,29,['Сотни','Десятки','Единицы'][i],ink,15);
          for(let j=0;j<value;j++)drawing+=rect(x+19,117-10*j,70,7,i===1?red:green,'none');
          drawing+=txt(x+54,149,value,i===1?red:green,23);
        });
        drawing+=txt(180,188,'400 + '+(10*n)+' + 2 = '+total,ink,19);
        return {drawing,value:n,alt:`Сотен 4, десятков ${n}, единиц 2. Всего ${total} билетов.`,
          note:n?`Пачек по десять сейчас ${n}. Они дают ${10*n} билетов. В кассе 400 + ${10*n} + 2 = ${total}.`:
            'Пачек по десять нет. В среднем столбце остаётся 0. Прочитай число 402 слева направо.'};
      }
    };
    labs['popova/scale']={
      title:'От плана к дорожке',label:'Длина на плане',min:1,max:8,at:4,
      prompt:'На плане длина дорожки 4 см. Один сантиметр обозначает два метра. Какой длины будет дорожка, если на плане продлить её на сантиметр?',
      why:'Каждый сантиметр на плане означает 200 см, или 2 м на местности. После добавления сантиметра на плане получится 5 см. Длина дорожки составит 5 · 2 = 10 м. Масштаб остаётся 1 : 200.',
      render(n){
        let drawing=txt(24,22,'На плане · '+n+' см',ink,16,'start')+txt(24,120,'На местности · '+2*n+' м',ink,16,'start');
        for(let i=0;i<8;i++){
          drawing+=rect(24+39*i,34,39,22,i<n?light:'#fff',i<n?green:line);
          for(let j=0;j<2;j++)drawing+=rect(24+39*i+19.5*j,132,19.5,22,i<n?sand:'#fff',i<n?red:line);
        }
        for(let i=0;i<=8;i++)drawing+=txt(24+39*i,76,i,ink,14)+txt(24+39*i,174,2*i,ink,14);
        drawing+=path('M'+(24+39*n)+' 29v31',green,3)+path('M'+(24+39*n)+' 127v31',red,3);
        return {drawing,value:n+' см',alt:`На двух шкалах отмечено ${n} см на плане и ${2*n} м на местности.`,
          note:`Одному верхнему делению соответствуют два нижних. Длина дорожки равна ${n} · 2 = ${2*n} м.`};
      }
    };
    labs['makarychev/multiply']={
      title:'Четыре части прямоугольника',label:'Сторона квадрата x',min:2,max:6,at:4,
      prompt:'Разбей прямоугольник со сторонами x + 3 и x + 2 на четыре части. У какой части площадь не зависит от x? Измени x и проверь.',
      why:'Складывая площади четырёх частей, получаем x² + 3x + 2x + 6. Та же площадь равна (x + 3)(x + 2). Поэтому средние слагаемые дают 5x, а свободный член всегда равен 6.',
      render(x){
        const k=18,a=180-(x+3)*k/2,b=110-(x+2)*k/2,s=x*k,r=a+s,t=b+s;
        const drawing=rect(a,b,s,s,light,green)+rect(r,b,3*k,s,sand,ink)+rect(a,t,s,2*k,sand,ink)+rect(r,t,3*k,2*k,'#fff',red)+
          txt(a+s/2,b-9,'x',green)+txt(r+27,b-9,'3')+txt(a-14,b+s/2+5,'x',green)+txt(a-14,t+24,'2')+
          txt(a+s/2,b+s/2+6,'x²',green)+txt(r+27,b+s/2+6,'3x')+txt(a+s/2,t+24,'2x')+txt(r+27,t+24,'6',red)+
          path(`M${a} ${t+29}h7v7`,red,1.5);
        return {drawing,value:'x = '+x,alt:'Части прямоугольника имеют площади '+[x*x,3*x,2*x,6].join(', ')+'.',
          note:`При x = ${x} площадь равна ${x+3} · ${x+2} = ${(x+3)*(x+2)}. По частям получается ${x*x} + ${3*x} + ${2*x} + 6.`};
      }
    };
    // Square lattice. Both coordinates have the same unit length.
    function grid(ox,oy,k){
      let art='';
      for(let x=ox%k;x<=322;x+=k)if(x>=26)art+=path(`M${x} 12V188`,line,1);
      for(let y=oy%k;y<=188;y+=k)if(y>=12)art+=path(`M26 ${y}H322`,line,1);
      return art+path(`M26 ${oy}H333l-6 -4m6 4l-6 4M${ox} 188V8l-4 6m4 -6l4 6`,ink,1.6)+
        txt(343,oy+6,'x')+txt(ox-14,18,'y');
    }
    labs['makarychev/linear']={
      title:'Поворот прямой',label:'Коэффициент k',min:-2,max:2,at:1,
      prompt:'График задан формулой y = kx + 1. Какая из двух отмеченных точек останется на своём месте при любом k? Поставь k = 0 и проверь.',
      why:'В точке с абсциссой 0 слагаемое kx исчезает и получается y = 1. Если от этой точки сдвинуться вправо на единицу, ордината изменится на k. При отрицательном k прямая идёт вниз слева направо.',
      render(k){
        const a=180,b=100,h=20,w=k?Math.min(140,86/Math.abs(k)):140;
        const drawing=grid(a,b+h,h)+path(`M${a-w} ${b+k*w}L${a+w} ${b-k*w}`,green,3)+
          spot(a,b,red)+spot(a+h,b-h*k,green)+txt(a-13,k===0?b-6:b+5,'1',red,14)+txt(a+(k>0?8:-12),b+h+16,'0',ink,13)+
          txt(a+h,b+h+(k===-2?-5:16),'1',ink,13)+rect(270,12,82,30,'#fff')+txt(311,33,'(1, '+fmt(k+1)+')',green,16);
        return {drawing,value:'k = '+fmt(k),alt:`Прямая проходит через точки (0, 1) и (1, ${fmt(k+1)}).`,
          note:`При x = 0 ордината равна 1. При x = 1 получаем ${fmt(k)} + 1 = ${fmt(k+1)}. ${k>0?'Прямая поднимается вправо.':k<0?'Прямая опускается вправо.':'Прямая параллельна оси x.'}`};
      }
    };
    labs['pogorelov/order']={
      title:'Порядок трёх точек',label:'Координата M',min:-3,max:15,at:5,
      prompt:'Точки A и B неподвижны. Когда сумма AM + MB равна длине AB? Переведи M за каждый из концов отрезка и проверь, какое равенство теперь верно.',
      why:'Если M лежит между A и B, то AM + MB = AB. Равенство сохраняется и при совпадении M с одним из концов. За пределами отрезка путь через M длиннее AB на удвоенное расстояние от M до ближайшего конца.',
      render(n){
        const pos=i=>84+16*i,a=pos(0),b=pos(12),m=pos(n),am=Math.abs(n),mb=Math.abs(12-n);
        let drawing=path('M18 98H342',ink,1.5)+path(`M${a} 98H${b}`,ink,3);
        for(let i=-3;i<=15;i++)drawing+=path(`M${pos(i)} 94v8`,ink,1);
        drawing+=path(`M${a} 74V64H${m}V74`,green,2)+path(`M${m} 122V132H${b}V122`,red,2)+
          spot(a,98,green)+spot(b,98,green)+spot(m,98,red)+
          txt(a,121,'A',ink,15)+txt(b,121,'B',ink,15)+txt(m,89,'M',red,15)+
          txt(180,39,'AM = '+am,green,18)+txt(180,165,'MB = '+mb,red,18);
        const relation=n<0?'A лежит между M и B. MB = MA + AB.':n>12?'B лежит между A и M. AM = AB + BM.':
          n===0||n===12?'M совпадает с точкой '+(n?'B.':'A.'):'M лежит между A и B.';
        return {drawing,value:fmt(n),alt:'AB = 12. '+relation,
          note:relation+` AM + MB = ${am} + ${mb} = ${am+mb}. Длина AB всегда равна 12.`};
      }
    };
    labs['pogorelov/translation']={
      title:'Перенос двух точек',label:'Сдвиг вправо',min:1,max:5,at:4,
      prompt:'Подними обе точки на три единицы и сдвинь их вправо на одно и то же расстояние. Как изменится длина отрезка между ними?',
      why:'Прибавляем один и тот же вектор к обоим концам отрезка. Разность абсцисс остаётся равной 1, а разность ординат равна −3. Поэтому квадрат длины и до, и после переноса равен 1² + (−3)² = 10.',
      render(n){
        const x=i=>158+i*20,y=i=>110-i*20;
        const move=(i,j,c)=>{
          const u=x(i+n),v=y(j+3),d=Math.hypot(n,3),s=n/d,t=-3/d;
          return path(`M${x(i)} ${y(j)}L${u} ${v}`,c,2,'4 4')+
            path(`M${u-12*s-5*t} ${v-12*t+5*s}L${u} ${v}L${u-12*s+5*t} ${v-12*t-5*s}`,c,2)+
            spot(x(i),y(j),ink)+spot(u,v,c);
        };
        const drawing=grid(158,110,20)+path('M118 90L138 150',ink,3)+
          path(`M${x(n-2)} 30L${x(n-1)} 90`,green,3)+move(-2,1,green)+move(-1,-2,green)+
          txt(103,95,'A')+txt(123,158,'B')+txt(x(n-2)+(n===1?-17:15),29,'A′',green)+txt(x(n-1)+16,95,'B′',green);
        return {drawing,value:'('+n+', 3)',alt:`Параллельный перенос на вектор (${n}, 3). A′(${fmt(n-2)}, 4), B′(${fmt(n-1)}, 1).`,
          note:`Одна клетка — единица. A(−2, 1) переходит в A′(${fmt(n-2)}, 4), а B(−1, −2) в B′(${fmt(n-1)}, 1). Сравни отрезки AB и A′B′.`};
      }
    };
  }
  {
    const path=(d,color=ink,width=2,dash='')=>
      `<path d="${d}" stroke="${color}" stroke-width="${width}"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
    const mark=(x,y,color=ink,r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="none"/>`;
    const face=(points,fill,stroke=green)=>`<polygon points="${points}" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>`;
    labs['pchelko/meeting']={
      title:'Два пути до встречи',label:'Время в пути',min:0,max:8,at:2,
      prompt:'Два туриста вышли одновременно навстречу друг другу. Между ними 60 км. Кто пройдёт больше до встречи и на сколько? Один шаг ползунка равен получасу.',
      why:'За час расстояние сокращается на 6 + 9 = 15 км. До встречи пройдёт 60 : 15 = 4 часа. К встрече пройдено 24 и 36 км. Второй турист прошёл на 12 км больше.',
      render(n){
        const a=3*n,b=9*n/2,gap=60-a-b,x=30+5*a,y=330-5*b;
        const value=Math.floor(n/2)+' ч'+(n%2?' 30 мин':'');
        let drawing=txt(30,26,'6 км/ч →',green,17,'start')+txt(330,26,'← 9 км/ч',red,17,'end')+
          path('M30 91H330',line,5)+path(`M30 91H${x}`,green,5)+path(`M330 91H${y}`,red,5);
        for(let i=0;i<=6;i++){
          const u=30+50*i;
          drawing+=path(`M${u} 108v6`,ink,1.4)+txt(u,132,i*10,ink,14);
        }
        drawing+=path(`M${x} 91V53l16 7 -16 7`,green,2.4)+path(`M${y} 91V53l-16 7 16 7`,red,2.4)+
          mark(x,91,green,5)+mark(y,91,red,5)+txt(180,154,'Километры от старта первого',ink,14)+
          txt(180,184,gap?'Между туристами '+fmt(gap)+' км':'Встреча на отметке 24 км',green,18);
        return {drawing,value,alt:`За ${value} первый турист прошёл ${a} км, второй — ${fmt(b)} км. Осталось ${fmt(gap)} км.`,
          note:n===0?'Туристы на разных концах дороги. За полчаса первый пройдёт 3 км, а второй 4 км 500 м.':
            `Первый прошёл ${a} км, второй ${fmt(b)} км. Вместе они преодолели ${fmt(a+b)} км из 60.`};
      }
    };
    labs['pchelko/layers']={
      title:'Сколько кубиков в коробке?',label:'Число слоёв',min:1,max:6,at:3,
      prompt:'На дно коробки уложили 3 ряда по 4 кубика. Ребро кубика равно 1 см. Сосчитай все кубики по слоям, включая те, которые не видны снаружи.',
      why:'В каждом слое 4 · 3 = 12 кубиков. Добавление одного слоя увеличивает объём на 12 см³. Внутренние кубики входят в число кубиков слоя наравне с видимыми.',
      render(n){
        const pt=(i,j,k)=>[92+25*i-18*j,120+10*i+10*j-16*k].join(',');
        const tile=(corners,color)=>face(corners.map(a=>pt(...a)).join(' '),color);
        let drawing='';
        for(let h=0;h<n;h++){
          for(let j=0;j<3;j++)drawing+=tile([[4,j,h],[4,j+1,h],[4,j+1,h+1],[4,j,h+1]],h===n-1?'#e7b66f':'#9bccba');
          for(let i=0;i<4;i++)drawing+=tile([[i,3,h],[i+1,3,h],[i+1,3,h+1],[i,3,h+1]],h===n-1?sand:light);
        }
        for(let j=0;j<3;j++)for(let i=0;i<4;i++)
          drawing+=tile([[i,j,n],[i+1,j,n],[i+1,j+1,n],[i,j+1,n]],'#fff3d4');
        for(let i=0;i<4;i++)for(let j=0;j<3;j++){
          const x=230+i*24,y=50+j*24;
          drawing+=face(`${x},${y} ${x+24},${y} ${x+24},${y+24} ${x},${y+24}`,sand,red);
        }
        drawing+=txt(278,32,'Один слой',red)+txt(278,146,'4 · 3 = 12',ink,16)+txt(278,178,12*n+' см³',green,19);
        return {drawing,value:n,alt:`Изображена коробка из ${n} слоёв. Справа вид сверху, три ряда по четыре клетки.`,
          note:`В одном слое 12 кубиков. Во всей коробке 12 · ${n} = ${12*n}. Каждый кубик занимает 1 см³.`};
      }
    };
    labs['kolmogorov/period']={
      title:'Сколько волн помещается на отрезке?',label:'Множитель k',min:1,max:6,at:2,
      prompt:'Наблюдай за графиком y = sin(kx) от нуля до 2π. Какая часть отрезка приходится на один полный период? Первый период выделен цветом.',
      why:'Аргумент синуса должен увеличиться на 2π. Если k положительно, то kT = 2π, откуда T = 2π/k. При целом k на отрезке длины 2π помещается ровно k периодов.',
      render(k){
        const period=['','2π','π','2π/3','π/2','2π/5','π/3'][k],w=288/k;
        let drawing=face(`40,39 ${40+w},39 ${40+w},153 40,153`,light,'none')+
          path('M40 43H328M40 149H328M184 39V153',line,1,'4 4')+
          path('M23 96H344l-6 -4M344 96l-6 4M40 161V26l-4 6M40 26l4 6',ink,1.4);
        for(let t=0;t<k;t++){
          let d='';
          for(let i=0;i<=64;i++){
            const angle=2*Math.PI*i/64;
            d+=(i?'L':'M')+(40+(t+i/64)*w).toFixed(2)+' '+(96-53*Math.sin(angle)).toFixed(2);
          }
          drawing+=path(d,t?green:red,t?2:3);
        }
        drawing+=mark(40+w,96,red,3)+txt(181,21,'y = sin('+(k===1?'':k)+'x)',ink,16)+
          txt(22,48,1,ink,14)+txt(22,155,'−1',ink,14)+txt(20,115,0,ink,14)+txt(343,84,'x',ink,14)+
          txt(184,171,'π',ink,15)+txt(328,171,'2π',ink,15)+txt(44,187,'T = '+period,red,17,'start');
        return {drawing,value:'k = '+k,alt:`На отрезке от 0 до 2π число полных волн равно ${k}. Длина первой волны ${period}.`,
          note:`Когда x меняется от 0 до 2π, аргумент kx возрастает на ${2*k}π. На графике видно ${k===1?'одну полную волну':k<5?k+' полные волны':k+' полных волн'}.`};
      }
    };
    labs['kolmogorov/secant']={
      title:'От секущей к касательной',label:'Приращение аргумента',min:0,max:8,at:7,
      prompt:'На графике y = x² оставь точку A(1, 1) на месте. Подводи к ней вторую точку сначала слева, затем справа. К какому числу стремится наклон секущей?',
      why:'При h ≠ 0 отношение приращений равно ((1 + h)² − 1)/h = 2 + h. Когда h стремится к нулю с любой стороны, предел равен 2. При h = 0 само отношение не определено.',
      render(n){
        const h=[-1,-.5,-.25,-.125,0,.125,.25,.5,1][n],m=2+h;
        const x=u=>62+55*u,y=v=>164-34*v;
        const chord=(s,color,width,dash='')=>{
          const x1=1-1.6/s,x2=Math.min(2.35,1+3.35/s);
          return path(`M${x(x1)} ${y(-.6)}L${x(x2)} ${y(1+(x2-1)*s)}`,color,width,dash);
        };
        let curve='';
        for(let i=-45;i<=105;i++){
          const u=i/50;
          curve+=(curve?'L':'M')+x(u).toFixed(2)+' '+y(u*u).toFixed(2);
        }
        let drawing=path('M12 164H199l-5 -3M199 164l-5 3M62 186V13l-3 5M62 13l3 5',ink,1.3)+
          path('M62 130H117V164',line,1.4,'3 3')+path(curve,ink,2.3)+chord(2,green,h?2:3,h?'5 4':'')+
          txt(7,26,'y = x²',ink,14,'start')+txt(198,154,'x',ink,14)+txt(21,180,0,ink,14)+
          txt(117,181,1,ink,14)+txt(49,134,1,ink,14);
        if(h)drawing+=chord(m,red,2.4)+mark(x(1+h),y((1+h)**2),red,4);
        drawing+=mark(x(1),y(1),green,4)+txt(136,144,'A',green,14)+
          txt(276,46,h?'Секущая':'Предел',red,16)+txt(276,71,h?'k = '+fmt(m):'h → 0',red,16)+
          path('M216 96H336',line,1)+txt(276,123,'Касательная',green,16)+txt(276,148,'k = 2',green,16);
        return {drawing,value:'h = '+fmt(h),alt:`Парабола с касательной в точке A. ${h?'Наклон секущей '+fmt(m)+'.':'Вторая точка совпала с A.'}`,
          note:h?`Вторая точка имеет абсциссу ${fmt(1+h)}. Наклон секущей равен 2 + (${fmt(h)}) = ${fmt(m)}.`:
            'При h = 0 точки совпадают. Секущей нет. Изображена касательная, наклон которой равен пределу отношения приращений.'};
      }
    };
    labs['nikitin/hinge']={
      title:'Шарнирная рамка',label:'Высота рамки',min:4,max:10,at:8,
      prompt:'Рамку из двух планок по 8 см и двух по 5 см можно наклонить, не меняя длины планок. При каком положении площадь внутри рамки наибольшая?',
      why:'Периметр остаётся равным 2 · (8 + 5) = 26 см. Площадь равна 8h. Высота h не превосходит 5 см, и это значение достигается, когда рамка становится прямоугольником.',
      render(n){
        const h=n/2,d=18*Math.sqrt(25-h*h),y=144-18*h,u=61+d,v=u+144;
        let drawing=face(`61,144 205,144 ${v},${y} ${u},${y}`,light)+path(`M61 144H205L${v} ${y}H${u}Z`,green,4);
        if(d>0)drawing+=path(`M${u} ${y}V144`,red,2,'4 4');
        drawing+=path(`M${u} 135h9v9`,red,1.8);
        if(d)drawing+=path(`M${u} ${y+9}h9v-9`,red,1.8);
        else drawing+=path('M61 63h9v-9M196 54v9h9M196 144v-9h9',red,1.8);
        for(const [x,z] of [[61,144],[205,144],[u,y],[v,y]])drawing+=mark(x,z,ink);
        drawing+=txt(133,167,'8 см',ink,15)+txt((205+v)/2+39,(144+y)/2+12,'5 см',ink,15)+
          txt(u+16,(144+y)/2+4,'h',red,15)+txt(180,26,'S = 8 · '+fmt(h)+' = '+4*n+' см²',ink,17);
        return {drawing,value:fmt(h)+' см',alt:`Рамка со сторонами 8 и 5 см. Высота ${fmt(h)} см. Площадь ${4*n} см².`,
          note:`Высота ${fmt(h)} см, периметр 26 см. ${n===10?'Угол между планками стал прямым. Высота равна длине боковой планки.':'Наклонная планка длиннее высоты. Сравни площадь с площадью прямоугольника.'}`};
      }
    };
    labs['nikitin/shadow']={
      title:'Измерь дерево по тени',label:'Длина тени рейки',min:2,max:8,at:4,
      prompt:'Двухметровая рейка и дерево стоят вертикально на ровной площадке. Меняй направление солнечных лучей. Получается ли одна и та же высота дерева?',
      why:'Острые углы при концах теней равны, поскольку лучи солнца параллельны. Треугольники подобны. Тень дерева втрое длиннее тени рейки, поэтому и высота дерева в три раза больше, то есть 6 м.',
      render(n){
        const a=30+8*n,b=135+24*n;
        const drawing=path('M14 139H344',ink,1.5)+path('M30 107V139M135 43V139',green,4)+
          path(`M30 139H${a}M135 139H${b}`,red,4)+path(`M30 107L${a} 139M135 43L${b} 139`,ink,1.8,'5 4')+
          path('M30 132h7v7M135 132h7v7',ink,1.7)+
          txt(31,96,'2 м',green)+txt(119,85,'?',green,18)+
          txt((a+30)/2,164,fmt(n/2)+' м',red)+txt((b+135)/2,164,fmt(3*n/2)+' м',red)+
          txt(180,23,'Лучи солнца параллельны',ink,15);
        return {drawing,value:fmt(n/2)+' м',alt:`Тень вертикальной рейки длиной 2 м составляет ${fmt(n/2)} м. Длина тени дерева ${fmt(3*n/2)} м.`,
          note:`Сравни тени, измеренные в один момент. Отношение их длин равно ${fmt(3*n/2)} : ${fmt(n/2)} = 3. Умножь на него высоту рейки.`};
      }
    };
  }
  function draw(model,n){
    if(!Number.isInteger(n) || n<model.min || n>model.max)throw Error('Invalid position');
    const {value,alt,drawing,note}=model.render(n);
    const image=`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escape(alt)}" viewBox="0 0 360 200"><g fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${drawing}</g></svg>`;
    return {value,image,note};
  }
  if(typeof module==='object' && module.exports){
    module.exports={labs,draw};
    return;
  }
  for(const block of document.querySelectorAll('.explore')){
    const model=labs[block.dataset.model];
    if(!model)continue;
    const get=s=>block.querySelector(s);
    const controls=get('.model-controls'),slider=get('input');
    const prev=get('.one-less'),next=get('.one-more');
    function update(n){
      const {value,image,note}=draw(model,n);
      get('.model-art').innerHTML=image;
      get('.model-note').textContent=note;
      get('.model-value').textContent=value;
      slider.value=n;
      slider.setAttribute('aria-valuetext',value);
      // Keep the focused controls available at the two boundaries.
      prev.setAttribute('aria-disabled',String(n===model.min));
      next.setAttribute('aria-disabled',String(n===model.max));
    }
    function delta(d){
      const n=Number(slider.value)+d;
      if(n>=model.min && n<=model.max)update(n);
    }
    prev.addEventListener('click',()=>delta(-1));
    next.addEventListener('click',()=>delta(1));
    slider.addEventListener('input',()=>update(Number(slider.value)));
    get('.model-reset').addEventListener('click',()=>update(model.at));
    update(model.at);
    controls.hidden=false;
  }
})();
