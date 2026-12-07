const storageKey = 'mathexam-inequalities-ege18-v1';
const groups = {warm: warmups, match: matches, extra: extraMatches};
const activity = document.querySelector('#activity');
const storageCaption = document.querySelector('#storage-caption');
const guide = document.querySelector('#guide');

const fresh = {
  mode: 'warm',
  indices: {warm: 0, match: 0, extra: 0},
  warm: warmups.map((task) => ({
    fields: task.fields.map(() => ''), bounds: false, picked: [], solved: false,
  })),
  match: matches.map(() => ({picks: [0, 0, 0, 0], solved: false})),
  extra: extraMatches.map(() => ({picks: [0, 0, 0, 0], solved: false})),
};

function restore() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return fresh;
    const previous = JSON.parse(saved);
    return {...fresh, ...previous, indices: {...fresh.indices, ...previous.indices}};
  } catch {
    return fresh;
  }
}

const state = restore();

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    storageCaption.textContent = 'Этот браузер не сохраняет прогресс после закрытия';
  }
}

function current() {
  const mode = state.mode;
  const index = state.indices[mode];
  return {mode, index, task: groups[mode][index], record: state[mode][index]};
}

function intervalNames(points) {
  const edges = ['−∞', ...points, '+∞'];
  return edges.slice(0, -1).map((a, i) => `(${a}; ${edges[i + 1]})`);
}

function graph(points, chosen, closed = []) {
  const positions = points.length === 1 ? [50] : [33, 66];
  const edges = [0, ...positions, 100];
  const readablePoints = points.map((label) =>
    label.replace(/<span class="frac"><span>([^<]+)<\/span><span>([^<]+)<\/span><\/span>/g, '$1/$2'));
  const labels = ['−∞', ...readablePoints, '+∞'];
  const ranges = chosen.map((i) => {
    const left = closed.includes(i - 1) ? '[' : '(';
    const right = closed.includes(i) ? ']' : ')';
    return `${left}${labels[i]}; ${labels[i + 1]}${right}`;
  });
  const isolated = closed.filter((i) => !chosen.includes(i) && !chosen.includes(i + 1))
    .map((i) => `точка ${readablePoints[i]}`);
  const selected = [...ranges, ...isolated];
  const description = selected.length ? `Выделено: ${selected.join(' и ')}` : 'Промежутки пока не выбраны';
  const highlighted = chosen.map((i) => `<span class="segment" style="left:${edges[i]}%;right:${100 - edges[i + 1]}%"></span>`).join('');
  const markers = points.map((label, i) => `
    <span class="point${closed.includes(i) ? ' closed' : ''}" style="left:${positions[i]}%"></span>
    <span class="point-label" style="left:${positions[i]}%">${label}</span>`).join('');
  return `<div class="axis" role="img" aria-label="${description}"><span aria-hidden="true">
    <span class="axis-line"></span>${highlighted}${markers}</span></div>`;
}

function summary() {
  for (const [mode, tasks] of Object.entries(groups)) {
    const count = state[mode].filter((r) => r.solved).length;
    document.querySelector(`#${mode}-count`).textContent = `${count}/${tasks.length}`;
    document.querySelector(`#${mode}-tab`).setAttribute('aria-pressed', state.mode === mode);
  }
}

function taskRail(mode, index) {
  const choices = state[mode].map((record, i) => `
    <button type="button" data-action="jump" data-index="${i}" data-solved="${record.solved}"
      aria-label="Задание ${i + 1}${record.solved ? ', решено' : ''}"
      ${index === i ? 'aria-current="step"' : ''}>${i + 1}${record.solved ? ' ✓' : ''}</button>`).join('');
  const solved = state[mode].filter((r) => r.solved).length;
  return `<nav class="rail" aria-label="Номера заданий">
    <h2>Задания</h2><div class="nav-grid">${choices}</div>
    <p class="nav-caption">Решено ${solved} из ${state[mode].length}</p>
  </nav>`;
}

