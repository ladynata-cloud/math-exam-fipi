(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const journey = window.MathExamSchoolJourney;
  const trackId = new URLSearchParams(location.search).get('track');
  const tracks = {
    school: {name: '5–6 классы', topics: ['fraction-meaning', 'decimals'], next: ['Сложить дроби с разными знаменателями', '/trainers/oge-basics/fraction-common-denominator.html']},
    oge: {name: 'ОГЭ', topics: ['fractions', 'linear'], next: ['Попробовать задания ОГЭ', '/oge/']},
    base: {name: 'ЕГЭ база', topics: ['percent', 'table'], next: ['Выбрать следующую тему ЕГЭ базы', '/ege-baza/']},
    profile: {name: 'ЕГЭ профиль', topics: ['roots', 'intervals'], next: ['Решить задачу второй части по шагам', '/exam-lab/first-move.html']}
  };
  if (!Object.hasOwn(tracks, trackId)) return;
  if (!journey) {
    byId('intro').append(element('p', 'Банк задач не загрузился. Обновите страницу или откройте бесплатные темы на главной.'));
    return;
  }
  // Existing school-journey items supply the four foundation topics and percentages.
  // The target of each next step is specific to the action in that question.
  const steps = {
    'fraction-meaning': [
      ['Найти несколько долей от целого', 'Разделите целое на число равных долей. Затем возьмите столько долей, сколько нужно.', '/trainers/oge-basics/fraction-meaning.html'],
      ['Записать долю от целого', 'Нарисуйте три метровые полоски и разделите каждую на четыре равные части.', '/trainers/oge-basics/fraction-meaning.html']
    ],
    decimals: [
      ['Сравнить десятые и сотые', 'Запишите обе дроби в сотых и сравните количество сотых.', '/school/index.html?course=vilenkin5#lesson/v5f-decimal-compare'],
      ['Сдвинуть запятую в двух числах', 'Сделайте делитель целым. Во сколько раз он вырос, во столько же увеличьте делимое.', '/trainers/oge-basics/multiplication-division/decimal-divisor-shift.html']
    ],
    fractions: [
      ['Привести дроби к общему знаменателю', 'Посмотрите, как разделить обе полоски на одинаковые по размеру кусочки.', '/trainers/oge-basics/fraction-common-denominator.html'],
      ['Умножить и сократить дроби', 'Умножьте числители отдельно от знаменателей, затем найдите общий делитель.', '/trainers/oge-task6-fractions.html']
    ],
    linear: [
      ['Отменить последнее действие в уравнении', 'Сначала вычтите одно и то же число из обеих частей, затем восстановите неизвестное.', '/trainers/simple-equations-stepwise.html'],
      ['Сохранить знак при делении', 'Отделите слагаемое с неизвестным и запишите, на какое число делите обе части.', '/equations/linear-pilot/']
    ],
    percent: [
      ['Найти часть по проценту', 'Примите исходную величину за 100%. Найдите, сколько приходится на 1%.', '/trainers/oge-basics/percentages/percent-of-number-and-whole.html?start=part'],
      ['Восстановить исходную цену', 'Сначала определите, сколько процентов старой цены составляет новая.', '/trainers/oge-basics/percentages/percent-of-number-and-whole.html']
    ],
    table: [
      ['Прочитать значение в нужной строке', 'Найдите подпись строки и только затем считайте значение.', '/ege-baza/path/index.html#lesson=practice-chart'],
      ['Сравнить два значения', 'Найдите значения для двух дней и вычислите их разность.', '/ege-baza/path/index.html#lesson=practice-chart']
    ],
    roots: [
      ['Найти обе точки на окружности', 'Одинаковая высота на окружности может соответствовать двум разным углам.', '/ege-profil/trigonometry/'],
      ['Проверить концы отрезка', 'Выпишите все целые значения параметра, при которых корень попадает на отрезок.', '/ege-profil/trigonometry/']
    ],
    intervals: [
      ['Различить ноль и выколотую точку', 'Ноль знаменателя исключается из ответа при любом знаке неравенства.', '/ege-profil/trainers/interval-method.html#t2'],
      ['Определить знак произведения', 'На каждом промежутке проверьте знак каждого множителя, затем знак их произведения.', '/ege-profil/trainers/interval-method.html#t1']
    ]
  };
  const supplemental = {
    table: [
      {prompt: 'Сколько деталей сделали во вторник?', choices: ['18', '24', '6'], answer: '1', explain: 'В строке «Вт» стоит 24. Это количество деталей во вторник.'},
      {prompt: 'На сколько деталей в среду сделали больше, чем в понедельник?', choices: ['6', '30', '12'], answer: '2', explain: 'В среду сделали 30 деталей, в понедельник 18. Разность равна 12.'}
    ],
    roots: [
      {prompt: 'На окружности sin x = 1/2. Один угол — π/6. Какой ещё угол подходит между 0 и 2π?', choices: ['7π/6', '5π/6', '11π/6'], answer: '1', explain: 'Синус — высота точки. Во второй четверти угол π − π/6 = 5π/6 даёт ту же высоту.'},
      {prompt: 'Корни имеют вид x = πk, где k — целое. Сколько корней лежит на отрезке [−π; π]?', choices: ['3', '2', '1'], answer: '0', explain: 'Подходят k = −1, 0, 1. Оба конца входят в отрезок, а ноль лежит между ними.'}
    ],
    intervals: [
      {prompt: 'В дробном неравенстве знаменатель равен x − 2. Что сделать с точкой 2?', choices: ['Включить, если стоит знак ≥', 'Всё зависит от числителя', 'Исключить из области определения'], answer: '2', explain: 'При x = 2 знаменатель равен нулю. Значения дроби нет, поэтому точка не войдёт в решение.'},
      {prompt: 'Где выражение (x − 1)(x + 2) отрицательно?', choices: ['Левее −2', 'Между −2 и 1', 'Правее 1'], answer: '1', explain: 'Между корнями один множитель отрицателен, другой положителен. Слева от −2 и справа от 1 множители одного знака.'}
    ]
  };
  // Explain a chosen distractor when it corresponds to an observable calculation.
  // Leave the cause open for other answers and for skipped questions.
  const contrasts = {
    'fraction-meaning': [
      {'0': 'Четвёрка показывает, на сколько равных групп делятся яблоки. Сколько яблок в трёх таких группах?'},
      {'0': 'Четверть каждого метра получит один ребёнок. А метров было три.', '1': 'Проверьте порядок деления: ленту длиной 3 метра делят между четырьмя детьми.'}
    ],
    decimals: [
      {'0': 'Сравните 75 сотых и 80 сотых. Более длинная запись сама по себе не означает большее число.'},
      {'0': 'Проверка умножением: 0,4 × 1,2 = 0,48. В исходной задаче делимое равно 4,8.', '2': 'Проверка умножением: 40 × 1,2 = 48. В исходной задаче делимое равно 4,8.'}
    ],
    fractions: [
      {'0': 'В ответе 3/9 сложены и числители, и знаменатели. Сначала приведите обе дроби к долям одного размера.'},
      {'1': 'В записи 5/7 сложены числители и знаменатели. Здесь между дробями стоит знак умножения.'}
    ],
    linear: [
      {'0': 'После вычитания двойки получено x/3 = 4. Остаётся найти сам x.'},
      {'1': 'Проверьте знак: и −12, и делитель −3 отрицательны. Какой знак будет у частного?'}
    ],
    percent: [
      {'0': '15% означает 15 сотых от 200. Попробуйте найти сначала одну сотую.'},
      {'0': '99 получится, если вычесть 10% от новой цены. При повышении процент считали от старой цены.'}
    ],
    table: [
      {'0': '18 указано в строке понедельника. Найдите подпись «Вт».', '2': 'Для этого вопроса нужна одна ячейка. Вычитание потребуется, если надо сравнить дни.'},
      {'0': 'Разность 6 получается у соседних дней. В вопросе названы среда и понедельник.', '1': '30 — выпуск среды. Найдите, насколько это число больше выпуска понедельника.'}
    ],
    roots: [
      {'0': 'У 7π/6 ордината отрицательная. В условии синус положительный.', '2': 'У 11π/6 ордината отрицательная. Нужна точка выше горизонтальной оси.'},
      {'2': 'Проверьте концы: и −π, и π подходят при целых k.'}
    ],
    intervals: [
      {'0': 'Знак ≥ допускает равенство нулю, только когда сама дробь определена.', '1': 'Даже нулевой числитель не разрешает деление на ноль.'},
      {'0': 'Проверьте x = −3: оба множителя отрицательны, произведение положительно.', '2': 'Проверьте x = 2: оба множителя положительны.'}
    ]
  };
  const track = tracks[trackId];
  const questions = track.topics.flatMap(topic => (supplemental[topic] || journey.find(topic).questions)
    .map((item, index) => ({...item, topic, step: steps[topic][index], contrasts: contrasts[topic][index]})));
  const draftKey = 'mathexam.diagnostic.v1.' + trackId;
  let answers = Array(questions.length).fill(null);
  let current = 0;
  let resumed = false;
  function persistDraft() {
    try { sessionStorage.setItem(draftKey, JSON.stringify({current, answers})); } catch (_) {}
  }
  function forgetDraft() {
    try { sessionStorage.removeItem(draftKey); } catch (_) {}
  }
  // Tabs keep separate short-lived drafts. An incompatible or corrupt draft is ignored.
  try {
    const draft = JSON.parse(sessionStorage.getItem(draftKey));
    if (draft && Number.isInteger(draft.current) && draft.current >= 0 && draft.current < questions.length &&
        Array.isArray(draft.answers) && draft.answers.length === questions.length &&
        draft.answers.every((v, i) => (v === null && i >= draft.current) || v === '?' ||
          questions[i].choices.some((_, j) => v === String(j)))) {
      answers = draft.answers;
      current = draft.current;
      resumed = answers.some(answer => answer !== null);
    }
  } catch (_) {}
  function element(tag, value) {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = value;
    return node;
  }
  function math(text) {
    const formula = document.createDocumentFragment();
    let start = 0;
    for (const match of text.matchAll(/([0-9]*π|x|[0-9]+)\/([0-9]+)/gu)) {
      formula.append(text.slice(start, match.index));
      const fraction = element('span');
      fraction.className = 'frac';
      fraction.setAttribute('role', 'math');
      fraction.setAttribute('aria-label', match[1] + ' делить на ' + match[2]);
      fraction.append(element('span', match[1]), element('span', match[2]));
      formula.append(fraction);
      start = match.index + match[0].length;
    }
    formula.append(text.slice(start));
    return formula;
  }
  function tableModel() {
    const table = element('table');
    table.append(element('caption', 'Детали за три дня'));
    for (const [i, values] of [['День', 'Деталей'], ['Пн', '18'], ['Вт', '24'], ['Ср', '30']].entries()) {
      const row = table.insertRow();
      for (const [j, value] of values.entries()) {
        const cell = element(i > 0 && j > 0 ? 'td' : 'th', value);
        if (cell.tagName === 'TH') cell.scope = i === 0 ? 'col' : 'row';
        row.append(cell);
      }
    }
    return table;
  }
  function renderQuestion(moveFocus = true) {
    const q = questions[current];
    byId('progress').textContent = track.name + ' · Задача ' + (current + 1) + ' из ' + questions.length;
    byId('question').replaceChildren(math(q.prompt));
    byId('visual').replaceChildren();
    if (q.topic === 'table') byId('visual').append(tableModel());
    byId('answers').replaceChildren();
    for (const [index, title] of [...q.choices, 'Пока не знаю'].entries()) {
      const input = element('input');
      input.type = 'radio';
      input.name = 'choice';
      input.value = index === q.choices.length ? '?' : String(index);
      input.checked = answers[current] === input.value;
      const label = element('label');
      const name = element('span');
      name.append(math(title));
      label.append(input, name);
      byId('answers').append(label);
    }
    byId('validation').textContent = '';
    byId('restart').hidden = !answers.some(answer => answer !== null);
    byId('resume-note').hidden = !resumed;
    if (resumed) byId('resume-note').textContent = 'Прогресс в этой вкладке сохранён. Можно продолжить с этого шага.';
    byId('submit').textContent = current === questions.length - 1 ? 'Посмотреть результат' : 'Дальше';
    byId('back').hidden = current === 0;
    if (moveFocus) byId('question').focus();
  }
  // A completed result belongs to this history entry. Opening the same link afresh starts a new check.
  const questionKey = JSON.stringify(questions.map(q => [q.prompt, q.choices, q.answer]));
  const trialStates = ['fresh', 'model', 'independent', 'after-model'];
  let trialState = 'fresh';
  let practiceOpened = false;
  function saveResult() {
    try {
      history.replaceState({...history.state, mathExamResult: {
        trackId, questionKey, answers: answers.slice(), trialState, practiceOpened
      }}, '');
    } catch (_) { /* The result still works in this document when history is unavailable. */ }
  }
  function readResult() {
    let saved;
    try { saved = history.state?.mathExamResult; } catch (_) { return false; }
    if (saved?.trackId !== trackId || saved.questionKey !== questionKey ||
        !Array.isArray(saved.answers) || saved.answers.length !== questions.length ||
        !saved.answers.every((a, i) => a === '?' || questions[i].choices.some((_, j) => a === String(j)))) return false;
    answers = saved.answers;
    trialState = trialStates.includes(saved.trialState) ? saved.trialState : 'fresh';
    practiceOpened = saved.practiceOpened === true;
    return true;
  }
  function decimalProbe() {
    const form = element('form');
    form.id = 'decimal-probe';
    form.innerHTML = `<label for="probe-answer">Какое число больше — 0,7 или 0,68?</label>
      <div class="probe-fields"><input id="probe-answer" type="text" maxlength="20" inputmode="decimal" autocomplete="off">
      <button type="submit">Проверить</button></div>
      <p id="probe-feedback" role="status" tabindex="-1"></p><div id="probe-squares" hidden></div>`;
    const squares = form.querySelector('#probe-squares');
    function showSquares() {
      if (!squares.childElementCount) {
        for (const [number, count] of [['0,7', 70], ['0,68', 68]]) {
          const figure = element('figure');
          const grid = element('div');
          grid.className = 'hundred-grid';
          grid.setAttribute('role', 'img');
          grid.setAttribute('aria-label', 'Закрашено ' + count + ' клеток из ста');
          for (let i = 0; i < 100; i++) {
            const cell = element('i');
            if (i < count) cell.className = 'filled';
            grid.append(cell);
          }
          figure.append(element('figcaption', number), grid);
          squares.append(figure);
        }
      }
      squares.hidden = false;
    }
    const field = form.querySelector('input');
    const feedback = form.querySelector('[role=status]');
    function render() {
      if (trialState === 'model' || trialState === 'after-model') showSquares();
      if (trialState === 'model') {
        feedback.textContent = 'Посмотри на два одинаковых квадрата. В каком закрашено больше сотых? Попробуй ещё раз.';
        field.value = '0,68';
      } else if (trialState !== 'fresh') {
        feedback.textContent = (trialState === 'independent' ? 'Верно с первой попытки. ' : 'Верно после работы с квадратами. ') +
          'В 0,7 — 70 сотых, а в 0,68 — 68 сотых.';
        field.value = '0,7';
        field.readOnly = true;
        form.querySelector('button').disabled = true;
      }
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (field.readOnly) return;
      const value = field.value.trim().replace(',', '.');
      if (!/^0?\.(?:70*|680*)$/.test(value)) {
        feedback.textContent = 'Введи одно из двух чисел. Можно использовать запятую или точку.';
        field.focus();
        return;
      }
      const bigger = /^0?\.7/.test(value);
      trialState = bigger ? (trialState === 'model' ? 'after-model' : 'independent') : 'model';
      render();
      saveResult();
      if (bigger) feedback.focus({preventScroll:true});
      else { field.focus(); field.select(); }
    });
    render();
    return form;
  }
  function report(restored = false) {
    byId('quiz').hidden = true;
    byId('report').hidden = false;
    byId('report-track').textContent = track.name + ' · Итог четырёх задач';
    const correct = questions.filter((q, i) => answers[i] === q.answer);
    const wrong = questions.find((q, i) => answers[i] !== '?' && answers[i] !== q.answer);
    const skipped = questions.find((q, i) => answers[i] === '?');
    const first = wrong || skipped;
    const comment = correct.length === 4 ? 'Все четыре ответа верны. Проверьте этот способ на новой задаче.'
      : answers.every(answer => answer === '?') ? 'Все четыре задачи пропущены. Выберите первый разбор и попробуйте вместе с ним.'
      : correct.length ? 'В этой пробе получились следующие шаги: ' + correct.map(q => q.step[0].toLocaleLowerCase('ru')).join(', ') + '.'
      : 'Пока трудно выбрать ответ. Ниже можно посмотреть каждый разбор и начать с одного шага.';
    byId('observation').textContent = comment + ' Четыре задачи помогают выбрать упражнение. Для оценки всей темы нужны другие примеры.';
    byId('step-title').textContent = first ? 'Первый шаг — ' + first.step[0].toLocaleLowerCase('ru') : 'Следующий шаг';
    const feedback = wrong && wrong.contrasts[answers[questions.indexOf(wrong)]];
    byId('step-why').replaceChildren(math(feedback || (first ? first.step[1] : 'Возьмите другую задачу и попробуйте объяснить ход решения своими словами.')));
    byId('practice').href = first ? first.step[2] : track.next[1];
    byId('practice').textContent = first ? 'Открыть бесплатное упражнение' : track.next[0];
    if (first?.step === steps.decimals[0]) {
      byId('practice').before(decimalProbe());
      byId('practice').textContent = 'Открыть полный разбор по Виленкину';
    }
    questions.forEach((q, i) => {
      const item = element('details');
      const state = answers[i] === '?' ? 'Пропущено' : answers[i] === q.answer ? 'Верно' : 'Стоит разобрать';
      const summary = element('summary', (i + 1) + '. ' + q.step[0] + ' · ' + state);
      const question = element('p');
      question.append(math(q.prompt));
      const chosen = element('p');
      if (answers[i] !== '?') chosen.append('Ваш ответ: ', math(q.choices[Number(answers[i])]));
      else chosen.textContent = 'Вы выбрали «Пока не знаю».';
      const reason = element('p');
      reason.append('Разбор: ', math(q.explain));
      item.append(summary, question);
      if (q.topic === 'table') item.append(tableModel());
      item.append(chosen);
      const contrast = q.contrasts[answers[i]];
      if (contrast) {
        const specific = element('p');
        specific.append(math(contrast));
        item.append(specific);
      }
      item.append(reason);
      byId('review').append(item);
    });
    byId('sample').textContent = '«Здравствуйте, Наталья Михайловна! Прошли диагностику (' + track.name + '). ' +
      (first ? 'Хотим разобрать, как ' + first.step[0].toLocaleLowerCase('ru') + '.' : 'Хотим попробовать следующую задачу с преподавателем.') + '»';
    if (!restored) {
      forgetDraft();
      saveResult();
      window.MathExamStudyEvents?.record('diagnostic_complete');
    }
    byId('report-title').focus();
  }
  byId('answer').addEventListener('change', event => {
    const choice = event.target;
    if (!choice.matches('input[type="radio"][name="choice"]:checked')) return;
    if (event.isTrusted && answers.every(answer => answer === null)) {
      window.MathExamStudyEvents?.record('diagnostic_start');
    }
    answers[current] = choice.value;
    persistDraft();
    resumed = false;
    byId('resume-note').hidden = true;
    byId('restart').hidden = false;
    byId('validation').textContent = '';
  });
  byId('answer').addEventListener('submit', event => {
    event.preventDefault();
    if (answers[current] === null) {
      byId('validation').textContent = 'Выберите ответ или «Пока не знаю».';
      byId('answers').querySelector('input').focus();
      return;
    }
    if (current === questions.length - 1) report();
    else { current++; persistDraft(); renderQuestion(); }
  });
  byId('back').addEventListener('click', () => { current--; persistDraft(); renderQuestion(); });
  byId('restart').addEventListener('click', () => {
    forgetDraft();
    answers = Array(questions.length).fill(null);
    current = 0;
    resumed = false;
    renderQuestion();
  });
  function recordPractice(event) {
    if (practiceOpened || !event.isTrusted || event.defaultPrevented ||
        (event.type === 'auxclick' && event.button !== 1)) return;
    practiceOpened = true;
    saveResult();
    window.MathExamStudyEvents?.record('diagnostic_practice_open');
  }
  byId('practice').addEventListener('click', recordPractice);
  byId('practice').addEventListener('auxclick', recordPractice);
  const contactGoals = new Map([
    ['https://t.me/ladynata3000', 'diagnostic_contact_telegram'],
    ['https://vk.ru/ladynata3000', 'diagnostic_contact_vk']
  ]);
  function recordContact(event) {
    if (!event.isTrusted || event.defaultPrevented || (event.type === 'auxclick' && event.button !== 1)) return;
    const link = event.target.closest('a[href]');
    const goal = link && contactGoals.get(link.href);
    if (goal) window.MathExamStudyEvents?.record(goal);
  }
  byId('report').addEventListener('click', recordContact);
  byId('report').addEventListener('auxclick', recordContact);
  byId('copy-message').addEventListener('click', async () => {
    const sample = byId('sample');
    try {
      await navigator.clipboard.writeText(sample.textContent.replace(/^«|»$/g, ''));
      byId('copy-status').textContent = 'Скопировано.';
    } catch (_) {
      const range = document.createRange();
      range.selectNodeContents(sample);
      const selection = window.getSelection();
      if (selection) { selection.removeAllRanges(); selection.addRange(range); }
      byId('copy-status').textContent = 'Скопируйте выделенную фразу вручную.';
    }
  });
  byId('intro').hidden = true;
  if (readResult()) {
    report(true);
  } else {
    byId('quiz').hidden = false;
    renderQuestion(false);
  }
})();
