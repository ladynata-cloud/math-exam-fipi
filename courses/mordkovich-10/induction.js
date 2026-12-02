'use strict';
(() => {
  const activity = document.getElementById('induction-practice');
  if (!activity) return;
  const fields = (items) => items.map(([id, label]) =>
    '<label>' + label + ' <input id="ind-' + id + '" type="text" inputmode="numeric" maxlength="6" autocomplete="off"></label>').join('');
  const check = '<button type="submit">Проверить вычисления</button><p role="status"></p>';
  const exercise = document.createElement('div');
  exercise.className = 'ind-content';
  exercise.innerHTML = `
    <h3>Сумма первых чётных чисел</h3>
    <p class="ind-formula">2 + 4 + … + 2n = n(n + 1)</p>
    <h4>1. С чего начать?</h4>
    <form data-part="base"><p>Положи n = 1. Вычисли каждую сторону отдельно.</p>
      ${fields([['first','Первое слагаемое'],['product','Произведение n(n + 1)']])}${check}</form>
    <h4>2. Дострой прямоугольник</h4>
    <p>Пусть для k сумма равна площади прямоугольника со сторонами k и k + 1. Как получить прямоугольник для k + 1?</p>
    <label>Значение k <output id="ind-k-value"></output><input id="ind-k" type="range" min="1" max="8" value="3"></label>
    <div class="ind-model"><svg viewBox="0 0 260 230" role="img" aria-labelledby="ind-caption"></svg></div>
    <p id="ind-caption"></p><button type="button" id="ind-next"></button>
    <form data-part="step"><p>Запиши число добавленных клеток в виде <b>ak + b</b> для произвольного k.</p>
      ${fields([['a','Коэффициент a'],['b','Свободный член b']])}${check}</form>
    <label>Объясни, почему полосы покрывают все новые клетки ровно один раз и дают следующее слагаемое. Как из предположения для k и проверенной базы следует формула для всех n ≥ 1?
      <textarea id="ind-reason" rows="4" maxlength="5000"></textarea></label>
    <h4>3. Найди ошибку</h4>
    <p>Одноклассник заменил правую часть на <b>n(n + 1) + 1</b>. Он заметил, что при переходе постоянная прибавка сокращается, и объявил формулу верной. Проверь n = 1.</p>
    <form data-part="trap">${fields([['even','Сумма слева'],['offset','Выражение справа']])}${check}</form>
    <label>Какую часть доказательства пропустил одноклассник?
      <textarea id="ind-trap-reason" rows="3" maxlength="5000"></textarea></label>
    <details class="ind-transfer"><summary>4. Самостоятельный перенос</summary>
      <p>На следующем занятии проверь утверждение для натуральных n.</p>
      <p class="ind-formula">1 + 3 + … + (2n − 1) = n² + 4</p>
      <form data-part="transfer"><p>Найди контрпример при n = 1. Затем вырази приращение правой части в виде ak + b.</p>
      ${fields([['odd','Сумма слева'],['square','Выражение справа'],['odd-a','Коэффициент a'],['odd-b','Свободный член b']])}${check}</form>
      <label>Сопоставь приращение со следующим нечётным числом. Что можно заключить об исходном утверждении и почему?
        <textarea id="ind-transfer-reason" rows="4" maxlength="5000"></textarea></label>
    </details>
    <p>Обоснование читает учитель. Числовая проверка относится только к вычислениям.</p>
    <p id="ind-save" role="status"></p>
    <button type="button" id="ind-print">Распечатать работу</button>`;
  if (!activity.hasAttribute('data-offline')) {
    const download = document.createElement('a');
    download.href = '/downloads/individual-practice/mordkovich10-induction.zip';
    download.textContent = 'Скачать упражнение и две тетради PDF (ZIP)';
    const linkParagraph = document.createElement('p');
    linkParagraph.append(download);
    exercise.append(linkParagraph);
  }
  activity.append(exercise);
  const get = id => exercise.querySelector('#ind-' + id);
  const key = 'mathexam.mordkovich10.induction.draft.v1';
  const inputs = [...exercise.querySelectorAll('input[type="text"],textarea')];
  try {
    const draft = JSON.parse(localStorage.getItem(key) || '{}');
    for (const input of inputs) if (typeof draft?.[input.id] === 'string') input.value = draft[input.id].slice(0,input.maxLength);
  } catch { get('save').textContent = 'Локальная запись недоступна. Работу можно распечатать.'; }
  exercise.addEventListener('input', event => {
    if (!inputs.includes(event.target)) return;
    const feedback = event.target.closest('form')?.querySelector('[role="status"]');
    if (feedback) feedback.textContent = '';
    try {
      localStorage.setItem(key, JSON.stringify(Object.fromEntries(inputs.map(input => [input.id, input.value]))));
      get('save').textContent = 'Черновик сохранён в этом браузере.';
    } catch { get('save').textContent = 'Запись недоступна. Работу можно распечатать.'; }
  });

  let stage = 0;
  const grid = exercise.querySelector('svg');
  function draw() {
    const k = Number(get('k').value);
    get('k-value').textContent = k;
    const cells = [];
    for (let y = 0; y < k + 1; y++) {
      for (let x = 0; x < k + 2; x++) {
        const strip = x === k + 1 ? 2 : y === k ? 1 : 0;
        if (strip > stage) continue;
        cells.push('<rect x="' + (x * 24 + 6) + '" y="' + (y * 24 + 6) + '" width="24" height="24" fill="' +
          ['#d6dee7','#ffe0a0','#b2e3db'][strip] + '" stroke="#253547"/>');
        if (strip === 1) cells.push('<path d="M' + (x*24+11) + ' ' + (y*24+18) + 'h14" stroke="#694419" stroke-width="2"/>');
        if (strip === 2) cells.push('<circle cx="' + (x*24+18) + '" cy="' + (y*24+18) + '" r="3" fill="#14574c"/>');
      }
    }
    grid.setAttribute('viewBox', '0 0 ' + ((k+2)*24+12) + ' ' + ((k+1)*24+12));
    grid.innerHTML = cells.join('');
    get('caption').textContent = ['Исходная фигура: ' + k + ' ряд., по ' + (k+1) + ' кл.',
      'Снизу появилась строка со штрихами шириной со старый прямоугольник.',
      'Справа появился столбец с точками на всю новую высоту. Угловая клетка входит в столбец.'][stage];
    get('next').textContent = ['Добавить строку','Добавить столбец','Вернуться к исходной фигуре'][stage];
  }
  get('k').addEventListener('input', draw);
  get('next').addEventListener('click', () => { stage = (stage+1)%3; draw(); });
  draw();

  const parts = {
    base: [['first',2,'Оставь только первое чётное число.'],['product',2,'Подставь единицу в оба множителя.']],
    step: [['a',2,'Сколько отдельных полос зависит от k?'],['b',2,'Запиши длину каждой полосы через k и сложи постоянные части.']],
    trap: [['even',2,'При одном слагаемом сумма совпадает с первым чётным числом.'],['offset',3,'Вычисли произведение, затем добавь постоянную.']],
    transfer: [['odd',1,'При n = 1 в сумме одно нечётное число.'],['square',5,'Возведи единицу в квадрат и прибавь сдвиг.'],
      ['odd-a',2,'Раскрой (k + 1)² и вычти k².'],['odd-b',1,'Проверь постоянный член после вычитания.']]
  };
  for (const form of exercise.querySelectorAll('form')) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const feedback = form.querySelector('[role="status"]');
      for (const [id,expected,hint] of parts[form.dataset.part]) {
        const input = get(id);
        const value = input.value.trim();
        if (!/^[+-]?\d+$/.test(value) || Number(value) !== expected) {
          feedback.textContent = value ? hint : 'Заполни поле «' + input.parentElement.firstChild.textContent.trim() + '».';
          input.focus();
          return;
        }
      }
      feedback.textContent = 'Вычисления верны.';
    });
  }
  const transfer = exercise.querySelector('.ind-transfer');
  let wasOpen = false;
  window.addEventListener('beforeprint', () => {
    wasOpen = transfer.open;
    transfer.open = true;
    for (const input of inputs) {
      const answer = document.createElement('span');
      answer.className = 'ind-print-answer';
      answer.textContent = input.value || '________________';
      input.after(answer);
    }
  });
  window.addEventListener('afterprint', () => {
    transfer.open = wasOpen;
    for (const node of exercise.querySelectorAll('.ind-print-answer')) node.remove();
  });
  get('print').addEventListener('click', () => window.print());
})();
