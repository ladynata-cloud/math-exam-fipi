// Written practice. A step owns its cell, so undo can replay the verified prefix
// without retaining an old answer, a carry, or a decimal separator.
(() => {
  'use strict';
  const examples = {
    'zero-mid': [[2418, 6], [3624, 12], [15105, 15], [2814, 7], [4832, 16], [2718, 9], [5418, 18]],
    'zero-end': [[2520, 7], [4500, 15], [1440, 8]],
    'trial-digit': [[1456, 16], [1216, 19], [2128, 28]],
    'decimal-tail': [[15, 4], [14, 8], [18, 8], [9, 8], [3, 25], [12, 5], [27, 12], [7, 4],
      [21, 6], [6, 25], [37, 8], [19, 4], [11, 20], [17, 5], [13, 8]],
    // Both values are multiplied by 10^n. Keep integer arithmetic all the way through.
    'decimal-shift': [[120, 4, 2], [150, 5, 2], [720, 18, 2], [144, 12, 1], [240, 8, 2],
      [84, 7, 1], [180, 6, 2], [520, 13, 2], [144, 6, 1], [450, 15, 2], [280, 7, 2],
      [360, 12, 1], [660, 11, 2], [165, 15, 1], [96, 8, 1]],
    'zero-multiplier': [[132, 203], [123, 204], [214, 302], [143, 205], [236, 104], [312, 206]],
    'zero-multiplicand': [[307, 48], [405, 37], [307, 46]],
    'row-shift': [[128, 235], [312, 124], [217, 342]]
  };
  const places = ['единиц', 'десятков', 'сотен', 'тысяч', 'десятков тысяч', 'сотен тысяч'];
  const decimal = (n, power) => String(power < 0 ? n * 10 ** -power : n / 10 ** power).replace('.', ',');
  const shifted = (a, b, power) => decimal(a, power) + ' : ' + decimal(b, power);
  const digits = n => [...String(n)].map(Number);
  // Variant 42 starts with the worked examples used in the diagnosis.
  const pick = (list, index) => list[((index - 42) % list.length + list.length) % list.length];

  function series(op, trap, mode, seed, count) {
    let state = seed;
    function random(min, max) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return min + Math.floor((max - min + 1) * state / 4294967296);
    }
    function fresh() {
      const integer = (divisor, quotient) => [divisor * quotient, divisor];
      switch (trap) {
        case 'zero-mid': return integer(random(6, 16), random(2, 7) * 100 + random(2, 9));
        case 'zero-end': return integer(random(6, 18), random(22, 89) * 10);
        case 'trial-digit': return integer(random(18, 38), random(3, 8) * 10 + random(6, 9));
        case 'zero-multiplier': return [random(122, 367), random(1, 3) * 100 + random(2, 6)];
        case 'zero-multiplicand': return [random(2, 6) * 100 + random(4, 9), random(2, 6) * 10 + random(4, 9)];
        case 'row-shift': return [random(122, 357), random(1, 2) * 100 + random(2, 4) * 10 + random(2, 5)];
        default: return op === 'div' ? integer(random(4, 9), random(1, 4) * 100 + random(1, 9) * 10 + random(2, 9))
          : [random(23, 86), random(1, 4) * 10 + random(2, 8)];
      }
    }
    const seen = new Set();
    return Array.from({length: count}, (_, i) => {
      const pool = examples[trap] || [];
      let args = i < pool.length ? pick(pool, seed + i) : fresh();
      while (seen.has(String(args))) args = fresh();
      seen.add(String(args));
      const audit = mode === 'audit' || (mode === 'mix' && i % 5 === 4);
      const plan = op === 'div' ? divide(...args) : multiply(...args);
      if (audit) plan.audit = auditCase(plan, trap, seed + i);
      return plan;
    });
  }

  function divide(a, b, shift = 0) {
    const steps = [], cells = [], top = digits(a);
    const quotient = String(Math.floor(a / b));
    const arc = top.length - quotient.length;
    const add = step => steps.push(step) - 1;
    if (shift) add({type: 'shift', answer: shift,
      prompt: 'Сдвинь обе запятые вправо, пока делитель впервые не станет целым.',
      hint: 'Сосчитай знаки после запятой в делителе ' + decimal(b, shift) + '. Столько же шагов нужно и делимому.'});
    if (a >= b) {
      add({type: 'arc', answer: arc, prompt: 'Нажми на последнюю цифру первого неполного делимого.',
        hint: 'Бери цифры числа ' + a + ' слева по одной. Остановись, как только число станет не меньше ' + b + '.'});
      add({type: 'dots', answer: quotient.length, prompt: 'Сколько точек поставить для целой части частного?',
        hint: 'Дуга даёт одну точку. Добавь по одной для каждой цифры справа от неё.'});
    }
    let row = 0, rem = 0;
    for (let col = arc; col < top.length || rem; col++) {
      if (col === top.length) add({type: 'comma', answer: ',',
        prompt: 'Целая часть закончилась. Какой знак отделит десятые в частном?',
        hint: 'Остаток ' + rem + ' ещё нужно разделить на ' + b + '. Отдели дробную часть перед первым дописанным нулём.'});
      const next = top[col] ?? 0;
      if (col > arc) {
        const extra = col >= top.length;
        const at = add({type: 'bring', answer: next, col, extra,
          prompt: extra ? 'Какую цифру дописать к остатку ' + rem + ', чтобы продолжить деление?' :
            'Снеси одну цифру. Нажми на неё в верхней строке.',
          hint: extra ? 'Переходим к следующему разряду. Умножь остаток ' + rem + ' на 10.' :
            'Слева уже использовано цифр — ' + col + '. Выбери следующую, даже если она меньше делителя.'});
        if (extra) cells.push({row: 0, col, digit: 0, at, extra});
        if (row) cells.push({row, col, digit: next, at, extra});
      }
      const part = col === arc ? Number(top.slice(0, arc + 1).join('')) : rem * 10 + next;
      const q = Math.floor(part / b);
      add({type: 'q', answer: q, part, col, row,
        prompt: part < b ? 'Число ' + part + ' меньше ' + b + '. Какую цифру запишешь в частном?' :
          'Сколько раз ' + b + ' помещается в ' + part + '?',
        hint: part < b ? 'В этом разряде нет ни одной полной группы по ' + b + '. Разряд нельзя пропустить.' :
          'Умножь пробную цифру на ' + b + '. Произведение должно быть не больше ' + part + ', а остаток меньше ' + b + '.'});
      rem = part - q * b;
      if (!q) continue;
      for (const [type, value, expression] of [['product', q * b, q + ' · ' + b], ['remainder', rem, part + ' − ' + q * b]]) {
        row++;
        const line = digits(value);
        line.forEach((digit, i) => {
          const place = places[line.length - i - 1];
          const at = add({type, answer: digit, expression, place, row, col,
            prompt: expression + '. Запиши цифру ' + place + (type === 'product' ? ' произведения.' : ' остатка.'),
            hint: type === 'product' ? 'Вычисли ' + expression + ' и пиши слева направо. Сейчас нужен разряд ' + place + '.' :
              'Вычти ' + q * b + ' из ' + part + '. Проверь, что получилось меньше ' + b + '. Нужна цифра ' + place + '.'});
          cells.push({row, col: col - line.length + 1 + i, digit, at, minus: type === 'product' && !i,
            bar: type === 'product', faded: !value && col < top.length - 1});
        });
      }
    }
    return {a, b, shift, top, arc, cells, steps, label: shifted(a, b, shift), result: decimal(a / b, 0)};
  }

  function multiply(a, b) {
    const top = digits(a), bottom = digits(b), width = digits(a * b).length;
    const steps = [], rows = [];
    function write(type, position, value, expression, carry, last, meta) {
      const col = width - 1 - position;
      steps.push({type, answer: value % 10, col, expression, carry, ...meta,
        prompt: expression + '. Запиши последнюю цифру.',
        hint: (carry ? 'Учти ' + carry + ' в уме. ' : '') + 'Вычисли ' + expression + ' и оставь в клетке только единицы.'});
      const tens = Math.floor(value / 10);
      if (tens) steps.push({type: last ? 'leading' : 'carry', answer: tens, col: col - 1, ...meta,
        prompt: (last ? 'Запиши слева цифру десятков' : 'Сколько десятков оставишь в уме') + ' после ' + expression + '?',
        hint: 'Единицы (' + value % 10 + ') уже записаны. Сосчитай полные десятки в результате ' + expression + '.'});
      return tens;
    }
    for (let shift = 0; shift < bottom.length; shift++) {
      const factor = bottom[bottom.length - 1 - shift];
      if (!factor) continue;
      const row = rows.length;
      rows.push({shift, factor, value: a * factor});
      if (shift) steps.push({type: 'place', answer: shift, row, shift,
        prompt: 'Умножаем на цифру ' + factor + ' числа ' + b + '. Выбери первую клетку новой строки.',
        hint: 'Найди разряд выделенной цифры в ' + b + '. Начни прямо под ней. Ноль тоже занимает клетку.'});
      let carry = 0;
      for (let pos = 0; pos < top.length; pos++) {
        const digit = top[top.length - 1 - pos];
        const expression = digit + ' · ' + factor + (carry ? ' + ' + carry : '');
        carry = write('partial', pos + shift, digit * factor + carry, expression, carry, pos === top.length - 1, {row, shift, pos});
      }
    }
    let carry = 0;
    for (let pos = 0; pos < width; pos++) {
      const terms = rows.map(({value, shift}) => Math.floor(value * 10 ** shift / 10 ** pos) % 10);
      const expression = terms.join(' + ') + (carry ? ' + ' + carry : '');
      carry = write('sum', pos, terms.reduce((x, y) => x + y, carry), expression, carry, false, {row: rows.length});
    }
    return {a, b, top, bottom, width, rows, steps, label: a + ' · ' + b, result: String(a * b)};
  }

  // Recompute dependent rows after introducing one typical mistake.
  function auditCase(plan, trap, index) {
    const {a, b, rows, result, steps, arc, top, shift} = plan;
    let target, question, hint, reasons, fix;
    const sheet = {};
    if (rows) {
      const [first, second] = rows;
      sheet.rows = rows.map(row => ({...row}));
      if (trap === 'zero-multiplicand') {
        const carry = Math.floor(a % 10 * first.factor / 10);
        sheet.rows[0].value -= carry * 10;
        target = 'p0-1';
        question = 'Нажми на первую неверную цифру в неполных произведениях.';
        hint = 'Начни справа. Сколько десятков в произведении ' + a % 10 + ' · ' + first.factor + '? Куда их прибавить?';
        reasons = ['Забыли число в уме', 'Сдвинули вторую строку слишком далеко', 'Прибавили лишнюю единицу'];
        fix = 'После ' + a % 10 + ' · ' + first.factor + ' осталось в уме ' + carry + '. В десятках получаем 0 · ' + first.factor + ' + ' + carry + '.';
      } else {
        sheet.rows[1].shift--;
        target = 'p1-' + sheet.rows[1].shift;
        question = 'Нажми на крайнюю правую цифру строки, которая начата не в том разряде.';
        hint = 'Сравни положение каждой нижней цифры числа ' + b + ' с началом её строки.';
        reasons = ['Слишком маленький сдвиг строки', 'Неверное умножение на ' + first.factor, 'Слишком большой сдвиг строки'];
        fix = 'Цифра ' + second.factor + ' стоит в разряде ' + places[second.shift] + '. Под ней должна стоять последняя цифра числа ' + second.value + '.';
      }
      sheet.sum = sheet.rows.reduce((s, row) => s + row.value * 10 ** row.shift, 0);
    } else {
      let pos;
      question = 'Нажми на первую цифру частного, перед которой забыли поставить знак или цифру.';
      if (trap === 'zero-mid') {
        pos = result.indexOf('0');
        sheet.quotient = result.replace(/0+/g, '');
        const zeros = steps.filter(s => s.type === 'q' && !s.answer).map(s => s.part);
        question = 'Нажми на цифру частного, перед которой пропустили разряд.';
        hint = 'Сравни число цифр частного с числом точек после выбора первой дуги. Проверь первое число, которое снесли.';
        reasons = [zeros.length === 1 ? 'Пропустили ноль в частном' : 'Пропустили два нуля в частном',
          'Слишком маленькое первое произведение', 'Перепутали делитель и делимое'];
        fix = 'После сноса получили ' + zeros.join(', затем ') + '. Каждый раз число меньше ' + b + ', поэтому перед следующим сносом пишем ноль.';
      } else if (trap === 'zero-end') {
        pos = result.length - 1;
        sheet.quotient = result.slice(0, -1) + '1';
        question = 'Какая цифра частного не подходит? Нажми на неё.';
        hint = 'Проверь последнюю цифру. Сколько полных групп по ' + b + ' останется при делении нуля?';
        reasons = ['Неверно разделили ноль', 'Потеряли запятую', 'Ошиблись в первом вычитании'];
        fix = 'После сноса последнего нуля делим 0 на ' + b + '. В единицах пишем 0.';
      } else if (trap === 'decimal-tail') {
        pos = result.indexOf(',');
        sheet.quotient = result.replace(',', '');
        hint = 'Найди момент, когда кончились цифры числа ' + a + ' и пришлось приписать ноль.';
        reasons = ['Пропустили запятую', 'Приписали лишний ноль', 'Снесли не ту цифру'];
        fix = 'Перед первой цифрой дробной части нужна запятая.';
      } else if (trap === 'decimal-shift') {
        pos = result.length - 1;
        sheet.quotient = result.slice(0, -1) + ',' + result.at(-1);
        question = 'Проверь запись частного. Нажми на лишний знак.';
        hint = 'Умножь оба исходных числа на ' + 10 ** shift + '. Все цифры числа ' + a + ' стоят до запятой.';
        reasons = ['Поставили лишнюю запятую', 'Потеряли ноль в делителе', 'Не сдвинули запятую в делимом'];
        fix = 'Оба числа умножили на ' + 10 ** shift + '. Деление ' + a + ' на ' + b + ' даёт целое число.';
      } else {
        const part = Number(top.slice(0, arc + 1).join(''));
        const trial = Number(result[0]) - 1;
        const rem = part - trial * b;
        pos = 0;
        sheet.quotient = String(trial);
        sheet.trial = [trial * b, rem];
        question = 'Решение прервалось. Нажми на неверную цифру в частном.';
        hint = 'Сравни остаток ' + rem + ' с делителем ' + b + '.';
        reasons = ['Взяли слишком маленькую цифру', 'Взяли слишком большую цифру', 'Неверно вычли произведение'];
        fix = 'Остаток ' + rem + ' не меньше ' + b + '. Увеличиваем первую цифру частного.';
      }
      target = 'q' + pos;
    }
    const answer = index % reasons.length;
    reasons.splice(answer, 0, reasons.shift());
    return {sheet, target, question, hint, reasons, answer, fix};
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = {series};
    return;
  }

  const $ = id => document.getElementById(id);
  const op = document.body.dataset.operation;
  const params = new URLSearchParams(location.search);
  for (const key of ['trap', 'mode']) {
    if (Array.from($(key).options).some(option => option.value === params.get(key))) $(key).value = params.get(key);
  }
  const count = /^\d+$/.test(params.get('count')) ? Math.max(1, Math.min(15, Number(params.get('count')))) : 5;
  const seed = /^\d{1,10}$/.test(params.get('seed')) ? Number(params.get('seed')) >>> 0 : Math.floor(Math.random() * 1e9);
  const back = Likbez.back();
  $('back').href = back.url;
  $('back').textContent = back.label;
  const stage = $('stage'), controls = $('controls'), keys = $('keys');
  let tasks, index, cursor, failed, mistakes, found, distance;
  const task = () => tasks[index];

  function message(text, tone = '') {
    $('message').textContent = text;
    $('message').parentElement.dataset.tone = tone;
  }

  function cell(digit, classes = '', action = null, label = '') {
    const classesHTML = 'class="cell ' + classes + '"';
    if (action !== null) {
      return '<button ' + classesHTML + ' data-answer="' + action + '" aria-label="' + label + '">' + digit + '</button>';
    }
    return '<span ' + classesHTML + '>' + digit + '</span>';
  }

  function divisionSheet(plan, step, audit) {
    const {top, arc, cells, steps, b, a} = plan;
    const initial = step?.type === 'arc';
    const arcShown = !initial && a >= b;
    const length = top.length;
    const board = [];
    const put = (row, col, html) => {
      board[row] ||= [];
      board[row][col] = html;
    };
    top.forEach((d, col) => {
      const bring = step?.type === 'bring' && !step.extra;
      const target = bring && col === step.col;
      const classes = (arcShown && col <= arc ? 'arc ' + (col === 0 ? 'start ' : '') + (col === arc ? 'end' : '') : '') + (target ? ' source' : '');
      put(0, col, cell(d, classes, initial || bring ? col : null, d + ', цифра ' + (col + 1) + ' слева'));
    });
    if (audit?.sheet.trial) {
      audit.sheet.trial.forEach((number, i) => {
        const line = digits(number);
        line.forEach((digit, j) => put(i + 1, arc - line.length + 1 + j, cell(digit, i ? '' : 'bar' + (!j ? ' minus' : ''))));
      });
    } else {
      for (const c of cells) {
        if (c.at > cursor) continue;
        const active = c.at === cursor;
        const style = [c.bar && 'bar', c.minus && 'minus', c.extra && 'extra', c.faded && !active && 'faded', active && 'active'].filter(Boolean);
        put(c.row, c.col, cell(active ? '' : c.digit, style.join(' ')));
      }
    }
    const extra = board[0].length > length;
    const left = board.map((line, row) => {
      if (!row && extra) line[length - 1] = '<span class="separator">' + line[length - 1] + '</span>';
      return '<div class="line">' + Array.from(line, c => c || cell('')).join('') + '</div>';
    }).join('');
    let right = '';
    if (audit) {
      right = [...audit.sheet.quotient].map((d, i) => cell(d, found && 'q' + i === audit.target ? 'marked' : '',
        found ? null : 'q' + i, 'Частное, позиция ' + (i + 1) + ', ' + d)).join('');
    } else if (!initial && step?.type !== 'dots') {
      steps.forEach((s, i) => {
        if (s.type !== 'q' && s.type !== 'comma') return;
        if (i > cursor && (s.type === 'comma' || s.col >= length)) return;
        right += cell(i < cursor ? s.answer : '·', i === cursor ? 'active' : 'q-slot');
      });
    }
    return '<div class="division"><div>' + left + '</div><div class="right"><div class="divisor">' + b + '</div><div class="line">' + right + '</div></div></div>';
  }

  function multiplicationSheet(plan, step, audit) {
    const {top, bottom, width, steps} = plan;
    const rows = audit?.sheet.rows || plan.rows;
    const line = (cls, draw) => '<div class="line ' + cls + '">' + Array.from({length: width}, (_, i) => draw(i, width - 1 - i)).join('') + '</div>';
    const pocket = step?.type === 'carry' ? step.col + (step.shift || 0) : -1;
    const carry = step?.carry ? step.col + (step.shift || 0) : -1;
    const operands = line('pockets', col => cell(carry === col ? step.carry : '', 'pocket ' + (col === pocket ? 'active' : col === carry ? 'source' : ''))) +
      line('', (_, pos) => cell(top.at(-1 - pos) ?? '', step?.pos === pos ? 'source' : '')) +
      line('times bar', (_, pos) => cell(bottom.at(-1 - pos) ?? '', step?.shift === pos ? 'source' : ''));
    const values = rows.concat({shift: 0, value: audit?.sheet.sum}).map((row, i) => {
      const cls = i === rows.length - 1 ? 'plus bar' : i === rows.length ? 'sum' : '';
      return line(cls, (col, pos) => {
        if (audit) {
          const d = pos < row.shift ? '' : String(row.value).at(-1 - pos + row.shift) ?? '';
          const key = 'p' + i + '-' + pos;
          return cell(d, found && key === audit.target ? 'marked' : '', !d || found || i === rows.length ? null : key,
            'Строка ' + (i + 1) + ', разряд ' + places[pos] + ', ' + d);
        }
        if (step?.type === 'place' && step.row === i && pos < bottom.length) return cell('·', '', pos, 'Под разрядом ' + places[pos]);
        const j = steps.findIndex(s => s.row === i && s.col === col && s.type !== 'carry');
        return cell(j >= 0 && j < cursor ? steps[j].answer : '', j === cursor ? 'active' : step?.type === 'sum' && step.col === col && i < rows.length && j >= 0 ? 'source' : '');
      });
    }).join('');
    return '<div class="multiplication">' + operands + values + '</div>';
  }

  function feedback(plan, step, input) {
    const {a, b, top, shift} = plan;
    const n = Number(input);
    if (step.type === 'shift') {
      return n < shift ? 'Делитель ' + decimal(b, shift - n) + ' пока дробный. Сдвинь обе запятые ещё на один знак.' :
        'Частное не изменилось, но делитель стал целым раньше. Вернись на один шаг влево.';
    }
    if (step.type === 'arc') {
      const prefix = top.slice(0, n + 1).join('');
      return n < step.answer ? prefix + ' меньше ' + b + '. Возьми ещё одну цифру справа.' :
        'В числе ' + prefix + ' захватили лишнее. Убери справа цифру и сравни начало с ' + b + '.';
    }
    if (step.type === 'place') return 'Ты выбрал разряд ' + places[n] + '. Посмотри, под каким разрядом ' + b + ' стоит выделенная цифра.';
    if (step.type === 'dots') return 'Получилось ' + input + '. Проверь ещё раз. ' + step.hint;
    if (step.type === 'comma') return 'Цифры числа ' + a + ' кончились. Перед десятыми отдели дробную часть от целой.';
    if (input === ',') return 'Сейчас нужна цифра. ' + step.prompt;
    if (step.type === 'q') {
      const rem = step.part - n * b;
      return rem < 0 ? n + ' · ' + b + ' = ' + n * b + ', это больше ' + step.part + '. Уменьши цифру.' :
        'При цифре ' + n + ' остаток ' + rem + ' не меньше ' + b + '. Увеличь цифру частного.';
    }
    if (step.carry && (Number(step.answer) + 10 - step.carry) % 10 === n) {
      return 'Так получится без числа в уме. Прибавь ' + step.carry + ' и запиши последнюю цифру.';
    }
    return 'Проверь цифру ' + input + '. ' + step.hint;
  }

  const choice = (key, text) => '<button data-answer="' + key + '">' + text + '</button>';
  const trap = $('trap').value;
  const mode = $('mode').value;
  const skill = op === 'mul' ? 'col_mult' : ({
    'zero-mid': 'long_div_zero', 'zero-end': 'long_div_zero', 'decimal-tail': 'div_dec_tail',
    'decimal-shift': 'dec_shift', 'trial-digit': 'long_div_trial', base: 'long_div_trial'
  })[trap];
  const sheet = op === 'div' ? divisionSheet : multiplicationSheet;
  const currentStep = () => task().steps[cursor];
  let finished, saved;

  function load() {
    const plan = task();
    failed = found = finished = false;
    cursor = plan.audit ? plan.steps.length : 0;
    distance = 0;
    $('progress').textContent = 'Пример ' + (index + 1) + ' из ' + count;
    $('expression').textContent = plan.label;
    $('hint').hidden = false;
    draw();
  }

  function draw() {
    const plan = task(), step = currentStep();
    const audit = finished ? null : plan.audit;
    keys.hidden = true;
    controls.replaceChildren();
    if (step?.type === 'shift') {
      message(step.prompt);
      stage.innerHTML = '<div class="shift"><output></output><label>Умножаем оба числа на <b id="factor"></b>' +
        '<input type="range" aria-label="Сдвиг вправо" min="0" max="3" value="' + distance + '"></label>' +
        '<div><button id="left">← Влево</button><button id="right">Вправо →</button></div></div>';
      const range = stage.querySelector('input');
      function setDistance(value) {
        distance = value;
        range.value = value;
        stage.querySelector('output').textContent = shifted(plan.a, plan.b, plan.shift - distance);
        $('factor').textContent = 10 ** distance;
        $('left').disabled = !distance;
        $('right').disabled = distance === 3;
        message(step.prompt);
      }
      setDistance(distance);
      range.oninput = () => setDistance(range.valueAsNumber);
      $('left').onclick = () => setDistance(distance - 1);
      $('right').onclick = () => setDistance(distance + 1);
      controls.innerHTML = '<button class="primary" id="confirm">Перейти к делению →</button>';
      $('confirm').onclick = () => submit(distance);
      return;
    }

    stage.innerHTML = sheet(plan, step, audit);
    if (audit) {
      message(found ? 'Почему здесь ошибка?' : audit.question);
      if (found) controls.innerHTML = audit.reasons.map((reason, i) => choice(i, reason)).join('');
      return;
    }
    if (finished) {
      message((plan.audit ? plan.audit.fix + ' ' : 'Верно! ') + plan.label + ' = ' + plan.result, 'ok');
      controls.innerHTML = '<button id="next" class="primary">' + (index + 1 === count ? 'Итоги серии' : 'Следующий пример →') + '</button>';
      $('next').onclick = () => { if (++index === count) summary(); else load(); };
      return;
    }
    message(step.prompt);
    $('undo').disabled = cursor === 0;
    if (step.type === 'dots') {
      controls.innerHTML = [1, 2, 3, 4].map(n => choice(n, '•'.repeat(n))).join('');
      [...controls.children].forEach((el, i) => el.setAttribute('aria-label', (i + 1) + (i ? ' точки' : ' точка')));
    } else if (!['arc', 'place'].includes(step.type)) {
      keys.hidden = false;
    }
    if (keys.hidden && cursor) {
      const button = document.createElement('button');
      button.setAttribute('aria-label', 'Вернуться на шаг');
      button.textContent = '⌫';
      button.onclick = undo;
      controls.append(button);
    }
  }

  function complete() {
    finished = true;
    $('hint').hidden = true;
    if (failed) mistakes.push(task().label);
    if (index + 1 === count) saved = Likbez.save(skill, trap, count - mistakes.length, count, mistakes);
    draw();
  }

  function summary() {
    $('progress').textContent = 'Серия завершена';
    $('expression').textContent = '';
    message('Без ошибок и подсказок — ' + (count - mistakes.length) + ' из ' + count + '.', 'ok');
    const note = saved ? 'Результат сохранён в этом браузере.' : 'Браузер не сохранил результат.';
    stage.innerHTML = '<div class="summary"><p>' + note + '</p>' +
      (mistakes.length ? '<p>Ещё раз проверь ' + mistakes.join(', ') + '.</p>' : '') + '<a class="primary"></a></div>';
    const anchor = stage.querySelector('a');
    anchor.textContent = back.label;
    anchor.href = back.url;
    controls.innerHTML = '<button id="again">Новая серия</button>';
    if (back.url !== Likbez.hub()) {
      const hub = document.createElement('a');
      hub.href = Likbez.hub();
      hub.textContent = 'База счёта';
      controls.append(hub);
    }
    $('again').onclick = () => restart((seed + 1) >>> 0);
  }

  function warn(text) {
    failed = true;
    message(text, 'warn');
  }

  function submit(input, onGrid = false) {
    if (finished) return;
    const plan = task(), audit = plan.audit;
    if (audit) {
      if (!found) {
        if (input !== audit.target) return warn('Проверь выбранное место. ' + audit.hint);
        found = true;
        draw();
      } else if (Number(input) !== audit.answer) warn('Проверь причину. ' + audit.hint);
      else complete();
      return;
    }
    const step = currentStep();
    if (onGrid && step.type === 'bring') {
      if (Number(input) !== step.col) return warn(step.hint);
      input = plan.top[step.col];
    }
    if (String(input) !== String(step.answer)) return warn(feedback(plan, step, input));
    if (++cursor === plan.steps.length) complete();
    else draw();
  }

  function undo() {
    if (finished || task().audit || !cursor) return;
    cursor--;
    draw();
  }

  function restart(nextSeed) {
    const url = new URL(location.href);
    for (const key of ['trap', 'mode']) url.searchParams.set(key, $(key).value);
    url.searchParams.set('seed', nextSeed);
    location.replace(url);
  }
  $('trap').onchange = $('mode').onchange = () => restart(seed);
  $('hint').onclick = () => warn(task().audit?.hint || currentStep().hint);
  $('share').onclick = () => Likbez.share(seed);
  $('board').onclick = () => {
    const on = document.body.classList.toggle('board');
    $('board').setAttribute('aria-pressed', on);
    $('board').textContent = on ? 'Обычный вид' : 'На доску';
  };
  keys.innerHTML = [1,2,3,4,5,'back',6,7,8,9,0,...(op === 'div' ? [','] : [])].map(k => {
    if (k === 'back') return '<button id="undo" aria-label="Вернуться на шаг">⌫</button>';
    return choice(k, k);
  }).join('');
  $('undo').onclick = undo;
  for (const zone of [stage, controls, keys]) {
    zone.addEventListener('click', event => {
      const el = event.target.closest('[data-answer]');
      if (el) submit(el.dataset.answer, zone === stage);
    });
  }
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.repeat || document.querySelector('dialog[open]') ||
        event.target.matches?.('select,input') || finished || task().audit) return;
    const key = event.key;
    if (key === 'Backspace') { event.preventDefault(); undo(); return; }
    const step = currentStep();
    if (step.type === 'shift') return;
    if (/^[0-9]$/.test(key)) {
      if (['place', 'arc'].includes(step.type)) return;
      submit(key);
    } else if (op === 'div' && !keys.hidden && [',', '.'].includes(key)) submit(',');
  });

  if (params.get('board') === '1') $('board').click();
  tasks = series(op, trap, mode, seed, count);
  index = 0;
  mistakes = [];
  load();
})();
