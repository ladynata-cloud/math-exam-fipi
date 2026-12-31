(function (root) {
  'use strict';
  const A = 'A', B = 'B', C = 'C', D = 'D', E = 'E', F = 'F';
  const minus = value => String(value).replace(/^-/, '−');
  const sum = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const diff = (p, q) => [p[0] - q[0], p[1] - q[1]];
  const times = (k, p) => p.map(value => k * value || 0);
  const pair = p => '(' + p.map(minus).join('; ') + ')';
  const arrow = (from, to, color = 'a', name = '') => ({ from, to, color, name });
  const step = (prompt, answer, hint, why, choices) => ({ prompt, answer, hint, why, choices });
  const result = (after, ...arrows) => ({ after, arrows });

  function task(id, setup, points, arrows, steps, reveal = [], options = {}) {
    const last = steps.at(-1);
    return {
      id: 'vec-basics-' + id,
      prompt: setup + ' ' + last.prompt,
      question: last.prompt,
      steps,
      answer: last.answer,
      choices: last.choices,
      explanation: last.why,
      vectorDiagram: { points, arrows, reveal, ...options }
    };
  }

  function reading(id, start, end, from, to, other) {
    const points = { [start]: from, [end]: to, ...other };
    return task(id, 'Рассмотри стрелку на рисунке.', points, [arrow(start, end)], [
      step('В какой точке начинается стрелка?', start, 'Посмотри на хвост стрелки.', 'Начало находится в точке ' + start + '.', Object.keys(points).sort()),
      step('Как называется вектор на рисунке?', start + end, 'В названии вектора сначала записывают начало, затем конец.', 'Стрелка идёт из ' + start + ' в ' + end + '. Это вектор ' + start + end + '.', [start + end, end + start].sort())
    ]);
  }

  function zero(id, point, at) {
    return task(id, 'Начало и конец вектора совпадают в точке ' + point + '.', { [point]: at }, [arrow(point, point)], [
      step('Как называется такой вектор?', 'Нулевой', 'Перемещения между началом и концом нет.', 'Это нулевой вектор. Его можно записать как вектор ' + point + point + '.', ['Единичный', 'Нулевой']),
      step('Чему равна длина этого вектора?', 0, 'Каково расстояние от точки до неё самой?', 'Начало совпадает с концом. Длина нулевого вектора равна нулю, выделенного направления у него нет.')
    ]);
  }

  function compare(id, points, answer, why) {
    const orientation = ['Не коллинеарны', 'Противоположно направлены'].includes(answer) ? answer : 'Сонаправлены';
    const observation = {
      'Не коллинеарны': 'Прямые, на которых лежат стрелки, пересекаются. Векторы не коллинеарны.',
      'Противоположно направлены': 'Стрелки лежат на параллельных прямых и смотрят в противоположные стороны.',
      'Сонаправлены': 'Стрелки параллельны и смотрят в одну сторону.'
    };
    return task(id, 'На сетке показаны векторы a и b.', points, [arrow(A, B, 'a', 'a'), arrow(C, D, 'b', 'b')], [
      step('Как расположены векторы a и b?', orientation,
        'Посмотри, куда обращены наконечники и параллельны ли прямые, на которых лежат стрелки.',
        observation[orientation],
        ['Сонаправлены', 'Противоположно направлены', 'Не коллинеарны']),
      step('Какое утверждение верно?', answer,
        'Для равенства нужны одинаковое направление и одинаковая длина. Начала могут быть в разных точках.', why,
        ['Векторы равны', 'Сонаправлены, но длины разные', 'Противоположно направлены', 'Не коллинеарны'])
    ]);
  }

  function copy(id, points, end) {
    return task(id, 'От точки C нужно отложить вектор, равный AB.', points, [arrow(A, B)], [
      step('С какой стрелкой сравниваем новую?', 'AB', 'Посмотри, какой вектор назван в условии.', 'У новой стрелки должны сохраниться длина и направление AB.', ['BA', 'AB', 'CA']),
      step('В какой точке должна закончиться новая стрелка?', end,
        'Повтори от C столько же клеток в тех же направлениях, сколько проходишь от A к B.',
        'От C до ' + end + ' получается тот же шаг, что от A до B. Вектор C' + end + ' равен AB.', [D, E, F])
    ], [result(2, arrow(C, end, 'result'))]);
  }

  // Keep the original point names and radio values for work already started.
  // Each new set varies the endpoints and the position of each correct answer.
  const variants = new Map();
  function variant(build, args, labels, positions) {
    const current = build(...args, labels);
    current.steps.forEach(({ choices, answer }, i) => {
      choices.splice(choices.indexOf(answer), 1);
      choices.splice(positions[i], 0, answer);
    });
    variants.set(current.id, { ...current, conditionVersion: 2 });
    return build(...args);
  }

  function triangle(id, first, second, source, labels) {
    const [start, joint, last] = labels || 'ABC';
    const end = sum(first, second);
    const closed = end.every(value => value === 0);
    const finish = closed ? start : last;
    const points = { [start]: [0, 0], [joint]: first };
    if (!closed) points[last] = end;
    if (source) Object.assign(points, { D: source, E: sum(source, second) });
    const b = arrow(source ? D : joint, source ? E : finish, 'b', 'b');
    const steps = [
      step('Где должно быть начало второй стрелки?', joint, 'Сначала пройди по стрелке a. Где ты остановился?',
        `Вектор a оканчивается в ${joint}. Прикладываем туда начало вектора b, сохраняя его длину и направление.`,
        [start, joint, source ? D : last]),
      step('Где закончится второй шаг?', finish, `От ${joint} повтори направление и длину оранжевой стрелки.`,
        `Второй шаг заканчивается в точке ${finish}.`, closed ? [start, joint, E] : [joint, last, source ? E : start]),
      step('Какой вектор равен сумме a + b?', start + finish, 'Соедини начало первого шага с концом второго.', closed
        ? `Два шага привели обратно в ${start}. Начало и конец совпадают, поэтому сумма равна нулевому вектору ${start + start}.`
        : `Весь путь начался в ${start} и закончился в ${last}. Стрелка ${start + last} изображает сумму a + b.`,
        closed ? [joint + start, start + start, start + joint] : [labels ? start + joint : joint + last, last + start, start + last])
    ];
    const given = [arrow(start, joint, 'a', 'a'), b];
    const reveal = [result(3, arrow(start, finish, 'result', 'сумма'))];
    if (source) reveal.unshift(result(2, arrow(joint, finish, 'b', 'b')));
    return task(id, 'Сложи векторы a и b по правилу треугольника.', points, given, steps, reveal);
  }

  function originalParallelogram(id, first, second, extra) {
    const points = { A: [0, 0], B: first, C: sum(first, second), D: second, E: extra };
    return task(id, 'Векторы a и b отложены от общей точки. Дострой параллелограмм.', points, [arrow(A, B, 'a', 'a'), arrow(A, D, 'b', 'b')], [
      step('Из какой точки должна выходить диагональ суммы?', A, 'Найди общее начало двух цветных стрелок.', 'Обе стрелки начинаются в A. Сумму тоже откладываем от A.', [B, A, D]),
      step('Какая точка станет четвёртой вершиной?', C, 'От B повтори ход вектора b. Проверь, что от D до этой точки получается ход вектора a.', 'Точка C замыкает параллелограмм: BC равно AD, а DC равно AB как векторы.', [E, D, C]),
      step('Какая диагональ изображает сумму a + b?', 'AC', 'Диагональ суммы идёт из общего начала стрелок к противоположной вершине.', 'Сумма — вектор AC. Из A в C можно пройти сначала по AB и затем по BC, либо сначала по AD и затем по DC. Оба порядка дают один результат.', ['BD', 'AC', 'CA'])
    ], [result(2, arrow(B, C, 'guide'), arrow(D, C, 'guide')), result(3, arrow(A, C, 'result', 'сумма'))]);
  }

  // A saved answer belongs to its original diagram. Older attempts have no
  // conditionVersion. Use the new labels only when starting a new attempt.
  const previous = new Map();
  function update(before, current) {
    previous.set(before.id, before);
    current.conditionVersion = 2;
    return current;
  }
  root.ProfileVectorCondition = (task, session) =>
    session.conditionVersion === task.conditionVersion ? task : previous.get(task.id) || task;

  function parallelogram(id, first, second, extra, labels, positions) {
    const [o, p, q, r, x] = labels;
    const points = { [o]: [0, 0], [p]: first, [q]: sum(first, second), [r]: second, [x]: extra };
    function options(index, answer, ...others) {
      others.splice(positions[index], 0, answer);
      return others;
    }
    return update(originalParallelogram(id, first, second, extra),
      task(id, 'Векторы a и b отложены от общей точки. Дострой параллелограмм.', points,
        [arrow(o, p, 'a', 'a'), arrow(o, r, 'b', 'b')], [
          step('Из какой точки должна выходить диагональ суммы?', o,
            'Найди общий хвост обеих стрелок. Их наконечники указывают на другие точки.',
            'Обе стрелки выходят из точки ' + o + '. Это начало вектора суммы.', options(0, o, p, r)),
          step('Какая точка станет четвёртой вершиной?', q,
            'От ' + p + ' повтори ход вектора b по клеткам. От ' + r + ' повтори ход вектора a. Где встретятся стрелки?',
            'Из ' + p + ' и из ' + r + ' мы пришли в ' + q + '. Получился параллелограмм ' + o + p + q + r + '.',
            options(1, q, x, p)),
          step('Какой вектор равен сумме a + b?', o + q,
            'Начни в общем начале стрелок. Пройди по a и повтори оттуда перемещение b. Запиши сначала начало, затем конец пути.',
            'Из ' + o + ' через ' + p + ' приходим в ' + q + '. Сумма равна вектору ' + o + q + '. Вектор ' + q + o + ' направлен обратно.',
            options(2, o + q, p + r, q + o, o + x))
        ], [result(2, arrow(p, q, 'guide'), arrow(r, q, 'guide')), result(3, arrow(o, q, 'result', 'сумма'))]));
  }

  function opposite(id, from, to, [start, end] = 'AB') {
    const forward = start + end, reverse = end + start;
    return task(id, `Дан вектор ${forward}. Построй противоположный ему вектор.`, { [start]: from, [end]: to }, [arrow(start, end)], [
      step(`Что станет началом стрелки после разворота ${forward}?`, end, 'Начало и конец поменяются местами.',
        `Конец вектора ${forward} — точка ${end}. Она станет началом противоположной стрелки.`, [start, end]),
      step(`Какой вектор противоположен ${forward}?`, reverse, 'Сохрани длину и разверни стрелку.',
        `У ${reverse} и ${forward} одинаковая длина и противоположные направления. Записываем ${reverse} = −${forward}.`,
        [forward, start + start, reverse])
    ], [result(2, arrow(end, start, 'result'))]);
  }

  function subtraction(id, first, second, [origin, p, q] = 'ABC') {
    const difference = q + p;
    return task(id, `Векторы a и b имеют общее начало ${origin}. Построй разность a − b.`,
      { [origin]: [0, 0], [p]: first, [q]: second }, [arrow(origin, p, 'a', 'a'), arrow(origin, q, 'b', 'b')], [
        step('Где конец вычитаемого вектора b?', q, 'Вычитаем b. Проследи, куда указывает его наконечник.',
          `Оранжевая стрелка b заканчивается в ${q}.`, [origin, q, p]),
        step('Какой вектор равен разности a − b?', difference, 'Какая стрелка доведёт от конца b до конца a? Тогда b вместе с этой стрелкой даст a.',
          `Это ${difference}: если пройти сначала по ${origin + q}, а потом по ${difference}, получится ${origin + p}. Поэтому ${difference} равно a − b. Другой способ — прибавить к a противоположный вектор к b.`,
          [p + q, origin + q, difference])
      ], [result(2, arrow(q, p, 'result', 'разность'))]);
  }

  function scaling(id, a, factor, [end, reversed, side] = 'CDE') {
    const target = factor === 0 ? A : end;
    const points = { A: [0, 0], B: a, [reversed]: times(-factor || -1, a), [side]: [-a[1], a[0]] };
    if (factor !== 0) points[end] = times(factor, a);
    const expression = minus(factor) + 'a';
    const direction = factor > 0 ? 'Сонаправлен с a' : factor < 0 ? 'Направлен противоположно a' : 'Нулевой';
    return task(id, 'Дан вектор a. Отложи вектор ' + expression + ' от точки A.', points, [arrow(A, B, 'a', 'a')], [
      step('Какой вектор получится?', direction,
        'Плюс сохраняет направление, минус меняет его на противоположное. Умножение на нуль даёт нулевой вектор.',
        factor === 0 ? 'Получится нулевой вектор.' : 'Получится стрелка ' + (factor > 0 ? 'в ту же сторону.' : 'в противоположную сторону.'),
        ['Сонаправлен с a', 'Направлен противоположно a', 'Нулевой']),
      step('В какой точке закончится вектор ' + expression + '?', target,
        factor === 0 ? 'Начало и конец нулевого вектора совпадают.' : 'Повтори длину a ' + Math.abs(factor) + ' раза в выбранном направлении.',
        factor === 0 ? 'У вектора 0a длина равна нулю. Его начало и конец — точка A.'
          : 'Конец находится в ' + end + '. Длина новой стрелки в ' + Math.abs(factor) + ' раза больше длины a.',
        factor === 0 ? [A, reversed, B] : [reversed, B, end])
    ], [result(2, arrow(A, target, 'result', expression))]);
  }

  function coordinates(id, from, to, axis, showAxes = false) {
    const movement = diff(to, from);
    const other = 1 - axis;
    const place = ['по горизонтали', 'по вертикали'];
    const ordinal = ['первая', 'вторая'];
    const direction = ['Вправо — плюс, влево — минус.', 'Вверх — плюс, вниз — минус.'];
    function coordinateStep(i, final = false) {
      const explanation = showAxes ? 'Конец минус начало: ' + minus(to[i]) + ' − (' + minus(from[i]) + ') = ' + minus(movement[i]) + '.'
        : 'Изменение ' + place[i] + ' равно ' + minus(movement[i]) + '.';
      return step('Чему равна ' + ordinal[i] + ' координата вектора AB?', movement[i],
        'Посчитай клетки ' + place[i] + ' от A до B. ' + direction[i], explanation + (final ? ' Координаты AB: ' + pair(movement) + '.' : ''));
    }
    return task(id, showAxes ? 'Даны точки A' + pair(from) + ' и B' + pair(to) + '. Найди координату перемещения из A в B.'
      : 'Одна клетка — одна единица. Чтобы описать перемещение из A в B, считаем шаги по горизонтали и по вертикали.', { A: from, B: to }, [arrow(A, B)], [
      step('Куда нужно смотреть сначала?', 'На начало A', 'Отсчёт идёт от начала стрелки.', 'Начинаем в A. ' + direction[axis], ['На конец B', 'На начало A']),
      coordinateStep(other),
      coordinateStep(axis, true)
    ], [], { axes: showAxes });
  }

  function length(id, from, to) {
    const [dx, dy] = diff(to, from).map(Math.abs);
    const distance = Math.hypot(dx, dy);
    const corner = [to[0], from[1]];
    const diagonal = dx > 0 && dy > 0;
    const points = { A: from, B: to, ...(diagonal ? { K: corner } : {}) };
    const steps = diagonal ? [
      step('Сколько клеток от A до B по горизонтали?', dx, 'Считай горизонтальные клетки, длина положительна.', 'Горизонтальный катет равен ' + dx + '.'),
      step('Сколько клеток от A до B по вертикали?', dy, 'Считай вертикальные клетки от уровня A до уровня B.', 'Вертикальный катет равен ' + dy + '.'),
      step('Чему равна длина вектора AB?', distance, 'Стрелка — гипотенуза. По теореме Пифагора сложи квадраты катетов и извлеки корень.',
        'Квадрат длины равен ' + dx + '² + ' + dy + '² = ' + distance ** 2 + '. Длина равна ' + distance + '.')
    ] : [
      step('Вдоль какой линии идёт стрелка?', dx ? 'По горизонтали' : 'По вертикали', 'Проверь, меняется ли высота стрелки.',
        'Стрелка идёт ' + (dx ? 'по горизонтали.' : 'по вертикали.'), ['По горизонтали', 'По вертикали']),
      step('Чему равна длина вектора AB?', distance, 'Посчитай клетки вдоль стрелки от начала до конца.',
        'Длина равна ' + distance + ' ед. Столько клеток от A до B. При развороте стрелки длина сохраняется.')
    ];
    return task(id, 'Одна клетка — одна единица длины.', points, [arrow(A, B)], steps,
      diagonal ? [result(1, arrow(A, 'K', 'guide')), result(2, arrow('K', B, 'guide'))] : [],
      { concealedPoints: diagonal ? ['K'] : [] });
  }

  function dot(id, a, b, fromAngle = false) {
    const value = a[0] * b[0] + a[1] * b[1];
    const steps = fromAngle ? [
      step('Какой угол образуют стрелки?', 'Прямой', 'Одна стрелка идёт вдоль горизонтальных линий, другая — вдоль вертикальных.',
        'Угол между ненулевыми векторами прямой, то есть 90°.', ['Прямой', 'Острый', 'Тупой']),
      step('Чему равно скалярное произведение a · b?', 0, 'При прямом угле проекция одной стрелки на направление другой равна нулю.',
        'У перпендикулярных векторов скалярное произведение равно нулю.')
    ] : [
      step('Чему равно произведение первых координат?', a[0] * b[0], 'Возьми первое число каждой пары.',
        'Первые координаты дают ' + minus(a[0] * b[0]) + '. Вторые координаты нужно умножить отдельно.'),
      step('Чему равно скалярное произведение a · b?', value, 'Сложи произведения первых и вторых координат.',
        'Получаем ' + minus(a[0] * b[0]) + ' + (' + minus(a[1] * b[1]) + ') = ' + minus(value) + '. Скалярное произведение — одно число.')
    ];
    return task(id, fromAngle ? 'На рисунке векторы a и b выходят из одной точки.' : 'Даны векторы a = ' + pair(a) + ' и b = ' + pair(b) + '.',
      { A: [0, 0], B: a, C: b }, [arrow(A, B, 'a', 'a'), arrow(A, C, 'b', 'b')], steps);
  }

  function lesson(id, title, summary, rule, repair, tasks) {
    return {
      id: 'vec-basics-' + id, title, summary, group: 'vectors', position: 'Основы векторов',
      vectorBasics: true, intro: '<p>' + rule + '</p>', prereq: { title: 'Опора по чертежу', text: '<p>' + repair + '</p>' }, tasks
    };
  }
  const lessons = [
    lesson('reading', 'Начало, конец и длина', 'Прочитай стрелку и узнай нулевой вектор.',
      'Вектор — направленный отрезок. В записи AB буква A означает начало, B — конец. Длина вектора — расстояние между началом и концом. Если эти точки совпадают, получаем нулевой вектор.',
      'Найди хвост стрелки, а потом её наконечник. В записи вектора первой идёт буква у хвоста.', [
        reading('read-ab', A, B, [0, 0], [4, 0]),
        reading('read-dc', D, C, [2, 2], [-1, 0], { E: [2, -1] }),
        zero('zero-aa', A, [0, 0]),
        reading('read-km', 'K', 'M', [-1, -1], [-1, 2], { P: [2, 1] }),
        reading('read-np', 'N', 'P', [3, 0], [0, 2], { M: [-2, -1] }),
        zero('zero-kk', 'K', [2, 1])
      ]),
    lesson('equality', 'Равные и противоположные векторы', 'Разберись, чем равные векторы отличаются от противоположных. Сравни направления и длины стрелок.',
      'Ненулевые векторы коллинеарны, если лежат на одной прямой или на параллельных прямых. Если стрелки на одной прямой или на параллельных прямых смотрят в одну сторону, векторы сонаправлены. Равные ненулевые векторы сонаправлены и имеют одинаковую длину. У противоположных ненулевых векторов длина одинакова, а направления противоположны. Чтобы получить противоположный к AB вектор, поменяй начало и конец: BA = −AB. Все нулевые векторы равны. Вектор, противоположный нулевому, тоже нулевой.',
      'При переносе повтори от новой точки тот же ход по клеткам. Для противоположного вектора сделай такой же ход в обратную сторону.', [
        compare('equal-horizontal', { A: [0, 0], B: [3, 0], C: [1, 2], D: [4, 2] }, 'Векторы равны', 'Обе стрелки идут на три клетки вправо. Они сонаправлены и равны по длине, поэтому векторы равны.'),
        copy('copy-diagonal', { A: [0, 0], B: [2, 1], C: [-1, 2], D: [0, 3], E: [1, 3], F: [1, 1] }, E),
        compare('parallel-opposite', { A: [0, 0], B: [2, 1], C: [4, 0], D: [2, -1] }, 'Противоположно направлены', 'Из A в B нужно пройти две клетки вправо и одну вверх, а из C в D — две влево и одну вниз. Длины равны, направления противоположны. Векторы AB и CD противоположны.'),
        compare('parallel-unequal', { A: [0, 1], B: [0, -1], C: [2, 2], D: [2, -1] }, 'Сонаправлены, но длины разные', 'Обе стрелки идут вниз. Длины — две и три клетки. Поэтому векторы сонаправлены, но не равны.'),
        compare('not-parallel', { A: [0, 0], B: [2, 0], C: [3, 0], D: [3, 2] }, 'Не коллинеарны', 'Одна стрелка горизонтальная, другая вертикальная. Они лежат на пересекающихся прямых, поэтому векторы не коллинеарны.'),
        copy('copy-down-left', { A: [3, 2], B: [1, 1], C: [0, 0], D: [-2, 1], E: [-1, -1], F: [-2, -1] }, F)
      ]),
    lesson('triangle', 'Сложение по правилу треугольника', 'Поставь вторую стрелку в конец первой и изобрази весь путь.',
      'Отложи второй вектор от конца первого. Вектор суммы идёт от начала первого вектора к концу второго. То же правило работает, когда стрелки лежат на одной прямой.',
      'Проследи две стрелки по порядку. Отметь, где начался весь путь и где он закончился.', [
        variant(triangle, ['triangle-connected', [3, 0], [0, 2], null], 'ABC', [2, 1, 0]),
        variant(triangle, ['triangle-transfer', [2, 1], [1, -2], [-2, 2]], 'MNP', [0, 2, 2]),
        triangle('triangle-return', [3, 0], [-3, 0], [4, 2]),
        variant(triangle, ['triangle-left', [-2, 0], [0, 3], null], 'BCA', [1, 0, 1]),
        variant(triangle, ['triangle-transfer-up', [1, -2], [2, 3], [-2, -2]], 'KLM', [2, 1, 0]),
        variant(triangle, ['triangle-inline', [0, 2], [0, 2], [2, -2]], 'NPR', [0, 2, 2])
      ]),
    lesson('parallelogram', 'Сложение по правилу параллелограмма', 'Отложи обе стрелки из одной точки и проведи диагональ суммы.',
      'Если у двух неколлинеарных векторов общее начало, дострой параллелограмм на этих стрелках. Сумма — диагональ из общего начала. По двум сторонам параллелограмма можно пройти в любом порядке: конец суммы будет тот же.',
      'Сначала найди общее начало стрелок. Затем дострой две стороны, параллельные данным.', [
        parallelogram('parallelogram-rectangle', [3, 0], [0, 2], [2, 2], 'ABCDE', [1, 2, 1]),
        parallelogram('parallelogram-slanted', [3, 0], [-1, 2], [4, 2], 'PQRSM', [0, 1, 3]),
        parallelogram('parallelogram-down', [1, -2], [2, 0], [-1, -2], 'KLMNT', [2, 0, 0]),
        parallelogram('parallelogram-left', [-2, 1], [-1, -2], [-1, 3], 'CDABE', [0, 2, 2]),
        parallelogram('parallelogram-tall', [1, 3], [2, 1], [2, 4], 'MNKPT', [2, 1, 0]),
        parallelogram('parallelogram-rotated', [-1, -2], [2, -1], [3, 1], 'DBACE', [1, 0, 3])
      ]),
    lesson('difference', 'Противоположный вектор и вычитание', 'Разверни стрелку. Найди разность по концам двух векторов.',
      'У противоположных векторов одинаковая длина и противоположные направления. Вектор BA противоположен AB. Чтобы вычесть b, прибавь противоположный к b вектор. Если у a и b общее начало, стрелка a − b идёт от конца b к концу a.',
      'Представь, что уже прошёл по b. Какая стрелка доведёт тебя оттуда до конца a?', [
        opposite('opposite-horizontal', [0, 0], [3, 0]),
        variant(subtraction, ['difference-perpendicular', [3, 0], [0, 2]], 'PMN', [0, 1]),
        variant(subtraction, ['difference-collinear', [4, 0], [1, 0]], 'KLM', [2, 0]),
        variant(opposite, ['opposite-diagonal', [-1, -1], [1, 2]], 'CD', [0, 1]),
        variant(subtraction, ['difference-slanted', [-1, 2], [2, -1]], 'STR', [1, 2]),
        variant(subtraction, ['difference-left', [-3, 1], [-1, 2]], 'KNP', [2, 0])
      ]),
    lesson('scale', 'Умножение вектора на число', 'Измени длину стрелки и проверь её направление.',
      'При умножении на положительное число направление сохраняется. При умножении на отрицательное — меняется на противоположное. Длина умножается на модуль числа. Умножение на нуль даёт нулевой вектор.',
      'Сначала посмотри на знак числа. Затем реши, во сколько раз изменится длина.', [
        variant(scaling, ['scale-two-right', [2, 0], 2], 'KLM', [0, 1]),
        variant(scaling, ['scale-minus-two-up', [0, 2], -2], 'MLK', [1, 2]),
        scaling('scale-zero', [2, 1], 0),
        variant(scaling, ['scale-two-diagonal', [-1, 1], 2], 'LKM', [2, 0]),
        variant(scaling, ['scale-minus-three', [1, -1], -3], 'MLK', [0, 2]),
        variant(scaling, ['scale-three-up', [0, 1], 3], 'KML', [1, 1])
      ]),
    lesson('coordinates', 'Координаты вектора по клеткам', 'Посчитай шаги от начала к концу и поставь знаки.',
      'Первая координата показывает изменение по горизонтали, вторая — по вертикали. Вправо и вверх считаем со знаком плюс, влево и вниз — со знаком минус. Если заданы координаты точек, вычти координаты начала из координат конца по каждой оси.',
      'Начни считать в хвосте стрелки. Отдельно проследи горизонтальный и вертикальный шаг.', [
        coordinates('coordinates-right', [0, 0], [3, 1], 0),
        coordinates('coordinates-down', [1, 2], [3, -1], 1),
        coordinates('coordinates-from-points', [-2, -1], [1, 1], 1, true),
        coordinates('coordinates-left', [2, 0], [-2, 2], 0),
        coordinates('coordinates-zero', [-1, -1], [2, -1], 1, true),
        coordinates('coordinates-negative', [2, 2], [-1, -1], 0, true)
      ]),
    lesson('length', 'Длина вектора на сетке', 'Сосчитай клетки вдоль стрелки или найди гипотенузу.',
      'Длина вектора — расстояние между его началом и концом. На горизонтальной или вертикальной стрелке достаточно посчитать клетки. У наклонной стрелки проведи горизонтальный и вертикальный катеты и найди гипотенузу по теореме Пифагора.',
      'Для наклонной стрелки посчитай отдельно клетки по горизонтали и по вертикали. Они дадут два катета.', [
        length('length-horizontal', [3, 0], [0, 0]),
        length('length-vertical', [0, -1], [0, 3]),
        length('length-diagonal', [0, 0], [3, 4]),
        update(length('length-left-up', [1, -1], [-3, 2]), length('length-left-up', [1, -1], [-7, 5])),
        update(length('length-down', [2, 2], [2, -3]), length('length-down', [2, 2], [2, -5])),
        update(length('length-left-down', [2, 2], [-1, -2]), length('length-left-down', [2, 2], [-10, -3]))
      ]),
    lesson('dot', 'Первое скалярное произведение', 'Посмотри на угол, затем посчитай по двум парам координат.',
      'Скалярное произведение двух векторов — число. Для ненулевых перпендикулярных векторов оно равно нулю. При остром угле оно положительное, при тупом — отрицательное. По координатам умножаем первые координаты друг на друга, затем вторые и складываем два результата. Это правило работает и для нулевого вектора.',
      'Для прямого угла произведение равно нулю. При счёте по координатам умножай первое число на первое, второе на второе, затем сложи.', [
        dot('dot-right-angle', [3, 0], [0, 2], true),
        dot('dot-small', [2, 0], [3, 1]),
        dot('dot-opposite', [2, 0], [-3, 0]),
        dot('dot-right-angle-left', [0, -2], [-3, 0], true),
        dot('dot-mixed-sign', [2, 1], [1, -1]),
        dot('dot-diagonal-right-angle', [1, 2], [-2, 1])
      ])
  ];
  root.ProfileVectorPractice = Object.fromEntries(lessons
    .filter(lesson => lesson.tasks.some(t => variants.has(t.id)))
    .map(lesson => [lesson.id, lesson.tasks.map(t => variants.get(t.id) || t)]));
  root.ProfileVectorBasics = lessons;
  if (typeof module !== 'undefined' && module.exports) module.exports = lessons;
})(globalThis);
