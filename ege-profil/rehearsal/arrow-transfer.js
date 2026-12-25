// Vector warm-up. For a graphical answer the pupil enters the number of
// a statement or endpoint. The underlying problem stays on a square grid.
(function (root) {
  'use strict';
  const num = n => String(n).replace('-', '−');
  const pair = p => '(' + p.map(num).join('; ') + ')';
  const plus = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const scale = (k, p) => p.map(v => k * v || 0);
  const minus = (p, q) => plus(p, scale(-1, q));
  const origin = [0, 0];
  const letters = ['KMP', 'RST', 'HNF'];

  function drawing(points, arrows, corner, givenCoordinates = false) {
    const names = Object.keys(points);
    const xs = names.map(k => points[k][0]), ys = names.map(k => points[k][1]);
    const left = Math.min(...xs), top = Math.max(...ys);
    const nx = Math.max(...xs) - left, ny = top - Math.min(...ys);
    const cell = Math.min(42, Math.floor(254 / Math.max(1, nx)), Math.floor(206 / Math.max(1, ny)));
    const width = Math.max(196, nx * cell + 60), height = Math.max(124, ny * cell + 60);
    const px = p => [(width - nx * cell) / 2 + (p[0] - left) * cell,
      (height - ny * cell) / 2 + (top - p[1]) * cell];
    // A nonzero starting point keeps the coordinate subtraction in the text alternative.
    const reference = givenCoordinates ? origin : [left - 1, top - ny - 1];
    const relative = names.map(k => k + pair(minus(points[k], reference))).join(', ');
    const description = 'Сетка. Координаты узлов в клетках: ' + relative +
      '. Стрелки ' + arrows.map(([a, b]) => a + '→' + b).join(', ') + '.';
    const grid = [];
    for (let x = width / 2 - nx * cell / 2; x < width; x += cell) grid.push('M' + x + ' 8V' + (height - 8));
    for (let x = width / 2 - nx * cell / 2 - cell; x > 0; x -= cell) grid.push('M' + x + ' 8V' + (height - 8));
    for (let y = height / 2 - ny * cell / 2; y < height; y += cell) grid.push('M8 ' + y + 'H' + (width - 8));
    for (let y = height / 2 - ny * cell / 2 - cell; y > 0; y -= cell) grid.push('M8 ' + y + 'H' + (width - 8));
    const shapes = [`<path d="${grid.join('')}" stroke="#c6d6df" fill="none"/>`];
    if (corner) {
      const [a, o, b] = corner.map(px);
      const u = Math.sign(a[0] - o[0] || b[0] - o[0]) * Math.min(9, cell * 0.6);
      const v = Math.sign(a[1] - o[1] || b[1] - o[1]) * Math.min(9, cell * 0.6);
      if (arrows.length === 1) {
        shapes.push(`<path d="M${a}L${o}L${b}" stroke="#476079" stroke-width="1.7" stroke-dasharray="4 3" fill="none"/>`);
      }
      shapes.push(`<path d="M${o}m${u} 0v${v}h${-u}" stroke="#17374c" stroke-width="1.6" fill="none"/>`);
    }
    const labels = {};
    arrows.forEach(([from, to], j) => {
      const [x, y] = px(points[from]), [u, v] = px(points[to]);
      const color = ['#006659', '#a34813', '#5544a0'][j];
      const direction = Math.atan2(v - y, u - x) * 180 / Math.PI;
      shapes.push(`<g stroke="${color}" fill="${color}"><line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke-width="2.8"/>` +
        `<path transform="translate(${u} ${v}) rotate(${direction})" d="M0 0L-11 -4L-9 0L-11 4Z"/></g>`);
      labels[from] = 'start';
      labels[to] = 'end';
    });
    for (const name of names) {
      const [x, y] = px(points[name]);
      // A label on a vertical or steep segment can obscure the arrowhead.
      const neighbor = arrows.filter(edge => edge.includes(name))
        .map(edge => points[edge.find(k => k !== name)])
        .find(([u, v]) => Math.abs(u - points[name][0]) < Math.abs(v - points[name][1]));
      const below = neighbor ? neighbor[1] > points[name][1] : y > height / 2;
      const offset = below ? 23 : -12;
      if (labels[name] !== 'end') shapes.push(`<circle cx="${x}" cy="${y}" r="3.3" fill="#16384f"/>`);
      shapes.push(`<text x="${x}" y="${y + offset}" text-anchor="middle" fill="#16384f" font-size="16" font-family="system-ui,sans-serif" font-weight="650" stroke="#fff" stroke-width="3" paint-order="stroke">${name}</text>`);
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${description}">${shapes.join('')}</svg>`;
  }

  // Positions rotate independently of point names and the sign of a component.
  function numbered(order, question, choices, clue, previous, hint, solution, extraClue, next, {numericTrap, overlap, other} = {}) {
    const options = choices.slice(order).concat(choices.slice(0, order));
    const code = value => options.indexOf(value) + 1;
    const answer = code(choices[0]);
    const wrong = code(choices[1]);
    const ambiguous = overlap && previous[0][2] === wrong;
    const list = options.map((value, i) => (i + 1) + ') ' + value).join('. ');
    return {
      prompt: question + ' Введи номер варианта. ' + list + '.',
      unit: '', answer, choiceCount: options.length, mistake: [wrong, ambiguous ? overlap : clue],
      // Recompute the position of the second distractor after rotating the options.
      recovery: {
        trap: [numericTrap ?? code(choices[2]), extraClue], resume: [next],
        ...(other ? {other:[code(choices[3]), other]} : {})
      },
      steps: [...previous, ['Какой номер у верного варианта?', hint, answer, solution]],
      solution: solution + ' Подходит вариант ' + answer + '.'
    };
  }

  function horizontal(from, to, dx) {
    return [`Каков сдвиг по горизонтали от ${from} к ${to}? Введи число со знаком.`,
      `Считай клетки от вертикали через ${from} до вертикали через ${to}. Вправо — плюс, влево — минус.`,
      dx, `Горизонтальный сдвиг от ${from} к ${to} равен ${num(dx)}.`];
  }

  function arName(i) {
    const [a, b, c] = ['LQP', 'RST', 'HNF'][i];
    const end = [[4, 1], [-4, 2], [-5, -3]][i];
    const points = { [a]: origin, [b]: end, [c]: [end[0], -end[1]] };
    return {
      title: 'Как назвать стрелку',
      ...numbered(i, 'Какой вектор показан на сетке?', [a + b, b + a, a + c],
        'Ты прочитал стрелку в обратную сторону. Найди хвост и запиши его букву первой.',
        [['Сколько клеток проходит стрелка по горизонтали от хвоста к острию? Учти знак.',
          'Начни у хвоста стрелки. Считай клетки вправо со знаком плюс, влево со знаком минус.',
          end[0], `От хвоста к острию сдвиг по горизонтали равен ${num(end[0])}.`]],
        'Найди точку без наконечника, от которой отходит линия. За её буквой запиши букву у острия.',
        `Стрелка начинается в ${a} и направлена к ${b}. Название вектора — ${a + b}.`,
        `В записи ${a + c} начало подходит. Проверь, есть ли наконечник именно у ${c}, или он по другую сторону горизонтали через ${a}.`,
        `Это горизонтальный сдвиг от ${a}. Две точки на одной вертикали дают такой сдвиг. Найди ту, у которой острие, и выбери номер записи.`),
      figure: drawing(points, [[a, b]]),
      methods: [
        ['Прочитать буквы от хвоста к острию', 'Первая буква показывает начало перемещения.'],
        ['Начать с буквы у острия', 'Острие отмечает конец пути. Его букву пишут второй.'],
        [`Соединить ${a} с отдельной точкой ${c}`, 'Найди острие на рисунке. Оно показывает, в какой точке заканчивалось движение.']
      ]
    };
  }

  function arZero(i) {
    const [a, b, c] = letters[i];
    const end = [[4, 0], [0, -5], [-6, 0]][i];
    const distance = Math.hypot(...end);
    return {
      title: 'Нулевой вектор',
      ...numbered((i + 1) % 3, 'У какого из векторов длина равна нулю?', [c + c, b + a, a + b],
        'Разворот стрелки сохраняет расстояние. Проверь, совпадают ли обе буквы в выбранном названии.',
        [[`Какова длина стрелки ${a + b} в клетках?`, 'Считай промежутки сетки вдоль стрелки. Расстояние всегда неотрицательно.', distance,
          `Расстояние между ${a} и ${b} равно ${distance}. При развороте стрелки оно сохраняется.`]],
        'Ищи запись, в которой начальная и конечная точки совпадают.',
        `У вектора ${c + c} начало и конец в точке ${c}. Его длина равна 0.`,
        `У ${a + b} одна координата не меняется. Проверь, остаётся ли на месте точка и по другой оси.`,
        `Это длина ${a + b} в клетках. Теперь найди запись, в которой от начала до конца нет ни одного шага, и укажи её номер.`),
      figure: drawing({[a]: origin, [b]: end, [c]: [2, 2]}, [[a, b]]),
      methods: [
        ['Сравнить начало и конец каждого вектора', 'Расстояние равно нулю только при совпадении точек.'],
        ['Развернуть данную стрелку', 'У противоположных векторов длины равны. Разворот не обнуляет длину.'],
        ['Найти две разные точки на одной линии сетки', 'У таких точек совпадает только одна координата. Проверь обе координаты.']
      ]
    };
  }

  function compare(i, orientation) {
    const examples = orientation ?
      [[[5, 1], [-5, -1], 2], [[-4, 1], [-4, -1], 3], [[-5, 0], [-5, 0], 0]] :
      [[[4, 1], [4, 1], 0], [[-4, 2], [-2, 1], 1], [[-5, 0], [3, 0], 2]];
    const [a, b, index] = examples[i];
    const c = [a[0] * b[0] < 0 ? a[0] : 0, 4], d = plus(c, b);
    const options = ['равны', 'сонаправлены, длины разные', 'направлены противоположно', 'не коллинеарны'];
    const reason = ['Совпадают оба сдвига', 'Один сдвиг получается из другого умножением на положительное число, отличное от 1',
      'Сдвиги пропорциональны с отрицательным коэффициентом', 'Сдвиги не пропорциональны'][index];
    const wrong = [1, 0, 3, 2][index];
    const feedback = [
      'Проверь длины по клеткам. Разное положение начала само по себе длину не меняет.',
      'Одного направления для равенства мало. Сравни, сколько клеток каждая стрелка проходит по горизонтали.',
      'Сравни наклоны прямых, временно закрыв наконечники. Затем вернись к направлению стрелок.',
      'Векторы с противоположными направлениями лежат на параллельных прямых или на одной прямой. Сверь наклоны.'
    ][index];
    const choices = [index, wrong, ...[0, 1, 2, 3].filter(j => j !== index && j !== wrong)].map(j => options[j]);
    return {
      title: orientation ? 'Параллельность и направление' : 'Равенство и длины стрелок',
      ...numbered((orientation ? [0, 1, 3] : [2, 0, 1])[i], orientation ? 'Как расположены стрелки AB и CD?' : 'Сравни векторы AB и CD.', choices, feedback, [horizontal('A', 'B', a[0])],
        'Посчитай оба сдвига от C к D. Можно ли получить их из сдвигов AB умножением на одно и то же число? Учти его знак.',
        `AB = ${pair(a)}, CD = ${pair(b)}. ${reason}. Векторы ${options[index]}.`,
        index < 2
          ? 'У противоположно направленных стрелок ненулевые горизонтальные сдвиги разных знаков. Проверь, в какую сторону от C находится D, и сравни с движением от A к B.'
          : index === 2
            ? 'У равных стрелок после совмещения начал совпадут и концы. Сравни знаки горизонтальных сдвигов AB и CD.'
            : 'По горизонтали сдвиги совпадают. Для равенства проверь ещё, в какую сторону по вертикали идёт каждая стрелка.',
        a[1] === 0
          ? 'Это сдвиг AB по горизонтали. Обе стрелки горизонтальны. Сравни знак и модуль этого числа со знаком и модулем сдвига от C к D.'
          : 'Это сдвиг AB по горизонтали. Найди, на что его умножить, чтобы получить сдвиг CD по горизонтали. Проверь этот множитель и для вертикальных сдвигов.',
        {overlap: 'Это и сдвиг AB по горизонтали, и номер варианта с разными длинами. Сравни сдвиги AB и CD по обеим осям. Есть ли разница в длинах?',
          other: index < 2
            ? 'Проверь, существует ли общий множитель для обеих координат. Найди его по горизонтальным сдвигам AB и CD, затем умножь на него вертикальный сдвиг AB и сравни с CD.'
            : index === 2
              ? 'Для движения в одну сторону ненулевые сдвиги по горизонтали должны иметь один знак. Сравни, куда идут стрелки от A к B и от C к D.'
              : 'Сравни знаки вертикальных сдвигов AB и CD. Можно ли умножить обе координаты AB на одно положительное число и получить CD?'}),
      figure: drawing({A: origin, B: a, C: c, D: d}, [['A', 'B'], ['C', 'D']]),
      methods: [
        ['Сравнить сдвиги по обеим осям и их знаки', 'Сдвиги позволяют проверить направление и длину независимо от места начала.'],
        ['Считать любые две стрелки на разных прямых неколлинеарными', 'Разные прямые могут быть параллельными. Сопоставь их наклоны.'],
        ['Проверить только длины', 'Стрелки одной длины могут смотреть в разные стороны. Сравни и направления.']
      ]
    };
  }

  function transfer(i, skill) {
    const [title, k] = {
      arCopy: ['Равный вектор от новой точки', 1],
      arOpposite: ['Противоположный вектор', -1],
      arStretch: ['Увеличение длины вектора', [2, 3, 2][i]],
      arReverse: ['Отрицательный множитель', [-2, -3, -2][i]],
      arCollapse: ['Умножение вектора на нуль', 0]
    }[skill];
    const a = (Math.abs(k) > 1 ? [[2, 1], [-2, 1], [-3, -1]] : [[4, 1], [-4, 2], [-5, -1]])[i];
    const start = [0, 6], movement = scale(k, a), reverse = scale(-k || 1, a);
    const [right, wrong, extra] = {
      arCopy: ['KNP', 'PKN', 'NPK'], arOpposite: ['DGQ', 'GDQ', 'QGD'],
      arStretch: ['DEF', 'FDE', 'EFD'], arReverse: ['WTS', 'SWT', 'TSW'],
      arCollapse: ['KML', 'LKM', 'MLK']
    }[skill][i];
    const [from, to] = k ? 'AB' : ['UV', 'GP', 'RN'][i];
    const base = k ? 'C' : right;
    const points = {[from]: origin, [to]: a, [base]: start};
    if (k) points[right] = plus(start, movement);
    points[wrong] = plus(start, reverse);
    points[extra] = plus(start, k ? [movement[0], -movement[1]] : scale(-1, a));
    const expression = k === 1 ? 'AB' : k === -1 ? '−AB' : num(k) + ' · ' + from + to;
    const order = k < 0 ? [0, 2, 1] : k === 0 ? [2, 1, 0] : [1, 0, 2];
    const prompt = k === 1 ? 'Отложи от C вектор, равный AB.' :
      k === -1 ? 'Отложи от C вектор, противоположный AB.' : `Отложи от ${base} вектор ${expression}.`;
    const clue = k === 0 ? 'Выбранная точка соответствует ненулевому перемещению. Умножь оба сдвига стрелки на 0.' :
      `У выбранной стрелки верная длина, но оба сдвига имеют обратные знаки. Проверь знак множителя ${num(k)}.`;
    const instruction = k === 0 ? 'Вычисли, какое расстояние останется при нулевом множителе.' :
      k === 1 ? 'Сохрани расстояния и направления по обеим осям.' :
      k === -1 ? 'Измени знаки обеих координат, сохранив длину.' :
      `Умножь оба сдвига на ${num(k)}. Проверь направление стрелки по знаку множителя.`;
    // The first stretching exercise has the same number for the reflected
    // endpoint and the original x shift. Recognise the scaled shift instead.
    const scaledShift = skill === 'arStretch' && i === 0;
    const extraClue = k === 0
      ? `В точку ${extra} ведёт стрелка, противоположная ${from + to}. Проверь, может ли её длина сохраниться при умножении на нуль.`
      : scaledShift
        ? 'Получился горизонтальный сдвиг удвоенной стрелки. Учти ещё удвоенный подъём от C и запиши номер точки, где окажешься.'
        : `У точки ${extra} подходит сдвиг от C по горизонтали. Сравни высоты A и B. ` +
          (k < 0 ? 'При развороте стрелки подъём сменится спуском, а спуск подъёмом.' : 'Из C двигайся по вертикали в том же направлении, что и от A к B.');
    return {
      title,
      ...numbered(order[i], prompt + ' Где окажется конец?', [right, wrong, extra], clue,
        [horizontal(from, to, a[0])],
        instruction + ` Начни отсчёт в точке ${base}.`,
        `${from + to} = ${pair(a)}. Для ${expression} получаем ${pair(movement)}. ` +
        (k ? `Из ${base} попадаем в ${right}.` : `Остаёмся в начальной точке ${base}.`),
        extraClue,
        scaledShift
          ? `Это и номер точки ${extra}, и сдвиг AB по горизонтали. Удвой оба сдвига AB и проверь, куда от C надо идти по вертикали.`
          : `Это сдвиг ${from + to} по горизонтали. ` + (Math.abs(k) > 1
            ? 'Умножь оба сдвига на коэффициент из условия и отложи их от C. Учитывай знак множителя.'
            : k === 0 ? 'Умножь этот сдвиг и вертикальный сдвиг на нуль. Какое расстояние нужно пройти от новой начальной точки?'
              : `${instruction} Начинай в точке ${base}.`),
        {
          numericTrap: scaledShift ? movement[0] : undefined,
          overlap: `Это и сдвиг AB по горизонтали, и номер точки ${wrong}. Умножь оба сдвига AB на ${num(k)} и проверь, ведут ли они из C в ${wrong}.`
        }),
      figure: drawing(points, [[from, to]]),
      methods: [
        [k === 1 ? 'Скопировать оба сдвига от C' : `Умножить обе координаты ${from + to} на ${num(k)} и отложить от ${base}`, instruction],
        [`Отложить исходную стрелку от ${to}`, `У новой стрелки задано начало ${base}. При переносе отсчитывай клетки именно от этой точки.`],
        [k === 1 ? 'Поменять знаки обеих координат' : 'Изменить только горизонтальный сдвиг',
          k === 1 ? 'Так получится противоположная стрелка. Для равенства нужны одинаковые длина и направление.' :
            `Множитель ${num(k)} относится ко всему вектору. Проверь, как изменится его вертикальная координата.`]
      ]
    };
  }

  function triangle(i, skill) {
    const moved = skill !== 'arWalk', closed = skill === 'arReturn';
    const [a, b, c] = (moved ? ['GPN', 'QKF', 'LMS'] : letters)[i];
    const first = [[-4, 0], [4, 1], [4, 0]][i];
    const second = closed ? scale(-1, first) : [[0, 3], [-1, 3], [2, 0]][i];
    const total = plus(first, second);
    const points = {[a]: origin, [b]: first};
    if (!closed) points[c] = total;
    const tail = moved ? 'D' : b, head = moved ? 'E' : c;
    if (moved) {
      points.D = [0, -3];
      points.E = plus(points.D, second);
      if (points.E[0] === 0 && points.E[1] === 0) {
        points.D = [2, -4];
        points.E = plus(points.D, second);
      }
    }
    const finish = closed ? a : c;
    const corner = !moved && i === 0 ? [origin, first, total] : null;
    const options = closed ? [a + a, a + b, b + a] : [a + c, c + a, b + c];
    const clue = closed ? 'Ты учёл только первый шаг. Приложи к нему вторую стрелку и проверь, куда вернёшься.' :
      'Указана стрелка обратного пути. Начало суммы должно совпадать с началом первого слагаемого.';
    return {
      title: {arWalk: 'Два шага подряд', arMove: 'Перенос второго слагаемого', arReturn: 'Сумма двух сдвигов'}[skill],
      ...numbered((closed ? [1, 0, 2] : moved ? [2, 1, 0] : [0, 2, 1])[i], `Сложи векторы ${a + b} и ${tail + head} по правилу треугольника. Какой вектор получится?`,
        options, clue, [horizontal(a, b, first[0])],
        `От ${b} пройди столько же клеток и в тех же направлениях, как от ${tail} к ${head}. Соедини начало всего пути с точкой остановки.`,
        `Сдвиги ${pair(first)} и ${pair(second)} в сумме дают ${pair(total)}. ` +
        (closed ? `Возвращаемся в ${a}, сумма равна нулевому вектору ${a + a}.` :
          `Начинаем в ${a} и приходим в ${finish}. Сумма равна ${a + finish}.`),
        `Указан только второй сдвиг. Чтобы увидеть весь путь, начни в ${a}, дойди до ${b} и оттуда повтори движение ${tail + head}.`,
        `Это сдвиг ${a + b} по горизонтали. Приложи хвост ${tail + head} к ${b} без поворота. Выбери номер стрелки от ${a} до конца всего пути.`),
      figure: drawing(points, [[a, b], [tail, head]], corner),
      methods: [
        ['Пройти обе стрелки последовательно', 'Из конца первой стрелки повтори сдвиг второй. Направление обеих стрелок сохраняется.'],
        ['Развернуть вторую стрелку перед сложением', 'Разворот заменяет сложение вычитанием. Повтори второй сдвиг без изменения знаков.'],
        ['Принять за сумму только первый вектор', 'Вторая стрелка имеет ненулевую длину. Продолжи путь с места, где закончился первый шаг.']
      ]
    };
  }

  function commonStart(i, difference) {
    const [o, a, b] = letters[i];
    const first = [[4, 0], [-4, difference ? 0 : 1], [-4, -1]][i];
    const second = difference ? [[0, 3], [3, 0], [-1, 3]][i] : [[0, 3], [1, 3], [2, -3]][i];
    const points = {[o]: origin, [a]: first, [b]: second};
    const correct = ['D', 'E', 'Q'][i], other = ['E', 'Q', 'D'][i];
    if (!difference) {
      points[correct] = plus(first, second);
      points[other] = minus(first, second);
    }
    const answer = difference ? b + a : o + correct;
    const options = difference ? [answer, a + b, o + b] : [answer, o + other, a + b];
    const question = difference ?
      `Даны стрелки ${o + a} и ${o + b}. Какой вектор равен ${o + a} − ${o + b}?` :
      `Дострой параллелограмм на стрелках ${o + a} и ${o + b}. Какая диагональ изображает сумму этих векторов?`;
    const hint = difference ? `Начни в конце вычитаемой стрелки ${o + b} и перейди к концу первой стрелки.` :
      `От ${a} отложи сдвиг ${o + b}. От ${b} отложи сдвиг ${o + a}. Найди точку встречи и проведи к ней диагональ из ${o}.`;
    const clue = difference ? 'Получилась обратная разность. Проверь порядок букв, прибавив свой вектор к вычитаемому.' :
      `Ты пошёл от ${a} против направления ${o + b}. Скопируй обе координаты второй стрелки с их знаками.`;
    return {
      title: difference ? 'Разность при общем начале' : 'Диагональ суммы',
      ...numbered([1, 2, 0][i], question, options, clue, [horizontal(o, a, first[0])], hint,
        difference ? `${o + b} + ${b + a} = ${o + a}, поэтому искомая разность равна ${answer}. Её координаты ${pair(minus(first, second))}.` :
          `От ${a} сдвигаемся на ${pair(second)} в точку ${correct}. Сумма — вектор ${answer} с координатами ${pair(plus(first, second))}.`,
        difference
          ? `В этом варианте стоит вычитаемый вектор ${o + b}. Проверь, какой сдвиг нужно добавить к нему, чтобы получить ${o + a}.`
          : `Стрелка ${a + b} соединяет концы слагаемых. Для суммы ищи диагональ, которая выходит из их общего начала ${o}.`,
        difference
          ? `Это горизонтальный сдвиг ${o + a}. Вычти горизонтальный сдвиг ${o + b}, затем повтори вычитание по вертикали. У какой стрелки получились оба сдвига?`
          : `Это горизонтальный сдвиг ${o + a}. Повтори движение ${o + b} от точки ${a}. Из общего начала проведи стрелку к полученной точке.`),
      figure: drawing(points, [[o, a], [o, b]], i === 0 ? [first, origin, second] : null),
      methods: difference ? [
        ['Найти, какой шаг нужно прибавить к вычитаемому', 'Сумма вычитаемого с искомым вектором должна дать уменьшаемое.'],
        ['Соединить конец первой стрелки с концом второй в этом порядке', 'Поменяй порядок. Разность начинается там, где заканчивается вычитаемое.'],
        ['Сложить координаты обеих стрелок', 'Вычитание равносильно прибавлению противоположной стрелки. Учти знак второй пары.']
      ] : [
        ['Скопировать вторую стрелку от конца первой', 'Так получится противоположная сторона параллелограмма. Сумма идёт из общего начала.'],
        ['Провести диагональ от конца первой стрелки к концу второй', 'Это диагональ разности. Проверь, где должна начинаться сумма.'],
        ['Развернуть вторую стрелку и приложить к первой', 'Так ты вычтешь вторую стрелку. При сложении перенеси её в прежнем направлении.']
      ]
    };
  }

  function coordinates(i, axis, supplied) {
    const data = axis === 0 ?
      (supplied ? [[-1, 3], [5, 0], [-6, -1]] : [[4, -2], [-5, 1], [6, 3]]) :
      (supplied ? [[-2, 5], [0, -1], [3, -2]] : [[1, -2], [-3, 4], [2, -6]]);
    const a = [[-2, 1], [1, -3], [3, 2]][i], movement = data[i], b = plus(a, movement);
    const [from, to] = supplied ? 'AB' : letters[i];
    const vector = from + to;
    const name = ['первая', 'вторая'], direction = ['горизонтали', 'вертикали'];
    const hint = j => supplied ?
      `Из координаты ${num(b[j])} точки B вычти соответствующую координату ${num(a[j])} точки A.` :
      `Считай клетки по ${direction[j]} от ${from} к ${to}. ${j === 0 ? 'Вправо — плюс, влево — минус.' : 'Вверх — плюс, вниз — минус.'}`;
    return {
      title: (axis === 0 ? 'Первая координата' : 'Вторая координата') + (supplied ? ' по двум точкам' : ' по клеткам'),
      unit: '', answer: movement[axis],
      prompt: (supplied ? `Даны точки A${pair(a)} и B${pair(b)}. ` : 'Одна клетка — одна единица. ') +
        `Чему равна ${name[axis]} координата вектора ${vector}?`,
      figure: drawing({[from]: a, [to]: b}, [[from, to]], null, supplied),
      recovery: {
        trap: supplied
          ? [b[axis], `Это ${name[axis]} координата точки B. Чтобы получить сдвиг, учти ещё ${axis === 0 ? 'абсциссу' : 'ординату'} точки A. Вычти её со знаком.`]
          : [movement[axis] + Math.sign(movement[axis]), `Так могло получиться при подсчёте узлов с обоими концами. Посчитай промежутки по ${direction[axis]} от ${from} к ${to}, сохрани знак сдвига.`],
        resume: [`Это ${name[1 - axis]} координата ${vector}. ` + (supplied
          ? `Для сдвига по ${direction[axis]} ` + (axis === 0 ? 'из абсциссы B вычти абсциссу A.' : 'из ординаты B вычти ординату A.')
          : hint(axis))]
      },
      mistake: [-movement[axis], `Такой сдвиг получился бы от ${to} к ${from}. Проверь знак при движении от ${from} к ${to} по ${direction[axis]}.`],
      methods: [
        [`Вычислить сдвиг от ${from} к ${to} по ${direction[axis]}`, 'Из конечной координаты вычитаем начальную.'],
        [`Принять за ответ сдвиг по ${direction[1 - axis]}`, 'Так найдёшь другую координату. Первая относится к горизонтали, вторая к вертикали.'],
        [`Отсчитать в обратном направлении, от ${to} к ${from}`, `Тогда изменится знак обеих координат. Найди хвост стрелки ${vector}.`]
      ],
      steps: [1 - axis, axis].map(j => [
        `Чему равна ${name[j]} координата ${vector}?`, hint(j), movement[j],
        `Сдвиг по ${direction[j]} равен ${supplied ? num(b[j]) + ' − (' + num(a[j]) + ') = ' : ''}${num(movement[j])}.`
      ]),
      solution: (supplied ? `Из координат B${pair(b)} вычитаем координаты A${pair(a)}. ` : 'Считаем клетки от начала стрелки к концу. ') +
        `Получаем ${vector} = ${pair(movement)}. Нужна ${name[axis]} координата, это ${num(movement[axis])}.`
    };
  }

  function length(i, diagonal) {
    const [from, to] = (diagonal ? letters : ['UV', 'XY', 'QL'])[i];
    const vector = from + to;
    const end = (diagonal ? [[9, 12], [8, -15], [-16, -12]] : [[-2, 0], [0, -6], [-8, 0]])[i];
    const [dx, dy] = end.map(Math.abs), answer = Math.hypot(dx, dy);
    const corner = diagonal ? [origin, [end[0], 0], end] : null;
    const axis = dx ? 'горизонтали' : 'вертикали';
    const solution = diagonal ?
      `Катеты равны ${dx} и ${dy}. Квадрат длины равен ${dx}² + ${dy}² = ${answer ** 2}. Длина ${vector} равна √${answer ** 2} = ${answer}.` :
      `По ${axis} сдвиг равен ${num(-answer)}. Длина ${vector} равна модулю этого сдвига, то есть ${answer}.`;
    return {
      title: diagonal ? 'Длина наклонной стрелки' : 'Длина стрелки вдоль сетки',
      unit: '', answer,
      prompt: `Одна клетка — одна единица. Найди длину вектора ${vector}.`,
      figure: drawing({[from]: origin, [to]: end}, [[from, to]], corner),
      recovery: diagonal ? {
        trap: [dx * dx + dy * dy, `Таков квадрат длины ${vector}. Какое неотрицательное число нужно возвести в квадрат, чтобы получить введённое значение?`],
        resume: [
          `Это длина горизонтального катета. Чтобы найти вертикальный катет, возьми модуль разности ординат точек ${to} и ${from}. Это число клеток по вертикали.`,
          `Это длина вертикального катета. Для длины ${vector} найди ещё горизонтальный катет и извлеки корень из суммы их квадратов.`
        ]
      } : {
        trap: [answer + 1, `Столько узлов от ${from} до ${to}, если считать оба конца. Начни отсчёт с нуля в ${from} и считай переходы между узлами.`],
        resume: [`Это сдвиг по ${axis} с учётом направления. Для длины ${vector} возьми модуль этого числа.`]
      },
      mistake: diagonal ? [dx + dy, 'Это длина пути по двум катетам. Чтобы найти длину прямой стрелки, сложи квадраты катетов и извлеки корень.'] :
        [-answer, 'Ты нашёл сдвиг с учётом направления. Расстояние между точками не может быть отрицательным. Возьми модуль.'],
      methods: diagonal ? [
        ['Применить теорему Пифагора к пунктирным катетам', 'Стрелка соединяет концы перпендикулярных отрезков. Это гипотенуза.'],
        ['Сложить длины катетов', `Это даст длину ломаной. Посмотри, какой отрезок соединяет ${from} и ${to} напрямую.`],
        ['Записать сумму квадратов катетов как длину', 'Сумма квадратов даёт квадрат длины. Вспомни обратное действие.']
      ] : [
        ['Посчитать промежутки между соседними узлами вдоль стрелки', 'Каждый промежуток имеет длину в одну клетку.'],
        ['Посчитать все узлы, включая оба конца', 'Два соседних узла ограничивают один промежуток. Посчитай именно промежутки.'],
        ['Сохранить в ответе минус при движении влево или вниз', 'Знак говорит о направлении. Длина не зависит от того, с какого конца её измеряют.']
      ],
      steps: diagonal ? [
        ['Сколько клеток в горизонтальном катете?', `Считай промежутки от ${from} до вершины с квадратиком. Длина положительна.`, dx,
          `Горизонтальный катет равен ${dx}.`],
        ['Сколько клеток в вертикальном катете?', `Считай по вертикали от квадратика до ${to}, без учёта направления.`, dy,
          `Вертикальный катет равен ${dy}.`],
        [`Найди длину ${vector}.`, `Сложи квадраты ${dx} и ${dy}. Из суммы извлеки квадратный корень.`, answer, solution]
      ] : [
        [`Сколько клеток составляет сдвиг от ${from} к ${to} по ${axis}? Учти знак.`,
          'При движении влево или вниз записывай сдвиг со знаком минус.', -answer,
          `Направленный сдвиг равен ${num(-answer)}.`],
        ['Какова длина стрелки?', 'Возьми модуль найденного сдвига.', answer, solution]
      ],
      solution
    };
  }

  function arRight(i) {
    const [a, b, c] = ['ABC', 'ACB', 'BCA'][i];
    const [u, v, w] = [[[4, 0], [0, 3], [-4, 1]], [[0, -5], [3, 0], [4, 2]], [[-3, 0], [0, -2], [4, -1]]][i];
    const ends = {[a]: u, [b]: v, [c]: w};
    const points = {O: origin, A: ends.A, B: ends.B, C: ends.C};
    const vectors = (x, y) => [x, y].sort().map(letter => 'O' + letter).join(' и ');
    const choices = [vectors(a, b), vectors(a, c), vectors(b, c)];
    const product = Math.hypot(...u) * Math.hypot(...v);
    return {
      title: 'Скалярное произведение и угол',
      ...numbered(i, 'У какой пары векторов скалярное произведение равно нулю?', choices,
        `Угол между O${a} и O${c} тупой. У него косинус отрицательный. Найди на сетке угол с нулевым косинусом.`,
        [['Сколько градусов в угле, отмеченном квадратиком?', 'Прямой угол составляет половину развёрнутого. Вспомни градусную меру развёрнутого угла.', 90,
          'Квадратик отмечает прямой угол в 90°.']],
        'Чтобы произведение ненулевых векторов равнялось нулю, косинус угла должен быть нулём. Найди обе стороны отмеченного угла.',
        `Угол ${a}O${b} прямой. Поэтому O${a} · O${b} = ${product} · cos 90° = 0. Один из двух других углов острый, второй тупой.`,
        `Между O${b} и O${c} острый угол. Его косинус положителен. Найди по координатам горизонтальную и вертикальную стрелки. Прямой угол между ними отмечен квадратиком.`,
        'Это градусная мера прямого угла. Найди стрелки на его сторонах и выбери номер этой пары.'),
      figure: drawing(points, [['O', 'A'], ['O', 'B'], ['O', 'C']], [u, origin, v]),
      methods: [
        ['Найти пару с нулевым косинусом угла между векторами', 'Произведение длин ненулевых стрелок положительно. Учитываем ещё и косинус угла.'],
        ['Выбрать пару, образующую острый угол', 'Косинус острого угла положителен. Найди угол, при котором косинус обращается в нуль.'],
        ['Искать пару с наибольшим углом', 'Для тупого угла косинус отрицателен. Проверь, между какими стрелками стоит квадратик.']
      ]
    };
  }

  function arDot(i) {
    const [a, b] = [[[3, 1], [3, -1]], [[-2, 3], [3, -1]], [[-3, -1], [-2, 2]]][i];
    const x = a[0] * b[0], y = a[1] * b[1], answer = x + y;
    const solution = `Скалярное произведение равно ${num(a[0])} · (${num(b[0])}) + (${num(a[1])}) · (${num(b[1])}) = ${num(x)} + (${num(y)}) = ${num(answer)}.`;
    return {
      title: 'Произведение по двум парам координат', unit: '', answer,
      prompt: `Даны векторы a = ${pair(a)} и b = ${pair(b)}. Вычисли a · b.`,
      recovery: {
        trap: [a[0] * b[1] + a[1] * b[0], `Так получается при умножении крест-накрест. Сопоставь числа до точки с запятой в ${pair(a)} и ${pair(b)}, затем оба числа после неё.`],
        resume: [
          `Это произведение первых координат. Найди второе слагаемое, умножив ${num(a[1])} на ${num(b[1])}.`,
          `Это произведение вторых координат. Прибавь к нему произведение первых координат ${num(a[0])} и ${num(b[0])}.`
        ]
      },
      mistake: [x, 'Ты учёл только первые координаты. Перемножь вторые и прибавь их произведение.'],
      methods: [
        ['Перемножить соответствующие координаты и сложить результаты', 'Сопоставь первое число с первым, а второе со вторым.'],
        ['Перемножить координаты крест-накрест и сложить результаты', 'В формуле скалярного произведения участвуют пары с одинаковыми номерами.'],
        ['Сложить координаты векторов попарно и записать пару чисел', 'Получится вектор суммы. Скалярное произведение должно быть одним числом.']
      ],
      steps: [
        ['Чему равно произведение первых координат?', `Умножь ${num(a[0])} на ${num(b[0])} со знаками.`, x, `Первые координаты дают ${num(x)}.`],
        ['Чему равно произведение вторых координат?', `Умножь ${num(a[1])} на ${num(b[1])} со знаками.`, y, `Вторые координаты дают ${num(y)}.`],
        ['Чему равно скалярное произведение?', `Сложи ${num(x)} и ${num(y)}, сохранив их знаки.`, answer, solution]
      ],
      solution
    };
  }

  const bank = {
    arName, arZero, arCompare: i => compare(i, false), arParallel: i => compare(i, true),
    arCopy: i => transfer(i, 'arCopy'), arOpposite: i => transfer(i, 'arOpposite'),
    arStretch: i => transfer(i, 'arStretch'), arReverse: i => transfer(i, 'arReverse'),
    arCollapse: i => transfer(i, 'arCollapse'),
    arWalk: i => triangle(i, 'arWalk'), arMove: i => triangle(i, 'arMove'), arReturn: i => triangle(i, 'arReturn'),
    arDiagonal: i => commonStart(i, false), arDifference: i => commonStart(i, true),
    arGridX: i => coordinates(i, 0, false), arGridY: i => coordinates(i, 1, false),
    arPointX: i => coordinates(i, 0, true), arPointY: i => coordinates(i, 1, true),
    arStraight: i => length(i, false), arLength: i => length(i, true), arRight, arDot
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = bank;
  else Object.assign(root.ProfileRehearsals ||= {}, bank);
})(globalThis);
