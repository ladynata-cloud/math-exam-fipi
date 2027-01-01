// Two short, independent entry checks. Nothing here grades an unfinished answer.
(function (global) {
  'use strict';

  // Every lesson ID is a real /ege-baza/path/ route. The two arithmetic tasks
  // have the same exam number but different skill IDs and different bridges.
  const item = (id, number, lesson, answer, traps, diagram) =>
    ({ id, number, lesson, answer, traps, diagram });
  const modes = {
    basic: [
      item('diag_b01_buses', 1, 'practice-transport', 7, {
        down: [6], part: [6.1, 6.2, 6.17, 6.18], division: [5, 8]
      }),
      item('diag_b14_dec', 14, 'practice-decimal-division', 41.8, {
        order: [62.5], decimals: [5.8, 2.2]
      }),
      item('diag_b04_neg', 4, 'practice-electric', 31, {
        square: [-1], product: [1, -31], double: [23]
      }),
      item('diag_b14_frac', 14, 'practice-fraction-expression', 7, {
        denominators: [24], brackets: [9.75], numerators: [4]
      }),
      item('diag_b05_prob', 5, 'practice-probability-opposite', 0.72, {
        opposite: [0.28], count: [18], hundredths: [0.7, 0.36, 0.18]
      }),
      item('diag_b15_pct', 15, 'practice-percent-chain', 1980, {same: [2000]}),
      item('diag_b07_slope', 7, 'practice-graph-slope', 0.5, {
        swapped: [2], difference: [-0.5, 0]
      }, 'slope'),
      item('diag_b09_grid', 9, 'practice-grid-parallelogram', 6, {half: [12], span: [9, 18]}, 'grid'),
      item('diag_b17_lin', 17, 'equations-brackets', 6, {
        minus: [0], quotient: [-6], factor: [4.5]
      }),
      item('diag_b21_cuts', 21, 'practice-mushroom-count', 11, {pieces: [12], cuts: [10]})
    ],
    advanced: [
      item('diag_g12_midline', 12, 'triangle', 9, {ratio: [18], trapezoid: [27]}, 'midline'),
      item('diag_g11_liquid', 11, 'practice-pour', 12, {radius: [24], wider: [96, 192]}),
      item('diag_g16_powlog', 16, 'practice-log-value', 30, {powers: [11, 35], one: [6]}),
      item('diag_g17_root', 17, 'practice-radical-equation', 5, {extra: [-3], vieta: [-5, 3]}),
      item('diag_g18_axis', 18, 'numberline', 2, {odd: [3], reciprocal: [4]}, 'axis'),
      item('diag_g19_div15', 19, 'practice-digits-multiple', null, {}),
      item('diag_g20_avgspeed', 20, 'practice-average-speed', 78, {mean: [75], equal: [72]}),
      item('diag_g21_mushrooms', 21, 'practice-mushroom-count', 19, {
        species: [11], bound: [18, 20, 12]
      })
    ]
  };

  // These three concepts have their own interactive model inside a broader
  // lesson. Link to that exact activity instead of an unrelated first example.
  const experience = ['diag_b09_grid', 'diag_b21_cuts', 'diag_g12_midline'];

  // The first column groups distinct gaps. The second names a real short
  // practice set. Its own return handler understands the same-origin "from".
  const bridges = {
    division: ['division', 'delenie-ugolkom', 'trial-digit'],
    order: ['order', 'rentgen'],
    decimals: ['decimals', 'delenie-ugolkom', 'decimal-shift'],
    square: ['negatives', 'otricatelnye-chisla', 'powers'],
    product: ['negatives', 'otricatelnye-chisla', 'mix'],
    double: ['powers', 'otricatelnye-chisla', 'powers'],
    denominators: ['fractions', 'obyknovennye-drobi', 'lcm-denom'],
    brackets: ['fractions', 'obyknovennye-drobi', 'lcm-denom'],
    numerators: ['fractions', 'obyknovennye-drobi', 'lcm-denom'],
    hundredths: ['decimals', 'delenie-ugolkom', 'decimal-tail'],
    difference: ['negatives', 'otricatelnye-chisla', 'minus-minus'],
    minus: ['negatives', 'otricatelnye-chisla', 'brackets'],
    quotient: ['negatives', 'otricatelnye-chisla', 'mix'],
    vieta: ['negatives', 'otricatelnye-chisla', 'brackets'],
    odd: ['negatives', 'otricatelnye-chisla', 'powers'],
    reciprocal: ['negatives', 'otricatelnye-chisla', 'mix']
  };

  const complete = raw => /^-?\d+(?:,\d+)?$/.test(raw);
  function checkDigits(raw) {
    if (!/^\d+$/.test(raw)) return 'integer';
    if (raw.length === 3) return 'crossed';
    if (raw.length !== 5) return 'length';
    let next = 0;
    for (const digit of raw) {
      const pos = '74513625'.indexOf(digit, next);
      if (pos < 0) return 'reordered';
      next = pos + 1;
    }
    const n = Number(raw);
    if (n % 15 === 0) return 'correct';
    if (n % 5 === 0) return 'byFive';
    return n % 3 === 0 ? 'byThree' : 'neither';
  }

  function evaluate(task, raw) {
    if (raw === '') return 'skip';
    if (!complete(raw)) return 'incomplete';
    if (task.id === 'diag_g19_div15') return checkDigits(raw);
    const value = Number(raw.replace(',', '.'));
    if (value === task.answer) return 'correct';
    return Object.keys(task.traps).find(code => task.traps[code].includes(value)) || 'other';
  }

  function linkToPractice(mode, id, bridge) {
    const [, trainer, trap] = bridge;
    const query = new URLSearchParams({from: '/ege-baza/?diagnostic=' + mode + '&resume=1&focus=' + id});
    if (trainer === 'rentgen') return '/likbez/rentgen-scheta.html?autostart=1&' + query;
    query.set('trap', trap);
    query.set('count', '5');
    if (trainer === 'otricatelnye-chisla') query.set('mode', trap === 'mix' ? 'blind' : 'pairs');
    return '/trainers/' + trainer + '-trainer.html?' + query;
  }

  // Prompts deliberately leave the direction of rounding, the changing base
  // and the order of operations for the pupil to discover.
  const ru = {
    basic: 'Экспресс-разведка основы', advanced: 'Разведка на 5',
    tasks: {
      diag_b01_buses: ['Места в автобусах', 'В лагере 173 человека. В каждом автобусе 28 пассажирских мест. Сколько автобусов нужно, чтобы перевезти всех за один рейс? Укажите наименьшее число.'],
      diag_b14_dec: ['Десятичные дроби', 'Вычислите 1,8 + 3,2 : 0,08.'],
      diag_b04_neg: ['Подстановка в формулу', 'Вычислите E = m² − 3k при m = −4 и k = −5.'],
      diag_b14_frac: ['Обыкновенные дроби', 'Вычислите (5/6 − 1/4) · 12.'],
      diag_b05_prob: ['Билеты', 'Из 25 билетов в 7 есть вопрос по логарифмам. Один билет выбирают наугад. Какова вероятность, что в нём нет вопроса по логарифмам?'],
      diag_b15_pct: ['Два изменения цены', 'Товар стоил 2000 рублей. Сначала цену повысили на 10%, затем новую цену снизили на 10%. Сколько рублей стоит товар теперь?'],
      diag_b07_slope: ['Наклон прямой', 'Прямая проходит через точки (−1; −1) и (3; 1). Найдите её угловой коэффициент.'],
      diag_b09_grid: ['Площадь на сетке', 'Найдите площадь треугольника на сетке с клетками 1 × 1.'],
      diag_b17_lin: ['Линейное уравнение', 'Найдите корень уравнения 11 − 2(x − 3) = 5.'],
      diag_b21_cuts: ['Распилы', 'На палке отмечены красные и синие линии. Они не совпадают. Если пилить только по красным, получится 7 кусков. Если только по синим, получится 5. Сколько кусков получится по всем линиям?'],
      diag_g12_midline: ['Средняя линия', 'Площадь треугольника ABC равна 36. DE — средняя линия, параллельная AB. Найдите площадь треугольника CDE.'],
      diag_g11_liquid: ['Два цилиндра', 'Высота столба воды в цилиндре равна 48 см. Всю воду перелили в цилиндр с вдвое большим диаметром. На какой высоте в сантиметрах теперь находится уровень воды?'],
      diag_g16_powlog: ['Степень и логарифм', 'Вычислите 5^(1 + log₅ 6).'],
      diag_g17_root: ['Уравнение с корнем', 'Решите уравнение √(2x + 15) = x. Если корней несколько, запишите меньший.'],
      diag_g18_axis: ['Числа на оси', 'При −1 < a < 0 укажите номер наибольшего числа среди следующих четырёх.\n1) a        2) a²        3) a³        4) 1/a'],
      diag_g19_div15: ['Делимость', 'Вычеркните из числа 74513625 три цифры так, чтобы оставшееся число делилось на 15. Запишите одно такое пятизначное число.'],
      diag_g20_avgspeed: ['Средняя скорость', 'Первые 120 км автомобиль ехал со скоростью 60 км/ч, следующие 270 км со скоростью 90 км/ч. Найдите среднюю скорость на всём пути в км/ч.'],
      diag_g21_mushrooms: ['Грибы', 'В корзине 30 грибов, только рыжики и грузди. Среди любых 12 есть хотя бы один рыжик, а среди любых 20 хотя бы один груздь. Сколько в корзине рыжиков?']
    },
    diagrams: {
      slope: 'Прямая проходит через точки (−1; −1) и (3; 1).',
      grid: 'Вершины треугольника в клетках от левого нижнего угла сетки — (1; 1), (5; 1) и (7; 4).',
      midline: 'D и E — середины сторон AC и BC. Выделен треугольник CDE.',
      axis: 'Точка a между −1 и 0.'
    },
    firstStep: {
      diag_b01_buses: 'Сравните число мест в шести автобусах со 173 пассажирами.',
      diag_b14_dec: 'Начните с деления 3,2 на 0,08. Как превратить делитель в целое число?',
      diag_b04_neg: 'Подставьте −4 и −5 в скобках. Посчитайте квадрат отдельно.',
      diag_b14_frac: 'Выразите обе дроби в двенадцатых и вычтите числители.',
      diag_b05_prob: 'Из всех 25 билетов уберите 7. Какую долю составляют оставшиеся?',
      diag_b15_pct: 'Сначала прибавьте десятую часть цены. От какой суммы теперь брать скидку?',
      diag_b07_slope: 'Посчитайте шаги вправо и вверх между точками. Сколько подъёма приходится на один шаг вправо?',
      diag_b09_grid: 'Выберите горизонтальную сторону основанием. Сколько рядов клеток над ней до вершины?',
      diag_b17_lin: 'Раскройте скобки. Какой знак получится у произведения −2 и −3?',
      diag_b21_cuts: 'Проверьте на трёх кусках. Сколько распилов понадобится?',
      diag_g12_midline: 'Сравните длины DE и AB. Во сколько раз изменилась и высота малого треугольника?',
      diag_g11_liquid: 'Запишите площадь дна через радиус. Как она изменится при удвоении диаметра?',
      diag_g16_powlog: 'Разложите степень в произведение степеней с основанием 5.',
      diag_g17_root: 'Какие значения может принимать квадратный корень? Проверьте каждый ответ подстановкой.',
      diag_g18_axis: 'Возьмите a = −0,5. Какой из четырёх вариантов положителен?',
      diag_g19_div15: 'Оставьте последнюю пятёрку. Выберите ещё четыре цифры слева так, чтобы сумма всех пяти делилась на три.',
      diag_g20_avgspeed: 'Разделите 120 на 60 и 270 на 90. Сколько времени заняла вся поездка?',
      diag_g21_mushrooms: 'Можно ли набрать 12 груздей? А 20 рыжиков? Сравните два ограничения с общим числом грибов.'
    },
    advice: {
      down: 'В шести автобусах 168 мест. Где поедут ещё пять человек?',
      part: 'Число автобусов должно быть целым. Сравните 6 · 28 с числом пассажиров.',
      division: 'Проверьте деление 173 на 28. Вычтите из 173 число мест в шести автобусах. Сколько человек осталось?',
      order: 'Так получится, если сложить 1,8 и 3,2 до деления. Сначала разделите 3,2 на 0,08.',
      decimals: 'Проверьте перенос запятой. Умножьте оба числа в делении на 100 и вычислите 320 : 8.',
      square: 'Ответ −1 получается из −16 + 15. Запишите (−4)² как (−4) · (−4) и проверьте знак.',
      product: 'Посчитайте два слагаемых по отдельности. Какой знак у (−4)² и какой у −3 · (−5)?',
      double: 'Проверьте, что получилось в квадрате. (−4)² означает (−4) · (−4), а удвоение даёт другое число.',
      denominators: 'Если вычесть числители и знаменатели отдельно, получится 4/2. Сначала выразите обе дроби в двенадцатых.',
      brackets: 'Из 10 вычли лишь 1/4. Умножьте на 12 и вторую дробь в скобках.',
      numerators: 'Сравните 5/6 с 5/12. Во сколько раз нужно увеличить числитель, чтобы сохранить значение дроби?',
      opposite: 'Доля 7/25 относится к билетам с логарифмами. Сколько билетов осталось?',
      count: '18 — число подходящих билетов. Какую долю всех билетов они составляют?',
      hundredths: 'Для билетов без логарифмов получаем 18/25. Умножьте числитель и знаменатель на 4.',
      same: 'После повышения товар стоил 2200 рублей. Возьмите скидку 10% от этой цены.',
      swapped: 'Отношение 4 : 2 даёт шаг по горизонтали на единицу подъёма. Для наклона нужен подъём на единицу шага вправо.',
      difference: 'Слева направо прямая поднимается. Вычислите 1 − (−1) и разделите на 3 − (−1).',
      half: '4 · 3 — площадь параллелограмма. Какую часть занимает треугольник с той же высотой и основанием?',
      span: 'Размах по горизонтали равен шести клеткам. Посчитайте клетки только вдоль нижней стороны треугольника.',
      minus: 'Проверьте знак последнего слагаемого при раскрытии скобок. Чему равно −2 · (−3)?',
      quotient: 'После раскрытия скобок получается −2x = −12. Проверьте знак частного.',
      factor: 'Проверьте, умножены ли на −2 оба слагаемых в скобках, включая −3.',
      pieces: '7 и 5 — числа кусков. Сколько распилов нужно для каждого из этих двух результатов?',
      cuts: '10 — число линий. Сколько кусков было до первого распила?',
      ratio: 'Вдвое уменьшились и основание, и высота. Сколько раз нужно разделить площадь на 2?',
      trapezoid: '27 — площадь трапеции ABED. Вычтите её из площади всего треугольника.',
      radius: 'При удвоении радиуса площадь дна увеличивается в 2² раза. Во сколько раз упадёт уровень?',
      wider: 'Вы получили уровень выше исходного. Сравните площади дна, объём воды одинаков.',
      powers: 'Разложите степень в произведение 5¹ · 5^(log₅ 6). Чему равен второй множитель?',
      one: '6 — значение 5^(log₅ 6). Учтите ещё единицу в показателе степени.',
      extra: 'Подставьте −3 в исходное уравнение. Слева получится √9 = 3, справа −3.',
      vieta: 'После возведения в квадрат перенесите оба слагаемых влево. Проверьте знаки в x² − 2x − 15.',
      odd: 'При отрицательном a куб остаётся отрицательным. Найдите положительное число среди четырёх вариантов.',
      reciprocal: 'Число 1/a отрицательно. Проверьте знак каждого варианта при a = −0,5.',
      integer: 'В ответе должны остаться пять цифр без запятой или знака.',
      crossed: 'Вы ввели три цифры. Запишите пять цифр, которые остались после вычёркивания.',
      length: 'Из восьми цифр вычеркните ровно три. Сколько должно остаться?',
      reordered: 'Прочитайте свои цифры слева направо в числе 74513625. Менять их порядок нельзя.',
      byFive: 'Последняя цифра подходит для деления на 5. Сложите цифры и проверьте делимость суммы на 3.',
      byThree: 'Число делится на 3. Какую цифру нужно оставить последней для делимости на 5?',
      neither: 'Проверьте два признака. Последняя цифра должна быть 5, а сумма цифр должна делиться на 3.',
      mean: '75 — среднее двух скоростей. На участки ушло 2 и 3 часа. Разделите весь путь на общее время.',
      equal: '72 получилось бы при равных расстояниях. Здесь участки 120 и 270 км. Найдите время на каждом.',
      species: '11 — число груздей. Сколько из 30 грибов осталось рыжиками?',
      bound: 'Если бы груздей было 12, можно было бы взять 12 грибов без рыжиков. Какое ограничение даёт второе условие?',
    },
    practice: {
      division: 'Деление уголком', order: 'Рентген счёта', decimals: 'Десятичные дроби',
      negatives: 'Отрицательные числа', fractions: 'Общий знаменатель', powers: 'Знак степени'
    },
    index: ({step, total}) => 'Задача ' + step + ' из ' + total,
    answer: 'Ваш ответ', remove: 'Стереть цифру',
    minus: 'Сменить знак', decimal: 'Запятая', back: 'Назад', next: 'Дальше',
    skip: 'Пропустить', ready: 'К проверке', review: 'Проверьте ответы', finish: 'Построить маршрут',
    invalid: 'Допишите число или нажмите «Пропустить».', empty: 'Введите ответ или пропустите задачу.',
    checkLater: 'Разбор появится после всей проверки.', skipped: 'Пропущено', unanswered: 'Без ответа',
    answered: 'Ответ записан', pending: 'Ещё не открыто', restart: 'Пройти заново',
    correct: 'Решено самостоятельно', gap: 'Сначала проверьте вычисления', topics: 'Что повторить в ЕГЭ',
    unknown: 'Не проверялись', report: 'Ваш маршрут', result: 'Верно', revisit: 'Открыть урок',
    count: 'Рентген счёта · 8 примеров', sheetUsed: 'С формулами', repeat: 'Решить ещё раз',
    retry: 'Проверить себя', done: 'Вернуться к маршруту', success: 'Теперь верно!',
    session: 'Повтор без изменения результата проверки',
    blocked: 'Браузер не сохраняет ответы. Закрытие страницы прервёт работу.',
    note: 'Это срез по нескольким темам. По нему нельзя определить оценку за экзамен.',
    noAnswers: 'Нет ответов для проверки',
    reviewHelp: 'Нажмите на строку, чтобы изменить ответ. Пустые строки останутся без оценки.'
  };

  function draw(key) {
    if (!key) return '';
    const grid = '<defs><pattern id="diag-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" stroke="#a5c6ca" fill="none" stroke-width="1.2"/></pattern></defs><path fill="url(#diag-grid)" d="M20 0H221V101H20Z"/>';
    const drawings = {
      slope: grid + '<path d="M15 60H228M100 105V0" stroke="currentColor"/><path d="M222 56L228 60L222 64M96 6L100 0L104 6" fill="none" stroke="currentColor"/><path d="M40 100L220 10" stroke="#00756e" stroke-width="2.5"/><circle cx="80" cy="80" r="4"/><circle cx="160" cy="40" r="4"/><text x="228" y="75">x</text><text x="108" y="11">y</text><text x="116" y="74">1</text><text x="89" y="44">1</text>',
      grid: grid + '<path d="M40 80H120L160 20Z" fill="#36bfad" fill-opacity=".25" stroke="#00756e" stroke-width="2.5"/>',
      midline: '<path d="M120 14L30 94H210Z" stroke="currentColor" fill="none" stroke-width="2"/><path d="M120 14L75 54H165Z" stroke="#00756e" fill="#36bfad" fill-opacity=".25" stroke-width="2.5"/><text x="16" y="98">A</text><text x="214" y="98">B</text><text x="115" y="11">C</text><text x="59" y="53">D</text><text x="170" y="53">E</text><text x="82" y="80">S(ABC) = 36</text>',
      axis: '<path d="M6 30H234L228 26M234 30L228 34M40 25V35M120 25V35M200 25V35" stroke="currentColor" stroke-width="1.5" fill="none"/><circle cx="88" cy="30" r="4" fill="#00756e"/><text x="31" y="50">−1</text><text x="116" y="50">0</text><text x="196" y="50">1</text><text x="84" y="20">a</text>'
    };
    return `<svg class="bd-figure" viewBox="0 0 240 ${key === 'axis' ? 58 : 108}" role="img" aria-label="${ru.diagrams[key]}" fill="currentColor" font-size="13">${drawings[key]}</svg>`;
  }

  // A draft may end in a comma or consist solely of a minus. Only complete
  // numbers can move to review. Never trim a five-digit subsequence to a number.
  function enter(value, key) {
    if (key === 'Backspace') return value.slice(0, -1);
    if (key === 'Delete') return '';
    if (key === '-') return value.startsWith('-') ? value.slice(1) : '-' + value;
    if (value.length >= 12) return value;
    if ((key === ',' || key === '.') && !value.includes(',')) {
      return value + (value === '' || value === '-' ? '0,' : ',');
    }
    return /^\d$/.test(key) ? value + key : value;
  }

  const emptyState = () => ({ index: 0, answers: {}, used: {}, stage: 'question' });
  function restore(key, items) {
    const saved = JSON.parse(global.localStorage.getItem(key));
    const state = emptyState();
    if (!saved) return state;
    if (Number.isInteger(saved.index) && items[saved.index]) state.index = saved.index;
    let valid = true;
    for (const {id} of items) {
      const value = saved.answers?.[id];
      if (typeof value === 'string' && /^-?(?:\d+(?:,\d*)?)?$/.test(value) && value.length <= 13) {
        state.answers[id] = value;
      }
      if (value && !complete(state.answers[id] || '')) valid = false;
      if (saved.used?.[id] === true) state.used[id] = true;
    }
    if (valid && ['review', 'report'].includes(saved.stage)) state.stage = saved.stage;
    return state;
  }

  const keyLabels = { '-': ['±', ru.minus], ',': [',', ru.decimal], Backspace: ['⌫', ru.remove] };
  const keypad = ['1','2','3','4','5','6','7','8','9','0',',','-','Backspace'].map(key => {
    const [label, name] = keyLabels[key] || [key, key];
    return `<button type="button" data-bd-key="${key}" aria-label="${name}">${label}</button>`;
  }).join('');
  const btn = (action, label, main = false) =>
    `<button type="button" data-bd-action="${action}" ${main ? 'class="bd-primary"' : ''}>${label}</button>`;
  const progressLabel = (index, total) => ru.index({step:index + 1, total});
  let current = null;

  function mount(root, mode) {
    if (!Object.hasOwn(modes, mode)) return;
    const items = modes[mode];
    const total = items.length;
    const params = new URLSearchParams(global.location.search);
    const isolated = params.get('clean') === '1' || params.get('mode') === 'class' || params.get('challenge') === '1';
    const storageKey = 'mathexam_base_diagnostic_v1_' + mode;
    let state = emptyState(), blocked = false;
    if (!isolated) {
      try { state = restore(storageKey, items); }
      catch { blocked = true; }
    }
    const area = document.createElement('section');
    area.className = 'base-diagnostic';
    root.replaceChildren(area);
    const active = () => items[state.index];
    let retry = null;
    const isQuestion = () => retry !== null || state.stage === 'question';
    function save() {
      if (isolated || blocked) return;
      try { global.localStorage.setItem(storageKey, JSON.stringify(state)); }
      catch { blocked = true; }
    }
    const shown = () => area.isConnected && !area.closest('dialog:not([open])') && isQuestion();
    current = {
      question: () => shown() ? ru.tasks[active().id][1] : '',
      mark() {
        if (!shown() || retry !== null || isolated) return;
        state.used[active().id] = true;
        save();
      }
    };
    const answer = task => state.answers[task.id] || '';
    const status = task => answer(task) ? ru.answered : task.id in state.answers ? ru.skipped : ru.pending;
    const value = () => retry ?? answer(active());
    function show(html, target = '[data-bd-focus]') {
      area.innerHTML = html + (blocked ? `<p class="bd-warning">${ru.blocked}</p>` : '');
      const focus = area.querySelector(target);
      if (focus) {
        focus.focus({preventScroll:true});
        // Scroll only the open worksheet, never the underlying course.
        const scroller = area.closest('dialog');
        if (scroller) scroller.scrollTop = 0;
        if (target !== '[data-bd-focus]') focus.scrollIntoView?.({block:'nearest'});
      }
    }
    function display(message = '') {
      const box = area.querySelector('[data-bd-value]');
      box.textContent = value().replace('-', '−') || '…';
      area.querySelector('[data-bd-note]').textContent = message;
      const step = area.querySelector('[aria-current="step"]');
      if (step) step.setAttribute('aria-label', progressLabel(state.index, total) + ' · ' + status(active()));
    }
    function question() {
      const task = active();
      const [title, prompt] = ru.tasks[task.id];
      const again = retry !== null;
      const steps = items.map((t, i) => `<button type="button" data-bd-action="go-${i}" aria-label="${progressLabel(i,total)} · ${status(t)}" ${i === state.index ? 'aria-current="step"' : ''} class="${answer(t) ? 'bd-filled' : ''}">${i + 1}</button>`).join('');
      const nav = again ? btn('done',ru.done) + btn('check',ru.retry,true)
        : (state.index ? btn('back',ru.back) : '') + btn('skip',ru.skip) +
          btn('next',state.index === total - 1 ? ru.ready : ru.next,true);
      show(`
        <div class="bd-label"><strong>${ru[mode]}</strong><span>${again ? ru.session : progressLabel(state.index,total)}</span></div>
        ${again ? '' : `<div class="bd-steps">${steps}</div>`}
        <h2 data-bd-focus tabindex="-1">№${task.number} · ${title}</h2>
        <p class="bd-prompt">${prompt}</p>
        ${draw(task.diagram)}
        <div class="bd-answer"><span>${ru.answer}</span><span role="textbox" aria-label="${ru.answer}" aria-readonly="true" tabindex="0" data-bd-value aria-live="polite"></span></div>
        <div class="bd-keys">${keypad}</div>
        <div class="bd-nav">${nav}</div>
        <p class="bd-warning" data-bd-note role="status"></p>
        ${again ? '' : `<p class="bd-muted">${ru.checkLater}</p>`}
      `);
      display();
    }
    function review() {
      const rows = items.map((task, index) =>
        btn('go-' + index, `<span>№${task.number} · ${ru.tasks[task.id][0]}</span><strong>${answer(task) || ru.unanswered}</strong>`)).join('');
      show(`<h2 data-bd-focus tabindex="-1">${ru.review}</h2>
        <p class="bd-muted">${ru.reviewHelp}</p><div class="bd-review">${rows}</div>
        <div class="bd-nav">${btn('back', ru.back)}${btn('finish', ru.finish, true)}</div>`);
    }
    function report(focusId) {
      const groups = {gap: [], topics: [], unknown: [], correct: []};
      const gaps = new Set();
      items.forEach((task, index) => {
        const code = evaluate(task, answer(task));
        const route = bridges[code];
        const group = code === 'skip' ? 'unknown' : code === 'correct' ? 'correct' : route ? 'gap' : 'topics';
        if (route) gaps.add(route[0]);
        const lesson = '/ege-baza/path/index.html' + (experience.includes(task.id) ? '?experience=1' : '') + '#lesson=' + task.lesson;
        const advice = code === 'correct' ? '' : ru.advice[code] || ru.firstStep[task.id];
        const focus = task.id === focusId;
        groups[group].push(`<article data-bd-id="${task.id}" tabindex="-1" ${focus ? 'class="bd-return"' : ''}>
          <h4>№${task.number} · ${ru.tasks[task.id][0]}</h4>
          <p class="bd-muted">${answer(task) ? ru.answer + ' · ' + answer(task) : ru.skipped}${state.used[task.id] ? ' · ' + ru.sheetUsed : ''}</p>
          ${advice ? `<p>${advice}</p>` : ''}
          <div class="bd-links">
            ${!isolated && route ? `<a href="${linkToPractice(mode, task.id, route)}">${ru.practice[route[0]]}</a>` : ''}
            ${isolated || code === 'correct' ? '' : `<a href="${lesson}">${ru.revisit}</a>`}
            ${btn('retry-' + index, ru.repeat)}
          </div></article>`);
      });
      const attempts = total - groups.unknown.length;
      const first = items.find(task => bridges[evaluate(task, answer(task))]);
      const xray = !isolated && gaps.size > 1 ? `<a class="bd-xray" href="${linkToPractice(mode, first.id, bridges.order)}">${ru.count}</a>` : '';
      const blocks = Object.entries(groups).map(([key, cards]) => cards.length ?
        `<section><h3>${ru[key]} · ${cards.length}</h3>${key === 'gap' ? xray : ''}${cards.join('')}</section>` : '').join('');
      const focus = items.some(t => t.id === focusId) ? `[data-bd-id="${focusId}"]` : undefined;
      show(`<h2 tabindex="-1" data-bd-focus>${ru.report}</h2>
        <div class="bd-label"><strong>${attempts ? ru.result + ' · ' + groups.correct.length + ' / ' + attempts : ru.noAnswers}</strong><span>${ru.skipped} · ${groups.unknown.length}</span></div>
        <p class="bd-muted">${ru.note}</p>
        <div class="bd-report">${blocks}</div>${btn('restart', ru.restart)}`, focus);
    }
    function render() {
      if (isQuestion()) question();
      else if (state.stage === 'review') review();
      else report(params.get('resume') === '1' ? params.get('focus') : null);
    }
    function finish() {
      if (state.stage !== 'review') return;
      state.stage = 'report';
      save();
      if (!isolated) {
        for (const task of items) {
          const raw = answer(task);
          if (!raw) continue;
          const code = evaluate(task, raw);
          const detail = {
            source:'diagnostic', skill:task.id, number:task.number, answer:raw,
            correct:code === 'correct', assisted:false, usedRefSheet:!!state.used[task.id],
            detectedTrapId:code === 'correct' ? null : code
          };
          global.dispatchEvent(new CustomEvent('base-practice', {detail}));
        }
      }
      report();
    }
    function input(key) {
      if (!isQuestion()) return;
      const next = enter(value(), key);
      if (retry !== null) retry = next;
      else {
        state.answers[active().id] = next;
        save();
      }
      display();
    }
    function action(command) {
      const [name, index] = command.split('-');
      if (name === 'retry') {
        state.index = Number(index);
        retry = '';
        return question();
      }
      if (name === 'done') {
        retry = null;
        return report(active().id);
      }
      if (name === 'check') {
        const result = evaluate(active(), value());
        return display(result === 'correct' ? ru.success : result === 'skip' ? ru.empty :
          result === 'incomplete' ? ru.invalid : ru.advice[result] || ru.firstStep[active().id]);
      }
      if (name === 'finish') return finish();
      if (name === 'restart') state = emptyState();
      else {
        if (name === 'skip') state.answers[active().id] = '';
        else if (value() && !complete(value())) return display(ru.invalid);
        if (name === 'next' && !value()) return display(ru.empty);
        if (name === 'go') state.index = Number(index);
        if (name === 'back' && state.stage !== 'review') state.index--;
        state.stage = 'question';
        if (name === 'next' || name === 'skip') {
          if (state.index === total - 1) state.stage = 'review';
          else state.index++;
        }
      }
      save();
      render();
    }
    area.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-bd-key')) input(button.dataset.bdKey);
      else if (button.hasAttribute('data-bd-action')) action(button.dataset.bdAction);
    });
    area.addEventListener('keydown', event => {
      if (!isQuestion() || event.metaKey || event.altKey || event.ctrlKey) return;
      const key = event.key;
      if (/^([0-9.,-]|Delete|Backspace)$/.test(key)) {
        event.preventDefault();
        input(key);
      } else if (key === 'Enter' && !event.target.closest('button,a')) {
        event.preventDefault();
        action(retry === null ? 'next' : 'check');
      }
    });
    render();
  }

  global.BaseDiagnostic = {
    mount,
    currentQuestion: () => current?.question() || '',
    markSheet: () => current?.mark()
  };
})(window);
