/* Written practice in the public course. Work stays in this document only. */
(() => {
  'use strict';
  const root = document.getElementById('planimetry')?.shadowRoot?.getElementById('proof');
  if (!root || window.top!==window || location.search && !(/^\/geometry-merzlyak\/(?:index\.html)?$/.test(location.pathname) && /^\?grade=[789]$/.test(location.search))) return;
  // Rays in each triple meet at the middle letter. Arcs appear on request only.
  const problems = [
    {
      hash:'#podobie', title:'Трапеция', goal:'Как найти меньшее основание?',
      given:'В трапеции ABCD основания AB и CD параллельны. Диагонали AC и BD пересекаются в точке O. Площади треугольников AOB и COD относятся как 9 к 25. CD = 30 см.',
      ask:'Найди AB. Докажи, почему твой способ работает.', target:'AB', answer:18,
      points:{A:[127,35,-14,-8],B:[247,35,14,-8],C:[283,175,13,13],D:[83,175,-14,13],O:[185.5,87.5,-24,0]},
      segments:['ABCDA','AC','BD'], triangles:['AOB','COD'], angles:[['AOB','COD'],['BAO','DCO']],
      alt:'Два треугольника по разные стороны от O. Точки A, O, C лежат на одной прямой, B, O, D — на другой.',
      hints:[
        'Проследи обе диагонали через O. Назови два равных угла при O и объясни их равенство.',
        'Проведи взглядом по AC от A к C. Какие углы при параллельных основаниях равны? Запиши вершины двух треугольников в соответствующем порядке.',
        'Обозначь AB / CD буквой k. Во сколько раз изменятся основание и высота при подобии? Вырази через k отношение площадей и сравни его с 9/25.'
      ],
      errors:[[10.8,'Ты умножил длину на отношение площадей. Подумай, как одновременно меняются высота и основание.'],
        [50,'Уточни направление отношения. Какое из оснований лежит у треугольника меньшей площади?'],
        [0.6,'Это отношение длин. Как использовать известное основание CD?']],
      other:'Сопоставь AB с CD и проверь, что квадрат твоего отношения длин равен 9/25.',
      critique:['∠AOB и ∠COD равны как вертикальные.','Углы при A и C между AC и основаниями равны как накрест лежащие.','Значит, AB / CD = 9/25.'],
      why:['Диагонали пересекаются в O. Посмотри, какие лучи противоположны.','Используй AB ∥ CD и секущую AC.','Углы позволяют доказать подобие. К длине нельзя сразу применить отношение площадей.'], fault:2,
      checks:['Обосновал подобие или вывел нужное соотношение другим способом.','Объяснил, почему к меньшей площади относится основание AB.','Обосновал переход от площадей к длинам и указал единицы.'],
      proof:['∠AOB = ∠COD как вертикальные. При AB ∥ CD и секущей AC получаем ∠BAO = ∠DCO. По двум углам △AOB ∼ △COD.',
        'Вершины A и B соответствуют C и D. Поэтому AB / CD = k. Отношение площадей равно k², поскольку в k раз меняются и основание, и высота.',
        'k² = 9/25. Длины положительны, значит k = 3/5. Тогда AB = 30 · 3/5 = 18 см.'],
      onward:['/geometry-course/textbook/#atanasyan-7-9-main-659-part-2','Атанасян · №659, доказательство']
    },
    {
      hash:'#podobie-sam', title:'Треугольник', goal:'Какую часть стороны нужно найти?',
      given:'В треугольнике PQR точка M лежит на стороне PQ, а точка N — на PR. MN ∥ QR. Площади треугольников PMN и PQR относятся как 16 к 49. PM = 12 см.',
      ask:'Найди длину MQ и обоснуй решение.', target:'MQ', answer:9,
      points:{P:[44,104,-15,4],Q:[282,30,14,0],R:[282,191,15,3],M:[180,104-74*4/7,-4,-14],N:[180,104+87*4/7,-5,21]},
      segments:['PQRP','MN'],triangles:['PMN','PQR'],angles:[['MPN'],['PMN','PQR']],
      alt:'Отрезок MN отсекает у вершины P меньший треугольник. По стороне от P до Q точки идут в порядке P, M, Q.',
      hints:[
        'Назови общий угол у двух треугольников с вершиной P.',
        'Сравни углы при M и Q. Что даёт параллельность MN и QR для треугольников PMN и PQR?',
        'Вырази отношение площадей через PM / PQ. Когда найдёшь длину всей стороны, отметь на ней отрезок, о котором спрашивают.'
      ],
      errors:[[21,'Ты нашёл всю сторону PQ. Где на ней заканчивается данный отрезок PM?'],
        [36.75,'В пропорции для длин использовано отношение площадей. Запиши его как квадрат отношения соответствующих сторон.'],
        [24.75,'Проверь, можно ли считать 16/49 отношением длин PM и PQ.'],
        [12,'В условии дана длина PM. Как получить всю сторону PQ?']],
      other:'Прибавь к своему ответу длину PM. Сравни квадрат отношения PM к полученной длине с 16/49.',
      critique:['Из MN ∥ QR и общего угла при P следует △PMN ∼ △PQR.','Значит, PM нужно сопоставить с MQ.','По этому отношению можно найти MQ.'],
      why:['Укажи ещё одну пару равных углов при параллельных прямых.','В обоих треугольниках сторона из P идёт до соответствующей вершины. MQ не выходит из P.','Ошибка появилась раньше. Из какой точки начинаются соответствующие стороны?'],fault:1,
      checks:['Объяснил, какие углы дают подобие, или обосновал другой метод.','Сопоставил меньший треугольник со всем большим и обосновал отношение длин.','Перешёл от длины всей стороны к искомой части.'],
      proof:['∠MPN = ∠QPR, так как это один угол. При MN ∥ QR углы PMN и PQR равны как соответственные. Следовательно, △PMN ∼ △PQR.',
        'PM соответствует PQ. Отношение площадей равно (PM / PQ)². Поэтому PM / PQ = √(16/49) = 4/7, берём положительный корень.',
        'PQ = 12 · 7/4 = 21 см. Точка M лежит между P и Q, поэтому MQ = 21 − 12 = 9 см.'],
      onward:['/trainers/oge-written-practice.html#area-transfer','ОГЭ · обратная задача на площади']
    },
    {
      hash:'#podobie-krug', title:'Окружность', goal:'Что связывает отрезки хорд?',
      given:'Хорды KT и LM окружности пересекаются в точке X. Площади треугольников KXL и MXT относятся как 4 к 9. XT = 15 см.',
      ask:'Найди XL. Объясни, какие свойства окружности ты использовал.',target:'XL',answer:10,
      points:{K:[55,110,-15,-6],X:[135,110,21,18],L:[195,30,4,-13],M:[63,206,-14,12],T:[285,110,15,-4]},
      segments:['KT','LM','KL','MT'],triangles:['KXL','MXT'],angles:[['KXL','MXT'],['XKL','XMT']],circle:true,
      alt:'Точки K, X, T лежат на одной хорде, L, X, M — на другой. Проведены KL и MT. Центр окружности не отмечен.',
      hints:[
        'Найди вертикальные углы при X. Какой ещё пары равных углов хватило бы для подобия?',
        'Проследи лучи углов XKL и XMT до окружности. Назови концы дуги, на которую опираются оба угла.',
        'Запиши пары соответствующих вершин. Вырази отношение площадей через отношение стороны из X к соответствующей стороне другого треугольника.'
      ],
      errors:[[22.5,'Сверь порядок треугольников в отношении площадей. В каком из них лежит XL?'],
        [15,'X — точка пересечения хорд. Дано ли, что это центр? Сравни площади.']],
      other:'Сопоставь угол при L с углом при T. Проверь, что квадрат отношения XL / XT даёт указанное отношение площадей.',
      critique:['Раз хорды пересекаются в X, то X — центр окружности.','Тогда XL и XT — радиусы.','Значит, XL = XT.'],
      why:['Произвольные хорды могут пересечься вне центра. Условие о диаметрах отсутствует.','Радиус начинается в центре. В каком месте рассуждения решили, что X — центр?','Равенство радиусов верно. Проверь, откуда взялось утверждение, что это радиусы.'],fault:0,
      checks:['Обосновал геометрическое соотношение, например назвал общую дугу вписанных углов.','Объяснил соответствие XL и XT или вывел отношение другим способом.','Отдельно обосновал переход от площадей к длинам.'],
      proof:['Углы KXL и MXT вертикальные. ∠XKL = ∠TKL, а ∠XMT = ∠LMT. Эти вписанные углы опираются на одну дугу TL. Следовательно, △KXL ∼ △MXT по двум углам.',
        'K соответствует M, X — X, L — T. Поэтому (XL / XT)² = 4/9. Поскольку длины положительны, XL / XT = 2/3.',
        'XL = 15 · 2/3 = 10 см. Для решения не требуется, чтобы хорды были диаметрами.'],
      onward:['/ege-profil/part-two/index.html#fipi/2027/17','ЕГЭ · №17 с доказательством']
    }
  ];
  // Three different congruence criteria. Tick marks and given angles also
  // belong on the printed sheet. Derived angles belong only on the hints.
  const lesson = key => [root.dataset[key],'Повторить в своём учебнике'];
  // The dimensions reproduce the lengths and angles. O is the midpoint of
  // both segments, and in the second problem C sees the diagonal at 32°.
  const h = Math.sqrt(72**2 - 33**2);
  const slope = degrees => Math.tan(degrees*Math.PI/180);
  const u = 216*slope(32)/(slope(43)+slope(32));
  const v = u*slope(43);
  const altitude = Math.sqrt(100**2 - 20**2);
  const congruence = [
    {
      hash:'#ravenstvo', title:'Пересечение', goal:'Как найти сторону второго треугольника?',
      given:'Отрезки AC и BD пересекаются в точке O, которая делит каждый из них пополам. AO = 8 см, BO = 6 см. Периметр треугольника AOB равен 26 см.',
      ask:'Найди CD. Объясни, как связаны треугольники AOB и COD.', target:'CD', answer:12,
      points:{A:[74,110,-22,3],B:[203,110-h,5,-17],O:[170,110,27,-18],C:[266,110,22,3],D:[137,110+h,-5,18]},
      segments:['AC','BD','AB','CD'], triangles:['AOB','COD'], ticks:[['AO','OC'],['BO','OD']],
      angles:[[],['AOB','COD']],
      alt:'Точки A, O, C лежат на одной прямой, B, O, D — на другой. Соединены A с B и C с D. Одной засечкой отмечены AO и OC, двумя BO и OD.',
      captions:['Цветом выделены два треугольника. Найди в каждом две отмеченные стороны.','Дугами показаны углы между отмеченными сторонами. Почему они равны?'],
      hints:[
        'Запиши, какие два отрезка получились из AC и какие из BD. Как использовать условие о середине?',
        'Посмотри на углы AOB и COD. Объясни их равенство и назови признак равенства треугольников.',
        'Какая сторона соответствует CD? Найди её, вычитая из периметра две известные длины.'
      ],
      origin:'A', match:['Какой вершине треугольника COD соответствует A?', 'C', {
        C:'У O сходятся две отмеченные стороны. От O до A и от O до C стоят одинаковые засечки.',
        O:'В O сходятся обе отмеченные стороны. Какая вершина первого треугольника устроена так же?',
        D:'От O до D две засечки. Сравни с числом засечек на AO.'
      }],
      errors:[[26,'Это периметр. Из каких трёх отрезков он складывается?'],
        [14,'Получилась сумма AO и BO. Какая часть периметра осталась?'],
        [8,'Такова длина AO. Посмотри, какая сторона треугольника COD отмечена одной засечкой.'],
        [6,'Такова длина BO. Определи, какой стороне с двумя засечками она соответствует.']],
      other:'Прибавь к найденной длине CD отрезки CO и OD. Сравни полученный периметр с периметром треугольника AOB.',
      critique:['AO = OC и BO = OD.','Только этих двух равенств достаточно для равенства треугольников.','Тогда AB = CD.'],
      why:['В условии O делит пополам оба отрезка. Проверь каждую пару.','Две стороны могут образовывать разные углы. Как обосновать равенство углов при O?','Соответствующие стороны равных треугольников равны. Хватило ли данных на предыдущем шаге?'], fault:1,
      checks:['Указал две пары равных сторон и обосновал равенство углов между ними.','Объяснил, почему сторона CD равна AB.','Нашёл недостающую сторону по периметру и записал единицы.'],
      proof:['По условию AO = OC и BO = OD. Углы AOB и COD равны как вертикальные.',
        'Следовательно, △AOB = △COD по двум сторонам и углу между ними. Значит, CD = AB.',
        'Тогда CD = 26 − 8 − 6 = 12 см.'],
      onward:lesson('sas')
    },
    {
      hash:'#ravenstvo-sam', title:'Диагональ', goal:'Как найти весь угол при C?',
      given:'В выпуклом четырёхугольнике ABCD проведена диагональ AC. Известно, что AB = CD, BC = DA, ∠BAC = 43°, ∠BCA = 32°.',
      ask:'Найди ∠BCD. Обоснуй, как диагональ делит этот угол.', target:'∠BCD', answer:75, degrees:true,
      points:{A:[62,110,-22,2],B:[62+u,110-v,0,-15],C:[278,110,22,2],D:[278-u,110+v,0,16]},
      segments:['ABCDA','AC'], triangles:['ABC','CDA'], ticks:[['AB','CD'],['BC','DA']],
      angles:[[],['BAC','DCA']],
      alt:'Диагональ AC разделяет четырёхугольник на треугольники ABC и CDA. Одной засечкой отмечены AB и CD, двумя BC и DA.',
      captions:['Проверь, какая сторона входит в оба выделенных треугольника.','Сравни углы при A и C, отмеченные дугами. Обоснуй их равенство.'],
      hints:[
        'Две пары равных сторон даны. Найди третью пару, чтобы применить признак равенства треугольников.',
        'Запиши вершины двух равных треугольников в соответствующем порядке. С каким углом первого треугольника нужно сравнить ∠DCA?',
        'Луч CA проходит внутри угла BCD. Какие две части нужно сложить?'
      ],
      origin:'A', match:['Какой вершине треугольника CDA соответствует A из треугольника ABC?', 'C', {
        C:'В первом треугольнике у A и во втором у C встречаются диагональ и сторона с одной засечкой.',
        D:'Вершина A лежит на диагонали. А вершина D?',
        A:'В первом треугольнике из A выходит сторона с одной засечкой. Сколько засечек на стороне DA?'
      }],
      errors:[[43,'Это величина угла BAC. Какой части угла BCD он равен?'],
        [32,'Таков угол BCA. Какую часть угла BCD осталось найти?'],
        [64,'Чтобы удвоить 32°, нужно доказать, что AC делит угол пополам. Сравни отметки на BC и CD.'],
        [86,'Угол BCA уже известен. Проверь, равен ли он 43°.'],
        [105,'Это величина угла ABC в треугольнике ABC. Требуется угол с другой вершиной.'],
        [11,'Оба меньших угла лежат внутри угла BCD. Проверь выбор действия.']],
      other:'Вычти из своего ответа величину угла BCA. Сравни оставшуюся часть с соответствующим углом в треугольнике ABC.',
      critique:['Треугольники ABC и CDA имеют общую сторону AC.','Эти треугольники равны по трём сторонам.','Значит, диагональ AC делит угол BCD пополам.'],
      why:['Проследи границы обоих треугольников.','Сверь две пары отмеченных сторон и одну общую.','Углы при C в этих двух треугольниках занимают разные места. Какому углу соответствует ∠DCA?'], fault:2,
      checks:['Указал, какие три пары сторон равны, или обосновал другой метод.','Сопоставил вершины и нашёл величину угла DCA.','Нашёл весь угол BCD, объяснив, как связаны его части.'],
      proof:['AB = CD, BC = DA по условию, AC = CA. Значит, △ABC = △CDA по трём сторонам.',
        'Вершине A первого треугольника соответствует C второго. Поэтому ∠DCA = ∠BAC = 43°.',
        'В выпуклом четырёхугольнике луч CA лежит внутри угла BCD. Получаем ∠BCD = 32° + 43° = 75°.'],
      onward:lesson('sss')
    },
    {
      hash:'#ravenstvo-pary', title:'Два треугольника', goal:'Какая из сторон длиннее?',
      given:'В треугольниках ABC и PQR известны равенства AB = PQ = 12 см, ∠A = ∠Q и ∠B = ∠P. Сторона BC на 4 см длиннее AC. Периметр треугольника PQR равен 36 см.',
      ask:'Найди PR и объясни выбор стороны.', target:'PR', answer:14,
      points:{A:[24,158,-11,15],B:[144,158,8,20],C:[44,158-altitude,-2,-16],P:[193,168,-5,21],Q:[193,48,-4,-16],R:[193+altitude,68,15,-4]},
      segments:['ABCA','PQRP'], triangles:['ABC','QPR'], ticks:[['AB','PQ']],
      angles:[], givenAngles:[['BAC','PQR'],['ABC','QPR']],
      alt:'Два отдельных треугольника. AB и PQ отмечены одной засечкой. У A и Q по одной дуге, у B и P по две.',
      captions:['Одинаковые отметки отражают условие. Объясни, какой признак равенства можно применить.'],
      hints:[
        'В каждом треугольнике найди сторону с засечкой. Какие углы к ней прилежат? Назови признак равенства треугольников.',
        'Начни с вершины P. Найди ей пару по числу дуг, затем сопоставь остальные вершины. Какой стороне соответствует PR?',
        'Из периметра вычти PQ. Теперь у тебя есть сумма двух сторон и их разность. Как поровну разделить сумму, если сначала убрать разницу?'
      ],
      origin:'P', match:['Какой вершине треугольника ABC соответствует P?', 'B', {
        A:'У A одна дуга. Сколько дуг у P?',
        B:'У P и B по две дуги. Проследи от них стороны, ведущие к вершинам без дуг.',
        C:'У вершины P есть отметки угла. Найди вершину с такими же отметками.'
      }],
      errors:[[10,'Получилась меньшая из двух сторон. Определи, куда переходит сторона BC.'],
        [24,'Это сумма PR и QR. Учти разницу их длин.'],
        [12,'Такова длина PQ. Если PR тоже равна 12 см, чему равна QR по периметру? Сравни с условием о разности.'],
        [16,'Если PR равна 16 см, чему равна QR по периметру? Проверь разность этих сторон.']],
      other:'Вычисли QR по периметру и своей длине PR. Проверь, какая из сторон должна быть длиннее и на сколько.',
      critique:['Углу A соответствует угол P.','Тогда стороне AC соответствует PR.','Поэтому PR короче QR.'],
      why:['У A одна дуга, у P две. Ищи пару по отметкам, даже если фигура повёрнута.','Сверь первый шаг с парой углов из условия.','Что определило выбор более короткой стороны? Проверь соответствие вершин в самом начале.'], fault:0,
      checks:['Объяснил, почему треугольники равны.','Обосновал, какой стороне соответствует PR.','Использовал сумму и разность длин и проверил полученный периметр.'],
      proof:['AB = QP, ∠A = ∠Q и ∠B = ∠P. Значит, △ABC = △QPR по стороне и двум прилежащим к ней углам.',
        'BC = PR и AC = QR. Поэтому PR длиннее QR на 4 см. При этом PR + QR = 36 − 12 = 24 см.',
        'QR = (24 − 4) / 2 = 10 см. Тогда PR = 10 + 4 = 14 см. Проверка даёт 12 + 10 + 14 = 36 см.'],
      onward:lesson('asa')
    }
  ];
  function picture(task,level,paired=false) {
    const pts = task.points;
    const path = letters => 'M'+[...letters].map(key=>pts[key].slice(0,2).join(' ')).join('L');
    function angle(letters,second) {
      const [a,b,c]=[...letters].map(k=>pts[k]);
      const direction=([x,y])=>Math.atan2(y-b[1],x-b[0]);
      const start=direction(a), delta=direction(c)-start;
      const positive=Math.sin(delta)>0;
      const point=(t,r)=>[b[0]+r*Math.cos(t),b[1]+r*Math.sin(t)].join(' ');
      return (second?[21,25]:[15]).map(r=>'<path stroke="'+(second?'#a9480a':'#066b68')+
        '" stroke-width="2.5" fill="none" d="M'+point(start,r)+'A'+r+' '+r+' 0 0 '+(positive?1:0)+' '+point(direction(c),r)+'"/>').join('');
    }
    function tick(segment,double) {
      const [[x,y],[X,Y]]=[...segment].map(k=>pts[k]);
      const length=Math.hypot(X-x,Y-y);
      const dx=(X-x)/length,dy=(Y-y)/length;
      return (double?[-3,3]:[0]).map(offset=>{
        const mx=(x+X)/2+offset*dx, my=(y+Y)/2+offset*dy;
        return '<path data-tick="'+segment+'" d="M'+(mx-6*dy)+' '+(my+6*dx)+'l'+(12*dy)+' '+(-12*dx)+'" stroke="#1b3848" stroke-width="2.2"/>';
      }).join('');
    }
    const ticks=(task.ticks||[]).map((pair,i)=>pair.map(key=>tick(key,i)).join('')).join('');
    const marks = task.givenAngles || task.angles.slice(0,level).filter(pair=>pair.length);
    const arcs=marks.map((pair,i)=>pair.map(letters=>angle(letters,i)).join('')).join('');
    const rings=paired ? [task.origin,task.match[1]].map(key=>
      '<circle data-pair="'+key+'" r="9" cx="'+pts[key][0]+'" cy="'+pts[key][1]+'" fill="none" stroke="#075f58" stroke-width="2.5"/>'
    ).join('') : '';
    return '<svg role="img" aria-label="'+task.alt+'" viewBox="0 0 340 '+(task.circle?286:220)+'">'+
      (task.circle?'<circle cx="170" cy="148.75" r="'+Math.hypot(115,38.75)+'" fill="none" stroke="#36746f" stroke-width="2"/>':'')+
      (level ? task.triangles.slice().reverse().map((t,i)=>'<path d="'+path(t)+'Z" fill="'+(i?'#86d1bd':'#ffdb98')+'" fill-opacity=".45"/>').join(''):'')+
      task.segments.map(s=>'<path d="'+path(s)+'" stroke="#1b3848" stroke-width="2.2" fill="none"/>').join('')+ticks+arcs+rings+
      Object.entries(pts).map(([name,[x,y,dx,dy]])=>'<circle r="3" fill="#143745" cx="'+x+'" cy="'+y+'"/><text x="'+(x+dx)+
        '" y="'+(y+dy)+'" fill="#122f39" font-family="system-ui" font-size="17" font-weight="650" text-anchor="middle" dominant-baseline="middle">'+name+'</text>').join('')+'</svg>';
  }
  // Accept equivalent fractions and decimals exactly. Invalid notation is
  // distinct from a mathematical attempt. Avoid rounding near an integer.
  function read(value) {
    const match = /^([+−-]?\d{1,18})(?:[.,](\d{1,18})|\s*[/:]\s*(\d{1,18}))?$/.exec(value.trim());
    if (!match) return null;
    const q = BigInt(match[3] || '1'+'0'.repeat((match[2]||'').length));
    if (!q) return null;
    const n = BigInt(match[1].replace('−','-')+(match[2]||''));
    return {n,q,equals:k=>n===BigInt(k)*q};
  }
  function exercise(task,index,series,step) {
    const pane = document.createElement('section');
    pane.className='practice ym-hide-content ym-disable-clickmap';
    pane.setAttribute('aria-labelledby','question-'+index);
    // Keep supplementary work separate from the independent score in the atlas.
    function recordAttempt(critique,correct){
      try {
        const key='mathExamGeometryProofs.v1',id=task.hash.slice(1);
        const rows=JSON.parse(localStorage.getItem(key)||'{}');
        if(!rows||typeof rows!=='object'||Array.isArray(rows))return;
        const row=rows[id]||{};
        const counter=critique?'checks':'attempts';
        row[counter]=(Number(row[counter])||0)+1;
        if(critique){if(correct)row.critique=true;}
        else if(correct&&!row.solved)Object.assign(row,{solved:true,assisted,corrected});
        rows[id]={...row,updated:Date.now()};
        localStorage.setItem(key,JSON.stringify(rows));
      }catch{ /* The activity also works in browsers without storage. */ }
    }
    const next=series[step+1];
    const measure=task.degrees?'угол':'длину';
    pane.innerHTML =
      '<nav class="switch" aria-label="Рисунки">'+series.map(t=>'<a href="'+t.hash+'"'+
        (task===t?' aria-current="step"':'')+'>'+t.title+'</a>').join('')+'<a href="#planimetry">К темам ↑</a></nav>'+
      '<div class="work"><div class="statement"><p class="tag">Задача '+(step+1)+' из '+series.length+' · '+task.title+'</p>'+
      '<h2 tabindex="-1" id="question-'+index+'">'+task.goal+'</h2><p>'+task.given+'</p><p><strong>'+task.ask+'</strong></p>'+
      '<figure>'+picture(task,0)+'<figcaption>Чертёж к условию. Опирайся на данные задачи.</figcaption></figure>'+
      '<div class="tools"><button type="button" data-aid>Нужен первый шаг</button>'+
      '<button type="button" data-clear hidden>Скрыть помощь</button></div>'+
      '<div class="hint" hidden aria-live="polite"></div>'+
      (task.match?'<div class="pair" hidden><p id="pair-'+index+'">'+task.match[0]+'</p>'+
        '<div class="tools choices" role="group" aria-labelledby="pair-'+index+'">'+
        Object.keys(task.match[2]).map(key=>'<button type="button" data-choice="'+key+'" aria-pressed="false">'+key+'</button>').join('')+
        '</div><p role="status"></p></div>':'')+'</div>'+
      '<div><form autocomplete="off"><label>Моё обоснование<textarea rows="4" maxlength="4000" spellcheck="false" placeholder="Объясни ход решения своими словами"></textarea></label>'+
      '<p class="muted">Можно решить на бумаге. Здесь запись остаётся до закрытия или обновления страницы.</p>'+
      '<div class="answer"><label>'+task.target+(task.degrees?', градусы':', см')+'<input type="text" maxlength="42" placeholder="Число или дробь"></label>'+
      '<button class="primary" type="submit">Проверить '+measure+'</button></div></form>'+
      '<div class="message" role="status"></div><div class="tools" hidden data-tools><button type="button" data-review>Сверить доказательство</button>'+
      '<button type="button" data-critique>Найти первую ошибку</button></div>'+
      '<div class="critique" hidden><h3>Где впервые ошибся ученик?</h3><div data-lines></div><p role="status"></p></div>'+
      '<div class="review" hidden><h3>Проверь свою запись</h3><p>Сравни с решением на бумаге или в поле. Можно доказать иначе и в другом порядке.</p>'+
      task.checks.map(item=>'<label><input type="checkbox">'+item+'</label>').join('')+
      '<p role="status"></p><button type="button" data-sample>Показать один способ</button></div>'+
      '<div class="sample" hidden></div>'+
      '<div class="begin" hidden data-next>'+(next?'<a href="'+next.hash+'">Новый чертёж →</a>':'')+
        '<a href="'+task.onward[0]+'">'+task.onward[1]+'</a></div></div></div>';
    const find=s=>pane.querySelector(s);
    const msg=find('.message'), field=find('.answer input'), aid=find('[data-aid]'), rubric=find('.review');
    let level=0, paired=false, assisted=false, corrected=false, achieved='';
    const status=(message,error=false)=>{
      msg.textContent=message;
      msg.toggleAttribute('data-error',error);
    };
    const reveal=element=>{
      element.hidden=false;
      element.scrollIntoView({block:'nearest'});
    };
    const caption=find('figcaption'), initialCaption=caption.textContent;
    const clear=find('[data-clear]'), pair=find('.pair');
    function draw() {
      find('svg').outerHTML=picture(task,level,paired);
      if (!level) caption.textContent=initialCaption;
      else if (task.captions) caption.textContent=task.captions[Math.min(level,task.captions.length)-1];
      else caption.textContent=level===1
        ? (index===1?'Отмечен общий угол.':'Одной дугой отмечена первая пара углов. Объясни их равенство.')
        : 'Две дуги отмечают вторую пару углов. Объясни их равенство.';
    }
    if (pair) {
      const buttons=pair.querySelectorAll('[data-choice]');
      buttons.forEach(button=>button.onclick=()=>{
        const key=button.dataset.choice, correct=key===task.match[1];
        buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
        find('.pair [role=status]').textContent=(correct?'Верно. ':'Проверь пару. ')+task.match[2][key];
        paired=correct;
        draw();
      });
    }
    clear.onclick=()=>{
      level=0;
      paired=false;
      find('.hint').hidden=clear.hidden=true;
      if (pair) {
        pair.hidden=true;
        pair.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed','false'));
        find('.pair [role=status]').textContent='';
      }
      draw();
      aid.textContent='Нужен первый шаг';
      aid.focus({preventScroll:true});
    };
    aid.onclick=()=>{
      assisted=true;
      level=level%task.hints.length+1;
      draw();
      const hint=find('.hint');
      hint.innerHTML='<strong>Шаг '+level+' из '+task.hints.length+'</strong><p>'+task.hints[level-1]+'</p>';
      reveal(hint);
      clear.hidden=false;
      if (pair) pair.hidden=false;
      aid.textContent=level<task.hints.length ? 'Следующий шаг' : 'К первому шагу';
    };
    field.oninput=()=>{
      status('');
      if (find('.sample').hidden) find('[data-next]').hidden=true;
    };
    find('textarea').oninput=()=>{
      rubric.querySelectorAll('input').forEach(box=>{box.checked=false;});
      find('.review p[role]').textContent='';
    };
    find('form').onsubmit=e=>{
      e.preventDefault();
      const value=read(task.degrees ? field.value.trim().replace(/°$/,'') : field.value);
      if (!value) {
        status('Запиши '+measure+(task.degrees?' в градусах.':' без единиц.')+
          ' Подойдёт число, десятичная или обычная дробь с ненулевым знаменателем.',true);
        return;
      }
      reveal(find('[data-tools]'));
      recordAttempt(false,value.equals(task.answer));
      if (value.equals(task.answer)) {
        const repeat=!!achieved;
        if (!achieved) achieved=assisted?'после помощи':corrected?'после исправления':'с первой попытки без подсказки';
        status((task.degrees?'Угол найден верно':'Длина верна')+(repeat?'. Первый верный ответ получен ':' ')+achieved+
          '. Обоснование проверь отдельно. Автоматически проверяется только число.');
        reveal(find('[data-next]'));
      } else {
        corrected=true;
        const match=task.errors.find(([n])=>value.n*100n===BigInt(Math.round(n*100))*value.q);
        const outside=task.degrees && (value.n<=0n || value.n>=180n*value.q);
        const feedback=outside?'Внутренний угол выпуклого четырёхугольника больше 0° и меньше 180°. Проверь вычисления.':
          value.n<=0n?'Длина отрезка должна быть положительной. Проверь порядок вычитания.':match?.[1] || task.other;
        status(feedback,true);
        find('[data-next]').hidden=true;
      }
      msg.scrollIntoView({block:'nearest'});
    };
    find('[data-critique]').onclick=e=>{
      assisted=true;
      e.currentTarget.hidden=true;
      task.critique.forEach((line,i)=>{
        const btn=document.createElement('button');
        btn.textContent=(i+1)+'. '+line;
        btn.setAttribute('aria-pressed','false');
        btn.onclick=()=>{
          pane.querySelectorAll('[data-lines] button').forEach(el=>el.setAttribute('aria-pressed',String(el===btn)));
          recordAttempt(true,i===task.fault);
          find('.critique p').textContent=(i===task.fault?'Да, первый неверный шаг здесь. ':'')+task.why[i];
        };
        find('[data-lines]').append(btn);
      });
      reveal(find('.critique'));
      find('.critique button').focus({preventScroll:true});
    };
    find('[data-review]').onclick=e=>{
      assisted=true;
      e.currentTarget.hidden=true;
      reveal(rubric);
      find('.review input').focus({preventScroll:true});
    };
    rubric.onchange=()=>{
      const count=rubric.querySelectorAll('input:checked').length;
      find('.review p[role]').textContent=count===task.checks.length?'Ты отметил все пункты самопроверки. Обсуди с учителем, достаточно ли обоснован каждый шаг.':
        'Самопроверка · '+count+' из '+task.checks.length+'. Дополни обоснование.';
    };
    find('[data-sample]').onclick=e=>{
      assisted=true;
      e.currentTarget.hidden=true;
      const sample=find('.sample');
      sample.innerHTML='<h3>Один из способов</h3><ol>'+task.proof.map(s=>'<li>'+s+'</li>').join('')+'</ol>'+
        '<p>Какой переход в твоём решении требовал объяснения?</p>';
      reveal(sample);
      reveal(find('[data-next]'));
      sample.tabIndex=-1;
      sample.focus({preventScroll:true});
    };
    return pane;
  }
  // Print only the chosen series of three givens and clean diagrams. The
  // sheet has no script, remote resources or content from the working DOM.
  const menu=root.getRootNode();
  const teacher=menu.querySelector('.for-teacher');
  function sheetFor(selector,series,title,filename) {
    const paper=menu.querySelector(selector);
    if (!paper || paper.querySelector('a') || !teacher.open) return;
    const rows=series.map((t,i)=>'<section><div><h2>'+(i+1)+'. '+t.title+'</h2><p>'+t.given+
      '</p><p><strong>'+t.ask+'</strong></p></div>'+picture(t,0)+'<div class="lines"></div></section>').join('');
    const sheet='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
      '<title>'+title+' · Планиметрия · MathExam</title><style>'+
      '@page{size:A4;margin:12mm}*{box-sizing:border-box}body{max-width:185mm;margin:0 auto;padding:10px;color:#162d35;font:11pt/1.35 Arial,sans-serif}'+
      'header,footer{display:flex;gap:10px;flex-wrap:wrap;justify-content:space-between}h1{margin:4mm 0;font-size:17pt}h2{margin:0;font-size:13pt}p{margin:1.5mm 0}'+
      'section{display:grid;grid-template-columns:1fr 61mm;gap:1mm 4mm;border-top:1pt solid;padding:4mm 0;break-inside:avoid}svg{width:100%;height:44mm;align-self:center}'+
      '.lines{grid-column:1/-1;height:21mm;border-block:1px solid #a8b6b5;display:grid}.lines:before,.lines:after{content:"";height:7mm;border-bottom:1px solid #a8b6b5}'+
      '.lines{grid-template-rows:7mm 7mm}footer{font-size:10pt}@media screen and (max-width:580px){section{display:block}svg{margin:6px 0}}@media print{body{padding:0}}'+
      '</style><body><header><strong>MathExam · Планиметрия</strong><span>Имя ____________________ &nbsp; Дата __________</span></header>'+
      '<h1>'+title+'. Обоснуй решение</h1>'+rows+'<footer><span>Проверь, что каждый вывод следует из условия или доказан.</span><span>mathexam.space</span></footer></body></html>';
    const link=document.createElement('a');
    link.textContent='Скачать лист с тремя задачами · HTML';
    link.setAttribute('aria-label',link.textContent+' · '+title);
    link.download=filename;
    link.href=URL.createObjectURL(new Blob([sheet],{type:'text/html;charset=utf-8'}));
    paper.replaceChildren(link);
  }
  function prepareSheet() {
    sheetFor('.paper',problems,'Подобие и площади','mathexam-planimetry.html');
    sheetFor('.paper-equal',congruence,'Равенство треугольников','mathexam-triangles-7.html');
  }
  if (teacher) {
    teacher.addEventListener('toggle',prepareSheet);
    prepareSheet();
  }
  const drafts=new Map();
  function show() {
    const series=congruence.some(t=>t.hash===location.hash) ? congruence : problems;
    const step=series.findIndex(t=>t.hash===location.hash);
    if (step<0) return;
    const task=series[step], index=step+(series===congruence?problems.length:0);
    if (!drafts.has(task)) drafts.set(task,exercise(task,index,series,step));
    const pane=drafts.get(task);
    root.replaceChildren(pane);
    pane.querySelector('h2').focus({preventScroll:true});
    pane.scrollIntoView({block:'start'});
  }
  root.addEventListener('select-task',show);
  show();
})();
