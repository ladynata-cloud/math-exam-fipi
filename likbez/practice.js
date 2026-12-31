(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const topic = document.body.dataset.topic;
  const query = new URLSearchParams(location.search);
  const seed = /^-?\d{1,10}$/.test(query.get('seed')) ? Number(query.get('seed')) : Math.floor(Math.random() * 1e9);
  let state = seed;
  function random() {
    let t = state += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const int = (min, max) => min + Math.floor((max - min + 1) * random());
  function shuffled(values) {
    const copy = values.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = int(0, i);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function selectParam(id, param) {
    const select = $(id);
    if (!select) return null;
    const value = query.get(param);
    if (Array.from(select.options).some(opt => opt.value === value)) select.value = value;
    select.onchange = () => {
      const url = new URL(location.href);
      url.searchParams.set(param, select.value);
      url.searchParams.set('seed', seed);
      location.replace(url);
    };
    return select.value;
  }
  if (query.get('trap') === 'same-sign') query.set('trap', 'minus-minus');
  const trap = selectParam('preset', 'trap') || 'heavy-nodes';
  const mode = selectParam('mode', 'mode');
  const scaffold = query.get('scaffold');
  const defaultCount = mode === 'blind' ? 6 : mode === 'pairs' ? 4 : 5;
  const count = /^\d+$/.test(query.get('count')) ? Math.max(1, Math.min(16, Number(query.get('count')))) : defaultCount;
  const fmt = value => String(value).replace('-', '−');
  const frac = (n, d) => '<span class="frac"><span>' + n + '</span><span>' + d + '</span></span>';
  const field = value => '<span class="field">' + (value || '?') + '</span>';

  // A step's drawing only includes values the pupil has already supplied.
  function numberStep(question, answer, draw, hint) {
    return { question, answer, draw, hint };
  }

  function arrows(start, shift) {
    const end = start + shift;
    const x = n => 150 + n * (123 / Math.max(Math.abs(start), Math.abs(end), 4));
    const segment = (from, to, y, color) => {
      const tip = x(to);
      const base = tip - Math.sign(to - from) * 6;
      return `<path d="M${x(from)} ${y} H${tip}" fill="none" stroke="${color}" stroke-width="2.5"/>
        <path d="M${tip} ${y} l${base-tip} -4 v8 Z" fill="${color}"/>`;
    };
    return `<svg viewBox="0 0 300 56" class="line" aria-hidden="true">
      <path d="M8 36 H292 M150 32 V40 M${x(start)} 32 V40" stroke="currentColor"/>
      <path d="M${x(start)} 12 V36 M${x(end)} 12 V36" stroke="currentColor" stroke-dasharray="2 3"/>
      ${segment(0,start,25,'#116353')}${segment(start,end,12,'#ab4610')}
      <g text-anchor="middle" fill="currentColor" font-size="13"><text x="150" y="53">0</text>
      <text x="${x(start)}" y="53">${fmt(start)}</text></g></svg>`;
  }
  function signsPair(code, demo) {
    const withBrackets = ['brackets','plus-minus'].includes(trap);
    const skill = [5,6,9].includes(code) ? 'neg_powers' : withBrackets || [2,3].includes(code) ? 'neg_brackets' : 'neg_shift';
    const preset = {neg_powers:'powers', neg_brackets:'brackets', neg_shift:'minus-minus'}[skill];
    function signed(expr, answer, magnitude, tip, graphic, rule) {
      const expected = answer < 0 ? '−' : answer > 0 ? '+' : '0';
      const sign = {
        question: 'Какой знак у результата?',
        choices: ['+', '−', '0'], answer: expected, draw: () => expr + ' = ' + field(),
        hint: () => tip + graphic
      };
      const steps = [sign];
      if (answer) {
        if (rule && scaffold !== 'off') {
          steps.push({
            question:'Что сделать с модулями?', rule:true,
            choices:['Сложить', 'Из большего вычесть меньший'], answer:rule === 'sum' ? 'Сложить' : 'Из большего вычесть меньший',
            draw: () => expr + ' = ' + field(expected + '…'),
            hint: () => (rule === 'sum'
              ? 'Оба движения направлены влево. Как найти длину всего пути?'
              : 'Стрелки направлены в разные стороны. Как найти разницу их длин?') + graphic
          });
        }
        steps.push(numberStep('Введи модуль результата без знака.', Math.abs(answer),
          input => expr + ' = ' + field(expected + (input || '…')),
          value => {
            if ((code === 5 || code === 6) && value === a*(code === 5 ? 2 : 3))
              return 'Показатель степени говорит, сколько раз взять основание множителем. Вычисли ' + magnitude + '.';
            if (rule === 'sum' && code === 1 && value === Math.abs(a-b))
              return 'Так получается разность. Отрицательные слагаемые направлены в одну сторону. Сложи ' + magnitude + '.';
            return (value == null ? '' : 'Знак выбран верно. ') + 'Для модуля вычисли ' + magnitude + '.';
          }));
      }
      return {skill,preset,expr,steps,final:expr + ' = ' + fmt(answer)};
    }
    function sum(expr, start, shift, tip, magnitude) {
      const a = Math.abs(start), b = Math.abs(shift);
      const same = Math.sign(start) === Math.sign(shift);
      return signed(expr, start + shift, magnitude || (same ? a + ' + ' + b : Math.max(a,b) + ' − ' + Math.min(a,b)),
        tip, arrows(start, shift), same ? 'sum' : 'diff');
    }
    function product(expr, answer, magnitude, tip, negatives) {
      const graphic = '<span class="signs">' + '<span>(−) · (−)</span>'.repeat(Math.floor(negatives / 2))
        + (negatives % 2 ? '<span>(−)</span>' : '') + '</span>';
      return signed(expr, answer, magnitude, tip, graphic);
    }
    const n = (sample,min,max) => demo ? sample : int(min,max);
    let a,b,c;
    switch (code) {
      case 1:
        a = n(8,4,9); b = n(5,3,8);
        return [
          sum(`−${a} − ${b}`, -a, -b, `Здесь вычитание. От −${a} пройди ещё ${b} единиц влево. С какой стороны от нуля окажешься?`),
          product(`(−${a}) · (−${b})`, a*b, `${a} · ${b}`, 'Здесь умножение. Соедини два минуса в пару. Остался ли минус без пары?', 2)
        ];
      case 2:
        b = n(5,3,8); a = b + n(7,3,8);
        return [
          sum(`${a} + (−${b})`, a, -b, `Прибавить −${b} значит сдвинуться от ${a} на ${b} единиц влево. Пересечёшь ли ноль?`),
          product(`${a} · (−${b})`, -a*b, `${a} · ${b}`, `Посмотри на множитель −${b}. Есть ли ещё один минус в произведении?`, 1)
        ];
      case 3:
        a = n(6,3,8); b = a + n(4,2,7);
        return [
          sum(`−${a} − (−${b})`, -a,b, `Вычитаешь отрицательное число. Замени −(−${b}) на +${b} и пройди от −${a} вправо.`),
          sum(`−${a} + (−${b})`, -a,-b, `Перед скобкой плюс. От −${a} пройди влево на ${b} единиц.`)
        ];
      case 4:
        a = n(7,4,9); b = a + n(8,4,9);
        return [
          sum(withBrackets ? `${a} + (−${b})` : `${a} − ${b}`, a,-b, `От ${a} пройди ${b} единиц влево. Пересечёшь ли ноль?`),
          sum(withBrackets ? `−${a} − (−${b})` : `−${a} + ${b}`, -a,b, `От −${a} пройди ${b} единиц вправо. Пересечёшь ли ноль?`)
        ];
      case 5:
        a = n(4,3,9);
        return [
          product(`(−${a})<sup>2</sup>`, a*a, `${a} · ${a}`, `Минус внутри скобок. Запиши квадрат как (−${a}) · (−${a}). Есть ли минус без пары?`, 2),
          product(`−${a}<sup>2</sup>`, -a*a, `${a} · ${a}`, `Скобок нет. Запиши выражение как −(${a} · ${a}). Какой знак остался снаружи?`, 1)
        ];
      case 6:
        a = n(2,2,4);
        return [
          product(`(−${a})<sup>3</sup>`, -(a**3), `${a} · ${a} · ${a}`, `Запиши −${a} множителем три раза. Сколько минусов останется без пары?`, 3),
          product(`−(−${a})<sup>3</sup>`, a**3, `${a} · ${a} · ${a}`, `Разверни куб в три множителя −${a}. Учти ещё минус перед скобкой.`, 4)
        ];
      case 7:
        a = n(9,5,14);
        return [
          sum(`−${a} + ${a}`, -a,a, `От −${a} пройди ${a} единиц вправо. Где закончится путь?`),
          sum(`−${a} − ${a}`, -a,-a, `От −${a} пройди ещё ${a} единиц влево. Ты удаляешься от нуля или приближаешься к нему?`)
        ];
      case 8:
        a = n(2,2,4); b = n(3,2,4); c = n(5,2,5);
        return [
          product(`(−${a}) · (−${b}) · (−${c})`, -a*b*c, `${a} · ${b} · ${c}`, 'Два минуса образуют пару. Какой знак у третьего множителя?', 3),
          sum(`−${a} − ${b} − ${c}`, -a-b,-c, `Начни с −${a} и сделай два движения влево на ${b} и на ${c}. Где ты относительно нуля?`, `${a} + ${b} + ${c}`)
        ];
      case 9:
        a = n(2,2,4); b = n(3,2,4);
        return [
          product(`−${b} · (−${a})<sup>2</sup>`, -b*a*a, `${b} · ${a} · ${a}`, `В квадрат возводится −${a}. Проверь, относится ли степень к множителю −${b}.`, 3),
          product(`(−${b} · ${a})<sup>2</sup>`, (a*b)**2, `(${b} · ${a}) · (${b} · ${a})`, 'В квадрат возводится всё произведение. Запиши скобку дважды и найди пару минусов.', 2)
        ];
    }
  }

  function signsRounds() {
    const pool = {
      'minus-minus':[1,7,8], brackets:[3,2,4], 'plus-minus':[2,4,3], powers:[5,6,9],
      'sub-order':[4], 'zero-trap':[7], 'chain-three':[8], 'powers-even':[5], 'powers-odd':[6],
      mix:[1,2,3,4,5,6,7,8]
    }[trap];
    const rounds = [];
    for (let pass = 0; rounds.length < count; pass++) {
      const pairs = pool.map(code => signsPair(code, pass === 0 && seed === 42));
      rounds.push(...(mode === 'blind' ? shuffled(pairs.flat()).map(task => [task]) : pairs));
    }
    return rounds.slice(0, count);
  }

  function rectangle(a,b) {
    const w = 12 * b, h = 12 * a;
    return `<svg viewBox="0 0 ${w} ${h}" class="rectangle" aria-hidden="true">
      <defs><pattern id="grid" width="12" height="12" patternUnits="userSpaceOnUse">
      <path d="M0 12 V0 H12" fill="none" stroke="#fff" stroke-width="2.5"/></pattern></defs>
      <rect width="60" height="${h}" fill="#197563"/><rect x="60" width="${w-60}" height="${h}" fill="#ca6729"/>
      <rect width="${w}" height="${h}" fill="url(#grid)"/></svg>`;
  }
  function tableTask(a, b, kind) {
    const p = a*b;
    const slots = [`${a} · ${b} = ?`, `${p} : ${a} = ?`, `${b} · ? = ${p}`];
    const answers = [p,b,a];
    const kinds = kind == null ? [0,1,2] : [kind];
    const steps = kinds.map(k => numberStep(
      ['Найди произведение.', 'Найди частное.', 'Найди пропущенный множитель.'][k],
      answers[k], value => slots[k].replace('?', field(value)),
      value => {
        if (k === 0) {
          const neighbour = value === p-a || value === p+a;
          const lead = neighbour ? `${value} получается при умножении ${a} на ${value/a}. ` : '';
          return lead + `Раздели прямоугольник на две части. Сложи ${a} · 5 и ${a} · ${b-5}.` + rectangle(a,b);
        }
        const factor = k === 1 ? a : b;
        if (value == null) return `На какое число нужно умножить ${factor}, чтобы получить ${p}?`;
        return `${factor} · ${value} = ${factor*value}. Это ${factor*value > p ? 'больше' : 'меньше'} ${p}. Попробуй множитель ${factor*value > p ? 'поменьше' : 'побольше'}.`;
      }
    ));
    const final = kinds.map(k => slots[k].replace('?', answers[k])).join('<br>');
    return {skill:'mult_table', preset:'heavy-nodes', expr:slots[kinds[0]], steps, final};
  }
  function tableRounds() {
    const pool = [[7,8],[6,7],[6,8],[7,9],[8,9],[6,9],[6,6],[7,7],[8,8],[9,9],[4,7],[4,8],[4,9],[3,8],[3,9]];
    const rounds = [];
    while (rounds.length < count) {
      const nodes = seed === 42 && !rounds.length ? pool : shuffled(pool);
      for (const [a,b] of nodes) {
        rounds.push([tableTask(a,b,mode === 'blind' ? int(0,2) : null)]);
      }
    }
    return rounds.slice(0,count);
  }

  function gcd(a,b) {
    return b ? gcd(b,a%b) : a;
  }
  const work = (expr, line) => '<span class="work"><span>' + expr + '</span><span>' + line + '</span></span>';
  const mark = n => '<b class="target">' + n + '</b>';
  function divisorHint(a,b,value) {
    if (value == null) return `Выпиши делители числа ${Math.min(a,b)}. Проверь их от большего к меньшему на числе ${Math.max(a,b)}.`;
    if (!value) return 'На ноль делить нельзя. Нужен положительный делитель.';
    if (a%value || b%value) {
      const n = a%value ? a : b;
      return `При делении ${n} на ${value} остаётся ${n%value}. Нужен делитель без остатка и для ${a}, и для ${b}.`;
    }
    return `Оба числа делятся на ${value}, но можно сократить ещё. Найди общий делитель ${a/value} и ${b/value}, затем умножь его на ${value}.`;
  }

  function lcmTask([a,b,c,d,op='+']) {
    const g = gcd(b,d), l = b*d/g, u = a*l/b, v = c*l/d;
    const n = op === '+' ? u+v : u-v, reduce = gcd(n,l);
    const expr = frac(a,b) + ' ' + op + ' ' + frac(c,d);
    const converted = (x,y) => frac(x,l) + ' ' + op + ' ' + frac(y,l);
    const steps = [
      numberStep('Найди наибольший общий делитель знаменателей.', g,
        input => work(expr, `НОД(${b}, ${d}) = ${field(input)}`),
        value => divisorHint(b,d,value)),
      numberStep('Найди наименьший общий знаменатель.', l,
        input => work(expr, `${b} = ${mark(g)} · ${b/g} &nbsp; ${d} = ${mark(g)} · ${d/g}<br>НОК = ${field(input)}`),
        value => {
          if (value && (value%b || value%d)) return `Число ${value} не делится на ${value%b ? b : d} без остатка. Ищи кратное обоих знаменателей.`;
          const lead = value != null ? (value === 0 ? 'Знаменатель должен быть положительным. ' : `${value} подходит как общий знаменатель, но есть меньший. `) : '';
          return lead + `Общий множитель ${g} возьми один раз. Вычисли ${g} · ${b/g} · ${d/g}.`;
        }),
      numberStep('Приведи первую дробь к общему знаменателю.', u,
        input => work(expr, converted(field(input),'…')),
        () => `Во сколько раз ${l} больше ${b}? Во столько же раз увеличь числитель ${a}.`),
      numberStep('Теперь приведи вторую дробь.', v,
        input => work(expr, converted(u,field(input))),
        () => `Раздели ${l} на ${d}. Умножь числитель ${c} на полученное число.`),
      numberStep('Введи числитель результата.', n,
        input => converted(u,v) + ' = ' + frac(field(input),l),
        () => `Знаменатель ${l} остаётся прежним. Посчитай ${u} ${op} ${v}.`)
    ];
    if (reduce > 1) {
      steps.push(numberStep('На какое наибольшее число можно сократить результат?', reduce,
        input => work(converted(u,v) + ' = ' + frac(n,l), `НОД(${n}, ${l}) = ${field(input)}`),
        value => divisorHint(n,l,value)));
    }
    const final = expr + ' = ' + (reduce > 1 ? frac(n,l) + ' = ' : '') + frac(n/reduce,l/reduce);
    return {skill:'frac_lcm', preset:'lcm-denom', expr, steps, final};
  }

  function cancelTask([a,b,c,d]) {
    const g = gcd(a,d), h = gcd(b,c);
    const expr = frac(a,b) + ' · ' + frac(c,d);
    const small = frac(a/g,b/h) + ' · ' + frac(c/h,d/g);
    const n = a/g*(c/h), den = b/h*(d/g);
    const steps = [
      numberStep(`На какое наибольшее число делятся ${a} и ${d}?`, g,
        input => work(frac(mark(a),b) + ' · ' + frac(c,mark(d)), 'Сократи на ' + field(input)),
        value => divisorHint(a,d,value)),
      numberStep(`Теперь выбери наибольший общий делитель ${b} и ${c}.`, h,
        input => work(frac(a/g,mark(b)) + ' · ' + frac(mark(c),d/g), 'Сократи на ' + field(input)),
        value => divisorHint(b,c,value)),
      numberStep('Введи числитель произведения.', n,
        input => small + ' = ' + frac(field(input),'…'),
        () => `После сокращения в числителях остались ${a/g} и ${c/h}. Перемножь их.`),
      numberStep('Введи знаменатель произведения.', den,
        input => small + ' = ' + frac(n,field(input)),
        () => `Перемножь оставшиеся знаменатели ${b/h} и ${d/g}.`)
    ];
    return {skill:'frac_cancel', preset:'cancel', expr, steps, final:work(expr, small + ' = ' + frac(n,den))};
  }

  function fractionRounds() {
    // Each addition needs a shared factor, each product reduces on both diagonals.
    const sums = [
      [1,4,1,6], [5,12,1,18], [3,4,1,6,'−'], [1,6,1,9], [5,8,1,12,'−'], [1,10,1,15],
      [5,6,3,8,'−'], [3,8,1,6], [1,12,1,8], [7,10,2,15,'−'], [5,9,1,6,'−'],
      [3,10,1,4], [7,12,1,8,'−'], [1,6,1,10], [5,6,1,9,'−'], [7,12,1,20,'−']
    ];
    const products = [
      [4,15,5,6], [3,4,8,9], [5,6,9,10], [3,10,4,9], [4,9,3,10], [2,3,9,10], [5,12,9,10],
      [3,14,8,9], [8,15,3,4], [9,14,4,15], [8,15,5,12], [4,15,9,10], [9,14,7,15],
      [7,15,9,14], [3,10,8,9], [8,15,3,14]
    ];
    const cancel = trap === 'cancel';
    const pool = cancel ? products : sums;
    return (seed === 42 ? pool : shuffled(pool)).slice(0,count).map(row => [cancel ? cancelTask(row) : lcmTask(row)]);
  }

  $('session').innerHTML = `
    <section id="practice" aria-label="Тренировка">
      <div class="status">
        <span id="counter"></span>
        <progress id="progress" aria-label="Решено"></progress>
        <button type="button" id="hint">Подсказка</button>
      </div>
      <div id="arena"></div>
      <p id="question" aria-live="polite"></p>
      <div id="feedback" role="status"></div>
      <div id="choices"></div>
      <div id="keypad" role="group" aria-label="Ввод ответа"></div>
      <button type="button" id="showKeys">Показать клавиатуру</button>
      <button type="button" class="primary" id="next" hidden>Дальше →</button>
    </section>
    <section id="summary" hidden aria-live="polite">
      <h2 id="score"></h2>
      <p id="result"></p>
      <button type="button" id="retry"></button>
      <button type="button" id="again">Новая серия</button>
      <a class="primary" id="return"></a>
      <a id="hub">К базе счёта</a>
    </section>`;
  const back = Likbez.back();
  $('back').textContent = '← ' + back.label;
  $('back').href = back.url;
  $('board').onclick = () => {
    const on = document.body.classList.toggle('projector');
    document.body.classList.remove('show-keys');
    $('board').textContent = on ? 'Обычный вид' : 'На доску';
    $('board').setAttribute('aria-pressed', String(on));
  };
  if (query.get('board') === '1') $('board').click();
  $('showKeys').onclick = () => document.body.classList.add('show-keys');
  $('share').onclick = () => Likbez.share(seed);
  const timer = $('timer');
  let started, ticker;
  function setClock(on) {
    clearInterval(ticker);
    if (!timer) return;
    timer.setAttribute('aria-pressed', String(on));
    timer.textContent = on ? 'Время 0:00' : 'Секундомер';
    if (on) {
      started = Date.now();
      ticker = setInterval(() => {
        const seconds = Math.floor((Date.now()-started)/1000);
        timer.textContent = 'Время ' + Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0');
      }, 500);
    }
  }
  if (timer) timer.onclick = () => {
    const on = timer.getAttribute('aria-pressed') !== 'true';
    setClock(on);
    const url = new URL(location.href);
    url.searchParams.set('timer', on ? '1' : '0');
    url.searchParams.set('seed', seed);
    history.replaceState(null, '', url);
  };

  const keys = ['1','2','3','4','5','bs','6','7','8','9','0','ok'];
  $('keypad').innerHTML = keys.map(key => {
    const action = key === 'bs' ? ' aria-label="Стереть цифру"' : key === 'ok' ? ' aria-label="Проверить ответ"' : '';
    return `<button type="button" data-key="${key}"${action}>${key === 'bs' ? '⌫' : key === 'ok' ? 'ОК' : key}</button>`;
  }).join('');

  let rounds, round, active, streak, retry, saved;
  const current = () => rounds[round]?.[active];
  const step = task => task.steps[task.index];
  function start(groups, review = false) {
    retry = review;
    rounds = groups.map(group => group.map(task => ({...task,index:0,input:'',assisted:false})));
    round = active = streak = 0;
    $('summary').hidden = true;
    $('practice').hidden = false;
    $('share').hidden = retry;
    if (timer) {
      timer.disabled = false;
      setClock(retry ? timer.getAttribute('aria-pressed') === 'true' : query.get('timer') === '1');
    }
    render();
  }

  function render() {
    const cards = rounds[round];
    const task = current();
    const part = step(task);
    const groupName = cards.length === 2 ? 'Пара' : mode === 'triples' ? 'Тройка' : 'Пример';
    $('counter').textContent = groupName + ' ' + (round+1) + ' из ' + rounds.length;
    $('progress').max = rounds.length;
    $('progress').value = round + cards.filter(item => !step(item)).length/cards.length;
    $('arena').innerHTML = cards.map((item,i) => {
      const open = step(item);
      const tag = cards.length === 2 ? '<span class="tag">' + (i ? 'Б' : 'А') + '</span>' : '';
      const expr = open ? open.draw(item.input) : item.final;
      const contents = tag + '<span class="formula">' + expr + '</span>';
      if (open && tag) return `<button type="button" class="card" data-card="${i}" aria-pressed="${active === i}">${contents}</button>`;
      return '<div class="card' + (open ? '' : ' solved') + '">' + contents + '</div>';
    }).join('');
    $('feedback').innerHTML = '';
    $('feedback').classList.remove('correction');
    $('choices').innerHTML = '';
    $('hint').hidden = !part;
    $('next').hidden = !!part;
    $('keypad').hidden = !part || !!part.choices;
    if (!part) {
      $('question').textContent = 'Верно!';
      $('next').textContent = round === rounds.length - 1 ? 'Посмотреть итог' : 'Дальше →';
      return;
    }
    $('question').textContent = part.question;
    if (part.choices) {
      $('choices').innerHTML = part.choices.map((choice,i) =>
        `<button type="button" class="${part.rule ? 'rule' : 'sign'}" data-option="${i}">${choice}</button>`).join('');
    }
  }

  function help(value) {
    const task = current();
    task.assisted = true;
    streak = 0;
    $('feedback').classList.toggle('correction', value != null);
    const lead = value == null ? '' : `<strong>«${value}» не подходит.</strong> `;
    $('feedback').innerHTML = lead + step(task).hint(value);
  }
  function submit(value) {
    const task = current();
    if (value !== step(task).answer) {
      task.replace = true;
      help(value);
      return;
    }
    task.input = '';
    task.replace = false;
    task.index++;
    if (step(task)?.rule && scaffold !== 'on' && streak >= 4) task.index++;
    if (!step(task)) {
      streak = task.assisted ? 0 : streak + 1;
      const open = rounds[round].findIndex(item => step(item));
      if (open !== -1) active = open;
      else if (round === rounds.length - 1) saveResults();
    }
    render();
  }

  function key(value) {
    const task = current();
    if (!task) return;
    const part = step(task);
    if (!part) {
      if (value === 'ok') $('next').click();
      return;
    }
    if (part.choices) {
      if (part.choices.includes(value)) submit(value);
      return;
    }
    if (value === 'ok') {
      if (task.input) submit(Number(task.input));
      else $('feedback').textContent = 'Сначала введи число.';
      return;
    }
    if (value === 'bs') task.input = task.input.slice(0,-1);
    else if (/^\d$/.test(value)) {
      const prefix = task.replace || task.input === '0' ? '' : task.input;
      task.input = (prefix + value).slice(0,3);
    } else return;
    task.replace = false;
    $('arena').children[active].querySelector('.field').textContent =
      (topic === 'signs' ? task.steps[0].answer : '') + (task.input || '…');
    if (!task.assisted) $('feedback').textContent = '';
  }

  function saveResults() {
    clearInterval(ticker);
    if (timer) timer.disabled = true;
    const all = rounds.flat();
    saved = true;
    if (!retry) {
      for (const skill of new Set(all.map(task => task.skill))) {
        const tasks = all.filter(task => task.skill === skill);
        const missed = tasks.filter(task => task.assisted);
        const expressions = missed.map(task => task.expr.replaceAll('<sup>2</sup>','²').replaceAll('<sup>3</sup>','³')
          .replaceAll('</span><span>','/').replace(/<[^>]+>/g,''));
        saved = Likbez.save(skill,tasks[0].preset,tasks.length-missed.length,tasks.length,expressions) && saved;
      }
    }
  }

  function finish() {
    const all = rounds.flat();
    const errors = all.filter(task => task.assisted);
    $('practice').hidden = true;
    $('summary').hidden = false;
    $('score').textContent = (all.length-errors.length) + ' из ' + all.length + ' без ошибок и подсказок';
    $('result').textContent = retry ? 'Повторение не меняет результат основной серии.' :
      (saved ? 'Результат записан в паспорт навыков на этом устройстве.' : 'Браузер не разрешил сохранить результат.');
    $('retry').hidden = !errors.length;
    $('retry').textContent = 'Повторить трудные примеры (' + errors.length + ')';
    $('retry').onclick = () => start(errors.map(task => [task]), true);
    $('again').onclick = () => {
      const url = new URL(location.href);
      url.searchParams.set('seed', Math.floor(Math.random() * 1e9));
      location.replace(url);
    };
    $('return').textContent = '← ' + back.label;
    $('return').href = back.url;
    $('hub').href = Likbez.hub();
    $('hub').hidden = back.url === Likbez.hub();
  }

  $('arena').onclick = event => {
    const button = event.target.closest('[data-card]');
    if (button && active !== Number(button.dataset.card)) {
      active = Number(button.dataset.card);
      render();
    }
  };
  $('choices').onclick = event => {
    const option = event.target.closest('[data-option]');
    if (option) submit(step(current()).choices[option.dataset.option]);
  };
  $('keypad').onclick = event => {
    const button = event.target.closest('[data-key]');
    if (button) {
      if (event.detail) button.blur();
      key(button.dataset.key);
    }
  };
  $('hint').onclick = () => help();
  $('next').onclick = () => {
    active = 0;
    if (++round === rounds.length) finish();
    else render();
  };
  document.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.target.closest('dialog,select,input,summary')) return;
    if (event.key === 'Enter' && event.target.closest('a,button')) return;
    const value = ({'-':'−', Backspace:'bs', Enter:'ok'})[event.key] || event.key;
    if (!current() || !/^(?:[0-9+−]|ok|bs)$/.test(value)) return;
    event.preventDefault();
    if (/^\d$/.test(value) && event.target.closest('button')) event.target.blur();
    key(value);
  });

  start(({signs:signsRounds, table:tableRounds, fractions:fractionRounds})[topic]());
})();
