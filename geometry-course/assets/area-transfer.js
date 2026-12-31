/* Independent practice for chapter VII. This component never awards course credit. */
(function () {
  'use strict';

  const style = `
.atx-root{container-type:inline-size;margin:1.35rem 0 0;padding-top:1rem;border-top:1px solid #c0d2cb;line-height:1.46;color:#102f3d;font-size:16px}
.atx-root *{box-sizing:border-box;min-width:0}
.atx-root [hidden],.atx-root p:empty{display:none}
.atx-root p{margin:0}
.atx-top,.atx-tabs,.atx-controls,.atx-root .atx-entry{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.atx-top{justify-content:space-between;margin-bottom:12px}
.atx-root .atx-kicker{font-size:14px;font-weight:700;color:#076b61}
.atx-root button{padding:8px 12px;color:#102f3d;background:#fff;border:1px solid #98afa8;border-radius:11px;font-size:15px;font-weight:650;min-height:44px;cursor:pointer}
.atx-root button:hover{border-color:#076b61;background:#e4f2ee}
.atx-root button:focus-visible,.atx-root input:focus-visible{outline:3px solid #be500f;outline-offset:3px}
.atx-root .atx-tabs{padding:3px;background:#e5efeb;border-radius:13px;gap:3px}
.atx-root .atx-tabs button{border:0;background:transparent;min-height:44px}
.atx-root .atx-tabs [aria-pressed=true]{color:#fff;background:#102f3d}
.atx-grid{display:grid;align-items:start;gap:12px}
.atx-art{margin:0;background:#f8f6ed;border-radius:15px;overflow:hidden}
.atx-art svg{display:block;width:100%;height:auto;max-width:385px;margin:auto}
.atx-art text{fill:#102f3d;font:600 16px system-ui,sans-serif}
.atx-art .atx-unknown{fill:#9d3910;font-size:20px;font-weight:800}
.atx-root .atx-title{margin:0;font-size:1.27rem;line-height:1.2}
.atx-form{display:grid;gap:10px;margin:0}
.atx-root .atx-entry{display:flex;font-size:16px;font-weight:650}
.atx-root .atx-input{width:7.5rem;max-width:55%;font-size:18px;margin:0;background:#fff;padding:6px 9px;border:1px solid #7c9994;border-radius:9px;min-height:44px}
.atx-root .atx-check{color:#fff;background:#076b61;border:1px solid #076b61}
.atx-root .atx-check:hover{background:#07564d}
.atx-root .atx-feedback,.atx-root .atx-help{padding:10px 12px;border-radius:9px;background:#fff0d0;border-left:4px solid #ff925e}
.atx-root .atx-feedback[data-atx-status=right]{background:#e2f4ee;border-color:#076b61}
.atx-root .atx-help{background:#f8f6ed;border-color:#ffdf91}
.atx-root .atx-note,.atx-root .atx-when{font-size:14px;color:#405c63}
.atx-root .atx-note{margin-top:8px}
.atx-root .atx-when{margin-bottom:10px}
.atx-root .atx-again{justify-self:start}
@container (min-width:620px){.atx-grid{grid-template-columns: minmax(0,1fr) minmax(0,1.18fr);gap:20px}.atx-art{position:sticky;top:8px}}
@container (max-width:355px){.atx-root .atx-controls button,.atx-root .atx-tabs button{padding:8px;font-size:14px}.atx-root .atx-tabs{width:100%}.atx-root .atx-tabs button{flex:1 1 auto}}
`;

  // Coordinates use one scale in both axes. Labels and right-angle marks stay
  // legible even when the frame is only 270 px wide.
  const path = (d, fill = 'none', extra = '') =>
    `<path d="${d}" fill="${fill}" stroke="#102f3d" stroke-width="2" stroke-linejoin="round" ${extra}/>`;
  const guide = d => path(d, 'none', 'stroke-dasharray="5 4"');
  const label = (x, y, value) =>
    `<text x="${x}" y="${y}" text-anchor="middle" ${value === '?' ? 'class="atx-unknown"' : ''}>${value}</text>`;
  const foot = (x, y, bottom, name = '') => guide(`M${x} ${y}V${bottom}`) +
    path(`M${x} ${bottom - 9}h9v9`) + (name ? label(x, bottom + 19, name) : '');
  const normal = (x, y, a, b, u, v) =>
    guide(`M${x} ${y}L${a} ${b}`) + path(`M${a-9*u} ${b+9*v}l${9*v} ${9*u}l${9*u} ${-9*v}`);

  function twoHeights() {
    // AD = 15, AB = 12, BH = 8. K is the orthogonal projection of D on AB.
    const u = Math.sqrt(80) / 12, v = 8 / 12;
    const bx = 24 + 120*u, kx = 24 + 150*u*u, ky = 130 - 150*u*v;
    return path(`M24 130L${bx} 50H${bx + 150}L174 130Z`, '#d4ebe4') +
      label(16, 145, 'A') + label(bx, 40, 'B') + label(bx+150, 40, 'C') + label(182, 146, 'D') +
      label(47, 86, '12') + label(99, 171, 'AD = 15') + foot(bx, 50, 130, 'H') + label(bx-14, 108, '8') +
      normal(174,130,kx,ky,u,v) + label(kx-17, ky+2, 'K') + label(164, 83, '?');
  }

  function parallelUnits(show) {
    return path('M28 140L78 28H270L220 140Z', '#d4ebe4') +
      foot(78, 28, 140) + label(62, 95, '?') +
      label(169, 86, show >= 2 ? '84 см²' : '0,84 дм²') + label(143, 166, show >= 2 ? '12 см' : '120 мм');
  }

  function median(show) {
    return path('M99 28L22 140H278Z', '#d4ebe4') + path('M99 28L22 140H150Z', '#ffdf91') +
      path('M86 134v12M214 134v12') + label(99, 21, 'A') + label(20, 162, 'B') +
      label(280, 162, 'C') + label(150, 162, 'M') + label(80, 119, '?') +
      (show ? foot(99, 28, 140, 'H') : '');
  }

  function commonAngle(show) {
    // One centimetre is 20 SVG units. sin(A) = 2·45 / (12·10) = 3/4.
    const u = Math.sqrt(7)/4, cx = 25+200*u, ex = 25+120*u;
    const fx = 25+240*u*u, fy = 177-240*u*0.75;
    return path(`M25 177L${cx} 27L265 177Z`, '#d4ebe4') +
      path(`M25 177L${ex} 87L185 177Z`, '#ffdf91') +
      path(`M56 177A31 31 0 0 0 ${25+31*u} 153.75`) +
      (show ? guide(`M${ex} 87L265 177`) : '') +
      (show === 1 ? foot(ex,87,177,'H') : '') +
      (show === 2 ? normal(265,177,fx,fy,u,0.75) + label(fx-15,fy,'F') : '') +
      label(16, 195, 'A') + label(274, 195, 'B') + label(cx, 21, 'C') +
      label(185, 196, 'D') + label(ex-15, 85, 'E') + label(49, 125,'?') +
      label(236, 30, 'AB = 12') + label(236, 53, 'AC = 10') + label(236, 76, 'AD = 8');
  }

  function trapezoid(second, show) {
    const x = second ? 24 : 20, h = second ? 108 : 120, bx = second ? 78 : 70, y = 31+h;
    return path(`M${x} ${y}L${bx} 31H${300-bx}L${300-x} ${y}Z`, '#d4ebe4') +
      foot(bx, 31, y) + label(150, 23, '8 см') + label(bx+17, 91, second ? '?' : '6') +
      label(173, 91, second ? (show >= 2 ? '66 см²' : '0,66 дм²') : '63 см²') +
      label(151, y+21, second ? (show >= 2 ? '14 см' : '140 мм') : '?');
  }

  const rectangle=(x,y,w,h,color='#d4ebe4')=>path(`M${x} ${y}h${w}v${h}h-${w}Z`,color)+
    path(`M${x} ${y+8}h8v-8M${x+w-8} ${y}v8h8M${x+w} ${y+h-8}h-8v8M${x+8} ${y+h}v-8h-8`);
  const lessons = {
    'area-basics': [
      {
        title:'Лист с вырезом',unit:'см²',
        text:'Из угла листа 10 × 6 см вырезали прямоугольник 3 × 2 см. Какую площадь имеет оставшаяся часть?',
        drawing:()=>path('M46 30H186V70H246V150H46Z','#d4ebe4')+
          path('M186 30H246V70H186Z','#ffdf91','stroke-dasharray="5 4"')+
          path('M46 38h8v-8M178 30v8h8M186 62h8v8M238 30v8h8M246 62h-8v8M246 78h-8v-8M246 142h-8v8M46 142h8v8')+
          label(146,173,'10 см')+label(24,96,'6')+label(216,21,'3')+label(263,55,'2')+label(135,105,'?'),
        answer:54,
        hints:['Мысленно верни жёлтую часть на место. Как найти площадь целого листа?','В прямоугольнике 10 × 6 вырез занимал 3 · 2 см². Вычти его площадь из площади листа.'],
        wrong:{60:'Это площадь целого листа. Сколько квадратных сантиметров забрали?',6:'Это площадь выреза. Ищем оставшуюся часть.',28:'Стороны у оставшейся фигуры образуют ступеньку. Разбей лист на два прямоугольника или верни вырез.'},
        explanation:'Площадь листа 10 · 6 = 60 см². Забрали 3 · 2 = 6 см². Осталось 60 − 6 = 54 см².'
      },
      {
        title:'Одна длина рамки',unit:'см²',
        text:'Из проволоки сделали рамку 12 × 4 см. Ту же проволоку согнули в квадрат. На сколько квадратных сантиметров выросла площадь внутри?',
        drawing:show=>rectangle(9,75,156,52)+rectangle(183,49,104,104,'#ffdf91')+
          label(84,64,'12 см')+label(86,107,'4 см')+label(235,37,show===2?'8 см':'сторона')+label(235,107,'квадрат'),
        answer:16,
        hints:['При сгибании сохранился периметр. Найди длину всей проволоки и раздели на четыре.','Сторона квадрата равна 8 см. Сравни 8² и 12 · 4. Нужна разность площадей.'],
        wrong:{0:'Длина границы прежняя. Сравни площади двух фигур по отдельности.',32:'Это длина проволоки в сантиметрах. На какие четыре части она делится?',64:'Это площадь квадрата. На сколько она больше прежней?'},
        explanation:'Периметр 2 · (12 + 4) = 32 см. Квадрат со стороной 8 см занимает 64 см². Прирост равен 64 − 48 = 16 см².'
      }
    ],
    pythagoras: [
      {
        title:'Рамка по диагонали',unit:'см²',
        text:'В прямоугольнике диагональ равна 13 см, одна сторона равна 5 см. Найди площадь прямоугольника.',
        drawing:()=>rectangle(36,46,228,95)+path('M36 141L264 46')+label(147,76,'13')+label(20,99,'5')+label(150,166,'S = ? см²'),
        answer:60,
        hints:['Диагональ делит рамку на два равных прямоугольных треугольника. Найди гипотенузу на чертеже.','Квадрат неизвестной стороны равен 13² − 5². Извлеки корень, затем умножь длины сторон.'],
        wrong:{65:'13 см — диагональ. Она не перпендикулярна стороне 5 см.',12:'Это длина второй стороны. Какая формула даёт площадь?',30:'Столько занимает один треугольник. Сколько их в прямоугольнике?'},
        explanation:'Вторая сторона равна √(169 − 25) = 12 см. Площадь равна 12 · 5 = 60 см².'
      },
      {
        title:'Без отметки угла',
        text:'Стороны треугольника равны 9, 12 и 15 см. Найди высоту к самой длинной стороне. Сначала обоснуй, какой угол прямой.',
        drawing:show=>path('M48.75 144L121.65 46.8L251.25 144Z','#d4ebe4')+
          (show>=2?path('M115.65 54.8l8 6l6 -8'):'')+foot(121.65,46.8,144)+label(64,88,'9')+label(204,87,'12')+label(150,168,'15')+label(141,106,'?'),
        answer:7.2,
        hints:['Сравни 15² и 9² + 12². Что позволяет заключить обратная теорема Пифагора?','Запиши удвоенную площадь двумя способами. Произведение катетов равно 15 · h.'],
        wrong:{54:'Это площадь в см². Чтобы найти высоту, используй основание 15 см.', '3.6':'Сравни две формулы площади. Множитель ½ стоит в обеих и сокращается.',9:'Один катет служит высотой ко второму. Здесь основание — гипотенуза.'},
        explanation:'9² + 12² = 15². По обратной теореме угол между сторонами 9 и 12 см прямой. Тогда 15h = 9 · 12, откуда h = 7,2 см.'
      }
    ],
    heron: [
      {
        title:'Три замера',unit:'см²',
        text:'Для треугольной детали известны только длины краёв 13, 20 и 21 см. Какова площадь детали?',
        drawing:()=>path('M45 150L95 30L255 150Z','#d4ebe4')+label(52,88,'13')+label(193,82,'20')+label(150,173,'21')+label(124,111,'?'),
        answer:126,
        hints:['Для начала проверь, что 13 + 20 > 21. Как из суммы сторон получить полупериметр?','p = 27 см. Найди √(27 · 14 · 7 · 6). Разложи множители на простые и собери пары.'],
        wrong:{27:'Это полупериметр. Вычти из него каждую сторону по очереди.',54:'Ты сложил три длины. Для вычисления площади начни с половины суммы.',15876:'Это квадрат площади. Извлеки положительный квадратный корень.'},
        explanation:'13 + 20 > 21. При p = 27 см получаем S = √(27 · 14 · 7 · 6) = √15876 = 126 см².'
      },
      {
        title:'Высота снаружи',
        text:'У треугольника стороны 5, 5 и 8 см. Найди высоту к одной из сторон длиной 5 см.',
        drawing:()=>path('M87 142L197 142L56.2 36.4Z','#ffdf91')+
          guide('M56.2 142H87')+foot(56.2,36.4,142)+label(35,99,'?')+label(94,103,'5')+label(146,82,'8')+label(142,166,'5'),
        answer:4.8,
        hints:['Высота падает на продолжение стороны. Найди площадь по трём сторонам или начни с высоты к стороне 8 см.','p = 9 см. Площадь равна √(9 · 4 · 4 · 1) см². Теперь раздели удвоенную площадь на 5 см.'],
        wrong:{3:'Это высота к основанию 8 см. Выбери другое основание и сохрани площадь.',12:'Площадь найдена. Вспомни, как из S = 5h/2 получить h.', '2.4':'В формуле площади произведение делят на два. Каким действием вернуть произведение?'},
        explanation:'5 + 5 > 8. Площадь равна √(9 · 4 · 4 · 1) = 12 см². Высота к стороне 5 см равна 2 · 12 : 5 = 4,8 см.'
      }
    ],
    'area-parallelogram': [
      {
        title:'Одна площадь, две высоты', drawing:twoHeights,
        text:'В параллелограмме ABCD сторона AD равна 15 см, AB — 12 см. Высота BH к стороне AD равна 8 см. Чему равна высота DK к стороне AB?',
        answer:10,
        hints:['Вычисли площадь по стороне AD и высоте BH. Затем выбери основанием AB. Какая высота соответствует этому основанию?',
          'Та же площадь равна 12 · DK. Раздели площадь на длину AB.'],
        wrong:{8:'BH перпендикулярна AD. Найди на рисунке другую высоту, перпендикулярную AB.',
          120:'Это площадь в см². Раздели её на длину нового основания AB.',
          '6.4':'Проверь пару. Высота 8 см относится к стороне AD длиной 15 см. Найди их произведение.'},
        explanation:'15 · 8 = 120 см². При основании AB та же площадь равна 12 · DK, поэтому DK = 10 см.'
      },
      {
        title:'Высота в сантиметрах', drawing:parallelUnits,
        text:'Площадь параллелограмма равна 0,84 дм². Основание равно 120 мм. Найди высоту к этому основанию в сантиметрах.',
        answer:7,
        hints:['Переведи размеры в сантиметры. В одном дециметре 10 см. Сколько квадратных сантиметров в квадрате со стороной 10 см?',
          'В одном дм² сто см². Раздели 84 см² на основание длиной 12 см.'],
        wrong:{'0.7':'Проверь единицу результата. 120 мм — это 12 см. Для площади используй 1 дм² = 100 см².',
          70:'Если высота получилась в миллиметрах, переведи её в сантиметры.',
          84:'84 см² — это площадь. Вырази основание в сантиметрах и раздели площадь на него.'},
        explanation:'0,84 дм² = 84 см², 120 мм = 12 см. Высота равна 84 : 12 = 7 см.'
      }
    ],
    'area-triangle': [
      {
        title:'Что делит медиана?', drawing:median,
        text:'Площадь треугольника ABC равна 72 см². AM — медиана. Найди площадь треугольника ABM.',
        answer:36, unit:'см²',
        hints:['Сравни отрезки BM и MC. Проведи высоту из A к прямой BC. У каких двух треугольников она общая?',
          'Основания равны, высота одна. Раздели общую площадь 72 см² между двумя треугольниками поровну.'],
        wrong:{72:'Это площадь всего ABC. Сравни площадь жёлтой части с площадью соседнего треугольника AMC.',
          18:'Площадь 72 см² уже дана для треугольника. Сколько равновеликих частей получилось при проведении одной медианы?'},
        explanation:'BM = MC, а высота AH у обеих частей общая. Поэтому площадь ABM равна 72 : 2 = 36 см².'
      },
      {
        title:'Два треугольника с общим углом', drawing:commonAngle,
        text:'D лежит на AB, E — на AC. AB = 12 см, AC = 10 см, AD = 8 см. Площади ABC и ADE равны 45 см² и 18 см² соответственно. Найди AE.',
        answer:6,
        retry:'Проведи BE. Сначала сравни площади ADE и ABE по основаниям AD и AB.',
        hints:['Проведи BE. У треугольников ADE и ABE общая высота EH. Во сколько раз AB длиннее AD?',
          'Площадь ABE равна 18 · 12 : 8 = 27 см². Сравни ABE и ABC по основаниям AE и AC при общей высоте BF.'],
        wrong:{4:'У ADE и ABC меняются сразу две стороны при угле A. Проведи BE и сначала сравни треугольники с общей вершиной E.',
          27:'27 см² — площадь ABE. Сравни её с площадью ABC и найди такую же долю от AC.',
          8:'8 см — длина AD. Найди промежуточную площадь ABE, чтобы перейти к стороне AC.'},
        explanation:'При общей высоте из E получаем площадь ABE, равную 18 · 12 : 8 = 27 см². При общей высоте из B находим AE = 10 · 27 : 45 = 6 см.'
      }
    ],
    'area-trapezoid': [
      {
        title:'Второе основание', drawing:show => trapezoid(false,show),
        text:'У трапеции высота равна 6 см, одно основание — 8 см. Какова длина другого основания, если площадь равна 63 см²?',
        answer:13,
        hints:['Раздели площадь на высоту. Что получилось по формуле площади трапеции?',
          'Получилась полусумма оснований. Удвой её, затем вычти 8 см.'],
        wrong:{'10.5':'Деление площади на высоту даёт полусумму. Удвой её, чтобы найти сумму оснований.',
          21:'Это сумма оснований. Вычти известную длину 8 см.',
          '2.5':'Из 63 : 6 получилась полусумма. Прежде чем вычесть 8 см, восстанови сумму.'},
        explanation:'Сумма оснований равна 2 · 63 : 6 = 21 см. Второе основание равно 21 − 8 = 13 см.'
      },
      {
        title:'Три единицы в одном чертеже', drawing:show => trapezoid(true,show),
        text:'Основания трапеции равны 8 см и 140 мм, площадь равна 0,66 дм². Найди высоту в сантиметрах.',
        answer:6,
        hints:['Вырази оба основания в сантиметрах. Переведи площадь в см², помня, что 1 дм² = 10 см · 10 см.',
          'Найди полусумму 8 см и 14 см. Раздели 66 см² на эту полусумму.'],
        wrong:{3:'Деление на сумму оснований даёт половину высоты. Что получится, если разделить на полусумму?',
          '0.6':'Проверь перевод площади. В одном дм² сто см². Высоту нужно выразить в сантиметрах.',
          11:'11 см — полусумма оснований. Как из неё и площади найти высоту?'},
        explanation:'140 мм = 14 см, 0,66 дм² = 66 см². Полусумма равна 11 см, высота равна 66 : 11 = 6 см.'
      }
    ]
  };

  function parse(raw, unit) {
    const s = raw.trim().toLowerCase().replace('−','-').replace(',','.');
    if (!s) return 'Введи число в ' + unit + '.';
    const match = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(?:\s*\/\s*(\d+))?\s*((?:[сcмд][мm])(?:²|\^?2)?)?$/.exec(s);
    if (!match) return 'Запиши число в ' + unit + '. В десятичной дроби подойдёт запятая или точка.';
    if (match[3] && match[3].replace('c','с').replace('m','м').replace(/\^?2$/, '²') !== unit)
      return 'Проверь единицу измерения. Введи ' + (unit === 'см²' ? 'площадь в см².' : 'длину в см.');
    if (match[2] && +match[2] === 0) return 'На ноль делить нельзя. Проверь знаменатель.';
    return Number(match[1]) / Number(match[2] || 1);
  }

  const empty = () => ({draft:'', attempts:0, hints:0, visible:false, checked:false, done:0, repeated:false, first:''});
  const memory = new Map();
  function restore(key) {
    const pending = memory.get(key);
    let source, before = pending?.before, readable = false;
    try {
      before = localStorage.getItem(key);
      readable = true;
      if (pending && pending.before !== before) memory.delete(key);
      source = memory.get(key)?.value || JSON.parse(before);
    } catch (_) { source = memory.get(key)?.value; }
    const tasks = [0,1].map(index => {
      const row = source?.tasks?.[index];
      if (!row || typeof row.draft !== 'string' || row.draft.length > 16 ||
          !Number.isSafeInteger(row.attempts) || row.attempts < 0 ||
          ![0,1,2].includes(row.hints) || !Number.isSafeInteger(row.done) ||
          row.done < 0 || row.done > Date.now() || !['','solo','assisted','corrected'].includes(row.first) ||
          !['visible','checked','repeated'].every(name => typeof row[name] === 'boolean')) return empty();
      return {...row};
    });
    return {state:{active:source?.active === 1 ? 1 : 0, tasks},before,readable};
  }

  function mount(el, id, demo = false) {
    if (!Object.hasOwn(lessons,id)) return;
    const pair = lessons[id], key = 'mx-area-transfer-v1-' + id;
    const state = demo ? {active:0,tasks:pair.map(empty)} : restore(key).state;
    el.innerHTML = `<style>${style}</style>
      <section class="atx-root" aria-label="Применение в новой задаче">
        <div class="atx-top"><p class="atx-kicker">Проверь себя в новой задаче</p>
          <div class="atx-tabs" role="group" aria-label="Выбери задачу">
            <button type="button" data-atx-task="0">Сейчас</button>
            <button type="button" data-atx-task="1">Через 3 дня</button>
          </div>
        </div>
        <p class="atx-when"></p>
        <div class="atx-grid">
          <div class="atx-art"></div>
          <form class="atx-form">
            <h3 class="atx-title"></h3>
            <p class="atx-text"></p>
            <label class="atx-entry">Ответ
              <input class="atx-input" type="text" inputmode="decimal" maxlength="16" autocomplete="off" spellcheck="false">
              <span class="atx-unit"></span>
            </label>
            <div class="atx-controls">
              <button type="submit" class="atx-check">Проверить</button>
              <button type="button" class="atx-hint"></button>
            </div>
            <p class="atx-help" role="status"></p>
            <p class="atx-feedback" role="status"></p>
            <button type="button" hidden class="atx-again">Решить ещё раз</button>
          </form>
        </div>
        <p class="atx-note" role="status"></p>
      </section>`;
    const get = name => el.querySelector('.atx-'+name);
    const buttons = el.querySelectorAll('[data-atx-task]');
    const input = get('input'), feedback = get('feedback'), hint = get('hint');
    const snapshot = () => state.tasks.map(row => JSON.stringify(row));
    let seen = snapshot();
    function save({selectionOnly=false}={}) {
      if (demo) return;
      // Another tab may have changed either problem since this view opened.
      // Switching problems owns only the selection. Edits own one row.
      const {state:{tasks:current},before,readable} = restore(key);
      const index = state.active;
      if (!selectionOnly && seen[index] !== JSON.stringify(current[index])) {
        // A stale hint or keystroke must not erase a later checked attempt.
        const candidate = state.tasks[index].draft;
        state.tasks = current;
        seen = snapshot();
        get('note').textContent = 'В другой вкладке эта задача изменилась. Показана последняя запись.' +
          (candidate && candidate !== current[index].draft ? ' Твой ввод в этой вкладке «' + candidate + '».' : '');
        return false;
      }
      if (!selectionOnly) current[index] = state.tasks[index];
      state.tasks = current;
      seen = snapshot();
      try {
        if (!readable) throw Error('Storage is unreadable');
        localStorage.setItem(key,JSON.stringify(state));
        memory.delete(key);
      } catch (_) {
        memory.set(key,{before,value:JSON.parse(JSON.stringify(state))});
        get('note').textContent = 'Хранилище недоступно. После перезагрузки эта работа может исчезнуть.';
      }
    }

    function retry(row) {
      row.repeated = true;
      row.visible = row.checked = false;
      row.hints = 0;
      row.draft = '';
    }

    let previousDrawing;
    function show() {
      const index = state.active, task = pair[index], row = state.tasks[index];
      const unit = task.unit || 'см';
      const due = new Date(state.tasks[0].done);
      due.setDate(due.getDate()+3);
      due.setHours(0,0,0,0);
      const scheduled = !!state.tasks[0].done;
      const ready = scheduled && Date.now() >= due.getTime();
      const early = index === 1 && (!scheduled || row.done < due.getTime());
      // On the scheduled day, don't display the solution of an early trial.
      // Unfinished drafts and the history of the first solution stay intact.
      if (ready && early && row.done && row.checked && parse(row.draft,unit) === task.answer) {
        retry(row);
        if (save() === false) return show();
      }
      const value = row.checked ? parse(row.draft,unit) : null;
      const right = value === task.answer, help = row.visible && !right;
      const date = due.toLocaleDateString('ru-RU',{day:'numeric', month:'long'});
      get('when').textContent = index === 0
        ? !right || state.tasks[1].done >= due.getTime() ? '' : ready
          ? 'Пора открыть вторую задачу.' : 'Вернись ко второй задаче ' + date + ' или позже.'
        : ready ? (right ? '' : 'Пора проверить, как ты помнишь способ решения.')
        : scheduled ? 'Повтор запланирован на ' + date + '. Сейчас можно потренироваться заранее.'
        : 'Попробуй эту задачу через три дня после первой. Можно начать и сейчас.';
      buttons.forEach((b,i) => b.setAttribute('aria-pressed',String(i===index)));
      get('title').textContent = task.title;
      get('text').textContent = task.text;
      get('unit').textContent = unit;
      get('unit').hidden = /[мm](?:²|\^?2)?\s*$/i.test(row.draft) && typeof parse(row.draft,unit) === 'number';
      if (input.value !== row.draft) input.value = row.draft;
      const level = right ? 2 : help ? row.hints : 0;
      const drawing = [index,level,right].join('/');
      if (previousDrawing !== drawing) {
        previousDrawing = drawing;
        const height = task.drawing === commonAngle ? 210 : 186;
        const figure = task.drawing(level);
        get('art').innerHTML = `<svg role="img" aria-label="${task.title}. ${task.text}" viewBox="0 0 300 ${height}">${right ? figure.replace('?',String(task.answer).replace('.',',')) : figure}</svg>`;
      }
      hint.hidden = right;
      hint.textContent = !row.hints ? 'Подсказка' : !help ? 'Открыть подсказку' :
        row.hints < 2 ? 'Ещё подсказка' : 'Скрыть подсказку';
      get('help').textContent = help ? task.hints[row.hints-1] : '';
      get('again').hidden = !right;
      feedback.dataset.atxStatus = right ? 'right' : row.checked ? 'retry' : 'idle';
      if (!row.checked) feedback.textContent = '';
      else if (typeof value === 'string') feedback.textContent = value;
      else if (!right) feedback.textContent = task.wrong[value] || (value <= 0
        ? 'У фигуры есть и длина, и ширина. Искомая величина должна быть положительной.'
        : task.retry || (help ? 'Проверь вычисления по подсказке.' : task.hints[0]));
      else {
        const outcome = row.repeated ? (row.hints ? 'Повтор с подсказкой.' : 'Повтор знакомой задачи.') :
          row.first === 'assisted' ? 'С подсказкой.' : row.first === 'solo' ? 'С первой попытки без подсказок.' : 'После исправления.';
        feedback.textContent = 'Верно. ' + outcome + (early ? ' Досрочная проба.' : '') + ' ' + task.explanation;
      }
    }

    buttons.forEach((button,index) => button.onclick = () => {
      state.active = index;
      save({selectionOnly:true});
      show();
    });
    function edit() {
      const row = state.tasks[state.active], task = pair[state.active];
      if (row.done && row.checked && parse(row.draft,task.unit || 'см') === task.answer) retry(row);
      row.draft = input.value;
      row.checked = false;
      save();
      show();
    }
    input.oninput = edit;
    get('again').onclick = () => {
      input.value = '';
      edit();
      input.focus();
    };
    hint.onclick = () => {
      const row = state.tasks[state.active];
      if (row.hints && (!row.visible || row.hints === 2)) row.visible = !row.visible;
      else { row.hints++; row.visible = true; }
      save();
      show();
    };
    get('form').onsubmit = event => {
      event.preventDefault();
      const row = state.tasks[state.active], task = pair[state.active];
      if (row.checked && row.draft === input.value) return;
      row.draft = input.value;
      row.checked = true;
      const value = parse(row.draft,task.unit || 'см');
      if (typeof value === 'number') row.attempts++;
      if (value === task.answer) {
        if (!row.first) row.first = row.hints ? 'assisted' : row.attempts === 1 ? 'solo' : 'corrected';
        if (!row.done || state.active === 1) row.done = Date.now();
        row.visible = false;
      }
      save();
      show();
    };
    show();
  }

  window.AreaTransfer = Object.freeze({mount});
})();
