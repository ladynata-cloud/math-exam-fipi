/* Standalone long-division lessons. The original engine still owns the
   current task, progression, solution, result and saved course records. */
(() => {
  'use strict';
  const engine = window.__trainerDebug;
  const el = id => document.getElementById(id);
  if (self !== top || window.MathExamRemediationManaged || window.MathExamBookEdition ||
      new URLSearchParams(location.search).get('board') === '1' ||
      !engine?.computeSteps || !engine.state || !el('phaseText') || !el('answerArea') ||
      document.documentElement.hasAttribute('data-division-support')) return;
  document.documentElement.dataset.divisionSupport = 'ready';

  function decimal(raw) {
    const s = String(raw).trim().replace(',', '.').replace('−', '-');
    if (s.length > 32 || !/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s)) return null;
    const [whole, part = ''] = s.replace(/^[+-]/, '').split('.');
    const digits = whole.replace(/^0+/, '') || '0';
    const tail = part.replace(/0+$/, '');
    return (s.startsWith('-') && (digits !== '0' || tail) ? '-' : '') + digits + (tail ? '.' + tail : '');
  }
  function currentHint(state, more) {
    const {task:t, stepIndex:i, phase} = state;
    const s = t.steps[i];
    switch (phase) {
      case 'shiftCount':
        return 'Найди запятую в делителе ' + t.origDivisor + '. Сколько цифр стоит справа от неё?';
      case 'shiftDividend':
      case 'shiftDivisor': {
        const original = phase === 'shiftDividend' ? t.origDividend : t.origDivisor;
        return more ? 'Умножь ' + original + ' на ' + 10 ** t.shift + '. Сохрани порядок цифр.' :
          'В числе ' + original + ' сдвинь запятую вправо на столько позиций, сколько знаков после запятой в делителе ' + t.origDivisor + '.';
      }
      case 'digit':
        if (s.partial < t.d) return more
          ? 'Пропускать разряд нельзя. Сколько полных групп по ' + t.d + ' есть в числе ' + s.partial + '?'
          : 'Сравни ' + s.partial + ' и ' + t.d + '. Помещается ли здесь хотя бы одна целая группа?';
        return more ? 'Вычти пробное произведение из ' + s.partial + '. Остаток должен быть от нуля до ' + (t.d - 1) + '.'
          : 'Найди наибольшее произведение на ' + t.d + ', которое не превышает ' + s.partial + '.';
      case 'product':
        if (!more) return 'Цифра частного уже выбрана. Вычисли ' + s.qd + ' · ' + t.d + '. Вычитание будет следующим шагом.';
        if (!s.qd) return 'Не взяли ни одной группы. Какое число можно вычесть, чтобы сохранить ' + s.partial + '?';
        if (s.qd === 1) return 'Одна полная группа содержит ' + t.d + ' единиц. Сколько нужно вычесть?';
        return 'Вычисли ' + (s.qd - 1) + ' · ' + t.d + ' и прибавь ещё ' + t.d + '.';
      case 'remainder':
        if (s.partial === s.prod && more) return 'Убрали ровно столько, сколько было. Что запишешь в остатке?';
        return more ? 'Какое число нужно прибавить к ' + s.prod + ', чтобы получить ' + s.partial + '?'
          : 'Остаток — это разность. Из ' + s.partial + ' вычти ' + s.prod + '.';
      case 'bring':
        return 'К остатку ' + s.rem + ' припиши справа очередную цифру делимого. Нажми «Снести следующую цифру».';
      case 'comma':
        return 'Следующая цифра в делимом стоит после запятой. Отдели целую часть частного запятой.';
      default:
        return '';
    }
  }
  // A second prompt to count repeats the question. Let the learner
  // track the actual decimal places without advancing or filling the answer.
  function markDecimalPlaces(box, divisor) {
    const parts = /^(\d+)[,.](\d+)$/.exec(divisor);
    if (!parts) return;
    const digits = document.createElement('div');
    digits.setAttribute('role','group');
    digits.setAttribute('aria-label','Делитель ' + divisor + '. Цифры после запятой');
    digits.style.cssText = 'display:flex;align-items:center;gap:6px;margin:8px 0;font-weight:bold;font-size:1.15em';
    digits.append(parts[1] + ',');
    for (const digit of parts[2]) {
      const key = document.createElement('button');
      key.type = 'button';
      key.textContent = digit;
      key.className = 'btn secondary';
      key.style.cssText = 'min-width:44px;min-height:44px;padding:6px;font:inherit';
      key.setAttribute('aria-pressed','false');
      key.addEventListener('click', () => {
        const marked = key.getAttribute('aria-pressed') !== 'true';
        key.setAttribute('aria-pressed',String(marked));
        key.classList.toggle('primary',marked);
        key.classList.toggle('secondary',!marked);
        key.textContent = marked ? digit + ' ✓' : digit;
      });
      digits.append(key);
    }
    box.textContent = 'Отметь по очереди цифры после запятой. Ноль тоже занимает разряд.';
    box.append(digits,'Каждая отметка — один шаг запятой вправо. Сколько шагов нужно? Введи это число в поле ответа.');
  }
  function rememberHelp(state) {
    state.clean = false;
    state.help = Math.max(1, state.help);
  }
  function notice(box, text) {
    box.className = 'feedback show bad';
    box.textContent = text;
  }
  function block(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  function checkStep(event, input, state) {
    const {task:t, stepIndex:i, phase} = state;
    const s = t.steps[i], raw = input.value.trim();
    const expected = {shiftCount:t.shift, shiftDividend:t.display, shiftDivisor:t.d,
      product:s.prod, remainder:s.rem}[phase];
    if (expected === undefined) return;
    const value = decimal(raw);
    if (value !== null && value === decimal(expected)) {
      // Pass a canonical number to the legacy parser, including a typed plus sign.
      input.value = value.replace('.', ',');
      return;
    }
    // The dedicated decimal lesson has its own directional feedback.
    if (phase.startsWith('shift') && el('normalizeDividend')) return;
    block(event);
    const feedback = el('feedback');
    if (value === null) {
      notice(feedback, raw ? 'Запиши одно число без пробелов между цифрами.' :
        'Впиши результат, даже если это ноль. Пустая строка не считается ответом.');
      return;
    }
    state.attempts++;
    rememberHelp(state);
    const entered = value.replace('.', ',');
    let cue = currentHint(state, false);
    if (phase === 'remainder') {
      cue = value.startsWith('-') ? 'Остаток не может быть отрицательным. Из ' + s.partial + ' вычти ' + s.prod + '.' :
        'Проверь сложением. Должно выполняться равенство ' + s.prod + ' + ' + entered + ' = ' + s.partial + '.';
    } else if (phase === 'product') {
      cue = 'Раздели ' + entered + ' на ' + t.d + '. Должна получиться выбранная цифра ' + s.qd + ' без остатка.';
    }
    notice(feedback, cue);
  }
  function reviewHint(t, raw) {
    if (t.mode === 'remainder') {
      const pair = String(raw).match(/\d+/g);
      if (pair?.length !== 2) return 'Запиши два числа через запятую. Сначала целое частное, потом остаток.';
      if (+pair[1] >= t.d) return 'Остаток должен быть меньше ' + t.d + '. Сколько ещё полных групп можно выделить?';
      return 'Умножь частное на ' + t.d + ' и прибавь остаток. Должно получиться ' + t.display + '.';
    }
    if (t.mode === 'quotientDigit') return 'Умножь выбранную цифру на ' + t.d + '. На сколько произведение меньше ' + t.display + '? Остаток должен быть меньше делителя.';
    if (t.steps.some((s,i)=>i > 0 && s.qd === 0) && !String(t.expected).includes(',') &&
        decimal(raw) === String(t.expected).replace(/0+/, '')) {
      return 'Проверь разряды. Когда после сноса число меньше делителя, какую цифру нужно вписать перед следующим сносом?';
    }
    if (t.mode === 'decimalDivisor') return 'Сравни сдвиг запятой в ' + t.origDividend + ' и в ' + t.origDivisor + '. Оба числа увеличивают во столько же раз.';
    if (t.mode === 'decimalNatural' || t.mode === 'appendZeros') return 'Проверь место запятой умножением своего ответа на ' + t.d + '. Сравни результат с ' + t.display + '.';
    return 'Умножь ответ на ' + t.d + '. Сравни получившееся число с ' + t.display + ' по разрядам.';
  }
  const review = el('reviewList');
  function offerRetry() {
    const check = engine.state().check;
    if (!check || check.answers.length !== check.tasks.length) return;
    check.answers.forEach(({raw,ok,task},i)=>{
      const card = review.children[i];
      if (ok || !card || card.querySelector('details')) return;
      const original = card.querySelector('p');
      const title = document.createElement('p');
      title.textContent = task.original + '. Твой ответ — ' + raw + '.';
      title.style.overflowWrap = 'anywhere';
      const guide = document.createElement('p');
      guide.textContent = reviewHint(task,raw);
      guide.setAttribute('role','status');
      const form = document.createElement('form');
      const input = document.createElement('input');
      input.className='answer-input';
      input.setAttribute('aria-label','Исправить задание '+(i+1));
      input.inputMode = task.mode === 'remainder' ? 'text' : 'decimal';
      input.maxLength = 32;
      const button = document.createElement('button');
      button.className='btn secondary small';
      button.textContent='Проверить исправление';
      form.append(input, button);
      const solution = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = 'Показать решение';
      solution.append(summary);
      let seen = false;
      solution.ontoggle = () => {if(solution.open) seen = true;};
      for (const step of task.steps) {
        const row = document.createElement('p');
        row.textContent = step.partial + ' − ' + step.qd + ' · ' + task.d + ' = ' + step.rem + ' (остаток)';
        solution.append(row);
      }
      if (original) solution.append(original);
      form.onsubmit = event=>{
        event.preventDefault();
        const next = input.value.trim();
        const correct = task.mode === 'remainder' ? engine.finalMatches(next,task) :
          decimal(next) !== null && decimal(next) === decimal(task.expected);
        if (!correct) {
          guide.textContent = next ? reviewHint(task,next) : 'Сначала впиши новый ответ.';
          return;
        }
        form.hidden = true;
        guide.textContent = 'Исправлено ' + (seen || solution.open ? 'после просмотра решения' : 'после разбора ошибки') + '. Первоначальный балл сохранён.';
      };
      card.append(title, guide, form, solution);
    });
  }
  if (review) new MutationObserver(offerRetry).observe(review,{childList:true});

  const intro = document.querySelector('#view-practice .head .lead');
  if (intro && /Все кратные делителя видны/.test(intro.textContent)) {
    intro.textContent='Выбери цифру частного. Если нужна таблица произведений, открой вторую подсказку.';
  }
  function prepare() {
    const state = engine.state();
    if (!state.task) return;
    // Do not print the result of shifting the decimal point before the learner enters it.
    if (!el('normalizeDividend')) {
      const board = document.querySelector('#view-practice .division-board');
      const partial = document.querySelector('#view-practice .partial-panel');
      if (board) board.hidden = state.phase.startsWith('shift');
      if (partial) partial.hidden = state.phase.startsWith('shift');
    }
    if (state.phase === 'done') {
      el('multiplesWrap').hidden = true;
      el('answerArea').replaceChildren();
      el('solution').disabled = true;
      if (el('reviewed')) el('reviewed').textContent = String(state.reviewed);
      if (state.task.reviewCounted && el('feedback') && !el('feedback').textContent.trim()) {
        el('feedback').className = 'feedback show';
        el('feedback').textContent = 'Открыт разбор. Попробуй новый пример самостоятельно.';
      }
      return;
    }
    const buttons = document.querySelectorAll('#multiples .multiple');
    if (state.phase === 'digit' && state.task.mode !== 'quotientDigit') {
      for(const b of buttons){
        b.classList.remove('too-high');
        const product=b.querySelector('span');
        if(product)product.hidden=true;
      }
      const label=document.querySelector('#multiplesWrap .multiples-label');
      if(label)label.textContent='Выбери цифру частного. Таблицу произведений откроет вторая подсказка.';
    }
  }
  new MutationObserver(prepare).observe(el('phaseText'),{childList:true});
  prepare();
  function action(event) {
    if(event.type === 'keydown' && (event.key !== 'Enter'||event.isComposing))return;
    const state = engine.state();
    const target = event.type === 'click' ? event.target.closest('button') : event.target;
    if(!target)return;
    if (event.type==='click' && ['hint1','hint2','solution'].includes(target.id)) {
      if (!state.task || state.phase === 'done') {block(event);return;}
      if(target.id==='solution'){setTimeout(prepare,0);return;}
      // The dedicated decimal lesson already has a first hint for each
      // conversion and notebook step. Its digit hint assumes a visible table,
      // so keep our table-free first hint and guarded second hints there.
      if (target.id === 'hint1' && state.task.mode === 'decimalDivisor' &&
          el('normalizeDividend') && state.phase !== 'digit') {
        el('hintStack').replaceChildren();
        return;
      }
      block(event);
      rememberHelp(state);
      const more = target.id==='hint2';
      const box = document.createElement('div');
      box.className = 'hint';
      box.textContent = currentHint(state,more);
      if (more && state.phase === 'shiftCount' && el('normalizeDivisor'))
        markDecimalPlaces(box,state.task.origDivisor);
      el('hintStack').replaceChildren(box);
      if (more && state.phase === 'digit') {
        document.querySelectorAll('#multiples .multiple span').forEach(span=>span.hidden=false);
      }
      return;
    }
    if(event.type==='click' ? !target.matches('button') : !target.matches('input'))return;
    if (target.closest('#answerArea') && state.task) {
      const input = el('answerArea').querySelector('input');
      if(input)checkStep(event,input,state);
    }
    if (target.closest('#checkAnswer') && state.check) {
      const input=el('checkAnswer').querySelector('input'), task=state.check.tasks[state.check.i];
      if (!input || !task) return;
      const raw=input.value.trim(), key=decimal(raw);
      const syntax=task.mode==='remainder'?/^\d+\s*(?:[,;]\s*|\s+|\(\s*)(?:ост(?:аток)?\.?\s*)?\d+\s*\)?$/i.test(raw):key!==null;
      if (!syntax || raw.length>32 || (task.mode!=='remainder' && engine.finalMatches(raw,task) && key!==decimal(task.expected))) {
        block(event);
        let msg = el('division-format');
        if (!msg) {
          msg=document.createElement('p');msg.id='division-format';msg.setAttribute('role','alert');
          el('checkAnswer').append(msg);
        }
        msg.textContent=task.mode==='remainder'?'Введи целое частное и остаток через запятую.':'Запиши одно число без лишних знаков и без округления.';
        return;
      }
      if(task.mode!=='remainder')input.value=key.replace('.',',');
    }
  }
  document.addEventListener('click',action,true);
  document.addEventListener('keydown',action,true);
})();
