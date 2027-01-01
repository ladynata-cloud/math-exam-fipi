import {fmt} from './catalog.mjs';

const gold = '#ffcf69', mint = '#78eed3', soft = '#b0d6cd', chalk = '#fff9e7', pink = '#ffae99';
const line = (a,b,x,y,c=soft,w=1,dash='') =>
  `<line x1="${a}" y1="${b}" x2="${x}" y2="${y}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}"/>`;
const text = (x,y,s,c=chalk,size=13) =>
  `<text text-anchor="middle" x="${x}" y="${y}" style="color:${c};font-size:${size}px">${s}</text>`;
const dot = (x,y,r,c=mint) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const rect = (x,y,w,h,c=mint) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}"/>`;
const path = (d,c=soft,fill='none',width=1.8) =>
  `<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${width}" stroke-linejoin="round"/>`;
const row = (n, fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
const response = (label, picture, readout) => ({
  svg:`<svg role="img" aria-label="${label}" viewBox="0 0 326 148" xmlns="http://www.w3.org/2000/svg">${picture}</svg>`, readout
});

// Each control starts at the selected amount or the model corresponding to it.
export function labControls(pos,{bet:b}) {
  const index = list => Math.max(0,list.indexOf(b));
  const ranges = {
    1:['Сколько сырков положить в корзину?', 4,8,b ?? 7],
    4:['Какой знак оставит квадрат?',0,1,Number(b === '31' || b === '1')],
    5:['Сколько билетов без логарифмов?',0,25, b === '0,28' ? 7 : b === '0,7' ? 17 : 18],
    7:['Измените наклон золотой прямой',-10,24,Math.round(Number((b || '−0,7').replace('−','-').replace(',','.'))*10)],
    9:['Сдвиньте вершину по горизонтали',0,6,6],
    11:['Во сколько раз увеличить диаметр?',1,3,b === '12' ? 2 : 1],
    12:['Раздвиньте копии верхнего треугольника',0,100,b === '9' ? 100 : 0],
    13:['Выберите отрезок для боковой площади',0,2,index(['12','15','20'])],
    14:['На сколько разрядов сдвинуть обе запятые?',0,2,b === '41,8' ? 2 : b === '5,8' ? 1 : 0],
    15:['Сколько литров было до дождя?',100,200,b ?? 150],
    16:['Измените показатель перед логарифмом',0,3,b === '6' ? 0 : 1],
    17:['Подставьте число вместо x',-8,8,b?.replace('−','-') ?? -3],
    18:['Сдвигайте точку a между −1 и 0',-9,-1,b === 'a³' ? -8 : -5],
    20:['С какой средней скоростью поедем?',10,25,b ?? 20],
    21:['Сколько линий распила на палке?',5,12,b ? Number(b)-1 : 11]
  };
  const [label,min,max,start] = ranges[pos];
  return {label,min,max,start:Number(start)};
}

function remainderPacker(pos,n,preview) {
  if (pos === 1) {
    const budget = 275, price = 40, cost = n*price, left = budget-cost;
    const basket = row(8,i => {
      const x = 20+36*i;
      const color = preview || i >= n ? '#ffffff22' : (i+1)*price <= budget ? mint : pink;
      return rect(x,25,31,46,color) + path(`M${x+5} 32h21m-21 31h21`,soft,'none',1) +
        dot(x+15,48,7,preview || i >= n ? soft : '#184840');
    });
    const money = preview ? text(163,109,'275 ₽    /    40 ₽ за штуку',gold,18) :
      rect(20,89,288,12,'#ffffff18') + rect(20,89,cost*.9,12,left<0?pink:mint) +
      line(267.5,81,267.5,111,gold,3) + text(267,129,'275 ₽',gold) + text(73,129,cost+' ₽');
    return response('Корзина и ограничение бюджета',basket+money,
      n+' × 40 = '+cost+' ₽. '+(left < 0 ? 'Не хватает '+(-left)+' ₽.' :
        'Останется '+left+' ₽. '+(left < price ? 'Ещё один сырок не купить.' : 'Хватит ещё хотя бы на один.')));
  }
  const cuts = preview ? 0 : n;
  const stick = rect(18,57,290,33,'#f5cd8e') + row(cuts,i => {
    const x = 18+290*(i+1)/(cuts+1);
    return line(x,49,x,97,'#143839',5)+line(x,49,x,97,i<6?pink:'#49c2fb',2.5);
  });
  return response('Палка с разными метками распила',stick + text(87,29,'7 кусков',pink,16) +
    text(240,29,'5 кусков','#86d4ff',16) + text(163,127,preview?'Все метки разные':'Линий — '+n+' · Кусков — '+(n+1)),
    'Красных линий 7 − 1 = 6, синих 5 − 1 = 4. Сейчас линий '+n+'. Каждый новый распил добавляет один кусок.');
}

function dualBaseBar(pos,n,preview) {
  if (pos === 5) {
    const tickets = row(25,i=>{
      const x = 16+23*(i%5), y = 10+26*Math.floor(i/5);
      return rect(x,y,19,21,i<7?gold:preview?'#ffffff20':i<7+n?mint:'#ffffff20') +
        line(x+4,y+6,x+15,y+6,'#235557',1.5);
    });
    return response('25 билетов, золотым отмечены 7 с логарифмами',tickets+text(225,45,'Всего 25 билетов')+
      text(225,71,'7 с логарифмами',gold)+text(225,104,preview?'Сколько без них?':n+' из 25 → '+fmt(n/25),mint,16),
      'Выбрано билетов — '+n+'. Вместе с семью получается '+(7+n)+'. '+(n>18?'Билетов только 25.':n<18?'Остались неучтённые билеты.':'Все билеты учтены.'));
  }
  if (pos === 14) {
    const scale = 10**n;
    const digits = (s,y) => row(s.length,i => text(70+i*46,y,s[i],chalk,23));
    const place = 93+46*(preview?0:n);
    const grid = row(5,i=>line(47+i*46,14,47+i*46,114,'#ffffff30'));
    return response('Разрядная сетка делимого и делителя',grid+digits('3200',49)+digits('0080',99)+
      text(29,81,':',gold,22)+text(place,50,',',gold,29)+text(place,100,',',gold,29)+
      text(279,46,'× '+scale,mint)+text(279,96,'× '+scale,mint)+text(163,134,'Одно частное'),
      fmt(3.2*scale)+' : '+fmt(.08*scale)+' = 40. При умножении обоих чисел на '+scale+' частное сохраняется. Теперь прибавьте 1,8.');
  }
  const after = n*1.25, dx = after-200;
  const before = preview ? 160 : n;
  const visual = rect(16,39,294,14,'#ffffff18') + rect(16,39,before*1.17,14,mint) +
    rect(16,84,before*1.17,14,mint) + rect(16+before*1.17,84,before*.25*1.17,14,gold) +
    line(250,29,250,108,chalk,2,'4 3') + text(250,129,'200 л') + text(69,26,preview?'Было 100%':n+' л',mint) +
    text(70,76,preview?'После дождя':fmt(after)+' л')+text(16+before*1.125*1.17,76,'+25%',gold);
  return response('Уровень воды до и после ливня. Отметка 200 литров',visual,
    n+' + '+fmt(n/4)+' = '+fmt(after)+' л. '+(dx === 0 ? 'Точно до отметки.' : (dx<0?'Не хватает ':'Лишние ')+fmt(Math.abs(dx))+' л.'));
}

function scaleFoldBox(pos,n,preview,k) {
  if (pos === 9) {
    const x = 62+(preview?6:n)*33;
    const grid = row(8,i=>line(29+i*33,14,29+i*33,113,'#ffffff30'))+
      row(4,i=>line(29,14+i*33,260,14+i*33,'#ffffff30'));
    const triangle = path(`M62 113H194L${x} 14Z`,mint,'#77efcd26',2.4);
    const altitude = preview ? '' : line(x,14,x,113,gold,2,'5 3') + line(194,113,Math.max(194,x),113,gold,1,'4 3')+
      path(`M${x} 105h${n===0?8:-8}v8`,gold)+text(x+(n===0?15:-15),65,'3',gold);
    return response('Основание в четыре клетки. Вершина на три клетки выше',grid+triangle+altitude+text(128,134,'4 клетки'),
      'Сдвиг от левого конца — '+n+'. Высота всегда 3. Два треугольника займут 4 × 3 = 12 клеток. Один — вдвое меньше.');
  }
  if (pos === 11) {
    const d = preview ? 2 : n, h = 96/(d*d), wide = 37*d;
    function glass(center,w,depth) {
      const y = 120-depth;
      return rect(center-w/2,y,w,depth,'#6fe6d66b')+
        path(`M${center-w/2} 14v106h${w}V14`,soft)+
        (depth ? line(center-w/2,y,center+w/2,y,mint,3) : '');
    }
    return response('Сечения сосудов. В обоих один и тот же объём воды',glass(44,37,96)+glass(240,wide,preview?0:h)+
      text(109,66,'48 см',mint)+text(44,139,'d')+text(240,139,d===1?'d':d+'d')+
      (preview?text(240,71,'?',gold,23):row(d*d,i=>dot(103+(i%d)*17,84+Math.floor(i/d)*17,7,gold))),
      d===1?'Диаметры равны. Высота воды в обоих цилиндрах 48 см. Удвойте диаметр справа.':
        'Диаметр в '+d+' раза больше. Площадь дна выросла в '+(d*d)+(d===2?' раза.':' раз.')+' Высота '+(d===3?'5⅓':fmt(48/d/d))+' см, объём тот же.');
  }
  const f = preview ? 0 : n/100;
  const parts = row(k,r=>row(r+1,i=>{
    const x = (2*i-r)*108/k*f, y = r*114/k*f;
    const tile = (a,c) => `<g transform="translate(${163+x},${12+y}) rotate(${a} 0 ${114/k})">`+
      path(`M0 0L${108/k} ${114/k}h-${216/k}Z`,'#103936',c,2)+'</g>';
    return (r<k-1 && !preview?tile(180*f,'#f6b06a'):'')+tile(0,r?'#78e3cd':gold);
  }));
  return response('Равные треугольники внутри большого треугольника',
    path('M163 12L271 126H55Z',soft)+parts+text(49,140,'A')+text(277,140,'B')+text(181,17,'C')+
    text(163-108/k-14,12+114/k-4,'D')+text(163+108/k+14,12+114/k-4,'E') +
    (preview ? '' : text(47,29,'k = '+k,mint,15)),
    n<100?'Раздвиньте копии до краёв. Сколько их поместится по основанию и сколько всего?':
      'Равных частей — '+(k*k)+'. Площадь верхней 36 : '+(k*k)+' = '+36/(k*k)+'. Остальные образуют трапецию.');
}

function tangentLens(n,preview) {
  // At x=0 the curve has y=-0.7 and slope 0.7. A screen unit is 30 px on both axes.
  const y = (x,m=0.7) => 94-x*m;
  const axes = line(12,73,313,73,soft)+line(77,8,77,138,soft)+text(308,65,'x')+text(65,17,'y');
  const curve = path('M30 115 C85 100 100 136 160 94 S240 5 306 26',mint,'none',3);
  const lens = preview ? '' : line(131,y(-29,n/10),192,y(32,n/10),gold,3)+
    line(160,73,160,94,pink,2,'3 2')+text(251,119,'Уклон '+fmt(n/10),gold);
  return response('Точка Г ниже горизонтальной оси на восходящем участке',axes+curve+lens+dot(160,94,5)+text(151,115,'Г'),
    'Наклон '+fmt(n/10)+'. '+(n===7?'Золотая прямая касается графика в Г.':n<=0?'График растёт, а прямая '+(n===0?'горизонтальна.':'убывает.'):
      'Золотая прямая '+(n<7?'положе':'круче')+' касательной. Переместите её до совпадения вблизи Г.'));
}

function kimSheetScanner(pos,n,preview) {
  if (pos === 4) {
    const square = n ? '(−4) × (−4)' : '−(4 × 4)';
    return response('Квадрат числа и произведение двух отрицательных чисел',
      text(163,35,'m² − 3k',chalk,21)+line(44,52,282,52)+
      text(86,87,preview?'m = −4':square,gold,19)+text(243,87,preview?'k = −5':'+ (−3) × (−5)',mint,18)+
      text(163,124,preview?'Что входит в квадрат?':n?'16 + 15 = 31':'−16 + 15 = −1'),
      n?'В квадрат возводится всё число −4. Оба минуса входят в произведение.':'Здесь минус остался снаружи. Измените положение скобок, чтобы в квадрат попало само m.');
  }
  if (pos === 13) {
    const segments = [[66,112,66,16],[66,16,138,112],[66,112,138,112]];
    const diagram = '<ellipse cx="66" cy="112" rx="72" ry="15" stroke="#b0d6cd" fill="#61e4cf1a"/>'+
      path('M-6 112L66 16L138 112H66V16',soft)+path('M66 104h8v8',chalk)+
      (preview?'':line(...segments[n],gold,4))+text(45,71,'4')+text(107,141,'3')+text(125,62,'ℓ',mint,18);
    return response('Конус. Высота и радиус перпендикулярны, образующая наклонена',
      '<g transform="translate(19 0)">'+diagram+'</g>'+text(240,65,'Sбок = πr · ?',chalk,18)+
      text(240,97,preview?'Найдите отрезок':['h = 4','ℓ = 5','r = 3'][n],gold,16),
      ['Высота внутри конуса. Какой отрезок пойдёт по боковой поверхности?', 'Образующая — гипотенуза. Её длина √(3² + 4²) = 5.','Радиус лежит в основании. Как дойти от его конца до вершины?'][n]);
  }
  return response('Произведение двух степеней одного основания',
    text(99,51,'5',chalk,30)+text(165,31,(preview?1:n)+' + log₅ 6',gold,18)+
    (preview ? text(163,101,'Что делать с суммой?',mint,17) :
      text(82,103,'5'+['⁰','¹','²','³'][n],gold,22)+text(126,103,'×',chalk,21)+text(163,103,'5',mint,22)+
      text(193,87,'log₅ 6',mint)+text(256,103,'= '+(5**n*6),chalk,20)),
    'Первый множитель равен '+5**n+'. Второй всегда равен 6 по определению логарифма.');
}

function axisMagnifier(pos,n,preview) {
  if (pos === 17) {
    const rad = 2*n+15;
    return response('Сравнение правой части уравнения с неотрицательным корнем',
      text(163,35,'√(2x + 15) = x',chalk,22)+line(19,95,307,95,soft,1.5)+line(163,95,307,95,mint,4)+
      text(163,118,'0')+text(32,118,'−8')+text(304,118,'8')+(preview?'':dot(163+n*17,95,6,gold)+text(163+n*17,78,fmt(n),gold,18)),
      rad<0?'Под корнем '+rad+'. На числовой прямой нет действительного корня из отрицательного числа.':
        'Слева √'+rad+(Number.isInteger(Math.sqrt(rad))?' = ':' ≈ ')+fmt(Math.sqrt(rad))+', справа '+fmt(n)+'. '+
        (n===5?'Обе части равны.':n<0?'Знаки различны.':'Числа различаются.'));
  }
  const a = n/10;
  // A common scale keeps order even at a=-0.1. Vertical lanes avoid overlapping labels.
  const start = Math.min(1/a,-1.3), px = x => 55+(x-start)/(1-start)*242;
  const points = [[1/a,'1/a'],[a,'a'],[a**3,'a³'],[a*a,'a²']];
  const chart = preview ? line(35,77,290,77)+dot(110,77,6,gold)+text(110,59,'a',gold,18)+
    text(35,100,'−1')+text(290,100,'0')+line(35,70,35,84)+line(290,70,290,84) :
    line(px(0),7,px(0),119,soft,1,'4 3') + text(px(0),138,'0') +
    points.map(([value,name],i)=>{
      const y = 18+29*i;
      return line(54,y,304,y,'#ffffff2b')+text(23,y+4,name)+dot(px(value),y,5,i===1?gold:mint);
    }).join('');
  return response('Положение чисел на общей шкале',chart,
    points.map(([value,name])=>name+' = '+fmt(value)).join(' · ')+'. Сравните, какое число остаётся левее −1.');
}

function timelineTracks(n,preview) {
  const strip = (x,y,w,c,t) => rect(x,y,w,14,c)+text(x+w/2,y-8,t,c);
  const graph = strip(18,37,144,mint,'30 км') + strip(164,37,144,gold,'30 км') +
    (preview ? text(90,83,'10 км/ч',mint,17)+text(236,83,'30 км/ч',gold,17)+text(163,123,'Как долго ехали?') :
      strip(18,88,216,mint,'3 ч')+strip(236,88,72,gold,'1 ч')+text(163,131,n+' км/ч × 4 ч = '+(n*4)+' км',chalk,17));
  return response('Одинаковые пути с разными скоростями',graph,
    'На весь путь ушло четыре часа. При '+n+' км/ч получится '+(4*n)+' км. '+(n===15?'Это ровно 60 км.':'Сравните с 60 км.'));
}

export function visual(pos, state, preview = false) {
  const value = preview ? labControls(pos,{bet:null}).start : state.value;
  if ([1,21].includes(pos)) return remainderPacker(pos,value,preview);
  if ([5,14,15].includes(pos)) return dualBaseBar(pos,value,preview);
  if ([9,11,12].includes(pos)) return scaleFoldBox(pos,value,preview,state.k);
  if (pos === 7) return tangentLens(value,preview);
  if ([4,13,16].includes(pos)) return kimSheetScanner(pos,value,preview);
  if ([17,18].includes(pos)) return axisMagnifier(pos,value,preview);
  return timelineTracks(value,preview);
}
