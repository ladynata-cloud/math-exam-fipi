// The range controls one physical quantity. Only trusted labels and bounded
// values are sent to the SVG renderer, never URL fragments or pupil input.
(function (root) {
  'use strict';

  const ink = '#173e3c', green = '#176652', mint = '#badfca', sea = '#468b7c';
  const amber = '#f0c86b', rust = '#9d421e', ivory = '#fffef9', line = '#c6d9cd';
  const f = (n, places = 4) => String(Number(n.toFixed(places))).replace('.', ',').replace('-', '−');
  const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const group = (x, y, content) => `<g transform="translate(${x} ${y})">${content}</g>`;
  const path = (d, stroke = ink, w = 1.5, fill = 'none', dash = '') =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-dasharray="${dash || 'none'}"/>`;
  const rect = (x, y, width, height, fill, rx = 0, stroke = 'none') =>
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}" rx="${rx}" stroke="${stroke}"/>`;
  const dot = (x, y, r, fill, stroke = 'none') =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const text = (x, y, value, size = 14, fill = ink, weight = 650, anchor = 'middle') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${esc(value)}</text>`;
  const math = (x, y, value, color = ink, size = 20) =>
    `<g font-family="Georgia, serif">${text(x, y, value, size, color)}</g>`;

  // One package costs exactly one full division of the budget scale.
  function budget(n) {
    const total = n * 40, rest = 275 - total;
    const pack = i => {
      const inside = i < n, fill = !inside ? '#e9efe8' : i < 6 ? mint : amber;
      const stroke = !inside ? line : i < 6 ? green : rust;
      return group(20 + i * 35, 31,
        path('M3 0H31L28 6V28L31 34H3L6 28V6Z', stroke, 1.2, fill) +
        path('M6 6H28M6 28H28', stroke, 1) +
        (inside ? text(17, 21, '40', 12, stroke) : ''));
    };
    return [text(20, 19, 'Сырки по 40 ₽', 13, green, 700, 'start') +
      text(300, 19, `${total} ₽`, 16, rest < 0 ? rust : ink, 800, 'end') +
      many(8, pack) + rect(20, 78, 280, 12, line, 3) +
      rect(20, 78, Math.min(total, 275) * 0.875, 12, green, 3) +
      (rest < 0 ? rect(260.625, 78, -rest * 0.875, 12, rust, 1) : '') +
      many(9, i => path(`M${20 + i * 35} 91v5`, ink, 1)) +
      path('M260.625 72V107', rust, 2) + dot(260.625, 73, 3.5, amber, rust) +
      text(20, 118, '0 ₽', 13, ink, 600, 'start') + text(260, 122, '275 ₽', 15, rust),
    rest < 0 ? `Не хватает ${-rest} ₽. Убери один сырок и проверь снова.` :
      `Останется ${rest} ₽. ${rest < 40 ? 'Ещё один сырок уже не купить.' : 'Хватит ещё как минимум на один сырок.'}`];
  }

  function signs(m, bet) {
    const n = Math.abs(m);
    const note = [
      'Число −1 получилось бы из −16 + 15. У квадрата отрицательного числа знак плюс.',
      'Разность 16 − 15 даёт 1. В формуле же к квадрату прибавляется 15.',
      'Все 16 клеток и 15 кружков дают 31. Что изменится, если заменить −4 на 4?',
      'Чтобы получить 23, квадрат должен быть равен 8. Пересчитай клетки в четырёх рядах.'
    ][bet];
    return [many(36, i => rect(16 + (i % 6) * 13, 17 + Math.floor(i / 6) * 13, 11, 11,
      i % 6 < n && Math.floor(i / 6) < n ? green : '#e4ebe3', 2)) +
      text(56, 118, `(${f(m)})²`, 16, green) + math(111, 62, '+') +
      many(15, i => dot(135 + i % 3 * 15, 25 + Math.floor(i / 3) * 15, 6, amber, rust)) +
      text(150, 118, '−3 · (−5)', 15, rust) + math(196, 62, '=') +
      rect(216, 24, 88, 63, ink, 12) + math(260, 65, m * m + 15, ivory, 30) +
      text(260, 118, `${n * n} + 15`, 15, ink),
    m === -4 && note ? note :
      `Сторона квадрата равна ${n}. При m = ${f(m)} квадрат числа равен ${n * n}. Измени знак m и сравни результаты.`];
  }

  function tickets(m, bet) {
    const free = 25 - m;
    const note = [
      'Доля 0,28 соответствует семи билетам с логарифмами. Нам нужны все остальные.',
      'Зелёных билетов 18. Их доля 18 / 25 равна 0,72.',
      'Число 18 показывает, сколько билетов подходит. Для вероятности раздели его на 25.',
      'Доля 0,7 от 25 дала бы 17,5 билета. Проверь точную долю зелёных билетов.'
    ][bet];
    const ticket = i => group(12 + i % 5 * 30, 14 + Math.floor(i / 5) * 21,
      rect(0, 0, 26, 17, i < m ? amber : mint, 3, i < m ? rust : green) +
      path('M18 2V15', ink, 1, 'none', '2 2') +
      (i < m ? path('M5 5l7 7m0-7l-7 7', rust) : path('M5 9l3 3 5-7', green)));
    return [many(25, ticket) + text(235, 29, 'Без логарифмов', 13, green) +
      math(235, 57, free, green, 24) + path('M214 64H256') + math(235, 83, 25) +
      text(235, 111, f(free / 25), 22, green, 800) +
      rect(12, 126, 296, 6, mint, 3) + rect(12, 126, 296 * m / 25, 6, amber, 3),
    m === 7 && note ? note :
      `Подходит ${free} из 25. Вероятности двух событий дают в сумме 1. Проверка — ${f(free / 25)} + ${f(m / 25)} = 1.`];
  }

  // The curve and the tangent share a first derivative at the marked point.
  // Both axes use the same scale. A steeper line needs a shorter visible span.
  function tangent(m) {
    const dx = Math.min(53, 42 / Math.abs(m)), dy = dx * m;
    const y = (u, curved) => 77 - m * u - (curved ? 0.005 * u * u : 0);
    const curve = many(41, i => {
      const u = (i / 20 - 1) * dx;
      return `${i ? 'L' : 'M'}${86 + u},${y(u, true)}`;
    });
    const end = group(86 + dx, 77 - dy,
      `<g transform="rotate(${-Math.atan(m) * 180 / Math.PI})">${path('M0 0L-9 -5V5Z', rust, 1, rust)}</g>`);
    return [path('M8 25H167m-6-4 6 4-6 4', ink) + text(153, 16, 'Ox', 12) +
      path('M86 25V77', sea, 1.3, 'none', '3 4') + path('M86 32h7v-7', ink, 1.2) +
      path(curve, green, 4) +
      path(`M86 77h${dx}v${-dy}`, sea, 1.5, 'none', '4 3') +
      (Math.abs(dy) >= 10 ? path(`M${86 + dx - 6} 77v${-Math.sign(dy) * 6}h6`, ink, 1.2) : '') +
      path(`M${86 - dx} ${77 + dy}L${86 + dx} ${77 - dy}`, rust, 2.4) + end +
      dot(86, 77, 4.5, amber, ink) + text(m < 0 ? 68 : 104, 99, 'Г', 14) +
      text(243, 30, 'Шаг вправо', 13) + math(243, 56, '+10', ink, 22) +
      text(243, 83, 'По вертикали', 13, rust) +
      math(243, 112, `${m > 0 ? '+' : ''}${f(m * 10)}`, rust, 24),
    `${m > 0 ? 'Подъём' : m < 0 ? 'Спуск' : 'Горизонталь'}. Изменение высоты на шаге 10 равно ${f(10 * m)}. ${m === 0.7 ? 'Это и есть подъём на 7.' : 'Подбери наклон для подъёма на 7.'}`];
  }

  function height(n, bet) {
    const x = 20 + 22 * n;
    const note = [
      'Площадь 12 займут два таких треугольника. Сдвигай вершину и следи за высотой.',
      'Площадь 9 получилась бы при основании 6. Пунктирный отрезок в основание не входит.',
      'Основание 4 и высота 3 дают площадь 6. Попробуй передвинуть вершину.',
      'Для площади 7,5 при высоте 3 нужно основание 5. Посчитай клетки под сплошным отрезком.'
    ][bet];
    return [many(8, i => path(`M${20 + 22 * i} 20V108`, line, 1)) +
      many(5, i => path(`M20 ${20 + i * 22}H174`, line, 1)) +
      (n > 4 ? path(`M108 108H${x}`, ink, 1.5, 'none', '4 3') : '') +
      path(`M20 108H108L${x} 42Z`, green, 2, mint) + path('M20 108H108', green, 4) +
      path(`M${x} 42V108`, rust, 2, 'none', '4 3') +
      path(`M${x} 100h${n === 0 ? 8 : -8}v8`, ink, 1.4) +
      dot(x, 42, 4, amber, rust) + text(64, 128, '4', 15, green) + text(x + (n === 3 ? -11 : 11), 76, '3', 14, rust) +
      text(251, 44, 'Площадь', 14) + math(251, 73, '4 · 3 / 2', ink) + math(251, 109, '6', green, 30),
    n === 6 && note ? note :
      `Сдвиг на ${n}. Высота по-прежнему 3. ${n > 4 ? 'Её основание лежит на продолжении стороны.' : 'Сдвинь вершину за правый конец основания.'}`];
  }

  function water(n) {
    const cylinder = (x, r, h) => {
      const y = 106 - h * 0.92, ry = r / 5;
      const ellipse = (cy, color) => `<ellipse cx="0" cy="${cy}" rx="${r}" ry="${ry}" fill="${color}" stroke="${green}"/>`;
      return group(x, 0, ellipse(106, '#dae8e2') +
        path(`M${-r} 106V${y}H${r}V106A${r} ${ry} 0 0 1 ${-r} 106Z`, green, 1, '#84cec4') +
        ellipse(y, '#c4ede8') + path(`M${-r} 106V17M${r} 106V17`, ink) + ellipse(17, 'none') +
        text(0, 133, `${h} см`, 14));
    };
    return [cylinder(40, 24, 48) + cylinder(141, 48, n) +
      path('M89 94.96H195', rust, 1.8, 'none', '4 4') +
      text(252, 27, 'Объём', 13) + math(252, 55, '48 · S', green, 19) +
      math(252, 78, n === 12 ? '=' : n > 12 ? '<' : '>', rust) +
      math(252, 104, `${4 * n} · S`, n === 12 ? green : rust, 19),
    `Если первое дно имеет площадь S, то второе — 4S. ${n === 12 ? 'Объёмы совпали!' : n > 12 ? 'Для такого уровня воды не хватит.' : 'Часть воды ещё осталась.'}`];
  }

  function midpoint(value) {
    const p = value / 100;
    const copy = color => path('M0 -50L-42 0H42Z', ink, 1.6, color);
    return [path('M96 21L12 121H180Z', sea, 1.5, '#edf1e7', '4 3') +
      group(96, 71, copy(amber) +
        group(-42 * p, 50 * p, copy(mint)) + group(42 * p, 50 * p, copy('#8dcbbe')) +
        `<g transform="rotate(${180 * p})">${copy(green)}</g>`) +
      text(96, 15, 'C', 13) + text(10, 136, 'A', 13) + text(183, 136, 'B', 13) +
      text(43, 69, 'D', 13) + text(150, 69, 'E', 13) + text(249, 36, 'Вся фигура', 13) +
      math(249, 61, '4 · 9 = 36', green, 18) + text(249, 88, 'Трапеция', 13) +
      math(249, 112, '3 · 9 = 27', green, 18),
    p === 1 ? 'Четыре одинаковых треугольника заполнили ABC. Три из них составляют трапецию.' :
      'Доведи ползунок до конца. Проследи, как поворачивается зелёный треугольник.'];
  }

  function cone(h, bet) {
    const y = 105 - h * 11, l = Math.hypot(3, h);
    const symbol = Number.isInteger(l) ? '=' : '≈';
    const note = [
      'Произведение 3 · 4 даёт 12. Высота проходит внутри конуса. Для боковой поверхности нужна образующая.',
      'Радиус 3 и образующая 5 дают 15. Проследи, как изменится образующая при увеличении высоты.',
      'Число 20 получается из 4 · 5. На образующую умножаем радиус основания, равный 3.',
      'Число 16 — квадрат высоты. Для квадрата образующей прибавь ещё 3².'
    ][bet];
    return [path(`M43 105L76 ${y}L109 105Z`, green, 1.8, '#dfefe4') +
      '<ellipse cx="76" cy="105" rx="33" ry="10" fill="#badfca" stroke="#176652" stroke-width="1.5"/>' +
      path(`M76 ${y}V105H109`, ink, 1.8, 'none', '4 2') + path('M76 98H83V105', ink) +
      path(`M76 ${y}L109 105`, rust, 3) + dot(76, y, 3, amber, ink) +
      text(35, (y + 105) / 2, `h = ${h}`, 13) + text(94, 132, 'r = 3', 13) +
      text(125, (y + 105) / 2, 'ℓ', 19, rust) +
      text(233, 26, 'Образующая', 14, rust) +
      math(233, 54, `ℓ ${symbol} ${f(l, 2)}`, rust, 20) +
      text(233, 85, 'Sбок / π = r · ℓ', 15) + math(233, 116, `${symbol} ${f(3 * l, 2)}`, green, 24),
    h === 4 && note ? note :
      `Радиус и высота образуют прямой угол. По теореме Пифагора ℓ = √(9 + ${h * h}) ${symbol} ${f(l, 2)}.`];
  }

  function decimal(shift, bet) {
    const row = (y, start, end, color) => group(0, y,
      math(47, 7, start, ink, 20) + path('M88 0H198l-6-5m6 5-6 5', sea) +
      rect(107, -12, 67, 24, '#edf2e6', 6) + text(140, 5, `× ${10 ** shift}`, 15) +
      rect(214, -19, 88, 38, color, 7) + math(258, 7, f(end), ink, 21));
    return [row(25, '3,2', 3.2 * 10 ** shift, mint) +
      row(78, '0,08', 0.08 * 10 ** shift, amber) +
      math(47, 57, ':') + math(258, 57, ':') + text(160, 126, 'Частное остаётся равным 40', 15, green),
    bet === 1 && shift === 0 ? 'Число 62,5 получится, если сначала сложить 1,8 и 3,2. В выражении без скобок деление идёт первым.' :
      `${f(3.2 * 10 ** shift)} : ${f(0.08 * 10 ** shift)} = 40. ${shift < 2 ? 'Сдвинь обе запятые, чтобы делитель стал целым.' : 'К частному прибавляем 1,8.'}`];
  }

  function percent(before) {
    const rain = before / 4, after = before + rain;
    const x = 20 + before * 1.12;
    return [text(20, 22, 'До дождя · 100 %', 14, ink, 700, 'start') +
      text(300, 22, `${before} л`, 14, green, 750, 'end') +
      rect(20, 31, before * 1.12, 19, green, 4) +
      text(20, 77, 'После дождя · 125 %', 14, ink, 700, 'start') +
      text(300, 77, `${f(after)} л`, 14, after === 200 ? green : rust, 750, 'end') +
      rect(20, 86, after * 1.12, 19, amber, 4) + rect(20, 86, before * 1.12, 19, green, 4) +
      path(`M${x} 50V64M${x} 80V86`, sea, 1.3, 'none', '3 4') +
      path('M244 81V115', rust, 2) + dot(244, 81, 3, ivory, rust) +
      text(244, 132, '200 л', 14, rust) + text(20, 132, `Дождь +${f(rain)} л`, 14, rust, 600, 'start'),
    `Четверть от ${before} л равна ${f(rain)} л. ${after === 200 ? 'Вода точно у отметки 200 л.' : after > 200 ? `Лишних ${f(after - 200)} л.` : `Не хватает ${f(200 - after)} л.`}`];
  }

  function power(k, bet) {
    const n = 5 ** k;
    const note = [
      'При сложении 5 и 6 получим 11. В показателе уже стоит плюс, поэтому сами степени перемножаем.',
      'Для результата 35 нужно умножить 5 на 7. Но логарифм в показателе возвращает нам 6.',
      'Множители 5 и 6 дают 30. Что будет с результатом при увеличении k на 1?',
      'Результат 6 получается при k = 0. В задаче k = 1. Сравни эти два случая.'
    ][bet];
    return [math(160, 23, `5^(${k} + log₅ 6)`, ink, 19) +
      path('M157 31L96 49m67-18 61 18', sea, 1.7) +
      rect(36, 49, 103, 34, mint, 6) + math(87, 72, `5^${k}`, green, 18) +
      math(160, 72, '·', ink, 23) +
      rect(181, 49, 103, 34, amber, 6) + math(232, 72, '5^(log₅ 6)', ink, 16) +
      math(160, 120, `${n} · 6 = ${6 * n}`, green, 23),
    (bet === 3 ? k === 0 : k === 1) && note ? note :
      'При увеличении показателя на единицу первый множитель вырастает в 5 раз, а второй остаётся равным 6.'];
  }

  function radical(x) {
    const v = 2 * x + 15, y = Math.sqrt(Math.max(v, 0));
    const lhs = v < 0 ? 'нет корня' : `${Number.isInteger(y) ? '=' : '≈'} ${f(y, 2)}`;
    return [text(72, 23, `√(${f(v)})`, 17) + math(72, 50, lhs, green, 19) +
      text(248, 23, 'x', 17) + math(248, 50, f(x), x < 0 ? rust : green, 20) +
      math(160, 43, v < 0 ? '—' : y === x ? '=' : '≠', y === x ? green : rust, 21) +
      rect(24, 73, 136, 15, '#f9e7ca', 2) + rect(160, 73, 136, 15, mint, 2) +
      path('M24 80H300m-5-4 5 4-5 4', ink) +
      many(17, i => path(`M${24 + i * 17} 76v8`, ink, 1)) +
      many(5, i => text(24 + i * 68, 104, f(i * 4 - 8), 12)) +
      dot(160 + 17 * x, 80, 5, x < 0 ? amber : green, ink) +
      (v < 0 ? '' : path(`M${160 + 17 * y} 73l-5-10h10Z`, green, 1, mint)) +
      text(160, 130, 'Корень может быть только при x ≥ 0', 13, green),
    v < 0 ? 'Под знаком корня отрицательное число. Сдвинь точку вправо.' :
      x < 0 ? 'Слева неотрицательное число, справа отрицательное. Равенство невозможно.' :
        y === x ? 'Указатель корня совпал с точкой x. Обе части равны 5.' :
          'Треугольник показывает значение корня, круг — значение x. Совмести их.'];
  }

  function axis(a, bet) {
    const values = [a ** 3, a, a * a, 1 / a], names = ['a³', 'a', 'a²', '1/a'];
    const left = Math.floor(values[3]);
    const x = v => 19 + 280 * (v - left) / (1 - left);
    // Separate rows keep markers distinguishable even if a³ is very near 0.
    const ticks = many(2 - left, i => path(`M${x(i + left)} 117v8`, ink, 1));
    const guides = [3, 1, 0, 2].map((i, row) =>
      path(`M${x(values[i])} ${row * 26 + 16}V121`, sea, 1, 'none', '2 3')).join('');
    const rows = [3, 1, 0, 2].map((i, row) => {
      const y = row * 26 + 16, selected = i === bet;
      const point = x(values[i]), start = point < 135 ? point + 9 : point - 9;
      const label = `${names[i]} ${i === 3 && !Number.isInteger(values[i] * 1000) ? '≈' : '='} ${f(values[i], 3)}`;
      const caption = text(start, y + 5, label, 14, selected ? rust : ink, 700, point < 135 ? 'start' : 'end');
      return dot(point, y, 5, selected ? amber : mint, selected ? rust : green) +
        `<g stroke="${ivory}" stroke-width="4" paint-order="stroke">${caption}</g>`;
    }).join('');
    return [rect(x(-1), 4, x(0) - x(-1), 117, '#e0efe2', 3) +
      path('M12 121H308m-6-4 6 4-6 4') + ticks + guides + rows +
      [-1, 0, 1].map(t => text(x(t), 136, f(t), 12)).join(''),
    `При a = ${f(a)} порядок слева направо сохраняется. Сначала 1/a, затем a, a³ и a².`];
  }

  function speed(v) {
    const strip = (y, label, left, right, split) => group(18, y,
      text(0, -7, label, 13, ink, 700, 'start') + rect(0, 0, 284, 22, amber, 4) +
      rect(0, 0, split, 22, green, 4) + text(split / 2, 16, left, 14, ivory) +
      text((284 + split) / 2, 16, right, 14));
    return [strip(21, 'Путь', '30 км', '30 км', 142) + strip(66, 'Время', '3 ч', '1 ч', 213) +
      text(18, 110, `За 4 ч при ${v} км/ч`, 13, ink, 700, 'start') +
      text(302, 110, `${4 * v} км`, 14, v === 15 ? green : rust, 700, 'end') +
      rect(18, 118, 284, 11, line, 3) + rect(18, 118, 284 * v / 30, 11, green, 3) +
      path('M160 114V135', rust, 2) + dot(160, 116, 3, amber, rust),
    `На скорости ${v} км/ч за 4 ч проедем ${v * 4} км. ${v === 15 ? 'Это и есть весь путь.' : 'Подбери скорость, чтобы получилось 60 км.'}`];
  }

  function cuts(n, bet) {
    const marks = [1, 2, 3, 4, 5, 6].map(i => i * 280 / 7)
      .concat([1, 2, 3, 4].map(i => i * 280 / 5)).sort((a, b) => a - b);
    const separators = marks.slice(0, n);
    const lefts = [0, ...separators], ends = [...separators, 280];
    return [text(83, 20, '6 красных', 14, rust) + text(232, 20, '4 синих', 14, '#225f97') +
      rect(20, 36, 280, 22, '#eed5a4', 3, '#b87d3d') +
      many(10, i => {
        const color = marks[i] % 40 === 0 ? '#b53d37' : '#225f97';
        return path(`M${20 + marks[i]} 31v32`, color, i < n ? 3 : 1.5,
          'none', i < n ? '' : '3 3');
      }) + many(n + 1, i => rect(20 + lefts[i] + 1.5, 74, ends[i] - lefts[i] - 3, 19,
        i % 2 ? mint : amber, 2, green)) + math(160, 126, `1 + ${n} = ${n + 1}`, green, 22),
    n === 10 && bet === 0 ? 'Для 12 частей потребовалось бы 11 распилов. Здесь всего 10 меток.' :
      `Сделано распилов — ${n}. Число частей — ${n + 1}. ${n === 10 ? 'Все метки использованы.' : 'Пунктиром отмечены оставшиеся распилы.'}`];
  }

  const drawings = { budget, signs, tickets, tangent, height, water, midpoint, cone,
    decimal, percent, log: power, root: radical, axis, speed, cuts };

  root.BaseQuickLab = (id, value, betIndex) => {
    const lesson = root.BaseQuickLessons.find(item => item.id === id);
    if (!lesson || !Object.hasOwn(drawings, id)) return '';
    const { lab } = lesson;
    const bet = Number.isInteger(betIndex) && betIndex >= 0 && betIndex < 4 ? betIndex : null;
    const raw = Number.isFinite(Number(value)) ? Number(value) : lab.value;
    const position = Math.min(lab.max, Math.max(lab.min, raw));
    const n = Number((lab.min + Math.round((position - lab.min) / lab.step) * lab.step).toFixed(5));
    const [drawing, summary] = drawings[id](n, bet);
    const alt = `${lesson.title}. ${lab.label} — ${f(n)}. ${summary}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140" width="100%" height="140" role="img" aria-label="${esc(alt)}" font-family="system-ui, sans-serif" stroke-linejoin="round" stroke-linecap="round">${drawing}</svg><p>${esc(summary)}</p>`;
  };
})(window);
