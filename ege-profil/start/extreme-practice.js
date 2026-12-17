(function (root) {
  'use strict';
  // This practice has its own record. The original six task IDs are also used in
  // saved attempts, homework and the mixed checkpoint. Their meaning must stay stable.
  const key = 'mathexam.profileStart2027.extreme.v1';
  const tasks = [
    {
      formula: '5 − (x − 2)²', question: 'Найди точку максимума функции.',
      answer: 2, other: 5, point: true,
      hint: 'Когда квадрат в формуле становится нулём? Какую координату спрашивают?',
      solution: 'Квадрат неотрицателен. Только при x = 2 из пяти вычитается ноль. Максимум равен 5, а достигается он в точке x = 2. Ответ 2.'
    },
    {
      formula: '5 − (x − 2)²', question: 'Найди наибольшее значение этой функции на отрезке [−1; 3].',
      answer: 5, other: 2,
      hint: 'Сверь вопрос с первым заданием. Теперь нужно подставить найденный x в функцию.',
      solution: 'Вершина внутри отрезка. Сравним f(−1) = −4, f(2) = 5 и f(3) = 4. Самое большое значение равно 5.'
    },
    {
      formula: '3 ln(x − 3) − 3x + 9', question: 'Найди точку максимума функции.',
      answer: 4, other: -3, point: true, bound: 3,
      hint: 'Сначала запиши x − 3 > 0. В производной приведи 3/(x − 3) и −3 к общему знаменателю.',
      solution: 'При x > 3 производная f′(x) = 3/(x − 3) − 3 = 3(4 − x)/(x − 3). Знаменатель положителен. До 4 функция растёт, после 4 убывает. Поэтому x = 4 — точка максимума. При этом f(4) = −3. Ответ 4.'
    },
    {
      formula: '(4 − x) · e<sup>x − 3</sup>', question: 'Найди точку максимума функции.',
      answer: 3, other: 1, point: true,
      hint: 'Примени правило производной произведения. Вынеси экспоненту за скобки и вспомни её знак.',
      solution: 'Производная равна −e<sup>x − 3</sup> + (4 − x)e<sup>x − 3</sup> = (3 − x)e<sup>x − 3</sup>. Экспонента положительна. Знак меняется с плюса на минус при x = 3. Значение f(3) равно 1. Спрашивали точку. Ответ 3.'
    },
    {
      formula: 'x − 2 ln(x + 3)', question: 'Найди точку минимума функции.',
      answer: -1, point: true, bound: -3,
      hint: 'Аргумент логарифма должен быть положительным. Для минимума ищи переход от убывания к возрастанию.',
      solution: 'Область определения задаёт x > −3. Производная f′(x) = 1 − 2/(x + 3) = (x + 1)/(x + 3). На (−3; −1) производная отрицательна, на (−1; +∞) положительна. Точка минимума −1.'
    },
    {
      formula: '(x + 4) · e<sup>x + 5</sup>', question: 'Найди точку минимума функции.',
      answer: -5, other: -1, point: true,
      hint: 'Нуль функции и нуль производной могут различаться. Продифференцируй оба множителя по правилу произведения.',
      solution: 'Получим f′(x) = e<sup>x + 5</sup> + (x + 4)e<sup>x + 5</sup> = (x + 5)e<sup>x + 5</sup>. Экспонента положительна. Слева от −5 знак минус, справа плюс. В точке −5 функция достигает минимума −1. Ответ −5.'
    },
    {
      formula: '2 ln(x + 1) − x + 4', question: 'Найди наименьшее значение функции на отрезке [0; 0,5].',
      answer: 4, other: 0,
      hint: 'Проверь, попадает ли нуль производной внутрь отрезка. Если нет, выясни, как меняется функция.',
      solution: 'На отрезке x + 1 > 0. Производная f′(x) = 2/(x + 1) − 1 = (1 − x)/(x + 1) положительна на всём отрезке. Функция растёт. Меньшее значение на левом конце, f(0) = 2 ln 1 + 4 = 4. Ответ 4.'
    },
    {
      formula: 'e<sup>x − 2</sup> − x', question: 'Найди наименьшее значение функции на отрезке [0; 4].',
      answer: -1, other: 2,
      hint: 'Когда экспонента равна единице? Выясни, как меняется знак производной, и вернись к исходной формуле.',
      solution: 'Производная f′(x) = e<sup>x − 2</sup> − 1. На [0; 2) она отрицательна, на (2; 4] положительна. Функция убывает до 2 и затем возрастает. Оба конца выше. Подставим x = 2 и получим f(2) = 1 − 2 = −1. Ответ −1.'
    }
  ];
  function read(raw) {
    try {
      const state = JSON.parse(raw);
      if (state && typeof state.results === 'string' && /^[sh]*$/.test(state.results) &&
          state.results.length <= tasks.length && typeof state.help === 'boolean') return state;
    } catch (_) { /* Private browsing may disable storage. */ }
    return {results:'', help:false};
  }
  function mount(head) {
    if (!head || head.querySelector('[data-extreme]')) return;
    const box = document.createElement('section');
    box.className = 'panel micro-support';
    box.dataset.extreme = '';
    box.setAttribute('aria-label', 'Практикум по экстремумам');
    head.querySelector('.lead').after(box);
    let raw, locked = false;
    const note = document.createElement('p');
    note.hidden = true;
    note.className = 'small';
    note.dataset.storage = '';
    note.setAttribute('role','status');
    box.after(note);
    function warn(message) {
      locked = true;
      note.hidden = false;
      note.textContent = message;
    }
    const localOnly = 'Прогресс доступен только на этом экране.';
    try { raw = root.localStorage.getItem(key); } catch (_) { warn(localOnly); }
    const state = read(raw);
    function save() {
      if (locked) return;
      try {
        if (root.localStorage.getItem(key) !== raw) {
          warn('В другой вкладке есть изменения. Здесь можно продолжать без сохранения. Чтобы увидеть сохранённые результаты, обнови страницу.');
          return;
        }
        const nextRecord = JSON.stringify(state);
        root.localStorage.setItem(key, nextRecord);
        raw = nextRecord;
      } catch (_) { warn(localOnly); }
    }
    function render(focus) {
      const n = state.results.length;
      if (n === tasks.length) {
        const first = state.results.split('s').length - 1;
        box.innerHTML = '<h2 tabindex="-1">Практикум завершён</h2><p>С первой попытки без помощи — ' +
          first + ' из ' + n + '. С разбором или после ошибки — ' + (n - first) + '.</p>' +
          '<p>Для точки запиши x. Для значения вычисли f(x). В задаче на отрезке проверь его концы.</p>' +
          '<button type="button" class="button quiet">Пройти эти вопросы ещё раз</button>';
        box.querySelector('button').onclick = () => {
          state.results = ''; state.help = false; render(true); save();
        };
        if (focus) box.querySelector('h2').focus();
        return;
      }
      const t = tasks[n];
      box.innerHTML = '<p class="eyebrow">Практикум · ' + (n + 1) + ' из ' + tasks.length + '</p>' +
        '<p id="extreme-formula" tabindex="-1"><strong>f(x) = ' + t.formula + '</strong></p>' +
        '<form><label for="extreme-answer">' + t.question + '</label>' +
        '<div class="actions"><input id="extreme-answer" aria-describedby="extreme-formula" size="8" maxlength="24" autocomplete="off" inputmode="decimal" placeholder="Ответ">' +
        '<button type="button" class="button quiet" data-sign aria-label="Сменить знак">±</button>' +
        '<button class="button" type="submit">Проверить</button></div></form>' +
        '<div class="feedback" role="status"></div><div class="actions" data-support>' +
        '<button class="button quiet" type="button" data-hint>Подсказка</button>' +
        '<button class="button quiet" type="button" data-show>Разобрать</button></div>' +
        '<button class="button" type="button" data-next hidden>' + (n === tasks.length - 1 ? 'Итоги' : 'Дальше →') + '</button>' +
        '<p class="small">Отдельная тренировка. Основные задания — ниже.</p>';
      const find = s => box.querySelector(s), form = find('form'), input = find('input'), feedback = find('[role=status]'), next = find('[data-next]');
      function support(message) {
        state.help = true; save();
        feedback.className = 'feedback'; feedback.textContent = message;
        root.ProfileSolutions?.formatFractions(feedback);
      }
      function finish(show) {
        if (!next.hidden) return;
        state.results += show || state.help ? 'h' : 's';
        state.help = false; save();
        feedback.className = show ? 'feedback' : 'feedback good';
        feedback.innerHTML = (show ? '<strong>Разбор.</strong> ' : '<strong>Верно.</strong> ') + t.solution;
        find('[data-support]').hidden = true; form.hidden = true;
        root.ProfileSolutions?.formatFractions(feedback);
        next.hidden = false; next.focus();
      }
      find('[data-sign]').onclick = () => {
        input.value = /^[-−]/.test(input.value) ? input.value.slice(1) : '-' + input.value;
        input.focus();
      };
      find('[data-hint]').onclick = () => support(t.hint);
      find('[data-show]').onclick = () => finish(true);
      form.onsubmit = event => {
        event.preventDefault();
        const value = input.value.trim().replace('−', '-').replace(',', '.');
        if (!/^[+-]?\d+(?:\.\d+)?$/.test(value)) {
          feedback.textContent = 'Введи одно число. Можно с десятичной запятой.'; return;
        }
        const x = Number(value);
        const exactInteger = !/\.\d*[1-9]/.test(value);
        if (x === t.answer && exactInteger) return finish(false);
        if (x === t.other && exactInteger) support(t.point ? 'Это значение функции. Где на оси x оно достигается?' :
          'Это координата x. Подставь её в исходную функцию и найди y.');
        else if (t.bound !== undefined && x <= t.bound) support('При таком x аргумент логарифма неположителен. Начни с области определения.');
        else support('Попробуй ещё раз. ' + t.hint);
        input.select();
      };
      next.onclick = () => render(true);
      if (focus) find('#extreme-formula').focus();
    }
    render(false);
  }
  root.ProfileExtremePractice = {mount};
})(globalThis);
