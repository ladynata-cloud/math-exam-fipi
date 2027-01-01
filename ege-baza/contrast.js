// One set of mathematical models for the course, projector and no-keyboard practice.
(function (host) {
  'use strict';

  const letters = 'АБВГДЕ';
  const fmt = n => n.toLocaleString('ru-RU', {maximumFractionDigits: 4}).replace('-', '−');
  const range = n => Array.from({length: n}, (_, i) => i);
  function shuffle(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // Each pair changes what stays fixed. Keep the correspondence hidden in both prompts.
  const variants = [
    [[4,12,6], [6,18,9], [4,20,10], [6,24,8]],
    [[60000,40000], [50000,70000], [80000,30000], [45000,90000]],
    [[3,6], [2,6], [4,8], [3,9]],
    [[240,25,160], [300,20,250], [160,25,320], [400,20,500]],
    [[16,3,24,12,36,18], [20,6,30,15,60,20], [15,6,18,8,32,16], [12,4,15,9,18,12]]
  ];
  function ratioPair(index, variant) {
    const [a,b,c,d,e,f] = variants[index][variant];
    const problem = (id, unit, answer, prompt, hint, traps) =>
      ({ id, unit, answer, prompt, hint, traps, parameters: variants[index][variant] });
    switch (index) {
      case 0: return [
        problem('pool', 'ч', a*b/c,
          `${a} одинаковых ${a === 4 ? 'насоса' : 'насосов'} наполняют бассейн за ${b} ч. За сколько часов его наполнят ${c} таких насосов?`,
          `Сколько часов один насос наполнял бы бассейн за все ${a}? Эту работу разделят ${c} насосов.`,
          { [b*c/a]: `Насосов стало больше. Почему на тот же бассейн уходит больше ${b} ч? Сравни ${c} · ${b*c/a} и ${a} · ${b}.`,
            [a*b]: `Столько часов работал бы один насос. Раздели работу между ${c} насосами.` }),
        problem('curb', 'м', b*c/a,
          `За ${a} ч бригада укладывает ${b} м бордюра. Сколько метров она уложит за ${c} ч при том же темпе?`,
          `Раздели ${b} м на ${a} ч. Сколько таких отрезков получится за ${c} ч?`,
          { [a*b/c]: `Бригада работает дольше. Может ли длина бордюра стать меньше ${b} м?` })
      ];
      case 1: {
        const net = b*87/100, wrong = net*113/100;
        return [
          problem('net', '₽', a*87/100,
            `Начислили ${fmt(a)} ₽. Сколько рублей выплатят после удержания налога 13%?`,
            `За 100% возьми ${fmt(a)} ₽. Сколько процентов останется после вычета 13%?`,
            { [a*13/100]: 'Это сумма налога. Вычти её из начисленной суммы.', [a*113/100]: 'Налог удержали. Проверь, уменьшилась ли сумма.' }),
          problem('gross', '₽', b,
            `После удержания налога 13% на карту пришло ${fmt(net)} ₽. Сколько рублей начислили до вычета налога?`,
            `Сумма ${fmt(net)} ₽ составляет 87% от начисленной. Найди 1%, затем 100%.`,
            { [wrong]: `Ты прибавил 13% к выплате. После вычета налога из ${fmt(wrong)} ₽ останется ${fmt(wrong*87/100)} ₽. Сравни с ${fmt(net)} ₽.`,
              [net*87/100]: 'Налог уже вычли. Начисленная сумма больше выплаты.' })
        ];
      }
      case 2: {
        const start = `${a} землекопа за ${a} ч выкапывают ${a} одинаковые ямы.`;
        return [
          problem('pits', 'ям', b*b/a, `${start} Сколько таких ям выкопают ${b} землекопов за ${b} ч при том же темпе?`,
            `Сколько ям за ${a} ч выкопает один человек? Сколько таких промежутков в ${b} ч?`,
            { [b]: `За первые ${a} ч каждый выкопал по яме. Сколько часов ещё осталось до конца работы?` }),
          problem('hours', 'ч', a, `${start} За сколько часов ${b} таких землекопов выкопают ${b} ям?`,
            `Раздели ${b} ям между ${b} землекопами. Сравни нагрузку одного человека с первой бригадой.`,
            { [b]: 'Ям стало больше, но и людей прибавилось. Сколько ям достанется каждому?',
              [b*b/a]: 'Вопрос про время. Сравни число ям на человека в обеих бригадах.' })
        ];
      }
      case 3: {
        const total = c*(100+b)/100, wrong = total*(100-b)/100;
        return [
          problem('left', 'л', a*(100-b)/100,
            `В баке было ${a} л воды. На полив ушло ${b}%. Сколько литров осталось?`,
            `Весь бак — 100%. Вычти долю расхода, затем найди эту часть от ${a} л.`,
            { [a*b/100]: 'Столько воды израсходовали. Найди остаток.', [a-b]: `Расход ${b}% задан в процентах. Вырази его в литрах.` }),
          problem('rain', 'л', c,
            `После дождя объём воды в бочке вырос на ${b}% и составил ${total} л. Сколько литров было до дождя?`,
            `За 100% возьми воду до дождя. Теперь ${total} л соответствуют ${100+b}%. Сколько литров в 1%?`,
            { [wrong]: `Если увеличить ${wrong} л на ${b}%, выйдет ${fmt(wrong*(100+b)/100)} л. Какой объём здесь принят за 100%?` })
        ];
      }
      case 4: return [
        problem('ride', 'ч', a*b/c,
          `При скорости ${a} км/ч маршрут занял ${b} ч. За сколько часов можно проехать тот же маршрут при скорости ${c} км/ч?`,
          `Перемножь ${a} и ${b}. Какую величину ты сохранишь при другой скорости?`,
          { [b*c/a]: `Скорость выросла. Почему на тот же путь уходит больше ${b} ч?`,
            [a*b]: `Это расстояние. Раздели его на скорость ${c} км/ч.` }),
        problem('distance', 'км', e*f/d,
          `Катер со скоростью ${d} км/ч прошёл ${e} км. Сколько километров он пройдёт за то же время при скорости ${f} км/ч?`,
          `Узнай время в пути. Раздели ${e} км на ${d} км/ч.`,
          { [d*e/f]: `Скорость выросла, время прежнее. Проверь, почему путь короче ${e} км.` })
      ];
    }
  }

  // Reconstruct a quantity from the learner's answer, with identical units on
  // both bars. This compares scenarios without disclosing the expected input.
  function compare(card, value) {
    if (!card.parameters || value === null) return null;
    const [a,b,c,d,e,f] = card.parameters;
    switch (card.id) {
      case 'pool': return ['Работа насосов, насосо-ч', a*b, value*c];
      case 'curb': return ['Темп укладки, м/ч', b/a, value/c];
      case 'net': return ['Выплата вместе с налогом, ₽', a, value+a*13/100];
      case 'gross': return ['Сумма после удержания, ₽', b*87/100, value*87/100];
      case 'pits': return ['Работа всей бригады, чел.-ч', b*b, value*a];
      case 'hours': return ['Работа всей бригады, чел.-ч', a*b, value*b];
      case 'left': return ['Остаток вместе с расходом, л', a, value+a*b/100];
      case 'rain': return ['Вода после дождя, л', c*(100+b)/100, value*(100+b)/100];
      case 'ride': return ['Длина маршрута, км', a*b, value*c];
      case 'distance': return ['Время в пути, ч', e/d, value/f];
    }
    return null;
  }

  const drafts = [
    ['paint',20,'ч',4,25,'Шестеро маляров красят забор за 10 ч. За сколько часов его покрасят 15 маляров с той же выработкой?', '15 · 10 / 6 = 25 ч', 'Найди общие затраты труда в человеко-часах. Подели их поровну между 15 малярами.'],
    ['fuel',20,'л',15,15,'На 80 км расходуется 6 л бензина. Сколько литров уйдёт на 200 км при том же расходе?', '200 · 6 / 80 = 15 л', 'Сначала найди расход на один километр.'],
    ['tax',15,'₽',50000,49155,'После вычета 13% налога пришло 43 500 ₽. Сколько рублей начислили?', '43 500 · 1,13 = 49 155 ₽', 'Выплата составляет 87% от начисленной суммы. Раздели выплату на 87, чтобы найти 1%.'],
    ['gear',20,'об.',10,22.5,'Шестерня с 24 зубьями сделала 15 оборотов. Сколько оборотов сделала сцепленная с ней шестерня с 36 зубьями?', '36 · 15 / 24 = 22,5 об.', 'Число прошедших через сцепление зубьев общее. Посчитай его по первой шестерне.'],
    ['map',20,'м',30,30,'На плане 3 см соответствуют 12 м. Скольким метрам соответствуют 7,5 см?', '7,5 · 12 / 3 = 30 м', 'Сколько метров на местности приходится на 1 см плана?'],
    ['coat',15,'₽',3960,4000,'Куртка стоила 4 000 ₽. Цену подняли на 10%, затем снизили на 10%. Какова итоговая цена в рублях?', '10% − 10% = 0%, цена 4 000 ₽', 'Сначала увеличь цену на 10%. От какой суммы продавец считал скидку?']
  ].map(([id,number,unit,answer,guess,prompt,draft,hint]) => ({id,number,unit,answer,guess,prompt,draft,hint}));

  // Explicit Hermite knots keep the answer key and the drawing in sync.
  // Triples are x, y, y′. Only the marked knots carry a letter.
  const curves = {
    signs6_v1: [
      [0.3, -1.6, 1.3],
      [1.2, -0.6, 1.1, 'А'],
      [1.8, 0.0, 1.0],
      [2.5, 0.9, 1.1, 'Б'],
      [3.6, 1.8, 0.0],
      [4.7, 1.1, -1.0, 'В'],
      [5.7, 0.0, -1.1],
      [6.6, -1.0, -1.0, 'Г'],
      [7.7, -1.7, 0.0],
      [8.9, -0.8, 1.1, 'Д'],
      [10.3, 1.3, 0.0],
      [11.3, 0.6, -0.9, 'Е'],
      [12.2, -0.4, -1.0],
    ],
    signs6_v2: [
      [0.3, 1.4, -1.1],
      [1.2, 0.5, -0.9, 'А'],
      [2.3, -1.2, 0.0],
      [3.4, -0.5, 1.0, 'Б'],
      [4.8, 1.1, 0.9, 'В'],
      [5.8, 1.7, 0.0],
      [7.0, 0.7, -1.1, 'Г'],
      [8.5, -1.0, -0.9, 'Д'],
      [9.6, -1.6, 0.0],
      [10.9, -0.6, 1.1, 'Е'],
      [12.1, 0.9, 1.0],
    ],
    zeros6_v1: [
      [0.4, 0.6, 1.2],
      [1.4, 1.5, 0.0, 'А'],
      [2.8, 0.0, -1.3, 'Б'],
      [4.4, -1.4, 0.0, 'В'],
      [6.0, 0.0, 1.2, 'Г'],
      [7.3, 1.0, 0.7, 'Д'],
      [8.3, 1.5, 0.0],
      [9.4, 0.0, -1.4],
      [10.6, -1.1, 0.0, 'Е'],
      [12.0, 0.5, 1.2],
    ],
    zeros6_v2: [
      [0.4, -0.9, 1.1],
      [1.3, 0.0, 1.1, 'А'],
      [2.7, 1.4, 0.0, 'Б'],
      [3.9, 0.6, -0.9, 'В'],
      [4.7, 0.0, -1.1, 'Г'],
      [6.3, -1.5, 0.0, 'Д'],
      [8.0, 0.0, 1.2, 'Е'],
      [9.6, 1.4, 0.0],
      [11.8, -0.8, -1.0],
    ],
    maxima5_v1: [
      [0.5, -2.0, 0.7],
      [1.5, -1.0, 2.3, 'А'],
      [3.3, 1.9, 0.0, 'Б'],
      [5.2, 0.7, -1.1, 'В'],
      [7.5, -1.5, 0.0, 'Г'],
      [9.8, 0.5, 0.6, 'Д'],
      [11.5, 1.1, 0.3, 'Е'],
      [12.2, 1.2, 0.1],
    ],
    maxima5_v2: [
      [0.4, 0.3, 0.5],
      [2.0, 1.0, 0.5, 'А'],
      [4.0, 1.8, 0.0, 'Б'],
      [6.2, -1.7, 0.0, 'В'],
      [7.6, -0.6, 2.3, 'Г'],
      [9.5, 2.0, 0.0, 'Д'],
      [11.2, -0.5, -1.2, 'Е'],
      [12.1, -1.25, -0.4],
    ],
    fipi4_signs: [
      [0.4, -1.3, 1.1],
      [1.6, -0.7, 1.1, 'А'],
      [3.3, 1.2, 1.0, 'Б'],
      [4.5, 1.8, 0.0],
      [6.1, 0.8, -1.1, 'В'],
      [8.1, -1.0, -0.9, 'Г'],
      [9.7, -1.7, 0.0],
      [11.8, 0.4, 1.1],
    ],
    fipi4_nums: [
      [0.4, -1.1, 0.9],
      [2.0, 0.7, 2.2, 'А'],
      [3.3, 2.0, 0.0],
      [4.9, 1.3, -0.4, 'Б'],
      [7.3, -0.6, -1.8, 'В'],
      [8.8, -1.8, 0.0],
      [10.7, -1.0, 0.7, 'Г'],
      [12.2, 0.3, 0.9],
    ],
    fipi4_zeros: [
      [0.5, 0.4, 1.1],
      [2.0, 1.6, 0.0, 'А'],
      [3.8, 0.0, -1.3, 'Б'],
      [5.8, -1.5, 0.0, 'В'],
      [7.8, -0.7, 1.1, 'Г'],
      [9.2, 0.8, 1.0],
      [11.8, 1.7, 0.1],
    ],
  };
  const points = knots => knots.filter(p => p[3]);
  const tests = [
    ['positive', 'signs6', 'f(x) > 0', 'f′(x) > 0', (y,k) => y > 0, (y,k) => k > 0],
    ['negative', 'signs6', 'f(x) < 0', 'f′(x) < 0', (y,k) => y < 0, (y,k) => k < 0],
    ['zeros', 'zeros6', 'f(x) = 0', 'f′(x) = 0', (y,k) => y === 0, (y,k) => k === 0],
    ['opposite', 'signs6', 'f(x) > 0 и f′(x) < 0', 'f(x) < 0 и f′(x) > 0',
      (y,k) => y > 0 && k < 0, (y,k) => y < 0 && k > 0],
    ['maximum', 'maxima5', 'Наибольшее f(x)', 'Наибольшее f′(x)',
      (y,k,p) => y === Math.max(...p.map(t => t[1])), (y,k,p) => k === Math.max(...p.map(t => t[2]))]
  ];
  function graphPair(index, variant) {
    const [id, family, first, second, isA, isB] = tests[index];
    const knots = curves[family+'_v'+(variant % 2 + 1)];
    const selected = points(knots);
    const tags = predicate => selected.filter(([,y,k]) => predicate(y,k,selected)).map(p => p[3]).join('');
    const answers = [tags(isA), tags(isB)];
    function feedback(i, user) {
      if (index === 2 && user === answers[1-i]) return 'Пересечение с осью даёт нуль функции. Для нуля производной ищи горизонтальную касательную.';
      if (index === 4) return i ? 'Сравни крутизну подъёма в отмеченных точках, в том числе ниже оси.' : 'Сравни высоты точек над осью.';
      if (index === 3) return 'Сначала проверь положение точки относительно оси, затем направление касательной слева направо.';
      if (user === answers[1-i]) return i ? 'Ты отметил знак функции. Теперь проверь направление касательной слева направо.' : 'Ты отметил наклоны. Проверь высоту над осью Ox.';
      if (i === 1 && index === 0 && user === tags((y,k) => k < 0)) return 'Ты отметил спуски. Проведи пальцем по графику слева направо.';
      if (i === 1 && index === 0 && user === tags((y,k) => k > 0 && y > 0)) return 'Проверь точки ниже оси. Там тоже возможен подъём.';
      const tag = [...letters].find(t => user.includes(t) !== answers[i].includes(t));
      return `Проверь точку ${tag}. ${i ? 'Как наклонена касательная?' : 'Где точка относительно оси Ox?'}`;
    }
    return {id, knots, questions:[first, second], answers, feedback};
  }

  // Alternative readings of the same graph. Shuffle IDs, never the answer key.
  const graphDrafts = [
    ['height', 'signs6_v1', 'Точка А ниже оси Ox. Значит, производная в ней отрицательна.',
      'Под осью отрицательна функция. В А график идёт вверх, производная положительна.',
      'Всё верно, оба знака отрицательны.', 'Производная равна нулю, рядом корень.', 'Производная положительна, потому что x > 0.',
      'Проследи за линией чуть левее и чуть правее А. Становится ли она выше?'],
    ['fall', 'signs6_v1', 'Точка В над осью, но график в ней спускается. Значит, f(x) > 0 и f′(x) < 0.',
      'Оба знака определены верно.', 'В выше оси, значит, производная положительна.',
      'Спуск означает, что функция уже отрицательна.', 'В точке В касательная горизонтальна.',
      'Раздели два признака. Сравни положение В с осью, затем смотри на наклон.'],
    ['peak', 'maxima5_v1', 'Самая высокая точка Б. Производная там наибольшая.',
      'В гладкой вершине Б касательная горизонтальна, производная равна нулю.',
      'Верно, чем выше, тем круче подъём.', 'В Б уже отрицательная производная, ведь дальше спуск.',
      'Наибольшая производная в Д, потому что там подъём над осью.',
      'Мысленно приложи линейку к графику в Б. Сравни её наклон с наклоном в А.'],
    ['below', 'signs6_v1', 'Г и Д ниже оси. Производная в Д больше, потому что в Д подъём, а в Г спуск.',
      'Верно. Положительный наклон в Д больше отрицательного в Г.', 'Обе производные отрицательны, ведь точки внизу.',
      'В Г производная больше, ведь Г левее.', 'Производные равны, между точками впадина.',
      'Сравни направления касательных при движении слева направо.'],
    ['cross', 'zeros6_v1', 'В точке Г график пересекает ось Ox. Поэтому f′(x) = 0.',
      'В Г равна нулю функция. Производная положительна.', 'Верно, во всех точках на оси производная нулевая.',
      'В Г график идёт вниз, поэтому производная отрицательна.', 'В Г и функция, и производная положительны.',
      'Проверь, горизонтальна ли касательная в точке Г.']
  ].map(([id, family, quote, a,b,c,d, hint]) => ({id, knots:curves[family], quote, choices:[a,b,c,d], hint}));

  const step = (question, choices, why) => ({question, choices, why});
  const graphStep = step('Что показывает знак производной в точке?',
    ['Наклон касательной слева направо', 'Высота над Ox', 'Расстояние до Oy'],
    ['Проверь, куда направлена касательная при росте x.', 'Высота определяет значение самой функции.', 'Расстояние до оси не задаёт наклон.']);
  const matching = [
    {
      number:2, id:'measures', prompt:'Сопоставь предмет и подходящую длину.',
      left:['Толщина тетради','Карандаш короче 20 см','Высота двери','Длина футбольного поля'],
      options:['4 мм','18 см','210 см','105 м','210 мм'],
      tips:['Сравни толщину тетради с делением линейки.', 'Переведи оба похожих варианта в сантиметры. Какой короче 20 см?',
        'Переведи длину в метры и сравни с ростом человека.', 'Представь, сколько метров от ворот до ворот.'],
      hint: step('Как перевести миллиметры в метры?', ['Разделить на 1 000','Разделить на 100','Умножить на 1 000'],
        ['В метре 1 000 мм. Сколько метров составят 210 мм?', 'В метре 100 сантиметров. Сколько в нём миллиметров?', 'В более крупной единице число уменьшится.']),
      anchor: step('Почему для двери не подходят 210 мм?', ['Это всего 21 см','Это 21 м','Это 2,1 м'],
        ['В 1 см ровно 10 мм.', 'Миллиметр меньше метра в тысячу раз. Раздели 210 на тысячу.', '2,1 м соответствуют 210 см. В 210 мм только 21 см.'])
    },
    {
      number:18, id:'log', prompt:'Сопоставь неравенство и множество его решений.',
      left:['log₂ x > 2','log₂ x < 2','log₀,₅ x > −1','log₀,₅ x < 1'],
      options:['(4; +∞)','(0; 4)','(0; 2)','(0,5; +∞)','(2; +∞)'],
      tips:['Сравни x с 2². Растёт ли логарифм при основании 2?',
        'Проверь, может ли x быть неположительным.', 'Основание между нулём и единицей. Как меняется знак при переходе к аргументам?',
        'Представь единицу в виде логарифма с тем же основанием.'],
      hint: step('Как ведёт себя logₐ x при 0 < a < 1?',
        ['Убывает при x > 0', 'Возрастает при x > 0', 'Убывает на всей числовой оси'],
        ['Для В сравни x с 0,5⁻¹. В какую сторону направлено неравенство?', 'Сравни log₀,₅ 1 и log₀,₅ 2.', 'При x ≤ 0 логарифм не определён.']),
      anchor: step('В пункте В почему получилась верхняя граница для x?',
        ['Основание 0,5 меньше единицы, логарифм убывает','Справа минус','Условие x > 0 меняет знак'],
        ['При переходе к аргументам знак изменится.', 'Минус влияет на границу 0,5⁻¹. Направление зависит от основания.', 'Условие x > 0 только отсекает недопустимые числа.'])
    }
  ];

  function graphMatch(index) {
    const names = ['signs','nums','zeros'];
    const knots = curves['fipi4_'+names[index]];
    const numeric = index === 1;
    const sign = n => n > 0 ? '> 0' : n < 0 ? '< 0' : '= 0';
    const options = points(knots).map(([,y,k]) => numeric ? fmt(k) : `f ${sign(y)}, f′ ${sign(k)}`);
    options.push(['f > 0, f′ = 0', '−0,7', 'f = 0, f′ > 0'][index]);
    const anchor = index === 2
      ? step('В точке Б что именно равно нулю?', ['Значение функции','Производная','Оба значения'],
        ['В точке на оси ордината равна нулю.', 'Касательная в Б наклонена вниз.', 'График пересекает ось с ненулевым наклоном.'])
      : step(`Почему в точке ${numeric ? 'Г' : 'А'} производная положительна?`,
        ['Касательная идёт вверх слева направо','Точка лежит ниже Ox','Координата x положительна'],
        ['Подъём означает положительный наклон.', 'Высота относительно оси определяет знак функции.', 'У всех четырёх точек x положителен. Направление в них различается.']);
    return {number:7, id:names[index], knots, options, anchor, hint:graphStep,
      prompt: numeric ? 'Сопоставь точку и значение f′(x). Сетка единичная.' : 'Сопоставь точку и знаки f(x) и f′(x).',
      tips: points(knots).map(([,y,k]) => numeric
        ? 'Сравни направление и крутизну касательной с другими точками.'
        : y === 0 ? 'Что обнуляется на оси Ox?' : k === 0 ? 'Как наклонена касательная в вершине?' : 'Проверь отдельно высоту точки и направление касательной.')};
  }
  matching.splice(1, 0, graphMatch(1));

  function matrix(task, exam, previous) {
    const order = shuffle(range(exam ? 4 : 5));
    if (previous && order.join() === previous.join()) order.push(order.shift());
    return { ...task, order, code: range(4).map(i => String(order.indexOf(i)+1)).join(''), anchorOrder:shuffle(range(3)), hintOrder:shuffle(range(3)) };
  }
  function gradeMatrix(task, code) {
    if (!/^[1-5]{4}$/.test(code)) return null;
    const wrong = range(4).filter(i => task.code[i] !== code[i]);
    return {correct: !wrong.length, count:4 - wrong.length, first:wrong[0]};
  }
  function numberInput(value) {
    return /^\d+(,\d+)?$/.test(value) ? Number(value.replace(',', '.')) : null;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {variants, ratioPair, compare, drafts, curves, graphPair, graphMatch, graphDrafts, matching, matrix, gradeMatrix, numberInput};
    return;
  }

  function plot(knots, selected, lens, interactive) {
    const x = value => 19 + 24*value;
    const y = value => 77 - 24*value;
    let path = '';
    knots.forEach(([a,b,k], i) => {
      if (!i) path = `M${x(a)} ${y(b)}`;
      else {
        const [p,q,r] = knots[i-1], step = (a-p)/3;
        path += ` C${x(p+step)} ${y(q+step*r)} ${x(a-step)} ${y(b-step*k)} ${x(a)} ${y(b)}`;
      }
    });
    const tags = points(knots).map(([a,b,k,tag]) => {
      const cx = x(a), cy = y(b);
      const active = selected.includes(tag);
      const dx = 25 / Math.hypot(1,k);
      const angle = Math.atan(-k)*180/Math.PI;
      const tools = lens === tag ? `
        <path d="M${cx} ${cy} V77" stroke="#974411" stroke-width="2" stroke-dasharray="4 3"/>
        <path d="M${cx-dx} ${cy+dx*k} L${cx+dx} ${cy-dx*k}" stroke="#b24106" stroke-width="2.6"/>
        <path transform="translate(${cx+dx} ${cy-dx*k}) rotate(${angle})" d="M1 0L-7 -4V4Z" fill="#b24106"/>` : '';
      return `<g ${interactive ? 'data-cx="point:'+tag+'" role="button" tabindex="0" aria-label="Точка '+tag+'"' : ''}>
        ${tools}<circle cx="${cx}" cy="${cy}" r="${active ? 7 : 5}" fill="${active ? '#efb349' : '#fffef9'}" stroke="#154944" stroke-width="2.5"/>
        <text x="${cx}" y="${cy+(b < 0 ? 20 : -10)}" text-anchor="middle" font-size="14" font-weight="800" stroke="#fffef9" stroke-width="4" paint-order="stroke" fill="#123b39">${tag}</text>
        <circle cx="${cx}" cy="${cy}" r="15" fill="transparent"/></g>`;
    }).join('');
    const grid = range(12).map(i => `M${x(i+1)} 8V145`).join('') + [-2,-1,1,2].map(i => `M7 ${y(i)}H324`).join('');
    return `<svg viewBox="0 0 338 154" class="cx-plot" aria-label="График функции, шаг сетки равен единице">
      <path d="${grid}" fill="none" stroke="#dce5de"/>
      <path d="M6 77H327l-6 -4m6 4l-6 4M19 146V6l-4 6m4 -6l4 6" fill="none" stroke="#597671" stroke-width="1.4"/>
      <g font-size="13" fill="#244d46"><text x="324" y="94">x</text><text x="4" y="15">y</text><text x="5" y="93">0</text></g>
      <path d="${path}" fill="none" stroke="#137965" stroke-width="3" stroke-linecap="round"/>${tags}</svg>`;
  }

  const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const button = (action, label, pressed, style = '') =>
    `<button type="button" class="${style}" data-cx="${action}"${pressed == null ? '' : ' aria-pressed="'+pressed+'"'}>${label}</button>`;
  const row = (items, style = '') => `<div class="cx-row ${style}">${items.join('')}</div>`;
  const notice = (text, style = '') => `<p class="cx-note ${style}" role="status">${text}</p>`;
  const keys = (action, labels) => row(labels.map(label => button(action+':'+label,label)), 'cx-pad');
  const referenceTabs = [
    ['powers', 'Степени и логарифмы'], ['roots', 'Корни и уравнения'], ['functions', 'Графики и f′'],
    ['plane', 'Планиметрия'], ['solid', 'Стереометрия'], ['trig', 'Тригонометрия'], ['squares', 'Квадраты']
  ];
  const trig = [
    ['α','0°','30°','45°','60°','90°'], ['sin','0','½','√2/2','√3/2','1'],
    ['cos','1','√3/2','√2/2','½','0'], ['tg','0','√3/3','1','√3','—']
  ];
  function reference(s) {
    const link = '<a href="/ege-baza/reference/exam.html" target="_blank" rel="noopener">Открыть полный справочник курса ↗</a>';
    if (!host.EgeExamReference) return link;
    const tab = referenceTabs[s.ref][0];
    function section(group) {
      if (group.id === 'squares') return 'squares';
      if (['powers','logs'].includes(group.id)) return 'powers';
      return group.section === 'algebra' ? 'roots' : group.section;
    }
    function formula(f) {
      return esc(f).replace(/\[\[([^|]+)\|([^\]]+)\]\]/g, '<span class="cx-frac"><span>$1</span><span>$2</span></span>');
    }
    const tabs = row(referenceTabs.map(([,title],i) => button('ref:'+i,title,i===s.ref)), 'cx-tabs');
    const groups = host.EgeExamReference.groups.filter(g => section(g) === tab);
    const body = groups.map(g => {
      let extra = '';
      if (g.table === 'trig') extra = `<table>${trig.map(line => '<tr>'+line.map(val => '<td>'+val+'</td>').join('')+'</tr>').join('')}</table>`;
      if (g.table === 'squares') {
        const tens = Math.floor(Number(s.square)/10);
        extra = `<p>Введи число от 0 до 99</p><output>${s.square ? s.square+'² = '+fmt(s.square*s.square) : '…² = …'}</output>
          ${keys('square', [...'1234567890','С','⌫'])}
          <div class="cx-squares">${range(10).map(i => {
            const n = tens*10+i;
            return button('number:'+n,n+'² = '+fmt(n*n),String(n)===s.square);
          }).join('')}</div>`;
      }
      return `<section class="cx-refgroup"><h3>${esc(g.title)}</h3>
        ${g.formula.map(f => '<div>'+formula(f)+'</div>').join('')}${extra}
        ${g.table !== 'squares' ? '<p>'+esc(g.note)+'</p>' : ''}</section>`;
    }).join('');
    return tabs + body + link;
  }

  const modes = {
    ratios: [['pairs','Пары'], ['blind','Вперемешку'], ['audit','Чужая запись']],
    graphs: [['pairs','Два вопроса'], ['matrix','4 × 5'], ['audit','Чужая мысль']],
    match: [['train','Тренировка 4 × 5'], ['exam','Бланк 4 × 4']]
  };
  const titles = {ratios:'Пропорции и проценты', graphs:'Высота или наклон?', match:'Найди соответствия', sheet:'Справочный лист'};
  function openTask(mode, tab, index, version, deck, previous) {
    const s = {mode, tab, index, version, deck, ref:0, square:'', slot:0, picked:'', assisted:false, usedRefSheet:false, message:'', inputs:[]};
    if (mode === 'sheet') return s;
    if (mode === 'ratios') {
      const n = tab === 'blind' ? Math.floor(deck[index]/2) : index;
      const pair = tab === 'audit' ? [drafts[n]] : ratioPair(n,version % 4);
      s.cards = tab === 'blind' ? [pair[deck[index] % 2]] : pair;
      s.inputs = s.cards.map(() => '');
      s.skill = s.cards.map(c => c.id).join('-');
      s.number = s.cards[0].number || ([1,3].includes(n) ? 15 : 20);
      s.size = tab === 'pairs' ? variants.length : tab === 'blind' ? 10 : drafts.length;
    } else {
      s.number = 7;
      if (mode === 'match' || tab === 'matrix') {
        const item = mode === 'match' ? matching[index] : graphMatch(index);
        s.match = matrix(item,tab==='exam',previous);
        s.size = 3;
        s.inputs = ['','','',''];
        s.knots = item.knots;
        s.number = item.number;
        s.skill = item.id;
      } else if (tab === 'audit') {
        s.draft = graphDrafts[index];
        s.order = shuffle(range(4));
        s.size = graphDrafts.length;
        s.skill = s.draft.id;
        s.knots = s.draft.knots;
      } else {
        s.pair = graphPair(index, version);
        s.size = tests.length;
        s.inputs = ['',''];
        s.knots = s.pair.knots;
        s.skill = s.pair.id;
      }
    }
    return s;
  }

  function ratioView(s) {
    const cards = s.cards.map((c,i) => `<div class="cx-question">
      <p>${s.cards.length > 1 ? '<b>'+letters[i]+'</b> ' : ''}${c.prompt}</p>
      ${c.draft ? '<blockquote>Чужой ответ<br>'+c.draft+'</blockquote>' : ''}
      ${button('slot:'+i,`<span>${letters[i]} · ${c.unit}</span><strong>${s.inputs[i] || '…'}</strong>`,s.slot===i,'cx-answer')}
    </div>`).join('');
    return cards + keys('digit', [...'1234567890,','⌫']);
  }

  function comparison(s) {
    if (!s.cards || !s.message || s.done) return '';
    const check = compare(s.cards[s.slot],numberInput(s.inputs[s.slot]));
    if (!check) return '';
    const [title, target, actual] = check;
    if (fmt(target) === fmt(actual)) return '';
    const max = Math.max(target,actual);
    const bar = (text,n) => `<div>${text} · ${fmt(n)}<meter min="0" max="${max}" value="${n}"></meter></div>`;
    return `<div class="cx-compare"><b>${title}</b>${bar('По условию',target)}${bar('По твоему ответу',actual)}</div>`;
  }

  function graphView(s) {
    if (s.draft) {
      const d = s.draft;
      return '<blockquote>«'+d.quote+'»</blockquote>' + row(s.order.map(i => button('vote:'+i, d.choices[i], i === s.vote)), 'cx-stack');
    }
    const instructions = s.index === 4 ? 'Выбери по одной точке для каждой строки.' : 'Отметь все подходящие точки в каждой строке.';
    return '<p class="cx-mini">'+instructions+'</p>' + s.pair.questions.map((title,i) =>
      `<div class="cx-set">${button('slot:'+i, letters[i]+' · '+esc(title),s.slot===i,'cx-label')}
        ${row(points(s.knots).map(([,,,t]) => button('pick:'+i+':'+t, t,s.inputs[i].includes(t))))}</div>`).join('');
  }

  function matrixView(s) {
    const m = s.match;
    const left = m.left ? m.left.map((label,i) => '<p><b>'+letters[i]+'</b> '+esc(label)+'</p>').join('') : '';
    const right = m.order.map((option,i) => button('digit:'+(i+1),'<b>'+(i+1)+'</b> '+esc(m.options[option]))).join('');
    return `<p>${m.prompt}</p>
      <p class="cx-mini">${s.tab === 'exam' ? 'После верного кода объясни один выбор.' : 'Один вариант лишний. Проверь каждую букву.'}</p>
      <div class="${left ? 'cx-cols' : ''}"><div>${left}</div><div class="${left ? 'cx-options' : 'cx-options cx-grid'}">${right}</div></div>
      ${row(s.inputs.map((val,i) => button('slot:'+i,letters[i]+' · '+(val || '…'),s.slot===i)))}
      ${keys('digit', [...range(m.order.length).map(i => String(i+1)),'⌫'])}`;
  }

  function quizView(q, order, action) {
    return '<strong>'+q.question+'</strong>' + row(order.map(i => button(action+':'+i,q.choices[i])), 'cx-stack');
  }
  function draw(s) {
    if (s.mode === 'sheet') return '<h2>'+titles.sheet+'</h2>'+reference(s);
    const tabs = row(modes[s.mode].map(([key,name]) => button('tab:'+key, name,s.tab===key)), 'cx-tabs');
    const list = row(range(s.size).map(i => button('task:'+i,s.mode === 'match' ? '№'+matching[i].number : String(i+1),s.index===i)), 'cx-steps');
    const selected = s.pair ? s.inputs[s.slot] : s.match ? letters[s.slot] : '';
    const graphic = s.knots ? plot(s.knots,selected,s.lens,s.pair || s.match || s.lensOn) : '';
    const question = s.cards ? ratioView(s) : s.match ? matrixView(s) : graphView(s);
    const result = s.message ? notice(s.message,s.done ? 'cx-success' : '') : '';
    const main = s.done || s.caught ? button('next','Дальше →',null,'cx-main')
      : button('check','Проверить',null,'cx-main');
    const again = s.match ? 'Перемешать' : s.cards ? 'Другие числа' : 'Другой график';
    const actions = s.anchor ? quizView(s.match.anchor,s.match.anchorOrder,'anchor')
      : row([main, ...(s.tab==='audit' ? [] : [button('again',again)])]);
    const helpers = [button('sheet','Лист формул')];
    if (!s.done && !s.caught && !s.anchor && !(s.knots && !s.match && s.assisted)) helpers.push(button('hint',s.knots && !s.match ? 'Прицел' : 'Трудный шаг'));
    if (s.knots && s.assisted) helpers.push(button('lens',s.lensOn ? 'Скрыть прицел' : 'Прицел',!!s.lensOn));
    const instruction = s.lensOn ? '<p class="cx-mini">Нажми на точку. Пунктир показывает высоту, стрелка — наклон касательной.</p>' : '';
    return `<h2>${titles[s.mode]}</h2>${tabs}${list}${graphic}${instruction}
      <div class="cx-work">${question}</div><div class="cx-result">${result}${comparison(s)}${actions}</div>
      ${row(helpers, 'cx-tabs')}${s.assisted ? '<p class="cx-mini">С подсказкой</p>' : ''}`;
  }

  function check(s) {
    if (s.draft) {
      if (s.vote == null) return {message:'Выбери одно рассуждение.'};
      const correct = s.vote === 0;
      return {correct, answer:String(s.vote), message:correct ? s.draft.choices[0] : s.draft.hint, code:correct ? '' : 'graph-reasoning'};
    }
    const missing = s.inputs.findIndex(v => s.cards ? numberInput(v) === null : !v);
    if (missing >= 0) {
      s.slot = missing;
      return {message:s.inputs[missing] ? 'Введи цифры после запятой.' : 'Заполни поле '+letters[missing]+'.'};
    }
    const answer = s.inputs.join(s.match ? '' : ' / ');
    if (s.match) {
      const grade = gradeMatrix(s.match, answer);
      if (!grade.correct) {
        const first = grade.first;
        s.slot = first;
        const twin = s.match.order[Number(answer[first])-1] === 4;
        return {correct:false, answer, code:twin ? 'twin' : 'match', message:`Верно ${grade.count} из 4. Проверь ${letters[first]}. ${s.match.tips[first]}`};
      }
      if (s.tab === 'exam') {
        s.anchor = true;
        return {message:'Код сошёлся. Проверь свой способ.'};
      }
      return {correct:true, answer, message:'Все четыре соответствия верны.'};
    }
    const errors = [];
    let code = '';
    s.inputs.forEach((v,i) => {
      if (s.cards) {
        const c = s.cards[i], n = numberInput(v);
        if (n === c.answer) return;
        const trusted = n === c.guess;
        code ||= trusted ? 'cross_mult_trusted' : c.traps?.[n] ? 'wrong-relation' : 'computation';
        errors.push({i,tip:(trusted ? 'Проверь запись. ' : '')+(c.traps?.[n] || c.hint)});
      } else if (s.pair.answers[i] !== v) {
        code = 'graph-'+s.pair.id;
        errors.push({i,tip:s.pair.feedback(i,v)});
      }
    });
    if (!errors.length) {
      const c = s.cards?.[0];
      const explanation = c?.draft ? (c.guess === c.answer ? 'Чужой ответ верен. ' : 'Ошибка в записи найдена. ')+c.hint
        : s.inputs.length === 2 ? 'Обе части верны.' : 'Верно.';
      return {correct:true, answer, message:explanation};
    }
    s.slot = errors[0].i;
    const note = errors.length===1 && s.inputs.length===2 ? letters[1-s.slot]+' — верно. ' : '';
    const tips = errors.map(({i,tip}) => (s.inputs.length===2 ? letters[i]+'. ' : '')+tip).join(' ');
    return {correct:false, answer, message:note+tips, code};
  }

  function submit(s, result, isolated) {
    s.message = result.message;
    if (result.correct == null) return;
    s.done = result.correct;
    s.caught = result.code === 'elimination_caught';
    if (isolated) return;
    const mode = s.match ? (s.tab === 'exam' ? 'exam_4x4' : 'train_4x5') : s.tab;
    host.dispatchEvent(new CustomEvent('base-practice', {detail:{
      skill:[s.mode,mode,s.skill].join('-'), source:'contrast', number:s.number, mode,
      correct:s.done, assisted:s.assisted, usedRefSheet:s.usedRefSheet, answer:result.answer,
      code:result.code || '', status:s.caught ? 'elimination_caught' : s.done ?
        (s.assisted ? 'solved_with_hint' : 'solved_independent') : 'needs_review'
    }}));
  }

  function editDigit(s, digit) {
    if (s.match) {
      if (digit === '⌫') {
        if (!s.inputs[s.slot] && s.slot > 0) s.slot--;
        s.inputs[s.slot] = '';
      } else if (/^[1-5]$/.test(digit) && +digit <= s.match.order.length) {
        s.inputs[s.slot] = digit;
        const first = s.inputs.indexOf('',s.slot+1);
        if (first >= 0) s.slot = first;
        else if (s.inputs.includes('')) s.slot = s.inputs.indexOf('');
      }
    } else if (s.cards) {
      const old = s.inputs[s.slot];
      if (digit === '⌫') s.inputs[s.slot] = old.slice(0,-1);
      else if (old.length < 10 && (digit !== ',' || !old.includes(','))) {
        s.inputs[s.slot] = !old && digit === ',' ? '0,' : old+digit;
      }
    }
    s.message = '';
  }

  function changeSelection(s, group, tag) {
    s.slot = group;
    const old = s.inputs[group];
    s.inputs[group] = old.includes(tag) ? old.replace(tag,'') : s.index===4 ? tag
      : [...letters].filter(t => old.includes(t) || t===tag).join('');
    s.message = '';
  }

  function summary(s) {
    if (s.cards) return s.cards[s.slot].prompt;
    if (s.match) return s.match.left ? letters[s.slot]+' · '+esc(s.match.left[s.slot]) : s.match.prompt;
    if (s.draft) return s.draft.quote;
    return esc(s.pair.questions[s.slot]);
  }
  function overlayBody(s) {
    const header = `<div class="cx-sticky"><p>${summary(s)}</p>${button('dismiss','Закрыть')}</div>`;
    if (s.overlay === 'sheet') return header + '<p class="cx-mini">Поиск формулы не считается подсказкой.</p>' + reference(s);
    if (s.match) return header + quizView(s.match.hint,s.match.hintOrder,'tip') + (s.tip ? notice(s.tip) : '');
    return header + notice(s.cards[s.slot].hint);
  }

  // Restore the open exercise when returning from another module on this page.
  // No independent score stores. The course owns progress through base-practice.
  const sessions = new Map();
  function mount(root, mode, number) {
    const n = Number(number);
    const start = mode === 'match' ? Math.max(0,matching.findIndex(t => t.number === n))
      : mode === 'ratios' && n === 15 ? 1 : 0;
    // Remember the last reference tab for each exercise number separately.
    const key = mode+'-'+(mode==='sheet' && n ? n : start);
    const params = new URLSearchParams(host.location.search);
    const isolated = params.get('mode') === 'class' || params.get('challenge') === '1' || params.get('clean') === '1';
    let s = !isolated && sessions.get(key);
    if (!s) {
      s = openTask(mode,modes[mode]?.[0][0],start,0,shuffle(range(10)));
      if (mode === 'sheet') {
        const section = {4:'squares',7:'functions',9:'plane',11:'solid',12:'plane',13:'solid',17:'roots'}[n];
        s.ref = Math.max(0,referenceTabs.findIndex(([id])=>id===section));
      }
    }
    s.overlay = '';
    root.innerHTML = '<div class="cx" tabindex="-1"><div class="cx-body"></div><dialog class="cx-sheet" aria-label="Справка к задаче"></dialog></div>';
    const box = root.firstElementChild;
    const body = box.firstElementChild;
    const drawer = box.lastElementChild;

    let previousNumber;
    function render(focus) {
      if (!isolated) sessions.set(key,s);
      if (s.number !== previousNumber && (mode === 'ratios' || mode === 'match')) {
        previousNumber = s.number;
        host.dispatchEvent(new CustomEvent('base-contrast-open', {detail:{mode,number:s.number}}));
      }
      if (s.overlay) {
        drawer.innerHTML = overlayBody(s);
        if (!drawer.open) {
          drawer.showModal();
          drawer.scrollTop = 0;
        }
      } else {
        if (drawer.open) drawer.close();
        body.innerHTML = draw(s);
        if (s.done || s.caught || s.anchor) {
          body.querySelectorAll('.cx-work button').forEach(b => {b.disabled=true;});
        }
      }
      const scope = drawer.open ? drawer : body;
      if (focus) scope.querySelector('[data-cx="'+focus+'"]')?.focus({preventScroll:true});
    }

    function act(action) {
      const [op,arg,tag] = action.split(':');
      const locked = s.done || s.caught || s.anchor;
      let focus = action, reveal = false, reset = false;
      switch (op) {
        case 'tab':
        case 'task':
        case 'again':
        case 'next': {
          const tab = op === 'tab' ? arg : s.tab;
          const index = op === 'next' ? (s.index+1) % s.size : op === 'task' ? +arg : op === 'tab' ? (mode==='match' ? s.index : 0) : s.index;
          if (op==='tab' && tab===s.tab || op==='task' && index===s.index) return;
          const version = op==='again' ? s.version+1 : 0;
          const deck = tab==='blind' && index===0 && op!=='again' ? shuffle(range(10)) : s.deck;
          s = openTask(mode,tab,index,version,deck,s.match?.order);
          reset = true;
          if (op==='next') focus = 'task:'+s.index;
          break;
        }
        case 'point':
          if (s.lensOn) s.lens = arg;
          else if (!locked && s.pair) changeSelection(s,s.slot,arg);
          else if (!locked && s.match) s.slot = letters.indexOf(arg);
          break;
        case 'pick':
          if (locked) return;
          changeSelection(s,+arg,tag);
          break;
        case 'vote':
          if (locked) return;
          s.vote = +arg;
          s.message = '';
          break;
        case 'slot':
          if (locked) return;
          s.slot = +arg;
          break;
        case 'digit':
          if (locked) return;
          editDigit(s,arg);
          break;
        case 'check':
          if (locked) return;
          submit(s,check(s),isolated);
          reveal = true;
          break;
        case 'anchor':
          if (!s.anchor) return;
          s.anchor = false;
          submit(s,{correct:+arg===0, answer:s.inputs.join(''), code:+arg===0 ? '' : 'elimination_caught',
            message:(+arg===0 ? 'Верно. ' : 'Код совпал, признак требует проверки. ')+s.match.anchor.why[+arg]}, isolated);
          reveal = true;
          break;
        case 'hint':
          s.assisted = true;
          if (s.knots && !s.match) {
            s.lensOn = true;
            s.lens = points(s.knots)[0][3];
            focus = 'lens';
          } else s.overlay = 'hint';
          break;
        case 'tip':
          s.tip = s.match.hint.why[+arg];
          if (+arg === 0 && s.knots) {
            s.lensOn = true;
            s.lens = letters[s.slot];
          }
          break;
        case 'lens':
          s.lensOn = !s.lensOn;
          s.lens = s.lensOn ? points(s.knots)[0][3] : '';
          break;
        case 'sheet':
          s.usedRefSheet = true;
          s.overlay = 'sheet';
          break;
        case 'dismiss':
          focus = s.overlay;
          s.overlay = '';
          break;
        case 'ref': s.ref = +arg; break;
        case 'number': s.square = arg; break;
        case 'square':
          if (arg === 'С') s.square = '';
          else if (arg === '⌫') s.square = s.square.slice(0,-1);
          else s.square = (s.square.length<2 && s.square!=='0' ? s.square : '')+arg;
          break;
        default: return;
      }
      render(focus);
      if (reveal) {
        const target = body.querySelector('.cx-result');
        target.querySelector('button')?.focus({preventScroll:true});
        target.scrollIntoView({block:'nearest'});
      }
      if (reset) body.scrollIntoView({block:'start'});
    }

    drawer.addEventListener('cancel', event => {
      event.preventDefault();
      act('dismiss');
    });
    box.addEventListener('click', event => {
      const control = event.target.closest('[data-cx]');
      if (control) act(control.dataset.cx);
    });
    box.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      let action;
      if (event.target.matches('[role="button"]') && ['Enter',' '].includes(event.key)) {
        action = event.target.dataset.cx;
      } else if (/^[0-9.,]$/.test(event.key) || event.key==='Backspace') {
        const digit = event.key==='Backspace' ? '⌫' : event.key==='.' ? ',' : event.key;
        if ((mode==='sheet' || s.overlay==='sheet') && referenceTabs[s.ref][0]==='squares' && digit!==',') action = 'square:'+digit;
        else if (!s.overlay && (s.match || s.cards)) action = 'digit:'+digit;
      } else if (!s.overlay && event.key==='Enter' && (!event.target.dataset.cx || /^(slot|digit):/.test(event.target.dataset.cx))) {
        action = 'check';
      }
      if (action) {
        event.preventDefault();
        event.stopPropagation();
        act(action);
      }
    });
    render();
    box.focus({preventScroll:true});
  }

  host.BaseContrast = {mount};
})(typeof window === 'undefined' ? null : window);
