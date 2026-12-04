'use strict';

function revealGrade() {
  const destination = document.getElementById(location.hash.slice(1));
  if (destination?.matches('details.term')) destination.open = true;
  if (destination?.matches('details.practice')) {
    destination.closest('.term').open = true;
    destination.open = true;
    destination.scrollIntoView();
  }
}
window.addEventListener('hashchange', revealGrade);

function matches(value, expected) {
  // Fractions and decimal literals use exact rational arithmetic. Keep the
  // atlas expression parser for arithmetic such as (360−84)/2.
  if (/^[+−–-]?(?:\d+[.,]?\d*|[.,]\d+)(?:\s*\/\s*\d+)?$/.test(value.trim())) {
    return PetersonMath.equal(value.replace(/–/g, '-'), expected);
  }
  try {
    const answer = GeoTasks.number(value);
    const target = GeoTasks.number(String(expected));
    return Math.abs(answer - target) <= 4 * Number.EPSILON * Math.max(1, Math.abs(target));
  } catch { return false; }
}

// The existing semester checkpoint keeps its ID and saved answers. Its diagram
// follows the active question; an inverse problem has an independent record.
function addSineWorkshop(form) {
  form.parentElement.id = 'sinus-kosinus';
  const figure = document.createElement('figure');
  figure.className = 'sine-model';
  figure.innerHTML = `
    <svg viewBox="0 0 264 180" role="img" aria-labelledby="sine-model-title">
      <title id="sine-model-title">Треугольник ABC. Прямой угол в C, AC = 8, BC = 6, AB = 10.</title>
      <g fill="none" stroke="currentColor" stroke-width="3">
        <path data-edge="AC" d="M48 140H208"/><path data-edge="BC" d="M48 20V140"/>
        <path data-edge="AB" d="M208 140L48 20"/>
        <path d="M48 128H60V140" stroke-width="2"/>
        <path class="sine-angle" data-angle="A" d="M180 140A28 28 0 0 1 185.6 123.2"/>
        <path class="sine-angle" data-angle="B" d="M48 48A28 28 0 0 0 70.4 36.8" hidden/>
      </g>
      <g fill="currentColor" font-size="16">
        <text x="215" y="149">A</text><text x="30" y="21">B</text><text x="28" y="153">C</text>
        <text x="124" y="161">8</text><text x="25" y="86">6</text><text x="132" y="73">10</text>
      </g>
    </svg>
    <figcaption>Какая сторона лежит напротив угла <strong data-vertex>A</strong>?</figcaption>
    <div class="sine-choices" role="group" aria-label="Выбрать сторону">
      <button type="button" data-side="AC">AC</button>
      <button type="button" data-side="AB">AB</button>
      <button type="button" data-side="BC">BC</button>
    </div>
    <p data-observation role="status"></p>`;
  form.before(figure);

  const transfer = document.createElement('section');
  transfer.className = 'sine-transfer';
  transfer.hidden = true;
  transfer.innerHTML = `
    <h4>Примени без чертежа</h4>
    <p>В треугольнике PQR угол Q прямой. Гипотенуза PR равна 26 см,
      sin R = <math aria-label="пять тринадцатых"><mfrac><mn>5</mn><mn>13</mn></mfrac></math>.</p>
    <form data-checkpoint="8-67-inverse">
      <div class="step" data-answer="10"><label>Найди длину PQ в сантиметрах.
        <input type="text" required autocomplete="off" size="12"></label>
        <button type="submit">Проверить шаг</button>
        <p class="hint" hidden>PQ лежит напротив угла R. Какую долю гипотенузы составляет этот катет?</p>
      </div>
      <div class="step" data-answer="12/13"><label>Чему равен cos R? Введи точное значение.
        <input type="text" required autocomplete="off" size="12"></label>
        <button type="submit">Проверить шаг</button>
        <p class="hint" hidden>Какой катет касается вершины R? Найди его по теореме Пифагора, затем сравни с гипотенузой.</p>
      </div>
      <p class="feedback" role="status"></p><button type="reset" hidden>Повторить обратную задачу</button>
    </form>`;
  form.parentElement.append(transfer);
  return {figure, transfer};
}

function sineError(checkpoint, step, value) {
  if (checkpoint === '8-67') {
    const angle = step === 0 ? 'A' : 'B';
    const opposite = step === 0 ? 6 : 8;
    const adjacent = step === 0 ? 8 : 6;
    if (matches(value, adjacent + '/10')) return 'Ты взял катет, который касается вершины ' + angle + '. Выбери на чертеже сторону, которая через неё не проходит.';
    if (matches(value, '10/' + opposite)) return 'Получилось больше единицы. Катет короче гипотенузы. Какая длина должна быть в знаменателе?';
    if (matches(value, opposite + '/' + adjacent)) return 'Здесь сравниваются два катета. Найди на чертеже сторону напротив прямого угла: с ней сравнивают катет в определении синуса.';
    if (matches(value, opposite)) return 'Это длина нужного катета. Синус показывает, какую долю гипотенузы он составляет.';
  }
  if (checkpoint === '8-67-inverse') {
    if (step === 0 && matches(value, '5/13')) return 'Ты записал долю, а вопрос о длине. Как получить часть от 26 см?';
    if (step === 0 && matches(value, '26')) return '26 см — вся гипотенуза. У катета PQ длина меньше. Найди пять тринадцатых от целой длины.';
    if (step === 1 && matches(value, '24')) return '24 см — длина нужного катета. Косинус сравнивает две длины: какую сторону взять в знаменатель?';
    if (step === 1 && matches(value, '13/12')) return 'Такое отношение больше единицы. Какая сторона в прямоугольном треугольнике длиннее любого катета?';
    if (step === 1 && matches(value, '5/13')) return 'Это синус угла R: в числителе катет напротив R. Какой катет образует угол R вместе с PR?';
  }
  return '';
}

