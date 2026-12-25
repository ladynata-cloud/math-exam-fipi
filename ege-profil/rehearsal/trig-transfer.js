// The same unit-circle conventions as the trigonometry lessons, with new data.
(function (root) {
  'use strict';
  const num = n => String(n).replace('-', '−').replace('.', ',');
  const frac = (a, b) => num(a * Math.sign(b)) + '/' + Math.abs(b);
  const position = degrees => ((degrees % 360) + 360) % 360;
  const quadrant = (x, y) => x > 0 ? (y > 0 ? 1 : 4) : (y > 0 ? 2 : 3);

  // The axes belong to the coordinate system. The short square marks the
  // projection of P onto Ox. Its two legs point towards O and P respectively.
  function circle(x, y, denominator) {
    const dx = Math.round(94 * x / denominator * 100) / 100;
    const dy = Math.round(-94 * y / denominator * 100) / 100;
    const px = +(140 + dx).toFixed(2), py = +(116 + dy).toFixed(2);
    const labelX = px + Math.sign(dx) * 13, labelY = py + Math.sign(dy) * 9 + 5;
    const horizontal = -Math.sign(dx) * 7, vertical = Math.sign(dy) * 7;
    const label = `Единичная окружность. Конечная точка P(${frac(x, denominator)}; ${frac(y, denominator)}). Пунктиром показаны проекции на оси.`;
    return `<svg viewBox="0 0 280 232" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
      <g fill="none" stroke="#26496a" stroke-width="1.5">
        <circle cx="140" cy="116" r="94" stroke="#6b879f"/>
        <path d="M17 116H261l-7 -4m7 4l-7 4M140 227V7l-4 7m4 -7l4 7"/>
        <path d="M${px} 116V${py}H140" stroke="#9e4212" stroke-dasharray="4 3"/>
        <path d="M${px} 116m${horizontal} 0v${vertical}h${-horizontal}"/>
        <path d="M140 116L${px} ${py}" stroke="#08665e" stroke-width="2.6"/>
      </g>
      <circle cx="${px}" cy="${py}" r="4" fill="#08665e"/>
      <g font-family="system-ui,sans-serif" font-size="15" fill="#17344d" text-anchor="middle">
        <text x="269" y="121">x</text><text x="159" y="20">y</text>
        <text x="${140 - Math.sign(dx) * 12}" y="${dy < 0 ? 136 : 107}">O</text>
        <text x="${labelX}" y="${labelY}" font-weight="bold">P</text>
      </g>
    </svg>`;
  }

  function trAngle(i) {
    const [degrees, reduced] = [[135, '3/4'], [-225, '−5/4'], [510, '17/6']][i];
    const value = num(degrees), answer = degrees / 180;
    return {
      title: 'Градусы и доли π', unit: '', answer,
      prompt: `Запиши поворот на ${value}° в виде kπ радиан. Введи только число k, сохрани знак и все полные обороты.`,
      mistake: [degrees / 360, 'Получилось число полных оборотов с дробной частью. Сколько раз по π радиан помещается в одном обороте? Учти это при переводе.'],
      methods: [
        [`Разделить ${value} на число градусов в половине оборота`, 'Число k показывает, сколько половин оборота совершено с учётом направления.'],
        [`Разделить ${value} на 360 и записать результат как k`, 'Один полный оборот равен 2π радиан. Чтобы найти коэффициент при π, нужна другая единица измерения.'],
        [`Умножить ${value} на 180`, 'Проверь этот способ на половине оборота. Для неё должно получиться k = 1.']
      ],
      steps: [
        ['Сколько четвертей оборота составляет исходный поворот? Учитывай знак.', `Раздели ${value} на 90. Дробное число четвертей допустимо.`, degrees / 90,
          `В повороте ${value}° содержится ${value}/90 четвертей оборота.`],
        ['Чему равен k?', 'Две четверти составляют половину оборота, то есть π радиан. Раздели число четвертей на два.', answer,
          `k = ${value}/180 = ${reduced}.`]
      ],
      solution: `Половина оборота равна 180°, или π радиан. Поэтому ${value}° = (${value}/180)π рад и k = ${reduced}.`
    };
  }

  const points = {
    sin: [[-4, 3, 5], [5, -12, 13], [-15, -8, 17]],
    cos: [[-3, -4, 5], [12, 5, 13], [-21, -20, 29]],
    tg: [[-12, 5, 13], [15, 8, 17], [-24, -7, 25]]
  };

  function coordinate(i, fn) {
    const [x, y, d] = points[fn][i];
    const sin = fn === 'sin', tangent = fn === 'tg';
    const target = sin ? 'ординату' : 'абсциссу';
    const axis = sin ? 'Oy' : 'Ox', dir = sin ? 'вертикальную' : 'горизонтальную';
    const part = sin ? y : x, other = sin ? x : y;
    const quarter = quadrant(x, y);
    const answer = tangent ? y / x : part / d;
    const first = ['В какой четверти лежит P? Введи номер от 1 до 4.',
      'Проследи, куда от начала координат нужно сдвинуться по горизонтали и по вертикали. Нумеруй четверти от верхней правой против часовой стрелки.',
      quarter, `Точка P находится ${x > 0 ? 'справа' : 'слева'} от Oy и ${y > 0 ? 'выше' : 'ниже'} Ox. Это ${quarter}-я четверть.`];
    return {
      title: {sin: 'Синус по точке', cos: 'Косинус по точке', tg: 'Тангенс по координатам'}[fn],
      unit: '', answer,
      prompt: `Конечная точка угла α на единичной окружности — P(${frac(x, d)}; ${frac(y, d)}). Найди ${fn} α.`,
      figure: circle(x, y, d),
      mistake: tangent ?
        [x / y, 'Получилось отношение x к y. Проверь порядок деления по формуле tg α = sin α / cos α. Какая из координат отвечает за синус?'] :
        [other / d, `Ты взял ${sin ? 'абсциссу' : 'ординату'}. Посмотри на проекцию точки P на ось ${axis} и проверь знак координаты.`],
      methods: tangent ? [
        ['Разделить ординату на абсциссу', 'Проверь, что абсцисса отлична от нуля. Тогда tg α = y/x.'],
        ['Разделить абсциссу на ординату', 'Так ты получишь котангенс. Вспомни, какая из функций стоит в числителе отношения sin α / cos α.'],
        ['Перемножить координаты', 'Для тангенса нужно отношение двух координат. Подумай, какая координата соответствует синусу.']
      ] : [
        [`Прочитать ${target} точки P`, `На единичной окружности ${fn} α показывает ${dir} координату точки.`],
        [`Взять ${sin ? 'абсциссу' : 'ординату'} точки P`, `Эта координата даёт ${sin ? 'косинус' : 'синус'}. Вспомни порядок в паре (cos α; sin α).`],
        ['Разделить ординату на абсциссу', 'Отношение этих координат даёт тангенс. Здесь достаточно одной координаты.']
      ],
      steps: tangent ? [
        first,
        ['Какая координата будет в знаменателе отношения sin α / cos α? Введи её значение.',
          'В паре (cos α; sin α) найди координату, стоящую на первом месте. Проверь, что она отлична от нуля.', x / d,
          `cos α = ${frac(x, d)} ≠ 0, значит, тангенс существует.`],
        ['Вычисли tg α.', `Раздели ${frac(y, d)} на ${frac(x, d)}. Сократи одинаковые знаменатели и проверь знак частного.`, answer,
          `tg α = ${frac(y, x)}.`]
      ] : [
        first,
        [`Введи ${fn} α.`, `Прочитай ${dir} координату по оси ${axis}. Запиши дробь вместе со знаком.`, answer,
          `${fn} α = ${frac(part, d)}.`]
      ],
      solution: tangent ?
        `Координаты точки P равны (cos α; sin α). При cos α ≠ 0 получаем tg α = (${frac(y, d)}) : (${frac(x, d)}) = ${frac(y, x)}.` :
        `В паре (cos α; sin α) выбираем ${target}. В ${quarter}-й четверти она ${part > 0 ? 'положительна' : 'отрицательна'}. Значит, ${fn} α = ${frac(part, d)}.`
    };
  }

  function table(i, fn) {
    const sine = fn === 'sin';
    const [degrees, coefficient, radical] = (sine ?
      [[-30, 4, 1], [135, 3, 2], [420, 4, 3]] :
      [[120, 8, 1], [315, 2, 2], [210, 3, 3]])[i];
    const normalized = position(degrees), quarter = Math.floor(normalized / 90) + 1;
    const reference = Math.min(normalized % 180, 180 - normalized % 180);
    const positive = sine ? quarter <= 2 : quarter === 1 || quarter === 4;
    const scale = coefficient + (radical === 1 ? '' : '√' + radical);
    const basic = radical === 1 ? '1/2' : '√' + radical + '/2';
    const sign = positive ? '' : '−';
    const given = `${fn}(${num(degrees)}°)`;
    const axis = sine ? 'Oy' : 'Ox';
    const answer = (positive ? 1 : -1) * coefficient * radical / 2;
    const referenceHint = [
      'Это острый угол первой четверти. Отсчитай его от положительного направления Ox.',
      `Вычти ${normalized}° из 180°.`,
      `Вычти 180° из ${normalized}°.`,
      `Вычти ${normalized}° из 360°.`
    ][quarter - 1];
    return {
      title: sine ? 'Табличный синус и знак' : 'Табличный косинус и знак', unit: '', answer,
      prompt: `Вычисли ${scale} · ${given}.`,
      mistake: [-answer, `Модуль верен. Отметь конечный луч угла ${num(degrees)}° и проверь знак координаты по оси ${axis}.`],
      methods: [
        ['Определить четверть, затем найти острый угол с осью Ox', 'Четверть подскажет знак, а острый угол даст табличное значение по модулю.'],
        [`Умножить угол под знаком ${fn} на ${scale}`, 'Множитель перед функцией относится к её значению. Сначала вычисли саму функцию.'],
        [`Заменить ${fn} на ${sine ? 'cos' : 'sin'}, сохранив угол и знак`, 'Синус и косинус отвечают за разные координаты точки. При переходе от одной функции к другой нужна формула приведения.']
      ],
      steps: [
        ['В какой четверти лежит конечный луч? Введи её номер.',
          `Приведи ${num(degrees)}° к промежутку от 0° до 360° без правого конца, добавляя или убирая полные обороты. Сравни с 90°, 180° и 270°.`, quarter,
          `Луч соответствует углу ${normalized}°. Это ${quarter}-я четверть.`],
        ['Какой острый угол в градусах образует этот луч с осью Ox?', referenceHint, reference,
          `Острый угол равен ${reference}°. По модулю ${given} равно ${basic}.`],
        ['Чему равно всё выражение?', `Проверь знак по оси ${axis} в ${quarter}-й четверти. Умножь табличное значение на ${scale}.`, answer,
          `${given} = ${sign}${basic}, поэтому ${scale} · (${sign}${basic}) = ${num(answer)}.`]
      ],
      solution: `Конечный луч соответствует ${normalized}° и лежит в ${quarter}-й четверти. Острый угол с осью Ox равен ${reference}°. Значит, ${given} = ${sign}${basic}. Получаем ${scale} · (${sign}${basic}) = ${num(answer)}.`
    };
  }

  function trCosSign(i) {
    const [y, d, quarter] = [[12, 13, 2], [-15, 17, 4], [-40, 41, 3]][i];
    const sign = quarter === 2 || quarter === 3 ? -1 : 1;
    const square = d * d - y * y, x = sign * Math.sqrt(square);
    const answer = x / d;
    return {
      title: 'Косинус по синусу и четверти', unit: '', answer,
      prompt: `Известно, что sin α = ${frac(y, d)}, а угол α лежит в ${quarter}-й четверти. Найди cos α.`,
      mistake: [-answer, `Модуль верен. В ${quarter}-й четверти точка расположена справа или слева от оси Oy? Проверь знак её абсциссы.`],
      methods: [
        ['Найти квадрат косинуса и выбрать знак по четверти', 'Квадрат определяет модуль. Знак косинуса определяется положением точки относительно оси Oy.'],
        ['Вычесть синус из единицы', 'В основном тригонометрическом тождестве стоят квадраты обеих функций. Возведи синус в квадрат.'],
        ['Записать в ответ разность 1 − sin² α', `Это квадрат косинуса. Извлеки корень и учти знак координаты x в ${quarter}-й четверти.`]
      ],
      steps: [
        ['Найди cos² α. Введи дробь.', `Вычти из 1 квадрат дроби ${frac(y, d)}. Представь единицу как ${d}²/${d}².`, square / (d * d),
          `cos² α = 1 − (${frac(y, d)})² = ${square}/${d * d}.`],
        ['Каким множителем, 1 или −1, нужно умножить модуль косинуса?', `Определи знак координаты x в ${quarter}-й четверти. Справа от Oy он положительный, слева отрицательный.`, sign,
          `В ${quarter}-й четверти точка лежит ${sign < 0 ? 'слева' : 'справа'} от Oy. Множитель равен ${num(sign)}.`],
        ['Чему равен cos α?', `Извлеки корень из числителя и знаменателя дроби ${square}/${d * d}. Учти знак, выбранный на предыдущем шаге.`, answer,
          `cos α = ${frac(x, d)}.`]
      ],
      solution: `cos² α = 1 − (${frac(y, d)})² = ${square}/${d * d}. Модуль косинуса равен ${Math.abs(x)}/${d}. В ${quarter}-й четверти косинус ${sign < 0 ? 'отрицателен' : 'положителен'}, значит, cos α = ${frac(x, d)}.`
    };
  }

  function trDouble(i) {
    const [angle, coefficient] = [[37, 2], [68, 8], [31, 11]][i];
    const complement = 90 - angle, twice = 2 * angle, answer = coefficient * 2;
    const denominator = `sin ${angle}° · sin ${complement}°`;
    return {
      title: 'Синус двойного угла', unit: '', answer,
      prompt: `Вычисли ${coefficient} · sin ${twice}° / (${denominator}).`,
      mistake: [coefficient, 'Получился только множитель из условия. Вспомни, какой числовой множитель стоит перед произведением синуса и косинуса в формуле sin 2α.'],
      methods: [
        [`Раскрыть sin ${twice}° по формуле двойного угла`, 'Сопоставь угол в числителе с первым углом в знаменателе. Второй угол дополняет первый до 90°.'],
        [`Заменить sin ${twice}° на 2 · sin ${angle}°`, 'В формуле синуса двойного угла есть ещё один множитель. Проверь предложенное правило для угла 45°.'],
        ['Сократить синусы разных углов', 'Сокращать можно одинаковые ненулевые множители. Запиши числитель и знаменатель через один угол.']
      ],
      steps: [
        [`При каком остром угле α выполняется sin ${complement}° = cos α? Введи градусы.`,
          `Воспользуйся равенством sin β = cos(90° − β). Подставь β = ${complement}°.`, angle,
          `sin ${complement}° = cos ${angle}°. Обе функции в знаменателе положительны.`],
        [`Во сколько раз sin ${twice}° больше произведения sin ${angle}° · cos ${angle}°?`,
          `Заметь, что ${twice}° = 2 · ${angle}°. Вспомни коэффициент перед произведением в формуле sin 2α.`, 2,
          `sin ${twice}° = 2 · sin ${angle}° · cos ${angle}°.`],
        ['Чему равно всё выражение?', `Сократи ненулевое произведение синуса и косинуса. Умножь оставшийся коэффициент на ${coefficient}.`, answer,
          `Получаем ${coefficient} · 2 = ${answer}.`]
      ],
      solution: `Углы в знаменателе острые, поэтому оба множителя положительны. Заменим sin ${complement}° на cos ${angle}°. Из равенства sin ${twice}° = 2 · sin ${angle}° · cos ${angle}° после сокращения получаем ${coefficient} · 2 = ${answer}.`
    };
  }

  const bank = {
    trAngle, trSin: i => coordinate(i, 'sin'), trCos: i => coordinate(i, 'cos'),
    trSinTable: i => table(i, 'sin'), trCosTable: i => table(i, 'cos'),
    trTangent: i => coordinate(i, 'tg'), trCosSign, trDouble
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = bank;
  else Object.assign(root.ProfileRehearsals ||= {}, bank);
})(globalThis);
