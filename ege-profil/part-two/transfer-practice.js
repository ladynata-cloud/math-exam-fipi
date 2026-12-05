(function (root) {
  'use strict';

  const cards = root.ProfilePartTwoTransferCards || [];
  const memory = new Map();
  const memoryOnly = new Set();
  const prefix = 'mathexam.part2.transfer.v1.';
  const hash = id => '#transfer-check/' + id;
  const escape = value => String(value).replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

  function read(id) {
    if (memoryOnly.has(id)) return memory.get(id) || {};
    try {
      const saved = JSON.parse(root.localStorage.getItem(prefix + id));
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;
    } catch (_) {}
    return memory.get(id) || {};
  }

  function write(id, changes) {
    const next = Object.assign({}, read(id), changes);
    memory.set(id, next);
    try {
      root.localStorage.setItem(prefix + id, JSON.stringify(next));
      memoryOnly.delete(id);
      return true;
    }
    catch (_) { memoryOnly.add(id); return false; }
  }

  function recommend(number, lessonId) {
    const group = cards.filter(card => card.number === number);
    const preferred = group.filter(card => card.anchor.startsWith(lessonId + '-'));
    const pool = preferred.length ? preferred : group;
    const card = pool.find(item => !read(item.id).submitted) || pool[0];
    if (!card) return null;
    return { card, sameSkill: preferred.length > 0, repeat: Boolean(read(card.id).submitted) };
  }

  function catalogue(main) {
    const groups = [];
    for (let number = 13; number <= 19; number++) {
      const rows = cards.filter(card => card.number === number).map(card =>
        '<li><a href="' + hash(card.id) + '">' + escape(card.title) + '</a></li>').join('');
      groups.push('<section class="card"><h2>№' + number + '</h2><ul>' + rows + '</ul></section>');
    }
    main.innerHTML = '<a class="back" href="#map">← Все номера второй части</a>' +
      '<h1>Пробы с изменённым условием</h1><p>Выберите задачу. У каждой есть постоянная ссылка: её можно скопировать из адресной строки и передать ученику.</p>' +
      '<div class="task-grid">' + groups.join('') + '</div>';
  }

  function mount(main, id) {
    if (!id) { catalogue(main); return true; }
    const card = cards.find(item => item.id === id);
    if (!card) return false;
    let state = read(id);
    function save(change) {
      const persisted = write(id, change);
      state = read(id);
      const note = main.querySelector('[data-transfer-storage]');
      if (!persisted && note) note.textContent = 'Браузер сохраняет текст только до закрытия страницы.';
    }
    function error(text, field) {
      main.querySelector('[data-transfer-feedback]').textContent = text;
      main.querySelector(field).focus();
    }
    function draw(focus) {
      const hadBase = typeof state.base === 'string';
      const submitted = typeof state.submitted === 'string';
      const list = items => '<ol>' + items.map(item => '<li>' + escape(item) + '</li>').join('') + '</ol>';
      const original = hadBase ? '<p><strong>Ваша первая запись</strong></p><p class="condition" style="white-space:pre-wrap">' + escape(state.base) + '</p>' :
        '<label class="field">Решение исходной задачи<textarea id="transfer-base" rows="4"></textarea></label>' +
        '<button type="button" data-transfer-action="change">Изменить условие</button>';
      let changed = '';
      if (hadBase) {
        const answer = submitted ? '<p><strong>Ваша попытка до открытия эталона</strong></p><p class="condition" style="white-space:pre-wrap">' + escape(state.submitted) + '</p>' :
          '<label class="field">Решение изменённой задачи<textarea id="transfer-changed" rows="5"></textarea></label>' +
          '<button type="button" data-transfer-action="submit">Зафиксировать попытку</button>';
        changed = '<section class="panel"><h2 tabindex="-1" id="transfer-change-title">Изменённая задача</h2><p>' + escape(card.change) + '</p>' + answer + '</section>';
      }
      let review = '';
      if (submitted && !state.revealed) review = '<button type="button" data-transfer-action="compare">Сравнить с эталоном</button>';
      if (submitted && state.revealed) {
        const criteria = card.rubric.map((text, i) => '<label class="field"><span><input type="checkbox" data-criterion="' + i + '"' +
          (state['criterion' + i] ? ' checked' : '') + '> ' + escape(text) + '</span></label>').join('');
        review = '<section class="panel"><h2 tabindex="-1" id="transfer-review-title">Сравнение решений</h2><h3>Исходная задача</h3>' + list(card.baseSolution) +
          '<h3>Изменённая задача</h3>' + list(card.changedSolution) + '<fieldset><legend>Что есть в моей записи</legend>' + criteria +
          '</fieldset><label class="field">Что я уточню после сравнения<textarea id="transfer-revision" rows="3"></textarea></label></section>';
      }
      main.innerHTML = '<a class="back" href="#transfer-check">← Все пробы с изменённым условием</a><p class="eyebrow">№' + card.number +
        ' · перенос метода</p><h1>' + escape(card.title) + '</h1><section class="panel"><h2>Исходная задача</h2><p>' + escape(card.question) + '</p>' +
        original + '</section>' + changed + review +
        '<p data-transfer-feedback role="status"></p><p class="caption" data-transfer-storage>Запись сохраняется в этом браузере. Полноту письменного решения проверяет учитель.</p>' +
        '<p><a href="' + (card.anchor.startsWith('optimal-choice/') ? '#topic/' + escape(card.anchor) : '#task/' + escape(card.anchor) + '/guided') + '">Вернуться к учебной задаче</a> · <a href="#map">К карте курса</a></p>';
      if (memoryOnly.has(id)) main.querySelector('[data-transfer-storage]').textContent = 'Браузер сохраняет текст только до закрытия страницы.';
      const fields = [['base', 'baseDraft'], ['changed', 'changedDraft'], ['revision', 'revision']];
      for (const [name, key] of fields) {
        const field = main.querySelector('#transfer-' + name);
        if (!field) continue;
        field.value = typeof state[key] === 'string' ? state[key] : '';
        field.oninput = () => save({ [key]: field.value });
      }
      for (const box of main.querySelectorAll('[data-criterion]')) {
        box.onchange = () => save({ ['criterion' + box.dataset.criterion]: box.checked });
      }
      for (const button of main.querySelectorAll('[data-transfer-action]')) {
        button.onclick = () => {
          const action = button.dataset.transferAction;
          if (action === 'compare') {
            save({ revealed: true });
            return draw('#transfer-review-title');
          }
          const base = action === 'change';
          const selector = base ? '#transfer-base' : '#transfer-changed';
          const response = main.querySelector(selector).value;
          if (!response.trim()) return error('Запишите хотя бы первый ход или конкретное затруднение.', selector);
          const key = base ? 'base' : 'submitted';
          if (typeof read(id)[key] !== 'string') save({ [key]: response });
          else state = read(id);
          draw(base ? '#transfer-change-title' : '[data-transfer-action="compare"]');
        };
      }
      if (focus) main.querySelector(focus)?.focus();
    }
    draw();
    return true;
  }

  root.ProfilePartTwoTransfer = { recommend, mount, hash };
})(window);
