(function (root) {
  'use strict';
  if (new URLSearchParams(location.search).get('learning') !== '1') return;
  const D = root.PathData, S = root.PathManagedState, main = document.getElementById('main');
  const E = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const M=text=>root.PathPracticeView.math(text);
  const clone = value => JSON.parse(JSON.stringify(value));
  const stageLabels = ['Понять', 'Исследовать', 'Решить по шагам', 'Самостоятельно', 'Объяснить'];
  let taskSpec = null, state = null, task = null, model = null, readonly = true, applying = false, notify = () => {};
  document.body.classList.add('learning-managed');
  main.innerHTML = '<p class="notice" role="status">Открываем сохранённое задание…</p>';
  main.inert = true;

  function getState() {
    if (!state) return null;
    if (model) state.work.model = model.getState();
    return clone(state);
  }
  function emit(kind, details = {}) {
    if (applying || readonly || !state) return;
    notify({ kind, details, state: getState() });
  }
  function showFeedback(text, kind = 'info') {
    state.view.feedback = text;
    state.view.feedbackKind = kind;
    const box = document.getElementById('feedback');
    if (box) { box.innerHTML = M(text); box.className = 'feedback ' + kind; }
  }
  function setReadOnly(value) {
    readonly = value === true;
    main.inert = readonly || !state;
    main.dataset.readOnly = String(readonly);
    model?.setReadOnly?.(readonly);
  }
  function guidedCopy(spec) {
    const saved = spec.task;
    const formerQuestion = {
      'practice-pour': 'Новая высота воды, см?',
      'practice-right-ratio': 'Нужное отношение?',
      'practice-displacement': 'Объём детали, см³?',
      'practice-cone-area': 'Отношение площадей?',
      'practice-similar-volume': 'Объём большого конуса?'
    }[saved.id];
    if (!formerQuestion || saved.steps.at(-1)?.q !== formerQuestion) return saved;
    const current = D.task(saved.id, spec.seed);
    if (!Object.keys(current.params).every(key => saved.params?.[key] === current.params[key]) ||
        current.steps.length !== saved.steps.length || current.steps.some((step, i) => step.a !== saved.steps[i].a)) return saved;
    // The assignment and grading keys stay in the saved spec. Refresh only the
    // wording of this matching, previously issued version in the learner view.
    return { ...saved, steps: saved.steps.map((step, i) => ({ ...step, q: current.steps[i].q, why: current.steps[i].why })) };
  }
  function applyState(envelope) {
    if (!envelope || !envelope.taskSpec) throw new TypeError('Не передано условие задачи.');
    const spec = envelope.taskSpec, id = spec.id || spec.contentId;
    if (spec.trainerId !== 'ege-path' || !D.meta.some(m => m.id === id) || spec.contentVersion !== 1 || !Number.isSafeInteger(spec.seed) || spec.seed < 0 || !spec.task || spec.task.id !== id) throw new TypeError('Неизвестная версия задания.');
    const incoming = S.validate(envelope.state, spec);
    const same = taskSpec && taskSpec.id === id && taskSpec.seed === spec.seed && JSON.stringify(incoming) === JSON.stringify(getState());
    setReadOnly(envelope.readOnly === true);
    if (same) return;
    const active = document.activeElement, focusId = active && main.contains(active) ? active.id : null;
    const selection = active && typeof active.selectionStart === 'number' ? [active.selectionStart, active.selectionEnd] : null;
    applying = true;
    try {
      taskSpec = clone({ ...spec, id }); task = guidedCopy(taskSpec); state = incoming;
      render();
      if (!readonly && focusId) {
        const field = document.getElementById(focusId);
        if (field && !field.disabled) {
          // A new task may replace a text answer with a hidden choice value.
          // Only text controls support restoring a caret/selection range.
          const target = field.type === 'hidden' ? main.querySelector('[data-answer-choice]') : field;
          target?.focus({ preventScroll: true });
          if (selection && typeof field.selectionStart === 'number' && typeof field.setSelectionRange === 'function') field.setSelectionRange(...selection);
        }
      }
    } finally { applying = false; }
  }
  function changeStage(stage) {
    if (readonly || stage === state.work.stage) return;
    if (model) state.work.model = model.getState();
    state.work.stage = stage;
    state.view.feedback = ''; state.view.feedbackKind = ''; state.view.hintText = ''; state.view.supportOpen = [];
    if (stage < 3) state.work.help = true;
    render();
    emit(stage < 3 ? 'hint' : 'navigate', stage < 3 ? { level: 1, stage } : { stage });
  }
  function keepCurrentStageVisible() {
    const nav = main.querySelector('.stage-nav'), active = nav?.querySelector('[aria-current="step"]');
    if (!active || nav.scrollWidth <= nav.clientWidth) return;
    const viewport = nav.getBoundingClientRect(), button = active.getBoundingClientRect();
    // Only pan the stage strip. Hydration and resizing must not scroll the
    // trainer document or its enclosing cabinet away from the condition.
    if (button.left < viewport.left) nav.scrollLeft -= viewport.left - button.left;
    else if (button.right > viewport.right) nav.scrollLeft += button.right - viewport.right;
  }
  root.addEventListener('resize', keepCurrentStageVisible, { passive: true });
  function photoTask() { return taskSpec.id.startsWith('grade7-r-photo-proof-'); }
  function geometryEntry(work) {
    if (!task.geometryRebuild || ![2, 3].includes(work.stage) || work.done) return '';
    return `<aside class="geometry-entry" aria-label="Как пройти задание"><strong>Одна задача — маленькая миссия</strong><p>Впервые здесь? Найди элементы на рисунке и собери рассуждение в мастерской. Затем ответь на вопрос и объясни свой выбор.</p><div class="actions"><button type="button" class="primary" data-geometry-explore>Сначала в мастерскую</button>${work.stage === 2 ? '<button type="button" data-geometry-check>Перейти к ответу</button>' : ''}</div><p class="muted">Подсказки можно брать без штрафа. Работа с помощью отмечается отдельно.</p></aside>`;
  }
  function newTask(stage = 3) { emit('new-task', { contentId: taskSpec.id, stage }); }
  function form() {
    return root.PathPracticeView.answerForm(state.work.stage===2?task.steps[state.work.step]:task);
  }
  function bindAnswer(scope) {
    const input = document.getElementById('answer'), work = state.work;
    if (!input) return;
    input.value = work.draft;
    root.PathPracticeView.bindChoices(main, value => { if (readonly) return; work.draft=value; emit('input', { field:'answer' }); });
    input.oninput = () => { work.draft = input.value.slice(0, 4000); emit('input', { field: 'answer' }); };
    // Managed frames deliberately have no allow-forms sandbox capability.
    // Check via a local command, so native form navigation cannot swallow it.
    const formElement=document.getElementById('answerForm');
    const checkAnswer = event => {
      event.preventDefault(); if (readonly) return;
      const answer = input.value;
      if (!answer.trim()) { showFeedback('Сначала введи ответ.', 'bad'); emit('input', { field: 'answer' }); return; }
      if (scope === 'final' && work.done) { showFeedback(photoTask() ? 'Этот рисунок уже решён. Объясни доказательство своими словами или выбери похожий урок в маршруте.' : 'Этот вариант уже решён. Возьми новую похожую задачу.'); emit('input', { field: 'answer' }); return; }
      const step = work.step, answers = [...work.answers], correct = D.correct(scope === 'step' ? task.steps[step] : task, answer);
      work.draft = answer; work.attempted = true;
      if (scope === 'step') {
        work.help = true;
        if (correct) { work.answers.push(answer); work.step++; work.done = work.step === task.steps.length; work.draft = ''; state.view.hintText = ''; state.view.feedback = ''; state.view.feedbackKind = ''; render(); showFeedback(work.step === task.steps.length ? (photoTask() ? 'Разбор завершён. Объясни доказательство своими словами; для нового условия выбери похожий урок в маршруте.' : 'Разбор завершён. Для самостоятельной проверки возьми новый вариант.') : 'Верно. Продолжай со следующего шага.', 'good'); document.getElementById('answer')?.focus(); }
        else showFeedback(root.PathPracticeView.diagnosis?.(task,step,answer)||root.PathPracticeView.wrongFeedback(task.steps[step], answer, 'Проверь именно этот шаг. ' + task.steps[step].why), 'bad');
      } else {
        if (correct) { work.done = true; showFeedback(work.help ? 'Верно. Этот вариант решён после разбора или помощи.' : 'Верно! Ответ принят.', 'good'); }
        else showFeedback(root.PathPracticeView.wrongFeedback(task, answer, 'Пока неверно. Проверь знак, единицы и то, что спрашивается. Можно разобрать этот вариант по шагам.'), 'bad');
      }
      emit('check', scope === 'step' ? { scope, step, answer, answers } : { scope, answer });
    };
    formElement.onsubmit=checkAnswer;
    const checkButton=formElement.querySelector('button[type=submit]');
    checkButton.type='button';checkButton.onclick=checkAnswer;
    input.onkeydown=event=>{if(event.key==='Enter'&&!event.isComposing&&event.keyCode!==229){event.preventDefault();if(!event.repeat)checkAnswer(event);}};
  }
  function supportDetails() {
    // Only semantic open/closed panel state is recorded, never page markup.
    const details = [...main.querySelectorAll('.task-support details, #model #construction details')];
    details.forEach((el, index) => {
      el.open = state.view.supportOpen.includes(index);
      el.ontoggle = () => {
        if (applying || !el.isConnected) return;
        const present = state.view.supportOpen.includes(index);
        if (present === el.open) return;
        state.view.supportOpen = el.open ? [...state.view.supportOpen, index] : state.view.supportOpen.filter(i => i !== index);
        emit('navigate', { panel: index, open: el.open });
      };
    });
  }
  function renderPhotoProof() {
    const P = root.PathPracticeView.photoProof, work = state.work, data = P.lesson(task);
    main.innerHTML = P.markup(task, work);
    P.bind(main, task, work, {
      start: () => changeStage(2), write: () => changeStage(4),
      select(value) { work.draft = value; emit('input', { field: 'answer' }); },
      check(answer) {
        if (readonly || work.stage !== 2 || work.step >= task.steps.length) return;
        if (!answer.trim()) { showFeedback('Сначала выбери ответ.', 'bad'); emit('input', { field: 'answer' }); return; }
        const step = work.step, answers = [...work.answers], correct = D.correct(task.steps[step], answer);
        work.draft = answer; work.attempted = true; work.help = true;
        if (correct) {
          work.answers.push(answer); work.step++; work.done = work.step === task.steps.length; work.draft = '';
          state.view.hintText = ''; state.view.feedback = data.reasons[step]; state.view.feedbackKind = 'good';
          render(); document.getElementById('photo-question')?.focus({ preventScroll: true });
        } else showFeedback(data.wrong[step], 'bad');
        emit('check', { scope: 'step', step, answer, answers });
      },
      hint() {
        work.help = true; state.view.hintText = data.hints[work.step];
        document.getElementById('hintText').innerHTML = M(state.view.hintText);
        emit('hint', { level: 1, step: work.step });
      },
      note(value) { work.note = value; emit('input', { field: 'note' }); }
    });
    const hint = document.getElementById('hintText');
    if (hint && state.view.hintText) hint.textContent = data.hints[work.step];
    const feedback = document.getElementById('feedback');
    if (state.view.feedback && work.stage === 2) {
      feedback.textContent = state.view.feedbackKind === 'good' && work.step ? data.reasons[work.step - 1] : state.view.feedbackKind === 'bad' && work.step < 6 ? data.wrong[work.step] : state.view.feedback;
      feedback.className = 'feedback ' + state.view.feedbackKind;
    }
    setReadOnly(readonly);
  }
  function render() {
    const work = state.work, meta = D.meta.find(m => m.id === taskSpec.id);
    model = null; document.title = meta.title + ' · Моя работа';
    if (root.PathPracticeView.photoProof?.supports(task)) { renderPhotoProof(); return; }
    main.innerHTML = `<p class="eyebrow">${meta.pre7?'Основы до 7 класса':meta.grade7?'7 класс · '+E(({algebra:'Алгебра',geometry:'Геометрия',foundation:'Базовая математика'})[meta.subject]||'Математика'):'Математика · личная практика'}</p><h1>${E(meta.title)}</h1><nav class="stage-nav" aria-label="Шаги урока">${(task.geometryRebuild ? ['Главная идея', 'Мастерская', 'По шагам', 'Мой ответ', 'Объясняю'] : stageLabels).map((label, i) => `<button data-stage="${i}" ${i === work.stage ? 'aria-current="step"' : ''}>${i + 1}. ${label}</button>`).join('')}</nav>${geometryEntry(work)}<div id="lesson"></div><p id="feedback" class="feedback" role="status"></p><p class="muted managed-note">Можно разобрать решение и воспользоваться подсказками. ${photoTask() ? 'Этот рисунок повторяется. Для нового условия выбери похожий урок в своём маршруте.' : 'Для самостоятельного закрепления открой новый вариант.'}</p>`;
    main.querySelectorAll('[data-stage]').forEach(button => button.onclick = () => changeStage(+button.dataset.stage));
    main.querySelector('[data-geometry-explore]')?.addEventListener('click', () => changeStage(1));
    main.querySelector('[data-geometry-check]')?.addEventListener('click', () => changeStage(3));
    const box = document.getElementById('lesson');
    const guide=root.PathPracticeView.study?.(task);
    const condition = `<p class="task">${M(task.q)}</p>`;
    const support = task.id === 'practice-pour' && work.stage !== 1 && root.PathStereoFigures?.supports(task)
      ? root.PathStereoFigures.visual(task)
      : root.PathPracticeView.markup(task, work.stage === 1 && ['polygon-build','pre7-lab','grade7-construction'].includes(task.model.kind));
    if (work.stage === 0) {
      if(guide){
        box.innerHTML=`<section class="panel">${condition}${support}${root.PathPracticeView.entry(task,guide)}<button id="next" class="primary">Исследовать модель →</button></section>`;
        root.PathPracticeView.bindEntry(box,guide);
      }else box.innerHTML = `<section class="panel"><h2>Главная идея</h2><p class="lead">${M(meta.idea)}</p><div class="callout"><b>Перед вычислением спроси себя</b><p>Что дано, что неизвестно и какая связь между ними? Какие единицы нужны в ответе?</p></div>${condition}${support}<button id="next" class="primary">Исследовать модель →</button></section>`;
      document.getElementById('next').onclick = () => changeStage(1);
    } else if (work.stage === 1) {
      box.innerHTML = `<section class="panel">${condition}${support}${task.model.expansion ? `<p class="callout">${M(task.model.expansion)}</p>` : ''}<div id="model"></div><button id="next" class="primary">Перейти к решению →</button></section>`;
      model = root.PathModels.mount(document.getElementById('model'), task, { state: work.model, onChange(value) { if (!document.getElementById('model') || applying) return; work.model = value; supportDetails(); emit('model', { modelKind: task.model.kind }); } });
      work.model = model.getState();
      document.getElementById('next').onclick = () => changeStage(2);
    } else if (work.stage === 2) {
      const finished = work.step >= task.steps.length;
      const history = `<ol class="steps">${task.steps.slice(0, work.step).map(step => `<li>${M(step.q)} <b>${M(step.a === undefined ? 'Условия выполнены' : root.PathPracticeView.answerText(step))}</b><br>${M(step.why)}</li>`).join('')}</ol>`;
      const question = finished ? '<h2>Разбор завершён</h2><p>Проверь себя на новом условии.</p><button id="new" class="primary">Новый самостоятельный вариант</button>' : `<div class="callout"><b>Шаг ${work.step + 1}/${task.steps.length}</b><p>${M(task.steps[work.step].q)}</p></div>${form()}<button id="hint">Подсказать смысл шага</button><p id="hintText"></p>`;
      let body = support + history + question;
      if (root.PathPlanePractice?.supports(task)) {
        const frame = root.PathPlanePractice.frame(task, work.step);
        const formula = frame.equation ? `<p class="working-equation">${M(frame.equation)}</p>` : '';
        const previous = work.step ? `<details class="plane-history"${finished ? ' open' : ''}><summary>Решение в тетради</summary>${history}</details>` : '';
        body = `<div class="plane-work"><div>${frame.svg}</div><div>${formula}${question}</div></div>${previous}`;
      }
      box.innerHTML = `<section class="panel">${condition}${body}<details id="gap"><summary>Мешает пробел в основе?</summary><p>Обсуди с Натальей Михайловной, какое действие затрудняет решение: знак, дробь, единицы или выбор формулы. Эта попытка сохранит текущий шаг.</p></details></section>`;
      if (finished && photoTask()) { box.querySelector('h2 + p').textContent = 'Теперь объясни доказательство своими словами. Для нового условия выбери похожий урок в маршруте.'; document.getElementById('new').textContent = 'Повторить этот рисунок'; }
      if (finished) document.getElementById('new').onclick = () => newTask();
      else {
        bindAnswer('step');
        const help=()=>{document.getElementById('hintText').innerHTML = guide?root.PathPracticeView.guidedHint(task,work.step):M(task.steps[work.step].why);};
        if (state.view.hintText)help();
        document.getElementById('hint').onclick = () => { work.help = true; state.view.hintText = guide?guide.rows[work.step].ask:task.steps[work.step].why; help(); emit('hint', { level: 1, step: work.step }); };
      }
      const gap = document.getElementById('gap'); gap.open = state.view.gapOpen;
      gap.ontoggle = () => { if (applying || !gap.isConnected || gap.open === state.view.gapOpen) return; state.view.gapOpen = gap.open; emit('navigate', { panel: 'gap', open: gap.open }); };
    } else if (work.stage === 3) {
      box.innerHTML = `<section class="panel"><span class="badge">${work.help ? 'Продолжение после разбора' : 'Реши самостоятельно'}</span>${condition}${support}${form()}<div class="actions"><button id="explain">Разобрать этот вариант</button><button id="new">Новая похожая задача</button><button id="next">Объяснить своими словами →</button></div></section>`;
      bindAnswer('final'); document.getElementById('explain').onclick = () => changeStage(2); document.getElementById('new').onclick = () => newTask(); document.getElementById('next').onclick = () => changeStage(4);
    } else {
      box.innerHTML = `<section class="panel">${condition}<h2>Объясни ход мысли</h2><p>Какую связь ты использовал? Почему действие допустимо? Как проверить ответ другим способом?</p><label for="note">Моё объяснение</label><textarea id="note" maxlength="4000" placeholder="Я выбрал(а)… потому что… Проверил(а)…"></textarea><p class="muted">Объяснение сохраняется для обсуждения с преподавателем. Автоматическая проверка не оценивает его качество.</p><button id="new" class="primary">Новая похожая задача</button></section>`;
      const note = document.getElementById('note'); note.value = work.note; note.oninput = () => { work.note = note.value.slice(0, 4000); emit('input', { field: 'note' }); }; document.getElementById('new').onclick = () => newTask();
    }
    if (task.geometryRebuild && work.stage === 4) {
      box.querySelector('h2 + p').textContent = 'Что дано? Что нужно доказать или найти? Запиши каждый вывод и его причину. Если сравниваешь треугольники, назови признак и сохрани порядок соответствующих вершин.';
      document.getElementById('note').placeholder = 'Дано… Нужно… Рассмотрим… Так как… Следовательно…';
    }
    if (photoTask() && document.getElementById('new')) document.getElementById('new').textContent = 'Повторить этот рисунок';
    if (!meta.grade7 && !meta.pre7 && root.EgeReferenceUI) {
      const ids = root.EgeReferenceData.sheetsForTask?.(task) || root.EgeReferenceUI.forLesson(meta.id);
      // The cabinet sandbox blocks popups: keep reference support inline.
      root.EgeReferenceUI.attach(box.querySelector('.panel') || box, {
        sheetIds: ids, referenceBase: '../reference/', externalLinks: false,
        onReveal(id) { if (readonly || applying) return; work.help = true; emit('hint', { level: 1, reference: id }); }
      });
    }
    showFeedback(state.view.feedback, state.view.feedbackKind); supportDetails(); setReadOnly(readonly);
    keepCurrentStageVisible();
  }
  if (!root.MathExamLearning || typeof root.MathExamLearning.register !== 'function') {
    main.innerHTML = '<p class="notice" role="alert">Не удалось подключиться к кабинету. Обновите страницу задания.</p>'; return;
  }
  root.MathExamLearning.register({ trainerId: 'ege-path', contentVersion: 1, getState, applyState, setReadOnly,
    subscribe(callback) { notify = callback; return () => { notify = () => {}; }; } });
})(window);
