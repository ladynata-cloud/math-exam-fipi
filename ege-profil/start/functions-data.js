(function (root) {
  'use strict';
  // Author-written practice. In every theme the first three tasks are guided;
  // the last three use new numerical conditions for independent practice.
  const f = n => String(Number(n.toFixed(8))).replace(/-/g, '−').replace('.', ',');
  const par = n => n < 0 ? '(' + f(n) + ')' : f(n);
  const add = n => n < 0 ? ' − ' + f(-n) : n > 0 ? ' + ' + f(n) : '';
  const S = (prompt, answer, hint, why, focus) => ({ prompt, answer, hint, why, focus: focus || 'graph' });
  const T = (id, prompt, steps, answer, explanation, meta) => ({ id, prompt, steps, answer, explanation, meta });
  const L = (id, position, title, summary, intro, why, prereq, tasks) => ({
    id, position, group: position === 9 ? 'calculus' : 'functions', title, summary, intro, why,
    model: id,
    prereq: { title: 'Вспомнить перед задачей', text: '<p>' + prereq + '</p>', href: '/ege-profil/start/index.html#home' },
    links: [{ title: 'Ещё задачи на функции', href: '/ege-profil/trainers/functions-t1112.html' }], tasks
  });
  function tangent(i, a, b, x0, curve) {
    const dx = b[0] - a[0], dy = b[1] - a[1], slope = dy / dx;
    const value = a[1] + slope * (x0 - a[0]);
    const note = slope === -1
      ? ' Здесь Δy = −Δx, поэтому обратное отношение Δx/Δy тоже равно −1. Наклон вычисляют по формуле Δy/Δx.'
      : slope === value
        ? ' Здесь наклон касательной совпал с ординатой точки касания. Наклон показывает, на сколько меняется y вдоль касательной при увеличении x на единицу.'
        : '';
    const pair = p => '(' + p.map(f).join('; ') + ')';
    return T('calc-tangent-' + i,
      'На рисунке — график y = f(x) и касательная к нему в точке с абсциссой x₀ = ' + f(x0) + '. Касательная проходит через A' + pair(a) + ' и B' + pair(b) + '. Найди f′(' + f(x0) + ').', [
        S('Найди изменение x от A к B: ' + f(b[0]) + ' − ' + par(a[0]) + '.', dx, `Смотри на точки касательной. По горизонтали пройди от ${f(a[0])} до ${f(b[0])} и посчитай единичные отрезки.`, 'По горизонтали: Δx = ' + f(dx) + '.', 'run'),
        S('Найди изменение y от A к B: ' + f(b[1]) + ' − ' + par(a[1]) + '.', dy, 'Из ординаты B вычти ординату A. При движении по касательной вверх изменение положительно, вниз — отрицательно.', 'По вертикали: Δy = ' + f(dy) + '.', 'rise'),
        S('Раздели изменение y на изменение x: ' + par(dy) + ' : ' + f(dx) + '.', slope, 'Узнай, как изменится высота за одну единицу вправо. В числителе запиши Δy, а в знаменателе — Δx.', 'f′(' + f(x0) + ') = ' + f(slope) + '.' + note, 'slope')
      ], slope, 'По касательной: Δx = ' + f(dx) + ', Δy = ' + f(dy) + '. Поэтому f′(' + f(x0) + ') = ' + par(dy) + ' / ' + f(dx) + ' = ' + f(slope) + '.' + note,
      { kind: 'tangent', a, b, x0, curve, value });
  }
  function signs(i, left, right, coefficient, target) {
    const min = coefficient > 0 ? right : left, max = coefficient > 0 ? left : right;
    const answer = target === 'minimum' ? min : max, name = target === 'minimum' ? 'минимума' : 'максимума';
    return T('calc-sign-' + i,
      'На рисунке дан график производной y = f′(x) на отрезке [' + f(left - 2) + '; ' + f(right + 2) + ']. Он пересекает ось x в двух точках. Найди абсциссу точки ' + name + ' функции f(x) на этом отрезке.', [
        S('В какой точке график производной пересекает ось x слева? Введи x.', left, 'Веди пальцем по оси x слева направо. Прочитай число под первым пересечением с графиком f′.', 'Левый нуль производной: x = ' + f(left) + '.', 'left-zero'),
        S('В какой точке график производной пересекает ось x справа? Введи x.', right, 'От найденного нуля двигайся вправо по оси x до следующего пересечения с графиком f′. Считай деления оси.', 'Правый нуль производной: x = ' + f(right) + '.', 'right-zero'),
        S('Найди x, где знак f′ меняется ' + (target === 'minimum' ? 'с минуса на плюс' : 'с плюса на минус') + '.', answer,
          target === 'minimum' ? 'Веди взгляд по графику f′ слева направо. Где он проходит из области ниже оси x в область выше неё?' : 'Веди взгляд по графику f′ слева направо. Где он проходит из области выше оси x в область ниже неё?',
          'При x = ' + f(answer) + ' функция переходит ' + (target === 'minimum' ? 'от убывания к возрастанию: это минимум.' : 'от возрастания к убыванию: это максимум.'), 'signs')
      ], answer, 'Смотрим именно на знак производной: выше оси x — плюс, ниже — минус. Для ' + name + ' нужен переход ' + (target === 'minimum' ? '− → +' : '+ → −') + '. Он происходит при x = ' + f(answer) + '.',
      { kind: 'derivative-sign', left, right, coefficient, target });
  }
  function touch(i, zero, coefficient) {
    return T('calc-sign-' + i,
      'На рисунке дан график производной y = f′(x). Он касается оси x в точке x = ' + f(zero) + ' и в остальных точках расположен ' + (coefficient > 0 ? 'выше' : 'ниже') + ' неё. Сколько точек экстремума у функции f(x)?', [
        S('В какой точке производная равна нулю? Введи x.', zero, 'Найди точку касания графика f′ с осью x. Какое число на горизонтальной оси ей соответствует?', 'f′(' + f(zero) + ') = 0.', 'left-zero'),
        S('Сколько раз производная меняет знак при прохождении через эту точку?', 0, 'Проверь, с какой стороны оси x находится график f′ до касания и после него. Получились разные знаки или одинаковые?', 'Смены знака нет.', 'signs'),
        S('Сколько точек максимума или минимума получилось?', 0, 'Посчитай только те точки, где знак f′ меняется. При такой смене возрастание переходит в убывание или наоборот.', 'Экстремумов нет: ответ 0.', 'signs')
      ], 0, 'Производная равна нулю в одной точке, но знак не меняет. Функция продолжает ' + (coefficient > 0 ? 'возрастать' : 'убывать') + '. Точек экстремума нет.',
      { kind: 'derivative-touch', zero, coefficient });
  }
  function derivative(i, kind, data, prefix = 'calc-value') {
    const id = prefix + '-' + i;
    if (kind === 'quadratic') {
      const { a, b, c, x } = data, answer = 2 * a * x + b;
      const formula = f(a) + 'x²' + (b ? add(b) + 'x' : '') + add(c);
      return T(id, 'Дана функция f(x) = ' + formula + '. Найди f′(' + f(x) + ').', [
        S('При дифференцировании ax² коэффициент a умножается на 2. Найди 2 · ' + par(a) + '.', 2 * a, '(ax²)′ = 2ax. Степень 2 опускается перед x.', 'Производная первого слагаемого: ' + f(2 * a) + 'x.', 'derivative'),
        S('Подставь x = ' + f(x) + ' в ' + f(2 * a) + 'x: ' + par(2 * a) + ' · ' + par(x) + '.', 2 * a * x, 'Сначала считаем слагаемое с x.', 'Получили ' + f(2 * a * x) + '.', 'point'),
        S('Прибавь производную ' + f(b) + 'x, то есть ' + f(b) + ': ' + par(2 * a * x) + add(b) + '.', answer, 'Производная постоянного числа равна 0.', 'f′(' + f(x) + ') = ' + f(answer) + '.', 'derivative')
      ], answer, 'f′(x) = ' + f(2 * a) + 'x' + add(b) + '. При x = ' + f(x) + ': f′(' + f(x) + ') = ' + f(answer) + '.', { kind: 'derivative-quadratic', ...data });
    }
    if (kind === 'cubic') {
      const { a, b, x } = data, square = x * x, answer = 3 * a * square + b;
      return T(id, 'Дана функция f(x) = ' + f(a) + 'x³' + (b ? add(b) + 'x' : '') + '. Найди f′(' + f(x) + ').', [
        S('Производная: f′(x) = ' + f(3 * a) + 'x²' + add(b) + '. Сначала найди ' + par(x) + '².', square, '(ax³)′ = 3ax², (bx)′ = b.', 'x² = ' + f(square) + '.', 'derivative'),
        S('Умножь ' + f(square) + ' на ' + f(3 * a) + '.', 3 * a * square, 'Это значение первого слагаемого производной.', 'Первое слагаемое равно ' + f(3 * a * square) + '.', 'point'),
        S('Прибавь ' + f(b) + '.', answer, 'Складываем два слагаемых f′(x).', 'f′(' + f(x) + ') = ' + f(answer) + '.', 'derivative')
      ], answer, 'f′(x) = ' + f(3 * a) + 'x²' + add(b) + '. f′(' + f(x) + ') = ' + f(answer) + '.', { kind: 'derivative-cubic', ...data });
    }
    if (kind === 'reciprocal') {
      const { a, x } = data, answer = -a / (x * x);
      return T(id, 'Дана функция f(x) = ' + f(a) + '/x, x ≠ 0. Найди f′(' + f(x) + ').', [
        S('Для f(x) = a/x производная f′(x) = −a/x². Найди ' + par(x) + '².', x * x, 'Квадрат отрицательного числа тоже положителен.', 'x² = ' + f(x * x) + '.', 'derivative'),
        S('Вычисли ' + par(-a) + ' : ' + f(x * x) + '.', answer, 'Квадрат ненулевого x положителен. В числителе −a, то есть число, противоположное a.', 'f′(' + f(x) + ') = ' + f(answer) + '.', 'derivative')
      ], answer, 'f′(x) = ' + f(-a) + '/x². Подставляем x = ' + f(x) + ': ' + par(-a) + ' / ' + f(x * x) + ' = ' + f(answer) + '.', { kind: 'derivative-reciprocal', ...data });
    }
    if (kind === 'exponential') {
      const { a } = data;
      return T(id, 'Дана функция f(x) = ' + f(a) + 'eˣ. Найди f′(0).', [
        S('Производная eˣ равна eˣ. Чему равно e⁰?', 1, 'Любое положительное число в нулевой степени равно 1.', 'e⁰ = 1.', 'point'),
        S('Умножь ' + f(a) + ' на 1.', a, 'Множитель перед eˣ сохраняется при дифференцировании.', 'f′(0) = ' + f(a) + '.', 'derivative')
      ], a, 'f′(x) = ' + f(a) + 'eˣ. Поэтому f′(0) = ' + f(a) + ' · 1 = ' + f(a) + '.', { kind: 'derivative-exponential', a, x: 0 });
    }
    if (kind === 'logarithm') {
      const { a, x } = data;
      return T(id, 'Дана функция f(x) = ' + f(a) + ' ln x, x > 0. Найди f′(' + f(x) + ').', [
        S('Производная ln x равна 1/x. Найди 1 : ' + f(x) + '.', 1 / x, 'ln x — натуральный логарифм. Здесь x положителен.', 'При x = ' + f(x) + ' производная ln x равна 1/' + f(x) + '.', 'derivative'),
        S('Умножь полученное число на ' + f(a) + '.', a / x, 'Множитель перед ln x сохраняется.', 'f′(' + f(x) + ') = ' + f(a / x) + '.', 'derivative')
      ], a / x, 'f′(x) = ' + f(a) + '/x. При x = ' + f(x) + ' получаем ' + f(a / x) + '.', { kind: 'derivative-logarithm', ...data });
    }
    const { a, x } = data, answer = a / (2 * Math.sqrt(x));
    return T(id, 'Дана функция f(x) = ' + f(a) + '√x. Найди f′(' + f(x) + ').', [
      S('Для x > 0 производная √x равна 1/(2√x). Найди √' + f(x) + '.', Math.sqrt(x), 'Нужен неотрицательный квадратный корень.', '√' + f(x) + ' = ' + f(Math.sqrt(x)) + '.', 'point'),
      S('Умножь корень на 2.', 2 * Math.sqrt(x), 'Это знаменатель производной.', '2√' + f(x) + ' = ' + f(2 * Math.sqrt(x)) + '.', 'derivative'),
      S('Раздели ' + f(a) + ' на найденный знаменатель.', answer, 'Множитель ' + f(a) + ' остаётся в числителе.', 'f′(' + f(x) + ') = ' + f(answer) + '.', 'derivative')
    ], answer, 'f′(x) = ' + f(a) + '/(2√x). При x = ' + f(x) + ': ' + f(a) + '/' + f(2 * Math.sqrt(x)) + ' = ' + f(answer) + '.', { kind: 'derivative-root', ...data });
  }
  function extremum(i, a, h, k, left, right, target) {
    const formula = (a === 1 ? '' : a === -1 ? '−' : f(a)) + '(x' + add(-h) + ')²' + add(k);
    const value = x => a * (x - h) ** 2 + k, inside = h > left && h < right;
    const candidates = [left, ...(inside ? [h] : []), right], values = candidates.map(value);
    const answer = (target === 'min' ? Math.min : Math.max)(...values), title = target === 'min' ? 'наименьшее' : 'наибольшее';
    const steps = [S('f′(x) = ' + f(2 * a) + '(x' + add(-h) + '). При каком x производная равна нулю?', h, `Найди нуль производной. Для этого приравняй к нулю выражение в скобках x${add(-h)}.`, 'Критическая точка: x = ' + f(h) + (inside ? '. Она внутри отрезка.' : '. Она вне внутренней части отрезка; отдельно её не проверяем.'), 'critical')];
    candidates.forEach(x => steps.push(S('Найди значение исходной функции при x = ' + f(x) + ': ' + (a === 1 ? '' : par(a) + ' · ') + '(' + par(x) + add(-h) + ')²' + add(k) + '.', value(x), `Работай с исходной функцией. Сначала вычисли (${par(x)}${add(-h)})², ${a === 1 ? 'потом прибавь сдвиг' : 'затем учти множитель перед скобкой и сдвиг'}.`, 'f(' + f(x) + ') = ' + f(value(x)) + '.', 'candidate')));
    steps.push(S('Сравни найденные значения: ' + values.map(f).join('; ') + '. Введи ' + title + '.', answer, `Сравни значения y на концах отрезка${inside ? ' и в вершине' : ''}. Выбери ${title} из них.`, 'На отрезке ' + title + ' значение функции равно ' + f(answer) + '.', 'compare'));
    return T('calc-extreme-' + i, 'Найди ' + title + ' значение функции f(x) = ' + formula + ' на отрезке [' + f(left) + '; ' + f(right) + '].', steps, answer,
      'Проверяем оба конца отрезка' + (inside ? ' и критическую точку внутри' : '') + '. ' + candidates.map(x => 'f(' + f(x) + ') = ' + f(value(x))).join('; ') + '. ' + (target === 'min' ? 'Самое маленькое' : 'Самое большое') + ' значение: ' + f(answer) + '.',
      { kind: 'extreme-quadratic', a, h, k, left, right, target });
  }
  function cubicExtreme(i, a, left, right, target) {
    // On this interval only the positive stationary point is interior.
    const fn = x => x ** 3 - 3 * a * a * x, candidates = [left, a, right], values = candidates.map(fn);
    const answer = (target === 'min' ? Math.min : Math.max)(...values), title = target === 'min' ? 'наименьшее' : 'наибольшее';
    return T('calc-extreme-' + i, 'Найди ' + title + ' значение f(x) = x³ − ' + f(3 * a * a) + 'x на отрезке [' + f(left) + '; ' + f(right) + '].', [
      S('f′(x) = 3x² − ' + f(3 * a * a) + '. Из f′(x) = 0 получаем x² = ' + f(a * a) + '. Какая из двух точек находится внутри данного отрезка?', a, `Из условия f′(x) = 0 найди оба числа с квадратом ${f(a * a)}. Сравни каждое с границами отрезка [${f(left)}; ${f(right)}].`, 'Внутри отрезка только x = ' + f(a) + '.', 'critical'),
      ...candidates.map(x => S('Вычисли f(' + f(x) + ') = ' + par(x) + '³ − ' + f(3 * a * a) + ' · ' + par(x) + '.', fn(x), `Подставь ${f(x)} в оба слагаемых. Сначала вычисли куб, затем вычти произведение ${f(3 * a * a)} · ${par(x)}.`, 'f(' + f(x) + ') = ' + f(fn(x)) + '.', 'candidate')),
      S('Сравни ' + values.map(f).join('; ') + '. Введи ' + title + ' значение.', answer, `Отметь найденные значения y на числовой прямой. ${target === "min" ? 'Какое из них левее остальных?' : 'Какое из них правее остальных?'}`, 'Ответ: ' + f(answer) + '.', 'compare')
    ], answer, 'Производная обращается в ноль при x = ±' + f(a) + '. Внутри отрезка только ' + f(a) + '. ' + candidates.map(x => 'f(' + f(x) + ') = ' + f(fn(x))).join('; ') + '. Ответ: ' + f(answer) + '.', { kind: 'extreme-cubic', a, left, right, target });
  }
  function line(i, a, b, target) {
    const dx = b[0] - a[0], dy = b[1] - a[1], slope = dy / dx, intercept = a[1] - slope * a[0], answer = slope * target + intercept;
    return T('fn-line-' + i, 'График функции y = kx + b проходит через A(' + a.map(f).join('; ') + ') и B(' + b.map(f).join('; ') + '). Найди y при x = ' + f(target) + '.', [
      S('Найди изменение x: ' + f(b[0]) + ' − ' + par(a[0]) + '.', dx, `Возьми первые координаты обеих точек. Сколько единиц вправо от ${f(a[0])} до ${f(b[0])}?`, 'Δx = ' + f(dx) + '.', 'run'),
      S('Найди изменение y: ' + f(b[1]) + ' − ' + par(a[1]) + '.', dy, `Возьми вторые координаты. Из ${f(b[1])} вычти ${par(a[1])}. Если при переходе к B прямая идёт вниз, разность отрицательна.`, 'Δy = ' + f(dy) + '.', 'rise'),
      S('Найди k = Δy / Δx.', slope, `Коэффициент k показывает изменение y за одну единицу вправо. Раздели ${f(dy)} на ${f(dx)}.`, 'k = ' + f(slope) + '.', 'slope'),
      S('Подставь точку A. Найди b = ' + f(a[1]) + ' − ' + par(slope) + ' · ' + par(a[0]) + '.', intercept, 'Умножь k на абсциссу точки A. Вычти произведение из её ординаты.', 'b = ' + f(intercept) + '.', 'intercept'),
      S('Теперь x = ' + f(target) + '. Найди y = ' + par(slope) + ' · ' + par(target) + add(intercept) + '.', answer, `При x = ${f(target)} вычисли kx и прибавь свободный член b с его знаком.`, 'y = ' + f(answer) + '.', 'target')
    ], answer, 'k = (' + par(b[1]) + ' − ' + par(a[1]) + ')/(' + par(b[0]) + ' − ' + par(a[0]) + ') = ' + f(slope) + '. b = ' + f(intercept) + '. При x = ' + f(target) + ' получаем y = ' + f(answer) + '.', { kind: 'line-value', a, b, target });
  }
  function parabola(i, h, k, px, py, target) {
    const square = (px - h) ** 2, coeff = (py - k) / square, answer = coeff * (target - h) ** 2 + k;
    return T('fn-parabola-' + i, 'Вершина параболы y = a(x' + add(-h) + ')²' + add(k) + ' — точка (' + f(h) + '; ' + f(k) + '). Парабола проходит через A(' + f(px) + '; ' + f(py) + '). Найди y при x = ' + f(target) + '.', [
      S('Для точки A найди (x − ' + par(h) + ')²: (' + par(px) + ' − ' + par(h) + ')².', square, 'Найди расстояние по горизонтали от точки A до вершины параболы. Возведи это расстояние в квадрат.', 'Квадрат разности равен ' + f(square) + '.', 'point'),
      S('В равенстве ' + f(py) + ' = a · ' + f(square) + add(k) + ' перенеси ' + f(k) + '. Найди ' + f(py) + ' − ' + par(k) + '.', py - k, 'Из ординаты точки A вычти ординату вершины. Учти её знак.', 'a · ' + f(square) + ' = ' + f(py - k) + '.', 'coefficient'),
      S('Найди a: ' + par(py - k) + ' : ' + f(square) + '.', coeff, `В равенстве ${f(square)} · a = ${f(py - k)} раздели обе части на ${f(square)}.`, 'a = ' + f(coeff) + '.', 'coefficient'),
      S('Подставь x = ' + f(target) + ': y = ' + par(coeff) + ' · (' + par(target) + ' − ' + par(h) + ')²' + add(k) + '.', answer, `Сначала посчитай (${par(target)} − ${par(h)})². На полученный квадрат умножь коэффициент a.`, 'y = ' + f(answer) + '.', 'target')
    ], answer, 'По точке A: a = (' + par(py) + ' − ' + par(k) + ')/(' + par(px) + ' − ' + par(h) + ')² = ' + f(coeff) + '. При x = ' + f(target) + ' получаем y = ' + f(answer) + '.', { kind: 'parabola-value', h, k, px, py, target });
  }
  function hyperbola(i, h, b, px, py, target) {
    const coeff = (py - b) * (px - h), answer = coeff / (target - h) + b;
    return T('fn-hyperbola-' + i, 'Гипербола y = k/(x' + add(-h) + ')' + add(b) + ' проходит через A(' + f(px) + '; ' + f(py) + '). Найди y при x = ' + f(target) + '.', [
      S('Подставим точку A. Найди y − ' + par(b) + ': ' + f(py) + ' − ' + par(b) + '.', py - b, b ? `Из ординаты точки A вычти сдвиг ${f(b)} с его знаком. Останется значение дроби.` : 'Найди вторую координату точки A. В этой формуле сдвига по вертикали нет.', 'k/(x' + add(-h) + ') = ' + f(py - b) + '.', 'point'),
      S('Найди знаменатель при x = ' + f(px) + ': ' + f(px) + ' − ' + par(h) + '.', px - h, `Подставь первую координату точки A вместо x в знаменатель x${add(-h)}. Проверь знак.`, 'Знаменатель равен ' + f(px - h) + '.', 'domain'),
      S('Найди k: ' + par(py - b) + ' · ' + par(px - h) + '.', coeff, `Чтобы найти k, умножь ${f(py - b)} на найденный знаменатель.`, 'k = ' + f(coeff) + '.', 'coefficient'),
      S('Подставь новое x = ' + f(target) + ': ' + par(coeff) + '/(' + par(target) + ' − ' + par(h) + ')' + add(b) + '.', answer, `При x = ${f(target)} вычисли заново знаменатель x${add(-h)}. Раздели k на новое значение${b ? ' и учти сдвиг по вертикали' : ''}.`, 'y = ' + f(answer) + '.', 'target')
    ], answer, 'x ≠ ' + f(h) + '. По точке A: k = (' + par(py) + ' − ' + par(b) + ') · (' + par(px) + ' − ' + par(h) + ') = ' + f(coeff) + '. При x = ' + f(target) + ': y = ' + f(answer) + '.', { kind: 'hyperbola-value', h, b, px, py, target });
  }
  function exponential(i, base, shift, target) {
    const py = base + shift, power = base ** target, answer = power + shift;
    return T('fn-explog-' + i, 'График y = aˣ' + add(shift) + ', где a > 0 и a ≠ 1, проходит через A(1; ' + f(py) + '). Найди y при x = ' + f(target) + '.', [
      S('При x = 1 имеем a¹ = a. Найди a = ' + f(py) + ' − ' + par(shift) + '.', base, `При x = 1 из ординаты точки A вычти сдвиг ${par(shift)}. Получишь основание степени.`, 'Основание a = ' + f(base) + '.', 'coefficient'),
      S('Вычисли ' + par(base) + ' в степени ' + f(target) + '.', power, target < 0 ? 'Замени основание обратным числом. Теперь возведи его в степень с положительным показателем.' : `Запиши произведение из ${f(target)} одинаковых множителей, каждый из которых равен ${f(base)}.`, f(base) + ' в степени ' + f(target) + ' равно ' + f(power) + '.', 'target'),
      S('Прибавь сдвиг ' + f(shift) + '.', answer, `К значению степени прибавь ${par(shift)}. Сдвиг стоит за пределами степени.`, 'y = ' + f(answer) + '.', 'target')
    ], answer, 'По точке A: a = ' + f(py) + ' − ' + par(shift) + ' = ' + f(base) + '. y(' + f(target) + ') = ' + f(power) + add(shift) + ' = ' + f(answer) + '.', { kind: 'exponential-value', base, shift, target, px: 1, py });
  }
  function logarithm(i, base, shift, exponent) {
    const px = base * base, py = 2 + shift, target = base ** exponent, answer = exponent + shift;
    return T('fn-explog-' + i, 'График y = logₐ x' + add(shift) + ', где a > 1, проходит через A(' + f(px) + '; ' + f(py) + '). Найди y при x = ' + f(target) + '.', [
      S('Подставили A. Найди logₐ ' + f(px) + ' = ' + f(py) + ' − ' + par(shift) + '.', 2, `Из ординаты точки A вычти сдвиг ${par(shift)}. Останется значение логарифма.`, 'logₐ ' + f(px) + ' = 2.', 'point'),
      S('По определению логарифма a² = ' + f(px) + '. Найди положительное a.', base, `Подбери число больше единицы, которое при умножении на себя даёт ${f(px)}.`, 'a = ' + f(base) + '.', 'coefficient'),
      S('В какую степень нужно возвести ' + f(base) + ', чтобы получить ' + f(target) + '?', exponent, `Начни с 1 и умножай на ${f(base)}, пока не получишь ${f(target)}. Сколько умножений понадобилось?`, 'logₐ ' + f(target) + ' = ' + f(exponent) + '.', 'target'),
      S('Прибавь сдвиг ' + f(shift) + '.', answer, `Возьми найденный показатель степени и прибавь сдвиг ${f(shift)} с его знаком.`, 'y = ' + f(answer) + '.', 'target')
    ], answer, 'Из точки A: logₐ ' + f(px) + ' = 2, значит a² = ' + f(px) + ' и a = ' + f(base) + '. Число ' + f(target) + ' равно ' + f(base) + ' в степени ' + f(exponent) + '. Поэтому y = ' + f(exponent) + add(shift) + ' = ' + f(answer) + '.', { kind: 'logarithm-value', base, shift, target, px, py });
  }

  function graphReading(i, scale, a, marked) {
    const decrease = marked.filter(x => scale * (3 * x * x - 3 * a * a) < 0), increase = marked.filter(x => scale * (3 * x * x - 3 * a * a) > 0);
    const leftCount = decrease.filter(x => x < 0).length, rightCount = decrease.filter(x => x >= 0).length;
    return T('calc-graph-' + i, 'На рисунке дан график функции y = f(x). Отмечены точки с абсциссами ' + marked.map(f).join('; ') + '. В скольких из этих точек f′(x) < 0?', [
      S('Посмотри на отмеченные точки слева от нуля. В скольких из них график идёт вниз при движении вправо?', leftCount, 'Проверь наклон графика f. Начни с точек левее нуля. Считай точки, где касательная идёт вниз слева направо.', 'Слева от нуля подходящих точек: ' + leftCount + '.', 'decrease'),
      S('Теперь посмотри на отмеченные точки с x ≥ 0. В скольких из них график идёт вниз при движении вправо?', rightCount, 'Теперь проверь точки с x ≥ 0. Оставь только те, где касательная идёт вниз при движении вправо. Точки с горизонтальной касательной пропусти.', 'Среди точек с x ≥ 0 подходят: ' + rightCount + '.', 'decrease'),
      S('Сложи два количества: ' + leftCount + ' + ' + rightCount + '.', decrease.length, 'Сложи количество подходящих точек слева от нуля и количество при x ≥ 0. Следи, чтобы ни одна точка не повторилась.', 'Отрицательная производная в ' + decrease.length + ' отмеченных точках.', 'count')
    ], decrease.length, 'f′(x) < 0 там, где график f(x) идёт вниз при движении слева направо. Подходят x = ' + (decrease.length ? decrease.map(f).join('; ') : 'нет таких отмеченных точек') + '. Точки с горизонтальной касательной не входят. Ответ: ' + decrease.length + '.',
      { kind: 'graph-negative-count', scale, a, marked, increasingCount: increase.length });
  }
  function integralLine(i, slope, intercept, left, right) {
    const F = x => slope * x * x / 2 + intercept * x, hi = F(right), lo = F(left), answer = hi - lo;
    return T('calc-integral-' + i, 'Найди площадь фигуры между графиком y = ' + f(slope) + 'x' + add(intercept) + ', осью x и прямыми x = ' + f(left) + ', x = ' + f(right) + '. На этом отрезке график выше оси x.', [
      S('Первообразная: F(x) = ' + f(slope / 2) + 'x²' + (intercept ? add(intercept) + 'x' : '') + '. Найди F(' + f(right) + ').', hi, `Запиши первообразную F(x) = ${f(slope / 2)}x²${intercept ? add(intercept) + 'x' : ''}. Подставь правый конец ${f(right)} в оба слагаемых.`, 'F(' + f(right) + ') = ' + f(hi) + '.', 'right-end'),
      S('В ту же первообразную подставь левый конец. Найди F(' + f(left) + ').', lo, `Возьми левую границу ${f(left)} и подставь её в оба слагаемых той же функции F.`, 'F(' + f(left) + ') = ' + f(lo) + '.', 'left-end'),
      S('Вычти: F(' + f(right) + ') − F(' + f(left) + ') = ' + par(hi) + ' − ' + par(lo) + '.', answer, 'Из первого результата вычти второй вместе с его знаком. Здесь график выше оси x, поэтому разность равна площади.', 'Площадь равна ' + f(answer) + '.', 'area')
    ], answer, 'Первообразная F(x) = ' + f(slope / 2) + 'x²' + (intercept ? add(intercept) + 'x' : '') + '. Площадь: F(' + f(right) + ') − F(' + f(left) + ') = ' + par(hi) + ' − ' + par(lo) + ' = ' + f(answer) + '.', { kind: 'integral-line', slope, intercept, left, right });
  }
  function crossingArea(i, slope, zero, left, right) {
    const leftArea = Math.abs(slope) * (zero - left) ** 2 / 2, rightArea = Math.abs(slope) * (right - zero) ** 2 / 2;
    return T('calc-integral-' + i, 'Найди площадь фигуры между графиком y = ' + (slope === 1 ? '' : f(slope)) + '(x' + add(-zero) + '), осью x и прямыми x = ' + f(left) + ', x = ' + f(right) + '. График пересекает ось x.', [
      S('При каком x выражение в скобках равно нулю?', zero, `Чтобы найти общую вершину двух треугольников, реши уравнение x${add(-zero)} = 0.`, 'График пересекает ось при x = ' + f(zero) + '.', 'zero'),
      S('Слева получился треугольник. Основание ' + f(zero - left) + ', высота ' + f(Math.abs(slope * (left - zero))) + '. Найди его площадь.', leftArea, 'Высоту слева измеряй как расстояние до оси x. Умножь её на основание и раздели пополам.', 'Площадь слева: ' + f(leftArea) + '.', 'left-area'),
      S('Справа треугольник с основанием ' + f(right - zero) + ' и высотой ' + f(Math.abs(slope * (right - zero))) + '. Найди его площадь.', rightArea, 'Построй в уме прямоугольник с такими же основанием и высотой, как у правого треугольника. Возьми половину его площади.', 'Площадь справа: ' + f(rightArea) + '.', 'right-area'),
      S('Сложи две положительные площади.', leftArea + rightArea, 'Оба треугольника входят в фигуру. Прибавь к левой площади правую, даже если одна из частей ниже оси x.', 'Общая площадь равна ' + f(leftArea + rightArea) + '.', 'area')
    ], leftArea + rightArea, 'Делим в точке x = ' + f(zero) + '. Площади двух треугольников: ' + f(leftArea) + ' и ' + f(rightArea) + '. Складываем: ' + f(leftArea + rightArea) + '. Обычный интеграл через обе части учитывал бы знак и не дал бы площадь всей фигуры.', { kind: 'integral-crossing', slope, zero, left, right });
  }
  function primitive(i, slope, intercept, x0, y0, target) {
    const P = x => slope * x * x / 2 + intercept * x, constant = y0 - P(x0), answer = P(target) + constant;
    return T('calc-integral-' + i, 'F — первообразная функции f(x) = ' + f(slope) + 'x' + add(intercept) + '. Известно, что F(' + f(x0) + ') = ' + f(y0) + '. Найди F(' + f(target) + ').', [
      S('F(x) = ' + f(slope / 2) + 'x²' + (intercept ? add(intercept) + 'x' : '') + ' + C. Подставь x = ' + f(x0) + ' и вычисли часть без C.', P(x0), `Сначала подставь ${f(x0)} в первообразную ${f(slope / 2)}x²${intercept ? add(intercept) + 'x' : ''} без постоянной C.`, 'Получили F(' + f(x0) + ') = ' + f(P(x0)) + ' + C.', 'constant'),
      S('По условию F(' + f(x0) + ') = ' + f(y0) + '. Найди C = ' + f(y0) + ' − ' + par(P(x0)) + '.', constant, `В равенстве ${f(P(x0))} + C = ${f(y0)} вычти из обеих частей число ${f(P(x0))}.`, 'C = ' + f(constant) + '.', 'constant'),
      S('Подставь x = ' + f(target) + ' в часть без C.', P(target), `Подставь x = ${f(target)} в ту же формулу, что на первом шаге. Слагаемое C пока закрой.`, 'Часть без C равна ' + f(P(target)) + '.', 'target'),
      S('Прибавь найденное C = ' + f(constant) + '.', answer, 'Возьми сумму результатов второго и третьего шагов. Так ты вернёшь в формулу постоянную C.', 'F(' + f(target) + ') = ' + f(answer) + '.', 'target')
    ], answer, 'F(x) = ' + f(slope / 2) + 'x²' + (intercept ? add(intercept) + 'x' : '') + ' + C. Из F(' + f(x0) + ') = ' + f(y0) + ' получаем C = ' + f(constant) + '. Затем F(' + f(target) + ') = ' + f(answer) + '.', { kind: 'primitive-value', slope, intercept, x0, y0, target });
  }

  const lessons = [
    L('calc-tangent', 9, 'Касательная: найти производную по рисунку', 'Два движения: по горизонтали и по вертикали.',
      '<p>Производная f′(x₀) равна наклону касательной в этой точке.</p><p>Возьми две точки <b>на касательной</b>. Найди изменение y и раздели его на изменение x: <b>f′(x₀) = (y₂ − y₁)/(x₂ − x₁)</b>.</p><p>В обеих разностях порядок одинаков: вторая точка минус первая.</p>',
      'Касательная — прямая. Точки для вычисления берём на ней, а не в произвольных местах кривой.',
      'В записи A(2; 5) первое число — x, второе — y. При движении вправо Δx положительно.',
      [tangent(1, [-1, -1], [2, 5], 1, .45), tangent(2, [-2, 4], [2, 0], 0, -.35), tangent(3, [0, 1], [4, 3], 2, .3), tangent(4, [-2, -3], [1, 6], 0, .5), tangent(5, [-1, 4], [3, 2], 1, -.3), tangent(6, [-2, 3], [3, 3], 1, .4)]),
    L('calc-sign', 9, 'График производной: где максимум и минимум', 'Не путать график функции с графиком её производной.',
      '<p>Сначала прочитай подпись: здесь дан <b>y = f′(x)</b>.</p><p>Выше оси x: f′ > 0, сама функция возрастает. Ниже оси x: f′ < 0, сама функция убывает.</p><p><b>+ → −</b> означает максимум. <b>− → +</b> означает минимум. В этих задачах ищем локальные экстремумы внутри промежутка. Если слева и справа от нуля производной её знак один и тот же, экстремума в этой точке нет.</p>',
      'Нуль производной — только кандидат. Для экстремума проверяем знак слева и справа.',
      'Абсцисса — координата x. Экстремум бывает максимумом или минимумом.',
      [signs(1, -2, 3, .3, 'minimum'), signs(2, -3, 1, -.4, 'minimum'), touch(3, 2, .35), signs(4, -1, 4, .25, 'maximum'), signs(5, -4, 2, -.2, 'maximum'), touch(6, -1, -.3)]),
    L('calc-graph', 9, 'График функции: где производная отрицательна', 'Смотрим, куда идёт график, а не где он расположен.',
      '<p>Здесь дан график <b>самой функции y = f(x)</b>.</p><p>Смотри на касательную в отмеченной точке. Если слева направо она поднимается, производная положительна. Если опускается, производная отрицательна. Если касательная горизонтальна, производная равна нулю.</p><p>Например, функция f(x) = x³ возрастает, но f′(0) = 0.</p><p>Функция может быть выше оси x и при этом убывать. Высота графика и знак производной — разные вещи.</p>',
      'Сначала прочитай подпись графика: f или f′. Для них действуют разные способы чтения.',
      'Отрицательная производная означает отрицательный наклон касательной, то есть движение графика вниз при росте x.',
      [graphReading(1, .2, 2, [-3, -2, -1, 0, 1, 2, 3]), graphReading(2, -.15, 2, [-3, -1, 0, 1, 3]), graphReading(3, .08, 3, [-4, -3, -2, 0, 2, 3, 4]), graphReading(4, -.1, 3, [-4, -3, -1, 1, 3, 4]), graphReading(5, .3, 1, [-2, -1, -.5, 0, .5, 1, 2]), graphReading(6, -.25, 1, [-2, -1, 0, 1, 2])]),
    L('calc-value', 9, 'Производная по формуле: подставить число', 'Сначала производная, потом значение x.',
      '<p>Для степеней: <b>(x²)′ = 2x</b>, <b>(x³)′ = 3x²</b>. Для числа: <b>(c)′ = 0</b>. Постоянный множитель сохраняется.</p><p>Ещё четыре правила: <b>(1/x)′ = −1/x²</b>; <b>(eˣ)′ = eˣ</b>; <b>(ln x)′ = 1/x</b> при x > 0; <b>(√x)′ = 1/(2√x)</b> при x > 0.</p><p>Чтобы найти f′(2), сначала запиши производную. Только потом подставь 2.</p><p>Для f(x) = eˣ ордината точки графика и наклон касательной совпадают при любом x, потому что f′(x) = eˣ.</p>',
      'f(x) — ордината точки графика, а f′(x) — наклон касательной в этой точке. Их численные значения могут совпадать.',
      'x² = x · x. В выражении −3x² сначала возводим x в квадрат, затем умножаем на −3.',
      [derivative(1, 'quadratic', { a: 2, b: -3, c: 1, x: 2 }), derivative(2, 'cubic', { a: 1, b: -5, x: -2 }), derivative(3, 'reciprocal', { a: 12, x: -2 }), derivative(4, 'quadratic', { a: -3, b: 4, c: 2, x: -1 }), derivative(5, 'cubic', { a: 2, b: -3, x: 1 }), derivative(6, 'reciprocal', { a: -18, x: 3 })]),
    L('calc-special', 9, 'Производная: экспонента, логарифм и корень', 'Три правила и подстановка числа.',
      '<p><b>(eˣ)′ = eˣ</b>. Число e — основание натурального логарифма. Здесь достаточно знать: e⁰ = 1.</p><p><b>(ln x)′ = 1/x</b> при x > 0. Запись ln x означает натуральный логарифм.</p><p><b>(√x)′ = 1/(2√x)</b> при x > 0. Постоянный множитель перед функцией сохраняется.</p>',
      'Проверь, можно ли подставить данное x. Для ln x и формулы производной √x здесь нужны положительные x.',
      '√9 = 3. Любое ненулевое число в нулевой степени равно 1. Для a/x сначала определяем ненулевой знаменатель.',
      [derivative(1, 'exponential', { a: 4 }, 'calc-special'), derivative(2, 'logarithm', { a: 6, x: 3 }, 'calc-special'), derivative(3, 'root', { a: 8, x: 4 }, 'calc-special'), derivative(4, 'exponential', { a: -3 }, 'calc-special'), derivative(5, 'logarithm', { a: 10, x: 4 }, 'calc-special'), derivative(6, 'root', { a: 12, x: 9 }, 'calc-special')]),
    L('calc-extreme', 9, 'Наибольшее и наименьшее значение на отрезке', 'Проверяем точки внутри и оба конца.',
      '<p>Найди, где f′(x) = 0. Оставь только точки внутри данного отрезка.</p><p>Вычисли <b>саму функцию f(x)</b> в этих точках и на <b>обоих концах отрезка</b>. Сравни значения.</p><p>Если спрашивают значение функции, в ответ идёт <b>y</b>. Если спрашивают точку максимума или минимума, нужен <b>x</b>. Здесь спрашивается значение.</p>',
      'Наибольшее значение может оказаться на конце отрезка. Производная на конце не обязана быть равна нулю.',
      'Отрезок [a; b] включает оба конца: a и b. Точка за пределами отрезка не участвует в сравнении.',
      [extremum(1, 1, 2, 3, 0, 5, 'min'), extremum(2, -1, 1, 8, -2, 3, 'min'), cubicExtreme(3, 2, 0, 3, 'min'), extremum(4, 2, -1, -3, -3, 2, 'max'), extremum(5, 1, 4, 2, -1, 2, 'min'), cubicExtreme(6, 1, 0, 3, 'max')]),
    L('calc-integral', 9, 'Первообразная и площадь под графиком', 'Что нужно найти: значение функции или площадь?',
      '<p><b>F — первообразная f</b>, если F′ = f. Например, для f(x) = 2x подходит F(x) = x² + C.</p><p>Разность <b>F(b) − F(a)</b> — интеграл f от a до b. Если график выше оси x, это площадь под ним.</p><p>Если часть графика ниже оси, её интеграл отрицателен, но площадь положительна. Делим фигуру в местах пересечения оси и складываем площади частей.</p>',
      'Площадь не бывает отрицательной. Интеграл и площадь совпадают только при подходящем знаке функции.',
      'Площадь треугольника: основание × высота : 2. Производная C равна нулю, поэтому первообразных много.',
      [integralLine(1, 2, 1, 0, 3), crossingArea(2, 1, 2, 0, 4), primitive(3, 2, 3, 1, 5, 2), integralLine(4, 3, -2, 1, 3), crossingArea(5, 2, -1, -3, 2), primitive(6, 4, -1, 0, 3, 2)]),
    L('fn-line', 12, 'Прямая: восстановить формулу по двум точкам', 'Наклон, сдвиг, затем нужное значение.',
      '<p>Формула прямой: <b>y = kx + b</b>. По двум точкам находим <b>k = (y₂ − y₁)/(x₂ − x₁)</b>.</p><p>Подставляем любую известную точку и находим b: <b>b = y − kx</b>. Теперь можно вычислить y при новом x.</p>',
      'Обе координаты берём от одной и той же точки. В двух разностях не меняем порядок.',
      'Точка A(2; 5) означает: когда x = 2, значение y равно 5.',
      [line(1, [0, 1], [2, 5], 3), line(2, [-1, 5], [2, -1], 3), line(3, [1, 3], [5, 5], -1), line(4, [-2, -5], [1, 4], 2), line(5, [-2, 4], [2, 2], 4), line(6, [-1, 2], [3, 2], 5)]),
    L('fn-parabola', 12, 'Парабола: вершина и ещё одна точка', 'Вершина уже задаёт два числа в формуле.',
      '<p>Если вершина — (h; k), удобно записать <b>y = a(x − h)² + k</b>.</p><p>Подставь координаты ещё одной точки и найди a. Затем подставь нужное x.</p><p>При a > 0 ветви направлены вверх. При a < 0 — вниз.</p>',
      'Координата вершины h входит в скобку со знаком минус. Например, h = −2 даёт (x + 2).',
      'Квадрат относится ко всей скобке: (3 − 1)² = 4.',
      [parabola(1, 1, 2, 3, 10, 0), parabola(2, -2, 3, 0, -1, -1), parabola(3, 0, -1, 2, 1, 4), parabola(4, 2, -3, 3, 0, 0), parabola(5, -1, 5, 1, -3, -2), parabola(6, 3, 1, 1, 2, 5)]),
    L('fn-hyperbola', 12, 'Гипербола: подставить известную точку', 'Следим за знаменателем и сдвигами.',
      '<p>В формуле <b>y = k/(x − h) + b</b> нельзя брать x = h: знаменатель будет нулём.</p><p>Известная точка даёт <b>k = (y − b)(x − h)</b>. После этого вычисляем y при нужном x.</p><p>Пунктирные прямые x = h и y = b — асимптоты. График приближается к ним.</p>',
      'Сдвиг b находится вне дроби. Сначала делим, затем прибавляем b.',
      'На ноль делить нельзя. 6/(5 − 2) + 1 = 6/3 + 1 = 3.',
      [hyperbola(1, 0, 0, 2, 6, 3), hyperbola(2, 1, 2, 3, 5, 4), hyperbola(3, -2, -1, 0, -4, 1), hyperbola(4, 0, 3, -2, -1, 4), hyperbola(5, 2, -2, 5, 0, 1), hyperbola(6, -1, 1, 1, -3, -3)]),
    L('fn-explog', 12, 'Показательный и логарифмический графики', 'По точке узнаём основание. Затем считаем.',
      '<p>У показательной функции <b>y = aˣ + b</b> точка с x = 1 удобна: a¹ = a.</p><p>У логарифма <b>logₐ x = n</b> означает <b>aⁿ = x</b>. Например, log₂ 8 = 3, потому что 2³ = 8.</p><p>Основание положительно и не равно 1. В логарифмической функции x должно быть положительным.</p>',
      'Сначала убираем сдвиг, затем работаем со степенью или логарифмом.',
      '2³ = 2 · 2 · 2 = 8. При отрицательной степени: 2⁻¹ = 1/2.',
      [exponential(1, 2, 1, 3), logarithm(2, 2, -1, 3), exponential(3, 3, -2, 2), logarithm(4, 3, 2, 1), exponential(5, .5, 2, -2), logarithm(6, 2, 3, 4)])
  ];
  // The original drawings still belong to existing attempts, the shared
  // board and the checkpoint bank. Only new individual practice uses these
  // marks. Every decreasing abscissa and every step answer is unchanged.
  root.ProfileSlopePractice = [
    graphReading(1, .08, 2, [-3,-2.5,-2,-1,0,1,2,2.5,3]),
    graphReading(2, -.15, 2, [-3,-2,-1,0,.5,1.5,3]),
    graphReading(3, .06, 2.5, [-4,-3.5,-2.5,-2,0,2,2.5,3.5,4]),
    graphReading(4, -.05, 3, [-4,-2,-1,0,1,2,3,4]),
    graphReading(5, .18, 1, [-2,-1.5,-1,-.5,0,.5,1,1.5,2]),
    graphReading(6, -.15, 1.5, [-2,-1,-.5,.5,1,1.5,2])
  ].map(task=>({...task, conditionVersion:2}));
  // Only personal practice changes. Keep the original conditions for the
  // shared board, the checkpoint bank and attempts started before this edit.
  const lines=lessons.find(l=>l.id==='fn-line').tasks;
  const thirdLine=line(3, [1,5], [5,11], -1);
  thirdLine.steps[1].hint='Сохрани порядок точек. Из ординаты B вычти ординату A. От A к B прямая поднимается. Какой знак у изменения?';
  thirdLine.steps[4].why='Δy = 6 показывает изменение ординаты от A к B. При x = −1 получаем y = −1,5 + 3,5 = 2.';
  root.ProfileLinePractice = [
    lines[0], lines[1], {...thirdLine, conditionVersion:2}, ...lines.slice(3)
  ];
  function shiftedPractice(i, h, b, px, py, target) {
    const task=hyperbola(i, h, b, px, py, target);
    const k=(py-b)*(px-h), denominator=target-h, part=k/denominator;
    task.steps[0].hint='Из ординаты точки A вычти сдвиг '+par(b)+'. Получишь значение дроби в точке A. Оно понадобится для вычисления k.';
    task.steps[0].why='В точке A при x = '+f(px)+' дробь равна '+f(py)+' − '+par(b)+' = '+f(py-b)+'.';
    task.steps[3].why='Новый знаменатель равен '+f(denominator)+'. Значение дроби равно '+par(k)+' / '+f(denominator)+' = '+f(part)+'. Ордината y = '+f(part)+add(b)+' = '+f(task.answer)+'.';
    return {...task, conditionVersion:2};
  }
  // In tasks 2 and 3 the ordinate differs from the requested abscissa and
  // the fraction at A. In tasks 5 and 6 keep all four previous step values.
  const hyperbolas=lessons.find(l=>l.id==='fn-hyperbola').tasks;
  root.ProfileHyperbolaPractice = [
    hyperbolas[0],
    shiftedPractice(2, 5, 1, 7, 10, 11),
    shiftedPractice(3, -1, -1, 2, -5, 5),
    hyperbolas[3],
    {...hyperbola(5, 2, -5, 5, -3, 0), conditionVersion:2},
    {...hyperbola(6, -1, 3, 1, -1, -5), conditionVersion:2}
  ];
  // A unit displacement hid a missing square in the coefficient or the
  // requested ordinate. Keep the final answers and every previous attempt.
  const parabolas=lessons.find(l=>l.id==='fn-parabola').tasks;
  function personalParabola(i,h,k,px,py,target) {
    const task=parabola(i,h,k,px,py,target);
    const a=task.steps[2].answer, dx=target-h;
    if(dx**2===task.answer){
      const why='y = '+par(a)+' · '+par(dx)+'²'+add(k)+' = '+f(a*dx**2)+add(k)+' = '+f(task.answer)+'. Квадрат разности здесь совпал с ординатой. Для проверки умножь квадрат на коэффициент и прибавь ординату вершины.';
      task.steps[3].why=why;
      task.explanation+=' '+why;
    }
    return {...task,conditionVersion:2};
  }
  root.ProfileParabolaPractice = [
    personalParabola(1, 1, -4, -2, 14, -1),
    personalParabola(2, -2, 11, -4, 7, 1),
    parabolas[2],
    personalParabola(4, 2, -9, 0, -1, 5),
    parabolas[4], parabolas[5]
  ];
  // Only personal practice changes. Keep the two original logarithm questions
  // for existing attempts, the shared board and the checkpoint bank.
  function reciprocalLog(i, base, shift, atA, exponent) {
    const px=base**atA, py=atA+shift, target=base**exponent, answer=exponent+shift;
    const sup=n=>String(n).replace(/[-0-9]/g, d=>d==='-'?'⁻':'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
    const given=`a${sup(atA)} = ${f(px)}`;
    const power=(Number.isInteger(base)?f(base):`(${f(base)})`)+sup(exponent);
    const task=T('fn-explog-'+i,
      `График y = logₐ(x)${add(shift)}, где a > 1, проходит через A(${f(px)}; ${f(py)}). Найди y при x = ${f(target)}.`, [
        S(`Чему равен logₐ(${f(px)}) в точке A?`, atA,
          `Подставь ординату ${f(py)} вместо y и вычти сдвиг ${f(shift)}.`,
          `logₐ(${f(px)}) = ${f(py)} − ${f(shift)} = ${f(atA)}. Это показатель степени для точки A.`, 'point'),
        S('Какое основание a подходит для точки A?', base,
          atA===1 ? 'В первой степени число сохраняется. Какое число стоит под знаком логарифма?' :
            `При показателе −1 получаем обратное число. Какое число в произведении с ${f(px)} даёт единицу?`,
          `${given}, поэтому a = ${f(base)}.`, 'coefficient'),
        S(`В какую степень нужно возвести ${f(base)}, чтобы получить ${f(target)}?`, exponent,
          exponent<0 ? `Аргумент меньше единицы. Проверь произведение ${f(base)} · ${f(target)}. Какой показатель даёт число, обратное основанию?` :
            `Начни с единицы и умножай на ${f(base)}, пока не получишь ${f(target)}. Сколько умножений понадобилось?`,
          `${power} = ${f(target)}, поэтому logₐ(${f(target)}) = ${f(exponent)}.`, 'target'),
        S(`Чему равна ордината графика при x = ${f(target)}?`, answer,
          `К показателю для x = ${f(target)} прибавь сдвиг ${f(shift)}.`,
          `y = ${f(exponent)}${add(shift)} = ${f(answer)}.`, 'target')
      ], answer,
      `В точке A получаем logₐ(${f(px)}) = ${f(py)} − ${f(shift)} = ${f(atA)}. Значит, ${given} и a = ${f(base)}. Оба аргумента положительны. Так как ${power} = ${f(target)}, ордината равна ${f(exponent)}${add(shift)} = ${f(answer)}.`,
      {kind:'logarithm-value',base,shift,target,px,py});
    return {...task, conditionVersion:2};
  }
  const expLog=lessons.find(l=>l.id==='fn-explog').tasks;
  root.ProfileLogarithmPractice = [
    expLog[0], reciprocalLog(2, 2.5, 3, 1, -1), expLog[2],
    reciprocalLog(4, 4, 1, -1, 2), expLog[4], expLog[5]
  ];
  root.ProfileLessons = (root.ProfileLessons || []).concat(lessons);
  if (typeof module !== 'undefined' && module.exports) module.exports = lessons;
})(globalThis);
