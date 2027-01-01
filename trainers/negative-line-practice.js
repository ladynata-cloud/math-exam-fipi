// Use the existing generator, points, board snapshots and progress ledger.
(() => {
  'use strict';
  const input = el('ans'), box = el('hintBox'), axis = el('svg');
  // The public gallery embeds a single pupil's lesson. The other frames,
  // including the catalogue, a shared board or an external page, stay isolated.
  const galleryFrame = window.parent === window.top &&
    window.frameElement?.matches('#home-viewer[data-discovery] #home-view-stage > iframe') &&
    ['/', '/index.html'].includes(window.frameElement.ownerDocument.location.pathname);
  const solo = (window.parent === window || galleryFrame) && !GROUP_LESSON_MODE;
  const sign = n => String(n).replace('-', '−');
  const steps = n => {
    const k = Math.abs(n);
    return k + (k === 1 ? ' шаг' : k >= 2 && k <= 4 ? ' шага' : ' шагов');
  };
  const direction = () => move() > 0 ? 'вправо' : 'влево';
  const idea = () => task.op === '-'
    ? task.b < 0 ? 'Вычесть (' + sign(task.b) + ') — прибавить ' + sign(-task.b) + '.' : 'Вычитаем положительное число. Значение уменьшается.'
    : task.b < 0 ? 'Прибавляем отрицательное число. Значение уменьшается.' : 'Прибавляем положительное число. Значение растёт.';
  const route = () => idea() + ' От ' + sign(task.a) + ' отсчитай ' + steps(move()) + ' ' + direction() + '.';
  const distance = n => n === task.a ? 'Это начало. Сделай первый шаг ' + direction() + '.'
    : Math.sign(n - task.a) !== Math.sign(move()) ? route()
    : 'Направление верное. Ты сделал ' + steps(n-task.a) + '. Нужно ' + steps(move()) + '. Считай промежутки между точками.';
  function clearHint() {
    cancelHintExpiry();
    box.classList.remove('show');
    box.textContent = '';
  }
  function guide(n) {
    if (phase !== 'start' && phase !== 'end') return;
    clearHint();
    if (visual.wrong !== null) {
      points[visual.wrong]?.setAttribute('class', 'pt');
      visual.wrong = null;
    }
    if (phase === 'start' && n === task.a) {
      mark(n, 'start');
      traveler(n, true);
      phase = 'end';
      instr('Шаг 2. От ' + sign(n) + ' пойдёшь влево или вправо? Отсчитай ' + steps(move()) + '. Нажми на конечную точку.', 'step');
    } else if (phase === 'start') {
      wrong(n);
      instr('Не то место. Начни с нуля. Найди ' + sign(task.a) + ' ' + (task.a < 0 ? 'слева' : 'справа') + ' от него.', 'err');
    } else if (n !== task.res) {
      if (n !== task.a) wrong(n);
      instr(distance(n), 'err');
    } else {
      clickPoint(n);
      arc(task.a,n);
      instr('Шаг 3. Впиши число под концом стрелки.', 'good');
    }
    sendBoardTrainerState();
  }
  for (let n = MIN; n <= MAX; n++) {
    const pt = points[n];
    pt.setAttribute('role','button');
    pt.setAttribute('aria-label','Точка ' + sign(n));
    pt.setAttribute('tabindex', n === 0 ? '0' : '-1');
    pt.onclick = () => guide(n);
    pt.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); guide(n); return;
      }
      if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const next = points[n + (e.key === 'ArrowLeft' ? -1 : 1)];
      if (!next) return;
      pt.setAttribute('tabindex','-1');
      next.setAttribute('tabindex','0');
      next.focus();
    };
  }
  axis.setAttribute('aria-label','Числовая прямая. Выбирай точку стрелками, подтверждай клавишей Enter.');
  // The middle of the axis is a useful starting point on narrow phones.
  const rail = axis.parentElement;
  rail.scrollLeft = (rail.scrollWidth - rail.clientWidth)/2;
  input.setAttribute('aria-label','Координата конечной точки');
  for (const id of ['feedback','instr','hintBox']) el(id).setAttribute('aria-live','polite');

  const readEnd = () => task.res === 0 ? 'Найди деление между −1 и 1. Какое число там стоит?'
    : 'Конец стрелки ' + (task.res < 0 ? 'слева' : 'справа') + ' от нуля. Какой знак нужен? Сосчитай деления от нуля.';
  el('hint').onclick = () => {
    if (phase === 'done') { hint(); return; }
    const repeat = !!box.textContent;
    const question = phase === 'start' ? (repeat ? 'От нуля отсчитай ' + steps(task.a) + (task.a < 0 ? ' влево.' : ' вправо.') : 'Посмотри на первое число. С какой стороны от нуля находится ' + sign(task.a) + '?')
      : phase === 'end' ? (repeat ? route() : idea() + ' Куда по прямой пойдёшь?')
      : readEnd();
    hintCount++;
    box.textContent = question;
    box.classList.add('show');
    scheduleHintExpiry(Date.now()+4500);
    sendBoardTrainerState();
  };
  function submit() {
    if (phase !== 'answer') return;
    const raw = input.value;
    if (!/^[+-]?\d+(?:\.0+)?$/.test(raw)) {
      feedback('Впиши одно целое число со своим знаком.', 'info');
    } else if (Number(raw) !== task.res) {
      const v = Number(raw);
      feedback(v === task.a ? 'Это первая точка. Посмотри, где кончается стрелка.'
        : v === -task.res ? 'Расстояние от нуля верное. ' + readEnd()
        : 'Сравни введённое число с подписью под концом стрелки.', 'fail');
      input.select();
    } else {
      clearHint();
      try { check(); }
      catch (error) {
        if (!['SecurityError','QuotaExceededError'].includes(error.name)) throw error;
        phase = 'done';
        input.disabled = el('check').disabled = true;
        feedback('Верно. Браузер не сохранил результат.', 'ok');
        sendBoardTrainerState();
      }
      if (solo) offerPractice();
      return;
    }
    sendBoardTrainerState();
  }
  el('check').onclick = submit;
  input.onkeydown = e => { if (e.key === 'Enter') submit(); };
  el('sol').onclick = () => { clearHint(); showSol(); };

  // One unassisted transfer per solved example. Never publish it into a room.
  if (!solo) return;
  const slot = document.createElement('div');
  el('feedback').after(slot);
  for (const id of ['mode','level','next','reset']) {
    el(id).addEventListener('click', e => { if (e.target.closest('button')) slot.replaceChildren(); });
  }
  function offerPractice() {
    const a = -task.a;
    const b = task.b === 1 ? 2 : task.b === -1 ? -2 : task.b - Math.sign(task.b);
    const expected = task.op === '+' ? a + b : a - b;
    const question = sign(a) + (task.op === '+' ? ' + ' : ' − ') + (b < 0 ? '(' + sign(b) + ')' : b);
    slot.innerHTML = '<form class="line-transfer"><h2>Теперь без прямой</h2><label class="answer"><span></span>'
      + '<input type="text" maxlength="30" autocomplete="off" aria-label="Ответ на новый пример"></label>'
      + '<div class="btns"><button class="btn check" type="submit">Проверить себя</button></div>'
      + '<p role="status"></p></form>';
    const form = slot.querySelector('form'), answer = form.querySelector('input'), status = form.querySelector('p');
    form.querySelector('span').textContent = question + ' =';
    slot.scrollIntoView({block:'nearest'});
    let saved = false;
    form.onsubmit = e => {
      e.preventDefault();
      if (saved) return;
      const text = answer.value.trim().replace('−','-');
      if (!/^[+-]?\d+(?:[.,]0+)?$/.test(text)) {
        status.textContent = 'Запиши одно целое число.'; answer.focus(); return;
      }
      saved = true;
      const ok = Number(text.replace(',','.')) === expected, s = load();
      s.transferTotal = (s.transferTotal || 0) + 1;
      s.transferRight = (s.transferRight || 0) + Number(ok);
      answer.readOnly = true;
      form.querySelector('button').hidden = true;
      status.textContent = (ok ? 'Верно. ' : 'Проверь ход. ' + question + ' = ' + sign(expected) + '. От ' + sign(a) + ' нужно пройти ' + steps(b) + ' ' + (expected > a ? 'вправо' : 'влево') + '. ')
        + 'Без прямой решено верно ' + s.transferRight + ' из ' + s.transferTotal + '. Нажми «Следующий», чтобы потренироваться ещё.';
      try { save(s); } catch { status.textContent += ' Браузер не сохранил результат.'; }
    };
  }
})();
