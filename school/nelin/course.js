(async function () {
  'use strict';
  const grade = new URLSearchParams(location.search).get('grade');
  if (!['10', '11'].includes(grade)) return;
  const topics = document.getElementById('topics');
  const bookId = grade === '10' ? 34 : 13;
  const bookYear = grade === '10' ? 2011 : 2012;
  const title = 'Нелин и Лазарев · ' + grade + ' класс';
  document.title = title + ' | MathExam';
  document.getElementById('heading').textContent = title;
  const edition = document.getElementById('edition');
  edition.href = '../#book/source-' + bookId;
  edition.hidden = false;
  const sections = grade === '10'
    ? [[1,'Функции и уравнения'],[11,'Тригонометрия'],[17,'Тригонометрические уравнения и неравенства'],[25,'Корни и степени'],[31,'Показательная функция и логарифмы']]
    : [[1,'Производная'],[14,'Интеграл'],[17,'Комбинаторика и вероятность'],[20,'Комплексные числа'],[21,'Уравнения и системы']];
  document.querySelector('.grades [href="?grade='+grade+'"]').setAttribute('aria-current','page');
  document.getElementById('intro').textContent = 'Издание ' + bookYear + ' года. Выбери раздел или открой свой параграф. Начни с примера, затем попробуй три авторские задачи.';
  function make(tag, text) {
    const node = document.createElement(tag);
    if (text) {
      // Display ordinary numeric fractions as typeset fractions. Inputs also accept a/b.
      for (const piece of text.split(/(\d+\/\d+)/u)) {
        if (!/^\d+\/\d+$/.test(piece)) { node.append(piece); continue; }
        const [numerator, denominator] = piece.split('/');
        const math = document.createElementNS('http://www.w3.org/1998/Math/MathML', 'math');
        const frac = document.createElementNS(math.namespaceURI, 'mfrac');
        for (const value of [numerator, denominator]) {
          const n = document.createElementNS(math.namespaceURI, 'mn'); n.textContent = value; frac.append(n);
        }
        math.append(frac); node.append(math);
      }
    }
    return node;
  }
  function questionForm(question, id, markSolved) {
    const form = make('form');
    const label = make('label', question.prompt);
    const input = make('input');
    input.id = id; input.required = true; input.maxLength = 70; input.autocomplete = 'off';
    label.htmlFor = id;
    const button = make('button', 'Проверить');
    const row = make('div'); row.className = 'actions'; row.append(input,button);
    const hint = make('details'); hint.className = 'hint';
    hint.append(make('summary','Подсказка'),make('p',question.hint));
    const feedback = make('p'); feedback.className = 'feedback'; feedback.setAttribute('role','status');
    form.append(label,row,hint,feedback);
    const key = 'mathexam.nelin.v1.' + grade + '.' + id;
    const attemptKey = key + '.attempt';
    let helped = false;
    let last = null;
    let draft = null;
    let solved = false;
    // В другой вкладке могли открыть помощь или проверить ответ уже после
    // загрузки этой формы. Обновляем сведения до ввода черновика и до проверки.
    function readAttempt() {
      try {
        const saved = localStorage.getItem(key);
        const attempt = JSON.parse(localStorage.getItem(attemptKey));
        // Старый флаг объединял ошибку и открытую подсказку. Не повышаем
        // такие результаты до самостоятельных при работе с прежними данными.
        if (attempt?.helped === true) helped = true;
        if (typeof attempt?.last?.value === 'string') {
          last = {value:attempt.last.value.slice(0,70), mode:attempt.last.mode};
          if (last.mode === 'assisted') helped = true;
        }
        if (!solved && ((saved !== null && PetersonMath.equal(saved,question.answer))
          || (last && PetersonMath.equal(last.value,question.answer)))) {
          solved = true;
          markSolved(id);
        }
        return {saved, draft:typeof attempt?.draft === 'string' ? attempt.draft.slice(0,70) : null};
      } catch { return null; } // Локальное состояние работает и без хранилища.
    }
    function persist() {
      try { localStorage.setItem(attemptKey, JSON.stringify({helped, last, draft})); } catch { /* Optional. */ }
    }
    function showCorrect(mode) {
      const prefix = mode === 'independent' ? 'Верно с первой попытки. '
        : mode === 'assisted' ? 'Верно после помощи. '
        : mode === 'corrected' ? 'Верно после исправления. ' : 'Верно. ';
      feedback.classList.remove('error');
      feedback.replaceChildren(make('span',prefix + (question.solution || 'Переходи к самостоятельной задаче.')));
      input.setAttribute('aria-invalid','false');
    }
    function showError() {
      const mis = question.mistake;
      const cue = mis && PetersonMath.equal(input.value,mis.value) ? mis.hint : question.hint;
      feedback.classList.add('error');
      feedback.replaceChildren(make('span', PetersonMath.parse(input.value)
        ? 'Проверь ещё раз. ' + cue
        : 'Запись пока не распознана. Введи число, десятичную дробь или дробь в виде a/b. Попытка не потрачена.'));
      input.setAttribute('aria-invalid','true');
    }
    const stored = readAttempt();
    if (last) {
      input.value = last.value;
      if (PetersonMath.equal(input.value, question.answer)) showCorrect(last.mode);
      else showError();
    } else if (solved) {
      input.value = stored.saved;
      showCorrect();
    }
    if (typeof stored?.draft === 'string') {
      draft = input.value = stored.draft;
      input.removeAttribute('aria-invalid');
      feedback.textContent = '';
    }
    hint.addEventListener('toggle', () => {
      if (!hint.open) return;
      const latest = readAttempt();
      if (latest) draft = latest.draft;
      helped = true;
      persist();
    });
    input.addEventListener('input', () => {
      readAttempt();
      feedback.textContent='';
      input.removeAttribute('aria-invalid');
      draft = input.value;
      persist();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      readAttempt();
      const value = input.value.trim();
      if (!PetersonMath.parse(value)) {
        draft = input.value;
        showError();
        persist();
        return;
      }
      draft = null;
      if (hint.open) helped = true;
      if (!PetersonMath.equal(value,question.answer)) {
        last = {value};
        showError();
      } else {
        const corrected = last && !PetersonMath.equal(last.value,question.answer);
        const mode = helped ? 'assisted' : corrected ? 'corrected' : solved ? 'repeat' : 'independent';
        solved = true;
        markSolved(id);
        last = {value, mode};
        showCorrect(mode);
        try { localStorage.setItem(key,value); } catch { /* Keep the historical success when a later attempt fails. */ }
      }
      persist();
    });
    return form;
  }
  function render(lessons) {
    topics.replaceChildren();
    const jump = (href, text) => {
      const link = make('a', text);
      link.href = href;
      return link;
    };
    const start = make('h2','Параграфы');
    start.id = 'contents';
    topics.append(start);
    const menu = make('nav');
    menu.className = 'sections';
    menu.setAttribute('aria-label','Разделы учебника');
    sections.forEach(([first, name], index) => {
      const last = (sections[index + 1]?.[0] ?? lessons.length + 1) - 1;
      const range = first === last ? '§ '+first : '§§ '+first+'–'+last;
      const link = jump('#part-'+first, name);
      link.prepend(make('span',range));
      menu.append(link);
    });
    topics.append(menu);
    for (const lesson of lessons) {
      const chapter = sections.find(([first])=>first===lesson.section);
      if (chapter) {
        const heading = make('h3',chapter[1]);
        heading.id = 'part-'+chapter[0]; heading.tabIndex = -1;
        topics.append(heading);
      }
      const unit = make('details'); unit.id='unit-'+lesson.section;
      const summary = make('summary','§ '+lesson.section+' · '+lesson.title);
      const badge = make('small');
      const solvedHere = new Set();
      const markSolved = id => {
        solvedHere.add(id);
        badge.textContent = 'Решено '+solvedHere.size+' из '+(lesson.questions.length+Number(!!lesson.transfer));
        summary.append(badge);
      };
      unit.append(summary);
      const ref = make('p','Учебник '+bookYear+' года · с. '+lesson.page); ref.className='ref';
      if (lesson.transfer) ref.append(' · ',jump('#'+unit.id+'-check','На новых данных'));
      unit.append(ref, make('h2','Разобранный пример'), make('p',lesson.example));
      lesson.questions.forEach((q,i) => {
        const step=make('section'); step.append(make('h2',i?'Самостоятельно':'Первый шаг'),questionForm(q,unit.id+'-'+i,markSolved));unit.append(step);
      });
      if (lesson.transfer) {
        const step=make('section');
        step.id = unit.id + '-check';
        step.append(make('h2','Проверка на новых данных'),questionForm(lesson.transfer,unit.id+'-transfer',markSolved));
        unit.append(step);
      }
      const nav = make('nav');
      nav.setAttribute('aria-label','Переходы из § ' + lesson.section);
      nav.className = 'lesson-links';
      nav.append(jump('#contents', '↑ К параграфам'));
      if (lesson.section < lessons.length) nav.append(jump('#unit-'+(lesson.section+1), 'К § '+(lesson.section+1)+' →'));
      unit.append(nav);
      topics.append(unit);
    }
    function reveal() {
      const target=document.getElementById(location.hash.slice(1));
      if (!target || !topics.contains(target)) return;
      const unit = target.closest('details');
      if (unit) unit.open = true;
      if (target.id.startsWith('part-')) target.focus({preventScroll:true});
      else if (target.id.endsWith('-check')) target.querySelector('input').focus({preventScroll:true});
      else if (target === unit) unit.querySelector('summary').focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    }
    reveal(); window.addEventListener('hashchange',reveal);
    const general = make('a','Другие темы '+grade+' класса');general.href='../#course/'+grade;topics.append(general);
  }
  async function load() {
    topics.textContent='Загружаем темы…';
    try {
      const response=await fetch('grade-'+grade+'.json?v=20261216-year');
      if (!response.ok) throw Error('Course unavailable');
      render(await response.json());
    } catch {
      const retry=make('button','Попробовать ещё раз');retry.addEventListener('click',load,{once:true});
      topics.replaceChildren(make('p','Не удалось загрузить темы.'),retry);
    }
  }
  await load();
})();
