// The only HTML interpolated here comes from the author modules. Drafts stay in form controls.
const paragraphs = lines => lines.map(s => `<p>${s}</p>`).join('');
const stages = [['try','Опыт'], ['steps','По шагам'], ['solve','Самостоятельно'], ['again','Повторение']];
const model = lines => `<details class="pw-model"><summary>Сравнить с полным решением</summary>
  ${paragraphs(lines)}</details>`;

function question(task) {
  const box = document.createElement('div');
  box.className = 'pw-question';
  box.innerHTML = `<h3 tabindex="-1">${task.ask}</h3>
    <div class="pw-choices">${task.options.map(option =>
      `<button type="button" aria-pressed="false">${option}</button>`).join('')}</div>
    <div class="pw-feedback" role="status"></div>
    <details class="pw-tip"><summary>Подсказка</summary><p>${task.hint}</p></details>`;
  const buttons = box.querySelectorAll('button');
  const feedback = box.querySelector('.pw-feedback');
  buttons.forEach((b, i) => b.addEventListener('click', () => {
    buttons.forEach(btn => btn.setAttribute('aria-pressed', btn === b));
    const ok = i === task.correct;
    feedback.classList.toggle('pw-right', ok);
    feedback.textContent = (ok ? 'Верно. ' : 'Проверь ещё раз. ') + task.feedback[i];
    const hint = box.querySelector('details');
    hint.open = false;
    hint.hidden = ok;
    feedback.scrollIntoView({block:'nearest'});
  }));
  return box;
}

function guide(column, task) {
  const questions = task.steps.map(question);
  column.innerHTML = `<nav class="pw-steps" aria-label="Шаги решения">
    ${questions.map((_,i) => `<button type="button" aria-label="Шаг ${i+1}">${i+1}</button>`).join('')}
    </nav>
    <div class="pw-current"></div><button type="button" class="pw-forward">Дальше →</button>
    <p class="pw-progress" role="status"></p>
    <details class="pw-critique"><summary>Найди ошибку в рассуждении</summary>
      <p>${task.critique[0]}</p><p>${task.critique[1]}</p>
      <details><summary>Сверить своё объяснение</summary><p>${task.critique[2]}</p></details>
    </details>${model(task.solution)}`;
  const buttons = [...column.querySelectorAll('.pw-steps button')];
  const next = column.querySelector('.pw-forward');
  const seen = new Set();
  let active;
  function refresh() {
    const skipped = [], retry = [];
    questions.forEach((q,i) => {
      const attempted = q.querySelector('[aria-pressed=true]');
      const right = !!q.querySelector('.pw-right');
      const status = right ? 'верно' : attempted ? 'проверь ещё раз' :
        seen.has(i) && i !== active ? 'пропущен' : '';
      if (!right && attempted) retry.push(i+1);
      else if (status === 'пропущен') skipped.push(i+1);
      buttons[i].setAttribute('aria-label', 'Шаг ' + (i+1) + (status ? ', ' + status : ''));
      buttons[i].setAttribute('aria-current', i === active ? 'step' : 'false');
      buttons[i].classList.toggle('pw-done', right);
    });
    column.querySelector('.pw-progress').textContent = [
      retry.length ? 'Проверь шаги ' + retry.join(', ') + '.' : '',
      skipped.length ? 'Без ответа — ' + skipped.join(', ') + '.' : '',
      buttons.every(b => b.classList.contains('pw-done'))
        ? 'Ход решения собран. Запиши доказательство целиком, затем сверь его с образцом.' : ''
    ].filter(Boolean).join(' ');
    next.textContent = questions[active].querySelector('.pw-right') ? 'Следующий шаг →' : 'Пропустить шаг →';
  }
  function show(i, focus = true) {
    if (i > active) for (let j = active; j < i; j++) seen.add(j);
    active = i;
    seen.add(i);
    column.querySelector('.pw-current').replaceChildren(questions[i]);
    column.querySelectorAll('details').forEach(section => { section.open = false; });
    next.hidden = i === questions.length - 1;
    refresh();
    if (focus) {
      questions[i].querySelector('h3').focus({preventScroll:true});
      column.scrollIntoView({block:'start'});
    }
  }
  buttons.forEach((b,i) => b.addEventListener('click', () => show(i)));
  questions.forEach(q => q.addEventListener('click', event => {
    if (event.target.closest('button')) refresh();
  }));
  next.addEventListener('click', () => show(active + 1));
  show(0, false);
}