function stepFields(task, record) {
  const fields = task.fields.map(([label], i) => `
    <div class="field">
      <label for="bound-${i}">${label}</label>
      <input id="bound-${i}" name="bound" autocomplete="off" spellcheck="false"
        type="text" maxlength="30" ${record.bounds ? 'readonly' : ''}>
    </div>`).join('');
  return `<section aria-labelledby="bounds-title">
    <h3 class="step-heading" id="bounds-title">1. Найди границы</h3>
    ${record.bounds ? '' : '<p class="instruction" id="boundary-help">Введи число или условие с x. Дробь можно записать через косую черту.</p>'}
    <div class="fields">${fields}</div>
  </section>`;
}

function warmMarkup(task, record) {
  const points = task.fields.map((field) => field[2]);
  const intervals = intervalNames(points);
  const choices = intervals.map((s, i) => `
    <button type="button" data-action="interval" data-index="${i}"
      aria-pressed="${record.picked.includes(i)}">${s}</button>`).join('');
  return `
    <div class="problem">${math(task.expression)}</div>
    ${stepFields(task, record)}
    ${record.bounds ? `<section class="intervals" aria-labelledby="interval-title">
      <h3 class="step-heading" id="interval-title" tabindex="-1">2. Выбери промежутки решения</h3>
      <p class="instruction">Можно выбрать несколько. Пустые кружки обозначают выколотые точки.</p>
      <div id="warm-graph">${graph(points, record.picked)}</div>
      <div class="interval-controls" style="--count:${intervals.length}">${choices}</div>
    </section>` : ''}`;
}

function matchMarkup(task, record, withEndpoints) {
  const rows = task.expressions.map((expression, i) => `
    <div class="match-row" id="match-row-${i}">
      <strong>${letters[i]}</strong>${math(expression)}
      <div class="select-wrap"><select class="match-select" name="match" aria-label="Рисунок для ${letters[i]}" data-index="${i}">
        <option value="0">—</option>${task.graphs.map((_, n) => `<option ${record.picks[i] === n + 1 ? 'selected' : ''} value="${n + 1}">${n + 1}</option>`).join('')}
      </select></div>
    </div>`).join('');
  const figures = task.graphs.map(([points, chosen, closed], i) => `
    <div class="figure"><strong>${i + 1}</strong>${graph(points, chosen, closed)}</div>`).join('');
  return `<p class="instruction">Для каждой буквы выбери номер рисунка с её решением.${withEndpoints ? ' Закрашенная точка входит в ответ, пустая — выколота.' : ''}</p>
    <div class="match-grid">
      <section><div class="column-label">Неравенства</div><div class="match-list">${rows}</div></section>
      <section class="figures"><div class="column-label">Рисунки</div><div class="match-list">${figures}</div></section>
    </div>
    ${task.note ? `<p class="correction">${task.note}</p>` : ''}`;
}

function explanation(mode, task) {
  return task.steps.map((step, i) => {
    const prefix = mode !== 'warm' ? `<strong>${letters[i]} – ${task.key[i]}.</strong> ` : '';
    return `<p>${prefix}${step}</p>`;
  }).join('');
}

function nextButton() {
  const {mode, index} = current();
  if (index < groups[mode].length - 1) return 'Следующее задание';
  if (mode === 'warm') return 'К соответствиям';
  if (mode === 'match') return 'К дополнительным заданиям';
  const incomplete = Object.keys(groups).some((section) => state[section].some((record) => !record.solved));
  return incomplete ? 'К нерешённым' : 'Итог';
}