const sineForm = document.querySelector('form[data-checkpoint="8-67"]');
const workshop = sineForm && addSineWorkshop(sineForm);

for (const form of document.querySelectorAll('.practice form[data-checkpoint]')) {
  const steps = [...form.querySelectorAll('.step')];
  const feedback = form.querySelector('.feedback');
  const retry = form.querySelector('[type="reset"]');
  const example = form.parentElement.querySelector('details');
  const key = 'mathexam.pogorelov.semester.' + form.dataset.checkpoint;
  let answers = [];
  let assisted = false;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && Array.isArray(saved.answers) && saved.answers.length <= steps.length &&
        saved.answers.every((value, i) => typeof value === 'string' && matches(value, steps[i].dataset.answer))) {
      answers = saved.answers;
      assisted = saved.assisted === true;
    }
  } catch { /* Practice also works without storage. */ }

  function save() {
    try { localStorage.setItem(key, JSON.stringify({answers, assisted})); } catch { /* Optional. */ }
  }

  function render() {
    const current = answers.length;
    retry.hidden = current < steps.length;
    steps.forEach((step, index) => {
      const input = step.querySelector('input');
      step.hidden = index > current;
      input.readOnly = index < current;
      input.disabled = index > current;
      if (index < current) input.value = answers[index];
      step.querySelector('button').hidden = index !== current;
    });
    if (form === sineForm) {
      const {figure, transfer} = workshop;
      const angle = current === 0 ? 'A' : 'B';
      figure.querySelector('[data-vertex]').textContent = angle;
      for (const arc of figure.querySelectorAll('[data-angle]')) arc.toggleAttribute('hidden', arc.dataset.angle !== angle);
      for (const edge of figure.querySelectorAll('[data-edge]')) edge.classList.remove('sine-picked');
      figure.querySelector('[data-observation]').textContent = '';
      figure.querySelector('.sine-choices').hidden = current === steps.length;
      figure.querySelector('figcaption').hidden = current === steps.length;
      transfer.hidden = current < steps.length;
    }
    if (current === steps.length) {
      feedback.textContent = 'Оба шага верны. ' + (assisted ? 'Задача решена с помощью.' : 'Ты решил задачу самостоятельно.');
    } else if (current === 1) feedback.textContent = 'Первый шаг верен.';
    else feedback.textContent = '';
  }
  render();

  if (form === sineForm) {
    workshop.figure.addEventListener('click', event => {
      const side = event.target.closest('button[data-side]')?.dataset.side;
      if (!side || answers.length === steps.length) return;
      const angle = answers.length === 0 ? 'A' : 'B';
      const message = side === 'AB' ? 'AB лежит напротив прямого угла C. Это гипотенуза. Найди катет напротив отмеченной вершины.'
        : side.includes(angle) ? 'Сторона ' + side + ' проходит через вершину ' + angle + '. Нужна сторона напротив неё.'
        : 'Верно: ' + side + ' не проходит через вершину ' + angle + '. Теперь запиши отношение катета к гипотенузе.';
      for (const edge of workshop.figure.querySelectorAll('[data-edge]')) edge.classList.toggle('sine-picked', edge.dataset.edge === side);
      workshop.figure.querySelector('[data-observation]').textContent = message;
      assisted = true;
      save();
    });
  }
  example?.addEventListener('toggle', () => {
    if (example.open && answers.length < steps.length) { assisted = true; save(); }
  });
  form.addEventListener('reset', () => {
    answers = [];
    assisted = false;
    if (example) example.open = false;
    save();
    steps.forEach(step => step.querySelector('input').removeAttribute('aria-invalid'));
    render();
    steps[0].querySelector('input').focus();
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const step = steps[answers.length];
    if (!step) return;
    const input = step.querySelector('input');
    const correct = matches(input.value, step.dataset.answer);
    input.setAttribute('aria-invalid', String(!correct));
    if (!correct) {
      assisted = true;
      save();
      feedback.textContent = sineError(form.dataset.checkpoint, answers.length, input.value) || step.querySelector('.hint').textContent;
      input.focus();
      return;
    }
    assisted ||= Boolean(example?.open);
    answers.push(input.value.trim());
    save();
    render();
    if (answers.length < steps.length) steps[answers.length].querySelector('input').focus();
  });
}

revealGrade();
