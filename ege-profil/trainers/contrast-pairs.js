(() => {
  'use strict';
  const search = new URLSearchParams(location.search);
  const track = ['baza','profil'].includes(search.get('track')) ? search.get('track') : 'mixed';
  const week = search.get('mode') === 'week-check';
  const names = { mixed:'Все пары', baza:'База', profil:'Профиль' };
  const $ = id => document.getElementById(id);

  function graph(points, label, temperature=false) {
    const first = points[0][0], last = points.at(-1)[0];
    const x = t => 32 + (t-first)*290/(last-first);
    const y = v => temperature ? 62-v*10 : 90-v*24;
    const axis = temperature ? 23 : x(0);
    const labels = [], path = [];
    for (let i=first; i<=last; i++) {
      labels.push(`<path d="M${x(i)} 15V149" stroke="#d5dfe4"/>
        <text x="${x(i)}" y="164" text-anchor="middle">${i}</text>`);
    }
    if (temperature) {
      for (let i=-8; i<=4; i++) {
        labels.push(`<path d="M23 ${y(i)}H326" stroke="#d5dfe4"/>
          ${i%2 ? '' : `<text x="19" y="${y(i)+4}" text-anchor="end">${i}</text>`}`);
      }
    }
    // Linear x and smoothstep y between consecutive extrema. For equal and
    // opposite ordinates the only crossing is at the interval midpoint.
    points.forEach(([t,v],i) => {
      if (!i) path.push(`M${x(t)} ${y(v)}`);
      else if (temperature) path.push(`L${x(t)} ${y(v)}`);
      else {
        const [prev,h] = points[i-1], step = (t-prev)/3;
        path.push(`C${x(prev+step)} ${y(h)} ${x(t-step)} ${y(v)} ${x(t)} ${y(v)}`);
      }
    });
    return `<svg role="img" aria-label="${label}" viewBox="0 0 355 174" font-size="12" fill="#233b55">
      <rect width="355" height="174" fill="white" rx="10"/>
      ${labels.join('')}
      <path d="M20 ${y(0)}H341l-5 -3m5 3l-5 3 M${axis} 149V12l-3 5m3 -5l3 5" fill="none" stroke="#455d74"/>
      <text x="${axis+6}" y="13">${temperature?'°C':'y'}</text>
      <text x="${temperature ? 214 : 342}" y="${temperature ? 13 : y(0)-5}">${temperature?'день ноября':'x'}</text>
      <path d="${path.join(' ')}" stroke="#006b6a" stroke-width="3" fill="none"/>
      ${points.filter((_,i)=>temperature || !i || i===points.length-1).map(([t,v])=>
        `<circle cx="${x(t)}" cy="${y(v)}" r="3.5" stroke="#006b6a" stroke-width="1.8" fill="${temperature?'#006b6a':'white'}"/>`).join('')}
    </svg>`;
  }
  const cone = `<svg role="img" aria-label="Конический сосуд вершиной вниз. От вершины до середины высоты налита жидкость. Часть стенки между образующими выделена цветом." viewBox="0 0 260 170">
    <path d="M30 25L112 153 194 25" fill="#eef4fa" stroke="#24415b" stroke-width="2"/>
    <path d="M71 89L112 153 153 89" fill="#71cfdb"/>
    <ellipse cx="112" cy="89" rx="41" ry="9" fill="#9ce4ee" stroke="#11738b"/>
    <path d="M39 33Q80 49 118 43L112 153Z" fill="#f6aa40" fill-opacity=".6" stroke="#ae5d09"/>
    <path d="M75.5 93Q96 101 115 98" fill="none" stroke="#ae5d09"/>
    <ellipse cx="112" cy="25" rx="82" ry="18" fill="none" stroke="#24415b" stroke-width="2"/>
    <path d="M112 25V153 M112 25H212M153 89H212M112 153H212" stroke="#526780" stroke-dasharray="4 3"/>
    <path d="M210 25V153M205 25H215M205 89H215M205 153H215" stroke="#24415b"/>
    <g fill="#24415b" font-size="14"><text x="218" y="60">h/2</text><text x="218" y="126">h/2</text></g>
  </svg>`;

  const probCheck = n => (n < 0 || n > 1) && 'Вероятность лежит от 0 до 1. Если получились проценты, переведи их в десятичную дробь.';
  const pairs = [
    {
      id:'cone-scale', title:'Масштаб', figure:cone,
      text:'Конический сосуд на 240 мл заполнен до половины высоты. На стенке между двумя образующими выделили полосу от вершины до края. Её площадь равна 84 см².',
      cards:[
        {
          q:'Найди площадь <mark>смоченной части полосы</mark> в см².',
          aim:['Площадь · k²','Объём · k³'], key:21,
          stop:n => (n<=0 || n>=84) && 'Вода покрывает только часть полосы. Сравни площадь этой части с площадью всей полосы.',
          traps:{42:'Вдвое уменьшилась высота. Во сколько раз уменьшилась ширина полосы на соответствующем уровне?',
            10.5:'Ты разделил на 2³. У полосы на стенке две размерности. Какая степень нужна?',
            63:'Такую площадь имеет сухая часть. Какая часть полосы оказалась под водой?'},
          hints:['Сравни высоты малого и большого конусов. Как изменятся длины на стенке?','При подобии площадь меняется как квадрат отношения высот. Умножь на него 84.'],
          line:'А. Площадь полосы под водой равна 84 · (½)² = 21 см².'
        },
        {
          q:'Сколько миллилитров воды нужно <mark class="flip-word">долить доверху</mark>?',
          aim:['Уже налитый объём','Свободный объём'], key:210, auto:[30,21],
          stop:n => (n<=120 || n>=240) && 'Сверху сосуд шире. Свободно больше половины, но меньше всего объёма.',
          traps:{30:'Получился объём уже налитой воды. Как перейти к свободному объёму?',
            21:'Это площадь в см². От какой величины в миллилитрах нужно отталкиваться?',
            180:'Ты вычел четверть объёма. Сколько измерений у объёма?',
            60:'Четверть относится к площади. Сравни объёмы, затем найди свободную часть.',
            120:'Равные высоты дали бы равные объёмы в цилиндре. Где конус шире?'},
          hints:['Найди сначала объём воды. Во сколько раз изменится объём, если все длины уменьшить вдвое?','Умножь 240 на (½)³ и вычти результат из полной вместимости.'],
          line:'Б. Для объёма берём куб масштаба. Долить нужно 240 − 240 · (½)³ = 210 мл.'
        }
      ]
    },
    {
      id:'coffee-prob', title:'Вероятность',
      text:'В торговом центре два кофейных автомата. Для каждого автомата вероятность того, что к вечеру в нём закончится кофе, равна 0,3.',
      cards:[
        {
          q:'События «кофе закончится в первом автомате» и «кофе закончится во втором» <mark>независимы</mark>. Какова вероятность, что к вечеру кофе останется в обоих?',
          aimLabel:'Вероятность какого события нужно найти?',
          aimFeedback:['Если оба пусты, кофе не осталось ни в одном. Прочитай последние слова вопроса ещё раз.', 'Да. Сначала найди вероятность того, что кофе останется в одном автомате.'],
          aim:['Оба пусты','В обоих остался кофе'], key:0.49, stop:probCheck,
          traps:{0.09:'Ты нашёл вероятность, что оба пусты. Какова вероятность, что в одном автомате кофе останется?',
            0.4:'При вычитании двух вероятностей случай двух пустых автоматов учтён дважды. Попробуй сразу считать остаток кофе в обоих.',
            0.91:'Ты исключил только два пустых автомата. Подходит ли случай, когда кофе есть лишь в одном?'},
          hints:['Сначала найди вероятность, что кофе останется в первом автомате.','События независимы. Перемножь вероятности того, что в каждом автомате кофе останется.'],
          line:'А. При независимости можно умножить вероятности. Получаем 0,7 · 0,7 = 0,49.'
        },
        {
          q:'Рассмотри другой случай. Вероятность, что к вечеру <mark class="flip-word">кофе закончится в обоих автоматах, равна 0,12</mark>. Какова вероятность, что кофе останется в обоих?',
          aimLabel:'Что известно о двух событиях в этом случае?',
          aimFeedback:['При независимости оба автомата опустели бы с вероятностью 0,3 · 0,3. Сравни это произведение с 0,12.', 'Да. Учти случай «оба пусты», когда будешь находить вероятность того, что опустеет хотя бы один автомат.'],
          aim:['Независимые события','Известно пересечение'], key:0.52, auto:[0.49], stop:probCheck,
          traps:{0.49:'Сравни 0,3 · 0,3 с 0,12. Можно ли по-прежнему считать события независимыми?',
            0.48:'Такова вероятность, что хотя бы один автомат пуст. Как перейти к противоположному событию?',
            0.4:'Оба пустых автомата учтены дважды. Как вернуть одно пересечение?',
            0.88:'Ты исключил только случай двух пустых автоматов. Что делать, если пуст ровно один?'},
          hints:['Рассмотри противоположное событие. Как описать его через пустые автоматы?','Из суммы 0,3 + 0,3 вычти пересечение 0,12. Теперь перейди к дополнению.'],
          line:'Б. Убираем повторный счёт пересечения. Остаётся 1 − (0,3 + 0,3 − 0,12) = 0,52.'
        }
      ]
    },
    {
      id:'func-vs-deriv', title:'Производная', tracks:['profil','mixed'],
      text:'На интервале (−5; 6) касательные горизонтальны только на вершинах и во впадинах. Концы исключены.',
      figure:graph([[-5,.7],[-4,2.5],[-3,1],[-2,2],[0,-2],[2,2],[4,-2],[5,-.8],[6,-2]],
        'Вершины при −4, −2, 2, 5. Впадины при −3, 0, 4. Знак линии меняется с плюса на минус при −1 и 3, с минуса на плюс при 1.'),
      cards:[
        {
          q:'Здесь изображена <mark>функция y = f(x)</mark>. В скольких точках f′(x) = 0?',
          aim:['Пересечения с Ox','Горизонтальные касательные'], key:7,
          traps:{3:'Это число пересечений с Ox. Как наклонена касательная там, где производная равна нулю?',
            4:'Ты учёл вершины. Как направлена касательная во впадинах?',
            5:'Посмотри на впадину выше Ox и на вершину ниже Ox. Как наклонена касательная в этих точках?'},
          hints:['Проведи пальцем по линии. Где касательная параллельна Ox?','Сложи число вершин и число впадин, в том числе по другую сторону от оси.'],
          line:'А. На графике f горизонтальная касательная есть в 4 вершинах и 3 впадинах, всего в 7 точках.'
        },
        {
          q:'Теперь это <mark class="flip-word">производная y = f′(x)</mark>. Сколько <mark class="flip-word">точек максимума</mark> у f(x)?',
          aim:['Вершины линии','Смена + на −','Смена − на +'], key:2, auto:[4,7],
          traps:{4:'Вершины относятся к производной. Где сама функция переходит от роста к убыванию?',
            7:'Ты повторил подсчёт изгибов. Теперь следи за знаком линии относительно Ox.',
            3:'Все нули производной найдены. В какой из точек функция начинает расти?',
            1:'Проверь все пересечения оси слева направо. Какие идут сверху вниз?'},
          hints:['Когда f′ выше Ox, функция растёт. При каком знаке f′ она убывает?','Посчитай только те пересечения Ox, где линия проходит сверху вниз.'],
          line:'Б. График f′ спускается через ось в −1 и 3. У f две точки максимума.'
        }
      ]
    },
    {
      id:'extremum-x-vs-y', title:'Экстремум', tracks:['profil','mixed'], text:'Дана функция y = x³ − 6x² + 9x + 7.',
      cards:[
        {
          q:'Найди <mark>точку минимума</mark> функции.', aim:['Координата x','Значение y'], key:3,
          traps:{7:'Получено значение функции. При каком x оно достигается в точке минимума?',
            1:'Здесь производная меняет плюс на минус. Какой переход соответствует минимуму?',
            11:'Это высота локального максимума. Найди другую стационарную точку и запиши её абсциссу.'},
          hints:['Найди производную каждого слагаемого. Приравняй полученный трёхчлен к нулю.','Реши уравнение y′ = 0 и проверь знак производной слева и справа от каждого корня. Где убывание сменяется ростом?'],
          line:'А. Решаем y′ = 3x² − 12x + 9 = 0. Из 3(x − 1)(x − 3) = 0 получаем 1 и 3. Знаки производной по промежуткам: +, −, +. Точка минимума — x = 3.'
        },
        {
          q:'Найди <mark class="flip-word">наименьшее значение</mark> функции на отрезке [2; 5].',
          aim:['Координата x','Значение y'], key:7, auto:[3],
          stop:n => n>9 && 'На левом конце уже есть y(2) = 9. Может ли минимум быть больше?',
          traps:{3:'Это координата точки. Куда подставить её для вычисления значения?',
            9:'Ты проверил левый конец. Сравни его с внутренней точкой минимума.'},
          hints:['Какая из стационарных точек лежит на отрезке?','Сравни значения исходной функции при x = 2, 3 и 5.'],
          line:'Б. Сравниваем значения y на отрезке. Из 9, 7 и 27 выбираем 7.'
        }
      ]
    },
    {
      id:'temp-axes-baza', title:'Оси графика', tracks:['baza','mixed'], text:'Среднесуточная температура воздуха с 1 по 10 ноября.',
      figure:graph([1,4,0,-3,-5,-8,-4,-1,2,0].map((v,i)=>[i+1,v]),
        'По дням с 1 по 10 ноября температура в градусах составила 1, 4, 0, −3, −5, −8, −4, −1, 2, 0.',true),
      cards:[
        {
          q:'<mark>Какого числа</mark> ноября температура была наименьшей?', aim:['Число месяца','Градусы'], key:6,
          stop:n => (n<1 || n>10 || !Number.isInteger(n)) && 'Ожидается день месяца с 1 по 10. С какой оси нужно считать число?',
          traps:{2:'Это самый тёплый день. Какая точка лежит ниже всех?'},
          hints:['Найди самую низкую точку линии.','От этой точки проведи вертикаль к числам ноября.'],
          line:'А. По горизонтали читаем дату самого холодного дня. Это 6 ноября.'
        },
        {
          q:'<mark class="flip-word">Сколько градусов</mark> составляла наименьшая температура в °C?',
          aim:['Число месяца','Градусы'], key:-8, auto:[6],
          traps:{6:'Это дата. Найди на вертикальной оси температуру в этот день.',
            8:'По модулю верно. По какую сторону от нуля лежит точка?',
            4:'Это самая высокая температура. Веди от нижней точки линию влево.'},
          hints:['Начни с той же точки, что в вопросе А.','Смотри на шкалу градусов слева. Ниже нуля температура отрицательна.'],
          line:'Б. По вертикали читаем температуру в этот день. Она равна −8 °C.'
        }
      ]
    },
    {
      id:'rounding-and-threshold', title:'Ограничения', text:'После деления проверь, подходит ли целое число по условию.',
      cards:[
        {
          q:'Нужно рассадить 170 школьников в автобусы по 24 места. Какое <mark>наименьшее число автобусов</mark> потребуется?',
          aim:['Всех посадить','Не превысить бюджет'], key:8,
          stop:n => n<=7 && 'В семи автобусах 7 · 24 = 168 мест. Куда сядут оставшиеся школьники?',
          hints:['Раздели число школьников на число мест в одном автобусе.','Если есть остаток, для него нужен ещё один автобус.'],
          line:'А. Семь автобусов вмещают 168 человек. Для двух оставшихся нужен восьмой.'
        },
        {
          q:'Пачка бумаги стоит 240 ₽. Какое <mark class="flip-word">наибольшее число пачек</mark> можно купить на 1700 ₽?',
          aim:['Округлить вверх','Не превысить бюджет'], key:7, auto:[8],
          traps:{8:'Восемь пачек стоят 1920 ₽. Хватит ли на них денег?'},
          hints:['Раздели бюджет на цену одной пачки.','Сколько целых пачек удалось оплатить? Проверь, достаточно ли остатка для ещё одной.'],
          line:'Б. Семь пачек стоят 1680 ₽. На восьмую не хватит денег.'
        }
      ]
    }
  ];

  const bonus = {
    q:'Прибор нагревается по закону T(t) = 1200 + 140t − 10t² (К). При T > 1600 К он сгорает. Через сколько минут после включения его <mark>самое позднее</mark> нужно отключить?',
    aim:['Первое достижение порога','Второе достижение порога'], key:4,
    stop:n => n>7 && 'Проверь T(7) = 1690 К. Сможет ли прибор доработать до указанного времени?',
    traps:{10:'Это поздний корень. При t = 7 получаем T(7) = 1690 К. Доживёт ли прибор до второй границы?'},
    hints:['Приравняй температуру к 1600 К. При каких t достигается граница?','Разложи t² − 14t + 40 на множители и проверь, что происходит между корнями.'],
    line:'При t = 4 и t = 10 температура равна 1600 К. Между этими моментами она выше допустимой, поэтому отключить нужно уже через 4 минуты.'
  };

  const singles = [
    {
      id:'pyramid', q:'Все рёбра пирамиды увеличили в 3 раза. Площадь полной поверхности исходной пирамиды равна 14 см². Какова новая площадь в см²?', key:126,
      traps:{42:'Ты увеличил площадь как длину. Сколько измерений у поверхности?',378:'Третья степень нужна для объёма. Что измеряется в см²?'},
      hints:['Как изменятся основание и высота каждой треугольной грани?','Площадь каждой грани меняется как квадрат линейного масштаба.'],
      line:'Площади меняются в 3² раза. Новая площадь равна 14 · 9 = 126 см².'
    },
    {
      id:'pies', q:'На тарелке 15 пирожков с вишней и 10 с яблоком. Два пирожка выбирают наугад подряд без возвращения. Какова вероятность, что оба с вишней?', key:0.35, stop:probCheck,
      traps:{0.36:'После первого выбора один пирожок исчез. Как изменились числитель и знаменатель второй дроби?'},
      hints:['Представь, что первым взяли пирожок с вишней. Сколько таких пирожков осталось?','Умножь вероятность первого успеха на долю вишнёвых среди оставшихся 24 пирожков.'],
      line:'Без возвращения меняется состав тарелки. Вероятность равна 15/25 · 14/24 = 0,35.'
    },
    {
      id:'slope', q:track === 'baza' ?
        'График показывает скорость изменения температуры с −3 до 5 часов относительно полудня. При отрицательной скорости температура падает, при положительной растёт. Через сколько часов после полудня температура достигла минимума?' :
        'На интервале (−3; 5) изображён график производной y = f′(x). Найди точку минимума функции f(x).', key:2,
      figure:graph([[-3,-1],[-1,-2.7],[3,.5],[5,.19]],'Линия убывает до −1, возрастает до 3, затем вновь убывает. Слева от 2 он ниже оси Ox, справа выше.'),
      traps:track === 'baza' ? {1:'При x = 1 линия ещё ниже оси. Как меняется температура?', '-1':'Это впадина графика скорости. Когда температура перестаёт снижаться?',3:'Здесь скорость роста максимальна. Когда начался рост?'} :
        {1:'Проверь, записал ли ты координату вместо количества.',
        '-1':'Это впадина графика производной. Где производная меняет знак?',
        3:'Здесь у производной вершина. Найди место перехода функции от убывания к возрастанию.'},
      hints:[track === 'baza' ? 'Найди момент, когда температура перестала снижаться и начала расти.' : 'Каков знак производной слева и справа от минимума?','Ищи абсциссу пересечения оси Ox снизу вверх.'],
      line:track === 'baza' ? 'Через 2 часа после полудня скорость меняет минус на плюс. Температура начинает расти.' : 'При x = 2 производная меняет минус на плюс. Функция начинает возрастать.'
    },
    {
      id:'quadratic', q:'Найди наименьшее значение y = x² − 6x + 14 на [1; 5].', key:5,
      traps:{3:'Это координата вершины. Вычисли значение в ней.',9:'На обоих концах получено одно значение. Что происходит в вершине?'},
      hints:['Первые два слагаемых можно дополнить до полного квадрата. Какое число для этого нужно?', 'Представь выражение в виде (x − 3)² плюс остаток. При каком x квадрат равен нулю?'],
      line:'Выделим квадрат. На отрезке y = (x − 3)² + 5 достигает минимума 5 при x = 3.'
    }
  ];

  class ContrastPairSet {
    constructor() {
      this.key = 'ege_contrast_pairs_v1';
      this.slot = (week ? 'week-' : 'pairs-') + track;
      this.list = week ? singles.map(s => ({id:s.id, cards:[s], figure:s.figure, text:'Самопроверка без пары'}))
        : pairs.filter(p => !p.tracks || p.tracks.includes(track));
      this.load();
      this.start = document.hidden || this.state.finished ? 0 : performance.now();
    }

    read() {
      try { return JSON.parse(localStorage.getItem(this.key)) || {}; }
      catch { return {}; }
    }

    load(reset=false) {
      const saved = !reset && this.read()[this.slot];
      this.state = saved?.cards && Array.isArray(saved.order) ? saved : {
        cards:{}, order:[], elapsed:0, index:0, finished:false
      };
      if (week) {
        if (this.state.order.length === this.list.length) {
          this.list.sort((a,b) => this.state.order.indexOf(a.id)-this.state.order.indexOf(b.id));
        } else {
          for (let i=this.list.length-1; i>0; i--) {
            const j = Math.floor(Math.random()*(i+1));
            [this.list[i], this.list[j]] = [this.list[j], this.list[i]];
          }
          this.state.order = this.list.map(p => p.id);
        }
      }
      const id = new URLSearchParams(location.search).get('pair');
      const index = this.list.findIndex(p => p.id === id);
      if (index >= 0 && !reset) {
        if (index !== this.state.index) {
          this.state.bonus = false;
          this.state.second = !!this.state.cards[id + 0]?.solved;
        }
        this.state.index = index;
        this.state.finished = false;
      }
      if (!this.list[this.state.index]) this.state.index = 0;
    }

    save() {
      const now = performance.now();
      if (this.start && !this.state.finished && (!this.complete || (this.showBonus && !this.draft.solved))) {
        this.state.elapsed += Math.min(60000, now - this.start);
      }
      this.start = document.hidden || this.state.finished ? 0 : now;
      try {
        const root = this.read();
        root[this.slot] = this.state;
        if (!week && this.state.nextCheckDueAt) root.nextCheckDueAt = this.state.nextCheckDueAt;
        localStorage.setItem(this.key, JSON.stringify(root));
      } catch {
        $('storeStatus').textContent = 'Браузер не сохранил черновик. Можно продолжать на этой странице.';
      }
    }

    get pair() { return this.list[this.state.index]; }
    get step() {
      if (this.showBonus) return 2;
      return !week && this.state.cards[this.pair.id + 0]?.solved && this.state.second ? 1 : 0;
    }
    get card() { return this.showBonus ? bonus : this.pair.cards[this.step]; }
    get draft() { return this.state.cards[this.pair.id + this.step] ||= {value:'', mistakes:0, help:0}; }
    solved(pair) { return this.state.cards[pair.id + (pair.cards.length-1)]?.solved; }
    get complete() { return this.list.every(p => this.solved(p)); }
    get showBonus() { return this.pair.id === 'rounding-and-threshold' && track !== 'baza' && this.state.bonus && this.solved(this.pair); }

    setUrl() {
      const url = new URL(location.href);
      if (week || this.state.finished) url.searchParams.delete('pair');
      else url.searchParams.set('pair', this.pair.id);
      if (location.protocol.startsWith('http')) history.replaceState(null,'',url);
    }

    choose(i) {
      this.state.index = i;
      this.state.bonus = false;
      this.state.second = !!this.state.cards[this.pair.id + 0]?.solved;
      this.state.finished = false;
      this.setUrl();
      this.paint(true);
    }

    advance() {
      if (!week && !this.step) {
        this.state.second = true;
        this.paint(true);
        return;
      }
      if (this.complete) {
        this.state.finished = true;
        this.setUrl();
        this.paint(true);
        return;
      }
      let i = this.state.index;
      do { i = (i+1)%this.list.length; } while (this.solved(this.list[i]));
      this.choose(i);
    }

    stats() {
      const cards = Object.values(this.state.cards);
      const n = this.list.filter(p => this.solved(p)).length;
      return {
        passed:(week?'Решено задач':'Завершено пар') + ' ' + n + ' из ' + this.list.length,
        errors:cards.reduce((sum,d) => sum + d.mistakes,0),
        caught:cards.filter(d => d.caught).length,
        fixed:cards.filter(d => d.caught && d.solved).length,
        helped:cards.filter(d => d.help>0).length
      };
    }

    summary() {
      const s = this.stats(), seconds = Math.round(this.state.elapsed/1000);
      $('summary').textContent = [
        (week?'Проверка через неделю':'Контрастные пары') + ' · ' + names[track],
        s.passed + '. Ошибок ' + s.errors + '. Вопросов с подсказкой ' + s.helped + '.',
        week ? '' : 'Автопилот пойман в ' + s.caught + ' ответах. Исправлено ' + s.fixed + '.',
        'Время работы (паузы дольше минуты не учитываются) — ' + Math.floor(seconds/60) + ' мин ' + seconds%60 + ' с.',
        week ? 'За 20 секунд объясни, как меняется выбор пирожков после первого успеха.' :
          'Объясни учителю за 20 секунд, почему в задачах про автобусы и бумагу нужно округлять в разные стороны.'
      ].filter(Boolean).join('\n');
      $('due').textContent = week ? '' : 'Вернись к одиночным задачам с ' +
        new Date(this.state.nextCheckDueAt).toLocaleDateString('ru-RU') + '.';
    }

    nav() {
      $('dots').replaceChildren();
      this.list.forEach((p,i) => {
        const b = document.createElement('button');
        b.textContent = week ? String(i+1) : p.title;
        b.dataset.id = p.id;
        b.dataset.solved = !!this.solved(p);
        if (!this.state.finished && i===this.state.index) b.setAttribute('aria-current','step');
        b.onclick = () => this.choose(i);
        $('dots').append(b);
      });
      const stats = this.stats();
      $('count').textContent = stats.passed + ' · Ошибок ' + stats.errors;
    }

    paint(focus=false) {
      this.nav();
      $('passport').hidden = !this.state.finished;
      $('task').hidden = this.state.finished;
      if (this.state.finished) {
        this.summary();
        this.save();
        if (focus) $('resultHeading').focus();
        return;
      }
      const {card:c, pair:p, draft:d} = this;
      $('counter').textContent = (week?'Задача ':'Пара ') + (this.state.index+1) + ' / ' + this.list.length;
      $('condition').textContent = this.showBonus ? 'Профиль №9. Проверь весь промежуток работы прибора.' : p.text;
      if ($('drawing').dataset.id !== p.id) {
        $('drawing').innerHTML = p.figure || '';
        $('drawing').dataset.id = p.id;
      }
      $('step').textContent = week ? 'Запиши число' : ['Вопрос А','Вопрос Б · Что изменилось?','Дополнительная задача'][this.step];
      $('question').innerHTML = c.q;
      this.paintDerivative();
      $('answer').value = d.value;
      $('answer').readOnly = !!d.solved;
      $('check').hidden = !!d.solved;
      $('aim').hidden = week || !!d.solved;
      $('aim').toggleAttribute('data-review',!!d.review);
      $('aimLabel').textContent = c.aimLabel || 'На что смотришь в условии?';
      const aimFeedback = $('aimFeedback');
      if (aimFeedback) aimFeedback.textContent = c.aimFeedback?.[d.aim] || '';
      $('chips').replaceChildren();
      c.aim?.forEach((option,i) => {
        const chip = document.createElement('button');
        chip.textContent = option;
        chip.setAttribute('aria-pressed', d.aim===i);
        chip.onclick = () => {
          d.aim = i;
          if (aimFeedback) aimFeedback.textContent = c.aimFeedback?.[i] || '';
          for (const el of $('chips').children) el.setAttribute('aria-pressed', el===chip);
          $('aim').removeAttribute('data-review');
          d.review = false;
          this.save();
        };
        $('chips').append(chip);
      });
      $('next').hidden = !d.solved;
      $('next').textContent = !week && !this.step ? 'К вопросу Б' :
        this.complete ? 'Паспорт попытки' : week ? 'Следующая задача' : 'Следующая пара';
      $('bonus').hidden = !(d.solved && this.step===1 && p.id === 'rounding-and-threshold' && track!=='baza');
      $('prompt').dataset.kind = d.solved ? 'ok' : '';
      $('prompt').textContent = d.solved ? 'Верно! Ответ ' + String(c.key).replace('.',',') + '.' : '';
      $('explanation').hidden = !(d.solved && (this.step || week));
      $('explanation').replaceChildren();
      if (!$('explanation').hidden) {
        for (const item of this.showBonus ? [bonus] : p.cards) {
          const line = document.createElement('p');
          line.textContent = item.line;
          $('explanation').append(line);
        }
      }
      this.help();
      this.save();
      if (focus) $('question').focus({preventScroll:true});
      if (focus && $('task').getBoundingClientRect().top < 0) $('task').scrollIntoView();
    }

    paintDerivative() {
      if (!$('derivativeWork')) return;
      const active = this.pair.id === 'extremum-x-vs-y';
      $('derivativeWork').hidden = !active;
      if (!active) return;
      const work = this.state.derivativeWork ||= {};
      for (const field of $('derivativeWork').querySelectorAll('input')) {
        field.value = work[field.name] || '';
        field.readOnly = field.form.id === 'derive' ? !!work.derived : !!work.rootsFound;
      }
      $('deriveButton').hidden = !!work.derived;
      $('roots').hidden = !work.derived;
      $('rootsButton').hidden = !!work.rootsFound;
      $('deriveNote').textContent = work.derived ? 'Верно. Теперь приравняй производную к нулю.' : '';
      $('rootsNote').textContent = work.rootsFound ? 'Теперь y′ = 3(x − 1)(x − 3). Определи знак производной при x = 0, 2 и 4. У какого корня минус сменяется плюсом?' : '';
    }

    checkDerivative(form) {
      const work = this.state.derivativeWork;
      const numbers = Array.from(form.querySelectorAll('input'), field => {
        const raw = field.value.trim().replace('−','-').replace(',','.');
        return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) ? Number(raw) : NaN;
      });
      if (form.id === 'derive') {
        const hints = ['Примени правило (xⁿ)′ = nxⁿ⁻¹ к слагаемому x³.', 'В слагаемом −6x² умножь −6 на показатель степени 2.', 'Производная 9x равна коэффициенту при x, а производная постоянной равна нулю.'];
        const error = [3,-12,9].findIndex((v,i) => numbers[i] !== v);
        if (error >= 0) {
          $('deriveNote').textContent = hints[error];
          return;
        }
        work.derived = true;
      } else {
        if (!numbers.includes(1) || !numbers.includes(3)) {
          $('rootsNote').textContent = 'Раздели уравнение на 3. Какие два числа дают в сумме 4, а в произведении 3?';
          return;
        }
        work.rootsFound = true;
      }
      this.paintDerivative();
      if (!work.rootsFound) $('roots').elements.root1.focus();
      else if (!this.draft.solved) $('answer').focus();
      this.save();
    }

    help() {
      const d = this.draft;
      $('hint').hidden = d.solved || d.help===2;
      $('hint').textContent = d.help ? 'Ещё подсказка' : 'Подсказка';
      $('help').textContent = !d.solved && d.help ? this.card.hints[d.help-1] : '';
    }

    check() {
      const {card:c, draft:d} = this;
      if (d.solved) return;
      const raw = $('answer').value.trim().replaceAll('−','-').replace(/\s*([.,])\s*/g,'.').replace(/^([+-])\s+/, '$1');
      const prompt = $('prompt');
      if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)) {
        prompt.textContent = 'Введи одно число. Дробную часть можно отделить запятой или точкой.';
        return;
      }
      const n = Number(raw);
      if (n === c.key) {
        this.save();
        d.solved = true;
        if (this.complete && !week && !this.state.nextCheckDueAt) this.state.nextCheckDueAt = Date.now()+5*86400000;
        this.paint();
        $('next').focus();
        return;
      }
      const stop = c.stop?.(n);
      const auto = c.auto?.includes(n);
      d.review = true;
      if (auto) d.caught = true;
      if (!stop) d.mistakes++;
      $('aim').setAttribute('data-review','');
      prompt.replaceChildren();
      if (auto || stop) {
        const badge = document.createElement('strong');
        badge.textContent = (auto ? 'Пойман автопилот! ' : '') + (stop ? 'Стоп-прикидка. Попытка сохранена.' : 'Сравни выделенные слова.');
        prompt.append(badge);
      }
      prompt.append(c.traps?.[n] || stop || c.hints[0]);
      this.nav();
      this.save();
    }
  }

  const app = new ContrastPairSet();
  for (const form of document.querySelectorAll('#derivativeWork form')) {
    form.oninput = ({target}) => {
      app.state.derivativeWork[target.name] = target.value;
      $(form.id === 'derive' ? 'deriveNote' : 'rootsNote').textContent = '';
      app.save();
    };
    form.onsubmit = event => { event.preventDefault(); app.checkDerivative(form); };
  }
  $('tracks').hidden = week;
  document.querySelector('[data-track="'+track+'"]').setAttribute('aria-current','page');
  $('switchMode').href = '?track='+track+(week ? '' : '&mode=week-check');
  if (week) {
    $('heading').textContent = 'Проверка через неделю';
    $('switchMode').textContent = 'Вернуться к парам';
  }
  $('answer').oninput = () => {
    app.draft.value = $('answer').value;
    $('prompt').textContent = '';
    app.save();
  };
  $('check').onsubmit = event => { event.preventDefault(); app.check(); };
  $('hint').onclick = () => { app.draft.help++; app.help(); app.save(); };
  $('next').onclick = () => app.advance();
  $('bonus').onclick = () => { app.save(); app.state.bonus = true; app.paint(true); };
  $('reset').onclick = () => {
    if (!confirm('Очистить ответы и начать этот набор заново?')) return;
    app.load(true);
    app.start = performance.now();
    app.choose(0);
    worksheet();
  };
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('summary').textContent);
      $('copyState').textContent = 'Сводка скопирована.';
    } catch {
      $('copyState').textContent = 'Выдели и скопируй сводку вручную.';
    }
  };
  $('print').onclick = () => window.print();
  document.addEventListener('visibilitychange',()=>app.save());
  window.addEventListener('pagehide',()=>app.save());
  app.paint();
  function worksheet() {
    $('sheet').innerHTML = `<h1>${$('heading').textContent} · ${names[track]}</h1>
    <p>${week ? 'Запиши ответы и объясни свой выбор.' : 'Подчеркни слова, которыми отличаются вопросы А и Б. Проверь единицы и прикинь ответ.'}</p>
    ${app.list.map((p,i)=>`<article>
      ${p.figure || ''}
      <strong>${i+1}. ${week ? 'Самопроверка' : p.title}.</strong>
      ${week ? '' : p.text}
      ${p.id === 'extremum-x-vs-y' ? '<p>Найди y′ = __________. Реши уравнение y′ = 0: x₁ = ____ и x₂ = ____.</p>' : ''}
      ${p.cards.map((c,j)=>`<p>${week ? '' : ['А. ','Б. '][j]}${c.q} ______</p>`).join('')}
      ${p.id === 'rounding-and-threshold' && track!=='baza' ? '<p>В. '+bonus.q+' ______</p>' : ''}
    </article>`).join('')}
    <p>MathExam · mathexam.space/ege-profil/trainers/contrast-pairs.html</p>`;
  }
  worksheet();
})();