// Match exact rational values and the bounded intervals used in these exercises.
function interval(value) {
  const s = value.replaceAll('а','a').replace(/^(a∈|a=)/,'').replaceAll('<=','≤').replaceAll('>=','≥');
  let m = /^([[(])(-?\d+)[;,](-?\d+)([)\]])$/.exec(s);
  if (m) return m[1]+m[2]+';'+m[3]+m[4];
  m = /^(-?\d+)([<≤])a([<≤])(-?\d+)$/.exec(s);
  if (m) return (m[2]==='≤'?'[':'(')+m[1]+';'+m[4]+(m[3]==='≤'?']':')');
  m = /^(-?\d+)([>≥])a([>≥])(-?\d+)$/.exec(s);
  if (m) return (m[3]==='≥'?'[':'(')+m[4]+';'+m[1]+(m[2]==='≥'?']':')');
  return null;
}

function rational(value) {
  const m = /^([+-]?\d+)(?:\/(\d+)|[.,](\d+))?$/.exec(value);
  if (!m || (m[2] && BigInt(m[2]) === 0n)) return null;
  return [BigInt(m[1]+(m[3] || '')), BigInt(m[2] || 1) * 10n**BigInt(m[3]?.length || 0)];
}

export function checkAnswer(task, raw) {
  const value = raw.trim().replaceAll('−','-').replaceAll('⁄','/').replace(/\s*([;,()\[\]<>≥≤=∈/])\s*/g,'$1');
  if (!value) return [false, 'Впиши свой ответ. Можно сначала решить задачу в тетради.'];
  const range = !!interval(task.answer);
  const x = range ? interval(value) : rational(value);
  function matches(key) {
    if (range) return x && x === interval(key);
    const y = rational(key);
    return x && y && x[0]*y[1] === y[0]*x[1];
  }
  if (matches(task.answer)) return [true, 'Ответ совпал. Проверь по образцу, все ли переходы в твоём решении обоснованы.'];
  for (const [key,help] of Object.entries(task.mistakes)) {
    if (key === value || matches(key)) return [false, help];
  }
  if (!x) return [false, range ?
    'Запиши один промежуток, например [0; 3), или неравенство вида 0 ≤ a < 3.' :
    'Введи одно число или дробь со знаком / и ненулевым знаменателем.'];
  return [false, range ? 'Проверь обе границы по отдельности. Сколько решений получается на каждой из них?' :
    'Ответ пока не совпал. Проверь, какую величину нужно найти. Ниже можно открыть подсказку.'];
}
function written(column, task) {
  column.innerHTML = `<h3>Запиши решение всех пунктов</h3>
    <p>Пиши в тетради или здесь. Черновик исчезнет при перезагрузке.</p>
    <form autocomplete="off">
      <textarea rows="4" class="ym-disable-keys" spellcheck="false" aria-label="Черновик решения" placeholder="Моё рассуждение"></textarea>
      <label>${task.label}
        <input class="ym-disable-keys" type="text" maxlength="40" autocapitalize="off" spellcheck="false">
      </label>
      <button type="submit" class="pw-primary">Проверить ответ</button>
    </form>
    <div class="pw-feedback" role="status"></div>
    <div class="pw-hints">${task.hints.map((hint,i) =>
      `<details class="pw-tip"><summary>Подсказка ${i+1}</summary><p>${hint}</p></details>`).join('')}</div>
    <p class="pw-assisted" role="status"></p>
    ${model(task.solution)}
    <details class="pw-check"><summary>Проверить своё доказательство</summary>
      <p>Сравни с образцом или объясни свой способ учителю. Отметь то, что можешь обосновать.</p>
      ${task.checklist.map(item => `<label><input type="checkbox">${item}</label>`).join('')}
      <p class="pw-review" role="status"></p>
    </details>
    <button class="pw-retry" type="button">Закрыть помощь и ввести ответ заново</button>`;
  const form = column.querySelector('form');
  const input = form.querySelector('input');
  const feedback = column.querySelector('.pw-feedback');
  const tips = [...column.querySelectorAll('.pw-tip')];
  const assisted = column.querySelector('.pw-assisted');
  const checkboxes = [...column.querySelectorAll('[type=checkbox]')];
  const review = column.querySelector('.pw-review');
  const used = new Set();
  function clearReview() {
    checkboxes.forEach(b => { b.checked = false; });
    review.textContent = '';
  }
  checkboxes.forEach(b => b.addEventListener('change', () => {
    review.textContent = checkboxes.every(c => c.checked)
      ? 'Самопроверка завершена. Закрой образец и объясни самый трудный переход своими словами.'
      : 'Вернись к пропущенным пунктам и дополни решение.';
  }));
  column.querySelectorAll('details').forEach(section => {
    section.addEventListener('toggle', () => {
      if (!section.open) return;
      used.add(section);
      const help = [];
      if (tips.some(t => used.has(t))) help.push('подсказки');
      if (used.has(column.querySelector('.pw-model'))) help.push('разбор решения');
      if (used.has(column.querySelector('.pw-check'))) help.push('вопросы для самопроверки');
      assisted.textContent = 'Помощь при решении — ' + help.join(', ') + '.';
    });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const [ok, message] = checkAnswer(task, input.value);
    feedback.classList.toggle('pw-right', ok);
    feedback.textContent = message;
    if (!ok) input.select();
    feedback.scrollIntoView({block:'nearest'});
  });
  form.addEventListener('input', () => {
    feedback.textContent = '';
    feedback.classList.remove('pw-right');
    clearReview();
  });
  column.querySelector('.pw-retry').addEventListener('click', () => {
    column.querySelectorAll('details').forEach(d => { d.open = false; });
    input.value = '';
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus();
  });
}

