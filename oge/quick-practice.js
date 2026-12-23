// The two OGE entrances share these examples. Nothing here awards exam credit.
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  if (window.self !== window.top || window.MathExamBookEdition ||
      ['board', 'embed', 'embedded', 'learning', 'room', 'exam', 'teacher', 'groupLesson'].some(k => params.has(k)) ||
      params.getAll('mode').includes('exam')) return;

  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  function button(text, cls) {
    const b = make('button', cls, text);
    b.type = 'button';
    return b;
  }

  // Reuse both sets of authored URLs. Keep the original grid as the default.
  function topicChoice() {
    const grid = document.querySelector('.oge-all-topics-grid');
    if (!grid) return;
    const pairs = Array.from(grid.querySelectorAll('a[data-oge-topic]'), a => {
      const short = document.querySelector('[data-oge-skill-topic="n' + a.dataset.ogeTopic + '"]');
      return [a, a.getAttribute('href'), short?.getAttribute('href')];
    });
    if (pairs.length !== 25 || pairs.some(row => !row[2])) return;
    const modes = make('div', 'qp-modes');
    modes.setAttribute('role', 'group');
    modes.setAttribute('aria-label', 'Что открыть по номеру задания');
    const full = button('Тренажёр', 'qp-mode');
    const lesson = button('Мини-урок', 'qp-mode');
    const short = button('По шагам', 'qp-mode');
    const note = make('span', 'qp-note');
    note.setAttribute('aria-live', 'polite');
    function activate(mode) {
      for (const item of [full, lesson, short]) item.setAttribute('aria-pressed', String(item === mode));
      for (const [link, primary, practice] of pairs) {
        const target = mode === lesson ? primary + '?lesson=' + link.dataset.ogeTopic : primary;
        link.setAttribute('href', mode === short ? practice : target);
      }
      note.textContent = mode === lesson ? 'Один пример вместе, следующий — самостоятельно. Выбери номер.' :
        mode === short ? 'Выбери номер для занятия из четырёх коротких заданий.' : 'Выбери номер для полной тренировки.';
    }
    full.onclick = () => activate(full);
    lesson.onclick = () => activate(lesson);
    short.onclick = () => activate(short);
    modes.append(full, lesson, short, note);
    grid.before(modes);
    activate(full);
  }

  // Each second prompt changes the numbers or the order of the letters.
  // Only literal lesson strings are used for math markup. Never parse user input as HTML.
  const lessons = {
    order: [
      ['18 − 2 · (3 + 4) = ?', '4', '18 − 2 · [3 + 4]', 'Сначала найди сумму в скобках. Умножь её на 2 и только потом вычитай.',
        {7:'Сумма в скобках верна. Теперь умножь её на 2.',14:'Это произведение. Вычти его из 18.',112:'Вычитание 18 − 2 подождёт. Сначала умножь 2 на сумму в скобках.'}],
      ['25 − 3 · (2 + 4) = ?', '7', '25 − 3 · [2 + 4]', 'Умножь 3 на сумму в скобках. Что нужно вычесть из 25?',
        {6:'Это сумма в скобках. Умножь её на 3.',18:'Произведение верно. Вычти его из 25.'}, '2 + 4 = 6. Умножаем 3 на 6 и вычитаем 18 из 25. Получаем 7.']
    ],
    division: [
      ['156 : 12 = ?', '13', '156 = [120] + 36', 'В 120 помещается 10 групп по 12. Сколько ещё таких групп в 36?',
        {10:'Ты учёл 120 из 156. Осталось разделить ещё 36 на 12.',3:'В оставшихся 36 действительно три группы. Прибавь их к десяти.'}],
      ['168 : 12 = ?', '14', '168 = [120] + 48', 'Уже есть 10 групп по 12. Сколько групп добавят оставшиеся 48?',
        {10:'Осталось ещё 48. Раздели их на 12.',4:'Это группы из 48. Учти и десять групп из 120.'}, '120 : 12 = 10 и 48 : 12 = 4. Всего 14. Проверка умножением даёт 14 · 12 = 168.']
    ],
    decimals: [
      ['2,4 + 0,35 = ?', '2.75', '2,4[0] + 0,35', 'В числе 2,4 четыре десятых. Запиши их как 40 сотых и прибавь 35 сотых.',
        {'2.39':'Запиши 2,4 как 2,40. Совмести запятые.', '0.75':'Сотые сложены. Осталось учесть две целых.'}],
      ['3,8 + 0,45 = ?', '4.25', '3,8[0] + 0,45', 'Сложи 80 сотых и 45 сотых. Каждые 100 сотых дают ещё одну целую.',
        {'3.25':'Сотых набралось больше ста. К целой части добавится единица.', '3.53':'В числе 3,8 восемь десятых. Запиши их в сотых.'}, '3,80 + 0,45 = 3 + 1,25 = 4,25.']
    ],
    fractions: [
      ['3/4 от 20 = ?', '15', '20 : 4 · [3]', 'Раздели 20 поровну на четыре части. Возьми три такие части.',
        {5:'Ты нашёл одну четверть. Нужны три такие доли.',60:'Умножением на 3 взяты три целых. Раздели результат на 4.'}],
      ['2/5 от 30 = ?', '12', '30 : 5 · [2]', 'Раздели 30 на пять равных частей. Сколько получится в двух частях?',
        {6:'Это одна пятая. Нужны две.',15:'На число долей указывает знаменатель. Делить нужно на 5.'}, '30 : 5 = 6. В двух долях 6 · 2 = 12.']
    ],
    denominator: [
      ['1/2 + 1/3 = ?', '5/6', '1/2 + 1/3 → [шестые]', 'Какую часть шести клеток занимает половина? А треть? Сложи количества клеток.',
        {'2/5':'Знаменатель задаёт размер доли. Обе дроби можно выразить в шестых.', '1/3':'При переходе к шестым изменятся и числители. Посчитай клетки для каждой дроби.'}],
      ['1/2 + 1/4 = ?', '3/4', '1/2 + 1/4 → [четверти]', 'Вырази половину в четвертях. Затем прибавь ещё четверть.',
        {'1/3':'Сложи количества четвертей. Размер доли остаётся прежним.', '1/2':'Половина уже есть. Добавь к ней ещё одну четверть.'}, 'В половине две четверти. Ещё одна четверть даёт 2/4 + 1/4 = 3/4.']
    ],
    negative: [
      ['−3 + 7 = ?', '4', '−3 → 0 → [?]', 'Иди от −3 вправо. Сколько из семи шагов останется после нуля?',
        {'-10':'Прибавляешь положительное число. От −3 иди вправо.', '-4':'Семи шагов хватает, чтобы пройти ноль. С какой стороны от нуля ты окажешься?',10:'Старт слева от нуля, в точке −3.'}],
      ['−6 + 8 = ?', '2', '−6 → 0 → [?]', 'Из восьми шагов вправо шесть приведут к нулю. Сколько ещё осталось?',
        {'-2':'После нуля движение продолжается вправо.', '-14':'Прибавление 8 ведёт вправо по прямой.'}, 'До нуля 6 шагов вправо, потом ещё 2 вправо. Получаем 2.']
    ],
    rounding: [
      ['Округли 3,47 до десятых.', '3.5', '3,4[7]', 'Оставь одну цифру после запятой. Сравни цифру сотых с 5.',
        {'3.4':'В сотых стоит 7. Увеличь цифру десятых на единицу.', '3.47':'Нужна только одна цифра после запятой.'}],
      ['Округли 6,23 до десятых.', '6.2', '6,2[3]', 'Проверь, достаточно ли трёх сотых, чтобы увеличить цифру десятых.',
        {'6.3':'В сотых стоит 3. Это меньше половины десятой.', '6.23':'Оставь только десятые.'}, 'Цифра сотых 3 меньше 5. Сохраняем две десятых. Ответ 6,2.']
    ],
    units: [
      ['1,5 часа — сколько минут?', '90', '1 ч + [0,5 ч]', 'В часе 60 минут. Прибавь к ним половину часа.',
        {65:'0,5 часа — половина часа. Сколько это минут?',110:'0,5 часа означает половину от 60 минут.',30:'Это половина часа. Добавь ещё целый час.'}],
      ['1,25 часа — сколько минут?', '75', '1 ч + [0,25 ч]', '0,25 часа — четверть часа. Прибавь к 60 минутам ещё четверть от 60.',
        {85:'0,25 часа — четверть от 60 минут.',15:'Это четверть часа. Добавь ещё час.'}, 'В четверти часа 60 : 4 = 15 минут. Всего 60 + 15 = 75 минут.']
    ],
    area: [
      ['1 м² — сколько см²?', '10000', '100 см × [100 см]', 'В каждом ряду 100 квадратов по 1 см². Сколько таких рядов? Умножь число рядов на 100.',
        {100:'100 см — длина одной стороны. Сколько квадратных сантиметров во всех рядах?',200:'Площадь прямоугольника находят умножением длин смежных сторон.'}],
      ['2 м² — сколько см²?', '20000', '2 · [100 · 100]', 'Представь два квадрата со стороной 100 см. Найди площадь одного и удвой.',
        {200:'При переводе площади множитель 100 нужен для обеих сторон.',10000:'Это площадь одного квадрата. Их два.'}, 'В одном квадратном метре 100 · 100 = 10 000 см². В двух — 20 000 см².']
    ],
    percent: [
      ['20% от 150 = ?', '30', '100% → 150,   [20%] → ?', '20% — пятая часть целого. Раздели 150 на пять равных частей.',
        {'1.5':'Это 1%. Теперь возьми двадцать таких частей.',120:'Это остаток после уменьшения на 20%. Найди величину самого уменьшения.'}],
      ['25% от 160 = ?', '40', '100% → 160,   [25%] → ?', 'Сколько раз по 25% помещается в 100%? Раздели 160 на столько частей.',
        {'1.6':'Это 1%. Возьми 25 таких частей.',120:'Осталось 75%. Нужна четверть целого.'}, '25% — четверть целого. 160 : 4 = 40.']
    ],
    equations: [
      ['x + 2 = 5. Чему равен x?', '3', 'x + 2 [− 2] = 5 [− 2]', 'Вычти 2 из обеих частей равенства. Подставь найденное число вместо x.',
        {7:'При x = 7 слева будет 9. Как отменить прибавление 2?'}],
      ['x − 4 = 5. Чему равен x?', '9', 'x − 4 [+ 4] = 5 [+ 4]', 'Прибавь 4 к обеим частям равенства и проверь полученное число.',
        {1:'Если из 1 вычесть 4, получится −3. Как отменить вычитание 4?'}, 'Прибавим 4 к обеим частям. x = 5 + 4 = 9. Проверка даёт 9 − 4 = 5.']
    ],
    geometry: [
      ['Где вершина угла ∠ABC?', 'B', 'Лучи BA и BC', 'Оба луча начинаются в одной точке. Какая буква стоит первой в обеих записях?',
        {A:'Точка A лежит на луче BA. Найди общее начало лучей BA и BC.',C:'Точка C лежит на луче BC. Откуда выходят оба луча?'}],
      ['Где вершина угла ∠BCA?', 'C', 'Лучи CB и CA', 'Найди общую начальную точку лучей CB и CA.',
        {B:'B лежит на луче CB. Какая точка общая для обоих лучей?',A:'A лежит на луче CA. Вспомни, что означает первая буква в записи луча.'}, 'Стороны угла — лучи CB и CA. Их общее начало C стоит в середине записи ∠BCA.']
    ]
  };

  function math(el, text) {
    el.replaceChildren();
    for (const item of text.split(/(\[[^\]]+\]|\d+\/\d+)/g)) {
      if (item.startsWith('[')) el.append(make('mark', '', item.slice(1,-1)));
      else if (/^\d+\//.test(item)) {
        const [n,d] = item.split('/');
        const fraction = make('span','qp-frac');
        fraction.setAttribute('role','math');
        fraction.setAttribute('aria-label', n + ' делить на ' + d);
        fraction.append(make('span','',n),make('span','',d));
        el.append(fraction);
      } else el.append(item);
    }
  }

  // Compare integer ratios exactly, including equivalents such as 10/12 and 0,75.
  function ratio(str) {
    const s = str.trim().replace(/−/g,'-').replace(',','.');
    if (/^[+-]?\d{1,3}(?:[   ]\d{3})+$/.test(s)) return [BigInt(s.replace(/[   ]/g,'')), 1n];
    if (/^[+-]?\d+\s*\/\s*\d+$/.test(s)) {
      const [n,d] = s.split('/').map(x => BigInt(x.trim()));
      return d ? [n,d] : null;
    }
    if (!/^[+-]?(?:\d+|\d*\.\d+)$/.test(s)) return null;
    return [BigInt(s.replace('.','')), 10n ** BigInt((s.split('.')[1] || '').length)];
  }
  function matcher(raw, letters) {
    if (letters) {
      const letter = raw.trim().toUpperCase().replace(/[АВС]/g, key => ({А:'A',В:'B',С:'C'})[key]);
      return /^[ABC]$/.test(letter) ? key => letter === key : null;
    }
    const x = ratio(raw);
    if (!x) return null;
    return key => {
      const y = ratio(key);
      return x[0]*y[1] === y[0]*x[1];
    };
  }

  function install(card) {
    const key = card.dataset.ogeFoundation, tasks = lessons[key];
    const stem = card.querySelector('.oge-skill-example');
    const details = card.querySelector('details');
    if (!tasks || stem?.textContent.trim() !== tasks[0][0] || !details?.querySelector('p')) return;
    const letters = key === 'geometry';
    const form = make('form','qp-form');
    const row = make('div','qp-row');
    const input = make('input','qp-answer');
    input.type = 'text';
    input.autocomplete = 'off';
    input.maxLength = 32;
    input.inputMode = letters || key === 'denominator' ? 'text' : 'decimal';
    input.placeholder = letters ? 'Буква' : key === 'denominator' ? 'а/б' : 'Ответ';
    input.setAttribute('aria-label', card.querySelector('h3').textContent + (letters ? '. Укажи букву' : '. Введи ответ'));
    const check = button('Проверить','qp-action');
    check.type = 'submit';
    const ask = button('Подсказка','qp-help');
    const feedback = make('p','qp-feedback');
    feedback.setAttribute('role','status');
    feedback.setAttribute('aria-atomic','true');
    const aid = make('div','qp-aid');
    aid.id = 'qp-model-' + key;
    ask.setAttribute('aria-controls',aid.id);
    const next = button('Ещё пример','qp-action');
    const phase = make('span','qp-phase','1 из 2');
    card.querySelector('h3').append(phase);
    stem.id = 'qp-question-' + key;
    input.setAttribute('aria-describedby',stem.id);
    row.append(input,check);
    form.append(row,feedback,ask,aid,next);
    details.before(form);
    card.classList.add('qp-card');
    const training = card.querySelector('.oge-entry-go[aria-label]');
    if (training && training.textContent.trim() === 'Повторить и потренироваться →') {
      training.textContent = 'В тренажёр по теме →';
      training.setAttribute('aria-label', 'В тренажёр по теме «' + card.querySelector('h3').firstChild.textContent + '»');
    }
    let index = 0, helped = false;
    function help(open) {
      aid.hidden = !open;
      ask.setAttribute('aria-expanded',String(open));
      ask.textContent = open ? 'Скрыть подсказку' : 'Подсказка';
      if (open) {
        helped = true;
        details.open = false;
      }
    }
    function show() {
      const [question,,model,hint,,solution] = tasks[index];
      const formula = make('div','qp-formula');
      math(formula,model);
      math(stem,question);
      aid.replaceChildren(formula);
      if (key === 'geometry') {
        const [top, vertex, end] = index ? 'BCA' : 'ABC';
        const drawing = make('div','qp-angle');
        drawing.setAttribute('aria-hidden','true');
        drawing.innerHTML = '<svg viewBox="0 0 210 100" width="210" height="100">'+
          '<path d="M141 8 L32 78 H200" stroke="#1b496b" stroke-width="3" fill="none"/>'+
          '<path d="M56 62 A29 29 0 0 1 61 78" fill="none" stroke="#ae5917" stroke-width="3"/>'+
          '<g fill="#08665f"><circle cx="32" cy="78" r="4"/><circle cx="116" cy="24" r="4"/><circle cx="157" cy="78" r="4"/></g>'+
          '<g font-family="Georgia,serif" font-size="18" fill="#182f4c"><text x="96" y="20">'+top+
          '</text><text x="12" y="86">'+vertex+'</text><text x="151" y="67">'+end+'</text></g></svg>';
        aid.append(drawing);
      }
      if (key === 'negative') {
        const line = make('div','qp-line');
        line.setAttribute('aria-hidden','true');
        const start = index ? -6 : -3;
        for (let n = start; n <= (index ? 3 : 6); n++) {
          const tick = make('span', n === start ? 'qp-origin' : '', String(n).replace('-', '−'));
          line.append(tick);
        }
        aid.append(line);
      }
      if (['percent','fractions','denominator'].includes(key)) {
        const [cells,filled,second] = {
          percent:[[5,1,0],[4,1,0]], fractions:[[4,3,0],[5,2,0]], denominator:[[6,3,2],[4,2,1]]
        }[key][index];
        const strip = make('span','qp-strip');
        strip.setAttribute('aria-hidden','true');
        for (let i=0;i<cells;i++) strip.append(make('span',i<filled?'qp-fill':i<filled+second?'qp-extra':''));
        aid.append(strip);
      }
      aid.append(make('p','',hint));
      details.open = false;
      if (solution) math(details.querySelector('p'),solution);
      else math(details.querySelector('p'), details.querySelector('p').textContent);
      phase.textContent = (index + 1) + ' из 2';
      row.hidden = false;
      input.value = '';
      input.removeAttribute('aria-invalid');
      ask.hidden = false;
      next.hidden = true;
      helped = false;
      help(false);
      feedback.textContent = '';
      feedback.classList.remove('qp-right');
    }
    ask.onclick = () => help(aid.hidden);
    next.onclick = () => {
      index = 1;
      show();
      input.focus();
    };
    details.addEventListener('toggle', () => {
      if (details.open) {
        helped = true;
        help(false);
      }
    });
    input.oninput = () => {
      input.removeAttribute('aria-invalid');
      feedback.textContent = '';
    };
    form.onsubmit = e => {
      e.preventDefault();
      if (row.hidden) return;
      const [,answer,,hint,mistakes] = tasks[index];
      const match = input.value.length <= 32 && matcher(input.value,letters);
      if (match && match(answer)) {
        const correct = index && !helped ? 'Верно без подсказки!' : 'Верно!';
        feedback.textContent = correct + ' Ответ ' + input.value.trim() + (index ? '. Оба примера решены.' : '.');
        feedback.classList.add('qp-right');
        help(false);
        ask.hidden = row.hidden = true;
        next.hidden = !!index;
        if (index) {
          phase.textContent = 'Готово';
          feedback.tabIndex = -1;
          feedback.focus({preventScroll:true});
        } else next.focus({preventScroll:true});
        return;
      }
      input.setAttribute('aria-invalid','true');
      if (match) {
        const wrong = Object.keys(mistakes).find(match);
        helped = true;
        feedback.textContent = wrong ? mistakes[wrong] : 'Проверь ещё раз. ' + hint;
        if (!wrong) help(false);
      } else feedback.textContent = letters ? 'Введи одну букву A, B или C.' :
        key === 'denominator' ? 'Запиши дробь через / с ненулевым знаменателем.' : 'Введи число без единиц измерения.';
      input.focus({preventScroll:true});
      input.select();
    };
    show();
  }

  topicChoice();
  const lead = document.querySelector('#math-literacy .oge-entry-lead');
  if (lead) lead.textContent = 'Реши пример. Если трудно, открой подсказку. Затем попробуй второй пример самостоятельно.';
  document.querySelectorAll('[data-oge-foundation]').forEach(install);
})();
