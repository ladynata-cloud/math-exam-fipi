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
    const strategy = make('a','qp-course-link','Техника счёта · №1–25 →');
    strategy.href = '/likbez/oge.html';
    modes.append(strategy);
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

// The original pair is still a complete short exercise. A third condition
  // lets a pupil try the same action after seeing the second explanation.
  const extra = {
    order:['36 − 4 · (2 + 5) = ?', '8', '36 − 4 · [2 + 5]', 'Сначала вычисли в скобках. Что нужно умножить на 4?',
      {28:'Это произведение. Теперь вычти его из 36.',7:'В скобках верно. Умножь сумму на 4.'}, '2 + 5 = 7. Из 36 вычитаем 4 · 7 = 28. Остаётся 8.'],
    division:['210 : 14 = ?', '15', '210 = [140] + 70', 'Раздели каждое слагаемое на 14 и сложи результаты.',
      {10:'Посчитай ещё группы по 14 в оставшихся 70.',5:'Добавь группы из первой части.'}, '140 : 14 = 10 и 70 : 14 = 5. Всего 15.'],
    decimals:['5,6 + 0,48 = ?', '6.08', '5,6[0] + 0,48', 'Сложи сотые. В каждых ста сотых одна целая.',
      {'5.08':'Проверь, сколько целых получилось из сотых.', '1.08':'Сотые сложены. Добавь исходные целые.'}, '60 + 48 = 108 сотых. Это 1,08. Получаем 5 + 1,08 = 6,08.'],
    fractions:['3/5 от 40 = ?', '24', '40 : 5 · [3]', 'Раздели целое на пять равных частей. Сколько таких частей нужно?',
      {8:'Это одна часть. Возьми три такие части.',120:'Сначала найди одну пятую целого.'}, '40 : 5 = 8. В трёх частях 8 · 3 = 24.'],
    denominator:['1/3 + 1/6 = ?', '1/2', '1/3 + 1/6 → [шестые]', 'Приведи первую дробь к шестым. Сосчитай все отмеченные клетки.',
      {'2/9':'Знаменатели не складывай. Разбей целое на одинаковые доли.'}, '2/6 + 1/6 = 3/6 = 1/2.'],
    negative:['−5 + 6 = ?', '1', '−5 → 0 → [?]', 'Начни слева от нуля. Сколько из шести шагов останется после нуля?',
      {'-1':'После нуля продолжай вправо.', '-11':'Прибавляешь положительное число. Выбери направление вправо.'}, 'Пять шагов до нуля, ещё один вправо. Ответ 1.'],
    rounding:['Округли 8,96 до десятых.', '9', '8,9[6]', 'Сравни цифру сотых с 5. Проверь, не получилась ли целая единица.',
      {'8.9':'В сотых 6. Увеличь число десятых на одну.', '8.96':'Нужна только одна цифра после запятой.'}, 'Нужно увеличить 9 десятых на одну десятую. Десять десятых составляют единицу, получаем 9,0.'],
    units:['2,75 часа — сколько минут?', '165', '2 ч + [0,75 ч]', 'Целые часы переведи в минуты. Затем найди три четверти часа.',
      {195:'75 сотых часа и 75 минут имеют разную длительность. Возьми три четверти от 60.',45:'Добавь минуты из двух целых часов.'}, '2 · 60 = 120. Три четверти часа дают 60 : 4 · 3 = 45 минут. Вместе 165 минут.'],
    area:['3 м² — сколько см²?', '30000', '3 · [100 · 100]', 'Найди площадь одного квадрата со стороной 100 см и утрой.',
      {300:'Учитывай и длину ряда, и число рядов.',10000:'Это площадь одного квадрата. Их три.'}, '3 · 100 · 100 = 30 000 см².'],
    percent:['10% от 260 = ?', '26', '100% → 260,   [10%] → ?', 'Раздели целое на равные части по десять процентов.',
      {'2.6':'Получен один процент. Нужно десять таких частей.',234:'Это остаток. Найди саму десятую часть.'}, 'В ста процентах десять частей по 10%. Одна часть равна 260 : 10 = 26.'],
    equations:['x + 7 = 18. Чему равен x?', '11', 'x + 7 [− 7] = 18 [− 7]', 'Что нужно сделать с обеими частями, чтобы слева остался x?',
      {25:'Подставь это значение вместо x. Как отменить прибавление 7?'}, 'Вычтем по 7 из обеих частей. x = 18 − 7 = 11. Проверка даёт 11 + 7 = 18.'],
    geometry:['Где вершина угла ∠CAB?', 'A', 'Лучи AC и AB', 'Найди общее начало двух лучей.',
      {C:'Точка C лежит на первом луче. Где он начинается?',B:'Найди, откуда проведены оба луча.'}, 'Лучи AC и AB выходят из A. Это средняя буква в записи ∠CAB.']
  };
  const methods = {
    order:['Начать со скобок','Сначала вычесть','Скобки задают множитель. До вычитания нужно получить произведение.'],
    division:['Разбить делимое на удобные слагаемые','Разделить только сотни','Нужно учесть всё делимое. Подбери две части, которые делятся без остатка.'],
    decimals:['Совместить запятые','Совместить последние цифры','Сотые складывают с сотыми. Справа к десятым можно дописать ноль.'],
    fractions:['Найти долю по знаменателю','Разделить на числитель','Знаменатель показывает, на сколько равных частей разделить целое.'],
    denominator:['Привести к общему знаменателю','Сложить знаменатели','Складывать можно доли одинакового размера. Сначала вырази обе дроби в таких долях.'],
    negative:['От отрицательного числа идти вправо','Идти влево из-за первого минуса','Первое число задаёт старт. Направление задаёт прибавляемое число.'],
    rounding:['Посмотреть на сотые','Сразу отбросить сотые','При округлении до десятых именно сотые показывают, нужно ли увеличить последнюю оставленную цифру.'],
    units:['Умножить число часов на 60','Заменить запятую на двоеточие','В часе 60 минут. Дробная часть часа выражена в долях от 60.'],
    area:['Перевести обе стороны квадрата','Умножить площадь на 100','Число клеток в ряду и число рядов зависят от единиц длины.'],
    percent:['Найти часть от целого','Вычесть часть из целого','Требуется величина самой части. Уменьшать исходное число не нужно.'],
    equations:['Выполнить обратное действие с обеих сторон','Изменить только левую часть','Равенство сохранится, если выполнить одно и то же действие с обеих сторон.'],
    geometry:['Найти общее начало лучей','Выбрать последнюю букву','Вершина принадлежит обоим лучам. Проследи каждый из них до начала.']
  };
  for (const [key, task] of Object.entries(extra)) lessons[key].push(task);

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
const choose = button('Выбрать способ','qp-help');
    const ways = make('div','qp-aid');
    ways.id = 'qp-ways-' + key;
    choose.setAttribute('aria-controls',ways.id);
    const why = make('p','');
    why.setAttribute('role','status');
    const [right,wrong,reason] = methods[key];
    const warning = make('p','qp-note');
    warning.setAttribute('role','status');
    form.append(choose,ways,warning);
    const original = details.querySelector('p').textContent;
    const slot = 'mathexam.oge.quick.v1.' + key;
    let index = 0, helped = false, familiar = false, mask = 0;
    let choice = -1, revealed = false, missed = false;
    let raw = null, local = false, conflict = false, failed = false;
    function warn() {
      local = true;
      warning.textContent = 'Сейчас черновик доступен только на этой странице.';
    }
    function checkStorage() {
      if (conflict) return false;
      if (local) return true;
      try {
        if (localStorage.getItem(slot) === raw) return true;
        conflict = true;
        const reopen = button('Открыть сохранённое задание','qp-help');
        warning.replaceChildren('Задание изменилось в другой вкладке. ',reopen);
        reopen.onclick = () => {
          conflict = false;
          warning.textContent = '';
          restore();
          (row.hidden ? next : input).focus();
        };
        return false;
      } catch { warn(); return true; }
    }
    function save() {
      if (!checkStorage() || local) return;
      mask |= 1 << index;
      // Do not store arbitrary text pasted into a numeric/letter field.
      const draft = input.value.slice(0,32);
      const safe = (letters ? /^[a-cавс\s]*$/iu : /^[-−+0-9.,/\s]*$/u).test(draft);
      const data = {v:1,index,mask,helped,familiar,choice,revealed,missed,done:row.hidden,
        draft:safe ? draft : '',failed:safe && failed,aid:!aid.hidden,ways:!ways.hidden,solution:details.open};
      try {
        const value = JSON.stringify(data);
        localStorage.setItem(slot,value);
        raw = value;
      } catch { warn(); }
    }
    function restore() {
      let state;
      try {
        raw = localStorage.getItem(slot);
        if (raw !== null) {
          const s = JSON.parse(raw);
          if (s?.v!==1 || ![0,1,2].includes(s.index) || !Number.isInteger(s.mask) || s.mask<1 || s.mask>7 ||
              ![-1,0,1].includes(s.choice) || typeof s.draft!=='string' || s.draft.length>32 ||
              !['done','helped','familiar','failed','aid','ways','solution','revealed','missed'].every(k=>typeof s[k]==='boolean')) throw Error();
          state = s;
        }
      } catch { warn(); }
      mask = state?.mask || 0;
      // Once the core pair is complete, another visit starts a familiar pair.
      const active = state && (!state.done || state.index===0);
      index = active ? state.index : 0;
      show();
      if (!active) return;
      familiar = state.familiar;
      revealed = state.revealed || state.solution;
      missed = state.missed;
      choice = state.choice;
      if (choice!==-1) explain(choice);
      helped = state.helped || state.aid || state.ways || revealed || missed || choice!==-1;
      input.value = state.draft;
      if (state.done && state.draft && matcher(state.draft,letters)?.(tasks[index][1])) {
        success(false);
        return;
      }
      if (state.failed) diagnose();
      if (state.aid) help(true);
      if (state.ways) showMethods(true);
      if (state.solution) details.open = true;
    }
    function showMethods(open) {
      ways.hidden = !open;
      choose.setAttribute('aria-expanded',String(open));
      choose.textContent = open ? 'Скрыть способы' : 'Выбрать способ';
      if (open) {
        helped = true;
        details.open = false;
        help(false);
      }
    }
    function explain(i) {
      choice = i;
      why.textContent = i ? reason : 'Подходит. ' + tasks[index][3];
    }
    function renderMethods() {
      why.textContent = '';
      const options = [right,wrong].map((label,i)=>{
        const option = button(label,'qp-method');
        option.onclick = () => {
          explain(i);
          save();
        };
        return option;
      });
      if (Math.random()<0.5) options.reverse();
      ways.replaceChildren(...options,why);
      showMethods(false);
    }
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
        const [top, vertex, end] = ['ABC','BCA','CAB'][index];
        const drawing = make('div','qp-angle');
        drawing.setAttribute('role','img');
        drawing.setAttribute('aria-label','Угол между лучами ' + vertex + top + ' и ' + vertex + end);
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
        const start = [-3,-6,-5][index];
        for (let n = start; n <= start + 9; n++) {
          const tick = make('span', n === start ? 'qp-origin' : '', String(n).replace('-', '−'));
          line.append(tick);
        }
        aid.append(line);
      }
      if (['percent','fractions','denominator'].includes(key)) {
        const [cells,filled,second] = {
          percent:[[5,1,0],[4,1,0],[10,1,0]], fractions:[[4,3,0],[5,2,0],[5,3,0]], denominator:[[6,3,2],[4,2,1],[6,2,1]]
        }[key][index];
        const strip = make('span','qp-strip');
        strip.setAttribute('aria-hidden','true');
        for (let i=0;i<cells;i++) strip.append(make('span',i<filled?'qp-fill':i<filled+second?'qp-extra':''));
        aid.append(strip);
      }
      aid.append(make('p','',hint));
      details.open = false;
      math(details.querySelector('p'),solution || original);
      phase.textContent = index===2 ? 'Закрепление' : (index + 1) + ' из 2';
      familiar = !!(mask & (1 << index));
      choice = -1;
      missed = revealed = failed = choose.hidden = false;
      renderMethods();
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
choose.onclick = () => { showMethods(ways.hidden); save(); };
    ask.onclick = () => {
      showMethods(false);
      help(aid.hidden);
      save();
    };
    next.onclick = () => {
      if (!checkStorage() || !row.hidden || index===2) return;
      index++;
      show();
      save();
      input.focus();
    };
    function opened() {
      if (row.hidden) return;
      revealed = helped = true;
      help(false);
      showMethods(false);
      save();
    }
    // A summary click can be followed by a submit before the toggle event.
    details.querySelector('summary').addEventListener('click',()=>{
      if (!details.open) opened();
    });
    details.addEventListener('toggle', () => {
      if (details.open) opened();
      else if (!row.hidden && helped) save();
    });
    input.oninput = () => {
      input.removeAttribute('aria-invalid');
      feedback.textContent = '';
      failed = false;
      save();
    };
    function success(focus) {
      const prefix = familiar ? 'Знакомый пример. ' : '';
      const correct = revealed ? 'Верно после просмотра решения.' :
        missed ? 'Верно после исправления.' : helped ? 'Верно с помощью.' : 'Верно без подсказки!';
      feedback.textContent = prefix + correct + ' Ответ ' + input.value.trim() + (index===1 ? '. Оба примера решены.' : '.');
      feedback.classList.add('qp-right');
      failed = false;
      help(false);
      showMethods(false);
      choose.hidden = ask.hidden = row.hidden = true;
      next.hidden = index===2;
      next.textContent = index ? 'Закрепить на новых данных' : 'Ещё пример';
      if (index) phase.textContent = 'Готово';
      if (focus) {
        feedback.tabIndex = -1;
        (next.hidden ? feedback : next).focus({preventScroll:true});
      }
    }
    function diagnose() {
      const [,,,hint,mistakes] = tasks[index];
      const match = input.value.length<=32 && matcher(input.value,letters);
      failed = true;
      input.setAttribute('aria-invalid','true');
      if (match) {
        const error = Object.keys(mistakes).find(match);
        missed = helped = true;
        feedback.textContent = error ? mistakes[error] : 'Проверь ещё раз. ' + hint;
        const trap = {division:'trial-digit', denominator:'lcm-denom', negative:'minus-minus'}[key];
        const note = feedback.firstChild;
        if (trap) import('/likbez/course-links.js').then(({offer}) => {
          if (note?.isConnected) offer(feedback, trap);
        }, () => {});
      } else feedback.textContent = letters ? 'Введи одну букву A, B или C.' :
        key === 'denominator' ? 'Запиши дробь через / с ненулевым знаменателем.' : 'Введи число без единиц измерения.';
    }
    form.onsubmit = e => {
      e.preventDefault();
      if (row.hidden || !checkStorage()) return;
      if (details.open) revealed = helped = true;
      const match = input.value.length<=32 && matcher(input.value,letters);
      if (match && match(tasks[index][1])) success(true);
      else {
        diagnose();
        input.focus({preventScroll:true});
        input.select();
      }
      save();
    };
    restore();
  }

  topicChoice();
  const lead = document.querySelector('#math-literacy .oge-entry-lead');
  if (lead) {
    lead.textContent = 'Реши пример. Если трудно, открой подсказку. Затем попробуй второй пример самостоятельно.';
    const links = make('div', 'oge-entry-footer');
    const scan = make('a', '', 'Рентген счёта · 8 примеров →');
    const hub = make('a', '', 'Выбрать, что повторить');
    const from = encodeURIComponent(location.pathname + '#math-literacy');
    scan.href = '/likbez/rentgen-scheta.html?autostart=1&from=' + from;
    hub.href = '/likbez/?from=' + from;
    const route = make('a', '', 'Техника счёта по номерам ОГЭ →');
    route.href = '/likbez/oge.html';
    links.append(route, scan, hub);
    lead.after(links);
  }
  document.querySelectorAll('[data-oge-foundation]').forEach(install);
})();

// Optional united book route. Never load the personal course in shared or exam views.
(() => {
  if (self !== top || !/^https?:$/.test(location.protocol) || window.MathExamBookEdition ||
      window.OgeCourseSharedMode || window.MathExamLearning?.managed ||
      /[?&](?:board|teacher|learning|groupLesson|g7-board|room|exam|embed|embedded|offline|preview|print)(?:=|&|$)/.test(location.search) ||
      document.querySelector('script[data-oge-school-entry]')) return;
  const src = document.createElement('script');
  src.dataset.ogeSchoolEntry = '1';
  src.src = '/assets/oge-wayfinding.js';
  document.head.append(src);
})();