function render(focus = '#task-title') {
  const {mode, index, task, record} = current();
  const names = {warm: 'Разминка', match: 'Соответствие', extra: 'Дополнительная практика'};
  const kind = names[mode];
  const checkingBounds = mode === 'warm' && !record.bounds;
  activity.innerHTML = `
    <div class="layout">
      ${taskRail(mode, index)}
      <article class="card">
        <p class="eyebrow">${kind} ${index + 1} из ${groups[mode].length}</p>
        <h2 id="task-title" tabindex="-1">${task.title}</h2>
        <form id="task-form" novalidate>
          ${mode === 'warm' ? warmMarkup(task, record) : matchMarkup(task, record, mode === 'extra')}
          <div class="controls">
            <button class="primary" type="submit">${checkingBounds ? 'Проверить границы' : 'Проверить ответ'}</button>
            <button class="outline" type="button" data-action="tip" aria-expanded="false" aria-controls="task-tip">Подсказка</button>
            <button class="quiet" type="button" data-action="solution" aria-expanded="false" aria-controls="task-solution">Разбор</button>
          </div>
          <p id="task-tip" class="hint" hidden>${task.hint}</p>
          <div id="task-feedback" class="feedback" role="status" aria-live="polite"></div>
          <div id="task-solution" class="explanation" hidden>${explanation(mode, task)}</div>
          <div id="continue" class="controls" ${record.solved ? '' : 'hidden'}>
            <button class="outline" type="button" data-action="next">${nextButton()}</button>
          </div>
        </form>
      </article>
    </div>`;
  if (mode === 'warm') {
    activity.querySelectorAll('[name="bound"]').forEach((input, i) => {
      input.value = record.fields[i];
      if (!record.bounds) input.setAttribute('aria-describedby', 'boundary-help');
    });
  }
  summary();
  if (focus) activity.querySelector(focus)?.focus({preventScroll: true});
}

function parseNumber(value) {
  const input = value.trim().replaceAll('−', '-').replaceAll(',', '.');
  if (input === '⅛') return 1 / 8;
  const fraction = input.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
  if (fraction) return Number(fraction[1]) / Number(fraction[2]);
  return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(input) ? Number(input) : NaN;
}

function checkBoundary(value, expected, direction = '=') {
  const input = value.trim().replaceAll('≤', '<=').replaceAll('≥', '>=');
  const direct = input.match(/^[xх]\s*(<=|>=|<|>|=)\s*(.+)$/i);
  const reversed = input.match(/^(.+?)\s*(<=|>=|<|>|=)\s*[xх]$/i);
  const opposite = {'<': '>', '>': '<', '<=': '>=', '>=': '<=', '=': '='};
  const number = direct ? direct[2] : reversed ? reversed[1] : input;
  const sign = direct ? direct[1] : reversed ? opposite[reversed[2]] : '=';
  if (parseNumber(number) !== expected) return 'number';
  return sign === '=' || sign === direction ? 'valid' : 'sign';
}

function feedback(message, tone) {
  const status = document.querySelector('#task-feedback');
  status.dataset.tone = tone;
  status.textContent = message;
}

function success(record, message) {
  record.solved = true;
  save();
  document.querySelector('#continue').hidden = false;
  renderRail();
  const next = document.querySelector('#continue button');
  next.textContent = nextButton();
  feedback(message, 'good');
  next.focus();
}

function renderRail() {
  const {mode, index} = current();
  const rail = activity.querySelector('.rail');
  rail.outerHTML = taskRail(mode, index);
  summary();
}

function checkWarm(task, record) {
  if (!record.bounds) {
    const fields = [...activity.querySelectorAll('[name="bound"]')];
    record.fields = fields.map((input) => input.value);
    const results = task.fields.map(([, expected, , direction], i) =>
      checkBoundary(record.fields[i], expected, direction));
    const correct = results.map((result) => result === 'valid');
    if (correct.every(Boolean)) {
      record.bounds = true;
      save();
      render('#interval-title');
      feedback('Границы найдены верно. Теперь выбери промежутки.', 'good');
      return;
    }
    fields.forEach((input, i) => input.setAttribute('aria-invalid', String(!correct[i])));
    save();
    const wrong = correct.indexOf(false);
    const label = task.fields[wrong][0];
    const message = results[wrong] === 'sign'
      ? `В поле «${label}» число верное. Проверь знак или введи только число.`
      : `Проверь число в поле «${label}». Подсказка поможет найти границу.`;
    feedback(message, 'bad');
    fields[wrong].focus();
    return;
  }

  const correct = record.picked.length === task.intervals.length
    && task.intervals.every((i) => record.picked.includes(i));
  if (correct) success(record, 'Верно. Выбраны все нужные промежутки.');
  else feedback(record.picked.length ? task.retry : 'Выбери хотя бы один промежуток.', 'bad');
}

