// Lesson experiments are disposable. Inputs change the drawing and explanation,
// never the course score, saved answer or eligibility for independent work.
(function (root) {
  'use strict';

  const labs = {
    ribbon: {
      lessons: ['g5-fractions', 'g5-parts', 'g6-fractions'], choices: [1, 2, 3, 4],
      compute: k => ({ k, count: 5 * k, shaded: 2 * k, size: 60 / (5 * k) }), draw: ribbon
    },
    boats: {
      lessons: ['g5-logic', 'g6-logic', 'g7-logic'], range: [0, 8],
      compute: triples => ({ triples, doubles: 8 - triples, seats: 16 + triples }), draw: boats
    },
    mirror: {
      lessons: ['g6-geometry'], choices: ['x', 'y', 'origin'],
      compute: axis => ({ axis, x: axis === 'x' ? -4 : 4, y: axis === 'y' ? 2 : -2 }), draw: mirror
    },
    bells: {
      lessons: ['g6-divisibility', 'g7-divisibility'], choices: [3, 5, 7, 10],
      compute(period) {
        let next = period;
        while (next % 4) next += period;
        return { period, next };
      }, draw: bells
    },
    opposites: {
      lessons: ['g6-coordinates', 'g6-integers', 'g7-numberline'], range: [-5, 5], start: -3,
      compute: x => ({ x, y: -x, distance: Math.abs(x) }), draw: opposites
    },
    rates: {
      lessons: ['g6-motion', 'g6-ratio', 'g7-motion-work', 'g8-motion-work'], choices: [1, 2, 6, 8, 11],
      compute: rate => ({ rate, total: 4 + rate, duration: 60 / (rate + 4) }), draw: rates
    },
    vertex: {
      lessons: ['g7-angles', 'g7-triangles', 'g7u-geometry-proof', 'g8u-geometry-chain'],
      range: [50, 120, 10], start: 60,
      compute: angle => ({ angle, base: (180 - angle) / 2 }), draw: vertex
    },
    squares: {
      lessons: ['g7-area', 'g7u-polynomials', 'g8u-transform'], range: [1, 5], start: 2,
      compute: cut => ({ cut, short: 8 - cut, long: 8 + cut, area: 64 - cut ** 2 }), draw: squares
    },
    clubs: {
      lessons: ['g7u-counting', 'g10-sets'], range: [0, 5], start: 2,
      compute: both => ({ both, a: 5 - both, b: 6 - both, either: 11 - both, neither: 1 + both }), draw: clubs
    },
    root: {
      lessons: ['g8-roots'], range: [9, 25], start: 12,
      compute: area => ({ area, side: Math.sqrt(area), lower: Math.floor(Math.sqrt(area)) }), draw: squareRoot
    },
    parabola: {
      lessons: ['g8-quadratics', 'g8-functions', 'g10-graphs-build', 'g10-graphs-read'], range: [0, 5], start: 3,
      compute(height) {
        const dx = Math.sqrt(Math.max(0, height - 1));
        return { height, xs: height < 1 ? [] : height === 1 ? [1] : [1 - dx, 1 + dx] };
      }, draw: parabola
    },
    hole: {
      lessons: ['g8-fractions', 'g8u-rational-equations', 'g10-rational-inequalities'], range: [-1, 5], start: 4,
      compute: height => ({ height, x: height - 1, allowed: height !== 2 }), draw: hole
    },
    pairs: {
      lessons: ['g8-probability', 'g8u-probability-cases', 'g10-conditional'], choices: ['replace', 'remove'],
      compute: rule => ({ rule, count: rule === 'replace' ? 16 : 12 }), draw: pairs
    },
    cube: {
      lessons: ['g10-space-lines', 'g10-stereometry'], range: [1, 11], start: 3,
      compute: section, draw: cube
    }
  };

  // Intersect x+y+z=t with all twelve edges of the unit cube. A plane through
  // a vertex hits three edges at once. Count the point only once. The right
  // panel uses an orthonormal basis of the plane, keeping its angles and shape.
  const flat = ([x, y, z]) => [(x - y) / Math.SQRT2, (x + y - 2 * z) / Math.sqrt(6)];
  function section(position) {
    const points = new Map(), t = position / 4;
    for (let axis = 0; axis < 3; axis++) {
      for (const a of [0, 1]) for (const b of [0, 1]) {
        const v = t - a - b;
        if (v < 0 || v > 1) continue;
        const point = [a, b];
        point.splice(axis, 0, v);
        points.set(point.join(), point);
      }
    }
    const angle = p => { const [u, v] = flat(p); return Math.atan2(v, u); };
    const vertices = Array.from(points.values()).sort((a, b) => angle(a) - angle(b));
    return { position, vertices, count: vertices.length };
  }

  // Keep the invariant or counterexample out of the initial question. The
  // learner should predict it before changing the control.
  const ru = {
    reset: 'Сначала', practice: 'Решить самому', repeat: 'Повторить задачу',
    ribbon: {
      title: 'Станет ли цветная часть длиннее?',
      prompt: 'Обе ленты по 60 см. Раздели каждый кусочек нижней ленты на несколько равных частей.',
      label: 'Частей в одном кусочке', unit: 'см',
      describe: ({ shaded, count }) => `Сверху закрашено 2 из 5 частей, снизу ${shaded} из ${count}.`,
      result: ({ size, count, shaded }) => `Длина одной части теперь ${size} см. Закрашено по-прежнему 24 см. Поэтому ${shaded}/${count} = 2/5.`
    },
    boats: {
      title: 'Как посадить 21 пассажира?',
      prompt: 'Восемь лодок на два или три места. Замени несколько двухместных лодок, чтобы заполнить все места.',
      label: 'Трёхместных лодок',
      describe: ({ triples, doubles, seats }) => `Трёхместных лодок ${triples}, двухместных ${doubles}. Всего мест ${seats}.`,
      result: ({ seats }) => seats === 21 ? 'Все поместились! Было 16 мест. Каждая замена добавила одно место. Как найти число замен без перебора?'
        : `Сейчас мест ${seats}. ${seats < 21 ? 'Нужны ещё места' : 'Есть лишние места'}. Замени одну лодку и посмотри, как изменится сумма.`
    },
    mirror: {
      title: 'По другую сторону оси',
      prompt: 'Точку A(−4; 2) отразили относительно оси x. Выбери другую ось или центр O. Какие знаки изменятся?',
      label: 'Отражение', choice: { x: 'Ось x', y: 'Ось y', origin: 'Центр O' },
      describe: ({ x, y }) => `Координаты образа точки A равны ${x} и ${y}.`,
      result: ({ axis, x, y }) => `A′(${x}; ${y}). ${axis === 'origin' ? 'Центр O делит отрезок AA′ пополам. Знак сменили обе координаты.' : 'Ось делит отрезок AA′ пополам и перпендикулярна ему. Какая координата осталась прежней?'}`
    },
    bells: {
      title: 'Когда сигналы совпадут снова?',
      prompt: 'Оба сигнала прозвучали в нулевую секунду. Первый повторяется каждые четыре секунды. Меняй период второго.',
      label: 'Период второго сигнала, с',
      describe: ({ period, next }) => `Периоды 4 и ${period} секунд. Первое совпадение после старта через ${next} с.`,
      result: ({ period, next }) => `Первое общее кратное после нуля — ${next}. Проверь оба ряда. Почему при периодах 4 и ${period} ${next === 4 * period ? 'получилось их произведение' : 'ждать 40 секунд не пришлось'}?`
    },
    opposites: {
      title: 'Встретятся ли две точки?',
      prompt: 'Перемести A через ноль. Точка B всегда симметрична ей относительно нуля. Что происходит с расстоянием AB?',
      label: 'Координата A',
      describe: ({ x, y, distance }) => `A в точке ${x}, B в точке ${y}. От каждой до нуля ${distance}.`,
      result: ({ x, y, distance }) => x === 0 ? 'Точки совпали в нуле. Какое ещё число могло бы совпасть со своим противоположным?'
        : `|${x}| = |${y}| = ${distance}. Расстояние AB вдвое больше. Проверь, что середина отрезка остаётся в нуле.`
    },
    rates: {
      title: 'Два насоса, один бак',
      prompt: 'В баке показан приток за минуту. Справа каждая зелёная клетка — минута работы. Первый насос даёт 4 л/мин. Как набрать 60 л за 5 минут?',
      label: 'Второй насос, л/мин', minute: 'мин',
      describe: ({ rate, duration }) => `Вместе насосы подают по 4 и ${rate} литров за минуту. Бак заполнится за ${duration} мин.`,
      result: ({ rate, total, duration }) => `За минуту набирается 4 + ${rate} = ${total} л. Время заполнения равно 60 ÷ ${total} = ${duration} мин. ${duration === 5 ? 'Цель достигнута!' : 'Какой общий расход нужен для цели?'}`
    },
    vertex: {
      title: 'Что делит высота?',
      prompt: 'Две стороны треугольника равны. Увеличь угол между ними на 10°. На сколько изменится каждый угол у основания?',
      label: 'Угол при вершине', value: ({ angle }) => `${angle}°`,
      describe: ({ angle, base }) => `При вершине ${angle} градусов, у основания по ${base} градусов. Высота проведена к основанию.`,
      result: ({ angle, base }) => `У основания по (180° − ${angle}°) ÷ 2 = ${base}°. Сложи фигуру мысленно по высоте. Почему обе половины совпадут?`
    },
    squares: {
      title: 'Две фигуры, одна площадь?',
      prompt: 'Из квадрата со стороной 8 вырезали маленький квадрат. Меняй размер выреза. Следи, куда переходит тёмная часть.',
      label: 'Сторона выреза',
      describe: ({ cut, short, long }) => `Квадрат со стороной 8 без угла ${cut} на ${cut}. Справа те же части образуют прямоугольник ${short} на ${long}.`,
      result: ({ cut, short, long, area }) => `8² − ${cut}² = ${short} × ${long} = ${area}. После поворота тёмной части одна сторона стала короче на ${cut}, другая длиннее на столько же.`
    },
    clubs: {
      title: 'Кого посчитали дважды?',
      prompt: 'Из 12 ребят пятеро ходят в кружок A, шестеро в B. Что изменится, если больше ребят будут ходить в оба кружка?',
      label: 'Ходят в оба кружка', neither: 'Вне кружков',
      describe: ({ a, b, both, neither }) => `Только A — ${a}, только B — ${b}, в обоих ${both}, вне кружков ${neither}.`,
      result: ({ both, either, neither }) => `Хотя бы один кружок посещают 5 + 6 − ${both} = ${either}. Вне кружков — ${neither} из 12. Почему число в пересечении вычитаем один раз?`
    },
    root: {
      title: 'Где окажется корень?',
      prompt: 'Меняй площадь квадрата на единицу. Точка показывает длину стороны. Когда она попадёт точно на деление?',
      label: 'Площадь квадрата',
      describe: ({ area, lower, side }) => `Площадь ${area}. Сторона равна корню из ${area}, ${side === lower ? 'ровно ' + lower : 'между ' + lower + ' и ' + (lower + 1)}.`,
      result: ({ area, lower, side }) => side === lower ? `Точно на делении! ${lower}² = ${area}, поэтому √${area} = ${lower}. Найди ещё один такой квадрат.`
        : `${lower}² < ${area} < ${lower + 1}². Значит, ${lower} < √${area} < ${lower + 1}. Почему при одной и той же прибавке площади сторона растёт всё медленнее?`
    },
    parabola: {
      title: 'Как получить один корень?',
      prompt: 'Двигай прямую y = m вдоль оси y. Когда две точки пересечения с параболой y = (x − 1)² + 1 сольются?',
      label: 'Высота m',
      describe: ({ height, xs }) => `Прямая на уровне ${height}. Число общих точек с параболой — ${xs.length}.`,
      result: ({ height, xs }) => xs.length === 1 ? 'При m = 1 прямая проходит через вершину. Квадрат равен нулю только при x = 1.'
        : xs.length ? `Две точки. Справа в равенстве (x − 1)² = ${height - 1} положительное число. Как найти обе абсциссы?`
          : 'Прямая ниже вершины. Квадрат не может равняться −1, поэтому общих точек нет.'
    },
    hole: {
      title: 'Куда делось одно решение?',
      prompt: 'Пересеки график y = (x² − 1)/(x − 1) прямой y = m. Попробуй провести её через пустой кружок.',
      label: 'Высота m',
      describe: ({ height, allowed, x }) => `Уровень ${height}. ${allowed ? 'Пересечение при x = ' + x : 'В точке x = 1 дробь не определена'}.`,
      result: ({ allowed, x }) => allowed
        ? `Получили x = ${x}. После сокращения y = x + 1, но одно значение x запрещено. Проверь знаменатель.`
        : 'При m = 2 подошёл бы x = 1. В исходной дроби знаменатель обращается в ноль. Решений нет.'
    },
    pairs: {
      title: 'Вернуть первый шар?',
      prompt: 'В мешке два тёмных и два светлых шара. Наугад тянем первый шар (строка), затем второй (столбец). Как чаще получить разные цвета?',
      label: 'После первого выбора', choice: { replace: 'Вернуть', remove: 'Убрать' },
      describe: ({ count }) => `Строки — первый шар, столбцы — второй. Из ${count} равновозможных пар в восьми цвета различаются.`,
      result: ({ count }) => `Подходят 8 пар со звёздочкой из ${count}. ${count === 12 ? 'Повтор того же шара невозможен. Четыре пары на диагонали исчезли, а все удачные остались.' : 'Один и тот же шар может выпасть дважды. Сравни теперь с выбором без возвращения.'}`
    },
    cube: {
      title: 'Сколько сторон у сечения?',
      prompt: 'Плоскость перпендикулярна диагонали куба. Веди её от вершины к центру. В какой момент появятся новые стороны?',
      label: 'Положение на диагонали', value: ({ position }) => `${position}/12`, face: 'Вид сечения',
      describe: ({ position, count }) => `Положение на диагонали ${position}/12. Число сторон сечения — ${count}.`,
      result: ({ position, count }) => position === 6
        ? 'В центре получился правильный шестиугольник. Его вершины делят шесть рёбер куба пополам. Что будет дальше?'
        : count === 6 ? 'Плоскость пересекает все шесть граней. Каждая даёт одну сторону. Найди положение, где все стороны равны.'
          : 'Три стороны. Каждая лежит на своей грани куба. Сдвинь плоскость к центру и проследи, как меняется число пересечённых граней.'
    }
  };

  const esc = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  const list = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const label = (x, y, value, cls = '') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="middle">${esc(value)}</text>`;
  const line = (d, cls = 'ink') => `<path class="${cls}" d="${d}" fill="none"/>`;
  const box = (x, y, w, h, cls) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}"/>`;
  const dot = (x, y, cls = 'point', r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
  const group = (x, y, shapes) => `<g transform="translate(${x} ${y})">${shapes}</g>`;
  const corner = (x, y) => group(x, y, line('M0 -7H7V0', 'corner'));

  function ribbon({ count, shaded }, words) {
    const strip = (y, n, pieces) => group(14, y,
      list(n, i => box(i * 280 / n, 0, 280 / n - 2, 32, i < pieces ? 'pine' : 'foam')) +
      label(140, -9, `${pieces}/${n}`));
    return strip(33, 5, 2) + strip(101, count, shaded) +
      line('M125 66V100M14 143v5h278v-5', 'guide') + label(153, 168, '60 ' + words.unit);
  }

  function boats({ triples, doubles, seats }) {
    return list(8, i => group(43 + i % 4 * 74, 32 + Math.floor(i / 4) * 54,
      line('M-30 0Q-6 -31 30 0Q-6 31 -30 0Z', i < triples ? 'pine' : 'deep') +
      dot(-9, 0, 'seat') + dot(6, 0, 'seat') + (i < triples ? dot(19, 0, 'extra', 4) : '') +
      line('M-24 20q7 5 14 0t14 0t14 0', 'guide'))) +
      label(154, 150, `${doubles} × 2 + ${triples} × 3 = ${seats}`, 'large');
  }

  function mirror({ axis, x, y }) {
    const px = 154 + 23 * x, py = 88 - 23 * y;
    return list(11, i => line(`M${39 + 23 * i} 19v138`, 'grid')) +
      list(7, i => line(`M39 ${19 + 23 * i}h230`, 'grid')) +
      line('M22 88H285l-6 -4m6 4-6 4', axis === 'x' ? 'focus' : 'ink') +
      line('M154 165V8l-4 6m4-6 4 6', axis === 'y' ? 'focus' : 'ink') +
      line(`M62 42L${px} ${py}`, 'guide') +
      (axis === 'x' ? corner(62, 88) : axis === 'y' ? corner(154, 42) : dot(154, 88)) +
      label(295, 92, 'x') + label(169, 15, 'y') + label(143, 105, 'O') +
      dot(62, 42, 'deep', 6) + label(62, 31, 'A') + dot(px, py) + label(px, py + (y < 0 ? 20 : -10), 'A′');
  }

  function bells({ period, next }) {
    const x = n => 14 + n * 10;
    return box(x(next) - 7, 28, 14, 106, 'sun') +
      [4, period].map((p, i) => group(0, 55 + i * 58,
        line('M14 0H294', 'guide') + label(154, -18, `+${p}`) +
        list(29, t => dot(x(t), 0, t % p ? 'tick' : t === next ? 'point' : 'deep', t % p ? 1.5 : 5)))).join('') +
      line('M14 144H294', 'ink') + list(8, i => label(x(i * 4), 164, i * 4));
  }

  function opposites({ x, y, distance }) {
    const px = v => 154 + 24 * v;
    return line('M14 82H295l-6 -4m6 4-6 4', 'ink') +
      list(11, i => line(`M${px(i - 5)} 77v10`) + label(px(i - 5), 105, i - 5)) +
      line(`M${px(x)} 82H154`, 'segment') + line(`M154 82H${px(y)}`, 'focus') +
      dot(px(x), 82, 'deep', 6) + dot(px(y), 82) +
      (distance ? label(px(x), 64, 'A') + label(px(y), 64, 'B') : label(154, 64, 'A = B')) +
      label(154, 147, `AB = ${distance} + ${distance}`, 'large');
  }

  function rates({ total, duration }, words) {
    // Twelve equal widths on the right correspond to twelve minutes.
    return line('M18 20V150H108V20', 'ink') +
      box(22, 146 - 2 * total, 82, 2 * (total - 4), 'sun') + box(22, 138, 82, 8, 'pine') +
      list(5, n => line(`M18 ${26 + n * 24}h9`)) + label(61, 40, '60') +
      label(61, 109, '1 ' + words.minute) +
      list(12, i => box(135 + i % 4 * 40, 24 + Math.floor(i / 4) * 34, 34, 26, i < duration ? 'pine' : 'foam')) +
      label(210, 150, `${duration} ${words.minute}`, 'large');
  }

  function vertex({ angle, base }) {
    const theta = angle * Math.PI / 360;
    const dx = 112 * Math.sin(theta), dy = 112 * Math.cos(theta);
    const y = 143 - dy;
    const tick = side => `<g transform="translate(${154 + side * dx / 2} ${143 - dy / 2}) rotate(${-side * angle / 2})">${line('M-6 0H6', 'ink')}</g>`;
    return line(`M${154 - dx} 143L154 ${y}L${154 + dx} 143Z`, 'triangle') +
      line(`M154 ${y}V143`, 'guide') + corner(154, 143) + tick(-1) + tick(1) +
      (angle === 90 ? `<g transform="translate(154 ${y}) rotate(45)">${line('M8 0V8H0', 'corner')}</g>` : '') +
      label(154, y - 11, angle + '°', 'large') +
      label(154 - dx, 164, base + '°') + label(154 + dx, 164, base + '°');
  }

  function squares({ cut, short, long }) {
    const a = 11 * cut, b = 11 * short, y = 127 - b;
    return box(12, 39, 88, 88, 'outline') + box(12, 39, b, a, 'deep') +
      box(12, y, 88, b, 'lime') + corner(12, 127) +
      label(56, 148, '8') + label(100 - a / 2, 29, cut) +
      line('M108 91h17l-5 -5m5 5-5 5') +
      box(149, y, 88, b, 'lime') + box(237, y, a, b, 'deep') + corner(149, 127) +
      label(149 + long * 5.5, 148, long) + label(138, y + b / 2 + 4, short);
  }

  function clubs({ both, a, b, neither }, words) {
    return box(9, 6, 290, 162, 'outline') + dot(112, 75, 'set-a', 60) + dot(196, 75, 'set-b', 60) +
      label(92, 46, 'A') + label(216, 46, 'B') +
      label(92, 81, a, 'large') + label(154, 81, both, 'large') + label(216, 81, b, 'large') +
      label(154, 155, `${words.neither} · ${neither}`);
  }

  function squareRoot({ area, side }) {
    const n = side * 19;
    return box(154 - n / 2, 104 - n, n, n, 'lime') + corner(154 - n / 2, 104) +
      label(154, 109 - n / 2, area, 'large') +
      line('M24 138H284l-7 -4m7 4-7 4') +
      list(3, i => line(`M${44 + i * 110} 133v10`) + label(44 + i * 110, 163, 3 + i)) +
      dot(44 + (side - 3) * 110, 138) + label(44 + (side - 3) * 110, 127, '√' + area);
  }

  function chart({ height }, x, y, xMin, xMax, yMin, yMax) {
    return list(xMax - xMin + 1, i => line(`M${x(i + xMin)} ${y(yMin)}V${y(yMax)}`, 'grid')) +
      list(yMax - yMin + 1, j => line(`M${x(xMin)} ${y(j + yMin)}H${x(xMax)}`, 'grid')) +
      line(`M${x(xMin)} ${y(0)}H${x(xMax)}l-7 -4m7 4-7 4M${x(0)} ${y(yMin)}V${y(yMax)}l-4 7m4-7 4 7`) +
      label(x(xMax) + 4, y(0) + 16, 'x') + label(x(0) - 14, y(yMax) + 4, 'y') +
      label(x(0) - 10, y(0) + (height < 0 ? -7 : 15), '0') +
      label(x(1), y(0) + (height < 0 ? -7 : 15), '1') +
      line(`M${x(xMin)} ${y(height)}H${x(xMax)}`, 'focus') +
      label(278, y(height) + 4, 'm=' + height);
  }

  function parabola(values) {
    const x = n => 123 + 24 * n, y = n => 147 - 22 * n;
    return chart(values, x, y, -4, 5, -1, 6) +
      line(`M${x(-1.25)} ${y(6.0625)} Q${x(1)} ${y(-4.0625)} ${x(3.25)} ${y(6.0625)}`, 'segment') +
      values.xs.map(n => dot(x(n), y(values.height))).join('');
  }

  function hole(values) {
    const x = n => 124 + 22 * n, y = n => 120 - 18 * n;
    return chart(values, x, y, -4, 5, -2, 6) + line(`M${x(-3)} ${y(-2)}L${x(5)} ${y(6)}`, 'segment') +
      dot(x(1), y(2), 'empty', 7) + (values.allowed ? dot(x(values.x), y(values.height)) : '');
  }

  function pairs({ rule, count }) {
    const ball = (n, x, y) => dot(x, y, n < 2 ? 'deep' : 'lime', 12) + label(x, y + 4, n + 1, n < 2 ? 'white' : '');
    return list(4, i => ball(i, 68 + 34 * i, 17) + ball(i, 34, 51 + 34 * i) +
      list(4, j => group(68 + j * 34, 51 + i * 34,
        i === j && rule === 'remove' ? line('M-7 -7L7 7M7 -7L-7 7', 'focus')
          : (i < 2) === (j < 2) ? box(-14, -14, 28, 28, 'foam')
            : box(-14, -14, 28, 28, 'sun') + label(0, 6, '★')))) +
      label(246, 92, `8 / ${count}`, 'large');
  }

  function cube({ vertices, count }, words) {
    const project = ([x, y, z]) => [69 + 60 * x - 44 * y, 88 + 18 * x + 30 * y - 69 * z];
    const front = p => { const [u, v] = flat(p); return [236 + 69 * u, 80 + 69 * v]; };
    const polygon = view => {
      const points = vertices.map(view);
      return line('M' + points.join('L') + 'Z', 'slice') + points.map(([x, y]) => dot(x, y, 'point', 3.7)).join('');
    };
    return line('M69 88L129 106M69 88L25 118M69 88V19M69 88L85 67', 'guide') +
      line('M69 19L129 37V106L85 136L25 118V49ZM25 49L85 67L129 37M85 67V136') +
      line('M76 133.3v-9L85 127', 'corner') +
      polygon(project) + polygon(front) + label(77, 161, `n = ${count}`) + label(236, 161, words.face);
  }


  const byLesson = new Map(Object.entries(labs).flatMap(([key, lab]) => lab.lessons.map(id => [id, key])));
  const start = lab => lab.start ?? lab.choices?.[0] ?? lab.range[0];
  const readout = (words, state, value) => words.value ? words.value(state) : String(value);
  function figure(lab, words, state) {
    return `<svg viewBox="0 0 308 176" role="img" aria-label="${esc(words.describe(state))}" focusable="false">
      ${lab.draw(state, words)}</svg>`;
  }

  function controls(lab, words, state) {
    const value = start(lab);
    if (lab.choices) {
      const buttons = lab.choices.map(n => `<button type="button" data-lab-value="${n}"
        aria-pressed="${n === value}">${esc(words.choice?.[n] ?? n)}</button>`);
      return `<div class="ll-choices" role="group" aria-label="${esc(words.label)}"><b>${esc(words.label)}</b>${buttons.join('')}</div>`;
    }
    const [min, max, step = 1] = lab.range, text = esc(readout(words, state, value));
    return `<label>${esc(words.label)} <b>${text}</b>
      <input type="range" data-lab-range min="${min}" max="${max}" step="${step}" value="${value}"
        aria-label="${esc(words.label)}" aria-valuetext="${text}"></label>`;
  }

  // Some lessons cover several skills. Offer an unseen exercise that uses
  // the same idea before switching to the rest of the lesson.
  const related = {
    'g5-fractions': [4, 1], 'g5-logic': [6], 'g6-logic': [3], 'g6-geometry': [2, 3],
    'g6-motion': [6, 3], 'g7-angles': [3, 4], 'g7-area': [3, 4],
    'g7-triangles': [1, 2], 'g8-motion-work': [3, 4], 'g8u-geometry-chain': [1, 2],
    'g8u-probability-cases': [3, 4], 'g8u-rational-equations': [1, 2], 'g10-conditional': [3, 4]
  };
  function practice(lesson, route, store) {
    if (!store) return '';
    const current = store.learning.resume[route]?.task;
    const other = { tasks: lesson.tasks.filter(t => t.id !== current) };
    const preferred = related[lesson.id] || [];
    const same = { tasks: preferred.map(n => other.tasks.find(t => t.id === `${lesson.id}-${n}`)).filter(Boolean) };
    const fresh = (pool, level) => root.VPRLearningProgress.freshTask(store, pool, null, level);
    const target = fresh(same) || fresh(other, 'exam') || fresh(other);
    const task = target || other.tasks.find(t => t.level === 'exam');
    if (!task) return '';
    const hash = new URLSearchParams({ view: 'lesson', route, lesson: lesson.id, task: task.id, mode: 'solo' });
    return `<a data-lab-solo href="#${esc(hash)}">${esc(target ? ru.practice : ru.repeat)} <span aria-hidden="true">→</span></a>`;
  }

  function render(lessonId, route, store) {
    const key = byLesson.get(lessonId);
    if (!key || root.VPRBoardMode) return '';
    const lesson = root.VPR_DATA.lessons.find(l => l.id === lessonId);
    if (!lesson?.routes.includes(route)) return '';
    const lab = labs[key], words = ru[key], state = lab.compute(start(lab));
    return `<section data-lesson-lab="${key}" aria-label="${esc(words.title)}">
      <div class="ll-figure">${figure(lab, words, state)}</div>
      <div class="ll-panel">
        <h3>${esc(words.title)}</h3>
        <p>${esc(words.prompt)}</p>
        ${controls(lab, words, state)}
        <p class="ll-result" role="status"></p>
        <div class="ll-footer"><button type="button" data-lab-reset><span aria-hidden="true">↺</span> ${esc(ru.reset)}</button>
          ${practice(lesson, route, store)}
        </div>
      </div>
    </section>`;
  }

  function update(el, reset = false) {
    const section = el.closest('[data-lesson-lab]');
    if (!section || root.VPRBoardMode) return;
    const key = section.dataset.lessonLab, lab = labs[key], words = ru[key];
    const range = section.querySelector('[data-lab-range]');
    const value = reset ? start(lab) : range ? range.valueAsNumber
      : lab.choices.find(n => String(n) === el.dataset.labValue);
    if (value === undefined) return;
    const state = lab.compute(value);
    if (range) {
      if (reset) range.value = value;
      const text = readout(words, state, value);
      range.setAttribute('aria-valuetext', text);
      section.querySelector('label b').textContent = text;
    } else {
      for (const control of section.querySelectorAll('[data-lab-value]')) {
        control.setAttribute('aria-pressed', control.dataset.labValue === String(value));
      }
    }
    section.querySelector('.ll-figure').innerHTML = figure(lab, words, state);
    section.querySelector('.ll-result').textContent = reset ? '' : words.result(state);
    if (reset) (range || section.querySelector('[data-lab-value]')).focus({ preventScroll: true });
  }

  root.document.addEventListener('input', e => {
    if (e.target.matches('[data-lab-range]')) update(e.target);
  });
  root.document.addEventListener('click', e => {
    const control = e.target.closest('[data-lab-value], [data-lab-reset]');
    if (control) update(control, control.hasAttribute('data-lab-reset'));
  });
  root.VPRLessonLabs = { render };
})(window);
