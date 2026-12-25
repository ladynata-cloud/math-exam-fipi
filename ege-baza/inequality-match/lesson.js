(function () {
  'use strict';

  const LETTERS = ['А', 'Б', 'В', 'Г'];
  const VARIANTS = 24;
  const STORAGE_KEY = 'mathexam.ege-baza.inequality-match.control.v1';
  const numberText = n => String(n).replace('-', '−').replace('.', ',');
  const interval = (lower, upper, includeLower = false, includeUpper = false) =>
    ({ lower, upper, includeLower, includeUpper });

  function intervalText(s) {
    const left = s.lower === null ? '−∞' : numberText(s.lower);
    const right = s.upper === null ? '+∞' : numberText(s.upper);
    return (s.includeLower ? '[' : '(') + left + '; ' + right + (s.includeUpper ? ']' : ')');
  }

  function permutation(rank) {
    const available = [0, 1, 2, 3];
    return [6, 2, 1, 1].map(divisor => {
      const index = Math.floor(rank / divisor);
      rank %= divisor;
      return available.splice(index, 1)[0];
    });
  }

  function makeRow(kind, base, level, boundary, direction, closed) {
    const factor = base >= 1 ? base : Math.round(1 / base);
    const baseLabel = base >= 1 ? String(factor) : '1/' + factor;
    const power = factor ** Math.abs(level);
    const reciprocal = (base < 1) !== (level < 0);
    const rightLabel = kind === 'log' ? numberText(level) : reciprocal ? '1/' + power : String(power);
    const powerValue = reciprocal ? 1 / power : power;
    const shift = boundary - (kind === 'log' ? powerValue : level);
    const argument = shift === 0 ? 'x' : shift > 0 ? 'x − ' + shift : 'x + ' + (-shift);
    const increasing = base > 1;
    const greater = (direction === 'right') === increasing;
    const relation = greater ? (closed ? '≥' : '>') : (closed ? '≤' : '<');
    const leftEnd = kind === 'log' ? shift : null;
    const solution = direction === 'right'
      ? interval(boundary, null, closed, false)
      : interval(leftEnd, boundary, false, closed);
    const expression = kind === 'log'
      ? 'log[' + baseLabel + '](' + argument + ') ' + relation + ' ' + rightLabel
      : (base < 1 ? '(' + baseLabel + ')' : baseLabel) + '^(' + argument + ') ' + relation + ' ' + rightLabel;
    const growth = increasing ? 'возрастает' : 'убывает';
    const hint = kind === 'log'
      ? 'Запиши, когда ' + argument + ' > 0. Функция с основанием ' + baseLabel + ' ' + growth
        + '. Сравни аргумент со степенью основания и пересечи результат с областью определения.'
      : 'Представь ' + rightLabel + ' как степень числа ' + baseLabel + '. Функция с таким основанием '
        + growth + '. Как связаны показатели, когда значения удовлетворяют исходному знаку?';
    return { kind, base, shift, level, relation, solution, expression, argument, baseLabel, rightLabel, hint };
  }

  function linearText(coefficient, constant) {
    if (coefficient === 0) return numberText(constant);
    const term = coefficient === 1 ? 'x' : coefficient === -1 ? '−x' : numberText(coefficient) + 'x';
    if (constant === 0) return term;
    return term + (constant < 0 ? ' − ' : ' + ') + Math.abs(constant);
  }

  function linearRow(boundary, serial) {
    const coefficient = [2, -3, -2, 3][serial % 4];
    const constant = 3 - serial;
    const right = coefficient * boundary + constant;
    const goesRight = serial % 3 !== 1;
    const closed = serial % 2 === 1;
    const greater = goesRight === (coefficient > 0);
    const relation = greater ? (closed ? '≥' : '>') : (closed ? '≤' : '<');
    const leftLabel = linearText(coefficient, constant);
    const rightLabel = numberText(right);
    return {
      kind: 'linear', coefficient, constant, right, relation, leftLabel, rightLabel,
      expression: leftLabel + ' ' + relation + ' ' + rightLabel,
      solution: goesRight ? interval(boundary, null, closed, false) : interval(null, boundary, false, closed),
      hint: 'Убери свободное слагаемое одним действием в обеих частях. Затем раздели обе части на '
        + numberText(coefficient) + '. Сохраняется ли направление неравенства при таком делении?'
    };
  }

  function rationalRow(boundary, serial) {
    const bounded = serial % 2 === 0;
    let numeratorSlope, numeratorConstant, pole, relation, solution;
    if (bounded) {
      // Between the two critical points the linear factors have opposite signs.
      const left = boundary - (2 + serial / 2);
      const rootFirst = serial % 4 === 0;
      const root = rootFirst ? left : boundary;
      pole = rootFirst ? boundary : left;
      numeratorSlope = serial % 4 === 0 ? 1 : -1;
      numeratorConstant = -numeratorSlope * root;
      const closedAtRoot = serial < 4;
      relation = numeratorSlope > 0 ? (closedAtRoot ? '≤' : '<') : (closedAtRoot ? '≥' : '>');
      solution = interval(left, boundary, rootFirst && closedAtRoot, !rootFirst && closedAtRoot);
    } else {
      // A nonzero constant numerator leaves one critical point, the pole.
      pole = boundary + 8 + (serial - 1);
      numeratorSlope = 0;
      numeratorConstant = serial < 4 ? -3 : 2;
      const goesRight = serial % 4 === 1;
      const greater = goesRight === (numeratorConstant > 0);
      relation = greater ? (serial < 4 ? '≥' : '>') : (serial < 4 ? '≤' : '<');
      solution = goesRight ? interval(pole, null) : interval(null, pole);
    }
    const numeratorLabel = linearText(numeratorSlope, numeratorConstant);
    const denominatorLabel = linearText(1, -pole);
    return {
      kind: 'rational', numeratorSlope, numeratorConstant, pole, relation,
      numeratorLabel, denominatorLabel, rightLabel: '0', solution,
      expression: '(' + numeratorLabel + ')/(' + denominatorLabel + ') ' + relation + ' 0',
      hint: bounded
        ? 'Отметь нуль числителя и нуль знаменателя. Проверь знак дроби в каждом из трёх промежутков. Какую граничную точку нужно исключить при любом знаке неравенства?'
        : 'Числитель имеет постоянный знак. Где знаменатель положителен, а где отрицателен? В точке, где знаменатель равен нулю, дробь не определена.'
    };
  }

  function createSet(mode, variant) {
    if (!['practice', 'check'].includes(mode) || !Number.isSafeInteger(variant) || variant < 0 || variant >= VARIANTS) {
      throw new RangeError('Нет такого варианта');
    }
    // The primary boundary separates practice from control even when the same family recurs.
    const check = mode === 'check' ? 1 : 0;
    const boundary = -4 + 2 * (variant % 6) + check;
    const style = (Math.floor(variant / 6) + variant % 6 + check) % 4;
    const logBase = [2, 0.5, 3, 1 / 3][style];
    const expBase = [3, 0.5, 0.25, 2][(style + variant % 3) % 4];
    const otherExpBase = expBase > 1 ? 0.5 : 3;
    const otherLogBase = logBase > 1 ? 0.5 : 2;
    const logLevel = (logBase > 1 ? 1 : -1) * (1 + variant % 2);
    const rightBound = boundary + 2 * (variant % 3);
    const closedRight = (variant + check) % 2 === 0;
    let items = [
      makeRow('log', logBase, logLevel, boundary, 'left', variant % 3 !== 1),
      makeRow('exp', expBase, [-2, 1, 2, -1][style], boundary, 'left', variant % 3 !== 2),
      makeRow('exp', otherExpBase, [1, -2, -1, 2][style], rightBound, 'right', closedRight),
      makeRow('log', otherLogBase, otherLogBase > 1 ? 1 : -1,
        rightBound + (variant % 2 ? 2 : 0), 'right', !closedRight)
    ];
    if (variant % 3 === 2) {
      const serial = Math.floor(variant / 3);
      const exp = items[serial % 4 < 2 ? 1 : 2];
      const log = items[serial % 4 === 0 || serial % 4 === 3 ? 3 : 0];
      items = [exp, log, linearRow(boundary - 8, serial), rationalRow(boundary + 2, serial)];
    }
    const rows = permutation((variant * 11 + 3 + 8 * check) % VARIANTS).map(i => items[i]);
    const order = permutation((variant * 7 + 9 + 6 * check) % VARIANTS);
    const choices = order.map(i => rows[i].solution);
    const answer = rows.map(row => choices.indexOf(row.solution) + 1).join('');
    return { rows, choices, answer };
  }

  function modelAt(base, x, strict = false) {
    const boundary = 1 + base;
    const defined = x > 1;
    const equal = defined && Math.abs(x - boundary) < 1e-10;
    const sideMatches = defined ? (base > 1 ? x < boundary : x > boundary) : null;
    return {
      defined,
      matches: defined ? sideMatches || (!strict && equal) : null,
      value: defined ? Math.log(x - 1) / Math.log(base) : null,
      boundary,
      strict,
      relation: strict ? '<' : '≤',
      solution: base > 1
        ? interval(1, boundary, false, !strict)
        : interval(boundary, null, !strict, false)
    };
  }

  function mountModel() {
    const baseSelect = document.getElementById('base-select');
    const slider = document.getElementById('test-x');
    const svg = document.getElementById('model-line');
    const readout = document.getElementById('model-readout');
    const formula = document.getElementById('model-formula');
    const prediction = document.getElementById('boundary-prediction');
    const boundaryInput = document.getElementById('boundary-value');
    const intervalSelect = document.getElementById('interval-prediction');
    const predictionFeedback = document.getElementById('prediction-feedback');
    const relationInputs = [...document.querySelectorAll('[name="model-relation"]')];
    const solved = new Set();
    const attempted = new Set();
    svg.setAttribute('viewBox', '0 0 640 126');
    svg.setAttribute('aria-hidden', 'true');
    const X = v => 44 + (v + 1) * 92;

    const strictMode = () => document.querySelector('[name="model-relation"]:checked').value === 'strict';
    const keyFor = (base, strict) => base + ':' + (strict ? 'strict' : 'closed');
    const mBoundary = base => 1 + base;
    const parseNumber = text => {
      const normalized = text.trim().replace(',', '.');
      return /^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized) ? Number(normalized) : null;
    };

    function predictionOptions(base) {
      const boundary = mBoundary(base);
      const choices = base > 1
        ? [interval(1, boundary, false, true), interval(1, boundary), interval(1, boundary, true, true), interval(1, boundary, true, false)]
        : [interval(boundary, null, true), interval(boundary, null), interval(1, null, true), interval(1, null)];
      intervalSelect.innerHTML = '<option value="">Выбери промежуток</option>'
        + choices.map(item => '<option value="' + intervalText(item) + '">' + intervalText(item) + '</option>').join('');
    }

    function updateComparison(base) {
      for (const strict of [false, true]) {
        const target = document.getElementById(strict ? 'compare-strict' : 'compare-closed');
        const m = modelAt(base, mBoundary(base), strict);
        target.textContent = solved.has(keyFor(base, strict))
          ? intervalText(m.solution) + ' · точка ' + (strict ? 'пустая' : 'закрашенная')
          : 'Ещё не проверено';
      }
    }

    function resetPrediction() {
      const base = Number(baseSelect.value);
      const strict = strictMode();
      boundaryInput.value = '';
      prediction.querySelectorAll('[name="point-prediction"]').forEach(input => { input.checked = false; });
      predictionOptions(base);
      predictionFeedback.textContent = solved.has(keyFor(base, strict))
        ? 'Этот случай уже проверен. Можно снова подставлять числа или сменить знак.'
        : 'Сначала зафиксируй все три части предположения.';
      predictionFeedback.className = 'prediction-feedback';
      updateComparison(base);
    }

    function draw() {
      const x = Number(slider.value), base = Number(baseSelect.value), strict = strictMode();
      const m = modelAt(base, x, strict);
      const key = keyFor(base, strict);
      const reveal = solved.has(key) || attempted.has(key);
      const start = X(m.solution.lower);
      const end = m.solution.upper === null ? 615 : X(m.solution.upper);
      let marks = '';
      for (let n = -1; n <= 5; n++) {
        marks += '<path d="M' + X(n) + ' 62v10" stroke="#435b64"/>'
          + '<text x="' + X(n) + '" y="99" text-anchor="middle" font-size="20">' + numberText(n) + '</text>';
      }
      const tick = X(m.boundary);
      svg.innerHTML = '<path d="M24 63H618" stroke="#435b64" stroke-width="2"/>' + marks
        + (reveal ? '<path d="M' + start + ' 63H' + end + '" stroke="#16745b" stroke-width="8"/>' : '')
        + (reveal && m.solution.upper === null ? '<path d="m604 54 14 9-14 9" fill="none" stroke="#16745b" stroke-width="4"/>' : '')
        + '<circle data-domain-point cx="' + X(1) + '" cy="63" r="7" fill="white" stroke="#435b64" stroke-width="3"/>'
        + (reveal ? '<circle data-boundary-point cx="' + tick + '" cy="63" r="7" fill="'
          + (strict ? 'white' : '#16745b') + '" stroke="#114f40" stroke-width="3"/>' : '')
        + (base < 1 ? '<text x="' + tick + '" y="117" font-size="18" text-anchor="middle">1,5</text>' : '')
        + '<path d="M' + X(x) + ' 35v16m-6-6 6 7 6-7" stroke="#923a16" stroke-width="3" fill="none"/>'
        + '<text x="' + X(x) + '" y="24" font-size="20" fill="#783315" text-anchor="middle">x</text>';
      const point = 'x = ' + numberText(x) + '. ';
      let outcome;
      if (!m.defined) {
        outcome = 'Аргумент ' + numberText(x - 1) + ' не положителен. Логарифм не определён.';
      } else {
        const rounded = Math.round(m.value * 1000) / 1000;
        const value = (Number.isInteger(m.value) ? '= ' : '≈ ') + numberText(rounded);
        outcome = 'Значение логарифма ' + value + '. ' + (m.matches ? 'Неравенство выполнено.' : 'Неравенство не выполнено.');
      }
      readout.textContent = point + outcome + (reveal
        ? ' При x = ' + numberText(m.boundary) + ' логарифм равен 1. Для знака ' + m.relation
          + ' получаем ' + intervalText(m.solution) + '. x = 1 не входит: logₐ(0) не существует.'
        : ' Итоговый промежуток появится после проверки предположения.');
      slider.setAttribute('aria-valuetext', numberText(x));
      formula.innerHTML = 'log<sub>' + (base === 0.5 ? '½' : '2') + '</sub>(<var>x</var> − 1) '
        + (strict ? '&lt;' : '≤') + ' 1';
    }
    slider.addEventListener('input', draw);
    baseSelect.addEventListener('change', () => { resetPrediction(); draw(); });
    relationInputs.forEach(input => input.addEventListener('change', () => { resetPrediction(); draw(); }));
    prediction.addEventListener('submit', event => {
      event.preventDefault();
      const base = Number(baseSelect.value), strict = strictMode();
      const m = modelAt(base, mBoundary(base), strict);
      const key = keyFor(base, strict);
      attempted.add(key);
      const boundary = parseNumber(boundaryInput.value);
      const point = prediction.querySelector('[name="point-prediction"]:checked');
      const boundaryCorrect = boundary !== null && Math.abs(boundary - m.boundary) < 1e-10;
      const pointCorrect = point && point.value === (strict ? 'open' : 'closed');
      const intervalCorrect = intervalSelect.value === intervalText(m.solution);
      const mistakes = [];
      if (!boundaryCorrect) mistakes.push('Граница получается из x − 1 = a, то есть x = 1 + a.');
      if (!pointCorrect) mistakes.push('В граничной точке логарифм равен 1: проверь, допускает ли выбранный знак равенство.');
      if (!intervalCorrect) mistakes.push('Учти ОДЗ x > 1 и направление логарифма при выбранном основании.');
      if (mistakes.length) {
        predictionFeedback.textContent = mistakes.join(' ');
        predictionFeedback.className = 'prediction-feedback error';
      } else {
        solved.add(key);
        predictionFeedback.textContent = 'Верно. При x = ' + numberText(m.boundary) + ': log'
          + (base === 0.5 ? '₁⁄₂' : '₂') + '(' + numberText(base) + ') = 1. Знак '
          + m.relation + (strict ? ' не допускает' : ' допускает') + ' равенство: точка '
          + (strict ? 'пустая' : 'закрашенная') + ', ответ ' + intervalText(m.solution) + '.';
        predictionFeedback.className = 'prediction-feedback success';
      }
      updateComparison(base);
      draw();
    });
    document.querySelectorAll('[data-probe]').forEach(button => button.addEventListener('click', () => {
      const base = Number(baseSelect.value), boundary = mBoundary(base);
      const values = base > 1
        ? { domain: 1, boundary, inside: 2, outside: 4 }
        : { domain: 1, boundary, inside: 2, outside: 1.25 };
      slider.value = values[button.dataset.probe];
      draw();
      slider.focus();
    }));
    resetPrediction();
    draw();
  }

  function feedbackFor(row, chosen) {
    if (row.solution.lower === chosen.lower && row.solution.upper === chosen.upper) {
      return 'Проверь граничную точку. Допускает ли знак ' + row.relation
        + ' равенство? Подставь точку в исходное неравенство и выбери скобку.';
    }
    if (row.kind === 'rational') {
      return 'Проверь знаменатель при x = ' + numberText(row.pole) + ': делить на ноль нельзя. '
        + 'Подставь по одному числу из соседних промежутков и сравни знак дроби с требуемым.';
    }
    if (row.kind === 'log' && (chosen.lower === null || chosen.lower < row.shift
        || chosen.lower === row.shift && chosen.includeLower)) {
      return 'Проверь область определения. При каких x аргумент ' + row.argument
        + ' строго положителен? Исключи из промежутка все остальные точки.';
    }
    return row.hint;
  }

  function readCheckState() {
    try {
      const s = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
      if (s && Number.isInteger(s.variant) && s.variant >= 0 && s.variant < VARIANTS
          && typeof s.draft === 'string' && s.draft.length <= 4
          && typeof s.submitted === 'boolean' && (!s.submitted || validCode(s.draft))) return s;
    } catch { /* The exercise also works when session storage is unavailable. */ }
    return { variant: 0, draft: '', submitted: false };
  }

  function validCode(text) {
    return /^[1-4]{4}$/.test(text) && new Set(text).size === 4;
  }

  function rowMath(row) {
    // All labels below are constructed from numeric task parameters.
    let left;
    if (row.kind === 'log') left = 'log<sub>' + row.baseLabel + '</sub>(' + row.argument + ')';
    if (row.kind === 'exp') left = (row.base < 1 ? '(' + row.baseLabel + ')' : row.baseLabel) + '<sup>' + row.argument + '</sup>';
    if (row.kind === 'linear') left = row.leftLabel;
    if (row.kind === 'rational') left = '(' + row.numeratorLabel + ')/(' + row.denominatorLabel + ')';
    return left + ' ' + row.relation.replace('<', '&lt;') + ' ' + row.rightLabel;
  }

  // Integer translations x -> x - d preserve monotonicity and all endpoint rules.
  // Chosen once so that no new prompt repeats another row or a control item.
  const offsets = [
    2,-3,4,-5,-5,8,-2,4,3,-5,5,-6,-6,2,-3,4,4,-6,6,-2,-2,3,-4,5,
    5,-6,2,-3,-3,4,-5,6,6,-2,3,-5,-4,6,-6,2,2,-4,4,-5,-7,6,-2,3,
    3,-4,5,-6,-6,3,-3,7,4,-5,6,-2,-2,3,-4,6,5,-8,2,-3,-3,4,-6,6,
    8,-2,3,-4,-4,5,-6,2,2,-3,4,-5,-5,6,-2,3,3,-6,5,-7,-6,2,-4,4
  ];
  function translate(s, d) {
    return interval(s.lower === null ? null : s.lower + d, s.upper === null ? null : s.upper + d,
      s.includeLower, s.includeUpper);
  }
  function followUp(variant, i) {
    const source = createSet('practice', variant).rows[i];
    const d = offsets[4 * variant + i];
    const row = { ...source, solution: translate(source.solution, d) };
    if (row.kind === 'linear') {
      row.constant -= row.coefficient * d;
      row.leftLabel = linearText(row.coefficient, row.constant);
      row.expression = row.leftLabel + ' ' + row.relation + ' ' + row.rightLabel;
    } else if (row.kind === 'rational') {
      row.pole += d;
      row.numeratorConstant -= row.numeratorSlope * d;
      row.numeratorLabel = linearText(row.numeratorSlope, row.numeratorConstant);
      row.denominatorLabel = linearText(1, -row.pole);
      row.expression = '(' + row.numeratorLabel + ')/(' + row.denominatorLabel + ') ' + row.relation + ' 0';
    } else {
      const right = row.solution.upper === null;
      Object.assign(row, makeRow(row.kind, row.base, row.level,
        right ? row.solution.lower : row.solution.upper, right ? 'right' : 'left',
        right ? row.solution.includeLower : row.solution.includeUpper));
    }
    const s = row.solution;
    const endpoint = s.upper === null || (row.kind === 'rational' && s.lower !== null && s.upper === row.pole)
      ? 'includeLower' : 'includeUpper';
    let alternate;
    if (s.lower !== null && s.upper !== null) {
      // The pole or the lower domain boundary can never be included.
      alternate = row.kind === 'log' ? interval(null, s.upper, false, s.includeUpper)
        : { ...s, [endpoint === 'includeLower' ? 'includeUpper' : 'includeLower']: true };
    } else {
      alternate = s.lower === null ? interval(s.upper, null, s.includeUpper)
        : interval(row.kind === 'log' ? row.shift : null, s.lower, false, s.includeLower);
    }
    const choices = [s, { ...s, [endpoint]: !s[endpoint] }, alternate, translate(s, Math.sign(d))];
    const order = permutation((variant * 5 + i * 7 + 4) % 24);
    return { row, choices: order.map(j => choices[j]), key: order.indexOf(0) };
  }

  function methodFor(r) {
    if (r.kind === 'linear') {
      return (r.constant ? 'Вычти из обеих частей число ' + numberText(r.constant) + '. ' : '') +
        'Раздели обе части на ' + numberText(r.coefficient) +
        (r.coefficient < 0 ? '. Делитель отрицательный, обрати знак.' : '. Делитель положительный, сохрани знак.');
    }
    if (r.kind === 'rational') return r.hint;
    return (r.kind === 'log' ? 'Сначала запиши ОДЗ. Нужно ' + r.argument + ' > 0. Сравни аргумент со степенью основания. '
      : 'Представь правую часть как степень с основанием ' + r.baseLabel + '. Сравни показатели. ') +
      (r.base > 1 ? 'Основание больше единицы, сохрани знак.' : 'Основание между нулём и единицей, обрати знак.');
  }

  function probeFor(r) {
    const test = r.kind === 'rational' ? 'Начни с точки, где ' + r.denominatorLabel + ' = 0. Дробь там не определена.'
      : r.kind === 'log' ? 'Приравняй аргумент к нулю. Проверь, с какой стороны от этой точки логарифм определён.'
      : 'Замени знак неравенства знаком равенства. Отметь найденную границу.';
    return test + ' Возьми по числу между соседними границами и на крайних лучах. Подставь в исходное неравенство. Отдельно проверь сами границы.';
  }

  function explainRow(r) {
    const n = numberText;
    const reverse = { '>': '<', '<': '>', '≥': '≤', '≤': '≥' };
    const sign = (r.kind === 'linear' ? r.coefficient : r.base - 1) < 0 ? reverse[r.relation] : r.relation;
    let steps;
    if (r.kind === 'linear') {
      steps = linearText(r.coefficient, 0) + ' ' + r.relation + ' ' + n(r.right - r.constant)
        + '. При делении на ' + n(r.coefficient) + (r.coefficient < 0 ? ' знак меняется' : ' знак сохраняется')
        + '. Получаем x ' + sign + ' ' + n((r.right - r.constant) / r.coefficient) + '.';
    } else if (r.kind === 'rational') {
      steps = 'При x = ' + n(r.pole) + ' знаменатель равен нулю. Эту точку исключаем. ';
      if (!r.numeratorSlope) {
        steps += 'Числитель ' + n(r.numeratorConstant) + (r.numeratorConstant < 0 ? ' отрицательный' : ' положительный')
          + '. Знаменатель слева от этой точки отрицателен, справа положителен. Нулю дробь не равна.';
      } else {
        const zero = -r.numeratorConstant / r.numeratorSlope;
        const closed = '≤≥'.includes(r.relation);
        steps += 'Нуль числителя x = ' + n(zero) + (closed ? ' входит в решение.' : ' не входит в решение.')
          + ' Слева направо знаки дроби на трёх промежутках '
          + (r.numeratorSlope > 0 ? 'плюс, минус, плюс.' : 'минус, плюс, минус.');
      }
    } else {
      const log = r.kind === 'log';
      const power = log ? Math.round(r.base ** r.level) : r.level;
      const eq = '(' + r.baseLabel + ')^(' + n(r.level) + ') = ' + (log ? n(power) : r.rightLabel) + '. ';
      steps = (log ? 'ОДЗ x > ' + n(r.shift) + '. ' : '') + eq +
        (r.base < 1 ? 'Функция убывает, меняем знак. ' : 'Функция возрастает, сохраняем знак. ') +
        r.argument + ' ' + sign + ' ' + n(power) + ', откуда x ' + sign + ' ' + n(power + r.shift) + '.'
        + (log ? ' Пересекаем с ОДЗ.' : '');
    }
    return steps + ' Решение ' + intervalText(r.solution) + '.';
  }

  const practiceKey = 'mathexam.ege-baza.inequality-match.practice.v1';
  const position = i => Number.isInteger(i) && i >= 0 && i < 4;
  function freshPractice(variant, seen) {
    const familiar = createSet('practice', variant).rows.some(row => seen.includes(row.expression));
    return { variant, draft: '', submitted: false, seen, familiar, attempted: false, wrong: false,
      assisted: false, row: 0, notice: '', trials: [null, null, null, null] };
  }
  // The current draft and the previous variants are per tab, separate from control.
  function readPractice(index = null) {
    try {
      const key = index === null ? practiceKey : practiceKey + '.' + index;
      const p = JSON.parse(sessionStorage.getItem(key));
      if (p && (index === null || p.variant === index) && Number.isInteger(p.variant) && p.variant >= 0 && p.variant < VARIANTS &&
          typeof p.draft === 'string' && /^\d{0,4}$/.test(p.draft) && p.submitted === false &&
          [p.familiar, p.attempted, p.wrong, p.assisted].every(v => typeof v === 'boolean') &&
          Array.isArray(p.seen) && p.seen.length <= 96 && p.seen.every(v => typeof v === 'string' && v.length <= 100) &&
          position(p.row) && ['', 'result', 'hint', 'method', 'probe', 'explain', 'trial'].includes(p.notice) &&
          (p.notice !== 'result' || validCode(p.draft)) &&
          (p.attempted || (!p.wrong && ['', 'hint'].includes(p.notice))) &&
          Array.isArray(p.trials) && p.trials.length === 4 &&
          p.trials.every(t => t === null || (position(t.pick) || (t.pick === null && !t.wrong)) && typeof t.wrong === 'boolean' &&
            typeof t.explain === 'boolean' && (!t.explain || t.wrong))) return p;
    } catch { /* No storage is required for practice. */ }
    return index === null ? freshPractice(0, []) : null;
  }

  function rowPractice(panel, state, save, message, set) {
    const picker = panel.querySelector('[data-hint-row]');
    picker.value = String(state.row);
    const tools = panel.querySelector('.hint-controls');
    // Keep an error beside the answer instead of below a stack of actions at 320 px.
    tools.before(message);
    const box = document.createElement('div');
    box.dataset.rowWork = '';
    panel.append(box);
    function control(parent, name, label, action) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset[name] = '';
      button.textContent = label;
      button.onclick = action;
      parent.append(button);
      return button;
    }
    function show(kind, focus) {
      state.notice = kind;
      if (['hint', 'method', 'probe', 'explain'].includes(kind)) state.assisted = true;
      save();
      box.replaceChildren();
      const i = state.row, row = set.rows[i];
      if (kind === 'trial') {
        message.textContent = 'Реши похожее неравенство с другими числами. Твоя запись для четырёх строк осталась в поле выше.';
        renderTrial(i, focus);
      } else if (kind) {
        const text = kind === 'explain' ? explainRow(row) : kind === 'probe' ? probeFor(row)
          : kind === 'method' ? methodFor(row) : row.hint;
        message.textContent = 'Строка ' + LETTERS[i] + '. ' + text;
        if (focus) message.scrollIntoView({ block: 'nearest' });
      } else message.textContent = '';
    }
    function renderTrial(i, focus) {
      const t = state.trials[i] || (state.trials[i] = { pick: null, wrong: false, explain: false });
      const { row, choices, key } = followUp(state.variant, i);
      const solved = t.pick === key;
      box.innerHTML = '<h3 tabindex="-1">Ещё одно неравенство для строки ' + LETTERS[i] +
        '</h3><p class="display-formula">' + rowMath(row) + '</p><p>Выбери промежуток. Без отметки.</p>' +
        '<div class="exercise-actions"></div><p data-retry-note role="status"></p>';
      const group = box.querySelector('.exercise-actions');
      const note = box.querySelector('[data-retry-note]');
      choices.forEach((s, j) => {
        const b = control(group, 'interval', intervalText(s), () => {
          t.pick = j;
          if (j !== key) t.wrong = true;
          renderTrial(i, true);
        });
        b.disabled = solved;
        b.setAttribute('aria-pressed', String(t.pick === j));
      });
      if (solved) {
        note.textContent = t.explain ? 'Верно после разбора.' : t.wrong ? 'Верно после исправления.' : 'Верно.';
      } else if (t.wrong) {
        const pick = choices[t.pick];
        const pole = row.kind === 'rational' && ((pick.lower === row.pole && pick.includeLower) ||
          (pick.upper === row.pole && pick.includeUpper));
        note.textContent = 'Твой выбор ' + intervalText(pick) + '. ' + (pole
          ? 'Подставь граничные точки в знаменатель. Входит ли в решение точка, где он равен нулю?'
          : feedbackFor(row, pick));
        if (!t.explain) control(box, 'retryExplain', 'Разбор нового неравенства', () => {
          t.explain = true;
          renderTrial(i, true);
        });
      }
      if (t.explain) note.textContent += ' ' + explainRow(row);
      const back = control(box, 'back', 'К четырём строкам', () => {
        show('', false);
        panel.querySelector('[name=answer]').focus();
      });
      save();
      if (focus) {
        const target = solved ? back : t.pick === null ? box.querySelector('h3') : group.children[t.pick];
        target.focus();
      }
    }
    panel.querySelector('[data-hint]').onclick = () => show('hint', true);
    picker.onchange = () => { state.row = Number(picker.value); show(''); };
    function enable() {
      if (!state.attempted || tools.querySelector('[data-method]')) return;
      control(tools, 'method', 'Способ без ответа', () => show('method', true));
      control(tools, 'probe', 'Как проверить точкой', () => show('probe', true));
      control(tools, 'explain', 'Разобрать строку', () => show('explain', true));
      control(tools, 'trial', 'Та же строка с другими числами', () => show('trial', true));
    }
    enable();
    if (state.notice && state.notice !== 'result') show(state.notice);
    return {
      edit() {
        if (state.notice !== 'trial') state.notice = '';
      },
      result(correct, first) {
        state.attempted = true;
        state.notice = 'result';
        if (!correct) {
          state.wrong = true;
          state.row = first;
          picker.value = String(first);
        }
        box.replaceChildren();
        enable();
        save();
        if (correct) {
          const status = [state.assisted && 'с помощью', state.wrong && 'после исправления',
            state.familiar && 'есть знакомые строки'].filter(Boolean).join(', ');
          message.textContent = 'Верно. Все четыре промежутка выбраны правильно. ' +
            (status ? 'Результат (' + status + ').' : 'Самостоятельно с первой попытки.');
        }
      }
    };
  }

  function mountExercise(mode) {
    const check = mode === 'check';
    const panel = document.getElementById(mode + '-panel').querySelector('[data-exercise]');
    let state = check ? readCheckState() : readPractice();
    const notebook = new Map();
    function visit(variant) {
      // Preserve unfinished entries without retaining any text outside the answer format.
      const copy = { ...state, draft: /^\d{0,4}$/.test(state.draft) ? state.draft : '' };
      notebook.set(state.variant, copy);
      try { sessionStorage.setItem(practiceKey + '.' + state.variant, JSON.stringify(copy)); } catch { /* In memory. */ }
      const seen = [...new Set([...state.seen, ...createSet('practice', state.variant).rows.map(r => r.expression)])];
      const saved = notebook.get(variant) || readPractice(variant);
      state = saved ? { ...saved, familiar: true, seen } : freshPractice(variant, seen);
      save();
      draw(true);
    }
    function save() {
      if (!check) {
        try {
          const draft = /^\d{0,4}$/.test(state.draft) ? state.draft : '';
          sessionStorage.setItem(practiceKey, JSON.stringify({ ...state, draft }));
        } catch { /* The same work stays available in memory. */ }
        return;
      }
      if (check) {
        try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* In-memory fallback. */ }
      }
    }
    function draw(moveFocus = false) {
      const set = createSet(mode, state.variant);
      const rowList = set.rows.map((row, i) => '<li><b>' + LETTERS[i] + '.</b> ' + rowMath(row) + '</li>').join('');
      const options = set.choices.map((s, i) => '<li><b>' + (i + 1) + '.</b> ' + intervalText(s) + '</li>').join('');
      const hintControls = check ? '' : '<div class="hint-controls"><label>Помощь для строки <select data-hint-row>'
        + LETTERS.map((l, i) => '<option value="' + i + '">' + l + '</option>').join('')
        + '</select></label> <button type="button" data-hint>Подсказка</button></div>';
      panel.innerHTML = '<p tabindex="-1" data-variant>Вариант ' + (state.variant + 1) + ' из ' + VARIANTS
        + '. Каждому неравенству подбери один промежуток.</p>'
        + '<div class="match-columns"><div><h3>Неравенства</h3><ul class="match-rows">' + rowList
        + '</ul></div><div><h3>Промежутки</h3><ul class="match-options">' + options
        + '</ul></div></div><form><label class="answer-label">Четыре цифры по порядку А, Б, В, Г '
        + '<input type="text" name="answer" inputmode="numeric" autocomplete="off" maxlength="4"></label>'
        + '<div class="exercise-actions"><button type="submit">Проверить ответ</button>'
        + '<button type="button" data-next>Следующий вариант</button></div></form>' + hintControls
        + '<p class="exercise-feedback" data-feedback role="status" aria-live="polite"></p>';
      const input = panel.querySelector('[name=answer]'), submit = panel.querySelector('[type=submit]');
      const next = panel.querySelector('[data-next]'), message = panel.querySelector('[data-feedback]');
      input.value = state.draft;
      const practice = check ? null : rowPractice(panel, state, save, message, set);
      if (practice && state.familiar) panel.querySelector('[data-variant]').textContent += ' Есть знакомые строки.';
      function result() {
        const correct = state.draft === set.answer;
        if (check) {
          input.disabled = submit.disabled = true;
          next.disabled = state.variant === VARIANTS - 1;
          message.textContent = (correct ? 'Верно. Все четыре промежутка выбраны правильно.'
            : 'Ответ принят. В сопоставлении есть ошибка.')
            + (next.disabled ? ' Все варианты контроля в этой вкладке пройдены.' : ' Можно перейти к новому варианту.');
        } else {
          const i = [...state.draft].findIndex((digit, index) => digit !== set.answer[index]);
          practice.result(correct, i);
          if (!correct) message.textContent = 'Проверь строку ' + LETTERS[i] + '. ' + feedbackFor(set.rows[i], set.choices[Number(state.draft[i]) - 1]);
        }
      }
      if (check) {
        next.disabled = !state.submitted;
        if (state.submitted) result();
      } else if (state.notice === 'result') result();
      input.oninput = () => {
        if (state.submitted) return;
        state.draft = input.value;
        if (practice) practice.edit();
        if (!practice || state.notice !== 'trial') message.textContent = '';
        save();
      };
      panel.querySelector('form').onsubmit = e => {
        e.preventDefault();
        if (check && state.submitted) return;
        state.draft = input.value.trim();
        if (!validCode(state.draft)) {
          message.textContent = 'Введи четыре цифры от 1 до 4 без пробелов и повторов, по одной для каждой буквы.';
          return;
        }
        state.submitted = check;
        save();
        result();
        if (practice) message.scrollIntoView({ block: 'nearest' });
      };
      next.onclick = () => {
        if (check && (!state.submitted || state.variant === VARIANTS - 1)) return;
        if (practice) return visit((state.variant + 1) % VARIANTS);
        state = { variant: (state.variant + 1) % VARIANTS, draft: '', submitted: false };
        save();
        draw(true);
      };
      if (practice && state.seen.length) {
        const previous = document.createElement('button');
        previous.type = 'button';
        previous.dataset.previous = '';
        previous.textContent = 'Предыдущий вариант';
        previous.onclick = () => visit((state.variant + VARIANTS - 1) % VARIANTS);
        next.after(previous);
      }
      if (moveFocus) panel.querySelector('[data-variant]').focus();
    }
    draw();
  }

  if (typeof module === 'object' && module.exports) module.exports = { createSet, intervalText, modelAt, VARIANTS, followUp, explainRow };
  if (typeof document !== 'undefined') {
    mountModel();
    mountExercise('practice');
    mountExercise('check');
    for (const id of ['model-panel', 'practice-panel', 'check-panel']) document.getElementById(id).hidden = false;
  }
})();