function checkMatch(task, record) {
  const correct = record.picks.map((choice, i) => choice === task.key[i]);
  if (correct.every(Boolean)) {
    correct.forEach((_, i) => {
      document.querySelector(`#match-row-${i}`).dataset.result = 'good';
    });
    success(record, `Верно. Ответ ${record.picks.join('')}.`);
    return;
  }

  const incorrect = [];
  correct.forEach((okay, i) => {
    const row = document.querySelector(`#match-row-${i}`);
    row.dataset.result = okay ? 'good' : 'bad';
    if (!okay) incorrect.push(letters[i]);
  });
  feedback(`Проверь пункты ${incorrect.join(', ')}.`, 'bad');
}

function go(mode, index, focus) {
  state.mode = mode;
  state.indices[mode] = index;
  save();
  render(focus);
}

function next() {
  const {mode, index} = current();
  if (index < groups[mode].length - 1) return go(mode, index + 1);
  if (mode === 'warm') return go('match', 0);
  if (mode === 'match') return go('extra', state.indices.extra);
  for (const section of Object.keys(groups)) {
    const remaining = state[section].findIndex((record) => !record.solved);
    if (remaining !== -1) return go(section, remaining);
  }
  feedback('Всё готово. Решены задания разминки, домашние соответствия и все дополнительные подборки.', 'good');
}

function togglePanel(button, panelId) {
  const panel = document.getElementById(panelId);
  panel.hidden = !panel.hidden;
  button.setAttribute('aria-expanded', String(!panel.hidden));
}

function selectInterval(button, task, record) {
  const index = Number(button.dataset.index);
  if (record.picked.includes(index)) {
    record.picked = record.picked.filter((i) => i !== index);
  } else {
    record.picked.push(index);
    record.picked.sort();
  }
  button.setAttribute('aria-pressed', String(record.picked.includes(index)));
  document.querySelector('#warm-graph').innerHTML = graph(task.fields.map((field) => field[2]), record.picked);
  feedback('', '');
  save();
}

activity.addEventListener('submit', (event) => {
  event.preventDefault();
  const {mode, task, record} = current();
  if (mode === 'warm') checkWarm(task, record);
  else checkMatch(task, record);
});

activity.addEventListener('input', (event) => {
  const {record} = current();
  const input = event.target;
  if (input.name === 'bound') {
    record.fields = [...activity.querySelectorAll('[name="bound"]')].map((element) => element.value);
    input.removeAttribute('aria-invalid');
  } else if (input.name === 'match') {
    record.picks[Number(input.dataset.index)] = Number(input.value);
    input.closest('.match-row').removeAttribute('data-result');
  } else {
    return;
  }
  feedback('', '');
  save();
});

activity.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const {mode, task, record} = current();
  switch (button.dataset.action) {
    case 'jump': go(mode, Number(button.dataset.index)); break;
    case 'interval': selectInterval(button, task, record); break;
    case 'tip': togglePanel(button, 'task-tip'); break;
    case 'solution': togglePanel(button, 'task-solution'); break;
    case 'next': next(); break;
  }
});

document.querySelector('.switch').addEventListener('click', (event) => {
  const mode = event.target.closest('button')?.dataset.mode;
  if (mode && mode !== state.mode) go(mode, state.indices[mode], null);
});
document.querySelector('#open-guide').addEventListener('click', () => guide.showModal());
document.querySelector('#close-guide').addEventListener('click', () => guide.close());

render(null);
save();