export function createWorkshop(data, n, url, course) {
  const {lesson} = data;
  const root = document.createElement('div');
  root.innerHTML = `<header class="pw-head">
      <a data-practice href="${url()}">← К заданию № ${n}</a>
      <span>Профильный ЕГЭ · Авторские задачи</span>
    </header>
    <h2 tabindex="-1">${lesson.title}</h2>
    <p class="pw-goal">${lesson.goal}</p>
    <nav class="pw-stages" aria-label="Этапы занятия">
      ${stages.map(([id,label],i) =>
        `<a data-practice href="${url(id)}"><span>${i+1}</span> ${label}</a>`).join('')}
    </nav>
    <div class="pw-body"></div>
    <nav class="pw-links" aria-label="Продолжить в курсе">
      <h3>Ещё задачи № ${n}</h3>
      ${lesson.links.map(link => `<a href="${link.href}">${link.label} →</a>`).join('')}
      <a href="${course}">Все темы номера →</a>
    </nav>`;
  const tabs = [...root.querySelectorAll('.pw-stages a')];
  const body = root.querySelector('.pw-body');
  const screens = new Map();
  function build(stage) {
    const screen = document.createElement('div');
    screen.dataset.stage = stage;
    const key = {try:'experiment', steps:'guided', solve:'independent', again:'transfer'}[stage];
    const task = lesson[key];
    const isLab = stage === 'try';
    const drawing = isLab ? '' : data.diagram?.(key);
    const next = {
      try:['steps','Разобрать задачу по шагам'],
      steps:['solve','Решить новую задачу'],
      solve:['again','Открыть задачу для повторения'],
      again:['try','Вернуться к опыту']
    }[stage];
    screen.innerHTML = `<div class="pw-columns">
        <div class="pw-source">
          <h3>${isLab ? 'Проведи опыт' : stage === 'again' ? 'Задача для повторения' : 'Условие'}</h3>
          ${isLab ? `<p>${task.intro}</p>` : paragraphs(task.problem)}
          ${drawing || isLab ? `<div class="at-pad pw-pad">${drawing}</div>` : ''}
          ${task.recall ? `<details class="pw-recall"><summary>${task.recall[0]}</summary>${paragraphs(task.recall.slice(1))}</details>` : ''}
        </div>
        <div class="pw-action"></div>
      </div>
      <div class="pw-bottom">
        ${stage === 'solve' ? '<p>Через несколько дней вернись к этой теме. В следующей задаче меняется условие.</p>' : ''}
        <a data-practice class="pw-primary" href="${url(next[0])}">${next[1]} →</a>
      </div>`;
    const column = screen.querySelector('.pw-action');
    if (isLab) {
      data.mountExperiment(screen.querySelector('.pw-pad'));
      column.append(question(task), screen.querySelector('.pw-bottom'));
    } else if (stage === 'steps') guide(column, task);
    else written(column, task);
    if (drawing) data.bindDiagram?.(screen, key);
    return screen;
  }
  function show(stage) {
    if (!screens.has(stage)) screens.set(stage, build(stage));
    tabs.forEach((tab,i) => tab.setAttribute('aria-current', stages[i][0] === stage ? 'step' : 'false'));
    body.replaceChildren(screens.get(stage));
  }
  return {root, show};
}
