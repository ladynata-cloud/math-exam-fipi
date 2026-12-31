// The only HTML interpolated here comes from the author modules. Learner text is copied only via textContent.
const paragraphs = lines => lines.map(s => `<p>${s}</p>`).join('');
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
function intervalNotation(value) {
  // Accept exact square-root notation, without evaluating user expressions.
  return value.replaceAll('а','a').replace(/^(?:a∈|a=)(?=[[(])/,'')
    .replaceAll('<=','≤').replaceAll('>=','≥')
    .replace(/(?:sqrt|√)\s*\((\d+)\)/gi,'√$1')
    .replace(/√\s+(\d+)/g,'√$1').replace(/\s*\+\s*/g,'+')
    .replace(/√(\d+)\+(\d+)/g,'$2+√$1');
}

function interval(value) {
  const s = intervalNotation(value);
  const bound = String.raw`(-?\d+(?:\+√\d+)?)`;
  let m = new RegExp(`^([[(])${bound}[;,]${bound}([)\\]])$`).exec(s);
  if (m) return m[1]+m[2]+';'+m[3]+m[4];
  m = new RegExp(`^${bound}([<≤])a([<≤])${bound}$`).exec(s);
  if (m) return (m[2]==='≤'?'[':'(')+m[1]+';'+m[4]+(m[3]==='≤'?']':')');
  m = new RegExp(`^${bound}([>≥])a([>≥])${bound}$`).exec(s);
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
    if (key === (range ? intervalNotation(value) : value) || matches(key)) return [false, help];
  }
  if (!x && range && task.answer.includes('√')) return [false,
    'Введи точные границы промежутка или двойное неравенство. Корень можно записать как √5 или sqrt(5).'];
  if (!x) return [false, range ?
    'Запиши один промежуток, например [0; 3), или неравенство вида 0 ≤ a < 3.' :
    'Введи одно число или дробь со знаком / и ненулевым знаменателем.'];
  return [false, range ? 'Проверь обе границы по отдельности. Сколько решений получается на каждой из них?' :
    'Ответ пока не совпал. Проверь, какую величину нужно найти. Ниже можно открыть подсказку.'];
}
// These prompts contain parts of the answer. Attach them only after a match or a requested model.
function followUp(root, task) {
  const {diagnosis, checkpoint} = task;
  if (diagnosis) {
    const review = document.createElement('details');
    review.className = 'pw-notebook';
    review.innerHTML = `<summary>Где в решении пропущен довод?</summary>
      <p>Вымышленная запись. Найди первую спорную строку.</p>
      <ol>${diagnosis.sample.map(line => `<li>${line}</li>`).join('')}</ol>
      <p><strong>${diagnosis.ask}</strong></p>
      <details><summary>Сверить объяснение и два возможных ответа</summary>
        ${paragraphs(diagnosis.explanation)}</details>`;
    root.append(review);
  }
  if (checkpoint) {
    const practice = document.createElement('details');
    practice.className = 'pw-extension';
    practice.innerHTML = `<summary>${task.checkpointTitle}</summary>
      <p>Сначала объясни свой выбор. Это отдельная проверка рассуждения.</p>`;
    practice.addEventListener('toggle', () => {
      if (practice.open && !practice.querySelector('.pw-question'))
        practice.append(...checkpoint.map(question));
    });
    root.append(practice);
  }
}

function written(screen, task, data, stage) {
  const column = screen.querySelector('.pw-action');
  const isBridge = stage === 'bridge';
  column.innerHTML = `<h3>Запиши решение всех пунктов</h3>
    <p>Пиши в тетради или здесь. Сайт проверяет только итог. Черновик исчезнет при перезагрузке.</p>
    <form autocomplete="off">
      <textarea rows="4" class="ym-disable-keys" spellcheck="false" aria-label="Черновик решения" placeholder="Моё рассуждение"></textarea>
      <label>${task.label}
        <input class="ym-disable-keys" type="text" maxlength="40" autocapitalize="off" spellcheck="false">
      </label>
      <button type="submit" class="pw-primary">Проверить ответ</button>
    </form>
    <div class="pw-feedback" role="status"></div>
    <div class="pw-follow"></div>
    <details class="pw-first ym-hide-content" hidden><summary>Сравнить с первой записью</summary>
      <p class="pw-before"></p><p class="pw-draft"></p>
    </details>
    <details class="pw-prompt"><summary>Один вопрос без подсказки</summary>
      <p>${task.prompt}</p>
    </details>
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
  const lab = screen.querySelector('.pw-lab');
  if (isBridge) data.mountBridge(lab.querySelector('.pw-pad'));
  const solution = column.querySelector('.pw-model');
  if (stage === 'again' && data.mountContrast) {
    const compare = document.createElement('div');
    compare.className = 'at-pad pw-pad pw-contrast';
    solution.append(compare);
    data.mountContrast(compare);
  }
  const form = column.querySelector('form');
  const input = form.querySelector('input');
  const feedback = column.querySelector('.pw-feedback');
  const tips = [...column.querySelectorAll('.pw-tip')];
  const assisted = column.querySelector('.pw-assisted');
  const checkboxes = [...column.querySelectorAll('[type=checkbox]')];
  const review = column.querySelector('.pw-review');
  const used = new Set();
  const first = column.querySelector('.pw-first');
  const draft = form.querySelector('textarea');
  const follow = column.querySelector('.pw-follow');
  function preserveFirst() {
    if (!first.hidden || !(draft.value.trim() || input.value.trim())) return;
    first.querySelector('.pw-before').textContent = used.size
      ? 'До записи ты уже открывал помощь — ' + [...used].join(', ') + '.'
      : 'До этой записи помощь на этом этапе не открывалась.';
    first.querySelector('.pw-draft').textContent = [draft.value, input.value && 'Итог — ' + input.value]
      .filter(Boolean).join('\n');
    first.hidden = false;
  }
  function offerPractice() {
    if (!follow.childElementCount) followUp(follow, task);
  }
  function clearReview() {
    checkboxes.forEach(b => { b.checked = false; });
    review.textContent = '';
  }
  checkboxes.forEach(b => b.addEventListener('change', () => {
    review.textContent = checkboxes.every(c => c.checked)
      ? 'Самопроверка завершена. Закрой образец и объясни самый трудный переход своими словами.'
      : 'Вернись к пропущенным пунктам и дополни решение.';
  }));
  function noteHelp(label) {
    preserveFirst();
    used.add(label);
    assisted.textContent = 'Помощь на этом этапе — ' + [...used].join(', ') + '.';
  }
  // A second answer may close a hint in the same turn. Native toggle events
  // coalesce, but the insertion of the open attribute is still recorded.
  const labels = new Map([
    [column.querySelector('.pw-prompt'), 'вопрос без подсказки'],
    ...tips.map(tip => [tip, 'подсказки']),
    [solution, 'разбор решения'],
    [column.querySelector('.pw-check'), 'вопросы для самопроверки']
  ]);
  if (lab) labels.set(lab, 'опыт');
  const openings = new MutationObserver(records => {
    for (const {target, oldValue} of records) {
      if (oldValue !== null || !target.matches('details')) continue;
      if (labels.has(target)) noteHelp(labels.get(target));
      else if (target.matches('.pw-extension .pw-tip')) noteHelp('подсказка к дополнительному вопросу');
      else if (target.matches('.pw-notebook details')) noteHelp('разбор чужой записи');
      if (target === solution && solution.open) offerPractice();
    }
  });
  openings.observe(screen, {subtree:true, attributeFilter:['open'], attributeOldValue:true});
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (input.value.trim()) preserveFirst();
    const [ok, message] = checkAnswer(task, input.value);
    if (ok) offerPractice();
    feedback.classList.toggle('pw-right', ok);
    feedback.textContent = message;
    if (!ok) input.select();
    feedback.scrollIntoView({block:'nearest'});
  });
  draft.addEventListener('input', clearReview);
  input.addEventListener('input', () => {
    feedback.textContent = '';
    feedback.classList.remove('pw-right');
    if (!solution.open) follow.replaceChildren();
    clearReview();
  });
  column.querySelector('.pw-retry').addEventListener('click', () => {
    screen.querySelectorAll('details').forEach(d => { d.open = false; });
    follow.replaceChildren();
    input.value = '';
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus();
  });
}

export function createWorkshop(data, n, url, course) {
  const {lesson} = data;
  const newMethod = n === 17;
  const stages = [['try','Опыт'], ['steps','По шагам'], ['solve','Самостоятельно']];
  if (lesson.bridge) stages.push(['bridge', n === 19 ? 'Две суммы' : 'Граница']);
  stages.push(['again', newMethod ? 'Новый приём' : 'Повторение']);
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
    const key = {try:'experiment', steps:'guided', solve:'independent', bridge:'bridge', again:'transfer'}[stage];
    const task = lesson[key];
    const isLab = stage === 'try';
    const drawing = isLab ? '' : data.diagram?.(key);
    const next = {
      try:['steps','Разобрать задачу по шагам'],
      steps:['solve','Решить новую задачу'],
      solve:lesson.bridge ? ['bridge','Перейти к задаче «' + lesson.bridge.title + '»'] :
        ['again',newMethod ? 'Изучить новый приём' : 'Открыть задачу для повторения'],
      bridge:['again','Открыть задачу для повторения'],
      again:['try','Вернуться к опыту']
    }[stage];
    const title = isLab ? 'Проведи опыт' : stage === 'bridge' ? task.title :
      stage !== 'again' ? 'Условие' : newMethod ? 'Новый приём. Сечение через точку O' : 'Задача для повторения';
    const note = stage === 'solve' && lesson.bridge ? (n === 19
      ? 'В следующей задаче у числа может быть два запрещённых соседа. Как изменится доказательство?'
      : 'В следующей задаче уровень фиксирован. Где в новом условии появился параметр?') :
      stage === 'solve' && newMethod ? 'Дальше пригодится подобие. Предстоит сравнить отрезки, а для площадей будет отдельная проверка.' :
      stage === 'solve' || stage === 'bridge' ? 'Вернись через три дня. Сначала попробуй без подсказок и отметь, видел ли ты эту задачу раньше.' : '';
    screen.innerHTML = `<div class="pw-columns">
        <div class="pw-source">
          <h3>${title}</h3>
          ${isLab ? `<p>${task.intro}</p>` : paragraphs(task.problem)}
          ${drawing || isLab ? `<div class="at-pad pw-pad">${drawing}</div>` : ''}
          ${stage === 'bridge' ? `<details class="pw-lab"><summary>${task.labLabel}</summary>
            <div class="at-pad pw-pad"></div></details>` : ''}
          ${task.recall ? `<details class="pw-recall"><summary>${task.recall[0]}</summary>${paragraphs(task.recall.slice(1))}</details>` : ''}
        </div>
        <div class="pw-action"></div>
      </div>
      <div class="pw-bottom">
        ${note ? '<p>' + note + '</p>' : ''}
        <a data-practice class="pw-primary" href="${url(next[0])}">${next[1]} →</a>
      </div>`;
    const column = screen.querySelector('.pw-action');
    if (isLab) {
      data.mountExperiment(screen.querySelector('.pw-pad'));
      column.append(question(task), screen.querySelector('.pw-bottom'));
    } else if (stage === 'steps') guide(column, task);
    else written(screen, task, data, stage);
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
